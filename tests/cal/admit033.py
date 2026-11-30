# isolated proposed-logic check for the corrected admission accounting (AUD-033)
import random
CAP, SAT = 256, 65535
def run(seed, ops):
    rnd = random.Random(seed); ring = []; A = D = 0
    for _ in range(ops):
        id = rnd.choice(ring) if ring and rnd.random() < 0.45 else rnd.randrange(10**6)
        if id in ring: ring.remove(id)          # replacement: remove first, no admission
        else: A += 1                            # admission (incl. reinsertion after a drop)
        if len(ring) >= CAP: ring.pop(0); D += 1
        ring.append(id)
        L, T = len(ring), min(D, SAT)
        assert L + D == A and len(set(ring)) == L, (seed, L, D, A)
        assert (L + T == A) if D <= SAT else (L + T < A), (seed, L, T, A)
    return A, D, len(ring), min(D, SAT)
for s, n in ((1, 5000), (7, 200000), (99, 2000000)):
    print('seed', s, 'ops', n, 'admissions/drops/len/T', run(s, n))
