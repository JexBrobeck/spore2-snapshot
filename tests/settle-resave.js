const { createHash } = require('node:crypto');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { deepStrictEqual } = require('node:assert/strict');
const { GAME, openFixture } = require('./lib.js');
const Saves = require(path.join(GAME, 'saves.js'));
const fixtures = ['settled', 'mature', 'wartorn', 'realms', 'ancient'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function main() {
  const reference = process.argv[2];
  const only = process.env.SETTLE_RESAVE_FIXTURE;
  const results = [];
  for (const fixture of only ? [only] : fixtures) {
    const { g, planets } = openFixture(fixture + '.s2w.txt');
    const text = JSON.stringify(Saves.toTree(Saves.reSnapshot(g, planets)));
    const encoded = await Saves.encode(text);
    const tree = Buffer.from(text);
    const bytes = Buffer.from(encoded);
    const lengths = Buffer.alloc(8);
    lengths.writeUInt32LE(tree.length);
    lengths.writeUInt32LE(bytes.length, 4);
    if (only) {
      process.stdout.write(Buffer.concat([lengths, tree, bytes]));
      return;
    }
    if (reference) {
      const base = spawnSync(process.execPath, [__filename], {
        env: { ...process.env, GAME: path.resolve(reference), SETTLE_RESAVE_FIXTURE: fixture },
        maxBuffer: 64 * 1024 * 1024,
      });
      if (base.status !== 0) throw new Error(String(base.stderr || base.error));
      deepStrictEqual(base.stdout, Buffer.concat([lengths, tree, bytes]), fixture);
    }
    results.push({ fixture, treeBytes: Buffer.byteLength(text), treeSha256: sha256(text),
      encodedBytes: encoded.length, encodedSha256: sha256(encoded) });
  }
  console.log(JSON.stringify(results, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
