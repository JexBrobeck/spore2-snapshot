// TEST-CHANGED-001: decide which model suites a change can affect, from the recorded manifest tests/deps-model.json.
// Pure decision logic (select) plus the git and manifest plumbing run.js needs. Fail closed: anything
// unknown, deleted, stale or untracked means the suite runs, or the whole model tier runs (CHG-03).
// The page tier is never selected here; it always runs in full.
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const FORMAT = 1;
const MANIFEST = 'tests/deps-model.json';
/* Changes to the gate machinery itself make every suite run. */
const INFRA = ['tests/run.js', 'tests/lib.js', 'tests/reference-runtime.js', 'tests/REFERENCE-RUNTIME.json', 'tests/aggregate-gate.js',
  'tests/gate-record.js', 'tests/dep-tracker.js', 'tests/changed-select.js', 'package.json', 'package-lock.json'];
/* Identity fields that must match the recording runtime (execPath may differ between machines with the same binary). */
const ID_FIELDS = ['node', 'v8', 'platform', 'arch', 'acorn', 'nodeBinarySha256'];

/** Merge the per-process records a suite wrote into one entry. */
function mergeRecords(lines) {
  const files = new Set(), dirs = new Set(), untracked = new Set(); let processes = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    const r = JSON.parse(line); processes++;
    (r.files || []).forEach(f => files.add(f)); (r.dirs || []).forEach(d => dirs.add(d)); (r.untracked || []).forEach(u => untracked.add(u));
  }
  return { processes, files: [...files].sort(), dirs: [...dirs].sort(), untracked: [...untracked].sort() };
}

/**
 * Decide the selection. Inputs:
 *   manifest  parsed tests/deps-model.json or null; manifestError: why it could not be used
 *   suites    model suite names in this tier, in order
 *   changed   [{status, path}] from git name-status (A, M, D, R…, plus '?' for untracked)
 *   runtime   current identity; ancestor: true if the manifest commit is an ancestor of HEAD; tier: this run's tier
 * Returns { full, reason, run: [{name, reason}], skip: [{name, reason}] }.
 */
function select({ manifest, manifestError, suites, changed, runtime, ancestor, tier }) {
  const all = reason => ({ full: true, reason, run: suites.map(name => ({ name, reason })), skip: [] });
  if (!manifest) return all('full run: ' + (manifestError || 'no dependency manifest'));
  if (manifest.format !== FORMAT) return all('full run: manifest format ' + manifest.format + ' ≠ ' + FORMAT);
  if (tier !== undefined && manifest.tier !== tier) return all('full run: manifest recorded for tier ' + manifest.tier + ', this run is ' + tier);
  for (const k of ID_FIELDS) if (String((manifest.runtime || {})[k]) !== String((runtime || {})[k]))
    return all(`full run: runtime ${k} ${(runtime || {})[k]} ≠ recorded ${(manifest.runtime || {})[k]}`);
  if (!ancestor) return all('full run: manifest commit ' + String(manifest.commit).slice(0, 12) + ' is not an ancestor of HEAD (stale or missing history)');
  const gone = changed.filter(c => /^[DR]/.test(c.status));
  if (gone.length) return all('full run: deleted or renamed file ' + gone[0].path + (gone.length > 1 ? ' (+' + (gone.length - 1) + ')' : ''));
  const infra = changed.find(c => INFRA.includes(c.path));
  if (infra) return all('full run: gate machinery changed (' + infra.path + ')');
  const paths = changed.map(c => c.path);
  const run = [], skip = [];
  for (const name of suites) {
    const e = (manifest.suites || {})[name];
    const why = (() => {
      if (!e) return 'no manifest entry';
      if (e.status !== 'pass') return 'recorded status ' + e.status;
      if ((e.untracked || []).length) return 'starts a child the tracker cannot follow (' + e.untracked[0] + ')';
      if (!(e.files || []).length) return 'no recorded files';
      if (paths.includes('tests/' + name + '.js')) return 'suite file changed';
      for (const c of changed) {
        const p = c.path;
        if (e.files.includes(p)) return 'reads ' + p;
        for (const f of e.files) if (f.endsWith('/**') && (p + '/').startsWith(f.slice(0, -2))) return 'copies ' + f.slice(0, -3) + ' (' + p + ')';
        /* a listing changes only when a name appears (deletions and renames already force a full run) */
        const dir = path.posix.dirname(p) === '.' ? '' : path.posix.dirname(p);
        if (/^[A?C]/.test(c.status) && (e.dirs || []).includes(dir)) return 'lists ' + (dir || 'the repository root') + ' (new ' + p + ')';
      }
      return null;
    })();
    if (why) run.push({ name, reason: why }); else skip.push({ name, reason: 'no recorded dependency changed' });
  }
  return { full: skip.length === 0, reason: skip.length ? 'selective' : 'every suite affected', run, skip };
}

/* ---- git and manifest plumbing ---- */
function git(root, args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
}
const parseNameStatus = out => out.split('\n').filter(Boolean).map(l => { const p = l.split('\t'); return { status: p[0], path: p[p.length - 1], from: p.length > 2 ? p[1] : undefined }; })
  .flatMap(c => c.from ? [c, { status: 'D', path: c.from }] : [c]);
/** Every change from `from` to the working tree: commits, uncommitted edits and untracked files. Null if git can't say. */
function changesSince(root, from) {
  const a = git(root, ['diff', '--name-status', '-M', from + '...HEAD']); if (!a.ok) return null;
  const b = git(root, ['diff', '--name-status', '-M', 'HEAD']); if (!b.ok) return null;
  const u = git(root, ['ls-files', '--others', '--exclude-standard']); if (!u.ok) return null;
  return [...parseNameStatus(a.out), ...parseNameStatus(b.out), ...u.out.split('\n').filter(Boolean).map(p => ({ status: '?', path: p }))];
}
function loadManifest(root) {
  const f = path.join(root, MANIFEST);
  if (!fs.existsSync(f)) return { error: 'no dependency manifest (' + MANIFEST + '); run --deps-refresh' };
  try { return { manifest: JSON.parse(fs.readFileSync(f, 'utf8')) }; } catch (e) { return { error: 'manifest unreadable: ' + e.message }; }
}
/** Everything run.js needs for --changed BASE. */
function plan(root, base, suites, runtime, tier) {
  const { manifest, error } = loadManifest(root);
  let ancestor = false, changed = [];
  if (manifest) {
    ancestor = git(root, ['merge-base', '--is-ancestor', String(manifest.commit), 'HEAD']).ok;
    const sinceRecord = ancestor ? changesSince(root, String(manifest.commit)) : [];
    const sinceBase = changesSince(root, base);
    if (sinceBase === null) return { ...select({ manifest: null, manifestError: 'git could not diff ' + base + '...HEAD', suites, changed: [] }), changed: [] };
    if (sinceRecord === null) ancestor = false;
    const seen = new Set();
    for (const c of [...(sinceRecord || []), ...sinceBase]) { const k = c.status[0] + '\t' + c.path; if (!seen.has(k)) { seen.add(k); changed.push(c); } }
  }
  return { ...select({ manifest, manifestError: error, suites, changed, runtime, ancestor, tier }), changed, manifestCommit: manifest && manifest.commit };
}
module.exports = { FORMAT, MANIFEST, INFRA, ID_FIELDS, mergeRecords, select, parseNameStatus, changesSince, loadManifest, plan, git };
