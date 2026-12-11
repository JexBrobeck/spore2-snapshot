'use strict';
/* Port of the STUDIO-COURIER r3/paths-r4.mjs path vectors, and of the git-verifier adversarial
   ref/path cases, onto the COURIER-002 console's HTTP surface: /api/repo/tree and /api/repo/file.

   The original tests called createGitVerifier() in-process. The console exposes the same job over
   HTTP, so the vectors become requests. Each case states what the original asserted and what the
   console does now. No assertion is invented: a vector the console does not implement is reported
   as such rather than counted as a pass. */

const http = require('http');

const PORT = +(process.env.COURIER_PORT || 7700);

function req(method, path, body, headers) {
  return new Promise((ok, bad) => {
    const h = Object.assign({ Host: '127.0.0.1:' + PORT }, headers || {});
    let data = null;
    if (body !== undefined) { data = JSON.stringify(body); h['Content-Type'] = 'application/json'; h['Content-Length'] = Buffer.byteLength(data); }
    const r = http.request({ host: '127.0.0.1', port: PORT, method, path, headers: h }, res => {
      let s = ''; res.on('data', d => s += d); res.on('end', () => ok({ code: res.statusCode, body: s }));
    });
    r.on('error', bad);
    if (data) r.write(data);
    r.end();
  });
}
const q = s => encodeURIComponent(s);
const tree = (ref, p) => req('GET', '/api/repo/tree?ref=' + q(ref || '') + '&path=' + q(p || ''));
const file = (ref, p) => req('GET', '/api/repo/file?ref=' + q(ref || '') + '&path=' + q(p || ''));

const results = [];
function check(name, original, got, expectCode, note) {
  const okCode = got.code === expectCode;
  let okBody = true, why = '';
  if (okCode && expectCode === 200) {
    try { JSON.parse(got.body); } catch (e) { okBody = false; why = 'body is not JSON'; }
  } else if (okCode && expectCode >= 400) {
    try { const j = JSON.parse(got.body); okBody = !!j.error; why = okBody ? '' : 'no error field'; } catch (e) { okBody = false; why = 'error body is not JSON'; }
  }
  results.push({ name, original, code: got.code, expected: expectCode, pass: okCode && okBody, why: why || (okCode ? '' : 'got ' + got.code + ' ' + got.body.slice(0, 90)), note: note || '' });
}

(async () => {
  /* --- from r3/paths-r4.mjs: paths that must be REFUSED --- */
  check('control character in a path (bad\\u0001name.txt)',
    'paths-r4: REFUSED, /Control character/', await file('relay/queue', 'bad\u0001name.txt'), 400);

  check('backslash in a path (a\\\\b.txt)',
    'paths-r4: REFUSED, /Backslash in path/', await file('relay/queue', 'a\\b.txt'), 400);

  check('path traversal (../)',
    'git-verifier adversarial: never read outside the repo', await file('relay/queue', '../etc/passwd'), 400);

  check('traversal inside a path (inbox/../../x)',
    'git-verifier adversarial: never read outside the repo', await file('relay/queue', 'inbox/../../x'), 400);

  check('absolute path (/LEDGER.tsv)',
    'git-verifier adversarial: absolute paths refused', await file('relay/queue', '/LEDGER.tsv'), 400);

  check('Windows drive path (C:/Windows/win.ini)',
    'paths-r4 Windows: drive paths refused', await file('relay/queue', 'C:/Windows/win.ini'), 400);

  check('colon in a path (stream:name)',
    'paths-r4 Windows: NTFS stream syntax refused', await file('relay/queue', 'stream:name'), 400);

  check('bad ref (ref with ..)',
    'git-verifier adversarial: refs are checked', await tree('../main', ''), 400);

  check('bad ref (ref with space)',
    'git-verifier adversarial: refs are checked', await tree('re lay', ''), 400);

  /* --- paths that must be ACCEPTED --- */
  check('empty path lists the branch root',
    'git-verifier: the root tree is listable', await tree('relay/queue', ''), 200);

  check('a real directory (inbox)',
    'git-verifier: a directory lists', await tree('relay/queue', 'inbox'), 200);

  check('a real file (LEDGER.tsv)',
    'git-verifier: a file reads', await file('relay/queue', 'LEDGER.tsv'), 200);

  check('a ref that exists (tools/courier-002)',
    'git-verifier: a known ref resolves', await tree('tools/courier-002', ''), 200);

  /* --- non-NFC: paths-r4 says ACCEPT and WARN, not refuse --- */
  const nfc = await file('relay/queue', 'caf\u00e9.txt');
  results.push({ name: 'non-NFC filename is not refused (paths-r4: WARN only)',
    original: 'paths-r4: non-NFC ACCEPTED and WARNED, never refused',
    code: nfc.code, expected: 'not 400', pass: nfc.code !== 400,
    why: nfc.code === 400 ? 'refused, but paths-r4 says warn only' : '',
    note: 'the file does not exist, so 404 is the correct answer; the vector is that it is not a 400 refusal' });

  /* --- report --- */
  let pass = 0;
  console.log('');
  console.log('COURIER-002 console: salvaged path and ref vectors against /api/repo');
  console.log('');
  for (const r of results) {
    if (r.pass) pass++;
    console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name);
    console.log('     original: ' + r.original);
    console.log('     got: HTTP ' + r.code + (r.expected ? '  expected ' + r.expected : '') + (r.why ? '  [' + r.why + ']' : ''));
    if (r.note) console.log('     note: ' + r.note);
  }
  console.log('');
  console.log(pass + ' of ' + results.length + ' vectors behave as the salvaged tests require');
  process.exit(pass === results.length ? 0 : 1);
})();
