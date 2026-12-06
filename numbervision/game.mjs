import {
  MAX_LEVEL, describePattern, getLevelRule, getLevelCatalogueCount,
} from './engine.mjs?v=nv5';
import {
  MAX_NV_N, sanitizeSettings, createSession, recordResponse, finishTrial,
  computeDiagnostics, createClock, clockStep, pauseClock, resumeClock,
} from './nback.mjs?v=nv5';
import { renderWorkedExamples } from './examples.mjs?v=nv5';
import { createLivingStage, buildXRayDiagram } from './stage.mjs?v=nv5';
import {
  setAudioEnabled, unlockAudio, stopAudio,
  playSeriesCue, playCountdownTick, playResponseFeedback, playSessionComplete,
} from './audio.mjs?v=nv5';
import { getSessionProgression } from '../progression.mjs?v=auto-n2';

const $ = id => document.getElementById(id);
const VERDICTS = { hit: 'Hit', miss: 'Miss', falseAlarm: 'False alarm', correctRejection: 'Correct rejection' };
const KID_VERDICTS = { hit: 'Great spot!', miss: 'Missed match', falseAlarm: 'Different shape', correctRejection: 'Good wait!' };
const STORAGE_KEY = 'poi.numbervision.session.v1';
const SETTINGS_KEY = 'poi.numbervision.settings.v1';
let settings = loadSettings();
let session = null;
let phase = 'ready';
let pausedPhase = 'playing';
let pauseReason = '';
let clock = null;
let stopped = false;
let frameRequest = 0;
let lastCheckpoint = 0;
let lastCountdownSec = 0;
let dockSignature = '';
let storageAvailable = true;
let stage = null;

const active = () => phase === 'playing' || phase === 'countdown';
const seed = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const setText = (id, value) => {
  const el = $(id);
  if (el && el.textContent !== String(value)) el.textContent = value;
};
const safeLevelRule = level => (typeof getLevelRule === 'function'
  ? getLevelRule(level)
  : { level, name: `Level ${level}`, shortName: `Level ${level}`, tier: '', termCount: 5, summary: '', whatToRemember: '', invariance: '' });
const safeDescribe = pattern => (typeof describePattern === 'function' ? describePattern(pattern) : '');

function loadSettings() {
  try {
    return sanitizeSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null') || {});
  } catch { return sanitizeSettings(); }
}

function save() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    if (!session || phase === 'ready') localStorage.removeItem(STORAGE_KEY);
    else {
      const snapshotClock = clock && active() ? clockStep(clock, performance.now()) : clock;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1, generatorVersion: session.generatorVersion ?? 1,
        settings: session.settings, seed: session.seed, phase, pausedPhase, stopped,
        history: session.history.map(result => ({
          responses: result.responses, responseTimes: result.responseTimes,
          elapsedMs: result.elapsedMs,
        })),
        responses: session.responses, responseTimes: session.responseTimes,
        clock: snapshotClock && { durationMs: snapshotClock.durationMs, remainingMs: snapshotClock.remainingMs },
      }));
    }
    storageAvailable = true;
    setText('save-status', phase === 'ready' ? 'Settings saved on this device' : 'Progress saved on this device');
  } catch {
    storageAvailable = false;
    setText('save-status', 'Progress stays in this tab; saving is unavailable');
  }
  lastCheckpoint = performance.now();
}

function replayResponses(rebuilt, record) {
  if (!Array.isArray(record.responses) || record.responses.length !== rebuilt.responses.length
      || record.responses.some(value => typeof value !== 'boolean')
      || !Array.isArray(record.responseTimes) || record.responseTimes.length !== rebuilt.responses.length) throw new Error('Invalid responses');
  for (let index = 0; index < record.responses.length; index += 1) {
    if (!record.responses[index]) continue;
    const elapsed = record.responseTimes[index];
    if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= rebuilt.settings.trialTime) throw new Error('Invalid response time');
    rebuilt = recordResponse(rebuilt, index, elapsed);
  }
  return rebuilt;
}

function restore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > 1500000) return false;
    const saved = JSON.parse(raw);
    if (saved.version !== 1 || typeof saved.seed !== 'string' || saved.seed.length > 160
        || !Array.isArray(saved.history) || !['countdown', 'playing', 'paused', 'summary'].includes(saved.phase)) return false;
    // Older saves contain only seed and responses. Replaying them with a newer
    // generator would change their questions and rescore answers incorrectly.
    const generatorVersion = saved.generatorVersion === undefined ? 1 : saved.generatorVersion;
    let rebuilt = createSession({ settings: saved.settings, seed: saved.seed, generatorVersion });
    if (saved.history.length > rebuilt.settings.numTrials) return false;
    for (const record of saved.history) {
      rebuilt = replayResponses(rebuilt, record);
      rebuilt = finishTrial(rebuilt, { elapsedMs: record.elapsedMs });
    }
    const mode = saved.phase === 'paused' ? saved.pausedPhase : saved.phase;
    if (saved.phase === 'summary' || rebuilt.complete) {
      if (!rebuilt.complete && !saved.stopped) return false;
      phase = 'summary';
      stopped = !rebuilt.complete;
    } else {
      if (!['playing', 'countdown'].includes(mode) || (mode === 'countdown' && rebuilt.history.length)) return false;
      rebuilt = replayResponses(rebuilt, saved);
      const durationMs = mode === 'countdown' ? rebuilt.settings.countdownMs : rebuilt.settings.trialTime;
      const remainingMs = saved.clock?.remainingMs;
      if (saved.clock?.durationMs !== durationMs || !Number.isFinite(remainingMs) || remainingMs < 0 || remainingMs > durationMs) return false;
      clock = { ...createClock(durationMs, 0), remainingMs, elapsedMs: durationMs - remainingMs,
        deadlineMs: null, paused: true, expired: remainingMs <= 0 };
      phase = 'paused';
      pausedPhase = mode;
      pauseReason = 'Your saved session is paused. Resume with the same time remaining.';
    }
    settings = rebuilt.settings;
    session = rebuilt;
    if (phase === 'summary') applySessionProgression();
    return true;
  } catch { return false; }
}

// Derive the next distance from the completed session, never from an already
// adjusted preference. Reloading the same results cannot move another level.
function applySessionProgression() {
  const maxN = (session?.generatorVersion ?? 1) === 5 ? MAX_NV_N : 5;
  const progression = getSessionProgression(session, { maxN });
  settings = { ...session.settings, n: progression.nextN };
  return progression;
}

function cancelFrame() {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  frameRequest = 0;
}

function revealBoard() {
  const frame = $('series-frame');
  const dock = $('dock-shell');
  if (!frame || !dock || typeof frame.getBoundingClientRect !== 'function') return;
  const board = frame.getBoundingClientRect();
  const availableBottom = dock.getBoundingClientRect().top - 12;
  if (board.top < 12 || board.bottom > availableBottom) {
    const top = Math.max(12, (availableBottom - board.height) / 2);
    window.scrollBy({ top: board.top - top, behavior: 'instant' });
  }
}

function scheduleFrame() {
  if (!active() || frameRequest) return;
  frameRequest = requestAnimationFrame(now => {
    frameRequest = 0;
    advanceTime(now);
    paintClock();
    if (active() && now - lastCheckpoint >= 500) save();
    scheduleFrame();
  });
}

function beginTrial() {
  phase = 'playing';
  // Generation/render preparation never consumes the next response window.
  clock = createClock(settings.trialTime, performance.now());
  render();
  if (typeof playSeriesCue === 'function' && session?.series?.terms) {
    playSeriesCue(session.series.terms, settings.level);
  }
  save();
}

function closeTrial(endSession = false) {
  const trialIndex = session.trialIndex;
  session = finishTrial(session, { expectedTrialIndex: trialIndex,
    elapsedMs: clock?.elapsedMs ?? settings.trialTime });
  if (session.complete || endSession) {
    stopped = endSession && !session.complete;
    phase = 'summary';
    applySessionProgression();
    clock = null;
    cancelFrame();
    if (typeof stopAudio === 'function') stopAudio();
    if (!stopped && typeof playSessionComplete === 'function') {
      playSessionComplete(session.score.accuracy);
    }
    render();
    save();
  } else beginTrial();
}

function advanceTime(now = performance.now()) {
  if (!active() || !clock) return;
  clock = clockStep(clock, now);
  if (phase === 'countdown' && !clock.expired) {
    const sec = Math.max(1, Math.ceil(clock.remainingMs / 1000));
    if (sec !== lastCountdownSec) {
      lastCountdownSec = sec;
      if (typeof playCountdownTick === 'function') playCountdownTick(sec);
    }
  }
  if (!clock.expired) return;
  if (phase === 'countdown') beginTrial();
  else closeTrial();
}

// A late event must not land in the series which replaced the one the player saw.
function acceptInput() {
  if (phase !== 'playing') return false;
  const trialIndex = session.trialIndex;
  advanceTime();
  return phase === 'playing' && trialIndex === session.trialIndex;
}

function startSession(nextSettings = settings) {
  cancelFrame();
  if (typeof unlockAudio === 'function') unlockAudio();
  settings = sanitizeSettings(nextSettings);
  if (typeof setAudioEnabled === 'function') setAudioEnabled(settings.sound);
  session = createSession({ settings, seed: seed() });
  stopped = false;
  pauseReason = '';
  lastCountdownSec = 0;
  if (settings.countdownMs) {
    phase = 'countdown';
    clock = createClock(settings.countdownMs, performance.now());
    render();
    save();
  } else beginTrial();
  revealBoard();
  scheduleFrame();
}

function startFromSetup() {
  if (!$('setup-form').reportValidity()) return;
  startSession(readSetup());
}

function stopSession() {
  if (!active() && phase !== 'paused') return;
  if (typeof stopAudio === 'function') stopAudio();
  // Stop closes only the series already presented. Advancing first at a deadline
  // would create and score an extra series before the player ever saw it.
  const mode = phase === 'paused' ? pausedPhase : phase;
  if (mode === 'countdown') {
    cancelFrame();
    session = null;
    clock = null;
    phase = 'ready';
    fillSetup();
    render();
    save();
  } else if (mode === 'playing') {
    if (!clock.paused) clock = clockStep(clock, performance.now());
    closeTrial(true);
  }
}

function togglePlay() {
  if (document.querySelector('dialog[open]')) return;
  if (phase === 'ready') startFromSetup();
  else if (phase === 'summary') startSession();
  else stopSession();
}

function pause(reason = 'Resume when you are ready. Your remaining time is preserved.') {
  if (!active()) return;
  if (typeof stopAudio === 'function') stopAudio();
  clock = pauseClock(clock, performance.now());
  pausedPhase = phase;
  phase = 'paused';
  pauseReason = reason;
  cancelFrame();
  render();
  save();
}

function resume() {
  if (phase !== 'paused' || document.querySelector('dialog[open]') || document.hidden) return;
  phase = pausedPhase;
  clock = resumeClock(clock, performance.now());
  advanceTime();
  render();
  save();
  revealBoard();
  scheduleFrame();
}

function metric(id, value, detail) {
  const el = $(id);
  if (!el) return;
  const small = document.createElement('small');
  small.textContent = detail;
  el.replaceChildren(document.createTextNode(value), small);
}

function updateSetupPreview() {
  const rule = safeLevelRule(settings.level);
  const count = typeof getLevelCatalogueCount === 'function' ? getLevelCatalogueCount(settings.level) : 0;
  const formattedCount = count >= 100000 ? `${Math.floor(count / 1000).toLocaleString()}+` : `${count.toLocaleString()}`;
  setText('setup-level-preview', `Level ${rule.level} · ${rule.name} (${rule.tier}): ${rule.summary}`);
  setText('setup-level-meta', `${formattedCount} verified distinct patterns · ${rule.invariance}`);
}

function renderMetrics() {
  const shownSettings = phase === 'summary' ? session.settings : settings;
  const rule = safeLevelRule(shownSettings.level);
  metric('level-label', `Level ${shownSettings.level}`, rule.shortName);
  metric('n-label', `${shownSettings.n}-back`, shownSettings.n === 1 ? 'previous series' : `${shownSettings.n} series earlier`);
  const trial = phase === 'summary' ? session.history.length : session ? session.trialIndex + 1 : 0;
  metric('round-label', trial ? `Series ${trial}` : 'Ready', `of ${shownSettings.numTrials}`);
  const showScore = session?.history.length && (shownSettings.feedback === 'show' || phase === 'summary');
  metric('score-label', showScore ? `${session.score.accuracy}%` : '—',
    showScore ? `${session.score.hits} hits · ${session.score.misses} misses` : shownSettings.feedback === 'hide' ? 'shown at the end' : 'n-back accuracy');
}

const numberText = number => String(number).replace('-', '−');

function renderSeries() {
  const series = session?.series;
  const isKidMode = settings.level === 1;
  const spacer = $('level1-stage-spacer');
  if (spacer) spacer.hidden = !isKidMode;
  const chimeBtn = $('replay-chime');
  if (chimeBtn) chimeBtn.hidden = !isKidMode || phase !== 'playing' || !settings.sound;

  if (!series) {
    $('series-values').replaceChildren();
    setText('series-title', 'Your number series');
    setText('series-description', 'The series appears when the session starts.');
    if (stage) stage.update({ phase, level: settings.level, terms: null, motion: settings.motion });
    return;
  }

  const rule = safeLevelRule(settings.level);
  setText('series-title', `Number series ${session.trialIndex + 1}`);
  setText('series-description', `${series.terms.length} numbers for Level ${settings.level} (${rule.name}). ${rule.whatToRemember}`);
  setText('series-question', isKidMode
    ? 'Watch the height of the five stepping-stone towers. Does the hop shape match?'
    : `${rule.whatToRemember}`);

  const isDualVisual = [8, 10, 11].includes(settings.level)
    || (settings.level === 12 && series.pattern?.subtype !== 'cycle-iso');
  const displayItems = isKidMode ? [...series.terms] : [...series.terms, null];

  $('series-values').replaceChildren(...displayItems.map((value, index) => {
    const item = document.createElement('li');
    if (value !== null && isDualVisual) {
      item.className = index % 2 === 0 ? 'stream-a' : 'stream-b';
    }
    const position = document.createElement('span');
    position.className = 'term-index';
    position.textContent = isKidMode ? `#${index + 1}` : isDualVisual && value !== null
      ? `${index % 2 === 0 ? 'A' : 'B'}${Math.floor(index / 2) + 1}`
      : String(index + 1).padStart(2, '0');
    position.setAttribute('aria-hidden', 'true');
    const number = document.createElement('strong');
    number.className = 'term-value';
    number.textContent = value === null ? '?' : numberText(value);
    if (value === null) {
      item.className = 'next-term';
      item.setAttribute('aria-label', 'Next term: work it out mentally. Match the complete relational rule.');
    }
    item.append(position, number);
    return item;
  }));

  if (stage) {
    stage.update({
      phase,
      level: settings.level,
      terms: series.terms,
      motion: settings.motion,
    });
  }
}

function paintClock() {
  const timed = clock && (active() || phase === 'paused');
  const remaining = timed ? clock.remainingMs : settings.trialTime;
  const duration = timed ? clock.durationMs : settings.trialTime;
  const mode = phase === 'paused' ? pausedPhase : phase;
  setText('timer-label', mode === 'countdown' ? 'Starts in' : phase === 'ready' ? 'Time per series' : phase === 'paused' ? 'Time remaining · paused' : 'Next series in');
  setText('time-left', `${(Math.ceil(remaining / 100) / 10).toFixed(1)}s`);
  const bar = $('time-progress');
  if (bar) {
    bar.value = duration ? remaining / duration : 0;
    bar.parentElement.classList.toggle('is-urgent', phase === 'playing' && remaining <= Math.min(5000, duration * 0.25));
  }
  setText('cover-countdown', phase === 'countdown' ? Math.max(1, Math.ceil(remaining / 1000)) : '');
}

function renderBoardState() {
  const running = phase === 'playing';
  const isKidMode = settings.level === 1;
  const rule = safeLevelRule(settings.level);
  $('stage-cover').hidden = running;
  $('series').style.visibility = running ? 'visible' : 'hidden';
  $('cover-resume').hidden = phase !== 'paused';
  setText('phase-tag', phase === 'paused' ? 'Paused' : phase === 'countdown' ? 'Get ready' : phase === 'ready' ? 'Ready'
    : session.trialIndex < settings.n ? `Warm-up ${session.trialIndex + 1} / ${settings.n}` : `${settings.n}-back`);
  setText('series-kicker', session ? `Series ${session.trialIndex + 1} · Level ${settings.level} · ${rule.shortName}` : 'Relational reasoning × working memory');
  setText('series-heading', phase === 'ready'
    ? (isKidMode ? 'Watch the stepping stones.' : 'Find the law. Hold its form.')
    : phase === 'paused' ? 'Your place is kept.'
    : isKidMode ? 'Same step shape?' : 'What hidden law governs this series?');

  if (phase === 'ready') {
    setText('cover-title', isKidMode ? 'Stepping-stone shapes.' : 'A rule becomes a memory.');
    setText('cover-detail', 'Choose your level above, then press Start NumberVision. Each series advances automatically.');
  } else if (phase === 'countdown') {
    setText('cover-title', isKidMode ? 'Get ready to watch!' : 'Get ready.');
    setText('cover-detail', isKidMode
      ? `Watch the five towers hop. Tap Pattern (${settings.keybindings[0].toUpperCase()}) only when the step shape matches ${settings.n} series back.`
      : `${settings.trialTime / 1000}s per series. Press ${settings.keybindings[0].toUpperCase()} only when the complete law matches ${settings.n} series back.`);
  } else if (phase === 'paused') {
    setText('cover-title', 'Session paused.');
    setText('cover-detail', pauseReason);
  }

  if (session) {
    const warmup = session.trialIndex < settings.n;
    const guide = $('score-guide');
    if (guide) guide.hidden = isKidMode;
    setText('match-eyebrow', isKidMode ? 'Stepping-stone match' : `Level ${settings.level} · ${rule.tier}`);
    setText('match-heading', warmup
      ? (isKidMode ? 'Remember this step shape!' : 'Encode the complete law.')
      : (isKidMode ? 'Same step shape as before?' : 'Same complete law?'));
    setText('match-instruction', warmup
      ? (isKidMode
        ? `Look at how the towers go up, down, or stay flat. Just watch for now — the first ${settings.n === 1 ? 'one has' : `${settings.n} have`} nothing to match yet.`
        : `${rule.whatToRemember} The first ${settings.n === 1 ? 'series has' : `${settings.n} series have`} no earlier match yet.`)
      : (isKidMode
        ? `Compare this step shape with #${session.targetTrialIndex + 1} (${settings.n} back). Starting height can move up or down — only the hops must match!`
        : `Compare the complete law with series ${session.targetTrialIndex + 1} (${settings.n} back). ${rule.invariance}`));
    setText('match-detail', warmup
      ? (isKidMode ? 'Wait without pressing during warm-up.' : 'Leave Pattern untouched during warm-up. A press counts as a false alarm.')
      : (isKidMode ? `Tap Pattern (${settings.keybindings[0].toUpperCase()}) once if it matches!` : `Press Pattern (${settings.keybindings[0].toUpperCase()}) once only when the complete relational law agrees.`));
    setText('response-rule-title', isKidMode ? 'One tap for a match!' : 'One press compares the whole law.');
    setText('response-rule-copy', isKidMode ? 'Nothing to type. The next towers appear on their own.' : 'Nothing to type or confirm. The timer advances automatically.');

    const result = session.lastResult;
    const verdictLabels = isKidMode ? KID_VERDICTS : VERDICTS;
    setText('last-trial-feedback', result && settings.feedback === 'show'
      ? `Series ${result.trialIndex + 1}: ${verdictLabels[result.verdicts[0]]}` : '');
  }
  const ruleKey = document.querySelector('.rule-key');
  if (ruleKey) ruleKey.textContent = settings.keybindings[0].toUpperCase();
  paintClock();
}

function renderDock() {
  const signature = settings.keybindings[0];
  if (signature !== dockSignature) {
    dockSignature = signature;
    $('dock-left').replaceChildren();
    $('dock-right').replaceChildren();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'match-button pattern-button';
    button.dataset.feature = '0';
    const label = document.createElement('span');
    label.className = 'match-label pattern-label';
    label.textContent = 'Pattern';
    const key = document.createElement('kbd');
    key.className = 'key-cap';
    key.textContent = settings.keybindings[0].toUpperCase();
    const result = document.createElement('small');
    result.className = 'match-result';
    button.append(label, key, result);
    $('dock-left').append(button);
  }
  const button = document.querySelector('[data-feature="0"]');
  const pressed = Boolean(session?.responses[0] && phase !== 'summary');
  const feedback = pressed && settings.feedback === 'show';
  const hit = feedback && session.targets[0];
  const isKidMode = settings.level === 1;
  button.disabled = phase !== 'playing' || pressed;
  button.setAttribute('aria-pressed', String(pressed));
  button.setAttribute('aria-label', `Whole pattern match (${settings.keybindings[0].toUpperCase()})${pressed ? ' — response recorded' : ''}`);
  button.classList.toggle('is-pressed', pressed);
  button.classList.toggle('is-hit', Boolean(hit));
  button.classList.toggle('is-false', feedback && !hit);
  button.querySelector('.match-result').textContent = pressed
    ? feedback ? (hit ? (isKidMode ? 'Great spot!' : 'Hit') : (isKidMode ? 'Different' : 'False alarm')) : 'Recorded'
    : 'Match';
  setText('play-toggle', phase === 'ready' || phase === 'summary' ? 'Play' : 'Stop');
  $('play-toggle').setAttribute('aria-label', phase === 'ready' || phase === 'summary' ? 'Play session' : 'Stop session');
  const warmup = session && session.trialIndex < settings.n;
  setText('dock-instruction', phase === 'summary' ? `Session recorded. Your next session is set to ${settings.n}-back.`
    : phase === 'playing' && warmup ? (isKidMode ? 'Warm-up: watch and remember this step shape.' : 'Warm-up: remember the complete relational law. No match yet.')
    : isKidMode ? `Tap Pattern only when the step shape matches ${settings.n} series back.`
    : `Press Pattern only when the complete relational law matches ${settings.n} series back.`);
  setText('dock-status', phase === 'ready' ? 'Choose your settings above, then start.'
    : phase === 'paused' ? 'Paused · Resume above · Space stops the session'
    : phase === 'countdown' ? 'Get ready · Your first series appears after the countdown'
    : phase === 'summary' ? `${session.history.length} ${session.history.length === 1 ? 'trial' : 'trials'} recorded`
    : pressed ? 'Match response recorded · Next series is automatic'
    : 'No response means no match · Next series is automatic');
}

function renderSummary() {
  const { score, settings: completedSettings } = session;
  const maxN = (session.generatorVersion ?? 1) === 5 ? MAX_NV_N : 5;
  const progression = getSessionProgression(session, { maxN });
  const rule = safeLevelRule(completedSettings.level);
  const diag = computeDiagnostics(session.history);

  document.querySelector('#summary-panel > .eyebrow').textContent = stopped ? 'Session stopped' : 'Session complete';
  setText('summary-heading', stopped ? 'Session stopped. Responses recorded.' : 'A rule becomes a memory.');
  setText('summary-description', `Level ${completedSettings.level} (${rule.shortName}), ${completedSettings.n}-back. ${session.history.length} of ${completedSettings.numTrials} series presented.`);
  setText('summary-n-title', progression.title);
  setText('summary-n-detail', progression.detail);
  $('summary-n-progression').dataset.outcome = progression.reason;
  setText('play-again', `Start ${settings.n}-back session`);
  setText('summary-trials', session.history.length);
  setText('summary-targets', session.history.filter(result => result.targets[0]).length);
  setText('summary-accuracy', `${score.accuracy}%`);
  setText('summary-hits', score.hits);
  setText('summary-misses', score.misses);
  setText('summary-false-alarms', score.falseAlarms);
  setText('summary-correct-rejections', score.correctRejections);

  // SDT diagnostics
  setText('diag-dprime', diag.dPrime.toFixed(2));
  setText('diag-criterion', diag.criterion.toFixed(2));
  setText('diag-hit-rate', `${diag.hitRate}%`);
  setText('diag-fa-rate', `${diag.falseAlarmRate}%`);
  setText('diag-rt', diag.meanResponseMs !== null ? `${(diag.meanResponseMs / 1000).toFixed(2)}s` : '—');

  $('feature-results').replaceChildren(...session.perFeature.map(result => {
    const row = document.createElement('tr');
    for (const [column, value] of ['Pattern', result.hits, result.misses, result.falseAlarms, result.correctRejections, `${result.accuracy}%`].entries()) {
      const cell = document.createElement(column ? 'td' : 'th');
      if (!column) cell.scope = 'row';
      cell.textContent = String(value);
      row.append(cell);
    }
    return row;
  }));

  const lureWrap = $('lure-table-wrap');
  const lureBody = $('lure-results');
  if (lureWrap && lureBody) {
    lureWrap.hidden = diag.lureBreakdown.length === 0;
    lureBody.replaceChildren(...diag.lureBreakdown.map(entry => {
      const row = document.createElement('tr');
      for (const [column, value] of [entry.label, entry.total, entry.rejected, entry.falseAlarms, `${entry.resistanceRate}%`].entries()) {
        const cell = document.createElement(column ? 'td' : 'th');
        if (!column) cell.scope = 'row';
        cell.textContent = String(value);
        row.append(cell);
      }
      return row;
    }));
  }

  const nextRule = settings.level < MAX_LEVEL ? safeLevelRule(settings.level + 1) : null;
  setText('summary-suggestion', nextRule
    ? `Next tier: Level ${nextRule.level} (${nextRule.name}) — ${nextRule.summary}`
    : 'You played at the Level 12 apex tier (Pure structural isomorphism). Repeat with fresh structures or increase your N-back distance.');
  $('next-level').hidden = settings.level >= MAX_LEVEL;
  if (nextRule) setText('next-level', `Try Level ${nextRule.level} · ${nextRule.shortName}`);

  const review = $('trial-review');
  review.replaceChildren();
  const details = review.closest('details');
  if (details.open) renderTrialReview();
}

function renderTrialReview() {
  if (phase !== 'summary' || $('trial-review').childElementCount) return;
  const lv = session.settings.level;
  $('trial-review').replaceChildren(...session.history.map(result => {
    const article = document.createElement('article');
    article.className = 'review-trial';
    const heading = document.createElement('h3');
    heading.textContent = `Series ${result.trialIndex + 1} · ${VERDICTS[result.verdicts[0]]}`;
    const terms = document.createElement('p');
    terms.className = 'review-series';
    terms.textContent = `${result.series.terms.map(numberText).join(', ')} …`;
    const diagram = typeof buildXRayDiagram === 'function'
      ? buildXRayDiagram(result.series.terms, lv, result.pattern) : null;
    const rule = document.createElement('p');
    rule.className = 'review-rule';
    rule.textContent = `${safeDescribe(result.pattern)} · Next term: ${numberText(result.series.nextValue)}`;
    const comparison = document.createElement('p');
    comparison.className = 'review-comparison';
    comparison.textContent = result.warmup ? 'Warm-up: no earlier series to compare.'
      : `Compared with series ${result.targetTrialIndex + 1}: ${safeDescribe(result.targetPattern)}. ${result.targets[0] ? 'Complete relational law matches.' : `Non-match (${(result.series.generation?.method || 'different').replace(/-/g, ' ')}).`}`;
    const outcome = document.createElement('p');
    outcome.className = 'review-outcome';
    outcome.textContent = result.responses[0]
      ? `You pressed Pattern after ${(result.responseTimes[0] / 1000).toFixed(1)}s.`
      : 'You left Pattern untouched.';
    if (diagram) article.append(heading, diagram, terms, rule, comparison, outcome);
    else article.append(heading, terms, rule, comparison, outcome);
    return article;
  }));
}

function renderSettingsOverview() {
  const shownSettings = phase === 'summary' ? session.settings : settings;
  const rule = safeLevelRule(shownSettings.level);
  $('settings-overview').hidden = phase === 'ready';
  const countdown = shownSettings.countdownMs ? `${shownSettings.countdownMs / 1000}s countdown` : 'No countdown';
  const feedback = shownSettings.feedback === 'show' ? 'Feedback on' : 'Feedback at the end';
  setText('settings-summary', `Level ${shownSettings.level} (${rule.shortName}) · ${shownSettings.n}-back · ${shownSettings.trialTime / 1000}s/series · ${countdown} · ${shownSettings.numTrials} series · ${feedback} · Key ${shownSettings.keybindings[0].toUpperCase()}`);
  setText('settings-overview-note', phase === 'summary'
    ? `Next session distance is set to ${settings.n}-back. Open settings to adjust.`
    : phase === 'paused' ? 'Your game is paused. Resume to continue, or open settings for a new session.'
    : 'Open settings at any time; the timer pauses automatically.');
}

function syncSoundButton() {
  const btn = $('sound-toggle');
  if (!btn) return;
  btn.textContent = settings.sound ? 'Sound On' : 'Sound Off';
  btn.setAttribute('aria-pressed', String(settings.sound));
}

function render() {
  document.body.dataset.phase = phase;
  document.body.dataset.state = phase === 'ready' ? 'title' : phase === 'summary' ? 'gameover' : phase === 'paused' ? 'paused' : 'playing';
  document.body.dataset.level = String(settings.level);
  document.body.dataset.features = 1;
  $('play-area').hidden = phase === 'summary';
  $('summary-panel').hidden = phase !== 'summary';
  $('setup-panel').hidden = phase !== 'ready';
  $('match-panel').hidden = phase === 'ready';
  $('pause-toggle').disabled = phase === 'ready' || phase === 'summary';
  setText('pause-toggle', phase === 'paused' ? 'Resume' : 'Pause');
  syncSoundButton();
  updateSetupPreview();
  renderSettingsOverview();
  renderMetrics();
  if (phase === 'summary') renderSummary();
  else { renderSeries(); renderBoardState(); }
  renderDock();
  if (!storageAvailable) setText('save-status', 'Progress stays in this tab; saving is unavailable');
}

function respond(index) {
  if (!acceptInput()) return;
  const next = recordResponse(session, index, clock.elapsedMs);
  if (next === session) return;
  session = next;
  const kind = settings.feedback === 'show'
    ? (session.targets[0] ? 'hit' : 'falseAlarm')
    : 'recorded';
  if (typeof playResponseFeedback === 'function') playResponseFeedback(kind);
  if (stage) stage.pulse(kind);
  renderDock();
  save();
}

function readSetup() {
  return sanitizeSettings({
    ...settings,
    level: $('setup-level').value,
    n: $('setup-n').value,
    trialTime: Number($('setup-trial-time').value) * 1000,
    countdownMs: Number($('setup-countdown').value) * 1000,
    numTrials: $('setup-trials').value,
    feedback: $('setup-feedback').value,
    motion: $('setup-motion').value,
    keybindings: [$('setup-key').value],
  });
}

function fillSetup() {
  $('setup-level').value = settings.level;
  $('setup-n').value = settings.n;
  $('setup-trial-time').value = settings.trialTime / 1000;
  $('setup-countdown').value = settings.countdownMs / 1000;
  $('setup-trials').value = settings.numTrials;
  $('setup-feedback').value = settings.feedback;
  $('setup-motion').value = settings.motion;
  $('setup-key').value = settings.keybindings[0].toUpperCase();
  updateSetupPreview();
}

function fillSettings(draft = settings) {
  $('level-select').value = draft.level;
  $('n-select').value = draft.n;
  $('trial-time').value = draft.trialTime / 1000;
  $('countdown-time').value = draft.countdownMs / 1000;
  $('num-trials').value = draft.numTrials;
  $('feedback-select').value = draft.feedback;
  $('motion-select').value = draft.motion;
  $('sound-select').value = draft.sound ? 'on' : 'off';
  $('keybindings').replaceChildren(...draft.keybindings.map((key, index) => {
    const label = document.createElement('label');
    label.textContent = 'Whole pattern';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 1;
    input.pattern = '[A-Za-z0-9]';
    input.required = true;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Pattern response key');
    input.dataset.keybinding = index;
    input.dataset.previous = key.toUpperCase();
    input.value = key.toUpperCase();
    label.append(input);
    return label;
  }));
}

// Event bindings

stage = createLivingStage($('stage-canvas'));
setAudioEnabled(settings.sound);

$('response-dock').addEventListener('pointerdown', event => {
  const button = event.target.closest('[data-feature]');
  if (!button || !event.isPrimary || event.button !== 0 || button.disabled) return;
  respond(Number(button.dataset.feature));
});
$('response-dock').addEventListener('click', event => {
  const button = event.target.closest('[data-feature]');
  if (button && event.detail === 0 && !button.disabled) respond(Number(button.dataset.feature));
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')
      || event.target.closest('input,select,textarea,[contenteditable="true"]')) return;
  const key = event.key.toLowerCase();
  if (key === ' ' && event.target.closest('button')) {
    const matchButton = event.target.closest('[data-feature]');
    if (matchButton) {
      event.preventDefault();
      if (!event.repeat) respond(Number(matchButton.dataset.feature));
    }
    return;
  }
  if (key === ' ' || key === 'escape') {
    event.preventDefault();
    if (event.repeat) return;
    if (key === ' ') togglePlay();
    else if (phase === 'playing') pause();
    else stopSession();
    return;
  }
  if (key === 'p' && (phase === 'playing' || phase === 'paused')) {
    event.preventDefault();
    if (!event.repeat) (phase === 'paused' ? resume() : pause());
    return;
  }
  if (phase !== 'playing') return;
  const feature = settings.keybindings.indexOf(key);
  if (feature >= 0) {
    event.preventDefault();
    if (!event.repeat) respond(feature);
  }
});

$('sound-toggle').addEventListener('click', () => {
  settings = { ...settings, sound: !settings.sound };
  setAudioEnabled(settings.sound);
  if (settings.sound) unlockAudio();
  syncSoundButton();
  if (phase === 'playing' && settings.level === 1 && settings.sound && session?.series?.terms) {
    playSeriesCue(session.series.terms, 1);
  }
  renderSeries();
  save();
});

$('replay-chime').addEventListener('click', () => {
  if (phase === 'playing' && settings.level === 1 && session?.series?.terms) {
    unlockAudio();
    playSeriesCue(session.series.terms, 1);
  }
});

$('play-toggle').addEventListener('click', togglePlay);
$('pause-toggle').addEventListener('click', () => (phase === 'paused' ? resume() : pause()));
$('cover-resume').addEventListener('click', resume);
$('setup-form').addEventListener('submit', event => { event.preventDefault(); startFromSetup(); });
$('setup-form').addEventListener('change', () => {
  if (phase !== 'ready' || !$('setup-form').checkValidity()) return;
  settings = readSetup();
  render(); save();
});
$('setup-key').addEventListener('input', event => {
  if (/^[a-z0-9]$/i.test(event.target.value)) event.target.value = event.target.value.toUpperCase();
});
$('setup-beginner').addEventListener('click', () => {
  if (phase !== 'ready') return;
  settings = sanitizeSettings();
  fillSetup();
  render(); save();
});

function openHelp(showExamples = false) {
  pause('Instructions are closed. Resume when you are ready.');
  renderWorkedExamples($('example-series'), settings.level);
  $('help-dialog').showModal();
  if (showExamples) $('worked-examples').scrollIntoView({ block: 'start', behavior: 'instant' });
}
$('help-open').addEventListener('click', () => openHelp(false));
for (const button of document.querySelectorAll('[data-open-examples]')) {
  button.addEventListener('click', () => openHelp(true));
}

function openSettings() {
  if (phase === 'ready' && $('setup-form').checkValidity()) settings = readSetup();
  pause('Settings are closed. Resume to keep this session and its remaining time.');
  fillSettings();
  setText('settings-start', phase === 'ready' ? 'Start NumberVision' : 'Start a new session');
  setText('settings-change-note', phase === 'ready'
    ? 'Nothing starts until you press Start NumberVision. Close to return to the main screen.'
    : phase === 'summary' ? 'Starting begins a fresh session with these settings. Close to keep viewing your results.'
    : 'Your current game is paused. Starting a new session replaces it. Close to resume with the same time remaining.');
  $('settings-dialog').showModal();
}
for (const button of document.querySelectorAll('[data-open-settings]')) button.addEventListener('click', openSettings);
$('settings-beginner').addEventListener('click', () => fillSettings(sanitizeSettings()));
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click', () => $(button.dataset.close).close());

$('keybindings').addEventListener('input', event => {
  const input = event.target.closest('[data-keybinding]');
  if (!input) return;
  const key = input.value.toUpperCase();
  if (!/^[A-Z0-9]$/.test(key)) return;
  const other = [...document.querySelectorAll('[data-keybinding]')].find(field => field !== input && field.value.toUpperCase() === key);
  if (other) { other.value = input.dataset.previous; other.dataset.previous = other.value; }
  input.value = key;
  input.dataset.previous = key;
});

$('settings-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!$('settings-form').reportValidity()) return;
  const next = sanitizeSettings({
    level: $('level-select').value,
    n: $('n-select').value,
    trialTime: Number($('trial-time').value) * 1000,
    countdownMs: Number($('countdown-time').value) * 1000,
    numTrials: $('num-trials').value,
    feedback: $('feedback-select').value,
    motion: $('motion-select').value,
    sound: $('sound-select').value === 'on',
    keybindings: [...document.querySelectorAll('[data-keybinding]')].map(field => field.value),
  });
  $('settings-dialog').close();
  startSession(next);
});

$('trial-review').closest('details').addEventListener('toggle', event => {
  if (event.target.open) renderTrialReview();
});
$('play-again').addEventListener('click', () => startSession());
$('next-level').addEventListener('click', () => {
  if (settings.level < MAX_LEVEL) startSession({ ...settings, level: settings.level + 1 });
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause('Paused while you were away. Resume with the same time remaining.');
});
window.addEventListener('pagehide', () => {
  pause('Your saved session is paused. Resume with the same time remaining.');
  save();
});

const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  const levelParam = Number(params.get('level')) || settings.level;
  const nParam = Number(params.get('n')) || settings.n;
  settings = sanitizeSettings({ ...settings, level: levelParam, n: nParam, countdownMs: 0 });
  fillSetup();
  startSession(settings);
} else {
  if (!restore()) {
    session = null;
    clock = null;
    phase = 'ready';
  }
  fillSetup();
  render();
  if (phase === 'paused') revealBoard();
  save();
}
