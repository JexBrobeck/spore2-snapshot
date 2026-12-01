const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spore2 artifact test '));
try {
  const helper = require.resolve('./browser-artifacts');
  const run = (destination) => {
    const env = { ...process.env };
    delete env.BROWSER_ARTIFACT_DIR;
    if (destination !== undefined) env.BROWSER_ARTIFACT_DIR = destination;
    return execFileSync(process.execPath, ['-e', `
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
  `, helper], { env, encoding: 'utf8' })
    .trim().split(/\r?\n/).pop();
  };
  const first = run(root);
  const second = run(root);
  assert.notEqual(first, second);
  assert.equal(path.dirname(path.dirname(first)), root);
  assert.equal(fs.readFileSync(first, 'utf8'), 'test');
  const defaultPath = run();
  const defaultRun = path.dirname(defaultPath);
  assert.equal(path.dirname(defaultRun), path.resolve(os.tmpdir()));
  assert.match(path.basename(defaultRun), /^spore2-browser-/);
  try {
    assert.equal(fs.readFileSync(defaultPath, 'utf8'), 'test');
  } finally {
    fs.unlinkSync(defaultPath);
    fs.rmdirSync(defaultRun);
  }
  console.log('12 passed, 0 failed');
} finally {
  fs.rmSync(root, { recursive: true });
}
