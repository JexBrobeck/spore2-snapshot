const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spore2 artifact test '));
try {
  const helper = require.resolve('./browser-artifacts');
  const run = () => execFileSync(process.execPath, ['-e', `
    const { artifactPath } = require(process.argv[1]);
    const assert = require('node:assert/strict');
    const fs = require('node:fs');
    const path = require('node:path');
    const shot = artifactPath('screen shot.png');
    const save = artifactPath('save.txt');
    assert.equal(path.dirname(shot), path.dirname(save));
    assert.throws(() => artifactPath('../escape'));
    fs.writeFileSync(save, 'test');
    console.log(save);
  `, helper], { env: { ...process.env, BROWSER_ARTIFACT_DIR: root }, encoding: 'utf8' })
    .trim().split(/\r?\n/).pop();
  const first = run();
  const second = run();
  assert.notEqual(first, second);
  assert.equal(path.dirname(path.dirname(first)), root);
  assert.equal(fs.readFileSync(first, 'utf8'), 'test');
  console.log('Browser artifact portability checks passed');
} finally {
  fs.rmSync(root, { recursive: true });
}
