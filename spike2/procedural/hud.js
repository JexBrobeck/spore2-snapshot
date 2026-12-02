/* spike2/procedural/hud.js — AOD-002, WP-08: contextual game UI as a serialisable model.
 *
 * The play view needs a focus inspector, a compass, at most three prompt actions and a notice queue. None of that needs a
 * DOM to be correct, so this module models it as plain data with a pure reducer:
 *
 *     const next = update(model, event)
 *
 * Events are `tick`, `focus`, `clearFocus`, `heading`, `prompts`, `notice`, `dismissNotice`, `units`. Expiry is counted
 * in simulation ticks, never wall-clock, so a paused game never loses its notices and a fast-forward never keeps them.
 * Formatting is exposed as functions returning strings — the module emits no HTML.
 *
 * No DOM, no THREE, no clock, no writes. Node-testable.
 */

export const MAX_PROMPTS = 3;

const UNIT_DEFAULTS = {
  distance: 'metric',       // metric | imperial
  temperature: 'celsius',   // celsius | fahrenheit
  population: 'exact',      // exact | compact
};

const CARDINALS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

const iso = (rad) => {
  const d = ((rad * 180) / Math.PI) % 360;
  return d < 0 ? d + 360 : d;
};

export function cardinalOf(headingRad) {
  const deg = iso(headingRad);
  return CARDINALS[Math.round(deg / 22.5) % 16];
}

export function formatDistance(metres, units = 'metric') {
  if (!Number.isFinite(metres)) return '—';
  if (units === 'imperial') {
    const feet = metres * 3.280839895;
    return feet < 1000 ? `${feet.toFixed(feet < 100 ? 1 : 0)} ft` : `${(metres / 1609.344).toFixed(2)} mi`;
  }
  return metres < 1000 ? `${metres.toFixed(metres < 100 ? 1 : 0)} m` : `${(metres / 1000).toFixed(2)} km`;
}

export function formatElevation(metres, units = 'metric') {
  if (!Number.isFinite(metres)) return '—';
  const sign = metres >= 0 ? '+' : '−';
  if (units === 'imperial') return `${sign}${Math.abs(Math.round(metres * 3.280839895)).toLocaleString('en-US')} ft`;
  return `${sign}${Math.abs(Math.round(metres)).toLocaleString('en-US')} m`;
}

export function formatTemperature(celsius, units = 'celsius') {
  if (!Number.isFinite(celsius)) return '—';
  return units === 'fahrenheit'
    ? `${(celsius * 9 / 5 + 32).toFixed(1)} °F`
    : `${celsius.toFixed(1)} °C`;
}

export function formatPopulation(count, style = 'exact') {
  if (!Number.isFinite(count)) return '—';
  if (style === 'compact') {
    const abs = Math.abs(count);
    if (abs >= 1e9) return `${(count / 1e9).toFixed(1)}B`;
    if (abs >= 1e6) return `${(count / 1e6).toFixed(1)}M`;
    if (abs >= 1e3) return `${(count / 1e3).toFixed(1)}k`;
    return String(Math.round(count));
  }
  return Math.round(count).toLocaleString('en-US');
}

export function createHud(options = {}) {
  return {
    tick: Number.isFinite(options.tick) ? options.tick : 0,
    heading: Number.isFinite(options.heading) ? options.heading : 0,
    compass: { headingDeg: iso(options.heading || 0), cardinal: cardinalOf(options.heading || 0) },
    focus: options.focus || null,
    prompts: normalisePrompts(options.prompts || []),
    notices: (options.notices || []).map(normaliseNotice),
    units: { ...UNIT_DEFAULTS, ...(options.units || {}) },
    revision: 0,
  };
}

function normaliseNotice(n, tick = 0) {
  return {
    id: String(n.id),
    text: String(n.text),
    createdTick: Number.isFinite(n.createdTick) ? n.createdTick : tick,
    expiresAtTick: Number.isFinite(n.expiresAtTick) ? n.expiresAtTick : tick + Math.max(1, n.ttlTicks || 120),
    severity: n.severity || 'info',
  };
}

function normalisePrompts(actions) {
  return actions
    .filter((a) => a && a.id != null && a.label)
    .map((a) => ({
      id: String(a.id),
      label: String(a.label),
      priority: Number.isFinite(a.priority) ? a.priority : 0,
      disabled: !!a.disabled,
      hint: a.hint == null ? null : String(a.hint),
    }))
    .sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : 1))
    .slice(0, MAX_PROMPTS);
}

/** Focus targets are {kind, id, name, fields:[{label, value, confidence}]}. The object is kept when unchanged. */
function normaliseFocus(target) {
  if (!target) return null;
  const kind = String(target.kind || 'terrain');
  if (!['terrain', 'plant', 'animal', 'settlement'].includes(kind)) throw new Error(`unknown focus kind ${kind}`);
  const fields = (target.fields || []).map((f) => ({
    label: String(f.label),
    value: String(f.value),
    confidence: f.confidence == null ? null : String(f.confidence),
  }));
  return { kind, id: String(target.id), name: String(target.name || target.id), fields };
}

function sameFocus(a, b) {
  if (!a || !b) return a === b;
  if (a.kind !== b.kind || a.id !== b.id || a.name !== b.name) return false;
  if (a.fields.length !== b.fields.length) return false;
  return a.fields.every((f, i) => f.label === b.fields[i].label && f.value === b.fields[i].value &&
    f.confidence === b.fields[i].confidence);
}

export function update(model, event) {
  if (!event || !event.type) throw new Error('event needs a type');
  const base = model || createHud();
  const next = {
    ...base,
    compass: { ...base.compass },
    prompts: base.prompts.slice(),
    notices: base.notices.slice(),
    units: { ...base.units },
    revision: base.revision + 1,
  };

  switch (event.type) {
    case 'tick': {
      const tick = Number.isFinite(event.tick) ? event.tick : next.tick + 1;
      if (tick < next.tick) throw new Error('ticks do not run backwards');
      next.tick = tick;
      next.notices = next.notices.filter((n) => n.expiresAtTick > tick);
      break;
    }
    case 'heading': {
      if (!Number.isFinite(event.radians)) throw new Error('heading needs radians');
      next.heading = event.radians;
      next.compass = { headingDeg: iso(event.radians), cardinal: cardinalOf(event.radians) };
      break;
    }
    case 'focus': {
      const focus = normaliseFocus(event.target);
      next.focus = sameFocus(base.focus, focus) ? base.focus : focus;
      break;
    }
    case 'clearFocus':
      next.focus = null;
      break;
    case 'prompts':
      next.prompts = normalisePrompts(event.actions || []);
      break;
    case 'notice': {
      const notice = normaliseNotice(event.notice, next.tick);
      next.notices = next.notices.filter((n) => n.id !== notice.id).concat(notice);
      break;
    }
    case 'dismissNotice': {
      const id = String(event.id);
      next.notices = next.notices.filter((n) => n.id !== id);
      break;
    }
    case 'units': {
      const units = { ...next.units, ...(event.units || {}) };
      if (!['metric', 'imperial'].includes(units.distance)) throw new Error('bad distance units');
      if (!['celsius', 'fahrenheit'].includes(units.temperature)) throw new Error('bad temperature units');
      if (!['exact', 'compact'].includes(units.population)) throw new Error('bad population style');
      next.units = units;
      break;
    }
    default:
      throw new Error(`unknown event ${event.type}`);
  }
  return next;
}

/** A flat, JSON-safe snapshot for tests, logs or a remote inspector. */
export function snapshot(model) {
  return {
    tick: model.tick,
    headingDeg: model.compass.headingDeg,
    cardinal: model.compass.cardinal,
    focus: model.focus && { kind: model.focus.kind, id: model.focus.id, name: model.focus.name, fields: model.focus.fields.map((f) => ({ ...f })) },
    prompts: model.prompts.map((p) => ({ ...p })),
    notices: model.notices.map((n) => ({ ...n })),
    units: { ...model.units },
  };
}
