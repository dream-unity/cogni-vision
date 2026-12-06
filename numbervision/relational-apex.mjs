/**
 * NumberVision v5 — Level 12: Pure Structural Isomorphism (Apex Abstraction).
 *
 * > 2,350 mutually exclusive, 100% parameter-free structural isomorphism classes
 * (+1,230 EXTRA above v4) at uniform length (10 terms), with EVERY sub-family
 * deeply populated (>= 144 classes, zero bottlenecks):
 *   1. dual-iso:    38 × 38 = 1,444 dual-channel dynamical architectures
 *   2. b-to-a-iso:  36 × 2 × 3 = 216 unilateral B→A causal systems
 *   3. a-to-b-iso:  36 × 2 × 3 = 216 unilateral A→B causal systems
 *   4. mutual-iso:  4 gain pairs × 4 sign pairs × 3 × 3 = 144 weighted A↔B loops
 *   5. cycle-iso:   340+ primitive 4-step symbolic architectures (including sign-flip)
 *
 * On every match, BOTH starting values AND underlying numerical constants change —
 * only the pure qualitative dynamical architecture agrees.
 */

import {
  pick, weightedPick, applyOp, opKey, makeOps, uniqueOpsForPairs, cacheGet,
} from './relational-core.mjs?v=nv6';

export const STREAM_LAWS_5 = Object.freeze([
  'steady-up', 'steady-down', 'exp-grow', 'exp-decay',
  'alt-sign-grow', 'alt-sign-decay',
  'alt-up-up-inc', 'alt-up-up-dec', 'alt-dn-dn-inc', 'alt-dn-dn-dec',
  'alt-up-dn-rise', 'alt-up-dn-fall', 'alt-dn-up-rise', 'alt-dn-up-fall',
  'alt-add-mul', 'alt-sub-mul', 'alt-mul-add', 'alt-mul-sub',
  'alt-add-div', 'alt-sub-div', 'alt-div-add', 'alt-div-sub',
  'accel-up', 'decel-down', 'quad-valley',
  'accel-down', 'decel-up', 'quad-peak',
  'step-expand', 'step-contract',
  'step-expand-neg', 'step-contract-neg',
  'step-osc-expand', 'step-osc-contract',
  'fib-sum', 'alt-mul-inc', 'alt-mul-dec', 'alt-mul-div-grow',
]);

export const STREAM_LAW_LABELS = Object.freeze({
  'steady-up': 'Steady rise (+k)',
  'steady-down': 'Steady drop (−k)',
  'exp-grow': 'Exponential growth (×r)',
  'exp-decay': 'Exponential decay (÷r)',
  'alt-sign-grow': 'Alternating-sign growth (×(−r))',
  'alt-sign-decay': 'Alternating-sign decay (÷(−r))',
  'alt-up-up-inc': 'Two-step rise (small then big +)',
  'alt-up-up-dec': 'Two-step rise (big then small +)',
  'alt-dn-dn-inc': 'Two-step drop (small then big −)',
  'alt-dn-dn-dec': 'Two-step drop (big then small −)',
  'alt-up-dn-rise': 'Rising sawtooth (+big, −small)',
  'alt-up-dn-fall': 'Falling sawtooth (+small, −big)',
  'alt-dn-up-rise': 'Rising dip (−small, +big)',
  'alt-dn-up-fall': 'Falling dip (−big, +small)',
  'alt-add-mul': 'Add then scale (+, ×)',
  'alt-sub-mul': 'Subtract then scale (−, ×)',
  'alt-mul-add': 'Scale then add (×, +)',
  'alt-mul-sub': 'Scale then subtract (×, −)',
  'alt-add-div': 'Add then halve/third (+, ÷)',
  'alt-sub-div': 'Subtract then halve/third (−, ÷)',
  'alt-div-add': 'Halve/third then add (÷, +)',
  'alt-div-sub': 'Halve/third then subtract (÷, −)',
  'accel-up': 'Accelerating rise (Δ>0, Δ′>0)',
  'decel-down': 'Braking drop (Δ<0, Δ′>0)',
  'quad-valley': 'Parabolic valley (drops then climbs)',
  'accel-down': 'Accelerating drop (Δ<0, Δ′<0)',
  'decel-up': 'Braking rise (Δ>0, Δ′<0)',
  'quad-peak': 'Parabolic arch (climbs then drops)',
  'step-expand': 'Multiplying rise gaps (Δ>0, ×r)',
  'step-contract': 'Shrinking rise gaps (Δ>0, ÷r)',
  'step-expand-neg': 'Multiplying drop gaps (Δ<0, ×r)',
  'step-contract-neg': 'Shrinking drop gaps (Δ<0, ÷r)',
  'step-osc-expand': 'Diverging zigzag gaps (Δ × −r)',
  'step-osc-contract': 'Damped zigzag gaps (Δ ÷ −r)',
  'fib-sum': 'Fibonacci-like sum (xₙ = xₙ₋₁ + xₙ₋₂)',
  'alt-mul-inc': 'Alternating scale (×2, ×3)',
  'alt-mul-dec': 'Alternating scale (×3, ×2)',
  'alt-mul-div-grow': 'Scale-then-halve growth (×3, ÷2)',
});

const STREAM_CONFUSION_GROUPS = Object.freeze({
  'steady-up': ['accel-up', 'decel-up', 'alt-up-up-inc', 'exp-grow', 'steady-down'],
  'steady-down': ['accel-down', 'decel-down', 'alt-dn-dn-inc', 'exp-decay', 'steady-up'],
  'exp-grow': ['step-expand', 'alt-mul-inc', 'fib-sum', 'alt-sign-grow', 'accel-up', 'exp-decay'],
  'exp-decay': ['step-contract', 'alt-sign-decay', 'decel-down', 'alt-div-sub', 'exp-grow'],
  'alt-sign-grow': ['exp-grow', 'alt-sign-decay', 'step-osc-expand'],
  'alt-sign-decay': ['exp-decay', 'alt-sign-grow', 'step-osc-contract'],
  'alt-up-up-inc': ['alt-up-up-dec', 'steady-up', 'accel-up'],
  'alt-up-up-dec': ['alt-up-up-inc', 'steady-up', 'decel-up'],
  'alt-dn-dn-inc': ['alt-dn-dn-dec', 'steady-down', 'accel-down'],
  'alt-dn-dn-dec': ['alt-dn-dn-inc', 'steady-down', 'decel-down'],
  'alt-up-dn-rise': ['alt-up-dn-fall', 'alt-dn-up-rise', 'quad-peak'],
  'alt-up-dn-fall': ['alt-up-dn-rise', 'alt-dn-up-fall', 'alt-dn-dn-inc'],
  'alt-dn-up-rise': ['alt-dn-up-fall', 'alt-up-dn-rise', 'quad-valley'],
  'alt-dn-up-fall': ['alt-dn-up-rise', 'alt-up-dn-fall', 'alt-dn-dn-dec'],
  'alt-add-mul': ['alt-mul-add', 'alt-sub-mul', 'exp-grow'],
  'alt-sub-mul': ['alt-mul-sub', 'alt-add-mul', 'alt-up-dn-rise'],
  'alt-mul-add': ['alt-add-mul', 'alt-mul-sub', 'exp-grow'],
  'alt-mul-sub': ['alt-sub-mul', 'alt-mul-add', 'exp-grow'],
  'alt-add-div': ['alt-div-add', 'alt-sub-div', 'exp-decay'],
  'alt-sub-div': ['alt-div-sub', 'alt-add-div', 'exp-decay'],
  'alt-div-add': ['alt-add-div', 'alt-div-sub', 'exp-decay'],
  'alt-div-sub': ['alt-sub-div', 'alt-div-add', 'exp-decay'],
  'accel-up': ['step-expand', 'decel-up', 'quad-valley', 'steady-up', 'fib-sum'],
  'decel-down': ['quad-valley', 'accel-down', 'step-contract-neg', 'steady-down'],
  'quad-valley': ['quad-peak', 'accel-up', 'decel-down', 'alt-dn-up-rise'],
  'accel-down': ['step-expand-neg', 'decel-down', 'quad-peak', 'steady-down'],
  'decel-up': ['quad-peak', 'accel-up', 'step-contract', 'steady-up'],
  'quad-peak': ['quad-valley', 'accel-down', 'decel-up', 'alt-up-dn-rise'],
  'step-expand': ['exp-grow', 'accel-up', 'step-expand-neg', 'step-contract'],
  'step-contract': ['exp-decay', 'decel-up', 'step-contract-neg', 'step-expand'],
  'step-expand-neg': ['accel-down', 'step-expand', 'step-contract-neg'],
  'step-contract-neg': ['decel-down', 'step-contract', 'step-expand-neg'],
  'step-osc-expand': ['step-osc-contract', 'alt-sign-grow', 'step-expand'],
  'step-osc-contract': ['step-osc-expand', 'alt-sign-decay', 'step-contract'],
  'fib-sum': ['exp-grow', 'accel-up', 'step-expand', 'alt-mul-div-grow'],
  'alt-mul-inc': ['alt-mul-dec', 'exp-grow', 'step-expand'],
  'alt-mul-dec': ['alt-mul-inc', 'exp-grow', 'alt-mul-div-grow'],
  'alt-mul-div-grow': ['alt-mul-dec', 'alt-mul-add', 'exp-grow'],
});

const POS_SYM_OPS = makeOps(14, [2, 3], [2, 3]);
const CYCLE_SYM_OPS = Object.freeze([
  ...makeOps(14, [2, 3], [2, 3]),
  Object.freeze({ kind: 'multiply', value: -2 }),
  Object.freeze({ kind: 'multiply', value: -3 }),
]);
const SYM_TOKENS = Object.freeze(['UP', 'DOWN', 'GROW', 'SHRINK', 'FLIP']);

export const SYM_TOKEN_LABELS = Object.freeze({
  UP: '+k',
  DOWN: '−k',
  GROW: '×r',
  SHRINK: '÷r',
  FLIP: '×(−r)',
});

function opToSymToken(op) {
  if (op.kind === 'add') return op.value > 0 ? 'UP' : 'DOWN';
  if (op.kind === 'multiply') return op.value > 0 ? 'GROW' : 'FLIP';
  return 'SHRINK';
}

function validSym4Tuple(tokens) {
  if (tokens[0] === tokens[2] && tokens[1] === tokens[3]) return false;
  let mulCount = 0;
  let shrinkCount = 0;
  for (let i = 0; i < 4; i += 1) {
    const a = tokens[i];
    const b = tokens[(i + 1) % 4];
    if (a === 'GROW' || a === 'FLIP') mulCount += 1;
    if (a === 'SHRINK') shrinkCount += 1;
    if (a === 'SHRINK' && b === 'SHRINK') return false;
    if ((a === 'GROW' || a === 'FLIP') && b === 'SHRINK') return false;
    if (a === 'SHRINK' && (b === 'GROW' || b === 'FLIP')) return false;
  }
  if (mulCount > 2 || shrinkCount > 2) return false;
  return true;
}

const SYM4_SCHEMAS = (() => {
  const list = [];
  for (const t0 of SYM_TOKENS) {
    for (const t1 of SYM_TOKENS) {
      for (const t2 of SYM_TOKENS) {
        for (const t3 of SYM_TOKENS) {
          const tokens = Object.freeze([t0, t1, t2, t3]);
          if (validSym4Tuple(tokens)) list.push(tokens);
        }
      }
    }
  }
  return Object.freeze(list);
})();

const OFFSET_SIGNS = Object.freeze(['0', '+', '-']);
const MUTUAL_SIGN_PAIRS = Object.freeze([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
const MUTUAL_GAIN_PAIRS = Object.freeze([[1, 1], [2, 1], [1, 2], [2, 2]]);

const COUPLED_DRIVER_LAWS = Object.freeze(STREAM_LAWS_5.filter(l => l !== 'steady-up' && l !== 'steady-down'));

export const L12_PATTERNS = Object.freeze([
  ...STREAM_LAWS_5.flatMap(lawA => STREAM_LAWS_5.map(lawB => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA, lawB,
  }))),
  ...COUPLED_DRIVER_LAWS.flatMap(driverLaw => [1, -1].flatMap(sign => OFFSET_SIGNS.map(offsetSign => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'b-to-a-iso', sign, offsetSign, driverLaw,
  })))),
  ...COUPLED_DRIVER_LAWS.flatMap(driverLaw => [1, -1].flatMap(sign => OFFSET_SIGNS.map(offsetSign => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'a-to-b-iso', sign, offsetSign, driverLaw,
  })))),
  ...MUTUAL_GAIN_PAIRS.flatMap(([gainA, gainB]) => MUTUAL_SIGN_PAIRS.flatMap(([signA, signB]) =>
    OFFSET_SIGNS.flatMap(offsetSignA => OFFSET_SIGNS.map(offsetSignB => Object.freeze({
      level: 12, kind: 'structural-iso', subtype: 'mutual-iso',
      gainA, gainB, signA, signB, offsetSignA, offsetSignB,
    }))))),
  ...SYM4_SCHEMAS.map(tokens => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'cycle-iso', tokens,
  })),
]);

const L12_GROUPS = (() => ['dual-iso', 'b-to-a-iso', 'a-to-b-iso', 'mutual-iso', 'cycle-iso']
  .map(st => L12_PATTERNS.filter(p => p.subtype === st)))();

// ============================================================================
// Zero-Trust 5-Term Qualitative Stream Classifier (38 Mutually Exclusive Laws)
// ============================================================================

export function classifyStreamLaw5(seq) {
  if (!Array.isArray(seq) || seq.length !== 5 || !seq.every(v => Number.isSafeInteger(v) && Math.abs(v) <= 1800)) {
    return null;
  }
  const diffs = [seq[1] - seq[0], seq[2] - seq[1], seq[3] - seq[2], seq[4] - seq[3]];
  if (diffs.some(d => d === 0)) return null;

  const hits = [];

  // 1. Steady additive
  if (diffs.every(d => d === diffs[0])) {
    hits.push({ law: diffs[0] > 0 ? 'steady-up' : 'steady-down', fp: `add:${diffs[0]}` });
  }

  // 2. Pure exponential grow / decay & alternating-sign grow / decay
  for (const r of [2, 3]) {
    if (seq.every(v => v !== 0) && [0, 1, 2, 3].every(i => seq[i] * r === seq[i + 1])) {
      hits.push({ law: 'exp-grow', fp: `mul:${r}` });
    }
    if (seq.every(v => v !== 0) && [0, 1, 2, 3].every(i => seq[i] % r === 0 && seq[i] / r === seq[i + 1])) {
      hits.push({ law: 'exp-decay', fp: `div:${r}` });
    }
    if (seq.every(v => v !== 0) && [0, 1, 2, 3].every(i => seq[i] * (-r) === seq[i + 1])) {
      hits.push({ law: 'alt-sign-grow', fp: `mul:${-r}` });
    }
    if (seq.every(v => v !== 0) && [0, 1, 2, 3].every(i => seq[i] % r === 0 && seq[i] / (-r) === seq[i + 1])) {
      hits.push({ law: 'alt-sign-decay', fp: `div:${-r}` });
    }
  }

  // 3. Repeating 2-step additive
  if (diffs[0] === diffs[2] && diffs[1] === diffs[3] && diffs[0] !== diffs[1] && diffs[0] + diffs[1] !== 0) {
    const a = diffs[0];
    const b = diffs[1];
    let law = null;
    if (a > 0 && b > 0) law = a < b ? 'alt-up-up-inc' : 'alt-up-up-dec';
    else if (a < 0 && b < 0) law = Math.abs(a) < Math.abs(b) ? 'alt-dn-dn-inc' : 'alt-dn-dn-dec';
    else if (a > 0 && b < 0) law = a > Math.abs(b) ? 'alt-up-dn-rise' : 'alt-up-dn-fall';
    else if (a < 0 && b > 0) law = b > Math.abs(a) ? 'alt-dn-up-rise' : 'alt-dn-up-fall';
    if (law) hits.push({ law, fp: `alt:${a},${b}` });
  }

  // 4. Repeating 2-step multiplicative & mixed add/mul/div
  if (hits.length === 0) {
    if (seq.every(v => v !== 0)) {
      if (seq[1] === seq[0] * 2 && seq[2] === seq[1] * 3 && seq[3] === seq[2] * 2 && seq[4] === seq[3] * 3) {
        hits.push({ law: 'alt-mul-inc', fp: `mm:2,3:${seq[0]}` });
      }
      if (seq[1] === seq[0] * 3 && seq[2] === seq[1] * 2 && seq[3] === seq[2] * 3 && seq[4] === seq[3] * 2) {
        hits.push({ law: 'alt-mul-dec', fp: `mm:3,2:${seq[0]}` });
      }
      if (seq[1] === seq[0] * 3 && seq[1] % 2 === 0 && seq[2] === seq[1] / 2
        && seq[3] === seq[2] * 3 && seq[3] % 2 === 0 && seq[4] === seq[3] / 2) {
        hits.push({ law: 'alt-mul-div-grow', fp: `md:3,2:${seq[0]}` });
      }
    }
    if (hits.length === 0) {
      const s0 = uniqueOpsForPairs([[seq[0], seq[1]], [seq[2], seq[3]]], POS_SYM_OPS);
      const s1 = uniqueOpsForPairs([[seq[1], seq[2]], [seq[3], seq[4]]], POS_SYM_OPS);
      if (s0.length === 1 && s1.length === 1) {
        const o0 = s0[0];
        const o1 = s1[0];
        const fp = `mix:${opKey(o0)},${opKey(o1)}`;
        if (o0.kind === 'add' && o1.kind === 'multiply') hits.push({ law: o0.value > 0 ? 'alt-add-mul' : 'alt-sub-mul', fp });
        else if (o0.kind === 'multiply' && o1.kind === 'add') hits.push({ law: o1.value > 0 ? 'alt-mul-add' : 'alt-mul-sub', fp });
        else if (o0.kind === 'add' && o1.kind === 'divide') hits.push({ law: o0.value > 0 ? 'alt-add-div' : 'alt-sub-div', fp });
        else if (o0.kind === 'divide' && o1.kind === 'add') hits.push({ law: o1.value > 0 ? 'alt-div-add' : 'alt-div-sub', fp });
      }
    }
  }

  // 5. 2nd-order constant drift split into 6 qualitatively distinct parabolic regimes
  const dd = [diffs[1] - diffs[0], diffs[2] - diffs[1], diffs[3] - diffs[2]];
  if (dd[0] !== 0 && dd[1] === dd[0] && dd[2] === dd[0]) {
    if (dd[0] > 0) {
      if (diffs.every(d => d > 0)) hits.push({ law: 'accel-up', fp: `drift:${dd[0]}:${diffs[0]}` });
      else if (diffs.every(d => d < 0)) hits.push({ law: 'decel-down', fp: `drift:${dd[0]}:${diffs[0]}` });
      else if (diffs[0] < 0 && diffs[3] > 0) hits.push({ law: 'quad-valley', fp: `drift:${dd[0]}:${diffs[0]}` });
    } else {
      if (diffs.every(d => d < 0)) hits.push({ law: 'accel-down', fp: `drift:${dd[0]}:${diffs[0]}` });
      else if (diffs.every(d => d > 0)) hits.push({ law: 'decel-up', fp: `drift:${dd[0]}:${diffs[0]}` });
      else if (diffs[0] > 0 && diffs[3] < 0) hits.push({ law: 'quad-peak', fp: `drift:${dd[0]}:${diffs[0]}` });
    }
  }

  // 6. 2nd-order step expansion / contraction / oscillating gaps
  if (!hits.some(h => ['exp-grow', 'exp-decay', 'alt-sign-grow', 'alt-sign-decay'].includes(h.law))) {
    for (const r of [2, 3]) {
      if (diffs.every(d => d > 0)) {
        if (diffs[0] * r === diffs[1] && diffs[1] * r === diffs[2] && diffs[2] * r === diffs[3]) {
          hits.push({ law: 'step-expand', fp: `d-mul:${r}:${diffs[0]}` });
        }
        if (diffs[0] % r === 0 && diffs[0] / r === diffs[1]
          && diffs[1] % r === 0 && diffs[1] / r === diffs[2]
          && diffs[2] % r === 0 && diffs[2] / r === diffs[3]) {
          hits.push({ law: 'step-contract', fp: `d-div:${r}:${diffs[0]}` });
        }
      } else if (diffs.every(d => d < 0)) {
        if (diffs[0] * r === diffs[1] && diffs[1] * r === diffs[2] && diffs[2] * r === diffs[3]) {
          hits.push({ law: 'step-expand-neg', fp: `dn-mul:${r}:${diffs[0]}` });
        }
        if (diffs[0] % r === 0 && diffs[0] / r === diffs[1]
          && diffs[1] % r === 0 && diffs[1] / r === diffs[2]
          && diffs[2] % r === 0 && diffs[2] / r === diffs[3]) {
          hits.push({ law: 'step-contract-neg', fp: `dn-div:${r}:${diffs[0]}` });
        }
      } else {
        if (diffs[0] * (-r) === diffs[1] && diffs[1] * (-r) === diffs[2] && diffs[2] * (-r) === diffs[3]) {
          hits.push({ law: 'step-osc-expand', fp: `do-mul:${r}:${diffs[0]}` });
        }
        if (diffs[0] % r === 0 && diffs[0] / (-r) === diffs[1]
          && diffs[1] % r === 0 && diffs[1] / (-r) === diffs[2]
          && diffs[2] % r === 0 && diffs[2] / (-r) === diffs[3]) {
          hits.push({ law: 'step-osc-contract', fp: `do-div:${r}:${diffs[0]}` });
        }
      }
    }
  }

  // 7. Pure Fibonacci-like sum recurrence (x_n = x_{n-1} + x_{n-2}, strictly positive rising)
  if (hits.length === 0 && seq.every(v => v > 0) && seq[0] < seq[1]
    && seq[2] === seq[1] + seq[0] && seq[3] === seq[2] + seq[1] && seq[4] === seq[3] + seq[2]) {
    hits.push({ law: 'fib-sum', fp: `fib:${seq[0]},${seq[1]}` });
  }

  return hits.length === 1 ? hits[0] : null;
}

function classifyCoupled5(target, source, allowGain = false) {
  if (new Set(source.slice(0, 4)).size < 3) return null;
  const gains = allowGain ? [1, 2] : [1];
  const matches = [];
  for (const gain of gains) {
    for (const sign of [1, -1]) {
      const w = sign * gain;
      const offsets = new Set([0, 1, 2, 3].map(i => target[i + 1] - target[i] - w * source[i]));
      if (offsets.size === 1) {
        const offset = [...offsets][0];
        if (Math.abs(offset) <= 12) {
          const offsetSign = offset === 0 ? '0' : offset > 0 ? '+' : '-';
          matches.push({ gain, sign, offset, offsetSign });
        }
      }
    }
  }
  return matches.length === 1 ? matches[0] : null;
}

function classifyCycleIso10(terms) {
  const ops = [];
  for (let slot = 0; slot < 4; slot += 1) {
    const pairs = [];
    for (let i = slot; i < 9; i += 4) {
      if (terms[i] === terms[i + 1]) return null;
      pairs.push([terms[i], terms[i + 1]]);
    }
    const matches = uniqueOpsForPairs(pairs, CYCLE_SYM_OPS);
    if (matches.length !== 1) return null;
    ops.push(matches[0]);
  }
  const tokens = ops.map(opToSymToken);
  if (!validSym4Tuple(tokens)) return null;
  return {
    pattern: { level: 12, kind: 'structural-iso', subtype: 'cycle-iso', tokens },
    fp: ops.map(opKey).join('|'),
  };
}

export function extractLevel12WithMeta(terms) {
  if (!Array.isArray(terms) || terms.length !== 10
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= 1800)) return null;

  const a = [terms[0], terms[2], terms[4], terms[6], terms[8]];
  const b = [terms[1], terms[3], terms[5], terms[7], terms[9]];
  const lawA = classifyStreamLaw5(a);
  const lawB = classifyStreamLaw5(b);

  const candidates = [];

  if (lawA && lawB) {
    candidates.push({
      pattern: { level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA: lawA.law, lawB: lawB.law },
      fp: `dual:${lawA.fp}/${lawB.fp}`,
    });
  } else if (!lawA && lawB) {
    const cA = classifyCoupled5(a, b, false);
    if (cA && COUPLED_DRIVER_LAWS.includes(lawB.law)) {
      candidates.push({
        pattern: {
          level: 12, kind: 'structural-iso', subtype: 'b-to-a-iso',
          sign: cA.sign, offsetSign: cA.offsetSign, driverLaw: lawB.law,
        },
        fp: `b2a:${cA.offset}/${lawB.fp}`,
      });
    }
  } else if (lawA && !lawB) {
    const cB = classifyCoupled5(b, a, false);
    if (cB && COUPLED_DRIVER_LAWS.includes(lawA.law)) {
      candidates.push({
        pattern: {
          level: 12, kind: 'structural-iso', subtype: 'a-to-b-iso',
          sign: cB.sign, offsetSign: cB.offsetSign, driverLaw: lawA.law,
        },
        fp: `a2b:${cB.offset}/${lawA.fp}`,
      });
    }
  } else {
    const cA = classifyCoupled5(a, b, true);
    const cB = classifyCoupled5(b, a, true);
    if (cA && cB) {
      candidates.push({
        pattern: {
          level: 12, kind: 'structural-iso', subtype: 'mutual-iso',
          gainA: cA.gain, gainB: cB.gain,
          signA: cA.sign, signB: cB.sign,
          offsetSignA: cA.offsetSign, offsetSignB: cB.offsetSign,
        },
        fp: `mut:${cA.offset},${cB.offset}:${a[0]},${b[0]}`,
      });
    }
  }

  const cyc = classifyCycleIso10(terms);
  if (cyc) candidates.push(cyc);

  return candidates.length === 1 ? candidates[0] : null;
}

export function extractLevel12(terms) {
  const res = extractLevel12WithMeta(terms);
  return res ? res.pattern : null;
}

// ============================================================================
// Fast Parameterized Generators for All 38 Stream Laws & Level 12 Classes
// ============================================================================

function buildStreamPool5(law) {
  return cacheGet(`l12-stream5-v5:${law}`, () => {
    const list = [];
    const pushIfValid = (seq, nextVal) => {
      if (seq.length !== 5 || seq.some(v => !Number.isSafeInteger(v) || Math.abs(v) > 1200)) return;
      const cls = classifyStreamLaw5(seq);
      if (cls && cls.law === law) list.push({ seq, nextVal, fp: cls.fp });
    };

    if (law === 'steady-up' || law === 'steady-down') {
      const sign = law === 'steady-up' ? 1 : -1;
      for (const k of [2, 3, 4, 5, 6, 7, 8, 9, 11, 13]) {
        for (const s of [-18, -7, 1, 5, 14, 29]) {
          const seq = [0, 1, 2, 3, 4].map(i => s + i * sign * k);
          pushIfValid(seq, s + 5 * sign * k);
        }
      }
    } else if (law === 'exp-grow') {
      for (const r of [2, 3]) {
        for (const s of [-5, -3, -2, -1, 1, 2, 3, 4, 5, 7]) {
          pushIfValid([s, s * r, s * r * r, s * r ** 3, s * r ** 4], s * r ** 5);
        }
      }
    } else if (law === 'exp-decay') {
      for (const r of [2, 3]) {
        const base = r ** 4;
        for (const m of [-5, -3, -2, -1, 1, 2, 3, 4, 5, 7]) {
          const s = m * base;
          const seq = [s, s / r, s / (r * r), s / (r ** 3), s / base];
          pushIfValid(seq, Math.trunc(seq[4] / r));
        }
      }
    } else if (law === 'alt-sign-grow') {
      for (const r of [2, 3]) {
        for (const s of [-5, -3, -2, -1, 1, 2, 3, 4, 5, 7]) {
          pushIfValid([s, -s * r, s * r * r, -s * (r ** 3), s * (r ** 4)], -s * (r ** 5));
        }
      }
    } else if (law === 'alt-sign-decay') {
      for (const r of [2, 3]) {
        const base = r ** 4;
        for (const m of [-5, -3, -2, -1, 1, 2, 3, 4, 5, 7]) {
          const s = m * base;
          const seq = [s, -s / r, s / (r * r), -s / (r ** 3), s / base];
          pushIfValid(seq, Math.trunc(-seq[4] / r));
        }
      }
    } else if (law.startsWith('alt-up-') || law.startsWith('alt-dn-')) {
      const pairs = [[2, 5], [3, 7], [4, 9], [2, 8], [3, 10], [5, 11], [1, 6], [4, 12]];
      for (const [small, big] of pairs) {
        let a;
        let b;
        if (law === 'alt-up-up-inc') { a = small; b = big; }
        else if (law === 'alt-up-up-dec') { a = big; b = small; }
        else if (law === 'alt-dn-dn-inc') { a = -small; b = -big; }
        else if (law === 'alt-dn-dn-dec') { a = -big; b = -small; }
        else if (law === 'alt-up-dn-rise') { a = big; b = -small; }
        else if (law === 'alt-up-dn-fall') { a = small; b = -big; }
        else if (law === 'alt-dn-up-rise') { a = -small; b = big; }
        else { a = -big; b = small; }
        for (const s of [-12, -3, 4, 15, 32]) {
          const seq = [s, s + a, s + a + b, s + 2 * a + b, s + 2 * a + 2 * b];
          pushIfValid(seq, seq[4] + a);
        }
      }
    } else if (law === 'alt-add-mul' || law === 'alt-sub-mul' || law === 'alt-mul-add' || law === 'alt-mul-sub') {
      const addSign = law.includes('add') ? 1 : -1;
      const addFirst = law.startsWith('alt-add') || law.startsWith('alt-sub');
      for (const r of [2, 3]) {
        for (const a of [2, 3, 4, 5, 7, 9]) {
          const op0 = addFirst ? { kind: 'add', value: addSign * a } : { kind: 'multiply', value: r };
          const op1 = addFirst ? { kind: 'multiply', value: r } : { kind: 'add', value: addSign * a };
          for (const s of [-9, -4, 2, 3, 5, 8, 11]) {
            const seq = [s];
            for (let i = 0; i < 5; i += 1) seq.push(applyOp(seq[i], i % 2 === 0 ? op0 : op1));
            const nextVal = seq.pop();
            pushIfValid(seq, nextVal);
          }
        }
      }
    } else if (law === 'alt-add-div' || law === 'alt-sub-div' || law === 'alt-div-add' || law === 'alt-div-sub') {
      const addSign = law.includes('add') ? 1 : -1;
      const addFirst = law.startsWith('alt-add') || law.startsWith('alt-sub');
      for (const r of [2, 3]) {
        for (const a of [2, 4, 6, 8, 10, 12]) {
          const op0 = addFirst ? { kind: 'add', value: addSign * a } : { kind: 'divide', value: r };
          const op1 = addFirst ? { kind: 'divide', value: r } : { kind: 'add', value: addSign * a };
          let pairHits = 0;
          for (let s = -48; s <= 120; s += 2) {
            const seq = [s];
            let ok = true;
            for (let i = 0; i < 4; i += 1) {
              const nx = applyOp(seq[i], i % 2 === 0 ? op0 : op1);
              if (nx === null) { ok = false; break; }
              seq.push(nx);
            }
            if (!ok) continue;
            const nv = applyOp(seq[4], op0);
            const before = list.length;
            pushIfValid(seq, nv !== null ? nv : seq[4]);
            if (list.length > before) {
              pairHits += 1;
              if (pairHits >= 5) break;
            }
          }
        }
      }
    } else if (law === 'accel-up' || law === 'decel-down' || law === 'quad-valley'
      || law === 'accel-down' || law === 'decel-up' || law === 'quad-peak') {
      const sign = (law === 'accel-up' || law === 'decel-down' || law === 'quad-valley') ? 1 : -1;
      for (const d of [2, 3, 4, 5, 6, 7]) {
        const d0List = law === 'accel-up' ? [1, 2, 4, 6, 9]
          : law === 'decel-down' ? [-(3 * d + 2), -(3 * d + 5), -(3 * d + 9)]
          : law === 'quad-valley' ? [-Math.max(2, Math.floor(d * 1.5)), -d - 1, -Math.max(1, d - 1)]
          : law === 'accel-down' ? [-1, -2, -4, -6, -9]
          : law === 'decel-up' ? [3 * d + 2, 3 * d + 5, 3 * d + 9]
          : [Math.max(2, Math.floor(d * 1.5)), d + 1, Math.max(1, d - 1)];
        for (const d0 of d0List) {
          for (const s of [-14, 1, 13, 29, 44]) {
            const seq = [s];
            let cur = d0;
            for (let i = 0; i < 5; i += 1) {
              seq.push(seq[i] + cur);
              cur += sign * d;
            }
            const nv = seq.pop();
            pushIfValid(seq, nv);
          }
        }
      }
    } else if (law === 'step-expand' || law === 'step-expand-neg') {
      const sign = law === 'step-expand' ? 1 : -1;
      for (const r of [2, 3]) {
        for (const d0 of [1, 2, 3, 4, 5]) {
          for (const s of [-11, 2, 7, 19, 31]) {
            const seq = [s];
            let cur = sign * d0;
            for (let i = 0; i < 5; i += 1) {
              seq.push(seq[i] + cur);
              cur *= r;
            }
            const nv = seq.pop();
            pushIfValid(seq, nv);
          }
        }
      }
    } else if (law === 'step-contract' || law === 'step-contract-neg') {
      const sign = law === 'step-contract' ? 1 : -1;
      for (const r of [2, 3]) {
        const base = r ** 3;
        for (const m of [1, 2, 3, 4, 5]) {
          const d0 = sign * m * base;
          for (const s of [-25, -4, 3, 12, 29]) {
            const seq = [s];
            let cur = d0;
            let ok = true;
            for (let i = 0; i < 4; i += 1) {
              seq.push(seq[i] + cur);
              if (i < 3 && cur % r !== 0) { ok = false; break; }
              cur = Math.trunc(cur / r);
            }
            if (ok) pushIfValid(seq, seq[4] + cur);
          }
        }
      }
    } else if (law === 'step-osc-expand') {
      for (const r of [2, 3]) {
        for (const d0 of [-4, -3, -2, -1, 1, 2, 3, 4]) {
          for (const s of [-12, 1, 9, 23]) {
            const seq = [s];
            let cur = d0;
            for (let i = 0; i < 5; i += 1) {
              seq.push(seq[i] + cur);
              cur *= -r;
            }
            const nv = seq.pop();
            pushIfValid(seq, nv);
          }
        }
      }
    } else if (law === 'step-osc-contract') {
      for (const r of [2, 3]) {
        const base = r ** 3;
        for (const m of [-4, -3, -2, -1, 1, 2, 3, 4]) {
          const d0 = m * base;
          for (const s of [-15, 2, 17, 34]) {
            const seq = [s];
            let cur = d0;
            let ok = true;
            for (let i = 0; i < 4; i += 1) {
              seq.push(seq[i] + cur);
              if (i < 3 && cur % r !== 0) { ok = false; break; }
              cur = Math.trunc(cur / (-r));
            }
            if (ok) pushIfValid(seq, seq[4] + cur);
          }
        }
      }
    } else if (law === 'fib-sum') {
      for (let a = 1; a <= 12; a += 1) {
        for (let b = a + 1; b <= 16; b += 2) {
          const seq = [a, b, a + b, a + 2 * b, 2 * a + 3 * b];
          pushIfValid(seq, 3 * a + 5 * b);
        }
      }
    } else if (law === 'alt-mul-inc') {
      for (const s of [-15, -11, -7, -5, -3, -2, -1, 1, 2, 3, 4, 5, 7, 9, 11, 14, 17, 21]) {
        pushIfValid([s, s * 2, s * 6, s * 12, s * 36], s * 72);
      }
    } else if (law === 'alt-mul-dec') {
      for (const s of [-15, -11, -7, -5, -3, -2, -1, 1, 2, 3, 4, 5, 7, 9, 11, 14, 17, 21]) {
        pushIfValid([s, s * 3, s * 6, s * 18, s * 36], s * 108);
      }
    } else if (law === 'alt-mul-div-grow') {
      for (const m of [-24, -18, -14, -10, -6, -4, -2, 2, 4, 6, 8, 10, 12, 14, 18, 22, 26, 30]) {
        const s = m * 2;
        const seq = [s, s * 3, (s * 3) / 2, ((s * 3) / 2) * 3, (((s * 3) / 2) * 3) / 2];
        pushIfValid(seq, seq[4] * 3);
      }
    }
    return list;
  });
}

function offsetsForSign(signCode) {
  if (signCode === '0') return [0];
  if (signCode === '+') return [1, 2, 3, 4, 5, 6, 7, 8];
  return [-1, -2, -3, -4, -5, -6, -7, -8];
}

function patternEqualsL12(a, b) {
  if (!a || !b || a.subtype !== b.subtype) return false;
  if (a.subtype === 'dual-iso') return a.lawA === b.lawA && a.lawB === b.lawB;
  if (a.subtype === 'b-to-a-iso' || a.subtype === 'a-to-b-iso') {
    return a.sign === b.sign && a.offsetSign === b.offsetSign && a.driverLaw === b.driverLaw;
  }
  if (a.subtype === 'mutual-iso') {
    return a.gainA === b.gainA && a.gainB === b.gainB
      && a.signA === b.signA && a.signB === b.signB
      && a.offsetSignA === b.offsetSignA && a.offsetSignB === b.offsetSignB;
  }
  return a.tokens.every((t, i) => t === b.tokens[i]);
}

function makeOpForToken(token, rng) {
  if (token === 'UP') return { kind: 'add', value: 1 + Math.floor(rng() * 12) };
  if (token === 'DOWN') return { kind: 'add', value: -(1 + Math.floor(rng() * 12)) };
  if (token === 'GROW') return { kind: 'multiply', value: rng() < 0.65 ? 2 : 3 };
  if (token === 'FLIP') return { kind: 'multiply', value: rng() < 0.7 ? -2 : -3 };
  return { kind: 'divide', value: rng() < 0.7 ? 2 : 3 };
}

export function produceLevel12(pattern, rng, avoidTerms = null) {
  const avoidMeta = avoidTerms ? extractLevel12WithMeta(avoidTerms) : null;
  const avoidFp = avoidMeta ? avoidMeta.fp : null;
  const avoidFirst = avoidTerms ? avoidTerms[0] : null;

  if (pattern.subtype === 'dual-iso') {
    const poolA = buildStreamPool5(pattern.lawA);
    const poolB = buildStreamPool5(pattern.lawB);
    if (!poolA.length || !poolB.length) return null;
    for (let attempt = 0; attempt < 56; attempt += 1) {
      const itemA = pick(poolA, rng);
      const itemB = pick(poolB, rng);
      if (itemA.seq[0] === itemB.seq[0]) continue;
      if (avoidFirst !== null && itemA.seq[0] === avoidFirst) continue;
      const terms = [
        itemA.seq[0], itemB.seq[0], itemA.seq[1], itemB.seq[1], itemA.seq[2],
        itemB.seq[2], itemA.seq[3], itemB.seq[3], itemA.seq[4], itemB.seq[4],
      ];
      const meta = extractLevel12WithMeta(terms);
      if (!meta || !patternEqualsL12(meta.pattern, pattern)) continue;
      if (avoidFp && attempt < 42 && meta.fp === avoidFp) continue;
      return { terms, nextValue: itemA.nextVal };
    }
    return null;
  }

  if (pattern.subtype === 'b-to-a-iso' || pattern.subtype === 'a-to-b-iso') {
    const drvPool = buildStreamPool5(pattern.driverLaw);
    const offsets = offsetsForSign(pattern.offsetSign);
    const baseStarts = [-18, -11, -5, -2, 1, 3, 7, 13, 19, 27];
    if (!drvPool.length) return null;
    for (let attempt = 0; attempt < 72; attempt += 1) {
      const drv = pick(drvPool, rng);
      const offset = pick(offsets, rng);
      const s0 = pick(baseStarts, rng);
      const dep = [s0];
      let ok = true;
      for (let i = 0; i < 5; i += 1) {
        const src = drv.seq[Math.min(i, 4)];
        const next = dep[i] + pattern.sign * src + offset;
        if (!Number.isSafeInteger(next) || Math.abs(next) > 1750) { ok = false; break; }
        dep.push(next);
      }
      if (!ok) continue;
      const a = pattern.subtype === 'b-to-a-iso' ? dep : drv.seq;
      const b = pattern.subtype === 'b-to-a-iso' ? drv.seq : dep;
      if (avoidFirst !== null && a[0] === avoidFirst) continue;
      const terms = [a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3], a[4], b[4]];
      const meta = extractLevel12WithMeta(terms);
      if (!meta || !patternEqualsL12(meta.pattern, pattern)) continue;
      if (avoidFp && attempt < 52 && meta.fp === avoidFp) continue;
      return { terms, nextValue: pattern.subtype === 'b-to-a-iso' ? dep[5] : drv.nextVal };
    }
    return null;
  }

  if (pattern.subtype === 'mutual-iso') {
    const offAs = offsetsForSign(pattern.offsetSignA);
    const offBs = offsetsForSign(pattern.offsetSignB);
    const starts = [-7, -5, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8];
    const wA = pattern.signA * pattern.gainA;
    const wB = pattern.signB * pattern.gainB;
    for (let attempt = 0; attempt < 110; attempt += 1) {
      const offA = pick(offAs, rng);
      const offB = pick(offBs, rng);
      const a0 = pick(starts, rng);
      const b0 = pick(starts, rng);
      if (a0 === b0 || (avoidFirst !== null && a0 === avoidFirst)) continue;
      const a = [a0];
      const b = [b0];
      let ok = true;
      for (let i = 0; i < 5; i += 1) {
        const na = a[i] + wA * b[i] + offA;
        const nb = i < 4 ? b[i] + wB * a[i] + offB : 0;
        if (Math.abs(na) > (i < 4 ? 1750 : 4000) || (i < 4 && Math.abs(nb) > 1750)) { ok = false; break; }
        a.push(na);
        if (i < 4) b.push(nb);
      }
      if (!ok) continue;
      const terms = [a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3], a[4], b[4]];
      const meta = extractLevel12WithMeta(terms);
      if (!meta || !patternEqualsL12(meta.pattern, pattern)) continue;
      if (avoidFp && attempt < 80 && meta.fp === avoidFp) continue;
      return { terms, nextValue: a[5] };
    }
    return null;
  }

  if (pattern.subtype === 'cycle-iso') {
    const startCandidates = [
      2, 3, 4, 6, 8, 9, 12, 16, 18, 24, 27, 32, 36, 48, 54, 64, 72, 81, 96, 108, 128, 144, 162, 192,
      -4, -6, -8, -12, -16, -18, -24, -36, -48, -64, -72, 5, 7, 10, 14, 15, 20, 22, 28, 30, 40,
    ];
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const ops = pattern.tokens.map(tok => makeOpForToken(tok, rng));
      for (let sTry = 0; sTry < 16; sTry += 1) {
        const s = startCandidates[(Math.floor(rng() * startCandidates.length) + sTry) % startCandidates.length];
        if (avoidFirst !== null && s === avoidFirst) continue;
        const terms = [s];
        let ok = true;
        for (let i = 0; i < 10; i += 1) {
          const next = applyOp(terms[i], ops[i % 4]);
          if (next === null || !Number.isSafeInteger(next) || Math.abs(next) > 1750 || next === terms[i]) {
            ok = false; break;
          }
          terms.push(next);
        }
        if (!ok) continue;
        const nextValue = terms.pop();
        const meta = extractLevel12WithMeta(terms);
        if (!meta || !patternEqualsL12(meta.pattern, pattern)) continue;
        if (avoidFp && attempt < 75 && meta.fp === avoidFp) continue;
        return { terms, nextValue };
      }
    }
    return null;
  }
  return null;
}

export function pickFreshLevel12Pattern(rng) {
  return weightedPick(L12_GROUPS, rng);
}

export function buildLureCandidatesL12(avoidPattern, rng, lureSlot = 0) {
  const list = [];
  if (avoidPattern.subtype === 'dual-iso') {
    const { lawA, lawB } = avoidPattern;
    const swap = lawA !== lawB ? [{ level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA: lawB, lawB: lawA }] : [];
    const nearB = (STREAM_CONFUSION_GROUPS[lawB] || []).map(alt => ({ level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA, lawB: alt }));
    const nearA = (STREAM_CONFUSION_GROUPS[lawA] || []).map(alt => ({ level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA: alt, lawB }));
    const coupledMimic = L12_PATTERNS.filter(p => (p.subtype === 'b-to-a-iso' && p.driverLaw === lawB) || (p.subtype === 'a-to-b-iso' && p.driverLaw === lawA));
    const ordered = [
      { method: 'stream-swap', candidates: swap },
      { method: 'structural-mimic', candidates: nearB },
      { method: 'stream-swap', candidates: swap },
      { method: 'structural-mimic', candidates: nearA },
      { method: 'topology-shift', candidates: coupledMimic },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (avoidPattern.subtype === 'b-to-a-iso' || avoidPattern.subtype === 'a-to-b-iso') {
    const opp = avoidPattern.subtype === 'b-to-a-iso' ? 'a-to-b-iso' : 'b-to-a-iso';
    const dirFlip = [{ ...avoidPattern, subtype: opp }];
    const polFlip = [{ ...avoidPattern, sign: -avoidPattern.sign }];
    const offShift = OFFSET_SIGNS.filter(s => s !== avoidPattern.offsetSign).map(offsetSign => ({ ...avoidPattern, offsetSign }));
    const drvMimic = (STREAM_CONFUSION_GROUPS[avoidPattern.driverLaw] || []).map(driverLaw => ({ ...avoidPattern, driverLaw }));
    const ordered = [
      { method: 'direction-flip', candidates: dirFlip },
      { method: 'polarity-flip', candidates: polFlip },
      { method: 'direction-flip', candidates: dirFlip },
      { method: 'offset-shift', candidates: offShift },
      { method: 'structural-mimic', candidates: drvMimic },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (avoidPattern.subtype === 'mutual-iso') {
    const polFlip = L12_PATTERNS.filter(p => p.subtype === 'mutual-iso'
      && p.gainA === avoidPattern.gainA && p.gainB === avoidPattern.gainB
      && (p.signA !== avoidPattern.signA || p.signB !== avoidPattern.signB)
      && p.offsetSignA === avoidPattern.offsetSignA && p.offsetSignB === avoidPattern.offsetSignB);
    const gainShift = L12_PATTERNS.filter(p => p.subtype === 'mutual-iso'
      && p.signA === avoidPattern.signA && p.signB === avoidPattern.signB
      && (p.gainA !== avoidPattern.gainA || p.gainB !== avoidPattern.gainB)
      && p.offsetSignA === avoidPattern.offsetSignA && p.offsetSignB === avoidPattern.offsetSignB);
    const offShift = L12_PATTERNS.filter(p => p.subtype === 'mutual-iso'
      && p.gainA === avoidPattern.gainA && p.gainB === avoidPattern.gainB
      && p.signA === avoidPattern.signA && p.signB === avoidPattern.signB
      && (p.offsetSignA !== avoidPattern.offsetSignA || p.offsetSignB !== avoidPattern.offsetSignB));
    const unilateral = L12_PATTERNS.filter(p => p.subtype === 'b-to-a-iso' || p.subtype === 'a-to-b-iso');
    const ordered = [
      { method: 'polarity-flip', candidates: polFlip },
      { method: 'gain-shift', candidates: gainShift },
      { method: 'offset-shift', candidates: offShift },
      { method: 'polarity-flip', candidates: polFlip },
      { method: 'topology-shift', candidates: unilateral },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (avoidPattern.subtype === 'cycle-iso') {
    const t = avoidPattern.tokens;
    const swapLast = [t[0], t[1], t[3], t[2]];
    const swapFirst = [t[1], t[0], t[2], t[3]];
    const rotated = [t[1], t[2], t[3], t[0]];
    const swaps = [swapLast, swapFirst]
      .filter(cand => validSym4Tuple(cand) && cand.some((tok, idx) => tok !== t[idx]))
      .map(tokens => ({ level: 12, kind: 'structural-iso', subtype: 'cycle-iso', tokens }));
    const rotList = validSym4Tuple(rotated) && rotated.some((tok, idx) => tok !== t[idx])
      ? [{ level: 12, kind: 'structural-iso', subtype: 'cycle-iso', tokens: rotated }] : [];
    const oneSlotDiff = L12_PATTERNS.filter(p => p.subtype === 'cycle-iso'
      && p.tokens.filter((tok, idx) => tok !== t[idx]).length === 1);
    const ordered = [
      { method: 'order-swap', candidates: swaps },
      { method: 'cyclic-shift', candidates: rotList },
      { method: 'order-swap', candidates: swaps },
      { method: 'structural-mimic', candidates: oneSlotDiff },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  }
  return list;
}
