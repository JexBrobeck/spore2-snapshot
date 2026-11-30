# HISTORICAL snapshot: asserts the document state at 1945c54. Later AUD items superseded parts of it, so it
# fails by design against current texts. Authoritative check: check026.py (plus check023.py for the
# classification/history requirements that survived).
import re, hashlib, sys

ok = True
def L(n): return open('AI-COLLABORATION/' + n, encoding='utf-8').read()
def bad(m):
    global ok; ok = False; print('FAIL:', m)

add, sp, prop = (L('UI-001-P2-ADDENDUM-DATA-INTEGRITY.md'), L('UI-001-P2-SPEC-FINAL.md'), L('UI-001-P2-DATA-PROPOSAL.md'))
ar, dr = L('AUDITOR-RESPONSE.md'), L('DEV-RESPONSE.md')
fa, fs, fp = (' '.join(x.split()) for x in (add, sp, prop))

# 1. no null marker anywhere as a valid state; migration stamps integers
for name, flat in (('addendum', fa), ('spec', fs), ('proposal', fp)):
    if 'firstYear === null' in flat: bad(f'{name} still allows a null firstYear')
    if 'firstYear: <year | null>' in flat: bad(f'{name} still types firstYear as nullable')
for s in ['firstGeo === null', 'firstYear: null', 'firstGeo: null']:
    if s in fa or s in fs: bad('null marker still described as valid: ' + s)
if 'never `null`' not in fa and 'never null' not in fa: bad('addendum does not state markers are never null')
if 'no valid save produces a null marker' not in fa and 'no valid save produces a null marker' not in fs:
    bad('no statement that a null marker is malformed')
if 'present `histShape` with a null marker is refused' not in fs: bad('spec lacks the null-marker refusal')

# 2. the first-row rule: window, not '>'
for s in ['firstYear − yearStep() ≤ hist[0].y ≤ firstYear', 'y === firstYear', 'sim.js:1721']:
    if s not in fa: bad('addendum missing first-row window detail: ' + s)
for name, flat in (('addendum', fa), ('proposal', fp)):
    for m in re.finditer(re.escape('hist[0].y > firstYear'), flat):
        before = flat[max(0, m.start() - 40):m.start()]
        if not re.search(r'\bnot\b[^.]{0,20}$', before): bad(f'{name} still asserts the strict inequality as a rule')
if 'firstYear − yearStep() ≤ hist[0].y ≤ firstYear' not in fp: bad('proposal lacks the window rule')
if 'equality with `firstYear` is the normal case' not in fp: bad('proposal does not say equality is normal')
for t in ['t_hist_first_row', 't_hist_first_row_resumed', 't_hist_first_row_early', 't_hist_start_marker']:
    if t not in add: bad('missing test: ' + t)

# 3. cols is an object in the migration sentence
if '`cols` =\n`[]`' in prop or 'cols = []' in fp: bad('proposal migration sentence still has cols = []')
if '`cols` =\n`{}`' not in prop: bad('proposal migration sentence does not write cols = {}')
if 'cols: {}' not in prop: bad('proposal lost cols: {}')

# 4. relay integrity
ao = re.findall(r'^## (AUD-\d+)', ar, re.M)
do = re.findall(r'^## (DEV-\d+)', dr, re.M)
if ao[0] != 'AUD-025': bad('AUD head ' + str(ao[:2]))
if do[0] != 'DEV-025': bad('DEV head ' + str(do[:2]))
lines = ar.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-025'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()
if raw not in dr or norm not in dr: bad('DEV-025 hashes do not match AUD-025')
for s in ['DEV-024` asserted', 'superseded']:
    if s not in dr: bad('DEV-025 does not name what it supersedes: ' + s)

if 'const SAVE_VERSION = 2,' not in open('saves.js', encoding='utf-8').read(): bad('SAVE_VERSION changed')

for n in ['UI-001-P2-ADDENDUM-DATA-INTEGRITY.md', 'UI-001-P2-SPEC-FINAL.md', 'UI-001-P2-DATA-PROPOSAL.md', 'DEV-RESPONSE.md']:
    txt = L(n).split('\n'); i = 0
    while i < len(txt):
        if txt[i].startswith('|'):
            k = txt[i].count('|'); s = i + 1
            while i < len(txt) and txt[i].startswith('|'):
                if txt[i].count('|') != k: bad(f'{n}:{i+1} pipe count')
                i += 1
            if not txt[s].lstrip().startswith('| ---'): bad(f'{n}:{s+1} missing separator')
        else:
            i += 1

print('AUD/DEV:', ao[0], do[0], 'RESULT:', 'PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
