# HISTORICAL: asserts the specification as it stood at c98bc6d (n: <proposed>, why in {1,2}).
# Superseded by the director closure; fails by design. The current check is check036.py.
import re, hashlib, sys

ok = True
def L(n): return open('AI-COLLABORATION/' + n, encoding='utf-8').read()
def bad(m):
    global ok; ok = False; print('FAIL:', m)

add = L('UI-001-P2-ADDENDUM-DATA-INTEGRITY.md')
flat = ' '.join(add.split())
sp = L('UI-001-P2-SPEC-FINAL.md')
ar, dr = L('AUDITOR-RESPONSE.md'), L('DEV-RESPONSE.md')

# 1. precedence: chain before tomb, and no collapsed row
if 'the id is in `tomb`, `chain` or `shape`' in add: bad('addendum still collapses chain/shape into evicted')
for s in ['`held`', '`chain only`', 'in `chain`, and has a shape', 'in `chain`, and has no shape',
          'in `tomb`, and not in `chain`', 'The order is the whole rule', 'never `evicted`']:
    if s not in add and s not in flat: bad('addendum missing precedence detail: ' + s)
# the precedence must be readable from the order of rows
rows = [l for l in add.split('\n') if l.startswith('| ') and '`held`' in l or l.startswith('| ') and '`chain only`' in l]
if len(rows) < 2: bad('held/chain-only rows not found')

# 2. the retraction and the validation list
if '`hist` is validated by `checkGame`' in flat: bad('addendum still claims existing checkGame validates hist')
for s in ['does not mention `hist`', 'saves.js:194–195', 'typed array', 'integer, finite `y`',
          'increases strictly', 'never a zero']:
    if s not in add and s not in flat: bad('addendum missing validation requirement: ' + s)

# 3. empty-history rule, in both documents
for doc, name in ((' '.join(add.split()), 'addendum'), (' '.join(sp.split()), 'spec')):
    for s in ['firstYear', 'No year is invented', 'no lineages', '`frozen`']:
        if s not in doc: bad(f'{name} missing empty-history detail: ' + s)

# 4. spec agrees on classification
for s in ['`held`', '`chain only`', 'in `tomb` (and not in `chain`)']:
    if s not in sp: bad('spec missing: ' + s)
if 'hist` must be validated before it is trusted' not in sp: bad('spec missing the hist validation rule')

# 5. relay integrity
ao = re.findall(r'^## (AUD-\d+)', ar, re.M)
do = re.findall(r'^## (DEV-\d+)', dr, re.M)
if 'AUD-023' not in ao: bad('AUD-023 missing')
if 'DEV-023' not in do: bad('DEV-023 missing')
lines = ar.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-023'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()
if raw not in dr or norm not in dr: bad('DEV-023 hashes do not match AUD-023')

if 'const SAVE_VERSION = 2,' not in open('saves.js', encoding='utf-8').read(): bad('SAVE_VERSION changed')

for n in ['UI-001-P2-ADDENDUM-DATA-INTEGRITY.md', 'UI-001-P2-SPEC-FINAL.md', 'DEV-RESPONSE.md']:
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
