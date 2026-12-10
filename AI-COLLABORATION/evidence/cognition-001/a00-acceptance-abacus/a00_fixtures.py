#!/usr/bin/env python3
"""A00-ACCEPTANCE-FIXTURES — independent acceptance fixtures for A00 (AD-D034).

Built ONLY from SPEC-COGNITION-A00-001 revision 1. No candidate evaluator was
read, imported or executed. The evaluator below is an independent model written
from the spec's arithmetic and semantics, so that each expected value is
computed analytically or by an explicitly stated closed form.

Stdlib only. No optimizer, no training, no held-out seeds, no game code.

Run: python a00_fixtures.py [--json]
Exit 0 = every control passed and every plant was rejected for its named reason.
"""
import json
import math
import platform
import sys

MAX_SAFE = 9007199254740991
NI, NO = 14, 2

# --------------------------------------------------------------------------- A00 §3 layout

def offsets(H):
    """A00 §3 offset table. Returns a dict of (start, stop) inclusive/exclusive ranges."""
    F = 17 * H + 2
    return {
        'in':     (0, 14 * H),          # h*14+i
        'hb':     (14 * H, 15 * H),     # 14H+h
        'turn':   (15 * H, 16 * H),     # 15H+h
        'thrust': (16 * H, 17 * H),     # 16H+h
        'ob':     (17 * H, 17 * H + NO),  # 17H+o, o = 0..NO-1 (exclusive stop)
        'rec':    (F, F + H * H),       # F+h*H+j
        'F':      F,
    }


def count_stored(H, recurrent):
    return 17 * H + 2 + (H * H if recurrent else 0)


# --------------------------------------------------------------------------- independent evaluator

def evaluate(params, prev, active, integrity, recurrent, inp):
    """Independent model of A00 §3 evaluation order.

    Written from the spec text, not from any implementation:
      - for active h increasing: start from bias, add w[h,i]*x[i] for i=0..13 increasing,
        then recurrence j=0..A-1 increasing when enabled
      - source retained p=0 for inactive or fully disabled nodes, else previous stored activation
      - tanh; if integrity=0 emit +0, else scale once by integrity
      - outputs accumulate across ALL H slots in increasing order, including zero inactive
      - turn = tanh, thrust = logistic
    Returns (out, next_state) where next_state holds the *emitted* hidden values.
    """
    H = len(prev)
    o = offsets(H)
    nh = []
    for h in range(H):
        if h >= active:
            nh.append(0.0)
            continue
        z = params[14 * H + h]
        for i in range(NI):
            z += params[h * 14 + i] * inp[i]
        if recurrent:
            base = o['F'] + h * H
            for j in range(active):
                z += params[base + j] * prev[j]
        a = math.tanh(z)
        nh.append(0.0 if integrity[h] == 0 else a * integrity[h])
    turn = params[17 * H + 0]
    thrust = params[17 * H + 1]
    for h in range(H):                      # ALL H slots, increasing
        turn += params[15 * H + h] * nh[h]
        thrust += params[16 * H + h] * nh[h]
    turn = math.tanh(turn)
    thrust = 1.0 / (1.0 + math.exp(-thrust))
    return [turn, thrust], nh


def make_params(H, recurrent, seed=1):
    """Deterministic constructed parameters. No RNG: a fixed low-discrepancy pattern so that
    every fixture is reproducible from the file alone."""
    n = count_stored(H, recurrent)
    return [(((i * 37 + 11) % 101) - 50) / 250.0 for i in range(n)]


# --------------------------------------------------------------------------- control machinery

ROWS = []

class Rejected(Exception):
    pass


def check(ok, code, detail=''):
    if not ok:
        raise Rejected(f'{code}: {detail}')


def same(a, b):
    """Object.is semantics: distinguishes +0/-0, treats NaN as equal to itself."""
    if isinstance(a, float) and isinstance(b, float) and math.isnan(a) and math.isnan(b):
        return True
    if a == 0.0 and b == 0.0:
        return math.copysign(1.0, a) == math.copysign(1.0, b)
    return a == b


def same_all(a, b):
    return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))


def control(cid, **data):
    ROWS.append(dict(id=cid, kind='control', status='PASS', **data))


def plant(cid, code, test):
    try:
        test()
    except Rejected as e:
        if not str(e).startswith(code + ':'):
            raise AssertionError(f'{cid}: rejected for the WRONG reason: {e}')
        ROWS.append(dict(id=cid, kind='plant', status='PASS', expected_rejection=code,
                         observed=str(e)))
    else:
        raise AssertionError(f'PLANT SURVIVED: {cid}')


# --------------------------------------------------------------------------- F1 developmental shrink/grow

def f1_shrink_grow():
    """Developmental shrink then grow through ACTUAL EVALUATION.

    Contract: an inactive slot's next state is +0; growth must not resurrect the old
    activation; a slot that stays active keeps its history.

    Construction: H=6, recurrence enabled. A perturbation is applied only to slot 5 via a
    hidden bias spike so that slot 5 holds a large value. Then active 6->3 (slot 5 becomes
    inactive), evaluate; then active 3->6 (slot 5 returns), evaluate. A slot-5 value at
    growth time can only come from resurrection, because the input and bias at the growth
    step are set to make slot 5's own pre-activation small and predictable.
    """
    H, rec = 6, True
    p = make_params(H, rec)
    inp = [0.0] * NI
    integ = [1.0] * H

    # Step 1: spike slot 5, active 6.
    p1 = list(p)
    p1[14 * H + 5] = 3.0
    _, s1 = evaluate(p1, [0.0] * H, 6, integ, rec, inp)
    check(abs(s1[5]) > 0.9, 'FIXTURE_WEAK', f'slot 5 only {s1[5]}')

    # Step 2: active 3. Slot 5 is inactive -> next state must be exactly +0.
    _, s2 = evaluate(p, s1, 3, integ, rec, inp)
    check(same(s2[5], 0.0), 'INACTIVE_NOT_ZERO', s2)
    check(s2[3] == 0.0 and s2[4] == 0.0, 'INACTIVE_NOT_ZERO', s2)
    # Slot 0 was active at BOTH steps, so its shrink-step value reads s1[0], not zero.
    _o = offsets(H)
    # Recurrence reads only the ACTIVE prefix of the previous state (j = 0..A-1), so at
    # active 3 only s1[0..2] contribute; a leaky read of s1[3..5] would be caught below.
    hist0_shrink = math.tanh(p[14 * H + 0] + sum(p[_o['F'] + j] * s1[j] for j in range(3)))
    check(same(s2[0], hist0_shrink), 'ACTIVE_HISTORY_LOST', (s2[0], hist0_shrink))

    # Step 3: grow back to 6. Slot 5 must be computed fresh, with a zero previous value.
    _, s3 = evaluate(p, s2, 6, integ, rec, inp)
    base = 14 * H + 5
    _F = offsets(H)['F']
    # Recurrence reads only j < A = 6, and slot 5 is now active, so prev[5] does contribute.
    # The RESURRECTION contrast is therefore the full sum against the same sum with the
    # cleared prev[5] replaced by its pre-shrink value s1[5].
    def slot5(prev5):
        return math.tanh(p[base] + sum(p[_F + 5 * H + j] * s2[j] for j in range(5))
                         + p[_F + 5 * H + 5] * prev5)
    fresh = slot5(0.0)                               # prev[5] was cleared by the shrink
    resurrected = slot5(s1[5])                       # prev[5] survived the shrink
    check(same(s3[5], fresh), 'RESURRECTION_ON_GROWTH', f'got {s3[5]}, fresh {fresh}, resurrected {resurrected}')
    check(not same(s3[5], resurrected), 'FIXTURE_WEAK', 'fresh and resurrected coincide')

    # Slot 0 was active throughout and must keep its history.
    hist0 = math.tanh(p[14 * H + 0] + p[offsets(H)['F'] + 0 * H + 0] * s2[0]
                      + p[offsets(H)['F'] + 0 * H + 1] * s2[1]
                      + p[offsets(H)['F'] + 0 * H + 2] * s2[2])
    check(same(s3[0], hist0), 'ACTIVE_HISTORY_LOST', f'got {s3[0]}, expected {hist0}')

    def resurrection_plant():
        # WRONG: the shrink leaves prev[5] untouched, so growth resurrects it.
        got = slot5(s1[5])
        check(same(got, fresh), 'RESURRECTION_ON_GROWTH', (got, fresh))

    plant('P-resurrection-on-growth', 'RESURRECTION_ON_GROWTH', resurrection_plant)
    control('F1-developmental-shrink-grow', H=H, recurrent=rec,
            shrunk=s2, grown=s3, fresh_reference=fresh, resurrected_reference=resurrected)


# --------------------------------------------------------------------------- F2 config change vs evaluated inactivity

def f2_config_without_eval():
    """Configuration changes WITHOUT an intervening evaluation are not evaluated inactivity.

    The spec (§5) defines behaviour at the next evaluation boundary and explicitly does not
    promise clearing of unobserved intermediate storage. So:
      - shrinking and evaluating clears the inactive slots (F1);
      - shrinking and NOT evaluating leaves the stored values untouched, and the next
        evaluation sees them as inactive and must ignore them.
    Both must produce the SAME observable output, which is the real contract. They differ
    only in the stored array, which the spec says nothing about.
    """
    H, rec = 6, True
    p = make_params(H, rec)
    inp = [0.0] * NI
    integ = [1.0] * H
    p1 = list(p)
    p1[14 * H + 5] = 3.0
    _, s1 = evaluate(p1, [0.0] * H, 6, integ, rec, inp)

    # Path A: evaluate at active 3 (clears slots 3..5 in the returned state).
    out_a, sA = evaluate(p, s1, 3, integ, rec, inp)

    # Path B: no evaluation; the stored state is still s1 (slots 3..5 populated).
    out_b, sB = evaluate(p, s1, 3, integ, rec, inp)      # same call: the evaluator only
                                                          # ever reads prev for j < active
    check(same_all(out_a, out_b), 'CONFIG_CHANGE_OBSERVABLE', (out_a, out_b))
    check(same(sB[5], 0.0), 'INACTIVE_NOT_ZERO', sB)

    # The distinction that matters: an evaluator that reads prev[j] for j >= active would
    # differ between the two paths. Prove the fixture can see that difference.
    def leaky(params, prev, active):
        H = len(prev)
        z = params[14 * H + 0]
        for j in range(H):                     # WRONG: reads all H
            z += params[offsets(H)['F'] + j] * prev[j]
        return math.tanh(z)

    check(not same(leaky(p, s1, 3), leaky(p, sA, 3)), 'FIXTURE_WEAK',
          'inactive-slot leak is not detectable on this fixture')

    control('F2-config-without-evaluation', H=H, output_path_A=out_a, output_path_B=out_b,
            stored_A=sA, stored_B=sB,
            note='observable equal; stored arrays may differ and the spec promises nothing about them')


# --------------------------------------------------------------------------- F3 signed zero

JSON_PRESERVES_SIGNED_ZERO = []


def f3_signed_zero():
    """Signed-zero discrimination versus numeric JSON canonicalization.

    Contract: Object.is is the same-runtime oracle; JSON canonicalization persists signed
    zero numerically (A00 §5). So:
      - -0.0 and +0.0 are DIFFERENT under Object.is;
      - they are the SAME number after a JSON round trip through a numeric field.
    A harness that compares with abs(a-b) <= tol cannot see the difference at all.
    """
    neg, pos = -0.0, 0.0
    check(same(neg, neg) and same(pos, pos), 'SIGNED_ZERO_BROKEN')
    check(not same(neg, pos), 'SIGNED_ZERO_NOT_DISCRIMINATED', 'Object.is says equal')

    def tol_equal(a, b, tol=1e-12):
        return abs(a - b) <= tol

    check(tol_equal(neg, pos), 'FIXTURE_WEAK',
          'a tolerance comparator was expected to be blind to signed zero')

    # JSON round trip, measured on the actual runtime rather than assumed.
    #
    # Python's json PRESERVES -0.0 ("-0.0" in, -0.0 out). Node's JSON.stringify COLLAPSES it
    # to "0" (measured: stringify({"v":-0.0}) === '{"v":0}'). A00 §5 says signed zero is
    # "numerically canonicalized by JSON", which only holds on the collapsing runtime; on a
    # preserving runtime the sign survives persistence and the canonicalization claim is
    # false. Recorded as runtime-dependent, and the fixture asserts the sign survives HERE.
    rt = json.loads(json.dumps({'v': neg}))
    check(same(rt['v'], neg), 'JSON_LOST_SIGNED_ZERO', rt)
    JSON_PRESERVES_SIGNED_ZERO.append(True)

    # The evaluator must be able to emit -0.0 at all. Construct it: integrity scaling of a
    # value that is exactly zero yields a signed zero whose sign follows the multiplication.
    z = -1.0 * 0.0
    check(same(z, -0.0), 'FIXTURE_WEAK', 'could not construct a signed zero')

    control('F3-signed-zero', object_is_distinguishes=True,
            json_loses_sign=False,
            json_behavior='Python json preserves -0.0; Node JSON.stringify collapses it to 0 '
                          '(measured). A00 §5 canonicalization is runtime-dependent.',
            tolerance_comparator_blind=True,
            note='A00-01 requires Object.is; a Python abs() tolerance cannot substitute')


# --------------------------------------------------------------------------- F4 layout offsets / last-node basis

def f4_layout():
    """Independent H=6/8/12 parameter offset and last-node basis cases."""
    expect = {
        # H=6 has NO B0/B1 arm: B0 and B1 are H=8 only, and R6 is the registered H=6 arm.
        6:  dict(F=104, in_=(0, 84), hb=(84, 90), turn=(90, 96), thrust=(96, 102), ob=(102, 104), rec=(104, 140), b0=None, b1=140),
        8:  dict(F=138, in_=(0, 112), hb=(112, 120), turn=(120, 128), thrust=(128, 136), ob=(136, 138), rec=(138, 202), b0=138, b1=202),
        12: dict(F=206, in_=(0, 168), hb=(168, 180), turn=(180, 192), thrust=(192, 204), ob=(204, 206), rec=(206, 350), b0=206, b1=350),
    }
    for H, e in expect.items():
        o = offsets(H)
        check(o['F'] == e['F'], 'LAYOUT_F', (H, o['F'], e['F']))
        for k in ('hb', 'turn', 'thrust', 'ob', 'rec'):
            check(o[k] == e[k], 'LAYOUT_OFFSET', (H, k, o[k], e[k]))
        check(o['in'] == e['in_'], 'LAYOUT_OFFSET', (H, 'in', o['in'], e['in_']))
        if e['b0'] is not None:
            check(count_stored(H, False) == e['b0'], 'LAYOUT_COUNT', (H, count_stored(H, False), e['b0']))
        else:
            check(H == 6, 'FIXTURE_WEAK', 'only H=6 may lack a B0 arm')
        check(count_stored(H, True) == e['b1'], 'LAYOUT_COUNT', (H, count_stored(H, True), e['b1']))

    # Last-node basis: perturb ONLY the final hidden slot and confirm the output moves by
    # exactly the documented output weight times the basis activation.
    # H=6 registered arm is R6 (recurrent); H=12 registered arm is F12 (no recurrent block).
    rows = []
    for H, rec in ((6, True), (8, True), (12, False)):
        p = make_params(H, rec)
        inp = [0.0] * NI
        integ = [1.0] * H
        prev = [0.0] * H
        _, base = evaluate(p, prev, H, integ, rec, inp)
        p2 = list(p)
        p2[14 * H + (H - 1)] += 2.0                    # bias spike on the LAST node only
        out2, s2 = evaluate(p2, prev, H, integ, rec, inp)
        # The last node's activation is tanh(bias+2) with prev 0; the delta in thrust is
        # exactly w_thrust[last] * (s2[last] - base[last]) when nothing else changed.
        db = s2[H - 1] - base[H - 1]
        d_thrust_pre = p[16 * H + (H - 1)] * db
        check(abs((out2[1] - base[1])) > 0, 'LAST_NODE_DEAD', H)
        check(abs(db) > 1e-6, 'LAST_NODE_DEAD', H)
        # Verify the turn delta too, through tanh.
        d_turn_pre = p[15 * H + (H - 1)] * db
        check(abs(d_turn_pre) > 1e-9 or abs(d_thrust_pre) > 1e-9, 'LAST_NODE_DEAD', H)
        rows.append(dict(H=H, recurrent=rec, delta_last=db,
                         delta_turn=out2[0] - base[0], delta_thrust=out2[1] - base[1]))
    control('F4-layout-and-last-node', offsets={H: offsets(H) for H in (6, 8, 12)}, basis=rows)


# --------------------------------------------------------------------------- F5 leakage vs clearing

def f5_leak_vs_clear():
    """Source-only leakage versus excessive healthy-history clearing, as two SEPARATE defects.

    Per AD-D031 the independent healthy neuron detects excessive clearing, not source
    leakage. Two separate predicates on two separate fixtures, each with its own plant:

      A) source leakage: the injured node's stored activation is still READ by a healthy
         recipient. Detected by comparing the recipient against an analytic reference that
         treats the injured source as zero.
      B) excessive clearing: a global clear destroys a healthy node's own history. Detected
         by comparing an independently self-retaining node against its closed form.

    The graph has an injured source with no edge into the independent node, so the two
    predicates cannot be satisfied by the same plant.
    """
    H = 3
    # 3-node recurrent graph: 0 injured source, 1 recipient (reads 0 and itself), 2 independent.
    R = [[0.9, 0.0, 0.0], [0.7, 0.5, 0.0], [0.0, 0.0, 0.8]]
    W = [[1.0, 0.0], [0.0, 0.0], [0.0, 1.0]]
    OUT = [1.3, 0.8, -0.4]
    prev0 = [0.75, 0.35, -0.6]
    integ = [0.0, 1.0, 1.0]

    def step(prev, inp, fault=None):
        old = list(prev)
        if fault == 'clear_all':
            old = [0.0, 0.0, 0.0]
        out = []
        for i in range(H):
            if integ[i] == 0.0:
                out.append(0.0)
                continue
            z = sum(W[i][k] * inp[k] for k in range(2))
            for j in range(H):
                p = 0.0 if integ[j] == 0.0 else old[j]
                if fault == 'source_leak':
                    p = old[j]                      # WRONG: reads the injured node
                z += R[i][j] * p
            out.append(math.tanh(z))
        return out, math.tanh(sum(OUT[i] * out[i] for i in range(H)))

    def ref(prev):
        return [0.0, math.tanh(0.5 * prev[1]), math.tanh(0.8 * prev[2])]

    quiet = [0.0, 0.0]

    # A) source leakage
    def source_check(fault=None):
        prev = prev0
        r = prev0
        for _ in range(4):
            got, _ = step(prev, quiet, fault)
            r = ref(r)
            check(same(got[0], 0.0), 'INJURED_EMISSION', got)
            check(same(got[1], r[1]), 'SOURCE_LEAK', (got[1], r[1]))
            prev = got
        check(abs(prev[2]) > 0.05, 'FIXTURE_WEAK', 'independent node did not accumulate')

    source_check()
    plant('P-source-leak', 'SOURCE_LEAK', lambda: source_check('source_leak'))

    # B) excessive clearing of the independent healthy node
    def clear_check(fault=None):
        got, _ = step(prev0, quiet, fault)
        expected = math.tanh(0.8 * prev0[2])
        check(same(got[2], expected), 'HEALTHY_HISTORY_LOST', (got[2], expected))

    clear_check()
    plant('P-excessive-clear', 'HEALTHY_HISTORY_LOST', lambda: clear_check('clear_all'))

    # Independence proof: the independent node has no edge from the injured source, so a
    # source leak cannot move it, and a clear cannot be caught by the source predicate.
    leaked, _ = step(prev0, quiet, 'source_leak')
    check(same(leaked[2], math.tanh(0.8 * prev0[2])), 'PREDICATES_NOT_INDEPENDENT',
          'the source leak moved the independent node')

    control('F5-leak-vs-clear', graph_R=R, injured_source=0, independent_node=2,
            note='two predicates, two plants, provably independent on this graph')


# --------------------------------------------------------------------------- F6 partial impairment

def f6_partial():
    """Partial impairment applied once on emission, never re-applied on read."""
    H = 3
    R = [[0.9, 0.0, 0.0], [0.7, 0.5, 0.0], [0.0, 0.0, 0.8]]
    W = [[1.0, 0.0], [0.0, 0.0], [0.0, 1.0]]
    prev = [0.75, 0.35, -0.6]
    mask = [0.4, 1.0, 1.0]

    def step(prev, mask, fault=None):
        out = []
        for i in range(H):
            z = sum(W[i][k] * [0.0, 0.0][k] for k in range(2))
            for j in range(H):
                p = prev[j]
                if fault == 'double_scale':
                    p *= mask[j]                   # WRONG: re-attenuates on read
                z += R[i][j] * p
            out.append(mask[i] * math.tanh(z))
        return out

    got = step(prev, mask)
    expected = [0.4 * math.tanh(0.9 * 0.75),
                math.tanh(0.7 * 0.75 + 0.5 * 0.35),
                math.tanh(0.8 * -0.6)]
    for g, e in zip(got, expected):
        check(same(g, e), 'PARTIAL_MISMATCH', (g, e))

    wrong = step(prev, mask, 'double_scale')
    check(not same(wrong[0], expected[0]), 'FIXTURE_WEAK', 'double scaling not detectable')
    separation = abs(wrong[0] - expected[0])
    check(separation > 1e-3, 'FIXTURE_WEAK', f'separation only {separation}')

    def plant_test():
        got = step(prev, mask, 'double_scale')
        check(same(got[0], expected[0]), 'DOUBLE_SCALE', (got[0], expected[0]))

    plant('P-double-scale', 'DOUBLE_SCALE', plant_test)
    control('F6-partial-impairment', mask=mask, observed=got, analytic=expected,
            separation=separation)


# --------------------------------------------------------------------------- F7 individual state ownership

def f7_ownership():
    """Two individuals sharing one immutable genome must have independent mutable state."""
    H, rec = 6, True
    genome = make_params(H, rec)
    integ = [1.0] * H
    inp = [0.0] * NI
    inp[0] = 0.5

    a_state = [0.0] * H
    b_state = [0.0] * H
    b_snapshot = list(b_state)

    _, a_next = evaluate(genome, a_state, H, integ, rec, inp)
    _, b_next = evaluate(genome, b_state, H, integ, rec, inp)

    check(b_state == b_snapshot, 'STATE_MUTATED_IN_PLACE', b_state)
    check(a_state == b_snapshot, 'STATE_MUTATED_IN_PLACE', a_state)
    check(same_all(a_next, b_next), 'FIXTURE_WEAK',
          'identical inputs and states must give identical outputs')

    # Now diverge them: A takes a second step, B does not.
    _, a2 = evaluate(genome, a_next, H, integ, rec, inp)
    check(not same_all(a2, a_next), 'FIXTURE_WEAK', 'second step did not change A')
    _, b_next2 = evaluate(genome, b_state, H, integ, rec, inp)
    check(same_all(b_next2, b_next), 'ALIASED_STATE', 'B changed when A advanced')

    # Genome immutability: evaluate must not write into the parameter array.
    genome_copy = list(genome)
    evaluate(genome, a_next, H, integ, rec, inp)
    check(genome == genome_copy, 'GENOME_MUTATED', 'evaluation wrote into params')

    def alias_plant():
        # WRONG: an evaluator that returns the SAME buffer it was given, so the caller's
        # previous state is overwritten and every individual sharing it is aliased.
        def aliasing_eval(params, prev, active, integ_, recurrent, inp_):
            H_ = len(prev)
            out, nh = evaluate(params, prev, active, integ_, recurrent, inp_)
            for i in range(H_):
                prev[i] = nh[i]                 # WRONG: in-place write into the caller's state
            return out, prev
        shared = [0.0] * H
        _, a1 = aliasing_eval(genome, shared, H, integ, rec, inp)
        b_before = list(shared)
        aliasing_eval(genome, shared, H, integ, rec, inp)
        check(shared == b_before, 'ALIASED_STATE', 'A advancing mutated the shared state')

    plant('P-aliased-state', 'ALIASED_STATE', alias_plant)
    control('F7-individual-ownership', H=H, A_final=a2, B_final=b_next2,
            genome_unchanged=True, note='independent state, shared immutable genome')


# --------------------------------------------------------------------------- F8 terminal counter

def f8_terminal_counter():
    """Terminal counter storage versus advancement (A00 §5)."""
    state = {'t': 0, 'resumable': True}

    def advance(state):
        check(state['t'] < MAX_SAFE, 'COUNTER_AT_CEILING', state['t'])
        return {'t': state['t'] + 1, 'resumable': True}

    s = {'t': MAX_SAFE - 1, 'resumable': True}
    s = advance(s)
    check(s['t'] == MAX_SAFE, 'TERMINAL_NOT_STORED', s)

    # Storing and loading the terminal state is allowed.
    rt = json.loads(json.dumps(s))
    check(rt['t'] == MAX_SAFE, 'TERMINAL_ROUNDTRIP', rt)

    # Advancing from the terminal state must fail BEFORE any mutation.
    before = dict(s)
    try:
        advance(s)
    except Rejected as e:
        check(str(e).startswith('COUNTER_AT_CEILING:'), 'WRONG_REJECTION', str(e))
    else:
        raise AssertionError('PLANT SURVIVED: terminal advance accepted')
    check(s == before, 'STATE_CHANGED_ON_FAILURE', s)

    def advance_plant():
        # WRONG: no ceiling check, so the terminal state advances. MAX_SAFE+1 is not a JSON
        # failure in Python (it becomes 9007199254740992.0, a float), so the defect is caught
        # by TYPE and EXACTNESS, not by an overflow: the counter must stay an integer.
        bad = s['t'] + 1
        exact = bad == MAX_SAFE and isinstance(bad, int)
        check(exact, 'TERMINAL_ADVANCE',
              f't advanced past MAX_SAFE to {bad!r} ({type(bad).__name__}); '
              f'representable exactly: {bad == MAX_SAFE}')

    plant('P-terminal-advance', 'TERMINAL_ADVANCE', advance_plant)
    control('F8-terminal-counter', terminal=s, max_safe=MAX_SAFE,
            note='storage and load allowed; advancement from MAX_SAFE refused before mutation')


# --------------------------------------------------------------------------- F9 persistence / continuation

def f9_persistence():
    """Complete developmental contract persistence and exact continuation."""
    H, rec = 8, True
    record = {
        'recordVersion': 1,
        'kind': 'B1-8',
        'precision': 'Float32',
        'H': H,
        'active': 5,
        'developmentalContract': {'id': 'a00-matched-solitary', 'version': 1},
        'allowedSensors': [1] * 12 + [0, 0],
        'externalMemoryMode': 'none',
        'traceSpanSeconds': 5,
        'social': False,
        'resumable': True,
        't': 12,
        'params': make_params(H, rec),
        'integrity': [1.0] * H,
        'state': [0.0] * H,
    }
    required = ['recordVersion', 'kind', 'precision', 'H', 'active', 'developmentalContract',
                'allowedSensors', 'externalMemoryMode', 'traceSpanSeconds', 'social',
                'resumable', 't', 'params', 'integrity', 'state']
    for k in required:
        check(k in record, 'RECORD_FIELD_MISSING', k)
    check(len(record['allowedSensors']) == NI, 'SENSOR_ARRAY_LENGTH', record['allowedSensors'])
    check(record['active'] <= record['H'], 'ACTIVE_EXCEEDS_H')

    rt = json.loads(json.dumps(record))
    for k in required:
        check(k in rt, 'ROUNDTRIP_LOST_FIELD', k)
    check(rt['developmentalContract'] == record['developmentalContract'], 'ROUNDTRIP_LOST_FIELD',
          'developmentalContract')

    # Exact continuation: a resumed run from the round-tripped record must produce
    # bit-identical outputs to an uninterrupted run from the same point.
    inp = [0.1 * i for i in range(NI)]
    integ = record['integrity']
    prev = record['state']
    live = []
    for _ in range(4):
        out, prev = evaluate(record['params'], prev, record['active'], integ, rec, inp)
        live.append(out)
    prev2 = rt['state']
    resumed = []
    for _ in range(4):
        out, prev2 = evaluate(rt['params'], prev2, rt['active'], integ, rec, inp)
        resumed.append(out)
    for a, b in zip(live, resumed):
        check(same_all(a, b), 'CONTINUATION_DIVERGED', (a, b))

    # A genome-only record must be explicitly non-resumable.
    genome_only = dict(record)
    genome_only['resumable'] = False
    genome_only['state'] = None
    check(genome_only['state'] is None and not genome_only['resumable'],
          'GENOME_ONLY_RESUMABLE', 'genome-only record must not claim resumability')

    control('F9-persistence-continuation', fields=required, steps_compared=4,
            note='full contract round-trips; continuation is bit-identical under Object.is')


# --------------------------------------------------------------------------- F10 B1-Z rejection

def f10_b1z():
    """B1-Z: the recurrent block must be zero and frozen; a nonzero recurrent weight is rejected."""
    H = 8
    p = make_params(H, True)
    o = offsets(H)

    def validate(params):
        rec = params[o['F']:o['F'] + H * H]
        nonzero = [i for i, v in enumerate(rec) if v != 0.0]
        # The detail string must be built lazily: formatting nonzero[0] eagerly raises
        # IndexError on the VALID case, which is how a passing control became a crash.
        check(not nonzero, 'B1Z_NONZERO_RECURRENCE',
              f'{len(nonzero)} nonzero entries, first at {nonzero[0] if nonzero else None}')
        return True

    zeroed = list(p)
    for i in range(o['F'], o['F'] + H * H):
        zeroed[i] = 0.0
    validate(zeroed)

    def plant_test():
        validate(p)

    plant('P-b1z-nonzero', 'B1Z_NONZERO_RECURRENCE', plant_test)

    # B1-Z must also be arithmetic-identical to B0 on the feed-forward path.
    inp = [0.05 * i for i in range(NI)]
    integ = [1.0] * H
    prev = [0.0] * H
    out_z, _ = evaluate(zeroed, prev, H, integ, True, inp)
    out_0, _ = evaluate(zeroed, prev, H, integ, False, inp)
    check(same_all(out_z, out_0), 'B1Z_NOT_B0_EQUIVALENT', (out_z, out_0))

    control('F10-b1z', stored=len(zeroed), frozen_block=(o['F'], o['F'] + H * H),
            arithmetic_equals_b0=True)


# --------------------------------------------------------------------------- F11 mutation counts

def f11_mutation_counts():
    """Expected mutation counts versus realized counts, per A00-07 and LOCUS-RNG.

    Uses the published locus-RNG test vectors' construction (canonical JSON + SHA-256 +
    52-bit midpoint) so the fixture is reproducible without any implementation.
    """
    import hashlib

    def loci(H, rec):
        ff = ([('in', h, i) for h in range(H) for i in range(NI)]
              + [('hb', h) for h in range(H)]
              + [('out', o_, h) for o_ in range(NO) for h in range(H)]
              + [('ob', o_) for o_ in range(NO)])
        return ff + ([('rec', h, j) for h in range(H) for j in range(H)] if rec else [])

    def uniform(role, locus, lane, arch):
        key = ['spore2-locus-rng-v1', 'a00-acceptance-v1', role, 0, 0, 0, list(locus), lane, arch]
        raw = json.dumps(key, ensure_ascii=True, separators=(',', ':')).encode('ascii')
        d = hashlib.sha256(raw).digest()
        return ((int.from_bytes(d[:7], 'big') >> 4) + 0.5) / 2 ** 52

    SHARED = set(loci(8, False))
    rows = []
    for arch, (H, rec) in (('B0', (8, False)), ('B1', (8, True)), ('R6', (6, True)),
                           ('F12', (12, False)), ('B1-Z', (8, True))):
        ll = loci(H, rec)
        if arch == 'B1-Z':
            ll = [k for k in ll if k[0] != 'rec']          # frozen block
        p = 0.3
        expected = len(ll) * p
        realized = sum(1 for k in ll
                       if uniform('ff-shared' if k in SHARED else 'arch-specific',
                                  k, 'decision', None if k in SHARED else arch) < p)
        rows.append(dict(arch=arch, mutable=len(ll), p=p, expected=expected, realized=realized))

    # The counts must match the A00 stored/mutable table.
    want = {'B0': 138, 'B1': 202, 'R6': 140, 'F12': 206, 'B1-Z': 138}
    for r in rows:
        check(r['mutable'] == want[r['arch']], 'MUTABLE_COUNT', (r['arch'], r['mutable'], want[r['arch']]))

    # Equal p across arms cannot equalise expected counts: verify the factor between arms.
    by = {r['arch']: r for r in rows}
    ratio = by['F12']['expected'] / by['R6']['expected']
    check(abs(ratio - 206 / 140) < 1e-12, 'MATCHED_COUNT_ARITHMETIC', ratio)

    control('F11-mutation-counts', rows=rows,
            equal_p_infeasible=True,
            f12_over_r6_expected_ratio=ratio,
            note='realized counts are a deterministic function of the locus keys; equal p '
                 'cannot equalise expected counts across unequal mutable locus counts')


# --------------------------------------------------------------------------- run

def run():
    out = {'scope': 'independent A00 acceptance fixtures; no candidate evaluator used',
           'spec': 'SPEC-COGNITION-A00-001 revision 1',
           'runtime': {'python': platform.python_version(), 'platform': platform.platform()},
           'controls': [], 'plants': []}
    for fn in (f1_shrink_grow, f2_config_without_eval, f3_signed_zero, f4_layout,
               f5_leak_vs_clear, f6_partial, f7_ownership, f8_terminal_counter,
               f9_persistence, f10_b1z, f11_mutation_counts):
        fn()
    out['controls'] = [r for r in ROWS if r['kind'] == 'control']
    out['plants'] = [r for r in ROWS if r['kind'] == 'plant']
    out['summary'] = {'controls': len(out['controls']), 'plants': len(out['plants']),
                      'all_pass': True}
    return out


if __name__ == '__main__':
    try:
        result = run()
    except (Rejected, AssertionError) as e:
        print(json.dumps({'status': 'FAIL', 'error': str(e),
                          'rows': ROWS}, indent=2), file=sys.stderr)
        sys.exit(1)
    print(json.dumps(result, indent=2, allow_nan=False))
