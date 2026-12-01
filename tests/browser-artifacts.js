const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let runDirectory;

function artifactPath(filename) {
  if (!filename || filename === '.' || filename === '..' || /[\\/:]/.test(filename)) {
    throw new Error('Expected a browser artifact filename');
  }
  if (!runDirectory) {
    const root = path.resolve(process.env.BROWSER_ARTIFACT_DIR || os.tmpdir());
    runDirectory = fs.mkdtempSync(path.join(root, 'spore2-browser-'));
    console.log('Browser artifacts:', runDirectory);
  }
  return path.join(runDirectory, filename);
}

module.exports = { artifactPath };
