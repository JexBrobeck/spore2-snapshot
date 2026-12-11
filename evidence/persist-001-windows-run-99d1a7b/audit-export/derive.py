#!/usr/bin/env python3
"""PERSIST-AUD-01: text-readable audit export derived ONLY from the retained Linux
evidence of the qualified PERSIST-001 execution at harness 99d1a7b (archive pin
evidence-archive/persist-001 eb89066f9be133ad3580e066095caccb7ae4a104).

No simulation is run. Every exported record carries its source filename and the
sha256 of the original evidence file. Checkpoint receipts are re-verified here by
decompressing each retained .canonical.json.gz and hashing the bytes, the same
check research/persist-001/run.js verifiedCheckpoint() performs.

usage: python3 -I derive.py <EVIDENCE-LINUX dir> <EVIDENCE-SHA256SUMS> <out dir>
"""
import csv, gzip, hashlib, json, os, sys

EV, SUMS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(os.path.join(OUT, 'records'), exist_ok=True)
SHA = {}
for line in open(SUMS):
    h, n = line.split(None, 1)
    SHA[n.strip()] = h
order = json.load(open(os.path.join(EV, 'order.json')))

def load(name):
    return json.load(open(os.path.join(EV, name)))

def spec_cols(i):
    s = order[i]
    return {'index': i, 'population': s.get('count'), 'path': s.get('path'),
            'speed': s.get('speed'), 'seed': s.get('seed')}

def flat(prefix, obj, row):
    """Scalars only; lists become JSON text; nested dicts are flattened with '.'."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            flat(prefix + '.' + k if prefix else k, v, row)
    elif isinstance(obj, list):
        if all(not isinstance(x, (dict, list)) for x in obj):
            row[prefix] = json.dumps(obj)
        else:
            row[prefix + '#len'] = len(obj)
    else:
        row[prefix] = obj

def write_csv(name, rows):
    keys = []
    for r in rows:
        for k in r:
            if k not in keys:
                keys.append(k)
    with open(os.path.join(OUT, name), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        w.writerows(rows)

# ---------- full records as NDJSON (split near 4 MB) ----------
def dump_records(family, names):
    part, size, fh = 0, 0, None
    for n in names:
        line = json.dumps({'file': n, 'sha256': SHA[n], 'record': load(n)}, separators=(',', ':')) + '\n'
        if fh is None or size + len(line) > 4_000_000:
            if fh: fh.close()
            fh = open(os.path.join(OUT, 'records', '%s-%02d.ndjson' % (family, part)), 'w')
            part, size = part + 1, 0
        fh.write(line); size += len(line)
    if fh: fh.close()

N = len(order)
purity_names = ['purity-%d-%s.json' % (i, v) for i in range(N) for v in ('original', 'instrumented')]
attr_names = sorted(n for n in SHA if n.startswith('attribution-') and n.endswith('.json'))
perf_names = sorted(n for n in SHA if n.startswith('performance-') and n.endswith('.json') and '.canonical.' not in n)
other = [n for n in ['order.json', 'identity.json', 'passive-visible-inactive-control.json', 'desktop-verdicts.json'] if n in SHA]
dump_records('purity', purity_names)
dump_records('attribution', attr_names)
dump_records('performance', perf_names)
dump_records('other', other)

# ---------- checkpoint byte verification ----------
cache = {}
def verify(receipt):
    f = receipt['file']
    if f not in cache:
        raw = open(os.path.join(EV, f), 'rb').read()
        cache[f] = (hashlib.sha256(raw).hexdigest(), hashlib.sha256(gzip.decompress(raw)).hexdigest())
    gz_sha, content_sha = cache[f]
    return gz_sha, content_sha, content_sha == receipt['sha256']

def traj_hash(rep):
    t = [dict(fr, steps=[{k: v for k, v in st.items() if k != 'probe'} for st in fr['steps']]) for fr in rep['frames']]
    return hashlib.sha256(json.dumps(t, separators=(',', ':')).encode()).hexdigest()

receipts, pairs = [], []
def cmp(i, label, frame, a, b):
    ga, ca, oka = verify(a); gb, cb, okb = verify(b)
    receipts.append({**spec_cols(i), 'comparison': label, 'frame': frame,
                     'original_file': a['file'], 'original_declared': a['sha256'], 'original_content_sha256': ca,
                     'original_gz_sha256': ga, 'original_declared_matches_bytes': oka,
                     'instrumented_file': b['file'], 'instrumented_declared': b['sha256'], 'instrumented_content_sha256': cb,
                     'instrumented_gz_sha256': gb, 'instrumented_declared_matches_bytes': okb,
                     'equal': oka and okb and ca == cb})
    return oka and okb and ca == cb

for i in range(N):
    a, b = load('purity-%d-original.json' % i), load('purity-%d-instrumented.json' % i)
    ok = [cmp(i, 'initial-fixture', '', a['preparation']['fixture'], b['preparation']['fixture'])]
    row = {**spec_cols(i),
           'original_sha256': SHA['purity-%d-original.json' % i], 'instrumented_sha256': SHA['purity-%d-instrumented.json' % i]}
    for part in ('main', 'continuation'):
        if a.get(part) is None:
            row[part + '_present'] = False
            continue
        A, B = a[part], b[part]
        row[part + '_present'] = True
        row[part + '_trajectory_equal'] = traj_hash(A) == traj_hash(B)
        row[part + '_firstCompletion'] = '%s/%s' % (A['firstCompletion'], B['firstCompletion'])
        row[part + '_checkpoints'] = '%d/%d' % (len(A['checkpoints']), len(B['checkpoints']))
        row[part + '_frames'] = len(A['frames'])
        row[part + '_engineTick_calls'] = '%s/%s' % (A['engineTick']['calls'], B['engineTick']['calls'])
        row[part + '_patchSteps'] = '%s/%s' % (A.get('patchSteps'), B.get('patchSteps'))
        row[part + '_completedTransactions'] = '%s/%s' % (A.get('completedTransactions'), B.get('completedTransactions'))
        ok.append(row[part + '_trajectory_equal'] and len(A['checkpoints']) == len(B['checkpoints']))
        for (fa, sa), (fb, sb) in zip(A['checkpoints'], B['checkpoints']):
            ok.append(fa == fb and cmp(i, part + '-checkpoint', fa, sa, sb))
    ok.append(cmp(i, 'reload-state', '', a['loaded']['state'], b['loaded']['state']))
    row['saved_state_equal'] = a['saved']['state'] == b['saved']['state']
    ok.append(row['saved_state_equal'])
    if a['saved'].get('retained') or b['saved'].get('retained'):
        ok.append(bool(a['saved'].get('retained')) == bool(b['saved'].get('retained')))
        ok.append(cmp(i, 'pre-save-roamer', '', a['saved']['retained'], b['saved']['retained']))
        ok.append(cmp(i, 'restored-roamer', '', a['loaded']['retained'], b['loaded']['retained']))
    if a['main'].get('planted'):
        row['bank_plant_control'] = True
        ok.append(cmp(i, 'bank-plant', '', a['main']['planted'], b['main']['planted']))
        row['bank_plant_differs_from_checkpoint0'] = a['main']['planted']['sha256'] != a['main']['checkpoints'][0][1]['sha256']
    row['saved_bytes'] = '%s/%s' % (a['saved'].get('bytes'), b['saved'].get('bytes'))
    row['loadToNextDrawMs'] = '%s/%s' % (a['loaded'].get('loadToNextDrawMs'), b['loaded'].get('loadToNextDrawMs'))
    row['all_comparisons_equal'] = all(ok)
    pairs.append(row)
write_csv('purity-pairs.csv', pairs)
write_csv('purity-checkpoint-receipts.csv', receipts)

# ---------- attribution ----------
rows = []
for n in attr_names:
    _, i, r = n[:-5].split('-')
    row = {**spec_cols(int(i)), 'repeat': int(r), 'file': n, 'sha256': SHA[n]}
    flat('', load(n), row)
    rows.append(row)
write_csv('attribution.csv', rows)

# ---------- performance and support ----------
rows, support = [], {}
for n in perf_names:
    stem = n[len('performance-'):-5]
    i, r, variant = stem.split('-', 2)
    rec = load(n)
    row = {**spec_cols(int(i)), 'repeat': int(r), 'variant': variant, 'file': n, 'sha256': SHA[n],
           'startupMs': rec.get('startupMs')}
    flat('summary', rec.get('summary'), row)
    rows.append(row)
    reasons = (rec.get('summary') or {}).get('invalidReasons') or []
    key = (int(i), variant)
    s = support.setdefault(key, {**spec_cols(int(i)), 'variant': variant, 'trials': 0, 'invalid': 0, 'reasons': {}})
    s['trials'] += 1
    if reasons:
        s['invalid'] += 1
        for x in reasons:
            s['reasons'][x] = s['reasons'].get(x, 0) + 1
write_csv('performance.csv', rows)
write_csv('support-by-cell.csv', [dict(v, reasons=json.dumps(v['reasons'])) for _, v in sorted(support.items())])

# ---------- export manifest ----------
with open(os.path.join(OUT, 'EXPORT-SHA256SUMS'), 'w') as m:
    for root, _, files in os.walk(OUT):
        for f in sorted(files):
            p = os.path.join(root, f)
            if f == 'EXPORT-SHA256SUMS':
                continue
            m.write('%s  %s\n' % (hashlib.sha256(open(p, 'rb').read()).hexdigest(), os.path.relpath(p, OUT)))
print('pairs', len(pairs), 'all-equal', sum(r['all_comparisons_equal'] for r in pairs),
      'receipts', len(receipts), 'receipt-mismatch', sum(not r['equal'] for r in receipts),
      'attribution', len(attr_names), 'performance', len(perf_names))
