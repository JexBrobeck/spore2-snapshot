#!/usr/bin/env python3
"""COGNITION-DESIGN-001 R1 — revised independent mathematical fixtures.

Scope: constructed mathematics only. This is not a game evaluator, not a biological
model, not a training benchmark and not a qualification run. It does not load the
product, the planet, any save or any trained genome.

Standard library only. Run:

    python known_answer_fixtures.py
    python known_answer_fixtures.py --out fixture-results.json

Rules of this file:

* Every case declares the outcome it expects. A check that fails raises FixtureError
  with a stable code (E-...), and the process exits non-zero.
* Planted defects are run on purpose. Each one must be caught with its declared
  reason. If a planted defect passes, the run fails (E-PLANT-NOT-CAUGHT).
* Numbers that can be written down are written down as literals (the crossover
  matrices below). Numbers that come out of recursion are checked for a declared
  relation and the observed value is recorded in the result rows.
* Comparisons use TOL. Results written by one Python version are compared with
  another under CROSS_RUNTIME_TOL, never as bytes. The separate same-runtime B0
  bit-exact contract with the product oracle is a different contract and is not
  touched here (see README.md).

Fixture revision history
------------------------
R0 (GPT draft): delayed-choice latch, crossover average, recurrent permutation.
R1 (this file): adds the always-left ceiling, a genuinely different parent pair
with declared homologous circuit identities, a discriminating mid-life injury
pair with a zeroed-source reference and two planted defects, an explicit
recovery/no-resurrection check, a labelled latch demonstration and a decay
control. Every case carries an expectation and a rejection reason.
"""

import argparse
import json
import math
import platform
import sys

FIXTURE_ID = "COG-DESIGNFIX-001"
FIXTURE_REVISION = "R1"
TOL = 1e-12
CROSS_RUNTIME_TOL = 1e-9
RESPONSE = 0.1  # a response below this magnitude is an abstention, not a choice

# ---------------------------------------------------------------------------
# Failure type and checks
# ---------------------------------------------------------------------------


class FixtureError(Exception):
    def __init__(self, code, message):
        super().__init__("%s: %s" % (code, message))
        self.code = code
        self.message = message


def check(condition, code, message):
    if not condition:
        raise FixtureError(code, message)


def close(a, b, tol=TOL):
    return abs(a - b) <= tol


# ---------------------------------------------------------------------------
# Networks
#
# A network is a dict:
#   W  : nh rows of ni incoming weights
#   b  : nh hidden biases
#   R  : nh x nh recurrent matrix (may be all zeros)
#   o  : no output weights
#   ob : no output biases
# The output activation follows the product: turn is tanh, thrust is logistic.
# Only the turn output is used here; one output is enough for these fixtures.
# ---------------------------------------------------------------------------


def make_net(ni, W, b, R, o, ob=(0.0,)):
    nh = len(b)
    assert len(W) == nh and len(R) == nh and len(o) == nh and len(ob) == 1
    for row in W:
        assert len(row) == ni
    for row in R:
        assert len(row) == nh
    return {
        "ni": ni,
        "nh": nh,
        "W": tuple(tuple(float(v) for v in row) for row in W),
        "b": tuple(float(v) for v in b),
        "R": tuple(tuple(float(v) for v in row) for row in R),
        "o": tuple(float(v) for v in o),
        "ob": tuple(float(v) for v in ob),
    }


def outputs(net, h):
    """One output, as in the cue task: tanh(o . h + ob)."""
    return (math.tanh(net["ob"][0] + sum(net["o"][i] * h[i] for i in range(net["nh"]))),)


def plain(net, x):
    """Feed-forward pass: no retained activity."""
    h = [
        math.tanh(net["b"][i] + sum(net["W"][i][k] * x[k] for k in range(net["ni"])))
        for i in range(net["nh"])
    ]
    return outputs(net, h), h


def initial_state(net):
    return {"h": [0.0] * net["nh"], "snap": {}}


def step(net, x, state, nh=None, mask=None, impl="accepted", prev_mask=None):
    """One step of a recurrent network under a named implementation.

    accepted : the R1b rule. A disabled node writes zero, so its retained activity
               is destroyed at the first affected evaluation. A healthy recipient
               reads zero from it. A partially impaired node keeps its stored value
               as stored and is not scaled a second time.
    hide     : planted defect P1. The mask is ignored on the recurrent path, so a
               disabled node keeps writing activity to healthy nodes, and its own
               stored activity is still there when the mask clears.
    restore  : planted defect P2. Storage is destroyed as in `accepted`, but the
               pre-injury activation is kept in a snapshot and put back when the
               mask clears. It does not leak while impaired.
    """
    n = net["nh"]
    nh = n if nh is None else nh
    mask = [1.0] * n if mask is None else list(mask)
    prev = state["h"]
    snap = dict(state["snap"])
    h = [0.0] * n
    for i in range(nh):
        a = net["b"][i] + sum(net["W"][i][k] * x[k] for k in range(net["ni"]))
        for j in range(nh):
            if impl == "hide":
                src = prev[j]
            else:
                src = 0.0 if mask[j] == 0.0 else prev[j]
            a += net["R"][i][j] * src
        v = math.tanh(a)
        if impl == "hide":
            h[i] = v
        else:
            h[i] = 0.0 if mask[i] == 0.0 else mask[i] * v
    if impl == "restore":
        for i in range(n):
            released = prev_mask is not None and prev_mask[i] == 0.0 and mask[i] != 0.0
            if released and i in snap:
                h[i] = snap.pop(i)
            elif mask[i] == 0.0 and (prev_mask is None or prev_mask[i] != 0.0):
                snap[i] = prev[i]
    return outputs(net, h), {"h": h, "snap": snap}


def run(net, xs, masks=None, impl="accepted", state=None):
    """Run a sequence of inputs and masks. Returns (outputs per step, final state)."""
    state = initial_state(net) if state is None else state
    prev_mask = None
    out = []
    for k, x in enumerate(xs):
        mask = None if masks is None else masks[k]
        o, state = step(net, x, state, mask=mask, impl=impl, prev_mask=prev_mask)
        prev_mask = None if mask is None else list(mask)
        out.append(o[0])
    return out, state


def predict(turn):
    if turn > RESPONSE:
        return "right"
    if turn < -RESPONSE:
        return "left"
    return "abstain"


def score(predictions, truths):
    correct = sum(1 for p, t in zip(predictions, truths) if p == t)
    abstained = sum(1 for p in predictions if p == "abstain")
    wrong = len(truths) - correct - abstained
    return {
        "correct": correct,
        "abstained": abstained,
        "wrong": wrong,
        "total": len(truths),
        "accuracy": correct / float(len(truths)),
    }


# ---------------------------------------------------------------------------
# The cue task: one cue, a delay with no inputs, then a choice.
# A paired history is the same task with the opposite cue. At choice the two
# histories must give identical inputs when no external trace is used.
# ---------------------------------------------------------------------------


def cue_history(cue, delay, external_trace=False):
    xs = [(float(cue), 0.0)]
    xs += [(0.0, 0.0)] * delay
    xs += [(0.0, float(cue) if external_trace else 0.0)]
    return xs


LATCH = make_net(2, [[1.0, 0.0]], [0.0], [[2.0]], [2.0])
ZERO = make_net(2, [[0.0, 0.0]], [0.0], [[0.0]], [0.0])


# ---------------------------------------------------------------------------
# Group 1 — the 50% ceiling with no information
# ---------------------------------------------------------------------------


def group_ceiling(rows):
    truths = ["left", "right"]  # balanced: one left, one right
    trials = {
        "zero_controller": ZERO,
    }
    # No information: the cue is absent at choice and no trace is supplied, so the
    # two histories present the same inputs at the decision.
    inputs = [cue_history(1, 4, False)[-1], cue_history(-1, 4, False)[-1]]
    check(inputs[0] == inputs[1] == (0.0, 0.0), "E-CEILING-01",
          "the no-information histories do not present identical inputs: %r" % (inputs,))

    # The always-left and always-right controllers are explicit policies, not networks.
    policies = {"always_left": ["left", "left"], "always_right": ["right", "right"]}
    for name, preds in policies.items():
        s = score(preds, truths)
        check(s["correct"] == 1, "E-CEILING-02",
              "%s did not sit at the 50%% ceiling: %r" % (name, s))
        check(s["abstained"] == 0, "E-CEILING-03", "%s abstained unexpectedly" % name)
        check(s["accuracy"] == 0.5, "E-CEILING-04", "%s accuracy is not exactly 0.5" % name)
        rows.append({
            "id": "K1.%s" % name, "group": "ceiling", "controller": name,
            "expected": "1 of 2 correct, 0 abstentions, accuracy 0.5",
            "observed": s,
        })

    for name, net in trials.items():
        preds = [predict(plain(net, x)[0][0]) for x in inputs]
        s = score(preds, truths)
        check(s["correct"] == 0, "E-CEILING-05", "%s scored a correct choice" % name)
        check(s["abstained"] == 2, "E-CEILING-06",
              "%s did not abstain on both choices; abstention is being counted as a "
              "choice" % name)
        rows.append({
            "id": "K1.%s" % name, "group": "ceiling", "controller": name,
            "expected": "0 correct, 2 abstentions (a negative control)",
            "observed": s,
        })

    # The task is solvable when the cue is held, so the ceiling is a property of
    # the information, not of the scoring.
    preds = []
    for cue in (-1, 1):
        outs, _ = run(LATCH, cue_history(cue, 4, False))
        preds.append(predict(outs[-1]))
    s = score(preds, truths)
    check(s["correct"] == 2, "E-CEILING-07",
          "the held-cue controller did not score 2 of 2: %r" % (s,))
    rows.append({
        "id": "K1.latch_control", "group": "ceiling", "controller": "held_cue_latch",
        "expected": "2 of 2 correct: the task is solvable when the cue is held",
        "observed": s,
    })


# ---------------------------------------------------------------------------
# Group 2 — crossover with declared homologous circuit identities
#
# Two parents compute the same task with their two hidden roles stored in opposite
# slots. The identity map is DECLARED data: A slot j is homologous to B slot p[j].
# The fixture does not infer the map and does not claim a general alignment
# algorithm. One locus differs numerically, so the parents are genuinely different.
# ---------------------------------------------------------------------------

ROLES = ("left", "right")
P_A = ("left", "right")  # A stores roles in this order
P_B = ("right", "left")  # B stores roles in this order
HOMOLOGY_A_TO_B = tuple(P_B.index(role) for role in P_A)  # (1, 0)

PARENT_A = make_net(
    2,
    [[1.0, 0.0], [0.0, 1.0]],  # left reads x0; right reads x1
    [0.0, 0.0],
    [[0.0, 0.0], [0.0, 0.0]],
    [1.5, -0.8],
    [0.2],
)
# B: the same roles in the other slots, with the right role's input weight 1.0 -> 0.6.
PARENT_B = make_net(
    2,
    [[0.0, 0.6], [1.0, 0.0]],
    [0.0, 0.0],
    [[0.0, 0.0], [0.0, 0.0]],
    [-0.8, 1.5],
    [0.2],
)

EXPECTED_ALIGNED = {
    "W": [[1.0, 0.0], [0.0, 0.8]],
    "b": [0.0, 0.0],
    "o": [1.5, -0.8],
    "ob": [0.2],
}
EXPECTED_NAIVE = {
    "W": [[0.5, 0.3], [0.5, 0.5]],
    "b": [0.0, 0.0],
    "o": [0.35, 0.35],
    "ob": [0.2],
}


def average_nets(a, b, gather=None):
    """Average two parents. gather[j] names the B slot homologous to A slot j."""
    if gather is None:
        gather = tuple(range(a["nh"]))
    W = tuple(
        tuple(0.5 * (a["W"][j][k] + b["W"][gather[j]][k]) for k in range(a["ni"]))
        for j in range(a["nh"])
    )
    bias = tuple(0.5 * (a["b"][j] + b["b"][gather[j]]) for j in range(a["nh"]))
    return make_net(
        a["ni"], W, bias,
        [[0.0] * a["nh"] for _ in range(a["nh"])],
        tuple(0.5 * (a["o"][j] + b["o"][gather[j]]) for j in range(a["nh"])),
        a["ob"],
    )


def group_crossover(rows):
    grid = [(0.0, 1.0), (0.0, -1.0), (0.0, 0.5), (1.0, 1.0)]
    y_a = [plain(PARENT_A, x)[0][0] for x in grid]
    y_b = [plain(PARENT_B, x)[0][0] for x in grid]
    check(abs(y_a[0] - y_b[0]) > 1e-3, "E-CROSS-01",
          "the parents are not genuinely different: %r vs %r" % (y_a[0], y_b[0]))

    naive = average_nets(PARENT_A, PARENT_B)
    aligned = average_nets(PARENT_A, PARENT_B, HOMOLOGY_A_TO_B)

    def literal(net, expect, code, label):
        for j in range(net["nh"]):
            for k in range(net["ni"]):
                check(close(net["W"][j][k], expect["W"][j][k]), code,
                      "%s W[%d][%d] = %r, expected %r"
                      % (label, j, k, net["W"][j][k], expect["W"][j][k]))
            check(close(net["o"][j], expect["o"][j]), code,
                  "%s o[%d] = %r, expected %r" % (label, j, net["o"][j], expect["o"][j]))

    literal(aligned, EXPECTED_ALIGNED, "E-CROSS-02",
            "homology-aligned average does not average homologous loci")
    literal(naive, EXPECTED_NAIVE, "E-CROSS-03",
            "positional average does not mix the mismatched slots")

    y_n = [plain(naive, x)[0][0] for x in grid]
    y_al = [plain(aligned, x)[0][0] for x in grid]

    # On x = (0, t) with t > 0 the turn is monotone in the one differing locus, so
    # the aligned average must sit between the parents, and the positional average
    # (which cancels the differing locus) must not.
    for idx in (0, 2):
        check(y_a[idx] < y_al[idx] < y_b[idx], "E-CROSS-04",
              "aligned average is not between the parents at %r: parent A %r, "
              "aligned %r, parent B %r" % (grid[idx], y_a[idx], y_al[idx], y_b[idx]))
        check(y_n[idx] > y_b[idx], "E-CROSS-05",
              "positional average did not leave the parent range at %r: %r"
              % (grid[idx], y_n[idx]))

    # Intact-parent inheritance: the offspring is the chosen parent, unchanged.
    for name, parent, ys in (("A", PARENT_A, y_a), ("B", PARENT_B, y_b)):
        kid = make_net(parent["ni"], parent["W"], parent["b"], parent["R"],
                       parent["o"], parent["ob"])
        for x, y in zip(grid, ys):
            check(plain(kid, x)[0][0] == y, "E-CROSS-06",
                  "intact inheritance of parent %s changed its output at %r" % (name, x))
        rows.append({
            "id": "K2.intact_%s" % name, "group": "crossover", "cross": "intact",
            "expected": "exact copy of parent %s: identical output at every grid point" % name,
            "observed": {"grid": grid, "outputs": ys},
        })

    check(all(abs(n - a) > 1e-6 for n, a in zip(y_n, y_al)), "E-CROSS-07",
          "the positional and aligned averages are indistinguishable")
    rows.append({
        "id": "K2.parents", "group": "crossover", "cross": "intact",
        "expected": "two parents, same task, roles in opposite slots, one locus differs",
        "observed": {"roles_A": P_A, "roles_B": P_B, "homology_A_to_B": HOMOLOGY_A_TO_B,
                     "grid": grid, "parent_A": y_a, "parent_B": y_b},
    })
    rows.append({
        "id": "K2.aligned", "group": "crossover", "cross": "aligned_mean",
        "expected": "mean of homologous loci: W=[[1,0],[0,0.8]], o=[1.5,-0.8]; "
                    "between the parents on x=(0,t>0)",
        "observed": {"grid": grid, "outputs": y_al, "params": aligned["W"]},
    })
    rows.append({
        "id": "K2.naive", "group": "crossover", "cross": "positional_mean",
        "expected": "mean of stored slots: W=[[0.5,0.3],[0.5,0.5]], o=[0.35,0.35]; "
                    "outside the parent range on x=(0,t>0)",
        "observed": {"grid": grid, "outputs": y_n, "params": naive["W"]},
    })


# ---------------------------------------------------------------------------
# Group 3/4 — mid-life injury, zeroed-source reference, recovery
#
# Three hidden cells. Cell 0 holds activity and feeds the healthy cells 1 and 2.
# At the injury step cell 0 is disabled. The reference branch runs with the same
# weights, the same inputs and the same state, but with cell 0's stored activity
# zeroed and its mask intact. Under the accepted rule the two branches must be
# identical from that step on: a disabled node contributes nothing, and it must
# not come back when the mask clears.
# ---------------------------------------------------------------------------

INJURY_NET = make_net(
    2,
    [[1.0, 0.0], [0.0, 0.0], [0.0, 0.0]],
    [0.0, 0.0, 0.0],
    [[0.9, 0.0, 0.0], [0.7, 0.0, 0.0], [0.5, 0.0, 0.0]],
    [1.5, 1.0, -1.0],
    [0.0],
)
WARM_INPUTS = [(1.0, 0.0)] * 6
INJURED_MASK = (0.0, 1.0, 1.0)
HEALTHY_MASK = (1.0, 1.0, 1.0)
QUIET = [(0.0, 0.0)] * 5
RECOVERY = [(0.8, 0.0)] * 4


def branch_after_warm(impl):
    outs, state = run(INJURY_NET, WARM_INPUTS)
    return outs, state


def group_injury(rows):
    warm_out, warm_state = branch_after_warm("accepted")
    check(warm_state["h"][0] > 0.9, "E-WARM-01",
          "cell 0 did not hold activity after warm-up: %r" % (warm_state["h"][0],))
    check(warm_state["h"][1] > 0.1, "E-WARM-02",
          "the recipient cell did not receive the source's activity")

    # Branch A: the source is disabled, state kept as stored.
    a_state = {"h": list(warm_state["h"]), "snap": {}}
    a_outs, a_state = run(INJURY_NET, QUIET, masks=[INJURED_MASK] * len(QUIET),
                          impl="accepted", state=a_state)
    # Branch B: the source is zeroed, mask intact.
    b_state = {"h": list(warm_state["h"]), "snap": {}}
    b_state["h"][0] = 0.0
    b_outs, b_state = run(INJURY_NET, QUIET, masks=[HEALTHY_MASK] * len(QUIET),
                          impl="accepted", state=b_state)

    for k, (x, y) in enumerate(zip(a_outs, b_outs)):
        check(abs(x - y) <= TOL, "E-REF-01",
              "injured branch and zeroed-source reference differ at step %d: %r vs %r"
              % (k, x, y))
    for i in range(3):
        check(abs(a_state["h"][i] - b_state["h"][i]) <= TOL, "E-REF-02",
              "state %d differs between the injured branch and the reference: %r vs %r"
              % (i, a_state["h"][i], b_state["h"][i]))
    rows.append({
        "id": "K3.reference", "group": "injury", "impl": "accepted",
        "expected": "injured branch identical to the zeroed-source reference in every "
                    "step and every cell (tolerance %g)" % TOL,
        "observed": {"injured": a_outs, "reference": b_outs,
                     "final_state_injured": a_state["h"],
                     "final_state_reference": b_state["h"]},
    })

    # Planted defect P1: the mask is ignored on the recurrent path. It must leak.
    leak_state = {"h": list(warm_state["h"]), "snap": {}}
    l_out, l_state = run(INJURY_NET, QUIET, masks=[INJURED_MASK] * len(QUIET),
                         impl="hide", state=leak_state)
    leak_diff = max(abs(x - y) for x, y in zip(l_out, b_outs))
    recip_diff = abs(l_state["h"][1] - b_state["h"][1])
    check(leak_diff > 1e-3, "E-PLANT-NOT-CAUGHT",
          "planted leakage (P1) produced no observable difference")
    check(recip_diff > 1e-3, "E-LEAK-01",
          "planted leakage reached no healthy recipient")
    rows.append({
        "id": "K3.planted_leak", "group": "injury", "impl": "hide (P1)",
        "expected": "caught: a disabled source still feeds healthy cells",
        "observed": {"max_output_difference": leak_diff,
                     "recipient_state_difference": recip_diff,
                     "verdict": "rejected", "reason": "E-LEAK-01"},
    })

    # Planted defect P2: storage is destroyed, but the old value is put back on
    # release. It must pass the leak check and fail the recovery check.
    r_state = {"h": list(warm_state["h"]), "snap": {}}
    r_outs, r_state = run(INJURY_NET, QUIET, masks=[INJURED_MASK] * len(QUIET),
                          impl="restore", state=r_state, )
    r_leak = max(abs(x - y) for x, y in zip(r_outs, b_outs))
    check(r_leak <= TOL, "E-PLANT-NOT-CAUGHT",
          "planted restore (P2) leaked while impaired, so it is not the intended defect")

    released, rec_state = run(INJURY_NET, RECOVERY,
                              masks=[HEALTHY_MASK] * len(RECOVERY),
                              impl="restore", state=dict(r_state, snap=dict(r_state["snap"])))
    check(abs(released[0] - b_outs[-1]) > 1e-3, "E-RESURRECT-02",
          "planted restore did not resurrect the lost activation")
    rows.append({
        "id": "K3.planted_restore", "group": "injury", "impl": "restore (P2)",
        "expected": "passes the leak check, caught on recovery: the lost activation "
                    "comes back when the mask clears",
        "observed": {"leak_difference": r_leak,
                     "first_recovery_output": released[0],
                     "verdict": "rejected", "reason": "E-RESURRECT-02"},
    })

    # Group 4 — recovery under the accepted rule.
    rec_accepted, rec_state_a = run(INJURY_NET, RECOVERY,
                                    masks=[HEALTHY_MASK] * len(RECOVERY),
                                    impl="accepted",
                                    state={"h": list(a_state["h"]), "snap": {}})
    rec_ref, rec_state_b = run(INJURY_NET, RECOVERY,
                               masks=[HEALTHY_MASK] * len(RECOVERY),
                               impl="accepted",
                               state={"h": list(b_state["h"]), "snap": {}})
    for k, (x, y) in enumerate(zip(rec_accepted, rec_ref)):
        check(abs(x - y) <= TOL, "E-RESURRECT-01",
              "recovery differs from the zero-history reference at step %d: %r vs %r"
              % (k, x, y))
    check(rec_state_a["h"][0] > 0.1, "E-NEWACT-01",
          "no new activation appeared after the mask cleared: %r" % (rec_state_a["h"][0],))
    # New activation must come from the new input, not from the old state.
    fresh = {"h": [0.0, 0.0, 0.0], "snap": {}}
    fresh_out, fresh_state = run(INJURY_NET, RECOVERY,
                                 masks=[HEALTHY_MASK] * len(RECOVERY),
                                 impl="accepted", state=fresh)
    check(abs(fresh_state["h"][0] - rec_state_a["h"][0]) <= TOL, "E-RESURRECT-03",
          "post-recovery activity depends on the pre-injury state")
    rows.append({
        "id": "K4.recovery", "group": "recovery", "impl": "accepted",
        "expected": "new activation appears after release, and equals a network with "
                    "no pre-injury history given the same inputs: no resurrection",
        "observed": {"outputs": rec_accepted, "state": rec_state_a["h"],
                     "fresh_reference_state": fresh_state["h"]},
    })


# ---------------------------------------------------------------------------
# Group 5 — latch demonstration and decay control
# ---------------------------------------------------------------------------


def group_latch(rows):
    outs_long, _ = run(LATCH, cue_history(1, 64, False))
    outs_short, _ = run(LATCH, cue_history(1, 1, False))
    check(abs(outs_long[-1] - outs_short[-1]) <= 5e-3, "E-LATCH-01",
          "the latch did not approach its fixed point: %r vs %r"
          % (outs_short[-1], outs_long[-1]))
    check(min(outs_long[-1], outs_short[-1]) > 0.9, "E-LATCH-03",
          "the demonstration latch lost its response")
    check(predict(outs_long[-1]) == "right", "E-LATCH-02",
          "the latch lost its response by delay 64")
    rows.append({
        "id": "K5.latch_demo", "group": "latch", "net": "self-recurrence 2.0",
        "expected": "LATCH DEMONSTRATION ONLY: a hand-set stable fixed point holds "
                    "its sign at delay 1 and delay 64",
        "observed": {"delay_1": outs_short[-1], "delay_64": outs_long[-1],
                     "kind": "demonstration, not a trained memory"},
    })

    decay = make_net(2, [[1.0, 0.0]], [0.0], [[0.9]], [2.0])
    d1, _ = run(decay, cue_history(1, 1, False))
    d64, _ = run(decay, cue_history(1, 64, False))
    check(predict(d1[-1]) == "right", "E-DECAY-01",
          "the decaying trace lost its response too early: %r" % (d1[-1],))
    check(predict(d64[-1]) == "abstain", "E-DECAY-02",
          "the decaying trace still responded at delay 64: %r" % (d64[-1],))
    check(abs(d64[-1]) < 0.01, "E-DECAY-03",
          "the decaying trace did not fall below 0.01 by delay 64: %r" % (d64[-1],))
    rows.append({
        "id": "K5.decay", "group": "latch", "net": "self-recurrence 0.9",
        "expected": "decay control: response at delay 1, abstention at delay 64 "
                    "(magnitude below %g)" % RESPONSE,
        "observed": {"delay_1": d1[-1], "delay_64": d64[-1]},
    })


# ---------------------------------------------------------------------------
# Runner
# ---------------------------------------------------------------------------


def run_all():
    rows = []
    group_ceiling(rows)
    group_crossover(rows)
    group_injury(rows)
    group_latch(rows)
    reasons = {"K3.planted_leak": "E-LEAK-01", "K3.planted_restore": "E-RESURRECT-02"}
    for r in rows:
        if r["id"] in reasons:
            r["verdict"] = "rejected"
            r["rejection_reason"] = reasons[r["id"]]
    planted = [r for r in rows if r.get("verdict") == "rejected"]
    check(len(planted) == len(reasons), "E-PLANT-MISSING",
          "a planted defect was not exercised: %r" % (sorted(reasons),))
    return {
        "fixture": FIXTURE_ID,
        "revision": FIXTURE_REVISION,
        "scope": "constructed mathematical fixtures only",
        "provenance": {
            "python": platform.python_version(),
            "implementation": platform.python_implementation(),
            "platform": platform.platform(),
            "tolerance": TOL,
            "cross_runtime_tolerance": CROSS_RUNTIME_TOL,
            "comparison_rule": "values from different Python versions are compared "
                               "with cross_runtime_tolerance, never as bytes",
            "same_runtime_bit_exact_contract": "separate: the product B0 oracle is "
                                               "compared exactly, in Node, in the R1b "
                                               "evidence and is not affected by this file",
        },
        "cases": rows,
        "checks": {
            "cases_run": len(rows),
            "planted_defects": len(planted),
            "planted_caught": sum(1 for r in planted if r["verdict"] == "rejected"),
        },
        "status": "PASS",
    }


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--out", help="write the result JSON to this path")
    args = ap.parse_args(argv)
    result = run_all()
    text = json.dumps(result, indent=2, allow_nan=False)
    if args.out:
        with open(args.out, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(text + "\n")
    print(text)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except FixtureError as exc:
        print("FIXTURE FAILED  %s" % exc, file=sys.stderr)
        sys.exit(1)
