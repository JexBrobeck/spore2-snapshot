import re, hashlib, sys

ok = True
def L(n): return open('AI-COLLABORATION/' + n, encoding='utf-8').read()
def bad(m):
    global ok; ok = False; print('FAIL:', m)

add, sp, prop = L('UI-001-P2-ADDENDUM-DATA-INTEGRITY.md'), L('UI-001-P2-SPEC-FINAL.md'), L('UI-001-P2-DATA-PROPOSAL.md')
ar, dr = L('AUDITOR-RESPONSE.md'), L('DEV-RESPONSE.md')
fa, fs, fp = (' '.join(x.split()) for x in (add, sp, prop))

# the one-step window is retired as a load-time rule
for name, flat in (('addendum', fa), ('spec', fs)):
    if 'firstYear − yearStep() ≤ hist[0].y ≤ firstYear' in flat: bad(name + ' still states the window as a rule')
    if 'no later than `hist[0].y' in flat: bad(name + ' still requires firstYear <= hist[0].y')

# the count is the ring's own, hist.length is rejected explicitly
for s in ["the ring's own row count", 'n ≤ hist.length', 'no greater than **30**']:
    if s not in fa: bad('addendum missing: ' + s)
if 'cannot be `hist.length`' not in fa: bad('addendum does not retire hist.length as the count')
if 'histShape.n' not in fa or 'pending' not in fa: bad('addendum does not mark n as pending')
for s in ['The count is the ring\'s **own** `n`', 'not** `hist.length`', '`n` entries', 'gaps no greater than 30']:
    if s not in fs: bad('spec missing: ' + s)
if 'n: <pending>' not in fs: bad('canonical block does not show n pending')
if 'histShape.n' not in fp and '`n` (one byte)' not in fp: bad('proposal does not name the ring count')

# the tests the audit asked for
for t in ['t_hist_wrap41', 't_hist_resumed', 't_hist_count', 't_hist_count_after_upgrade', 't_hist_gap', 't_hist_first_record']:
    if t not in add: bad('missing test: ' + t)
# the writer property is cited with its lines, and the pace ceiling with its
for s in ['sim.js:1721', 'sim.js:3501']:
    if s not in fa and s not in fs: bad('missing code citation: ' + s)

# relay integrity
ao = re.findall(r'^## (AUD-\d+)', ar, re.M)
do = re.findall(r'^## (DEV-\d+)', dr, re.M)
if ao[0] != 'AUD-026': bad('AUD head ' + str(ao[:2]))
if do[0] != 'DEV-026': bad('DEV head ' + str(do[:2]))
lines = ar.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-026'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()
if raw not in dr or norm not in dr: bad('DEV-026 hashes do not match AUD-026')
if 'superseded' not in dr: bad('DEV-026 does not identify superseded wording')

if 'const SAVE_VERSION = 2,' not in open('saves.js', encoding='utf-8').read(): bad('SAVE_VERSION changed')

for n in ['UI-001-P2-ADDENDUM-DATA-INTEGRITY.md', 'UI-001-P2-SPEC-FINAL.md', 'UI-001-P2-DATA-PROPOSAL.md', 'DEV-RESPONSE.md']:
    txt = L(n).split('\n'); i = 0
    while i < len(txt):
        if txt[i].startswith('|'):
            k = txt[i].count('|'); s = i + 1
            while i < len(txt) and txt[i].startswith('|'):
                if txt[i].count('|') != k: bad(f'{n}:{i+1} pipe count')
                i += 1
            if not txt[s].lstrip().startswith('| ---'): bad(f'{n}:{s+1} separator')
        else:
            i += 1

print('AUD/DEV:', ao[0], do[0], 'RESULT:', 'PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
