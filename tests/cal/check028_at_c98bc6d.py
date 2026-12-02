# HISTORICAL: asserts the specification as it stood at c98bc6d (n: <proposed>, why in {1,2}).
# Superseded by the director closure; fails by design. The current check is check036.py.
import re, hashlib, sys

ok = True
def L(n): return open('AI-COLLABORATION/' + n, encoding='utf-8').read()
def bad(m):
    global ok; ok = False; print('FAIL:', m)

add, sp, prop = (L('UI-001-P2-ADDENDUM-DATA-INTEGRITY.md'), L('UI-001-P2-SPEC-FINAL.md'), L('UI-001-P2-DATA-PROPOSAL.md'))
ar, dr = L('AUDITOR-RESPONSE.md'), L('DEV-RESPONSE.md')
fa, fs, fp = (' '.join(x.split()) for x in (add, sp, prop))

# 1. §6 matches the current proposal: n=0, and checkGame must change
if 'n: 0, cols: {}' not in fp: bad('proposal §6 migration line omits n: 0')
if '**`checkGame` must change:**' not in fp: bad('proposal §6 still implies checkGame needs no change')
if 'needs no change to accept' in fp: bad('proposal §6 retains the "no change" claim')
if 'I would still add explicit checks' in fp: bad('proposal §6 still treats validation as optional')
for s in ['≤ 30', '`n ≤ hist.length`']:
    if s not in fp: bad('proposal §6 validation paragraph missing: ' + s)

# 2. item 3 states the gap rule
if 'no consecutive gap exceeds 30 years' not in fa: bad('addendum item 3 lacks the 30-year gap rule')
if 'only strict increase and the' in fa and 'upper bound are checked' in fa: bad('item 3 still says only two checks')

# 3. no live document calls n pending
for name, flat in (('addendum', fa), ('spec', fs), ('proposal', fp)):
    for m in re.finditer(r'\bpending\b', flat, re.I):
        ctx = flat[max(0, m.start() - 90):m.start() + 60]
        bad(f'{name} still says pending near: …{ctx}…')
if 'n: <proposed>' not in fs: bad('canonical block does not show n: <proposed>')
if '`n: <proposed>`' not in fa: bad('addendum does not quote the proposed block')

# the invariant set is still intact
for name, flat in (('addendum', fa), ('spec', fs), ('proposal', fp)):
    for s in ['hist[hist.length − n + i]', 'n ≤ hist.length']:
        if s not in flat: bad(f'{name} lost the suffix contract: {s}')

# relay integrity
ao = re.findall(r'^## (AUD-\d+)', ar, re.M)
do = re.findall(r'^## (DEV-\d+)', dr, re.M)
if 'AUD-028' not in ao: bad('AUD-028 missing')
if 'DEV-028' not in do: bad('DEV-028 missing')
lines = ar.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-028'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()
if raw not in dr or norm not in dr: bad('DEV-028 hashes do not match AUD-028')

if 'const SAVE_VERSION = 2,' not in open('saves.js', encoding='utf-8').read(): bad('SAVE_VERSION changed')

for n in ['UI-001-P2-ADDENDUM-DATA-INTEGRITY.md', 'UI-001-P2-SPEC-FINAL.md', 'UI-001-P2-DATA-PROPOSAL.md',
          'AUDITOR-RESPONSE.md', 'DEV-RESPONSE.md']:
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
