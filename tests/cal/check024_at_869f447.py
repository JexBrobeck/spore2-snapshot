# HISTORICAL: this asserts the document state at 869f447. AUD-025 superseded the marker-null rule, the
# hist[0].y >= firstYear rule and the two-shape empty-history rule, so this fails by design against current texts.
# Current checks: check022.py, check023.py (presence), check025.py (authoritative).
import re, hashlib, sys

ok = True
def L(n): return open('AI-COLLABORATION/' + n, encoding='utf-8').read()
def bad(m):
    global ok; ok = False; print('FAIL:', m)

add = L('UI-001-P2-ADDENDUM-DATA-INTEGRITY.md')
sp = L('UI-001-P2-SPEC-FINAL.md')
prop = L('UI-001-P2-DATA-PROPOSAL.md')
ar, dr = L('AUDITOR-RESPONSE.md'), L('DEV-RESPONSE.md')
flat_add, flat_sp, flat_prop = (' '.join(x.split()) for x in (add, sp, prop))

# 1. the false identity is gone everywhere it was asserted as a rule
for name, txt, flat in (('addendum', add, flat_add), ('spec', sp, flat_sp)):
    if 'firstYear === hist[0].y' in flat or 'firstYear` must equal `hist[0].y' in flat:
        bad(f'{name} still equates firstYear with the oldest row')
    if 'hist[0].y' not in flat: bad(f'{name} no longer mentions the oldest retained row')

# 2. the permanent-start meaning is stated, with the relationship
for s in ['permanent recording-start year', 'never moves']:
    if s not in flat_add: bad('addendum missing: ' + s)
for s in ['permanent recording-start year', 'hist[0].y ≥ firstYear']:
    if s not in flat_add and s not in flat_sp: bad('missing start-marker relationship: ' + s)
if 'permanent' not in flat_sp: bad('spec does not name firstYear as permanent')

# 3. firstGeo validated, never defaulted
for s in ['firstGeo', 'geoYears', '**exactly when**']:
    if s not in flat_add: bad('addendum missing firstGeo rule: ' + s)
for s in ['firstGeo', '0 … geoYears', 'null` exactly when `firstYear` is `null`']:
    if s not in flat_sp and s not in flat_add: bad('missing firstGeo rule: ' + s)
if 'ever defaulted' not in flat_add and 'never defaulted' not in flat_sp: bad('no explicit no-default rule')

# 4. empty history: both valid shapes, and the withdrawal of the old rule
for s in ['Recording has not begun', 'no year has completed since', 'conflated them', 'malformed. That was wrong']:
    if s not in flat_add: bad('addendum empty-history detail missing: ' + s)
for s in ['Not yet begun', 'no completed year since']:
    if s not in flat_sp and s not in flat_add: bad('empty-history case missing: ' + s)
if 'a numeric `firstYear` with no rows (a year the record cannot show)' in flat_add:
    bad('addendum still calls a numeric firstYear with no rows malformed')
if 'A numeric `firstYear` with no rows' in flat_sp:
    bad('spec still calls a numeric firstYear with no rows malformed')

# 5. proposal keeps its original meaning and fixes the empty cols literal
if 'the planet\'s own clock' not in flat_prop: bad('proposal lost the migration clock')
if 'cols: []' in flat_prop: bad('proposal still has cols: []')
if 'firstYear` never moves' not in flat_prop and 'never moves' not in flat_prop:
    bad('proposal does not state that the start marker is permanent')

# 6. relay integrity
ao = re.findall(r'^## (AUD-\d+)', ar, re.M)
do = re.findall(r'^## (DEV-\d+)', dr, re.M)
if ao[0] != 'AUD-024': bad('AUD head ' + str(ao[:2]))
if do[0] != 'DEV-024': bad('DEV head ' + str(do[:2]))
lines = ar.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-024'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()
if raw not in dr or norm not in dr: bad('DEV-024 hashes do not match AUD-024')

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
