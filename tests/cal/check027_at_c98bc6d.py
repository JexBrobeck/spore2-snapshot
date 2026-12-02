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
live = (('addendum', fa), ('spec', fs), ('proposal', fp))

# 1. no obsolete rule survives anywhere in the live documents
obsolete = [
    '`rows := hist.length` — a count',
    'exactly `hist.length` entries',
    'corresponds to `hist[i]`',
    'no field is added',
    'firstYear − yearStep() ≤ hist[0].y ≤ firstYear',
]
for name, flat in live:
    for s in obsolete:
        if s in flat: bad(f'{name} still contains obsolete rule: {s}')

# the single allowed mention is the retirement itself, in §B.1
hits = [m.start() for m in re.finditer(re.escape('rows := hist.length'), fa)]
for h in hits:
    if 'wrong' not in fa[h:h + 160] and 'withdrawn' not in fa[h:h + 160]:
        bad('an unexplained `rows := hist.length` survives')

# 2. the n contract, in all three documents
for name, flat in live:
    for s in ['0 ≤ n ≤ 40', 'n ≤ hist.length', 'hist[hist.length − n + i]']:
        if s not in flat: bad(f'{name} missing the n contract: {s}')
if 'exactly `n` entries' not in fa: bad('addendum does not make columns equal n')
if 'Two separate validations, not one' not in fa: bad('addendum does not separate hist integrity from the ring count')

# 3. the canonical block states n as proposed, not absent
if 'n: <pending>' in fs or 'n: <proposed>' not in fs:
    bad('canonical block does not show n as proposed')
if 'proposed schema\naddition awaiting the director\'s approval' not in sp and 'proposed schema addition awaiting the director\'s approval' not in fs:
    bad('spec does not call n proposed')

# 4. numbering: one item per number, 1..9
nums = [int(m.group(1)) for m in re.finditer(r'^(\d)\. \*\*', add, re.M)]
block = nums[-9:] if len(nums) >= 9 else nums
if sorted(set(block)) != list(range(1, 10)): bad('validation list numbering is not 1..9: ' + str(block))

# 5. tests for the new contract
for t in ['t_hist_hist_corrupt', 't_hist_n_over_hist', 't_hist_column_len', 't_hist_alignment', 't_hist_suffix_advance',
          't_hist_count_after_upgrade', 't_hist_wrap41', 't_hist_resumed', 't_hist_first_record', 't_hist_gap']:
    if t not in add: bad('missing test: ' + t)
if 'index *i* is `hist[hist.length − n + i]`' not in fa: bad('test table does not state the suffix rule')

# 6. relay integrity
ao = re.findall(r'^## (AUD-\d+)', ar, re.M)
do = re.findall(r'^## (DEV-\d+)', dr, re.M)
if 'AUD-027' not in ao: bad('AUD-027 missing')
if 'DEV-027' not in do: bad('DEV-027 missing')
lines = ar.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-027'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()
if raw not in dr or norm not in dr: bad('DEV-027 hashes do not match AUD-027')
if 'superseded' not in dr: bad('DEV-027 does not identify superseded wording')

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
