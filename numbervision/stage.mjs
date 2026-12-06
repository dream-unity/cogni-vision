/**
 * NumberVision v5 — 60fps Living Mathematical Stage & X-Ray Structural Visualizer.
 *
 * Non-green Obsidian-Indigo + Warm Amber-Gold + Cobalt-Sky + Coral-Rose palette.
 * - Level 1: Renders concrete countable glowing stepping-stone towers (1–12),
 *   animated hop arcs (+/−/flat), and a smooth hopping light orb so a 5-year-old
 *   sees the step contour directly above and alongside the numerals.
 * - Levels 2–12: Renders a serene, 60fps HiDPI harmonic field behind razor-sharp
 *   tabular numerals (zero digit distortion), pulsing softly with trial time and
 *   emitting subtle ripple feedback on responses.
 * - X-Ray SVG Builder: Produces clear structural diagrams for worked examples
 *   and post-session review (hop curves, 2nd-order difference tiers, ternary arcs,
 *   odd/even split rails, IF/ELSE state badges, and cross-stream causal arrows).
 */

import { fmtNum, signed } from './relational-core.mjs?v=nv5';

const PALETTE = Object.freeze({
  bgTop: '#141c33',
  bgBottom: '#0b0f1c',
  grid: 'rgba(122, 166, 255, 0.07)',
  amber: '#f4b94b',
  amberSoft: 'rgba(244, 185, 75, 0.24)',
  amberGlow: 'rgba(244, 185, 75, 0.55)',
  sky: '#64a8ff',
  skySoft: 'rgba(100, 168, 255, 0.24)',
  violet: '#a78bfa',
  violetSoft: 'rgba(167, 139, 250, 0.22)',
  coral: '#f27c6a',
  coralSoft: 'rgba(242, 124, 106, 0.26)',
  ivory: '#f4f1ea',
  muted: '#9ca8c9',
  rail: 'rgba(140, 160, 210, 0.20)',
});

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export function createLivingStage(canvas) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    return {
      update() {},
      pulse() {},
      destroy() {},
    };
  }

  const ctx = canvas.getContext('2d');
  let rafId = 0;
  let width = 640;
  let height = 320;
  let dpr = 1;
  let state = {
    phase: 'ready',
    level: 1,
    terms: null,
    motion: 'living',
    progress: 1,
    seriesStartMs: 0,
    ripple: null, // { t0, color }
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.round(rect.width);
    height = Math.round(rect.height);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    resizeObserver.observe(canvas);
  }
  resize();

  function roundRect(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawBackdrop(now, effectiveMotion) {
    const grad = ctx.createRadialGradient(width * 0.5, height * 0.14, 12, width * 0.5, height * 0.55, Math.max(width, height) * 0.78);
    grad.addColorStop(0, PALETTE.bgTop);
    grad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle architectural grid
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    const step = 36;
    ctx.beginPath();
    for (let x = (width % step) / 2; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = (height % step) / 2; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    // Subtle living harmonic ribbon (disabled in flat mode)
    if (effectiveMotion !== 'flat') {
      const t = now * (effectiveMotion === 'calm' ? 0.00045 : 0.0012);
      const amp = effectiveMotion === 'calm' ? 7 : 14;
      ctx.save();
      ctx.beginPath();
      for (let x = 0; x <= width; x += 12) {
        const norm = x / width;
        const y = height * 0.52
          + Math.sin(norm * Math.PI * 3 + t) * amp
          + Math.cos(norm * Math.PI * 5 - t * 0.7) * (amp * 0.4);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(100, 168, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      for (let x = 0; x <= width; x += 12) {
        const norm = x / width;
        const y = height * 0.54
          + Math.cos(norm * Math.PI * 2.5 - t * 0.85) * (amp * 0.85);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(244, 185, 75, 0.10)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }

    // Response feedback ripple
    if (state.ripple && effectiveMotion !== 'flat') {
      const age = (now - state.ripple.t0) / 680;
      if (age >= 0 && age <= 1) {
        const eased = 1 - (1 - age) * (1 - age);
        const radius = 24 + eased * Math.min(width, height) * 0.62;
        ctx.save();
        ctx.strokeStyle = state.ripple.color;
        ctx.globalAlpha = (1 - age) * 0.55;
        ctx.lineWidth = 2.5 * (1 - age * 0.5);
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawLevel1Towers(now, effectiveMotion) {
    const terms = state.terms;
    if (!Array.isArray(terms) || terms.length !== 5) return;

    const spacer = canvas.parentElement?.querySelector('#level1-stage-spacer');
    const spacerRect = spacer ? spacer.getBoundingClientRect() : null;
    const canvasRect = canvas.getBoundingClientRect();
    const skylineBottom = spacerRect && spacerRect.height > 60
      ? Math.round(spacerRect.bottom - canvasRect.top - 4)
      : Math.round(height * 0.56);

    const padX = Math.max(18, width * 0.06);
    const usableW = width - padX * 2;
    const colSpacing = usableW / 5;
    const baseY = Math.max(120, Math.min(height - 110, skylineBottom));
    const topMargin = 38;
    const maxTowerH = Math.max(82, baseY - topMargin);
    const maxUnits = 12;
    const unitPitch = maxTowerH / maxUnits;
    const blockH = Math.max(4, unitPitch - 2.8);
    const towerW = Math.min(58, Math.max(24, colSpacing * 0.52));

    const elapsed = Math.max(0, now - state.seriesStartMs);
    const centers = [];

    // Soft reference floor line cleanly separating towers from the number tiles below
    ctx.strokeStyle = 'rgba(242, 184, 75, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(padX * 0.5, baseY + 2);
    ctx.lineTo(width - padX * 0.5, baseY + 2);
    ctx.stroke();

    // Draw each countable stepping-stone tower (1–12 blocks)
    for (let i = 0; i < 5; i += 1) {
      const val = Math.max(1, Math.min(12, terms[i]));
      const cx = padX + colSpacing * (i + 0.5);
      const reveal = effectiveMotion === 'flat'
        ? 1
        : Math.min(1, Math.max(0, (elapsed - i * 100) / 240));
      const easedReveal = 1 - (1 - reveal) ** 3;
      const topY = baseY - val * unitPitch * easedReveal;
      centers.push({ cx, topY, val, reveal: easedReveal });

      // Ghost silhouette column behind the tower for height reference
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      roundRect(cx - towerW / 2, baseY - maxTowerH, towerW, maxTowerH, 8);
      ctx.fill();

      // Countable glowing blocks (grouped visually in 5s: 1–5 amber, 6–10 sky, 11–12 violet)
      for (let u = 0; u < val; u += 1) {
        const by = baseY - (u + 1) * unitPitch * easedReveal + 1.2;
        const isTop = u === val - 1;
        const groupColor = u < 5 ? PALETTE.amber : u < 10 ? PALETTE.sky : PALETTE.violet;
        ctx.fillStyle = groupColor;
        ctx.globalAlpha = isTop ? 0.96 : 0.72 + (u / 12) * 0.2;
        roundRect(cx - towerW / 2, by, towerW, blockH, 3.5);
        ctx.fill();

        if (isTop) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          roundRect(cx - towerW / 2 + 4, by + 1, towerW - 8, Math.max(1.5, blockH * 0.25), 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Crisp numeral label floating cleanly above the tower
      ctx.fillStyle = PALETTE.ivory;
      ctx.font = `700 ${Math.round(Math.min(22, Math.max(16, width * 0.03)))}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(val), cx, Math.max(24, topY - 7));
    }

    // Draw animated hop arcs connecting tower-top to tower-top
    for (let i = 0; i < 4; i += 1) {
      const a = centers[i];
      const b = centers[i + 1];
      const diff = b.val - a.val;
      const arcColor = diff > 0 ? PALETTE.amber : diff < 0 ? PALETTE.sky : PALETTE.ivory;
      const midX = (a.cx + b.cx) / 2;
      const peakLift = diff === 0 ? 18 : 26 + Math.abs(diff) * 3.5;
      const ctrlY = Math.min(a.topY, b.topY) - peakLift;

      ctx.save();
      ctx.strokeStyle = arcColor;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.2;
      if (diff === 0) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(a.cx, a.topY - 2);
      ctx.quadraticCurveTo(midX, ctrlY, b.cx, b.topY - 2);
      ctx.stroke();
      ctx.restore();
    }

    // Animated hopping spark gliding smoothly along the 4 hops in living mode
    if (effectiveMotion === 'living' && elapsed > 280) {
      const cycleDuration = 3400;
      const cyclePos = ((elapsed - 280) % cycleDuration) / cycleDuration;
      const segFloat = cyclePos * 4;
      const seg = Math.min(3, Math.floor(segFloat));
      const t = segFloat - seg;
      const a = centers[seg];
      const b = centers[seg + 1];
      const diff = b.val - a.val;
      const midX = (a.cx + b.cx) / 2;
      const ctrlY = Math.min(a.topY, b.topY) - (diff === 0 ? 18 : 26 + Math.abs(diff) * 3.5);
      const omt = 1 - t;
      const px = omt * omt * a.cx + 2 * omt * t * midX + t * t * b.cx;
      const py = omt * omt * (a.topY - 2) + 2 * omt * t * ctrlY + t * t * (b.topY - 2);

      const glow = ctx.createRadialGradient(px, py, 1, px, py, 14);
      glow.addColorStop(0, PALETTE.ivory);
      glow.addColorStop(0.4, diff < 0 ? PALETTE.sky : PALETTE.amber);
      glow.addColorStop(1, 'rgba(244, 185, 75, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHigherLevelField(now, effectiveMotion) {
    if (effectiveMotion === 'flat') return;
    const t = now * (effectiveMotion === 'calm' ? 0.0005 : 0.0014);
    const terms = Array.isArray(state.terms) ? state.terms : [];
    const count = Math.max(5, terms.length);

    // Subtle synchronized harmonic constellation along the lower stage margin
    const baseY = height - 22;
    const padX = Math.max(32, width * 0.08);
    const span = width - padX * 2;
    ctx.save();
    for (let i = 0; i < count; i += 1) {
      const x = padX + (count > 1 ? (i / (count - 1)) * span : span / 2);
      const isDual = state.level === 8 || state.level === 10 || state.level === 11 || state.level === 12;
      const laneOffset = isDual ? (i % 2 === 0 ? -5 : 5) : 0;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 - i * 0.65);
      const y = baseY + laneOffset;
      const dotColor = isDual && i % 2 === 1 ? PALETTE.sky : PALETTE.amber;
      ctx.fillStyle = dotColor;
      ctx.globalAlpha = 0.22 + pulse * 0.45;
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + pulse * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(now) {
    resize();
    ctx.save();
    ctx.scale(dpr, dpr);
    const effectiveMotion = prefersReducedMotion() ? 'flat' : state.motion;
    drawBackdrop(now, effectiveMotion);
    if (state.phase === 'playing' && Array.isArray(state.terms)) {
      if (state.level === 1) drawLevel1Towers(now, effectiveMotion);
      else drawHigherLevelField(now, effectiveMotion);
    }
    ctx.restore();
  }

  function tick(now) {
    draw(now);
    const effectiveMotion = prefersReducedMotion() ? 'flat' : state.motion;
    if (effectiveMotion !== 'flat' && (state.phase === 'playing' || state.phase === 'countdown')) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function ensureLoop() {
    const effectiveMotion = prefersReducedMotion() ? 'flat' : state.motion;
    if (effectiveMotion !== 'flat' && (state.phase === 'playing' || state.phase === 'countdown')) {
      if (!rafId) rafId = requestAnimationFrame(tick);
    } else {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      draw(performance.now());
    }
  }

  return {
    update(nextState) {
      const termsChanged = nextState.terms !== state.terms;
      state = { ...state, ...nextState };
      if (termsChanged) state.seriesStartMs = performance.now();
      ensureLoop();
    },
    pulse(kind) {
      const color = kind === 'hit' ? PALETTE.amber
        : kind === 'falseAlarm' ? PALETTE.coral
        : PALETTE.sky;
      state.ripple = { t0: performance.now(), color };
      draw(performance.now());
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      if (resizeObserver) resizeObserver.disconnect();
    },
  };
}

// ============================================================================
// X-Ray Structural SVG Diagram Builder (for Worked Examples & Trial Review)
// ============================================================================

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text !== null) el.textContent = String(text);
  return el;
}

const PHASE_COLORS = ['#f4b94b', '#64a8ff', '#a78bfa', '#f27c6a'];

/**
 * Builds an inline SVG structural X-ray illuminating the hidden law of any
 * NumberVision series (Levels 1–12).
 */
export function buildXRayDiagram(terms, level, pattern) {
  const w = 440;
  const isSplit = level === 8 || level === 10 || level === 11
    || (level === 12 && pattern && pattern.subtype !== 'cycle-iso');
  const h = level === 1 ? 112 : isSplit ? 124 : level === 6 ? 116 : 96;

  const svg = svgEl('svg', {
    class: 'xray-svg',
    viewBox: `0 0 ${w} ${h}`,
    role: 'img',
    'aria-label': `Structural X-ray diagram for level ${level} series`,
  });

  if (!Array.isArray(terms) || !terms.length) return svg;

  // Level 1: Mini stepping-stone skyline + hop arcs
  if (level === 1) {
    const padX = 36;
    const stepX = (w - padX * 2) / 4;
    const baseY = 92;
    const scaleY = 4.6;
    const pts = terms.map((v, i) => ({ x: padX + i * stepX, y: baseY - v * scaleY, v }));

    svg.append(svgEl('line', { x1: 18, y1: baseY + 2, x2: w - 18, y2: baseY + 2, stroke: 'rgba(156,168,201,0.28)', 'stroke-width': 1 }));

    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i];
      const barH = Math.max(5, p.v * scaleY);
      svg.append(svgEl('rect', {
        x: p.x - 13, y: baseY - barH, width: 26, height: barH, rx: 4,
        fill: p.v > 5 ? 'rgba(100,168,255,0.28)' : 'rgba(244,185,75,0.28)',
        stroke: p.v > 5 ? '#64a8ff' : '#f4b94b', 'stroke-width': 1.2,
      }));
      svg.append(svgEl('text', {
        x: p.x, y: baseY - barH - 6, 'text-anchor': 'middle',
        fill: '#f4f1ea', 'font-size': 12, 'font-weight': 700,
      }, String(p.v)));
    }
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const d = b.v - a.v;
      const mx = (a.x + b.x) / 2;
      const cy = Math.min(a.y, b.y) - 18;
      const col = d > 0 ? '#f4b94b' : d < 0 ? '#64a8ff' : '#cbd5e1';
      svg.append(svgEl('path', {
        d: `M ${a.x} ${a.y} Q ${mx} ${cy} ${b.x} ${b.y}`,
        fill: 'none', stroke: col, 'stroke-width': 1.6,
        ...(d === 0 ? { 'stroke-dasharray': '3 3' } : {}),
      }));
      svg.append(svgEl('text', {
        x: mx, y: Math.max(12, cy + 4), 'text-anchor': 'middle',
        fill: col, 'font-size': 10, 'font-weight': 600,
      }, d === 0 ? '0' : signed(d)));
    }
    return svg;
  }

  // Dual-rail X-ray (Levels 8, 10, 11, 12 dual/coupled)
  if (isSplit) {
    const a = terms.filter((_, i) => i % 2 === 0);
    const b = terms.filter((_, i) => i % 2 === 1);
    const padX = 52;
    const stepX = (w - padX - 24) / Math.max(1, a.length - 1);
    const yA = 34;
    const yB = 92;

    svg.append(svgEl('text', { x: 10, y: yA + 4, fill: '#f4b94b', 'font-size': 10, 'font-weight': 700 }, 'A'));
    svg.append(svgEl('text', { x: 10, y: yB + 4, fill: '#64a8ff', 'font-size': 10, 'font-weight': 700 }, 'B'));
    svg.append(svgEl('line', { x1: padX, y1: yA, x2: w - 24, y2: yA, stroke: 'rgba(244,185,75,0.28)', 'stroke-width': 1.5 }));
    svg.append(svgEl('line', { x1: padX, y1: yB, x2: w - 24, y2: yB, stroke: 'rgba(100,168,255,0.28)', 'stroke-width': 1.5 }));

    const isBtoA = pattern?.topology === 'b-to-a' || pattern?.subtype === 'b-to-a-iso';
    const isAtoB = pattern?.topology === 'a-to-b' || pattern?.subtype === 'a-to-b-iso' || pattern?.subtype === 'a-gates-b';
    const isMutual = pattern?.topology === 'mutual' || pattern?.subtype === 'mutual-iso';

    for (let i = 0; i < a.length - 1; i += 1) {
      const x1 = padX + i * stepX;
      const x2 = padX + (i + 1) * stepX;
      if (isBtoA || isMutual) {
        svg.append(svgEl('path', {
          d: `M ${x1 + 6} ${yB - 12} Q ${(x1 + x2) / 2} ${(yA + yB) / 2} ${x2 - 6} ${yA + 12}`,
          fill: 'none', stroke: '#f27c6a', 'stroke-width': 1.3, 'stroke-dasharray': '3 2',
        }));
      }
      if (isAtoB || isMutual) {
        svg.append(svgEl('path', {
          d: `M ${x1 + 6} ${yA + 12} Q ${(x1 + x2) / 2} ${(yA + yB) / 2} ${x2 - 6} ${yB - 12}`,
          fill: 'none', stroke: '#a78bfa', 'stroke-width': 1.3, 'stroke-dasharray': '3 2',
        }));
      }
    }

    a.forEach((v, i) => {
      const cx = padX + i * stepX;
      svg.append(svgEl('rect', { x: cx - 20, y: yA - 12, width: 40, height: 24, rx: 6, fill: '#17203a', stroke: '#f4b94b', 'stroke-width': 1.2 }));
      svg.append(svgEl('text', { x: cx, y: yA + 4, 'text-anchor': 'middle', fill: '#f4f1ea', 'font-size': 11, 'font-weight': 650 }, fmtNum(v)));
    });
    b.forEach((v, i) => {
      const cx = padX + i * stepX;
      svg.append(svgEl('rect', { x: cx - 20, y: yB - 12, width: 40, height: 24, rx: 6, fill: '#17203a', stroke: '#64a8ff', 'stroke-width': 1.2 }));
      svg.append(svgEl('text', { x: cx, y: yB + 4, 'text-anchor': 'middle', fill: '#f4f1ea', 'font-size': 11, 'font-weight': 650 }, fmtNum(v)));
    });
    return svg;
  }

  // Level 6: 2-tier 1st-order & 2nd-order difference pyramid
  if (level === 6) {
    const padX = 34;
    const stepX = (w - padX * 2) / (terms.length - 1);
    const y0 = 28;
    const y1 = 68;
    const y2 = 102;
    const diffs = terms.slice(0, -1).map((v, i) => terms[i + 1] - v);
    terms.forEach((v, i) => {
      const cx = padX + i * stepX;
      svg.append(svgEl('rect', { x: cx - 21, y: y0 - 12, width: 42, height: 24, rx: 6, fill: '#17203a', stroke: 'rgba(156,168,201,0.4)', 'stroke-width': 1 }));
      svg.append(svgEl('text', { x: cx, y: y0 + 4, 'text-anchor': 'middle', fill: '#f4f1ea', 'font-size': 11, 'font-weight': 650 }, fmtNum(v)));
    });
    diffs.forEach((d, i) => {
      const cx = padX + (i + 0.5) * stepX;
      svg.append(svgEl('text', { x: cx, y: y1, 'text-anchor': 'middle', fill: '#f4b94b', 'font-size': 11, 'font-weight': 650 }, signed(d)));
    });
    for (let i = 0; i < diffs.length - 1; i += 1) {
      const x1 = padX + (i + 0.5) * stepX + 12;
      const x2 = padX + (i + 1.5) * stepX - 12;
      const mx = (x1 + x2) / 2;
      svg.append(svgEl('path', {
        d: `M ${x1} ${y1 + 6} Q ${mx} ${y2 - 4} ${x2} ${y1 + 6}`,
        fill: 'none', stroke: '#64a8ff', 'stroke-width': 1.25,
      }));
      const dd = diffs[i + 1] - diffs[i];
      const lbl = pattern?.subtype === 'drift' || pattern?.subtype === 'alt-drift' ? signed(dd) : '→';
      svg.append(svgEl('text', { x: mx, y: y2 + 4, 'text-anchor': 'middle', fill: '#64a8ff', 'font-size': 10, 'font-weight': 600 }, lbl));
    }
    return svg;
  }

  // Linear arc X-ray (Levels 2–5, 7, 9, 12 cycle-iso)
  const padX = 28;
  const stepX = (w - padX * 2) / Math.max(1, terms.length - 1);
  const y = 56;
  const boxW = Math.min(44, Math.max(30, stepX - 6));

  for (let i = 0; i < terms.length - 1; i += 1) {
    const x1 = padX + i * stepX;
    const x2 = padX + (i + 1) * stepX;
    const mx = (x1 + x2) / 2;
    let col = PHASE_COLORS[i % Math.max(1, pattern?.operations?.length || pattern?.steps?.length || pattern?.tokens?.length || 2)];
    let tag = '';
    if (level === 2 && pattern?.steps) tag = signed(pattern.steps[i % 2]);
    else if (level <= 5 && pattern?.operations) {
      const op = pattern.operations[i % pattern.operations.length];
      tag = op.kind === 'add' ? signed(op.value) : `${op.kind === 'multiply' ? '×' : '÷'}${op.value}`;
    } else if (level === 9 && pattern) {
      const condA = pattern.gate === 'sign' ? terms[i] >= 0
        : pattern.gate === 'mod3' ? Math.abs(terms[i]) % 3 === 0
        : Math.abs(terms[i]) % 2 === 0;
      col = condA ? '#f4b94b' : '#64a8ff';
      tag = pattern.gate === 'sign' ? (condA ? '≥0' : '<0')
        : pattern.gate === 'mod3' ? (condA ? '÷3' : '≠')
        : (condA ? 'E' : 'O');
    } else if (level === 7) {
      col = '#a78bfa';
    }
    svg.append(svgEl('path', {
      d: `M ${x1} ${y - 13} Q ${mx} ${y - 34} ${x2} ${y - 13}`,
      fill: 'none', stroke: col, 'stroke-width': 1.35,
    }));
    if (tag) {
      svg.append(svgEl('text', { x: mx, y: y - 34, 'text-anchor': 'middle', fill: col, 'font-size': 9.5, 'font-weight': 650 }, tag));
    }
  }

  terms.forEach((v, i) => {
    const cx = padX + i * stepX;
    svg.append(svgEl('rect', {
      x: cx - boxW / 2, y: y - 12, width: boxW, height: 24, rx: 6,
      fill: '#17203a', stroke: 'rgba(156,168,201,0.38)', 'stroke-width': 1,
    }));
    svg.append(svgEl('text', {
      x: cx, y: y + 4, 'text-anchor': 'middle', fill: '#f4f1ea',
      'font-size': boxW < 36 ? 9.5 : 11, 'font-weight': 650,
    }, fmtNum(v)));
  });

  return svg;
}
