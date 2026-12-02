# Documentation check for the authoritative UI-001-P2 specification (after director closure).
#   python3 tests/cal/check036.py
# Supersedes check023/027/028, which assert the pre-closure spec (n: <proposed>, why in {1,2}) and are kept,
# failing by design, as the record of those commits.
import re, sys

ok = True


def bad(m):
    global ok
    ok = False
    print('FAIL:', m)


def read(p):
    return open(p, encoding='utf-8').read()


spec = read('AI-COLLABORATION/UI-001-P2-SPEC-FINAL.md')
pkg = read('AI-COLLABORATION/UI-001-P2-DECISION-PACKAGE.md')
flat = ' '.join(spec.split())

# one authoritative specification, and it says so
for s in ['single implementation specification', 'this file wins', 'not authorised',
          'no `t_hist_*` test has run against the game', 'SAVE_VERSION` is still `2`']:
    if s not in flat:
        bad('spec missing: ' + s)

# schema block: no retired fields
block = spec.split('```')[1]
for gone in ['seq', 'deathsEvicted']:
    if gone in block:
        bad('canonical block still carries ' + gone)
for live in ['tomb', 'why: Uint8Array(256)', 'tombDropped']:
    if live not in block:
        bad('canonical block missing ' + live)

# accepted decisions present, superseded ones gone
for s in ['why === 1', 'NO_SHAPE', '0xFFFFFFFF', '524,288', '255 × 257', 'hist.length ≤ 41',
          'observed compatibility ceiling', '21 B', 'latch', '5,130', 'extrapolation', 'provisional']:
    if s not in flat:
        bad('spec missing: ' + s)
for stale in ['why ∈ {1, 2}', 'why is 1 or 2', 'n: <proposed>', '0 ≤ n ≤ 40', 'seq']:
    if stale == 'seq':
        continue  # allowed only in the withdrawal note; the block check above covers the schema
    if stale in flat:
        bad('spec still carries superseded rule: ' + stale)

# the withdrawn equations must appear only as withdrawn
for phrase in ['deathsEvicted', 'len(next)']:
    if phrase in spec and 'withdrawn' not in flat:
        bad('withdrawn claim present without a withdrawal: ' + phrase)

# package keeps the closure record
for s in ['## 7. Addendum', 'Q1 approved', '0.1000', '5,130']:
    if s not in ' '.join(pkg.split()):
        bad('package addendum missing: ' + s)

# tables well formed, in both documents
for name, txt in (('spec', spec), ('package', pkg)):
    t = txt.split('\n')
    i = 0
    while i < len(t):
        if t[i].startswith('|'):
            k = t[i].count('|')
            head = i + 1
            while i < len(t) and t[i].startswith('|'):
                if t[i].count('|') != k:
                    bad(f'{name}:{i + 1} pipe count')
                i += 1
            if not t[head].lstrip().startswith('| ---'):
                bad(f'{name}:{head + 1} separator')
        else:
            i += 1

# no code, format or version change
if 'const SAVE_VERSION = 2,' not in read('saves.js'):
    bad('SAVE_VERSION changed')

print('CHECK036', 'PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
