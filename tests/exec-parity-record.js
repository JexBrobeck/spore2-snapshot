'use strict';
const { createHash } = require('node:crypto');

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const hashRecord = record => sha256(JSON.stringify(record));

// Capture data into a detached graph. IDs make alias topology comparable across restores.
function capture(root, excluded = new Set(), objectExclusions = new Map()) {
  const seen = new Map();
  const bits = Buffer.alloc(8);
  function visit(value, atRoot = false) {
    if (value === undefined) return { kind: 'undefined' };
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
    if (typeof value === 'number') {
      bits.writeDoubleBE(value, 0);
      return { number: bits.toString('hex') };
    }
    if (typeof value === 'bigint') return { bigint: String(value) };
    if (typeof value !== 'object') throw new Error('Unexpected authority value: ' + typeof value);
    if (seen.has(value)) return { ref: seen.get(value) };
    const id = seen.size;
    seen.set(value, id);
    const proto = Object.getPrototypeOf(value);
    const kind = proto === null ? null : proto.constructor.name;
    const entry = { id, kind };
    if (value instanceof ArrayBuffer || value instanceof SharedArrayBuffer) {
      entry.bytes = Buffer.from(value).toString('base64');
    } else if (ArrayBuffer.isView(value)) {
      entry.byteOffset = value.byteOffset;
      entry.byteLength = value.byteLength;
      entry.buffer = visit(value.buffer);
    } else if (value instanceof Map) {
      entry.items = [...value].map(([key, item]) => [visit(key), visit(item)]);
    } else if (value instanceof Set) {
      entry.items = [...value].map(item => visit(item));
    } else if (value instanceof Date) {
      entry.time = visit(value.getTime());
    }
    entry.props = [];
    for (const key of Reflect.ownKeys(value)) {
      if ((atRoot && excluded.has(key)) || objectExclusions.get(value)?.has(key)) continue;
      if (ArrayBuffer.isView(value) && typeof key === 'string' && /^(0|[1-9]\d*)$/.test(key)) continue;
      const property = Object.getOwnPropertyDescriptor(value, key);
      if (typeof key !== 'string' || !Object.hasOwn(property, 'value')) {
        throw new Error('Unexpected symbol or accessor in authority graph: ' + String(key));
      }
      const flags = Number(property.enumerable) | Number(property.configurable) << 1 | Number(property.writable) << 2;
      entry.props.push([key, flags, visit(property.value)]);
    }
    return entry;
  }
  return visit(root, true);
}

function firstDifference(left, right, path = '$') {
  if (Object.is(left, right)) return null;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return path;
  const leftKeys = Object.keys(left), rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) return path + '.keys';
  for (let i = 0; i < leftKeys.length; i++) {
    const key = leftKeys[i];
    if (key !== rightKeys[i]) return path + '.keys[' + i + ']';
    if (key === 'props') {
      const l = left.props, r = right.props;
      const shared = Math.min(l.length, r.length);
      for (let j = 0; j < shared; j++) {
        const [name, flags, value] = l[j], [other, otherFlags, otherValue] = r[j];
        const propertyPath = path + '[' + JSON.stringify(name) + ']';
        if (name !== other) return propertyPath + ' (presence or order)';
        if (flags !== otherFlags) return propertyPath + ' (descriptor)';
        const mismatch = firstDifference(value, otherValue, propertyPath);
        if (mismatch) return mismatch;
      }
      if (l.length !== r.length) return path + '[' + JSON.stringify((l[shared] || r[shared])[0]) + '] (presence)';
    } else {
      const mismatch = firstDifference(left[key], right[key], path + '.' + key);
      if (mismatch) return mismatch;
    }
  }
  return null;
}

module.exports = { capture, firstDifference, hashRecord, sha256 };
