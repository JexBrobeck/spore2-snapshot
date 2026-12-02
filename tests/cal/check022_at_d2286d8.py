# HISTORICAL snapshot: asserts the document state at d2286d8. Later AUD items superseded parts of it, so it
# fails by design against current texts. Authoritative check: check026.py (plus check023.py for the
# classification/history requirements that survived).
import re, hashlib, sys

ok = True
def L(n): return open('AI-COLLABORATION/' + n, encoding='utf-8').read()
def bad(m):
    global ok; ok = False; print('FAIL:', m)

add = L('UI-001-P2-ADDENDUM-DATA-INTEGRITY.md')
for h in ['## A.', '## B.', '## C.', '## D.']:
    if h not in add: bad('addendum missing ' + h)
for s in ['namesDropped === 0', 'tombDropped === 0', 'hist.length', 'hist[0].y', 'ACCEPTED',
          't_hist_trunc_all', 't_hist_missing_field', 'implementation-time', 'no new scalar' if False else 'No new scalar']:
    if s not in add: bad('addendum missing: ' + s)

sp = L('UI-001-P2-SPEC-FINAL.md')
for s in ['tombDropped === 0', 'hist[0].y', 'whether it was ever recorded cannot be determined',
          'rows := hist.length', 'Absence only proves absence']:
    if s not in sp: bad('spec missing: ' + s)
if 'no `histNames` entry, and not in `nameLost`' in sp: bad('spec still carries the unsound never-recorded rule')
for s in ['five of seven', 'no field is added']:
    if s.lower() not in sp.lower(): bad('spec missing: ' + s)

if 'hist.length' not in L('UI-001-P2-DATA-PROPOSAL.md'): bad('proposal lacks the validation note')

ar, dr = L('AUDITOR-RESPONSE.md'), L('DEV-RESPONSE.md')
ao = re.findall(r'^## (AUD-\d+)', ar, re.M)
do = re.findall(r'^## (DEV-\d+)', dr, re.M)
if 'AUD-022' not in ao: bad('AUD-022 missing')
if 'DEV-022' not in do: bad('DEV-022 missing')

lines = ar.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-022'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()
if raw not in dr or norm not in dr: bad('DEV-022 hashes do not match AUD-022')

if 'const SAVE_VERSION = 2,' not in open('saves.js', encoding='utf-8').read(): bad('SAVE_VERSION changed')
if 'checkGame' not in add or 'checkGame' not in sp: bad('checkGame not named in addendum/spec')

for n in ['UI-001-P2-ADDENDUM-DATA-INTEGRITY.md', 'UI-001-P2-SPEC-FINAL.md', 'DEV-RESPONSE.md',
          'UI-001-P2-DATA-PROPOSAL.md', 'UI-001-P2-FINAL-VALIDATION.md']:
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
