/**
 * NumberVision v5 — Deterministic, Zero-Trust Verifiable Pattern Engine.
 *
 * Defaults to the 12-level multi-order relational engine (generatorVersion 5)
 * spanning an embodied 5-year-old floor (Level 1) to pure parameter-free
 * structural isomorphism (Level 12), with >= 2,350+ verified distinct patterns
 * at every single level.
 *
 * Legacy generator versions (1 and 2) are retained verbatim so previously saved
 * sessions replay their exact historical series and scores.
 */

import { createPatternSeries as createLegacyPatternSeries } from './legacy-engine-v1.mjs?v=nv5';
import {
  MIN_LEVEL, MAX_LEVEL, LEVEL_RULES, L1_SHAPE_LABELS, getLevelRule, makeRng as makeRelationalRng,
  patternKey as relationalPatternKey,
  patternsMatch as relationalPatternsMatch,
  extractRelationalPattern,
  describeRelationalPattern,
  inspectRelationalSeries,
  getLevelCatalogueCount,
  getLevelCatalogueSample,
  createRelationalSeries,
} from './relational.mjs?v=nv5';

export {
  MIN_LEVEL, MAX_LEVEL, LEVEL_RULES, L1_SHAPE_LABELS, getLevelRule,
  extractRelationalPattern, describeRelationalPattern, inspectRelationalSeries,
  getLevelCatalogueCount, getLevelCatalogueSample, createRelationalSeries,
};

export const LATEST_GENERATOR_VERSION = 5;

const LIMIT = 9999;
const LEGACY_V2_OPERATIONS = Object.freeze([
  ...Array.from({ length: 20 }, (_, index) => ({ kind: 'add', value: index + 1 })),
  ...Array.from({ length: 20 }, (_, index) => ({ kind: 'add', value: -index - 1 })),
  { kind: 'multiply', value: 2 }, { kind: 'multiply', value: 3 },
  { kind: 'divide', value: 2 }, { kind: 'divide', value: 3 },
].map(Object.freeze));
const LEGACY_V2_STARTS = Object.freeze(Array.from({ length: 192 }, (_, index) => (index < 96 ? index + 1 : 95 - index)));
const v2StartsCache = new Map();

/** Portable seeded PRNG, also used by the independent N-back trial scheduler. */
export function makeRng(seed = 'numbervision') {
  const input = String(seed);
  let state = 2166136261;
  for (let index = 0; index < input.length; index += 1) state = Math.imul(state ^ input.charCodeAt(index), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let result = Math.imul(state ^ (state >>> 15), state | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

const isRelationalPattern = pattern => Boolean(pattern && Number.isInteger(pattern.level)
  && pattern.level >= MIN_LEVEL && pattern.level <= MAX_LEVEL && typeof pattern.kind === 'string');

const legacyOpKey = operation => `${operation.kind}:${operation.value}`;
const sameLegacyOp = (first, second) => first.kind === second.kind && first.value === second.value;
const copyLegacyPattern = pattern => ({ period: pattern.period, operations: pattern.operations.map(op => ({ ...op })) });

function supportedLegacyOp(operation) {
  return operation && Number.isInteger(operation.value)
    && (operation.kind === 'add' ? operation.value !== 0 && Math.abs(operation.value) <= 20
      : ['multiply', 'divide'].includes(operation.kind) && [2, 3].includes(operation.value));
}

function primitiveLegacyCycle(operations) {
  for (let length = 1; length < operations.length; length += 1) {
    if (operations.length % length === 0
      && operations.every((op, index) => sameLegacyOp(op, operations[index % length]))) return false;
  }
  return true;
}

function validLegacyPattern(pattern) {
  return Boolean(pattern && Number.isInteger(pattern.period) && pattern.period >= 2 && pattern.period <= 7
    && Array.isArray(pattern.operations) && pattern.operations.length === pattern.period
    && pattern.operations.every(supportedLegacyOp) && primitiveLegacyCycle(pattern.operations));
}

/** Identity is recomputed from the actual pattern structure; cached labels are ignored. */
export function patternKey(pattern) {
  if (isRelationalPattern(pattern)) return relationalPatternKey(pattern);
  if (!validLegacyPattern(pattern)) {
    throw new TypeError('A pattern must contain a valid relational rule or irreducible operation cycle.');
  }
  return `numbervision:1:${pattern.period}:${pattern.operations.map(legacyOpKey).join('|')}`;
}

export function patternsMatch(first, second) {
  if (isRelationalPattern(first) && isRelationalPattern(second)) return relationalPatternsMatch(first, second);
  return validLegacyPattern(first) && validLegacyPattern(second) && patternKey(first) === patternKey(second);
}

function applyLegacyOp(value, operation) {
  if (operation.kind === 'add') return value + operation.value;
  if (operation.kind === 'multiply') return value * operation.value;
  if (operation.kind === 'divide') return value / operation.value;
  return NaN;
}

function inferLegacyOps(terms, period) {
  const operations = [];
  for (let phase = 0; phase < period; phase += 1) {
    const pairs = [];
    for (let index = phase; index < terms.length - 1; index += period) pairs.push([terms[index], terms[index + 1]]);
    if (new Set(pairs.map(pair => pair[0])).size < 2) return null;
    const candidates = LEGACY_V2_OPERATIONS.filter(op => pairs.every(([input, output]) => applyLegacyOp(input, op) === output));
    if (candidates.length !== 1) return null;
    operations.push({ ...candidates[0] });
  }
  return operations;
}

/**
 * Legacy v1/v2 cycle extractor retained for historical saves and cycle tests.
 * For v5 12-level patterns, prefer extractRelationalPattern(terms, level).
 */
export function extractPattern(terms, period = (terms?.length - 1) / 2) {
  if (!Array.isArray(terms) || !Number.isInteger(period) || period < 2 || period > 7
      || terms.length !== 2 * period + 1
      || terms.some(value => !Number.isSafeInteger(value) || Math.abs(value) > LIMIT)) {
    throw new TypeError('Show two complete operation cycles and their initial integer, with a period from two to seven.');
  }
  const operations = inferLegacyOps(terms, period);
  if (!operations || !primitiveLegacyCycle(operations)) {
    throw new TypeError('The visible numbers do not uniquely establish the stated repeating cycle.');
  }
  for (let shorter = 1; shorter < period; shorter += 1) {
    if (inferLegacyOps(terms, shorter)) throw new TypeError('The visible series has a shorter repeating cycle.');
  }
  return { period, operations };
}

/** Concise rule explanation for instructions and finished-trial review. */
export function describePattern(pattern) {
  if (isRelationalPattern(pattern)) return describeRelationalPattern(pattern);
  if (!validLegacyPattern(pattern)) throw new TypeError('Cannot describe an invalid number pattern.');
  return pattern.operations.map(op => (op.kind === 'add'
    ? (op.value < 0 ? `−${Math.abs(op.value)}` : `+${op.value}`)
    : `${op.kind === 'multiply' ? '×' : '÷'}${op.value}`)).join(', ');
}

function evaluateV2(pattern, start) {
  const terms = [start];
  for (let index = 0; index <= 2 * pattern.period; index += 1) {
    const next = applyLegacyOp(terms.at(-1), pattern.operations[index % pattern.period]);
    if (!Number.isSafeInteger(next) || Math.abs(next) > LIMIT || next === terms.at(-1)) return null;
    terms.push(next);
  }
  const nextValue = terms.pop();
  try {
    if (!patternsMatch(extractPattern(terms, pattern.period), pattern)) return null;
  } catch { return null; }
  return { terms, nextValue };
}

function validV2Starts(pattern) {
  const key = patternKey(pattern);
  if (v2StartsCache.has(key)) return v2StartsCache.get(key);
  const starts = LEGACY_V2_STARTS.filter(start => evaluateV2(pattern, start));
  if (v2StartsCache.size >= 512) v2StartsCache.delete(v2StartsCache.keys().next().value);
  v2StartsCache.set(key, starts);
  return starts;
}

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

function produceV2(pattern, level, seed, rng, sourceSeries = null, method = 'new-series') {
  if (!validLegacyPattern(pattern)) return null;
  const allStarts = validV2Starts(pattern);
  if (allStarts.length < 3) return null;
  const starts = sourceSeries ? allStarts.filter(start => start !== sourceSeries.terms[0]) : allStarts;
  if (!starts.length) return null;
  const { terms, nextValue } = evaluateV2(pattern, pick(starts, rng));
  return {
    level, seed: String(seed), terms, pattern: extractPattern(terms, level + 1), nextValue,
    generation: { method, ...(sourceSeries ? { sourceSeed: sourceSeries.seed } : {}) },
  };
}

function verifyLegacySource(sourceSeries, pattern, period) {
  if (!sourceSeries) return;
  if (!Array.isArray(sourceSeries.terms) || !patternsMatch(extractPattern(sourceSeries.terms, period), pattern)) {
    throw new TypeError('The source series must visibly contain the referenced pattern.');
  }
}

/** Legacy v2 Level 1 catalogue (1,846 rules) preserved for historical replay compatibility. */
export const LEVEL_ONE_PATTERNS = Object.freeze(LEGACY_V2_OPERATIONS.flatMap(first => LEGACY_V2_OPERATIONS
  .filter(second => !sameLegacyOp(first, second)
    && !(first.kind === 'add' && second.kind === 'add' && first.value + second.value === 0)
    && !(first.kind === 'divide' && second.kind === 'divide')
    && !(['multiply', 'divide'].includes(first.kind) && ['multiply', 'divide'].includes(second.kind)
      && first.kind !== second.kind && first.value === second.value))
  .map(second => Object.freeze({ period: 2, operations: Object.freeze([first, second]) }))));

const v2OpFamily = op => (op.kind === 'add' ? (op.value > 0 ? 'add' : 'subtract') : op.kind);
const v2LevelOneEntries = LEVEL_ONE_PATTERNS.map(pattern => ({
  pattern, key: patternKey(pattern), family: pattern.operations.map(v2OpFamily).join('/'),
}));

function pickBalancedV2(entries, rng) {
  const groups = new Map();
  for (const entry of entries) {
    if (!groups.has(entry.family)) groups.set(entry.family, []);
    groups.get(entry.family).push(entry);
  }
  return pick(pick([...groups.values()], rng), rng);
}

/**
 * Create a fresh, matching, or targeted lure series.
 * - generatorVersion 5 (default): Full 12-level multi-order relational engine.
 * - generatorVersion 1 & 2: Exact historical replay engines for legacy saves.
 */
export function createPatternSeries({
  level = 1,
  seed = 'numbervision-series',
  matchPattern = null,
  avoidPattern = null,
  sourceSeries = null,
  nearMiss = false,
  lureSlot = 0,
  generatorVersion = LATEST_GENERATOR_VERSION,
  excludedPatternKeys = [],
} = {}) {
  if (![1, 2, 5].includes(generatorVersion)) {
    throw new RangeError('Unsupported number-pattern generator version.');
  }

  if (generatorVersion === 5) {
    return createRelationalSeries({
      level, seed, matchPattern, avoidPattern, sourceSeries, nearMiss, lureSlot, excludedPatternKeys,
    });
  }

  // Legacy generator versions (1 & 2)
  if (!Number.isInteger(level) || level < 1 || level > 6) {
    throw new RangeError('Pattern level must be from one to six.');
  }
  if (generatorVersion === 1 || level > 1) {
    return createLegacyPatternSeries({ level, seed, matchPattern, avoidPattern, sourceSeries, nearMiss });
  }
  if (!Array.isArray(excludedPatternKeys) || excludedPatternKeys.some(key => typeof key !== 'string')) {
    throw new TypeError('Excluded pattern identities must be an array of keys.');
  }
  const period = 2;
  const sessionSeed = String(seed);
  const rng = makeRng(`${sessionSeed}|series`);

  if (matchPattern) {
    if (!validLegacyPattern(matchPattern) || matchPattern.period !== period) {
      throw new TypeError('A matching pattern must have the selected level’s cycle length.');
    }
    if (avoidPattern && patternsMatch(matchPattern, avoidPattern)) {
      throw new TypeError('A series cannot both match and avoid the same pattern.');
    }
    verifyLegacySource(sourceSeries, matchPattern, period);
    const result = produceV2(copyLegacyPattern(matchPattern), level, sessionSeed, rng, sourceSeries, 'same-rule-new-start');
    if (!result) throw new TypeError('This pattern cannot be shown with sufficiently varied, bounded integer series.');
    return result;
  }

  if (avoidPattern && !validLegacyPattern(avoidPattern)) {
    throw new TypeError('The avoided pattern must be a valid operation cycle.');
  }
  const excluded = new Set(excludedPatternKeys);
  if (avoidPattern) excluded.add(patternKey(avoidPattern));
  const available = v2LevelOneEntries.filter(entry => !excluded.has(entry.key));
  if (!available.length) throw new RangeError('No unused Level 1 pattern remains.');

  if (nearMiss && avoidPattern && avoidPattern.period === period) {
    verifyLegacySource(sourceSeries, avoidPattern, period);
    const reversed = [...avoidPattern.operations].reverse();
    const reorders = available.filter(entry => entry.pattern.operations.every((op, idx) => sameLegacyOp(op, reversed[idx])));
    const variations = available.filter(entry => entry.pattern.operations.filter((op, idx) => sameLegacyOp(op, avoidPattern.operations[idx])).length === 1);
    const strategies = [];
    if (reorders.length) strategies.push({ entries: reorders, method: 'reordered-operations' });
    if (variations.length) strategies.push({ entries: variations, method: 'one-operation-variation' });
    if (strategies.length) {
      const strategy = pick(strategies, rng);
      const selected = pickBalancedV2(strategy.entries, rng);
      const result = produceV2(selected.pattern, level, sessionSeed, rng, sourceSeries, strategy.method);
      if (!result) throw new Error('A verified Level 1 near miss could not be generated.');
      return result;
    }
  }

  const selected = pickBalancedV2(available, rng);
  const result = produceV2(selected.pattern, level, sessionSeed, rng);
  if (!result) throw new Error('A verified Level 1 pattern could not be generated.');
  return result;
}
