// Each standalone module is one assertion-based suite. Give tests/run.js
// counts only after the entire import settles. A crash, a missing dependency
// or an early exit must remain incomplete under aggregate-gate.js.
import {AssertionError} from 'node:assert';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {basename,dirname} from 'node:path';
const file=process.argv[2];
if(!file||dirname(file)!==dirname(fileURLToPath(import.meta.url))||
    !/^[a-z-]+\.[cm]js$/.test(basename(file)))throw Error('Expected a life suite');
try {
  await import(pathToFileURL(file));
  console.log('1 passed, 0 failed');
} catch(error) {
  if(!(error instanceof AssertionError))throw error;
  console.error('FAIL '+basename(file)+' '+error.stack);
  console.error('0 passed, 1 failed');
  process.exitCode=1;
}
