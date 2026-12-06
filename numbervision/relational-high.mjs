/**
 * NumberVision v5 — Higher-Order Relational Levels 7–11.
 *
 * Every level expands by +1,300+ EXTRA verified zero-trust patterns over v4:
 *   Level 7:  Linear two-term recurrences (rank-3 verified)         — > 2,640 patterns
 *   Level 8:  Interleaved dual streams (parallel channels)          —   3,080 patterns
 *   Level 9:  State-gated conditional rules (4 non-linear gates)    —   2,576 patterns
 *   Level 10: Coupled cross-stream systems (RC-4 causal loops)      —   3,212 patterns
 *   Level 11: Higher-order dual & cross-stream state-gated dynamics —   3,836 patterns
 */

import {
  pick, weightedPick, applyOp, sameOp, opFamily, makeOps,
  uniqueOpForSubstream, cacheGet,
} from './relational-core.mjs?v=nv6';

// ============================================================================
// Level 7: Two-Term Linear Recurrences (x_n = w1*x_{n-1} + w2*x_{n-2} + c)
//   50 full-rank-3 weight pairs × 53 offsets (-26..+26) = 2,647 patterns!
// ============================================================================

const L7_WEIGHTS = Object.freeze([
  [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 1], [1, 2], [-2, 1], [1, -2],
  [2, -2], [-2, 2], [-2, -1], [-1, -2],
  [0, -1], [0, 2], [0, -2], [0, 3], [0, -3], [0, 4], [0, -4],
  [3, -1], [-3, 1], [3, -2], [-3, 2],
  [1, 3], [1, -3], [-1, 3], [-1, -3],
  [2, -3], [-2, 3], [3, 1], [-3, -1],
  [4, -1], [-4, 1], [2, 2],
  [4, -2], [-4, 2], [2, -4], [-2, 4],
  [4, -3], [-4, 3], [3, -4], [-3, 4],
  [3, -3], [-3, 3], [2, 3], [-2, -3],
  [3, 2], [-3, -2], [1, 4], [1, -4],
  [-1, 4], [-1, -4], [5, -1], [-5, 1],
  [-1, 5], [1, -5],
]);
const L7_OFFSETS = Object.freeze(Array.from({ length: 53 }, (_, i) => i - 26)); // -26..+26

export const L7_PATTERNS = Object.freeze(
  L7_WEIGHTS.flatMap(([w1, w2]) => L7_OFFSETS
    .filter(offset => !(w1 + w2 === 1 && offset === 0))
    .map(offset => Object.freeze({
      level: 7, kind: 'recurrence', w1, w2, offset,
    })))
);

const L7_WEIGHT_SET = new Set(L7_WEIGHTS.map(([a, b]) => `${a},${b}`));

function det3(r0, r1, r2) {
  return r0[0] * (r1[1] * r2[2] - r1[2] * r2[1])
    - r0[1] * (r1[0] * r2[2] - r1[2] * r2[0])
    + r0[2] * (r1[0] * r2[1] - r1[1] * r2[0]);
}

export function extractLevel7(terms, { allowLength = 7, maxAbs = 1400 } = {}) {
  if (!Array.isArray(terms) || terms.length !== allowLength
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;

  const rows = [];
  for (let i = 2; i < terms.length; i += 1) {
    rows.push([terms[i - 1], terms[i - 2], 1, terms[i]]);
  }
  let solved = null;
  for (let a = 0; a < rows.length - 2 && !solved; a += 1) {
    for (let b = a + 1; b < rows.length - 1 && !solved; b += 1) {
      for (let c = b + 1; c < rows.length && !solved; c += 1) {
        const D = det3(rows[a], rows[b], rows[c]);
        if (D === 0) continue;
        const D1 = det3([rows[a][3], rows[a][1], 1], [rows[b][3], rows[b][1], 1], [rows[c][3], rows[c][1], 1]);
        const D2 = det3([rows[a][0], rows[a][3], 1], [rows[b][0], rows[b][3], 1], [rows[c][0], rows[c][3], 1]);
        const D3 = det3([rows[a][0], rows[a][1], rows[a][3]], [rows[b][0], rows[b][1], rows[b][3]], [rows[c][0], rows[c][1], rows[c][3]]);
        if (D1 % D !== 0 || D2 % D !== 0 || D3 % D !== 0) return null;
        solved = { w1: D1 / D, w2: D2 / D, offset: D3 / D };
      }
    }
  }
  if (!solved) return null;
  const { w1, w2, offset } = solved;
  if (w2 === 0 || (w1 === 2 && w2 === -1) || (w1 === 0 && w2 === 1)) return null;
  if (!L7_WEIGHT_SET.has(`${w1},${w2}`)) return null;
  if (offset < -26 || offset > 26) return null;
  for (const [p1, p2, , target] of rows) {
    if (w1 * p1 + w2 * p2 + offset !== target) return null;
  }
  return { level: 7, kind: 'recurrence', w1, w2, offset };
}

export function evalLevel7(pattern, x0, x1, length = 7, maxAbs = 1400) {
  const terms = [x0, x1];
  for (let i = 2; i <= length; i += 1) {
    const next = pattern.w1 * terms[i - 1] + pattern.w2 * terms[i - 2] + pattern.offset;
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs) return null;
    terms.push(next);
  }
  const nextValue = terms.pop();
  const ext = extractLevel7(terms, { allowLength: length, maxAbs });
  if (!ext || ext.w1 !== pattern.w1 || ext.w2 !== pattern.w2 || ext.offset !== pattern.offset) return null;
  return { terms, nextValue };
}

// ============================================================================
// Level 8: Interleaved Dual Streams (56 * 55 = 3,080 distinct patterns!)
// ============================================================================

export const L8_OPS = makeOps(24, [2, 3, 4, 5], [2, 3, 4, 5]); // 56 ops
export const L8_PATTERNS = Object.freeze(
  L8_OPS.flatMap(streamA => L8_OPS
    .filter(streamB => !sameOp(streamA, streamB))
    .map(streamB => Object.freeze({ level: 8, kind: 'dual-stream', streamA, streamB })))
);

export function extractLevel8(terms, { maxAbs = 1400 } = {}) {
  if (!Array.isArray(terms) || terms.length !== 8
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;
  const a = [terms[0], terms[2], terms[4], terms[6]];
  const b = [terms[1], terms[3], terms[5], terms[7]];
  const streamA = uniqueOpForSubstream(a, L8_OPS);
  const streamB = uniqueOpForSubstream(b, L8_OPS);
  if (!streamA || !streamB || sameOp(streamA, streamB)) return null;
  // Reject overlap with simple period-2 additive cycle on adjacent terms
  const d0 = terms[1] - terms[0];
  const d1 = terms[2] - terms[1];
  if (terms[3] - terms[2] === d0 && terms[4] - terms[3] === d1
    && terms[5] - terms[4] === d0 && terms[6] - terms[5] === d1 && terms[7] - terms[6] === d0) {
    return null;
  }
  return { level: 8, kind: 'dual-stream', streamA, streamB };
}

export function evalLevel8(pattern, a0, b0, maxAbs = 1400) {
  const a = [a0];
  const b = [b0];
  for (let i = 0; i < 4; i += 1) {
    const na = applyOp(a[i], pattern.streamA);
    const nb = i < 3 ? applyOp(b[i], pattern.streamB) : 0;
    if (!Number.isSafeInteger(na) || Math.abs(na) > maxAbs || na === a[i]) return null;
    if (i < 3 && (!Number.isSafeInteger(nb) || Math.abs(nb) > maxAbs || nb === b[i])) return null;
    a.push(na);
    if (i < 3) b.push(nb);
  }
  const terms = [a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3]];
  const nextValue = a[4];
  const ext = extractLevel8(terms, { maxAbs });
  if (!ext || !sameOp(ext.streamA, pattern.streamA) || !sameOp(ext.streamB, pattern.streamB)) return null;
  return { terms, nextValue };
}

// ============================================================================
// Level 9: State-Gated Conditional Rules (2,576 distinct non-alternating rules!)
//   1. Sign Gate: x >= 0 -> x + nonNegStep (-36..-1), x < 0 -> x + negStep (+1..+36), |a| != |b| -> 1,260
//   2. Parity-Halve Gate: even -> x/2 + c (-15..+15), odd -> x + k (odd in ±1..±23) -> 744
//   3. Parity-Affine Gate: even -> x/2 + c (-12..+12), odd -> 3x + k (odd in ±1..±11) -> 300
//   4. Modulo-3 Gate: x % 3 === 0 -> x/3 + c (-8..+8), else -> x + k (non-mult-3 in ±1..±11) -> 272
// ============================================================================

const L9_SIGN_POS = Object.freeze(Array.from({ length: 36 }, (_, i) => -(i + 1)));
const L9_SIGN_NEG = Object.freeze(Array.from({ length: 36 }, (_, i) => i + 1));
const L9_PARITY_EVEN_SHIFTS = Object.freeze(Array.from({ length: 31 }, (_, i) => i - 15));
const L9_PARITY_ODD_STEPS = Object.freeze([
  -23, -21, -19, -17, -15, -13, -11, -9, -7, -5, -3, -1,
  1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23,
]);
const L9_AFFINE_EVEN_SHIFTS = Object.freeze(Array.from({ length: 25 }, (_, i) => i - 12));
const L9_AFFINE_ODD_SHIFTS = Object.freeze([-11, -9, -7, -5, -3, -1, 1, 3, 5, 7, 9, 11]);
const L9_MOD3_DIV_SHIFTS = Object.freeze(Array.from({ length: 17 }, (_, i) => i - 8));
const L9_MOD3_OTHER_STEPS = Object.freeze([-11, -10, -8, -7, -5, -4, -2, -1, 1, 2, 4, 5, 7, 8, 10, 11]);

export const L9_PATTERNS = Object.freeze([
  ...L9_SIGN_POS.flatMap(nonNegStep => L9_SIGN_NEG
    .filter(negStep => Math.abs(nonNegStep) !== Math.abs(negStep))
    .map(negStep => Object.freeze({ level: 9, kind: 'state-gated', gate: 'sign', nonNegStep, negStep }))),
  ...L9_PARITY_EVEN_SHIFTS.flatMap(evenShift => L9_PARITY_ODD_STEPS.map(oddStep => Object.freeze({
    level: 9, kind: 'state-gated', gate: 'parity-halve', evenShift, oddStep,
  }))),
  ...L9_AFFINE_EVEN_SHIFTS.flatMap(evenShift => L9_AFFINE_ODD_SHIFTS.map(oddShift => Object.freeze({
    level: 9, kind: 'state-gated', gate: 'parity-affine', evenShift, oddMul: 3, oddShift,
  }))),
  ...L9_MOD3_DIV_SHIFTS.flatMap(divShift => L9_MOD3_OTHER_STEPS.map(otherStep => Object.freeze({
    level: 9, kind: 'state-gated', gate: 'mod3', divShift, otherStep,
  }))),
]);

function isStrictlyAlternating(flags) {
  for (let i = 1; i < flags.length; i += 1) {
    if (flags[i] === flags[i - 1]) return false;
  }
  return true;
}

export function extractLevel9(terms, { maxAbs = 700 } = {}) {
  if (!Array.isArray(terms) || terms.length !== 8
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;

  const pairs = [];
  for (let i = 0; i < 7; i += 1) {
    if (terms[i] === terms[i + 1]) return null;
    pairs.push([terms[i], terms[i + 1]]);
  }

  const found = [];

  // 1. Parity gates
  const parityFlags = pairs.map(([x]) => (Math.abs(x) % 2 === 0 ? 'E' : 'O'));
  const evenPairs = pairs.filter(([x]) => Math.abs(x) % 2 === 0);
  const oddPairs = pairs.filter(([x]) => Math.abs(x) % 2 === 1);
  if (evenPairs.length >= 2 && oddPairs.length >= 2 && !isStrictlyAlternating(parityFlags)) {
    const evenShifts = new Set(evenPairs.map(([x, y]) => y - x / 2));
    if (evenShifts.size === 1) {
      const evenShift = [...evenShifts][0];
      const oddSteps = new Set(oddPairs.map(([x, y]) => y - x));
      const distinctOdds = new Set(oddPairs.map(([x]) => x));
      if (oddSteps.size === 1) {
        const oddStep = [...oddSteps][0];
        if (evenShift >= -15 && evenShift <= 15 && L9_PARITY_ODD_STEPS.includes(oddStep)) {
          const fitsAffine = oddPairs.every(([x, y]) => y === 3 * x + (oddPairs[0][1] - 3 * oddPairs[0][0]));
          if (!fitsAffine || distinctOdds.size >= 2) {
            found.push({ level: 9, kind: 'state-gated', gate: 'parity-halve', evenShift, oddStep });
          }
        }
      }
      if (distinctOdds.size >= 2) {
        const oddShifts = new Set(oddPairs.map(([x, y]) => y - 3 * x));
        if (oddShifts.size === 1) {
          const oddShift = [...oddShifts][0];
          if (evenShift >= -12 && evenShift <= 12 && L9_AFFINE_ODD_SHIFTS.includes(oddShift)) {
            found.push({ level: 9, kind: 'state-gated', gate: 'parity-affine', evenShift, oddMul: 3, oddShift });
          }
        }
      }
    }
  }

  // 2. Sign gate
  const signFlags = pairs.map(([x]) => (x >= 0 ? 'P' : 'N'));
  const posPairs = pairs.filter(([x]) => x >= 0);
  const negPairs = pairs.filter(([x]) => x < 0);
  if (posPairs.length >= 2 && negPairs.length >= 2 && !isStrictlyAlternating(signFlags)) {
    const posDiffs = new Set(posPairs.map(([x, y]) => y - x));
    const negDiffs = new Set(negPairs.map(([x, y]) => y - x));
    if (posDiffs.size === 1 && negDiffs.size === 1) {
      const nonNegStep = [...posDiffs][0];
      const negStep = [...negDiffs][0];
      if (nonNegStep <= -1 && nonNegStep >= -36 && negStep >= 1 && negStep <= 36
        && Math.abs(nonNegStep) !== Math.abs(negStep)) {
        found.push({ level: 9, kind: 'state-gated', gate: 'sign', nonNegStep, negStep });
      }
    }
  }

  // 3. Modulo-3 gate
  const mod3Flags = pairs.map(([x]) => (Math.abs(x) % 3 === 0 ? 'D' : 'R'));
  const div3Pairs = pairs.filter(([x]) => Math.abs(x) % 3 === 0);
  const rem3Pairs = pairs.filter(([x]) => Math.abs(x) % 3 !== 0);
  if (div3Pairs.length >= 2 && rem3Pairs.length >= 2 && !isStrictlyAlternating(mod3Flags)) {
    const divShifts = new Set(div3Pairs.map(([x, y]) => y - x / 3));
    const remSteps = new Set(rem3Pairs.map(([x, y]) => y - x));
    const distinctDivs = new Set(div3Pairs.map(([x]) => x));
    if (divShifts.size === 1 && remSteps.size === 1 && distinctDivs.size >= 2) {
      const divShift = [...divShifts][0];
      const otherStep = [...remSteps][0];
      if (divShift >= -8 && divShift <= 8 && L9_MOD3_OTHER_STEPS.includes(otherStep)) {
        found.push({ level: 9, kind: 'state-gated', gate: 'mod3', divShift, otherStep });
      }
    }
  }

  return found.length === 1 ? found[0] : null;
}

export function evalLevel9(pattern, start, maxAbs = 700) {
  const terms = [start];
  for (let i = 0; i < 8; i += 1) {
    const x = terms[i];
    let next;
    if (pattern.gate === 'sign') {
      next = x + (x >= 0 ? pattern.nonNegStep : pattern.negStep);
    } else if (pattern.gate === 'parity-halve') {
      next = Math.abs(x) % 2 === 0 ? (x / 2) + pattern.evenShift : x + pattern.oddStep;
    } else if (pattern.gate === 'parity-affine') {
      next = Math.abs(x) % 2 === 0 ? (x / 2) + pattern.evenShift : 3 * x + pattern.oddShift;
    } else {
      next = Math.abs(x) % 3 === 0 ? (x / 3) + pattern.divShift : x + pattern.otherStep;
    }
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs || next === x) return null;
    terms.push(next);
  }
  const nextValue = terms.pop();
  const ext = extractLevel9(terms, { maxAbs });
  if (!ext || ext.gate !== pattern.gate) return null;
  if (pattern.gate === 'sign' && (ext.nonNegStep !== pattern.nonNegStep || ext.negStep !== pattern.negStep)) return null;
  if (pattern.gate === 'parity-halve' && (ext.evenShift !== pattern.evenShift || ext.oddStep !== pattern.oddStep)) return null;
  if (pattern.gate === 'parity-affine' && (ext.evenShift !== pattern.evenShift || ext.oddShift !== pattern.oddShift)) return null;
  if (pattern.gate === 'mod3' && (ext.divShift !== pattern.divShift || ext.otherStep !== pattern.otherStep)) return null;
  return { terms, nextValue };
}

// ============================================================================
// Level 10: Coupled Cross-Stream Systems (RC-4 — 3,212 distinct patterns!)
//   B->A: 34 drivers * 2 signs * 17 offsets = 1,156
//   A->B: 34 drivers * 2 signs * 17 offsets = 1,156
//   Mutual: 4 sign pairs * 15 offsetA * 15 offsetB = 900
// ============================================================================

const L10_DRIVERS = makeOps(14, [2, 3, 4], [2, 3, 4]); // 34 ops
const L10_OFFSETS = Object.freeze(Array.from({ length: 17 }, (_, i) => i - 8)); // -8..+8
const L10_MUTUAL_OFFSETS = Object.freeze(Array.from({ length: 15 }, (_, i) => i - 7)); // -7..+7
const L10_MUTUAL_SIGNS = Object.freeze([[1, 1], [1, -1], [-1, 1], [-1, -1]]);

export const L10_PATTERNS = Object.freeze([
  ...L10_DRIVERS.flatMap(driverOp => [1, -1].flatMap(sign => L10_OFFSETS.map(offset => Object.freeze({
    level: 10, kind: 'coupled', topology: 'b-to-a', sign, offset, driverOp,
  })))),
  ...L10_DRIVERS.flatMap(driverOp => [1, -1].flatMap(sign => L10_OFFSETS.map(offset => Object.freeze({
    level: 10, kind: 'coupled', topology: 'a-to-b', sign, offset, driverOp,
  })))),
  ...L10_MUTUAL_SIGNS.flatMap(([signA, signB]) => L10_MUTUAL_OFFSETS.flatMap(offsetA => L10_MUTUAL_OFFSETS.map(offsetB => Object.freeze({
    level: 10, kind: 'coupled', topology: 'mutual', signA, signB, offsetA, offsetB,
  })))),
]);

function checkCoupledChannel(target, source, maxOffset) {
  if (new Set(source.slice(0, 3)).size < 2) return null;
  const matches = [];
  for (const sign of [1, -1]) {
    const offsets = new Set([0, 1, 2].map(i => target[i + 1] - target[i] - sign * source[i]));
    if (offsets.size === 1) {
      const offset = [...offsets][0];
      if (Math.abs(offset) <= maxOffset) matches.push({ sign, offset });
    }
  }
  return matches.length === 1 ? matches[0] : null;
}

export function extractLevel10(terms, { maxAbs = 900 } = {}) {
  if (!Array.isArray(terms) || terms.length !== 8
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;
  const a = [terms[0], terms[2], terms[4], terms[6]];
  const b = [terms[1], terms[3], terms[5], terms[7]];

  if (uniqueOpForSubstream(a, L8_OPS) && uniqueOpForSubstream(b, L8_OPS)) return null;

  const found = [];
  const bDriver = uniqueOpForSubstream(b, L10_DRIVERS);
  if (bDriver && !uniqueOpForSubstream(a, L8_OPS)) {
    const coupled = checkCoupledChannel(a, b, 8);
    if (coupled) found.push({ level: 10, kind: 'coupled', topology: 'b-to-a', sign: coupled.sign, offset: coupled.offset, driverOp: bDriver });
  }
  const aDriver = uniqueOpForSubstream(a, L10_DRIVERS);
  if (aDriver && !uniqueOpForSubstream(b, L8_OPS)) {
    const coupled = checkCoupledChannel(b, a, 8);
    if (coupled) found.push({ level: 10, kind: 'coupled', topology: 'a-to-b', sign: coupled.sign, offset: coupled.offset, driverOp: aDriver });
  }
  if (!uniqueOpForSubstream(a, L8_OPS) && !uniqueOpForSubstream(b, L8_OPS)) {
    const cA = checkCoupledChannel(a, b, 7);
    const cB = checkCoupledChannel(b, a, 7);
    if (cA && cB) {
      found.push({
        level: 10, kind: 'coupled', topology: 'mutual',
        signA: cA.sign, signB: cB.sign, offsetA: cA.offset, offsetB: cB.offset,
      });
    }
  }
  return found.length === 1 ? found[0] : null;
}

export function evalLevel10(pattern, a0, b0, maxAbs = 900) {
  const a = [a0];
  const b = [b0];
  for (let i = 0; i < 4; i += 1) {
    let na;
    let nb;
    if (pattern.topology === 'b-to-a') {
      na = a[i] + pattern.sign * b[i] + pattern.offset;
      nb = i < 3 ? applyOp(b[i], pattern.driverOp) : 0;
    } else if (pattern.topology === 'a-to-b') {
      na = applyOp(a[i], pattern.driverOp);
      nb = i < 3 ? b[i] + pattern.sign * a[i] + pattern.offset : 0;
    } else {
      na = a[i] + pattern.signA * b[i] + pattern.offsetA;
      nb = i < 3 ? b[i] + pattern.signB * a[i] + pattern.offsetB : 0;
    }
    if (!Number.isSafeInteger(na) || Math.abs(na) > maxAbs) return null;
    if (i < 3 && (!Number.isSafeInteger(nb) || Math.abs(nb) > maxAbs)) return null;
    a.push(na);
    if (i < 3) b.push(nb);
  }
  const terms = [a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3]];
  const nextValue = a[4];
  const ext = extractLevel10(terms, { maxAbs });
  if (!ext || ext.topology !== pattern.topology) return null;
  if (pattern.topology === 'mutual') {
    if (ext.signA !== pattern.signA || ext.signB !== pattern.signB
      || ext.offsetA !== pattern.offsetA || ext.offsetB !== pattern.offsetB) return null;
  } else if (ext.sign !== pattern.sign || ext.offset !== pattern.offset || !sameOp(ext.driverOp, pattern.driverOp)) {
    return null;
  }
  return { terms, nextValue };
}

// ============================================================================
// Level 11: Higher-Order Dual & Cross-Stream Gated Dynamics (3,836 patterns!)
//   1. dual-drift:    both streams have 2nd-order drifts (dA != dB) -> 32*31 = 992
//   2. a-drift-b-op:  Stream A accelerates (dA), Stream B obeys opB -> 32*36 = 1,152
//   3. a-op-b-drift:  Stream A obeys opA, Stream B accelerates (dB) -> 36*32 = 1,152
//   4. a-gates-b:     Stream A accelerates with odd drift dA, AND A's parity gates B's step -> 6*10*9 = 540
// ============================================================================

const L11_DRIFTS = Object.freeze([
  ...Array.from({ length: 16 }, (_, i) => i + 1),
  ...Array.from({ length: 16 }, (_, i) => -(i + 1)),
]);
const L11_OPS = makeOps(15, [2, 3, 4], [2, 3, 4]); // 36 ops
const L11_GATE_DRIFTS = Object.freeze([-5, -3, -1, 1, 3, 5]);
const L11_GATE_STEPS = Object.freeze([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);

export const L11_PATTERNS = Object.freeze([
  ...L11_DRIFTS.flatMap(dA => L11_DRIFTS.filter(dB => dA !== dB)
    .map(dB => Object.freeze({ level: 11, kind: 'dual-second-order', subtype: 'dual-drift', dA, dB }))),
  ...L11_DRIFTS.flatMap(dA => L11_OPS.map(opB => Object.freeze({
    level: 11, kind: 'dual-second-order', subtype: 'a-drift-b-op', dA, opB,
  }))),
  ...L11_OPS.flatMap(opA => L11_DRIFTS.map(dB => Object.freeze({
    level: 11, kind: 'dual-second-order', subtype: 'a-op-b-drift', opA, dB,
  }))),
  ...L11_GATE_DRIFTS.flatMap(dA => L11_GATE_STEPS.flatMap(evenStep => L11_GATE_STEPS
    .filter(oddStep => oddStep !== evenStep)
    .map(oddStep => Object.freeze({
      level: 11, kind: 'dual-second-order', subtype: 'a-gates-b', dA, evenStep, oddStep,
    })))),
]);

function extract5TermDrift(seq) {
  const diffs = [seq[1] - seq[0], seq[2] - seq[1], seq[3] - seq[2], seq[4] - seq[3]];
  if (diffs.some(d => d === 0)) return null;
  const dd0 = diffs[1] - diffs[0];
  if (dd0 === 0 || Math.abs(dd0) > 16) return null;
  if (diffs[2] - diffs[1] !== dd0 || diffs[3] - diffs[2] !== dd0) return null;
  return dd0;
}

export function extractLevel11(terms, { maxAbs = 1400 } = {}) {
  if (!Array.isArray(terms) || terms.length !== 10
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;
  const a = [terms[0], terms[2], terms[4], terms[6], terms[8]];
  const b = [terms[1], terms[3], terms[5], terms[7], terms[9]];

  const dA = extract5TermDrift(a);
  const dB = extract5TermDrift(b);
  const opA = uniqueOpForSubstream(a, L11_OPS);
  const opB = uniqueOpForSubstream(b, L11_OPS);

  if (dA !== null && dB !== null && dA !== dB && !opA && !opB) {
    return { level: 11, kind: 'dual-second-order', subtype: 'dual-drift', dA, dB };
  }
  if (dA !== null && !opA && opB && dB === null) {
    return { level: 11, kind: 'dual-second-order', subtype: 'a-drift-b-op', dA, opB };
  }
  if (opA && dA === null && dB !== null && !opB) {
    return { level: 11, kind: 'dual-second-order', subtype: 'a-op-b-drift', opA, dB };
  }
  // 4. Cross-stream state-gated coupling: odd drift dA on A, parity of A[i] gates B[i+1]-B[i]
  if (dA !== null && !opA && dB === null && !opB && L11_GATE_DRIFTS.includes(dA)) {
    const flags = [0, 1, 2, 3].map(i => (Math.abs(a[i]) % 2 === 0 ? 'E' : 'O'));
    const evenDiffs = [];
    const oddDiffs = [];
    for (let i = 0; i < 4; i += 1) {
      const db = b[i + 1] - b[i];
      if (db === 0) return null;
      if (flags[i] === 'E') evenDiffs.push(db);
      else oddDiffs.push(db);
    }
    if (evenDiffs.length === 2 && oddDiffs.length === 2 && !isStrictlyAlternating(flags)) {
      if (evenDiffs[0] === evenDiffs[1] && oddDiffs[0] === oddDiffs[1] && evenDiffs[0] !== oddDiffs[0]) {
        const evenStep = evenDiffs[0];
        const oddStep = oddDiffs[0];
        if (L11_GATE_STEPS.includes(evenStep) && L11_GATE_STEPS.includes(oddStep)) {
          return { level: 11, kind: 'dual-second-order', subtype: 'a-gates-b', dA, evenStep, oddStep };
        }
      }
    }
  }
  return null;
}

function gen5Drift(start, delta0, drift, maxAbs) {
  const seq = [start];
  let d = delta0;
  for (let i = 0; i < 5; i += 1) {
    const next = seq[i] + d;
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs || next === seq[i]) return null;
    seq.push(next);
    d += drift;
    if (d === 0) return null;
  }
  return seq;
}

function gen5Op(start, op, maxAbs) {
  const seq = [start];
  for (let i = 0; i < 5; i += 1) {
    const next = applyOp(seq[i], op);
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs || next === seq[i]) return null;
    seq.push(next);
  }
  return seq;
}

function find5DriftInstances(drift, maxAbs) {
  return cacheGet(`l11-drift:${drift}`, () => {
    const out = [];
    for (let s = -22; s <= 34; s += 3) {
      for (const d0 of [-15, -11, -7, -4, -2, -1, 1, 2, 4, 7, 11, 15]) {
        const seq = gen5Drift(s, d0, drift, maxAbs);
        if (seq && extract5TermDrift(seq.slice(0, 5)) === drift && !uniqueOpForSubstream(seq.slice(0, 5), L11_OPS)) {
          out.push(seq);
        }
        if (out.length >= 28) return out;
      }
    }
    return out;
  });
}

function find5OpInstances(op, maxAbs) {
  return cacheGet(`l11-op:${op.kind}:${op.value}`, () => {
    const out = [];
    const starts = op.kind === 'divide'
      ? [256, 512, 768, 1024, -256, -512, -768, -1024, 81, 162, 243, 324, 486, -81, -162, -243, -324, 32, 48, 64, 80, 96, 112, 128, 144, 160, 192, 320, -32, -48, -64, -96, -128]
      : [-24, -18, -12, -9, -6, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 24, 30];
    for (const s of starts) {
      const seq = gen5Op(s, op, maxAbs);
      if (seq && sameOp(uniqueOpForSubstream(seq.slice(0, 5), L11_OPS), op) && extract5TermDrift(seq.slice(0, 5)) === null) {
        out.push(seq);
      }
      if (out.length >= 22) return out;
    }
    return out;
  });
}

// Pre-indexed Level 7, 8, 9, 10, 11 groups for fast O(1) sampling
const L7_GROUPS = (() => {
  const map = new Map();
  for (const p of L7_PATTERNS) {
    const k = `${p.w1},${p.w2}`;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(p);
  }
  return [...map.values()];
})();

const L8_GROUPS = (() => {
  const map = new Map();
  for (const p of L8_PATTERNS) {
    const k = `${opFamily(p.streamA)}/${opFamily(p.streamB)}`;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(p);
  }
  return [...map.values()];
})();

const L9_GROUPS = (() => ['sign', 'parity-halve', 'parity-affine', 'mod3']
  .map(g => L9_PATTERNS.filter(p => p.gate === g)))();

const L10_GROUPS = (() => {
  const map = new Map();
  for (const p of L10_PATTERNS) {
    const k = p.topology === 'mutual' ? `mutual:${p.signA},${p.signB}` : `${p.topology}:${opFamily(p.driverOp)}`;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(p);
  }
  return [...map.values()];
})();

const L11_GROUPS = (() => ['dual-drift', 'a-drift-b-op', 'a-op-b-drift', 'a-gates-b']
  .map(st => L11_PATTERNS.filter(p => p.subtype === st)))();

// ============================================================================
// Unified Instance Finder, Sampler & Adversarial Lures for Levels 7–11
// ============================================================================

export function findInstancesHigh(pattern, key, rng, avoidTerms = null) {
  const avoidFirst = avoidTerms ? avoidTerms[0] : null;
  const avoidSecond = avoidTerms && avoidTerms.length > 1 ? avoidTerms[1] : null;

  if (pattern.level === 7) {
    const all = cacheGet(key, () => {
      const list = [];
      for (let x0 = -10; x0 <= 12; x0 += 2) {
        for (let x1 = -10; x1 <= 12; x1 += 3) {
          if (x0 === x1) continue;
          const res = evalLevel7(pattern, x0, x1, 7, 1400);
          if (res) list.push(res);
          if (list.length >= 40) return list;
        }
      }
      if (list.length < 4) {
        for (let x0 = -12; x0 <= 12; x0 += 1) {
          for (let x1 = -12; x1 <= 12; x1 += 1) {
            const res = evalLevel7(pattern, x0, x1, 7, 1400);
            if (res) list.push(res);
            if (list.length >= 24) return list;
          }
        }
      }
      return list;
    });
    if (all.length < 2) return null;
    const varied = avoidFirst === null ? all
      : all.filter(item => item.terms[0] !== avoidFirst && item.terms[1] !== avoidSecond);
    return varied.length ? pick(varied, rng) : pick(all.filter(item => item.terms[0] !== avoidFirst), rng);
  }

  if (pattern.level === 8) {
    const all = cacheGet(key, () => {
      const list = [];
      const divStarts = [
        125, 250, 375, 500, 625, 750, 1000, -125, -250, -375, -500, -625,
        64, 128, 192, 256, 320, 384, 512, 768, 1024, -64, -128, -192, -256, -384, -512, -768,
        27, 54, 81, 108, 162, 243, -27, -54, -81, -108, -162, 16, 24, 32, 48, 80, 96, -16, -24, -32, -48,
      ];
      const baseStarts = [-18, -12, -8, -5, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20];
      const aStarts = pattern.streamA.kind === 'divide' ? divStarts : baseStarts;
      const bStarts = pattern.streamB.kind === 'divide' ? divStarts
        : [-15, -9, -6, -4, -2, 1, 2, 3, 5, 7, 9, 11, 14, 18, 22];
      for (const a0 of aStarts) {
        for (const b0 of bStarts) {
          if (a0 === b0) continue;
          const res = evalLevel8(pattern, a0, b0, 1400);
          if (res) list.push(res);
          if (list.length >= 40) return list;
        }
      }
      return list;
    });
    if (all.length < 2) return null;
    const varied = avoidFirst === null ? all
      : all.filter(item => item.terms[0] !== avoidFirst && item.terms[1] !== avoidSecond);
    return varied.length ? pick(varied, rng) : pick(all.filter(item => item.terms[0] !== avoidFirst), rng);
  }

  if (pattern.level === 9) {
    const all = cacheGet(key, () => {
      const list = [];
      for (let s = -64; s <= 96; s += 1) {
        const res = evalLevel9(pattern, s, 700);
        if (res) list.push(res);
        if (list.length >= 48) return list;
      }
      return list;
    });
    if (all.length < 2) return null;
    const branchSig = terms => (pattern.gate === 'sign'
      ? terms.slice(0, 7).map(v => (v >= 0 ? 'P' : 'N')).join('')
      : pattern.gate === 'mod3'
        ? terms.slice(0, 7).map(v => (Math.abs(v) % 3 === 0 ? 'D' : 'R')).join('')
        : terms.slice(0, 7).map(v => (Math.abs(v) % 2 === 0 ? 'E' : 'O')).join(''));
    const avoidSig = avoidTerms ? branchSig(avoidTerms) : null;
    const diffSig = avoidSig ? all.filter(item => item.terms[0] !== avoidFirst && branchSig(item.terms) !== avoidSig) : all;
    if (diffSig.length) return pick(diffSig, rng);
    const diffStart = avoidFirst === null ? all : all.filter(item => item.terms[0] !== avoidFirst);
    return diffStart.length ? pick(diffStart, rng) : null;
  }

  if (pattern.level === 10) {
    const all = cacheGet(key, () => {
      const list = [];
      const driverDiv = pattern.topology !== 'mutual' && pattern.driverOp.kind === 'divide';
      const divStarts = [
        64, 128, 192, 256, 320, 384, 512, -64, -128, -192, -256, -384,
        27, 54, 81, 108, 162, -27, -54, -81, 16, 24, 32, 48, 80, 96, -16, -24, -32, -48,
      ];
      const baseStarts = [-14, -9, -6, -4, -2, -1, 1, 2, 3, 4, 5, 7, 9, 12, 15];
      const aStarts = pattern.topology === 'a-to-b' && driverDiv ? divStarts : baseStarts;
      const bStarts = pattern.topology === 'b-to-a' && driverDiv ? divStarts : baseStarts;
      for (const a0 of aStarts) {
        for (const b0 of bStarts) {
          if (a0 === b0) continue;
          const res = evalLevel10(pattern, a0, b0, 900);
          if (res) list.push(res);
          if (list.length >= 40) return list;
        }
      }
      return list;
    });
    if (all.length < 2) return null;
    const varied = avoidFirst === null ? all
      : all.filter(item => item.terms[0] !== avoidFirst && item.terms[1] !== avoidSecond);
    return varied.length ? pick(varied, rng) : pick(all.filter(item => item.terms[0] !== avoidFirst), rng);
  }

  if (pattern.level === 11) {
    if (pattern.subtype === 'a-gates-b') {
      const aPool = find5DriftInstances(pattern.dA, 1400);
      if (aPool.length < 2) return null;
      const bStarts = [-18, -11, -6, -2, 1, 4, 7, 11, 15, 21, 28];
      const avoidGapA = avoidTerms ? avoidTerms[2] - avoidTerms[0] : null;
      for (let attempt = 0; attempt < 36; attempt += 1) {
        const filtA = aPool.filter(seq => avoidFirst === null
          || (seq[0] !== avoidFirst && (attempt >= 20 || (seq[1] - seq[0]) !== avoidGapA)));
        const seqA = filtA.length ? pick(filtA, rng) : pick(aPool, rng);
        const b0 = pick(bStarts, rng);
        if (seqA[0] === b0 || (avoidSecond !== null && b0 === avoidSecond && attempt < 24)) continue;
        const seqB = [b0];
        let ok = true;
        for (let i = 0; i < 5; i += 1) {
          const step = Math.abs(seqA[i]) % 2 === 0 ? pattern.evenStep : pattern.oddStep;
          const nb = seqB[i] + step;
          if (!Number.isSafeInteger(nb) || Math.abs(nb) > 1400) { ok = false; break; }
          seqB.push(nb);
        }
        if (!ok) continue;
        const terms = [seqA[0], seqB[0], seqA[1], seqB[1], seqA[2], seqB[2], seqA[3], seqB[3], seqA[4], seqB[4]];
        const ext = extractLevel11(terms, { maxAbs: 1400 });
        if (!ext || ext.subtype !== 'a-gates-b' || ext.dA !== pattern.dA
          || ext.evenStep !== pattern.evenStep || ext.oddStep !== pattern.oddStep) continue;
        return { terms, nextValue: seqA[5] };
      }
      return null;
    }

    const aPool = pattern.subtype === 'a-op-b-drift'
      ? find5OpInstances(pattern.opA, 1400)
      : find5DriftInstances(pattern.dA, 1400);
    const bPool = pattern.subtype === 'a-drift-b-op'
      ? find5OpInstances(pattern.opB, 1400)
      : find5DriftInstances(pattern.dB, 1400);
    if (aPool.length < 2 || bPool.length < 2) return null;

    const avoidGapA = avoidTerms ? avoidTerms[2] - avoidTerms[0] : null;
    const avoidGapB = avoidTerms ? avoidTerms[3] - avoidTerms[1] : null;

    const pickA = (strict) => {
      const filt = aPool.filter(seq => avoidFirst === null
        || (seq[0] !== avoidFirst && (!strict || pattern.subtype === 'a-op-b-drift' || (seq[1] - seq[0]) !== avoidGapA)));
      return filt.length ? pick(filt, rng) : pick(aPool, rng);
    };
    const pickB = (strict) => {
      const filt = bPool.filter(seq => avoidSecond === null
        || (seq[0] !== avoidSecond && (!strict || pattern.subtype === 'a-drift-b-op' || (seq[1] - seq[0]) !== avoidGapB)));
      return filt.length ? pick(filt, rng) : pick(bPool, rng);
    };

    for (let attempt = 0; attempt < 28; attempt += 1) {
      const seqA = pickA(attempt < 16);
      const seqB = pickB(attempt < 16);
      if (seqA[0] === seqB[0]) continue;
      const terms = [seqA[0], seqB[0], seqA[1], seqB[1], seqA[2], seqB[2], seqA[3], seqB[3], seqA[4], seqB[4]];
      const ext = extractLevel11(terms, { maxAbs: 1400 });
      if (!ext || ext.subtype !== pattern.subtype) continue;
      if (pattern.subtype === 'dual-drift' && (ext.dA !== pattern.dA || ext.dB !== pattern.dB)) continue;
      if (pattern.subtype === 'a-drift-b-op' && (ext.dA !== pattern.dA || !sameOp(ext.opB, pattern.opB))) continue;
      if (pattern.subtype === 'a-op-b-drift' && (!sameOp(ext.opA, pattern.opA) || ext.dB !== pattern.dB)) continue;
      return { terms, nextValue: seqA[5] };
    }
    return null;
  }

  return null;
}

export function pickFreshHighPattern(level, rng) {
  if (level === 7) return weightedPick(L7_GROUPS, rng);
  if (level === 8) return weightedPick(L8_GROUPS, rng);
  if (level === 9) return weightedPick(L9_GROUPS, rng);
  if (level === 10) return weightedPick(L10_GROUPS, rng);
  if (level === 11) return weightedPick(L11_GROUPS, rng);
  return null;
}

export function buildLureCandidatesHigh(level, avoidPattern, rng, lureSlot = 0) {
  const list = [];
  if (level === 7) {
    const { w1, w2, offset } = avoidPattern;
    const weightSwap = L7_PATTERNS.filter(p => p.w1 === w2 && p.w2 === w1 && p.offset === offset && w1 !== w2);
    const offsetShift = L7_PATTERNS.filter(p => p.w1 === w1 && p.w2 === w2 && p.offset !== offset && Math.abs(p.offset - offset) <= 2);
    const signFlip = L7_PATTERNS.filter(p => p.offset === offset && ((p.w1 === w1 && p.w2 === -w2) || (p.w1 === -w1 && p.w2 === w2)));
    const weightChange = L7_PATTERNS.filter(p => p.offset === offset && (p.w1 === w1 || p.w2 === w2) && !(p.w1 === w1 && p.w2 === w2));
    const ordered = [
      { method: 'weight-swap', candidates: weightSwap },
      { method: 'weight-swap', candidates: weightSwap },
      { method: 'offset-shift', candidates: offsetShift },
      { method: 'weight-swap', candidates: weightSwap },
      { method: 'polarity-flip', candidates: signFlip },
      { method: 'weight-swap', candidates: weightSwap },
      { method: 'weight-change', candidates: weightChange },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (level === 8) {
    const { streamA, streamB } = avoidPattern;
    const swap = L8_PATTERNS.filter(p => sameOp(p.streamA, streamB) && sameOp(p.streamB, streamA));
    const shiftB = L8_PATTERNS.filter(p => sameOp(p.streamA, streamA) && !sameOp(p.streamB, streamB) && opFamily(p.streamB) === opFamily(streamB));
    const shiftA = L8_PATTERNS.filter(p => sameOp(p.streamB, streamB) && !sameOp(p.streamA, streamA) && opFamily(p.streamA) === opFamily(streamA));
    const kindB = L8_PATTERNS.filter(p => sameOp(p.streamA, streamA) && opFamily(p.streamB) !== opFamily(streamB));
    const ordered = [
      { method: 'stream-swap', candidates: swap },
      { method: 'same-kind-stream-b', candidates: shiftB },
      { method: 'stream-swap', candidates: swap },
      { method: 'same-kind-stream-b', candidates: shiftB },
      { method: 'stream-swap', candidates: swap },
      { method: 'same-kind-stream-a', candidates: shiftA },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (level === 9) {
    if (avoidPattern.gate === 'sign') {
      const swapMag = L9_PATTERNS.filter(p => p.gate === 'sign' && p.nonNegStep === -avoidPattern.negStep && p.negStep === -avoidPattern.nonNegStep);
      const shiftPos = L9_PATTERNS.filter(p => p.gate === 'sign' && p.negStep === avoidPattern.negStep && p.nonNegStep !== avoidPattern.nonNegStep && Math.abs(p.nonNegStep - avoidPattern.nonNegStep) <= 4);
      const shiftNeg = L9_PATTERNS.filter(p => p.gate === 'sign' && p.nonNegStep === avoidPattern.nonNegStep && p.negStep !== avoidPattern.negStep && Math.abs(p.negStep - avoidPattern.negStep) <= 4);
      const otherGate = L9_PATTERNS.filter(p => p.gate !== 'sign');
      const ordered = [
        { method: 'magnitude-swap', candidates: swapMag },
        { method: 'branch-a-shift', candidates: shiftPos },
        { method: 'magnitude-swap', candidates: swapMag },
        { method: 'branch-b-shift', candidates: shiftNeg },
        { method: 'gate-switch', candidates: otherGate },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else if (avoidPattern.gate === 'parity-halve') {
      const shiftEven = L9_PATTERNS.filter(p => p.gate === 'parity-halve' && p.oddStep === avoidPattern.oddStep && p.evenShift !== avoidPattern.evenShift && Math.abs(p.evenShift - avoidPattern.evenShift) <= 3);
      const shiftOdd = L9_PATTERNS.filter(p => p.gate === 'parity-halve' && p.evenShift === avoidPattern.evenShift && p.oddStep !== avoidPattern.oddStep && Math.sign(p.oddStep) === Math.sign(avoidPattern.oddStep));
      const flipOdd = L9_PATTERNS.filter(p => p.gate === 'parity-halve' && p.evenShift === avoidPattern.evenShift && p.oddStep === -avoidPattern.oddStep);
      const affineMimic = L9_PATTERNS.filter(p => p.gate === 'parity-affine' && p.evenShift === avoidPattern.evenShift);
      const ordered = [
        { method: 'polarity-flip', candidates: flipOdd },
        { method: 'branch-a-shift', candidates: shiftEven },
        { method: 'branch-b-shift', candidates: shiftOdd },
        { method: 'gate-switch', candidates: affineMimic },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else if (avoidPattern.gate === 'parity-affine') {
      const shiftEven = L9_PATTERNS.filter(p => p.gate === 'parity-affine' && p.oddShift === avoidPattern.oddShift && p.evenShift !== avoidPattern.evenShift && Math.abs(p.evenShift - avoidPattern.evenShift) <= 3);
      const shiftOdd = L9_PATTERNS.filter(p => p.gate === 'parity-affine' && p.evenShift === avoidPattern.evenShift && p.oddShift !== avoidPattern.oddShift);
      const halveMimic = L9_PATTERNS.filter(p => p.gate === 'parity-halve' && p.evenShift === avoidPattern.evenShift);
      const ordered = [
        { method: 'branch-b-shift', candidates: shiftOdd },
        { method: 'branch-a-shift', candidates: shiftEven },
        { method: 'gate-switch', candidates: halveMimic },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else {
      const flipOther = L9_PATTERNS.filter(p => p.gate === 'mod3' && p.divShift === avoidPattern.divShift && p.otherStep === -avoidPattern.otherStep);
      const shiftDiv = L9_PATTERNS.filter(p => p.gate === 'mod3' && p.otherStep === avoidPattern.otherStep && p.divShift !== avoidPattern.divShift && Math.abs(p.divShift - avoidPattern.divShift) <= 3);
      const shiftOther = L9_PATTERNS.filter(p => p.gate === 'mod3' && p.divShift === avoidPattern.divShift && p.otherStep !== avoidPattern.otherStep);
      const parityMimic = L9_PATTERNS.filter(p => p.gate === 'parity-halve');
      const ordered = [
        { method: 'polarity-flip', candidates: flipOther },
        { method: 'branch-a-shift', candidates: shiftDiv },
        { method: 'branch-b-shift', candidates: shiftOther },
        { method: 'gate-switch', candidates: parityMimic },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    }
  } else if (level === 10) {
    if (avoidPattern.topology === 'b-to-a' || avoidPattern.topology === 'a-to-b') {
      const oppTopo = avoidPattern.topology === 'b-to-a' ? 'a-to-b' : 'b-to-a';
      const dirFlip = L10_PATTERNS.filter(p => p.topology === oppTopo && p.sign === avoidPattern.sign
        && p.offset === avoidPattern.offset && sameOp(p.driverOp, avoidPattern.driverOp));
      const polFlip = L10_PATTERNS.filter(p => p.topology === avoidPattern.topology && p.sign === -avoidPattern.sign
        && p.offset === avoidPattern.offset && sameOp(p.driverOp, avoidPattern.driverOp));
      const offShift = L10_PATTERNS.filter(p => p.topology === avoidPattern.topology && p.sign === avoidPattern.sign
        && p.offset !== avoidPattern.offset && Math.abs(p.offset - avoidPattern.offset) <= 2 && sameOp(p.driverOp, avoidPattern.driverOp));
      const drvShift = L10_PATTERNS.filter(p => p.topology === avoidPattern.topology && p.sign === avoidPattern.sign
        && p.offset === avoidPattern.offset && !sameOp(p.driverOp, avoidPattern.driverOp) && opFamily(p.driverOp) === opFamily(avoidPattern.driverOp));
      const mutualMimic = L10_PATTERNS.filter(p => p.topology === 'mutual');
      const ordered = [
        { method: 'direction-flip', candidates: dirFlip },
        { method: 'polarity-flip', candidates: polFlip },
        { method: 'direction-flip', candidates: dirFlip },
        { method: 'offset-shift', candidates: offShift },
        { method: 'polarity-flip', candidates: polFlip },
        { method: 'driver-shift', candidates: drvShift },
        { method: 'topology-shift', candidates: mutualMimic },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else {
      const polFlip = L10_PATTERNS.filter(p => p.topology === 'mutual'
        && (p.signA !== avoidPattern.signA || p.signB !== avoidPattern.signB)
        && p.offsetA === avoidPattern.offsetA && p.offsetB === avoidPattern.offsetB);
      const offA = L10_PATTERNS.filter(p => p.topology === 'mutual' && p.signA === avoidPattern.signA
        && p.signB === avoidPattern.signB && p.offsetB === avoidPattern.offsetB && p.offsetA !== avoidPattern.offsetA && Math.abs(p.offsetA - avoidPattern.offsetA) <= 2);
      const offB = L10_PATTERNS.filter(p => p.topology === 'mutual' && p.signA === avoidPattern.signA
        && p.signB === avoidPattern.signB && p.offsetA === avoidPattern.offsetA && p.offsetB !== avoidPattern.offsetB && Math.abs(p.offsetB - avoidPattern.offsetB) <= 2);
      const unilateral = L10_PATTERNS.filter(p => p.topology !== 'mutual');
      const ordered = [
        { method: 'polarity-flip', candidates: polFlip },
        { method: 'offset-shift', candidates: offA },
        { method: 'polarity-flip', candidates: polFlip },
        { method: 'offset-shift', candidates: offB },
        { method: 'topology-shift', candidates: unilateral },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    }
  } else if (level === 11) {
    if (avoidPattern.subtype === 'dual-drift') {
      const { dA, dB } = avoidPattern;
      const swap = L11_PATTERNS.filter(p => p.subtype === 'dual-drift' && p.dA === dB && p.dB === dA);
      const flip = L11_PATTERNS.filter(p => p.subtype === 'dual-drift' && ((p.dA === -dA && p.dB === dB) || (p.dA === dA && p.dB === -dB)));
      const shiftA = L11_PATTERNS.filter(p => p.subtype === 'dual-drift' && p.dB === dB && p.dA !== dA && Math.sign(p.dA) === Math.sign(dA) && Math.abs(p.dA - dA) <= 3);
      const shiftB = L11_PATTERNS.filter(p => p.subtype === 'dual-drift' && p.dA === dA && p.dB !== dB && Math.sign(p.dB) === Math.sign(dB) && Math.abs(p.dB - dB) <= 3);
      const ordered = [
        { method: 'stream-swap', candidates: swap },
        { method: 'polarity-flip', candidates: flip },
        { method: 'stream-swap', candidates: swap },
        { method: 'same-kind-stream-a', candidates: shiftA },
        { method: 'same-kind-stream-b', candidates: shiftB },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else if (avoidPattern.subtype === 'a-drift-b-op') {
      const { dA, opB } = avoidPattern;
      const swap = L11_PATTERNS.filter(p => p.subtype === 'a-op-b-drift' && p.dB === dA && sameOp(p.opA, opB));
      const flip = L11_PATTERNS.filter(p => p.subtype === 'a-drift-b-op' && p.dA === -dA && sameOp(p.opB, opB));
      const shiftB = L11_PATTERNS.filter(p => p.subtype === 'a-drift-b-op' && p.dA === dA && !sameOp(p.opB, opB) && opFamily(p.opB) === opFamily(opB));
      const shiftA = L11_PATTERNS.filter(p => p.subtype === 'a-drift-b-op' && sameOp(p.opB, opB) && p.dA !== dA && Math.sign(p.dA) === Math.sign(dA) && Math.abs(p.dA - dA) <= 3);
      const ordered = [
        { method: 'stream-swap', candidates: swap },
        { method: 'polarity-flip', candidates: flip },
        { method: 'stream-swap', candidates: swap },
        { method: 'same-kind-stream-b', candidates: shiftB },
        { method: 'same-kind-stream-a', candidates: shiftA },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else if (avoidPattern.subtype === 'a-op-b-drift') {
      const { opA, dB } = avoidPattern;
      const swap = L11_PATTERNS.filter(p => p.subtype === 'a-drift-b-op' && p.dA === dB && sameOp(p.opB, opA));
      const flip = L11_PATTERNS.filter(p => p.subtype === 'a-op-b-drift' && p.dB === -dB && sameOp(p.opA, opA));
      const shiftA = L11_PATTERNS.filter(p => p.subtype === 'a-op-b-drift' && p.dB === dB && !sameOp(p.opA, opA) && opFamily(p.opA) === opFamily(opA));
      const shiftB = L11_PATTERNS.filter(p => p.subtype === 'a-op-b-drift' && sameOp(p.opA, opA) && p.dB !== dB && Math.sign(p.dB) === Math.sign(dB) && Math.abs(p.dB - dB) <= 3);
      const ordered = [
        { method: 'stream-swap', candidates: swap },
        { method: 'polarity-flip', candidates: flip },
        { method: 'stream-swap', candidates: swap },
        { method: 'same-kind-stream-a', candidates: shiftA },
        { method: 'same-kind-stream-b', candidates: shiftB },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else {
      // a-gates-b lures: swap even/odd branches, flip A drift, shift one branch
      const { dA, evenStep, oddStep } = avoidPattern;
      const branchSwap = L11_PATTERNS.filter(p => p.subtype === 'a-gates-b' && p.dA === dA && p.evenStep === oddStep && p.oddStep === evenStep);
      const flipDrift = L11_PATTERNS.filter(p => p.subtype === 'a-gates-b' && p.dA === -dA && p.evenStep === evenStep && p.oddStep === oddStep);
      const shiftEven = L11_PATTERNS.filter(p => p.subtype === 'a-gates-b' && p.dA === dA && p.oddStep === oddStep && p.evenStep !== evenStep);
      const shiftOdd = L11_PATTERNS.filter(p => p.subtype === 'a-gates-b' && p.dA === dA && p.evenStep === evenStep && p.oddStep !== oddStep);
      const ordered = [
        { method: 'branch-swap', candidates: branchSwap },
        { method: 'polarity-flip', candidates: flipDrift },
        { method: 'branch-swap', candidates: branchSwap },
        { method: 'branch-a-shift', candidates: shiftEven },
        { method: 'branch-b-shift', candidates: shiftOdd },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    }
  }
  return list;
}
