/**
 * NumberVision v5 — Procedural Harmonic Web Audio Synthesizer.
 *
 * Pure Web Audio API (zero external audio files). Maps Level 1 stepping-stone
 * heights (1–12) to a warm major/pentatonic marimba scale so young learners
 * literally hear the step contour, and provides gentle, non-fatiguing feedback
 * tones for hits, misses, countdowns, and session completion.
 */

let ctx = null;
let enabled = true;
let scheduledTimers = [];

// 12-note friendly diatonic-warm scale from C4 (1) to G5 (12)
const STEP_FREQS = [
  261.63, // 1: C4
  293.66, // 2: D4
  329.63, // 3: E4
  349.23, // 4: F4
  392.00, // 5: G4
  440.00, // 6: A4
  493.88, // 7: B4
  523.25, // 8: C5
  587.33, // 9: D5
  659.25, // 10: E5
  698.46, // 11: F5
  783.99, // 12: G5
];

function ensureContext() {
  if (!enabled || typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  const canActivate = typeof navigator === 'undefined'
    || !navigator.userActivation
    || navigator.userActivation.hasBeenActive;
  if (!ctx) {
    if (!canActivate) return null;
    try { ctx = new AudioCtx(); } catch { return null; }
  }
  if (ctx.state === 'suspended') {
    if (!canActivate) return null;
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function setAudioEnabled(next) {
  enabled = Boolean(next);
  if (!enabled) stopAudio();
}

export function isAudioEnabled() {
  return enabled;
}

export function unlockAudio() {
  ensureContext();
}

export function stopAudio() {
  for (const id of scheduledTimers) clearTimeout(id);
  scheduledTimers = [];
}

function playTone(freq, {
  duration = 0.22,
  gain = 0.08,
  type = 'triangle',
  delay = 0,
  attack = 0.012,
  detune = 0,
} = {}) {
  const audio = ensureContext();
  if (!audio) return;
  try {
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (detune) osc.detune.setValueAtTime(detune, start);

    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.linearRampToValueAtTime(gain, start + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Ignore Web Audio errors when autoplay is blocked
  }
}

/** Play a soft stepping-stone melody for Level 1 (1–12), or a subtle arrival chime for L2–L12. */
export function playSeriesCue(terms, level) {
  stopAudio();
  if (!enabled || !Array.isArray(terms) || !terms.length) return;

  if (level === 1) {
    terms.forEach((value, idx) => {
      const clamped = Math.max(1, Math.min(12, Math.round(value)));
      const freq = STEP_FREQS[clamped - 1];
      const timer = setTimeout(() => {
        playTone(freq, { duration: 0.26, gain: 0.09, type: 'sine' });
        playTone(freq * 2, { duration: 0.14, gain: 0.022, type: 'triangle' });
      }, idx * 145);
      scheduledTimers.push(timer);
    });
  } else {
    // Crisp, unobtrusive harmonic pulse on series arrival
    playTone(392.0, { duration: 0.16, gain: 0.04, type: 'sine' });
    playTone(587.33, { duration: 0.18, gain: 0.022, type: 'triangle', delay: 0.03 });
  }
}

export function playCountdownTick(remainingSec) {
  if (!enabled) return;
  const freq = remainingSec <= 1 ? 659.25 : 440;
  playTone(freq, { duration: 0.11, gain: 0.055, type: 'sine' });
}

export function playResponseFeedback(kind) {
  if (!enabled) return;
  if (kind === 'hit') {
    playTone(523.25, { duration: 0.16, gain: 0.08, type: 'triangle' });
    playTone(783.99, { duration: 0.26, gain: 0.085, type: 'sine', delay: 0.075 });
  } else if (kind === 'falseAlarm') {
    playTone(233.08, { duration: 0.18, gain: 0.07, type: 'triangle' });
    playTone(207.65, { duration: 0.22, gain: 0.06, type: 'sine', delay: 0.06 });
  } else {
    // Neutral click when feedback is hidden during play
    playTone(493.88, { duration: 0.09, gain: 0.05, type: 'sine' });
  }
}

export function playSessionComplete(accuracy) {
  if (!enabled) return;
  const notes = accuracy >= 75
    ? [523.25, 659.25, 783.99, 1046.5]
    : [440, 523.25, 659.25];
  notes.forEach((freq, idx) => {
    playTone(freq, { duration: 0.3, gain: 0.07, type: 'triangle', delay: idx * 0.09 });
  });
}
