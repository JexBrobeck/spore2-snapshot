# transition test for the tombstone accounting (AUD-035).
# Test-side identity only: nothing here is a save-decodable invariant.
CAP, SAT = 256, 65535


class Ring:
    def __init__(s):
        s.r, s.A, s.D = [], 0, 0
        s.log = []

    def write(s, id):
        replaced = id in s.r
        if replaced:
            s.r.remove(id)        # replacement: moves to newest, admits nothing
        else:
            s.A += 1              # admission (includes a re-admission after a drop)
        dropped = None
        if len(s.r) >= CAP:       # only an admission can reach here when full
            dropped = s.r.pop(0)
            s.D += 1
        s.r.append(id)
        s.log.append((id, replaced, dropped))
        return replaced, dropped

    @property
    def T(s):
        return min(s.D, SAT)

    def check(s):
        L = len(s.r)
        assert L <= CAP, ('capacity', L)
        assert len(set(s.r)) == L, 'duplicate active id'
        assert L + s.D == s.A, ('conservation', L, s.D, s.A)
        if s.D <= SAT:
            assert L + s.T == s.A, ('pre-saturation', L, s.T, s.A)
        else:
            assert L + s.T < s.A, ('post-saturation', L, s.T, s.A)
        assert s.T <= SAT
        return L, s.T, s.A, s.D


r = Ring()

# 1. admission
r.write(7)
assert r.check() == (1, 0, 1, 0)
# 2. replacement is not an admission, and it moves the entry to newest
assert r.write(7) == (True, None)
assert r.check() == (1, 0, 1, 0) and r.r == [7]
# 3. fill to capacity: 255 more admissions, no drops
for i in range(1, 256):
    r.write(1000 + i)
assert r.check() == (256, 0, 256, 0)
# 4. admission at capacity drops the oldest and only that one
oldest = r.r[0]
assert r.write(4242) == (False, oldest)
assert oldest not in r.r and r.check() == (256, 1, 257, 1)
# 5. replacement at capacity: no admission, no drop
assert r.write(4242) == (True, None)
assert r.check() == (256, 1, 257, 1) and r.r[-1] == 4242
# 6. drop then re-admission counts as a new admission
admissionsBefore = r.A
for i in range(500):
    r.write(5000 + i)
assert 4242 not in r.r, 'the entry should have been dropped by now'
replaced, dropped = r.write(4242)          # the ring is full, so this admission drops the oldest
assert replaced is False and dropped is not None
assert r.A == admissionsBefore + 501, ('re-admission', r.A - admissionsBefore)
assert r.r[-1] == 4242
r.check()
# 7. saturation: keep admitting until the drop counter must latch
while r.D <= SAT:
    r.write(900000 + r.A)
L, T, A, D = r.check()
assert D > SAT and T == SAT
assert L + T < A, 'the saturated sum must be a strict lower bound'
assert (A - (L + T)) == D - T, 'the deficit is exactly the drops the counter cannot report'
# 8. and a thousand replacements at capacity change neither admission nor drop counts
a0, d0 = r.A, r.D
for i in range(1000):
    r.write(r.r[0])
assert (r.A, r.D) == (a0, d0) and len(r.r) == CAP
r.check()

print('transitions OK: admissions', r.A, 'drops', r.D, 'len', len(r.r), 'T', r.T,
      'deficit', r.A - (len(r.r) + r.T), '== D - T', r.D - r.T)
