import {
  MIN_LEVEL, MAX_LEVEL, LATEST_GENERATOR_VERSION,
  makeRng, createPatternSeries, extractPattern, extractRelationalPattern,
  patternsMatch, patternKey,
} from './engine.mjs?v=nv5';
import { extractPattern as extractLegacyPattern } from './legacy-engine-v1.mjs?v=nv5';

// The complete relational law is one stimulus and one response.
// Levels escalate relational complexity from embodied 5-year-old step shapes (Level 1)
// to pure parameter-free structural isomorphism (Level 12), never adding extra keys.
export const MAX_NV_N = 12;
export const DEFAULT_KEYS = Object.freeze(['a']);
export const DEFAULT_SETTINGS = Object.freeze({
  level: 1,
  n: 1,
  trialTime: 20000,
  countdownMs: 3000,
  numTrials: 35,
  feedback: 'show',
  motion: 'living',
  sound: true,
  keybindings: DEFAULT_KEYS,
});

function boundedNumber(value, fallback, minimum, maximum, step = 1) {
  const number = Number(value ?? fallback);
  const finite = Number.isFinite(number) ? number : fallback;
  return Math.min(maximum, Math.max(minimum, Math.round(finite / step) * step));
}

export function sanitizeSettings(raw = {}, { legacy = false } = {}) {
  if (!raw || typeof raw !== 'object') raw = {};
  const used = new Set();
  const fallbackKeys = [...DEFAULT_KEYS, ...'qwertyuiopzxcvbnmhdge0123456789'];
  const keybindings = DEFAULT_KEYS.map((defaultKey, index) => {
    const candidate = String(raw.keybindings?.[index] ?? defaultKey).trim().toLowerCase();
    const valid = /^[a-z0-9]$/.test(candidate) && !used.has(candidate);
    const key = valid ? candidate : !used.has(defaultKey)
      ? defaultKey : fallbackKeys.find(value => !used.has(value));
    used.add(key);
    return key;
  });
  const motion = ['living', 'calm', 'flat'].includes(raw.motion) ? raw.motion : 'living';
  const sound = raw.sound === undefined ? true : Boolean(raw.sound);
  return {
    level: boundedNumber(raw.level, 1, MIN_LEVEL, legacy ? 6 : MAX_LEVEL),
    n: boundedNumber(raw.n, 1, 1, legacy ? 5 : MAX_NV_N),
    trialTime: boundedNumber(raw.trialTime, 20000, 1000, 300000, 100),
    countdownMs: boundedNumber(raw.countdownMs, 3000, 0, 10000, 100),
    numTrials: boundedNumber(raw.numTrials, 35, 10, 999),
    feedback: raw.feedback === 'hide' ? 'hide' : 'show',
    motion,
    sound,
    keybindings,
  };
}

// Identical outcome and accuracy rules to N-tropy/engine.mjs. Correct rejections
// are retained for reporting, but they do not inflate the accuracy denominator.
export function evaluateResponses(targets, responses = []) {
  return targets.map((isTarget, index) => {
    const pressed = Boolean(responses[index]);
    if (isTarget && pressed) return 'hit';
    if (isTarget && !pressed) return 'miss';
    if (!isTarget && pressed) return 'falseAlarm';
    return 'correctRejection';
  });
}

export function computeAccuracy(hits, misses, falseAlarms) {
  const denominator = hits + misses + falseAlarms;
  return denominator === 0 ? 100 : Math.round(hits / denominator * 100);
}

// Inverse standard normal CDF (Acklam's rational approximation) for exact SDT d' & c
function invNorm(p) {
  const clamped = Math.min(1 - 1e-6, Math.max(1e-6, p));
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838e0, -2.549732539343734e0, 4.374664141464968e0, 2.938163982698783e0];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996e0, 3.754408661907416e0];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (clamped < pLow) {
    const q = Math.sqrt(-2 * Math.log(clamped));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5])
      / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (clamped <= pHigh) {
    const q = clamped - 0.5;
    const r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q
      / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const q = Math.sqrt(-2 * Math.log(1 - clamped));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5])
    / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

const LURE_LABELS = Object.freeze({
  'wrong-distance-rule': 'Wrong-distance echo',
  'order-swap': 'Swapped order',
  'cyclic-shift': 'Phase shift',
  'polarity-flip': 'Sign / polarity flip',
  'stream-swap': 'Swapped streams A↔B',
  'direction-flip': 'Reversed causal direction',
  'weight-swap': 'Swapped weights',
  'offset-shift': 'Shifted offset',
  'branch-swap': 'Swapped IF/ELSE branches',
  'gate-switch': 'Different state gate',
  'structural-mimic': 'Near-isomorphic mimic',
  'topology-shift': 'Different coupling topology',
  'gain-shift': 'Different coupling gain',
  'contrasting-shape': 'Contrasting step shape',
  'fresh-pattern': 'Fresh non-match',
});

function labelLureMethod(method = 'fresh-pattern') {
  if (LURE_LABELS[method]) return LURE_LABELS[method];
  if (method.startsWith('same-kind')) return 'Same-family near-miss';
  if (method.startsWith('second-order')) return '2nd-order near-miss';
  if (method.startsWith('branch-')) return 'Single-branch shift';
  if (method.startsWith('stream-')) return 'Single-stream shift';
  return method.replace(/-/g, ' ');
}

/**
 * Signal-Detection Theory diagnostics (Hautus log-linear edge correction)
 * and lure resistance breakdown across a completed or partial trial history.
 */
export function computeDiagnostics(history = []) {
  const scored = Array.isArray(history) ? history.filter(r => !r.warmup) : [];
  let hits = 0;
  let misses = 0;
  let falseAlarms = 0;
  let correctRejections = 0;
  const rtSum = { total: 0, count: 0 };
  const lureMap = new Map();

  for (const r of scored) {
    const verdict = r.verdicts?.[0];
    if (verdict === 'hit') hits += 1;
    else if (verdict === 'miss') misses += 1;
    else if (verdict === 'falseAlarm') falseAlarms += 1;
    else correctRejections += 1;

    if (r.responses?.[0] && Number.isFinite(r.responseTimes?.[0])) {
      rtSum.total += r.responseTimes[0];
      rtSum.count += 1;
    }

    if (!r.targets?.[0]) {
      const method = r.series?.generation?.method || 'fresh-pattern';
      const entry = lureMap.get(method) || { method, label: labelLureMethod(method), total: 0, falseAlarms: 0, rejected: 0 };
      entry.total += 1;
      if (verdict === 'falseAlarm') entry.falseAlarms += 1;
      else entry.rejected += 1;
      lureMap.set(method, entry);
    }
  }

  const totalTargets = hits + misses;
  const totalNonTargets = falseAlarms + correctRejections;
  const hitRate = totalTargets ? Math.round((hits / totalTargets) * 100) : 100;
  const falseAlarmRate = totalNonTargets ? Math.round((falseAlarms / totalNonTargets) * 100) : 0;

  // Hautus (1995) log-linear correction for finite samples
  const adjHit = (hits + 0.5) / (totalTargets + 1);
  const adjFa = (falseAlarms + 0.5) / (totalNonTargets + 1);
  const zHit = invNorm(adjHit);
  const zFa = invNorm(adjFa);
  const dPrime = Number((zHit - zFa).toFixed(2));
  const criterion = Number((-0.5 * (zHit + zFa)).toFixed(2));
  const meanResponseMs = rtSum.count ? Math.round(rtSum.total / rtSum.count) : null;

  const lureBreakdown = [...lureMap.values()]
    .map(entry => ({
      ...entry,
      resistanceRate: entry.total ? Math.round((entry.rejected / entry.total) * 100) : 100,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    scoredTrials: scored.length,
    hitRate,
    falseAlarmRate,
    dPrime,
    criterion,
    meanResponseMs,
    lureBreakdown,
  };
}

function emptyScore() {
  return { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0, accuracy: 100 };
}

function addVerdicts(previous, verdicts) {
  const score = { ...previous };
  for (const verdict of verdicts) {
    if (verdict === 'hit') score.hits += 1;
    else if (verdict === 'miss') score.misses += 1;
    else if (verdict === 'falseAlarm') score.falseAlarms += 1;
    else score.correctRejections += 1;
  }
  score.accuracy = computeAccuracy(score.hits, score.misses, score.falseAlarms);
  return score;
}

function patternCopy(pattern) {
  return JSON.parse(JSON.stringify(pattern));
}

// Legacy 10-trial fixed-block scheduler retained strictly for v1/v2 replay
function scheduledMatchLegacy(settings, seed, trialIndex) {
  if (trialIndex < settings.n) return false;
  const start = settings.n + Math.floor((trialIndex - settings.n) / 10) * 10;
  const length = Math.min(10, settings.numTrials - start);
  const count = Math.max(1, Math.round(length * 0.3));
  const ranked = Array.from({ length }, (_, offset) => ({
    index: start + offset,
    rank: makeRng(`${seed}|target:${start + offset}`)(),
  })).sort((first, second) => first.rank - second.rank || first.index - second.index);
  return ranked.slice(0, count).some(entry => entry.index === trialIndex);
}

// v5 jittered target scheduler: prevents exact-3-per-10 block counting while maintaining ~30% target rate.
const scheduleCache = new Map();
function buildJitteredSchedule(settings, seed) {
  const key = `${seed}|${settings.n}|${settings.numTrials}`;
  if (scheduleCache.has(key)) return scheduleCache.get(key);
  const rng = makeRng(`${seed}|jitter-schedule-v5|${settings.n}|${settings.numTrials}`);
  const flags = new Array(settings.numTrials).fill(false);
  const totalPost = Math.max(0, settings.numTrials - settings.n);
  if (totalPost > 0) {
    // Partition post-warmup trials into jittered variable-length windows (7..13) with variable counts around ~30%
    let cursor = settings.n;
    let streak = 0;
    while (cursor < settings.numTrials) {
      const rem = settings.numTrials - cursor;
      const winLen = rem <= 12 ? rem : Math.min(rem, 7 + Math.floor(rng() * 7));
      // Vary local density around 0.30 (jittered ±0.12 so fixed-10 slices vary naturally)
      const localRate = 0.22 + rng() * 0.18;
      const desired = Math.max(1, Math.min(winLen - 1, Math.round(winLen * localRate)));
      const indices = Array.from({ length: winLen }, (_, i) => cursor + i);
      for (let i = indices.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      let placed = 0;
      for (const idx of indices) {
        if (placed >= desired) break;
        const prev1 = idx - 1 >= settings.n && flags[idx - 1];
        const prev2 = idx - 2 >= settings.n && flags[idx - 2];
        if (prev1 && prev2 && winLen > 4) continue;
        flags[idx] = true;
        placed += 1;
      }
      if (placed === 0 && winLen > 0) flags[indices[0]] = true;
      cursor += winLen;
      streak += 1;
      if (streak > 2000) break;
    }
  }
  if (scheduleCache.size > 64) scheduleCache.delete(scheduleCache.keys().next().value);
  scheduleCache.set(key, flags);
  return flags;
}

function scheduledMatch(settings, seed, trialIndex, generatorVersion) {
  if (trialIndex < settings.n) return false;
  if (generatorVersion === 1 || generatorVersion === 2) {
    return scheduledMatchLegacy(settings, seed, trialIndex);
  }
  return Boolean(buildJitteredSchedule(settings, seed)[trialIndex]);
}

function makeTrial(settings, seed, trialIndex, history, generatorVersion) {
  const earlier = trialIndex >= settings.n ? history[trialIndex - settings.n] : null;
  const shouldMatch = Boolean(earlier && scheduledMatch(settings, seed, trialIndex, generatorVersion));
  const isV5 = generatorVersion === LATEST_GENERATOR_VERSION;
  const expandedLevelOne = generatorVersion === 2 && settings.level === 1;
  const options = { level: settings.level, seed: `${seed}|series:${trialIndex}`, generatorVersion };
  let wrongDistanceSource = null;

  if ((isV5 || expandedLevelOne) && earlier && !shouldMatch) {
    const lureRng = makeRng(`${seed}|wrong-distance:${trialIndex}`);
    let wdChance = 0.15;
    if (isV5) {
      let sinceLastWd = 0;
      for (let i = history.length - 1; i >= settings.n; i -= 1) {
        if (history[i].targets[0]) continue;
        if (history[i].series?.generation?.method === 'wrong-distance-rule') break;
        sinceLastWd += 1;
      }
      wdChance = sinceLastWd === 0 ? 0.05 : sinceLastWd >= 4 ? 0.55 : 0.28;
    }
    if (lureRng() < wdChance) {
      const recent = history.slice(-Math.max(8, settings.n + 3));
      const counts = new Map();
      for (const result of recent) {
        const key = patternKey(result.pattern);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const candidates = recent.filter(result => counts.get(patternKey(result.pattern)) === 1
        && !patternsMatch(result.pattern, earlier.pattern));
      if (candidates.length) wrongDistanceSource = candidates[Math.floor(lureRng() * candidates.length)];
    }
  }

  // Enforce session-wide novelty across ALL 12 levels on v5 (and expanded v2 L1)
  if ((isV5 || expandedLevelOne) && !shouldMatch && !wrongDistanceSource) {
    options.excludedPatternKeys = history.map(result => patternKey(result.pattern));
  }

  if (earlier) {
    options.sourceSeries = earlier.series;
    if (shouldMatch) {
      options.matchPattern = earlier.pattern;
    } else if (wrongDistanceSource) {
      options.sourceSeries = wrongDistanceSource.series;
      options.matchPattern = wrongDistanceSource.pattern;
      options.avoidPattern = earlier.pattern;
    } else {
      options.avoidPattern = earlier.pattern;
      options.lureSlot = trialIndex;
      const nearMissRate = isV5 ? (settings.level === 1 ? 0.50 : 0.85) : (expandedLevelOne ? 0.35 : 0.6);
      options.nearMiss = makeRng(`${seed}|near-miss:${trialIndex}`)() < nearMissRate;
    }
  }

  const generated = createPatternSeries(options);
  if (wrongDistanceSource) {
    generated.generation = {
      ...generated.generation,
      method: 'wrong-distance-rule',
      sourceTrialIndex: wrongDistanceSource.trialIndex,
    };
  }

  // Zero-trust re-extraction strictly from the displayed integers
  const pattern = isV5
    ? extractRelationalPattern(generated.terms, settings.level)
    : (expandedLevelOne ? extractPattern : extractLegacyPattern)(generated.terms, settings.level + 1);
  if (!pattern) throw new Error('Number series does not reveal a unique relational pattern.');

  const series = { ...generated, pattern };
  const isTarget = Boolean(earlier && patternsMatch(series.pattern, earlier.pattern));
  if (earlier && isTarget !== shouldMatch) throw new Error('Number series does not satisfy its n-back comparison.');
  return {
    series,
    targetTrialIndex: earlier ? earlier.trialIndex : null,
    targets: [isTarget],
    responses: [false],
    responseTimes: [null],
  };
}

export function createSession({
  settings: raw = {},
  seed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
  generatorVersion = LATEST_GENERATOR_VERSION,
} = {}) {
  if (![1, 2, LATEST_GENERATOR_VERSION].includes(generatorVersion)) {
    throw new RangeError('Unsupported number-pattern generator version.');
  }
  const settings = sanitizeSettings(raw, { legacy: generatorVersion !== LATEST_GENERATOR_VERSION });
  const sessionSeed = String(seed);
  return {
    version: 1,
    generatorVersion,
    settings,
    seed: sessionSeed,
    trialIndex: 0,
    history: [],
    ...makeTrial(settings, sessionSeed, 0, [], generatorVersion),
    complete: false,
    score: emptyScore(),
    perFeature: [emptyScore()],
    lastResult: null,
  };
}

/** A click or shortcut immediately records one match response for this channel. */
export function recordResponse(session, featureIndex, elapsedMs = 0) {
  if (session.complete || !Number.isInteger(featureIndex) || featureIndex < 0
      || featureIndex !== 0 || session.responses[featureIndex]
      || !Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs >= session.settings.trialTime) return session;
  const responses = [...session.responses];
  const responseTimes = [...session.responseTimes];
  responses[featureIndex] = true;
  responseTimes[featureIndex] = elapsedMs;
  return { ...session, responses, responseTimes };
}

/**
 * Close a presented trial at its deadline, including every non-response.
 * Pass the scheduled trial index to make stale callbacks harmless.
 */
export function finishTrial(session, {
  expectedTrialIndex = session.trialIndex,
  elapsedMs = session.settings.trialTime,
} = {}) {
  if (session.complete || expectedTrialIndex !== session.trialIndex) return session;
  const earlier = session.targetTrialIndex === null ? null : session.history[session.targetTrialIndex];
  const verdicts = evaluateResponses(session.targets, session.responses);
  const result = {
    trialIndex: session.trialIndex,
    warmup: session.trialIndex < session.settings.n,
    targetTrialIndex: session.targetTrialIndex,
    series: session.series,
    pattern: patternCopy(session.series.pattern),
    targetPattern: earlier ? patternCopy(earlier.pattern) : null,
    targets: [...session.targets],
    responses: [...session.responses],
    responseTimes: [...session.responseTimes],
    verdicts,
    elapsedMs: boundedNumber(elapsedMs, session.settings.trialTime, 0, session.settings.trialTime),
  };
  const history = [...session.history, result];
  const trialIndex = session.trialIndex + 1;
  const complete = trialIndex >= session.settings.numTrials;
  const next = complete ? {
    series: null,
    targetTrialIndex: null,
    targets: [false],
    responses: [false],
    responseTimes: [null],
  } : makeTrial(session.settings, session.seed, trialIndex, history, session.generatorVersion ?? 1);
  return {
    ...session,
    ...next,
    trialIndex,
    history,
    complete,
    score: addVerdicts(session.score, verdicts),
    perFeature: session.perFeature.map((score, index) => addVerdicts(score, [verdicts[index]])),
    lastResult: result,
  };
}

function finiteTime(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be a finite number of milliseconds.`);
  return value;
}

/**
 * Deadline clock with explicit timestamps. Use performance.now() consistently
 * in the UI. A clock does not close trials; that remains a single UI transition.
 */
export function createClock(durationMs, now) {
  finiteTime(durationMs, 'Duration');
  finiteTime(now, 'Timestamp');
  if (durationMs < 0) throw new RangeError('Duration cannot be negative.');
  return {
    durationMs,
    remainingMs: durationMs,
    elapsedMs: 0,
    deadlineMs: now + durationMs,
    paused: false,
    expired: durationMs === 0,
  };
}

export function clockStep(clock, now) {
  finiteTime(now, 'Timestamp');
  const remainingMs = clock.paused ? clock.remainingMs
    : Math.min(clock.durationMs, Math.max(0, clock.deadlineMs - now));
  return {
    ...clock,
    remainingMs,
    elapsedMs: clock.durationMs - remainingMs,
    expired: remainingMs <= 0,
  };
}

export function pauseClock(clock, now) {
  const next = clockStep(clock, now);
  return { ...next, deadlineMs: null, paused: true };
}

export function resumeClock(clock, now) {
  finiteTime(now, 'Timestamp');
  if (!clock.paused) return clock;
  return { ...clock, deadlineMs: now + clock.remainingMs, paused: false };
}
