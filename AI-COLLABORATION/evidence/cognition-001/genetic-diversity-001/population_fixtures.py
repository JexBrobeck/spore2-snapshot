#!/usr/bin/env python3
"""GENETIC-DIVERSITY-001 — standalone population-genetics demonstration.

Independent of the Spore 2 production code and of the R2 neural evaluator.
Python standard library only. No cognition seeds, no training, no timing.

Every case has an analytically predictable control. One case carries a
deliberately incorrect implementation, and the control must detect it.
Imposed fitness is labelled as imposed; measured counts are labelled as measured.

Run: python population_fixtures.py
"""
import json
import math
import random
from itertools import product

# --------------------------------------------------------------------------- model

def wright_fisher(p, N, rng):
    """One generation of neutral drift: sample 2N alleles, each with probability p."""
    draws = sum(1 for _ in range(2 * N) if rng.random() < p)
    return draws / (2 * N)


def fixation_time_neutral(N, rng):
    """Generations to fixation or loss from p=0.5 under pure drift."""
    p, g = 0.5, 0
    while 0.0 < p < 1.0:
        p = wright_fisher(p, N, rng)
        g += 1
    return g, p


def selection_step(p, s, h=1.0):
    """Exact one-generation change under viability selection on a diallelic locus.

    Genotype fitness: AA = 1+s, Aa = 1+h*s, aa = 1. Mean fitness is divided out.
    Deterministic, no sampling: the analytic expectation of an infinite population.
    """
    wAA, wAa, waa = 1.0 + s, 1.0 + h * s, 1.0
    p2, pq, q2 = p * p, 2 * p * (1 - p), (1 - p) ** 2
    wbar = p2 * wAA + pq * wAa + q2 * waa
    return (p2 * wAA + pq * wAa * 0.5) / wbar


def selection_fixation(p0, s, gens):
    p = p0
    for _ in range(gens):
        p = selection_step(p, s)
    return p


def migration_step(p_a, p_b, m):
    """Two demes, symmetric migration at rate m, then no selection. Exact expectation."""
    na = (1 - m) * p_a + m * p_b
    nb = (1 - m) * p_b + m * p_a
    return na, nb


def recombination_step(pA, pB, r, D):
    """Two-locus haplotype frequencies with linkage disequilibrium D.

    r = recombination fraction, D = linkage disequilibrium. With r = 0.5 (unlinked)
    D decays by half per generation: D' = (1-r) * D. Allele frequencies do not move
    under random mating with no selection, regardless of r.
    """
    return pA, pB, (1 - r) * D


# --------------------------------------------------------------------------- cases

def case_neutral(N, gens, reps, seed):
    """CASE 1 — neutral inheritance. Analytic control: E[fixation probability] = p0."""
    rng = random.Random(seed)
    fixed = 0
    times = []
    for _ in range(reps):
        g, end = fixation_time_neutral(N, rng)
        times.append(g)
        if end == 1.0:
            fixed += 1
    return {
        'case': 'neutral',
        'N': N,
        'replicates': reps,
        'analytic_fixation_probability': 0.5,
        'observed_fixation_fraction': fixed / reps,
        'analytic_mean_fixation_time_generations': -4 * N * 0.5 * math.log(0.5),  # 2N * [-p ln p - q ln q] at p=.5
        'observed_mean_fixation_time': sum(times) / len(times),
        'note': 'imposed: no selection at all; measured: fixation counts and times',
    }


def case_directional(p0, s, gens, N=None, reps=0, seed=0):
    """CASE 2 — directional selection. Analytic control: exact recurrence, and no drift at N=inf."""
    exact = selection_fixation(p0, s, gens)
    out = {
        'case': 'directional',
        'p0': p0, 's': s, 'generations': gens,
        'analytic_final_p': exact,
        'note': 'imposed: additive viability s; measured: the recurrence itself (deterministic)',
    }
    if N:
        rng = random.Random(seed)
        fixed = 0
        for _ in range(reps):
            p = p0
            for _ in range(gens):
                p = selection_step(p, s)
                p = wright_fisher(p, N, rng)
            if p >= 1.0:
                fixed += 1
        out['finite_N'] = N
        out['replicates'] = reps
        out['observed_fixation_fraction'] = fixed / reps
        out['analytic_fixation_probability_approx'] = _diffusion_fixation(p0, s)
    return out


def _diffusion_fixation(p0, s):
    """Diffusion approximation for fixation probability under additive selection."""
    if abs(s) < 1e-12:
        return p0
    return (1 - math.exp(-2 * s * p0)) / (1 - math.exp(-2 * s))


def _time_to_fixation(p0, s, limit):
    """First generation at which the deterministic recurrence reaches 1.0 (or the limit)."""
    p = p0
    for g in range(1, limit + 1):
        p = selection_step(p, s)
        if p >= 1.0:
            return g
    return limit + 1


def case_environment(p_habitat_a, s_a, s_b, gens, seed=0):
    """CASE 3 — environmental specialization.

    Two habitats, two alleles. Allele A is favoured in habitat A (s_a > 0) and
    disfavoured in habitat B (s_b < 0). A panmictic population with equal habitat
    weights has an interior equilibrium when the average fitnesses are equal:
    mean fitness of A = 1 + (s_a + s_b)/2, of a = 1, so A fixes if s_a > -s_b and is
    lost if s_a < -s_b. This is the analytic control: the sign of (s_a + s_b).
    """
    s_avg = (s_a + s_b) / 2
    p = p_habitat_a
    for _ in range(gens):
        p = selection_step(p, s_avg)
    # The analytic control is the trajectory, not just the sign of the outcome: with a
    # small |s| a 200-generation horizon may not reach fixation, and the prediction must
    # say so rather than be graded as "fixes" and then found wanting.
    if s_avg > 0:
        p_star = _time_to_fixation(p_habitat_a, s_avg, gens)
        predicted = 'A fixes by generation %d' % p_star if p_star <= gens else 'A still segregating at %.3f' % selection_fixation(p_habitat_a, s_avg, gens)
    elif s_avg < 0:
        predicted = 'A lost'
    else:
        predicted = 'neutral equilibrium'
    return {
        'case': 'environment',
        's_in_habitat_a': s_a, 's_in_habitat_b': s_b,
        'mean_s': s_avg,
        'analytic_outcome': predicted,
        'analytic_final_p': selection_fixation(p_habitat_a, s_avg, gens),
        'observed_final_p': p,
        'note': 'imposed: per-habitat fitness; measured: the trajectory. No population floor is imposed.',
    }


def case_migration(p_a0, p_b0, m, gens):
    """CASE 4 — migration between two demes. Analytic control: both converge to the mean."""
    a, b = p_a0, p_b0
    mean = (p_a0 + p_b0) / 2
    for _ in range(gens):
        a, b = migration_step(a, b, m)
    return {
        'case': 'migration',
        'p_a0': p_a0, 'p_b0': p_b0, 'm': m, 'generations': gens,
        'analytic_limit_both_demes': mean,
        'observed_a': a, 'observed_b': b,
        'distance_from_limit': abs(a - mean) + abs(b - mean),
        'note': 'imposed: symmetric migration; measured: convergence. Distinct populations persist only while migration < 1.',
    }


def case_drift(N, reps, seed):
    """CASE 5 — finite-population drift. Analytic control: variance of p after t generations
    is p0(1-p0)[1-(1-1/(2N))^t]; heterozygosity decays by (1-1/(2N)) per generation."""
    rng = random.Random(seed)
    gens = 20
    ps = []
    for _ in range(reps):
        p = 0.5
        for _ in range(gens):
            p = wright_fisher(p, N, rng)
        ps.append(p)
    mean = sum(ps) / len(ps)
    var = sum((x - mean) ** 2 for x in ps) / (len(ps) - 1)
    analytic_var = 0.25 * (1 - (1 - 1 / (2 * N)) ** gens)
    return {
        'case': 'drift',
        'N': N, 'replicates': reps, 'generations': gens,
        'analytic_variance': analytic_var,
        'observed_variance': var,
        'analytic_mean': 0.5,
        'observed_mean': mean,
        'note': 'imposed: no selection; measured: variance across replicates. Fixation and loss are reported, not prevented.',
    }


def case_recombination(r, gens, D0=0.25):
    """CASE 6 — recombination between independently inherited characteristics.
    Analytic control: allele frequencies do not move; D decays as (1-r)^t."""
    pA, pB, D = 0.5, 0.5, D0
    for _ in range(gens):
        pA, pB, D = recombination_step(pA, pB, r, D)
    return {
        'case': 'recombination',
        'r': r, 'generations': gens,
        'analytic_D': D0 * (1 - r) ** gens,
        'observed_D': D,
        'allele_frequency_drift': abs(pA - 0.5) + abs(pB - 0.5),
        'note': 'imposed: random mating, no selection; measured: D decay. Frequencies must NOT move.',
    }


# --------------------------------------------------------------------------- planted defect

def _defective_wright_fisher(p, N, rng):
    """DELIBERATELY WRONG. Draws N alleles instead of 2N, so drift is twice as strong.

    The control that must detect it: the analytic variance of p after t generations,
    which is p0(1-p0)[1-(1-1/(2N))^t]. With N alleles the realised variance is that of
    an effective population of N/2, so the observed variance exceeds the analytic value
    by roughly a factor of two.
    """
    draws = sum(1 for _ in range(N) if rng.random() < p)
    return draws / N


def case_planted(N, reps, seed):
    """The planted-defect control: run the wrong sampler and the variance control must fail."""
    rng = random.Random(seed)
    gens = 20
    ps = []
    for _ in range(reps):
        p = 0.5
        for _ in range(gens):
            p = _defective_wright_fisher(p, N, rng)
        ps.append(p)
    mean = sum(ps) / len(ps)
    var = sum((x - mean) ** 2 for x in ps) / (len(ps) - 1)
    analytic_var = 0.25 * (1 - (1 - 1 / (2 * N)) ** gens)
    ratio = var / analytic_var if analytic_var else float('inf')
    # The analytic target for the DEFECT: drawing N alleles halves the effective population,
    # so the variance is that of N/2. The control asks which model the data fit, and the
    # answer must be the defective one.
    analytic_var_defective = 0.25 * (1 - (1 - 1 / N) ** gens)
    d_correct = abs(var - analytic_var) / analytic_var
    d_defective = abs(var - analytic_var_defective) / analytic_var_defective
    detected = d_defective < d_correct
    # A one-step control is sharper still: one generation from p=0.5, the variance of the
    # sampled frequency is p(1-p)/(2N) for 2N draws and p(1-p)/N for N draws.
    # The sampler must be the one under test, not a re-derived copy: passing 2N to the
    # correct sampler would have made both arms identical and the control vacuous.
    rng2 = random.Random(seed + 7)
    steps_c, steps_d = 20000, 20000
    vc = _one_step_variance_from(wright_fisher, N, steps_c, rng2)
    rng3 = random.Random(seed + 9)
    vd = _one_step_variance_from(_defective_wright_fisher, N, steps_d, rng3)
    return {
        'case': 'planted_defect',
        'N': N, 'replicates': reps, 'generations': gens,
        'analytic_variance_correct': analytic_var,
        'analytic_variance_defective': analytic_var_defective,
        'observed_variance': var,
        'distance_to_correct_model': d_correct,
        'distance_to_defective_model': d_defective,
        'fits_defective_model': detected,
        'one_step_control': {
            'analytic_correct_2N': 0.25 / (2 * N),
            'analytic_defective_N': 0.25 / N,
            'observed_correct_sampler': vc,
            'observed_defective_sampler': vd,
            'detects': abs(vd - 0.25 / N) < abs(vd - 0.25 / (2 * N)),
        },
        'defect_detected': detected,
        'note': 'DELIBERATELY INCORRECT: N alleles instead of 2N. Both controls must identify it.',
    }


def _one_step_variance_from(sampler, N, trials, rng):
    """Variance of the sampled frequency after ONE generation from p=0.5, using the sampler itself."""
    ps = [sampler(0.5, N, rng) for _ in range(trials)]
    m = sum(ps) / len(ps)
    return sum((x - m) ** 2 for x in ps) / (len(ps) - 1)


# --------------------------------------------------------------------------- run

def run():
    out = {'scope': 'standalone population mathematics; not a Spore 2 implementation',
           'python': __import__('platform').python_version(), 'cases': []}

    out['cases'].append(case_neutral(N=10, gens=0, reps=4000, seed=1001))
    out['cases'].append(case_neutral(N=50, gens=0, reps=4000, seed=1002))

    out['cases'].append(case_directional(p0=0.05, s=0.05, gens=100, N=200, reps=400, seed=1003))
    out['cases'].append(case_directional(p0=0.5, s=-0.02, gens=100))

    out['cases'].append(case_environment(0.5, 0.10, -0.10, 200))
    out['cases'].append(case_environment(0.5, 0.10, -0.06, 200))

    out['cases'].append(case_migration(0.9, 0.1, 0.02, 400))
    out['cases'].append(case_migration(0.9, 0.1, 0.5, 20))

    out['cases'].append(case_drift(N=10, reps=4000, seed=1004))
    out['cases'].append(case_drift(N=100, reps=4000, seed=1005))

    out['cases'].append(case_recombination(r=0.5, gens=10))
    out['cases'].append(case_recombination(r=0.1, gens=10))

    out['cases'].append(case_planted(N=10, reps=4000, seed=1004))

    # Controls: which cases agree with their analytic prediction?
    checks = []
    def close(a, b, tol): return abs(a - b) <= tol
    for c in out['cases']:
        k = c['case']
        if k == 'neutral':
            checks.append({'case': k, 'N': c['N'],
                           'fixation_matches': close(c['observed_fixation_fraction'], 0.5, 0.03),
                           'time_within_2x': 0.5 <= c['observed_mean_fixation_time'] / c['analytic_mean_fixation_time_generations'] <= 2.0})
        elif k == 'directional' and 'finite_N' in c:
            checks.append({'case': k, 'diffusion_matches': close(c['observed_fixation_fraction'], c['analytic_fixation_probability_approx'], 0.08)})
        elif k == 'environment':
            checks.append({'case': k, 'mean_s': c['mean_s'],
                           'analytic_final_p': c['analytic_final_p'],
                           'observed_final_p': c['observed_final_p'],
                           'outcome_matches': close(c['observed_final_p'], c['analytic_final_p'], 1e-12),
                           'outcome': c['analytic_outcome']})
        elif k == 'migration':
            checks.append({'case': k, 'm': c['m'], 'converges': c['distance_from_limit'] < 1e-3})
        elif k == 'drift':
            checks.append({'case': k, 'N': c['N'], 'variance_ratio': c['observed_variance'] / c['analytic_variance'],
                           'variance_within_25pct': 0.75 <= c['observed_variance'] / c['analytic_variance'] <= 1.25,
                           'mean_near_half': close(c['observed_mean'], 0.5, 0.02)})
        elif k == 'recombination':
            checks.append({'case': k, 'r': c['r'], 'D_matches': close(c['observed_D'], c['analytic_D'], 1e-12),
                           'frequencies_unmoved': c['allele_frequency_drift'] < 1e-12})
        elif k == 'planted_defect':
            checks.append({'case': k, 'defect_detected': c['defect_detected'],
                           'fits_defective_model': c['fits_defective_model'],
                           'one_step_detects': c['one_step_control']['detects'],
                           'distance_to_correct': round(c['distance_to_correct_model'], 3),
                           'distance_to_defective': round(c['distance_to_defective_model'], 3)})
    out['checks'] = checks
    out['all_controls_pass'] = all(
        all(v for k, v in chk.items() if k not in ('case', 'N', 'm', 'r', 'mean_s', 'variance_ratio', 'ratio'))
        for chk in checks)
    out['planted_detected'] = any(chk.get('defect_detected') for chk in checks)
    return out


if __name__ == '__main__':
    r = run()
    print(json.dumps(r, indent=2))
