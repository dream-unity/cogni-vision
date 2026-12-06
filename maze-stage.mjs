/**
 * MazeVision v6 — 60fps HiDPI 3D Extruded Morphing Manifold Canvas Engine.
 *
 * Area-free, pure living strategic topology:
 *  - ZERO dashed area/zone boxes
 *  - Depth-sorted 3D extruded luminous walls rising vertically off 16 morphing manifolds
 *  - Functional mechanic-coupled 3D manifold elevation (domed wells, depressed drains,
 *    portal funnels, and rhythmic tide-gate elevation pulses)
 *  - Concrete age-5 Level 1 iconography (friendly Explorer Orb with hop bounce, Golden Key,
 *    Color Lock Door, dancing layered Flame Ember, Star Shortcut, Rainbow Star Beacon)
 *  - Articulated iris Tide Gates, liquid-light Corridor Currents, double-helix 3D Bezier
 *    Warp Portals, full-board Polarity Prism chromatic tint waves, Dual-Agent sinusoidal
 *    harmonic tether, and articulated Sentinel drone with laser lock beam
 *  - 360-particle Zero-GC pool + spring-damped Orb hop + micro-trauma camera recoil
 */

import {
  getWorld, projectManifoldPoint, drawWorldBackdrop, buildMechanicElevationField,
} from './maze-worlds.mjs?v=cv8';

const TAU = Math.PI * 2;
const PARTICLE_POOL_SIZE = 360;

function cellToUV(cell, size) {
  const col = cell % size;
  const row = Math.floor(cell / size);
  const u = ((col + 0.5) / size) * 2 - 1;
  const v = ((row + 0.5) / size) * 2 - 1;
  return [u, v];
}

function cornerToUV(gx, gy, size) {
  return [(gx / size) * 2 - 1, (gy / size) * 2 - 1];
}

function drawStar(ctx, cx, cy, outerR, innerR, points = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export class MazeStage {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.mini = Boolean(options.mini);
    this.maze = null;
    this.playState = null;
    this.route = [];
    this.partnerRoute = [];
    this.demoPath = null;
    this.demoPartnerPath = null;
    this.phase = 'ready';
    this.morphMode = 'living';
    this.level = 1;

    this.width = this.mini ? 220 : 520;
    this.height = this.mini ? 220 : 520;
    this.dpr = 1;
    this.rafId = 0;
    this.time = 0;
    this.lastFrame = 0;
    this.running = false;

    this.avatarUV = null;
    this.partnerUV = null;
    this.sentinelUV = null;
    this.lastMazeRef = null;

    // Tactile kinesthetics: spring hop + inter-trial 3D manifold morph + trauma recoil + ripples
    this.hopAge = 1;
    this.transitionAge = 1;
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.ripples = [];
    this.prismWave = null;
    this.hitFlash = null;

    // Zero-GC fixed particle pool (360 sparks)
    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      alive: false, u: 0, v: 0, vu: 0, vv: 0, z: 0, vz: 0, life: 0, maxLife: 1, size: 2, color: '#38bdf8',
    }));
    this.particleCursor = 0;

    // Cached projected cell centers for inverse screenToCell hit-testing
    this.projectedCells = [];

    this.reducedMotion = typeof window !== 'undefined'
      && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    this.resize();
  }

  getMotionScale() {
    if (this.reducedMotion || this.morphMode === 'flat') return 0;
    if (this.morphMode === 'calm') return 0.42;
    return this.mini ? 0.65 : 1;
  }

  getViewport() {
    const pad = Math.min(this.width, this.height) * (this.mini ? 0.1 : 0.115);
    const half = Math.max(36, (Math.min(this.width, this.height) * 0.5) - pad);
    let ox = 0;
    let oy = 0;
    if (this.shakeTime > 0 && !this.reducedMotion) {
      ox = Math.sin(this.time * 68) * this.shakeAmp;
      oy = Math.cos(this.time * 54) * this.shakeAmp * 0.7;
    }
    return { cx: this.width * 0.5 + ox, cy: this.height * 0.5 + oy, half };
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const minDim = this.mini ? 150 : 240;
    const fallback = this.mini ? 220 : 520;
    const cssW = Math.max(minDim, Math.round(rect.width || this.canvas.clientWidth || fallback));
    const cssH = Math.max(minDim, Math.round(rect.height || this.canvas.clientHeight || fallback));
    const dpr = Math.min(2, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1);
    if (cssW === this.width && cssH === this.height && dpr === this.dpr) return;
    this.width = cssW;
    this.height = cssH;
    this.dpr = dpr;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
  }

  setState({
    maze = null, playState = null, route = [], partnerRoute = [],
    demoPath = null, demoPartnerPath = null,
    phase = 'ready', morphMode = 'living', level = 1,
  } = {}) {
    this.maze = maze;
    this.playState = playState;
    this.route = route || [];
    this.partnerRoute = partnerRoute || [];
    this.demoPath = demoPath || null;
    this.demoPartnerPath = demoPartnerPath || null;
    this.phase = phase;
    this.morphMode = morphMode || 'living';
    this.level = level || maze?.level || 1;

    if (maze !== this.lastMazeRef) {
      const hadPrev = Boolean(this.lastMazeRef);
      this.lastMazeRef = maze;
      this.ripples.length = 0;
      this.prismWave = null;
      this.hopAge = 1;
      // Trigger silky inter-trial 3D manifold morph wave when switching worlds!
      this.transitionAge = (!this.mini && !this.reducedMotion && hadPrev) ? 0 : 1;
      if (maze) {
        const [su, sv] = cellToUV(maze.start, maze.size);
        this.avatarUV = [su, sv];
        this.partnerUV = maze.mechanics?.partner ? cellToUV(maze.mechanics.partner.start, maze.size) : null;
        this.sentinelUV = maze.mechanics?.sentinel?.rail?.length ? cellToUV(maze.mechanics.sentinel.rail[0], maze.size) : null;
        this.spawnRipple(0, 0, hadPrev ? 1.35 : 0.9, '#38bdf8');
        this.spawnRipple(su, sv, 0.9, '#fbbf24');
      } else {
        this.avatarUV = null;
        this.partnerUV = null;
        this.sentinelUV = null;
      }
      if (this.ctx) this.renderFrame();
    }
  }

  spawnRipple(u, v, strength = 1, color = '#fbbf24') {
    this.ripples.push({ u, v, birth: this.time, strength, color });
    if (this.ripples.length > 9) this.ripples.shift();
  }

  spawnBurst(u, v, color, count = 16, speed = 0.65) {
    for (let i = 0; i < count; i += 1) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const a = (i / count) * TAU + (Math.random() - 0.5) * 0.42;
      const spd = speed * (0.35 + Math.random() * 0.85);
      p.alive = true;
      p.u = u;
      p.v = v;
      p.vu = Math.cos(a) * spd;
      p.vv = Math.sin(a) * spd;
      p.z = 0.04;
      p.vz = 0.22 + Math.random() * 0.34;
      p.life = 0;
      p.maxLife = 0.42 + Math.random() * 0.44;
      p.size = 2 + Math.random() * 2.9;
      p.color = color;
    }
  }

  triggerEvent(kind, cell = null) {
    if (!this.maze) return;
    const targetCell = Number.isInteger(cell) ? cell : (this.playState?.cell ?? this.maze.start);
    const [u, v] = cellToUV(targetCell, this.maze.size);
    if (kind === 'step') {
      this.hopAge = 0;
      this.spawnRipple(u, v, 0.45, '#fbbf24');
      this.spawnBurst(u, v, '#fde68a', 7, 0.36);
    } else if (kind === 'blocked') {
      this.shakeTime = 0.16;
      this.shakeAmp = 4.2;
      this.spawnRipple(u, v, 0.5, '#fb7185');
      this.spawnBurst(u, v, '#fb7185', 10, 0.42);
    } else if (kind === 'switch') {
      this.hopAge = 0;
      this.spawnRipple(u, v, 1.2, '#34d399');
      this.spawnBurst(u, v, '#4ade80', 26, 0.78);
    } else if (kind === 'warp') {
      this.hopAge = 0;
      this.shakeTime = 0.18;
      this.shakeAmp = 3.2;
      this.spawnRipple(u, v, 1.35, '#e879f9');
      this.spawnBurst(u, v, '#f0abfc', 32, 0.92);
    } else if (kind === 'prism') {
      this.hopAge = 0;
      this.shakeTime = 0.2;
      this.shakeAmp = 3.8;
      const col = this.playState?.polarity === 1 ? '#fbbf24' : '#2dd4bf';
      this.spawnRipple(u, v, 1.45, col);
      this.prismWave = { u, v, birth: this.time, polarity: this.playState?.polarity ?? 0 };
      this.spawnBurst(u, v, col, 34, 0.9);
    } else if (kind === 'energy') {
      this.hopAge = 0;
      this.spawnRipple(u, v, 0.85, '#ffd166');
      this.spawnBurst(u, v, '#fde047', 20, 0.65);
    } else if (kind === 'drain') {
      this.shakeTime = 0.18;
      this.shakeAmp = 3.5;
      this.spawnRipple(u, v, 0.95, '#e879f9');
      this.spawnBurst(u, v, '#c084fc', 20, 0.58);
    } else if (kind === 'goal') {
      this.hopAge = 0;
      this.spawnRipple(u, v, 1.5, '#ffd166');
      this.spawnBurst(u, v, '#ffd166', 40, 1.0);
      this.spawnBurst(u, v, '#34d399', 28, 0.82);
    } else if (kind === 'hit') {
      this.hitFlash = { birth: this.time, color: '#34d399' };
    } else if (kind === 'false') {
      this.hitFlash = { birth: this.time, color: '#fb7185' };
      this.shakeTime = 0.16;
      this.shakeAmp = 4.0;
    }
  }

  screenToCell(clientX, clientY) {
    if (!this.canvas || !this.maze || !this.projectedCells.length) return null;
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let bestCell = null;
    let bestDist = Infinity;
    const maxRadius = (Math.min(this.width, this.height) / this.maze.size) * 0.72;
    for (let i = 0; i < this.projectedCells.length; i += 1) {
      const entry = this.projectedCells[i];
      const d = Math.hypot(entry.x - x, entry.y - y);
      if (d < bestDist && d <= maxRadius) {
        bestDist = d;
        bestCell = entry.cell;
      }
    }
    return bestCell;
  }

  start() {
    if (this.running || !this.ctx) return;
    this.running = true;
    this.lastFrame = performance.now();
    const tick = now => {
      if (!this.running) return;
      if (this.mini && (now - this.lastFrame) < 33) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.time += dt;
      this.updateSimulation(dt);
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  destroy() {
    this.stop();
  }

  updateSimulation(dt) {
    const lerpRate = Math.min(1, dt * 17);
    this.hopAge = Math.min(1, this.hopAge + dt * 4.8);
    if (this.transitionAge < 1) {
      this.transitionAge = Math.min(1, this.transitionAge + dt * 2.25);
    }
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      this.shakeAmp *= Math.pow(0.04, dt);
    }

    if (this.maze && this.playState) {
      const [tu, tv] = cellToUV(this.playState.cell, this.maze.size);
      if (!this.avatarUV) this.avatarUV = [tu, tv];
      else {
        this.avatarUV[0] += (tu - this.avatarUV[0]) * lerpRate;
        this.avatarUV[1] += (tv - this.avatarUV[1]) * lerpRate;
      }
      if (Number.isInteger(this.playState.partnerCell)) {
        const [pu, pv] = cellToUV(this.playState.partnerCell, this.maze.size);
        if (!this.partnerUV) this.partnerUV = [pu, pv];
        else {
          this.partnerUV[0] += (pu - this.partnerUV[0]) * lerpRate;
          this.partnerUV[1] += (pv - this.partnerUV[1]) * lerpRate;
        }
      }
      const rail = this.maze.mechanics?.sentinel?.rail;
      if (rail && rail.length && this.playState.sentinelPos >= 0) {
        const sc = rail[Math.min(rail.length - 1, this.playState.sentinelPos)];
        const [su, sv] = cellToUV(sc, this.maze.size);
        if (!this.sentinelUV) this.sentinelUV = [su, sv];
        else {
          this.sentinelUV[0] += (su - this.sentinelUV[0]) * lerpRate;
          this.sentinelUV[1] += (sv - this.sentinelUV[1]) * lerpRate;
        }
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      if (this.time - this.ripples[i].birth > 1.4) this.ripples.splice(i, 1);
    }

    for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
      const p = this.particles[i];
      if (!p.alive) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.alive = false;
        continue;
      }
      p.u += p.vu * dt;
      p.v += p.vv * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      p.vz -= 0.72 * dt;
      p.vu *= 0.94;
      p.vv *= 0.94;
    }
  }

  renderFrame() {
    if (!this.ctx) return;
    this.resize();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const motionScale = this.getMotionScale();
    const t = this.time;

    if (!this.maze || this.phase === 'ready' || this.phase === 'countdown') {
      this.renderIdleShowcase(ctx, t, motionScale);
      ctx.restore();
      return;
    }

    const pres = this.maze.world || this.maze.presentation || { worldId: 2, manifoldId: 1, wallStyle: 0, morphAmplitude: 0.45 };
    const world = getWorld(pres.worldId);
    const vp = this.getViewport();
    const state = this.playState || { step: 0, switchMask: 0, polarity: 0, collectedMask: 0, sentinelPos: 0 };
    const m = this.maze.mechanics || {};
    const size = this.maze.size;
    const stepSize = (vp.half * 2) / size;
    const isKidLevel = this.level === 1;

    // Build mechanic-coupled 3D surface elevation field (Energy Wells dome up, Drains dip, Portals funnel)
    const elevationField = buildMechanicElevationField(this.maze, state);

    // 1. Living 60fps warm-obsidian/botanical/astral world atmosphere
    drawWorldBackdrop(ctx, this.width, this.height, t, world, motionScale);

    // 2. Project floor vertices (zOffset = 0) AND extruded 3D wall crowns (zOffset = wallH)
    // Inter-trial 3D manifold morph springs walls cleanly upward from the morphing floor!
    const morphEase = this.transitionAge >= 1
      ? 1
      : 1 - Math.pow(1 - this.transitionAge, 3);
    const baseWallH = motionScale === 0 ? 0.055 : (isKidLevel ? 0.095 : 0.118);
    const wallH = baseWallH * (0.18 + 0.82 * morphEase);
    const gridCount = (size + 1) * (size + 1);
    const floorVerts = new Array(gridCount);
    const crownVerts = new Array(gridCount);
    for (let gy = 0; gy <= size; gy += 1) {
      for (let gx = 0; gx <= size; gx += 1) {
        const [u, v] = cornerToUV(gx, gy, size);
        const idx = gy * (size + 1) + gx;
        const morphBoost = this.transitionAge < 1
          ? Math.sin(Math.max(0, 1 - Math.abs(Math.hypot(u, v) - this.transitionAge * 1.65) * 2.4) * Math.PI) * 0.055 * (1 - this.transitionAge)
          : 0;
        floorVerts[idx] = projectManifoldPoint(u, v, t, pres, vp, this.ripples, motionScale, elevationField, morphBoost);
        crownVerts[idx] = projectManifoldPoint(u, v, t, pres, vp, this.ripples, motionScale, elevationField, wallH + morphBoost);
      }
    }
    const fVert = (gx, gy) => floorVerts[gy * (size + 1) + gx];
    const cVert = (gx, gy) => crownVerts[gy * (size + 1) + gx];

    // 3. Project active cell centers (also cached for screenToCell hit-testing)
    const active = this.maze.activeCells || this.maze.cells.map((_, i) => i);
    const cellCenterMap = new Map();
    this.projectedCells.length = 0;
    for (let i = 0; i < active.length; i += 1) {
      const c = active[i];
      const [u, v] = cellToUV(c, size);
      const pt = projectManifoldPoint(u, v, t, pres, vp, this.ripples, motionScale, elevationField, 0.01);
      cellCenterMap.set(c, pt);
      this.projectedCells.push({ cell: c, x: pt.x, y: pt.y });
    }
    const projectUV = (u, v, zOff = 0.02) => projectManifoldPoint(u, v, t, pres, vp, this.ripples, motionScale, elevationField, zOff);

    // 4. Draw luminous floor quads (depth-shaded subtly by 3D elevation z — ZERO dashed area boxes!)
    const hasPolarity = Boolean(m.prisms?.length || m.polarityBarriers?.length);
    for (let i = 0; i < active.length; i += 1) {
      const c = active[i];
      const col = c % size;
      const row = Math.floor(c / size);
      const p00 = fVert(col, row);
      const p10 = fVert(col + 1, row);
      const p11 = fVert(col + 1, row + 1);
      const p01 = fVert(col, row + 1);

      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.lineTo(p01.x, p01.y);
      ctx.closePath();

      const avgZ = (p00.z + p10.z + p11.z + p01.z) * 0.25;
      const checker = ((col + row) % 2 === 0) ? 1.06 : 0.93;
      const zShade = Math.max(0.75, Math.min(1.22, checker + avgZ * 0.55));
      ctx.fillStyle = world.floor;
      ctx.globalAlpha = Math.min(1, zShade * 0.92);
      ctx.fill();

      // Subtle board-wide refractive Polarity atmosphere tint on L9/L12
      if (hasPolarity) {
        ctx.fillStyle = state.polarity === 1 ? 'rgba(251, 191, 36, 0.11)' : 'rgba(45, 212, 191, 0.09)';
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `${world.accent}24`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 5. Expanding chromatic shockwave on Polarity Prism flip
    if (this.prismWave) {
      const age = t - this.prismWave.birth;
      if (age < 1.15) {
        const origin = projectUV(this.prismWave.u, this.prismWave.v, 0.04);
        const rad = age * vp.half * 2.6;
        ctx.save();
        ctx.beginPath();
        ctx.arc(origin.x, origin.y, rad, 0, TAU);
        ctx.strokeStyle = this.prismWave.polarity === 1 ? '#fbbf24' : '#2dd4bf';
        ctx.globalAlpha = (1 - age / 1.15) * 0.8;
        ctx.lineWidth = 6 * (1 - age / 1.15) + 1.5;
        ctx.stroke();
        ctx.restore();
      } else {
        this.prismWave = null;
      }
    }

    // 6. Multi-Ribbon Liquid-Light Corridor Currents
    if (m.currents && m.currents.length) {
      const inv = Boolean(state.invertedCurrent);
      for (let i = 0; i < m.currents.length; i += 1) {
        const cur = m.currents[i];
        const pt = cellCenterMap.get(cur.cell);
        if (!pt) continue;
        const effDir = inv ? (cur.dir + 2) % 4 : cur.dir;
        const angle = (effDir - 1) * (Math.PI / 2);
        const r = stepSize * 0.31 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(angle);
        const flowColor = inv ? '#f472b6' : '#34d399';
        // Flowing luminous stream ribbons
        for (let lane = -1; lane <= 1; lane += 2) {
          ctx.beginPath();
          ctx.moveTo(-r * 0.82, lane * r * 0.34);
          ctx.quadraticCurveTo(0, lane * r * (0.2 + Math.sin(t * 5 + lane) * 0.14), r * 0.82, lane * r * 0.34);
          ctx.strokeStyle = `${flowColor}44`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        // Flowing chevrons
        for (let k = -1; k <= 1; k += 1) {
          const drift = (((t * 2.05 + k * 0.33) % 1) - 0.5) * r * 1.45;
          const alpha = 1 - Math.abs(drift) / (r * 0.88);
          ctx.beginPath();
          ctx.moveTo(drift - r * 0.34, -r * 0.42);
          ctx.lineTo(drift + r * 0.26, 0);
          ctx.lineTo(drift - r * 0.34, r * 0.42);
          ctx.strokeStyle = flowColor;
          ctx.globalAlpha = Math.max(0.2, alpha * 0.94);
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 7. Switch -> Gate Luminous Energy Conduits with Racing Packets
    if (m.switches && m.switches.length) {
      for (let i = 0; i < m.switches.length; i += 1) {
        const sw = m.switches[i];
        const activeSw = (state.switchMask & (1 << i)) !== 0;
        const from = cellCenterMap.get(sw.cell);
        if (!from) continue;
        const targets = sw.gateCells || [];
        for (let j = 0; j < targets.length; j += 1) {
          const to = cellCenterMap.get(targets[j]);
          if (!to) continue;
          const midX = (from.x + to.x) * 0.5 + (to.y - from.y) * 0.14;
          const midY = (from.y + to.y) * 0.5 - (to.x - from.x) * 0.14;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.quadraticCurveTo(midX, midY, to.x, to.y);
          ctx.strokeStyle = activeSw ? 'rgba(52, 211, 153, 0.78)' : 'rgba(251, 191, 36, 0.44)';
          ctx.lineWidth = activeSw ? 2.8 : 2.0;
          ctx.setLineDash(activeSw ? [] : [5, 5]);
          ctx.stroke();
          ctx.setLineDash([]);

          const packetCount = activeSw ? 3 : 2;
          for (let p = 0; p < packetCount; p += 1) {
            const u = (t * (activeSw ? 1.2 : 0.7) + p / packetCount) % 1;
            const invU = 1 - u;
            const px = invU * invU * from.x + 2 * invU * u * midX + u * u * to.x;
            const py = invU * invU * from.y + 2 * invU * u * midY + u * u * to.y;
            ctx.beginPath();
            ctx.arc(px, py, activeSw ? 3.8 : 2.9, 0, TAU);
            ctx.fillStyle = activeSw ? '#6ee7b7' : '#fde047';
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // 8. Polarity Barriers (Jade vs Amber live phase walls/bridges)
    if (m.polarityBarriers && m.polarityBarriers.length) {
      for (let i = 0; i < m.polarityBarriers.length; i += 1) {
        const pb = m.polarityBarriers[i];
        const pt = cellCenterMap.get(pb.cell);
        if (!pt) continue;
        const blocked = pb.blocksPolarity === state.polarity;
        const color = pb.blocksPolarity === 0 ? '#2dd4bf' : '#fbbf24';
        const r = stepSize * 0.34 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        if (blocked) {
          ctx.fillStyle = `${color}44`;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.roundRect(-r, -r, r * 2, r * 2, 6);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-r * 0.55, -r * 0.55);
          ctx.lineTo(r * 0.55, r * 0.55);
          ctx.moveTo(r * 0.55, -r * 0.55);
          ctx.lineTo(-r * 0.55, r * 0.55);
          ctx.stroke();
        } else {
          ctx.strokeStyle = `${color}8c`;
          ctx.lineWidth = 1.7;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.roundRect(-r * 0.86, -r * 0.86, r * 1.72, r * 1.72, 6);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
    }

    // 9. Sentinel Rail, Lock Diamond, Bait Sensor & Cut-Off Breaker
    if (m.sentinel) {
      const s = m.sentinel;
      const rail = s.rail || [];
      if (rail.length > 1) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < rail.length; i += 1) {
          const rp = cellCenterMap.get(rail[i]);
          if (!rp) continue;
          if (i === 0) ctx.moveTo(rp.x, rp.y);
          else ctx.lineTo(rp.x, rp.y);
        }
        ctx.strokeStyle = state.sentinelDisabled ? 'rgba(168, 162, 158, 0.38)' : 'rgba(251, 113, 133, 0.62)';
        ctx.lineWidth = 3.4;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (Number.isInteger(s.lockCell)) {
        const lp = cellCenterMap.get(s.lockCell);
        if (lp) {
          const locked = !state.sentinelDisabled && !state.baited && state.sentinelPos >= rail.length - 1;
          const r = stepSize * 0.32 * lp.scale;
          ctx.save();
          ctx.translate(lp.x, lp.y);
          ctx.strokeStyle = locked ? '#fb7185' : 'rgba(251, 113, 133, 0.55)';
          ctx.fillStyle = locked ? 'rgba(251, 113, 133, 0.36)' : 'rgba(251, 113, 133, 0.1)';
          ctx.lineWidth = locked ? 2.8 : 1.6;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r, 0);
          ctx.lineTo(0, r);
          ctx.lineTo(-r, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      if (Number.isInteger(s.baitCell)) {
        const bp = cellCenterMap.get(s.baitCell);
        if (bp) {
          const r = stepSize * 0.28 * bp.scale;
          const pulse = 1 + Math.sin(t * 4) * 0.14;
          ctx.save();
          ctx.translate(bp.x, bp.y);
          ctx.beginPath();
          ctx.arc(0, 0, r * pulse, 0, TAU);
          ctx.fillStyle = state.baited ? 'rgba(45, 212, 191, 0.45)' : 'rgba(45, 212, 191, 0.22)';
          ctx.strokeStyle = '#2dd4bf';
          ctx.lineWidth = 2.2;
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ccfbf1';
          ctx.font = `800 ${Math.round(r * 0.95)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('B', 0, 1);
          ctx.restore();
        }
      }
      if (Number.isInteger(s.cutSwitchCell)) {
        const cp = cellCenterMap.get(s.cutSwitchCell);
        if (cp) {
          const r = stepSize * 0.28 * cp.scale;
          ctx.save();
          ctx.translate(cp.x, cp.y);
          ctx.beginPath();
          ctx.roundRect(-r, -r, r * 2, r * 2, 6);
          ctx.fillStyle = state.sentinelDisabled ? 'rgba(52, 211, 153, 0.36)' : 'rgba(251, 191, 36, 0.24)';
          ctx.strokeStyle = state.sentinelDisabled ? '#34d399' : '#fbbf24';
          ctx.lineWidth = 2.2;
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef3c7';
          ctx.font = `800 ${Math.round(r * 1.1)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(state.sentinelDisabled ? '✓' : '×', 0, 1);
          ctx.restore();
        }
      }
    }

    // 10. Draw Interactive Mechanics Nodes on the floor
    this.drawMechanics(ctx, cellCenterMap, m, state, stepSize, t, world, isKidLevel);

    // 10b. Tactile Step-Lookahead Cues on open neighbors of the live Explorer Orb
    if (!this.mini && this.phase === 'playing') {
      this.drawLookaheadCues(ctx, cellCenterMap, m, state, size, stepSize, t);
    }

    // 11. Draw Traced Luminous Ribbon Trail (Primary + Partner, or Animated Demo Route in mini examples!)
    const activeRoute = (this.demoPath && this.demoPath.length > 1) ? this.demoPath : this.route;
    const activePartnerRoute = (this.demoPartnerPath && this.demoPartnerPath.length > 1) ? this.demoPartnerPath : this.partnerRoute;
    this.drawTrail(ctx, activeRoute, cellCenterMap, '#34d399', '#fde047', t, false);
    if (activePartnerRoute && activePartnerRoute.length > 1) {
      this.drawTrail(ctx, activePartnerRoute, cellCenterMap, '#f472b6', '#f0abfc', t, true);
    }

    // 12. Start Marker & Goal Beacon (Kid-friendly Rainbow Star on L1; crisp beacon on L2–L12)
    this.drawStartAndGoals(ctx, cellCenterMap, stepSize, t, m, isKidLevel);

    // 13. TRUE DIRECTIONAL-LIT 3D EXTRUDED WALLS + CAST FLOOR SHADOWS (12 Architectural Styles!)
    this.drawExtrudedWalls3D(ctx, size, active, fVert, cVert, world, pres.wallStyle || 0, t);

    // 13b. Inter-trial expanding 3D morph ring during world transitions
    if (this.transitionAge < 1) {
      const rRing = this.transitionAge * vp.half * 1.65;
      ctx.save();
      ctx.beginPath();
      ctx.arc(vp.cx, vp.cy, rRing, 0, TAU);
      ctx.strokeStyle = world.accent || '#38bdf8';
      ctx.globalAlpha = (1 - this.transitionAge) * 0.55;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    // 14. Double-Helix Elevated 3D Bezier Warp Portals arching cleanly ABOVE the 3D walls!
    if (m.portals && m.portals.length) {
      for (let i = 0; i < m.portals.length; i += 1) {
        const p = m.portals[i];
        const pa = cellCenterMap.get(p.a);
        const pb = cellCenterMap.get(p.b);
        if (!pa || !pb) continue;
        const onPortal = state.cell === p.a || state.cell === p.b;

        for (const pt of [pa, pb]) {
          const r = stepSize * 0.32 * pt.scale;
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(t * 2.4);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 1.55);
          ctx.strokeStyle = onPortal ? '#f5d0fe' : '#e879f9';
          ctx.lineWidth = onPortal ? 3.8 : 2.8;
          ctx.stroke();
          ctx.rotate(-t * 4.8);
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.6, 0, Math.PI * 1.35);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        }

        const dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
        const archLift = Math.max(52, dist * 0.4) + Math.sin(t * 2.6) * 7;
        const cpx = (pa.x + pb.x) * 0.5;
        const cpy = (pa.y + pb.y) * 0.5 - archLift;
        ctx.save();
        // Twin intertwined helix Bezier ribbons
        for (let strand = -1; strand <= 1; strand += 2) {
          ctx.beginPath();
          const steps = 18;
          for (let s = 0; s <= steps; s += 1) {
            const u = s / steps;
            const inv = 1 - u;
            const bx = inv * inv * pa.x + 2 * inv * u * cpx + u * u * pb.x;
            const by = inv * inv * pa.y + 2 * inv * u * cpy + u * u * pb.y;
            const twist = Math.sin(u * Math.PI * 3 - t * 4.2) * 5.5 * Math.sin(u * Math.PI) * strand;
            if (s === 0) ctx.moveTo(bx, by + twist);
            else ctx.lineTo(bx, by + twist);
          }
          ctx.strokeStyle = strand === -1
            ? (onPortal ? 'rgba(245, 208, 254, 0.92)' : 'rgba(232, 121, 249, 0.62)')
            : (onPortal ? 'rgba(253, 224, 71, 0.86)' : 'rgba(251, 191, 36, 0.48)');
          ctx.lineWidth = onPortal ? 2.6 : 1.9;
          ctx.stroke();
        }

        // Racing quantum sparks along the elevated 3D arch
        for (let k = 0; k < 3; k += 1) {
          const u = (t * 0.78 + k / 3) % 1;
          const inv = 1 - u;
          const sx = inv * inv * pa.x + 2 * inv * u * cpx + u * u * pb.x;
          const sy = inv * inv * pa.y + 2 * inv * u * cpy + u * u * pb.y;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.6, 0, TAU);
          ctx.fillStyle = k % 2 === 0 ? '#f5d0fe' : '#fde047';
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 15. Articulated Sentinel Automaton + Volumetric Gaze Cone + Laser Lock Beam
    if (m.sentinel && this.sentinelUV) {
      const sp = projectUV(this.sentinelUV[0], this.sentinelUV[1], 0.08);
      const lp = Number.isInteger(m.sentinel.lockCell) ? cellCenterMap.get(m.sentinel.lockCell) : null;
      const r = stepSize * 0.29 * sp.scale;
      ctx.save();
      if (!state.sentinelDisabled && lp) {
        const aim = Math.atan2(lp.y - sp.y, lp.x - sp.x) + Math.sin(t * 2.8) * 0.14;
        const coneLen = Math.min(stepSize * 2.0, Math.hypot(lp.x - sp.x, lp.y - sp.y) + stepSize * 0.45);
        const coneGrad = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, coneLen);
        coneGrad.addColorStop(0, 'rgba(244, 63, 94, 0.42)');
        coneGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.arc(sp.x, sp.y, coneLen, aim - 0.34, aim + 0.34);
        ctx.closePath();
        ctx.fillStyle = coneGrad;
        ctx.fill();

        const locked = !state.baited && state.sentinelPos >= (m.sentinel.rail || []).length - 1;
        if (locked) {
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(lp.x, lp.y);
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
      }
      ctx.translate(sp.x, sp.y);
      ctx.rotate(t * (state.sentinelDisabled ? 0.25 : 2.3));
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i * TAU) / 6;
        const rad = i % 2 === 0 ? r * 1.05 : r * 0.72;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = state.sentinelDisabled ? '#57534e' : '#f43f5e';
      ctx.strokeStyle = state.sentinelDisabled ? '#a8a29e' : '#ffe4e6';
      ctx.lineWidth = 2.2;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, TAU);
      ctx.fillStyle = state.sentinelDisabled ? '#a8a29e' : '#fff1f2';
      ctx.fill();
      ctx.restore();
    }

    // 16. Dual-Agent Sinusoidal Harmonic Coupling Tether (L10)
    if (m.partner && this.avatarUV && this.partnerUV) {
      const ap = projectUV(this.avatarUV[0], this.avatarUV[1], 0.06);
      const bp = projectUV(this.partnerUV[0], this.partnerUV[1], 0.06);
      const midX = (ap.x + bp.x) * 0.5;
      const midY = (ap.y + bp.y) * 0.5;
      const dx = bp.x - ap.x;
      const dy = bp.y - ap.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      ctx.save();
      ctx.beginPath();
      const segs = 22;
      for (let i = 0; i <= segs; i += 1) {
        const u = i / segs;
        const wave = Math.sin(u * Math.PI * 4 - t * 5.2) * 5.5 * Math.sin(u * Math.PI);
        const wx = ap.x + dx * u + nx * wave;
        const wy = ap.y + dy * u + ny * wave;
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.62)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      const glyph = m.partner.coupling === 'parallel' ? '∥'
        : m.partner.coupling === 'inverse' ? '⟲'
          : m.partner.coupling === 'mirrorY' ? '⇅' : '⇄';
      ctx.beginPath();
      ctx.arc(midX, midY, 13.5, 0, TAU);
      ctx.fillStyle = 'rgba(22, 16, 12, 0.92)';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, midX, midY + 0.5);
      ctx.restore();
    }

    // 17. Explorer Orb Avatar (or Animated Ghost Runner in Worked Examples!)
    const hopLift = this.hopAge < 1 ? Math.sin(this.hopAge * Math.PI) * 0.085 : 0;
    const squashX = this.hopAge < 1 ? 1 + Math.sin(this.hopAge * Math.PI * 2) * 0.12 : 1;
    const squashY = this.hopAge < 1 ? 1 - Math.sin(this.hopAge * Math.PI * 2) * 0.1 : 1;
    if (this.demoPath && this.demoPath.length > 1) {
      const cycle = (t * 0.42) % 1;
      const segF = cycle * (this.demoPath.length - 1);
      const idx0 = Math.min(this.demoPath.length - 2, Math.floor(segF));
      const frac = segF - idx0;
      const [u0, v0] = cellToUV(this.demoPath[idx0], size);
      const [u1, v1] = cellToUV(this.demoPath[idx0 + 1], size);
      const gu = u0 + (u1 - u0) * frac;
      const gv = v0 + (v1 - v0) * frac;
      const gp = projectUV(gu, gv, 0.06 + Math.sin(frac * Math.PI) * 0.04);
      this.drawAvatar(ctx, gp, stepSize, t, isKidLevel, '#ffd166', '#34d399', m.partner ? 'α' : null, 1, 1);
      if (this.demoPartnerPath && this.demoPartnerPath.length > 1) {
        const pSegF = cycle * (this.demoPartnerPath.length - 1);
        const pIdx = Math.min(this.demoPartnerPath.length - 2, Math.floor(pSegF));
        const pFrac = pSegF - pIdx;
        const [pu0, pv0] = cellToUV(this.demoPartnerPath[pIdx], size);
        const [pu1, pv1] = cellToUV(this.demoPartnerPath[pIdx + 1], size);
        const pp = projectUV(pu0 + (pu1 - pu0) * pFrac, pv0 + (pv1 - pv0) * pFrac, 0.06);
        this.drawAvatar(ctx, pp, stepSize, t, false, '#f472b6', '#fbbf24', 'β', 1, 1);
      }
    } else {
      if (this.avatarUV) {
        const ap = projectUV(this.avatarUV[0], this.avatarUV[1], 0.055 + hopLift);
        this.drawAvatar(ctx, ap, stepSize, t, isKidLevel, '#ffd166', '#34d399', m.partner ? 'α' : null, squashX, squashY);
      }
      if (m.partner && this.partnerUV) {
        const bp = projectUV(this.partnerUV[0], this.partnerUV[1], 0.055 + hopLift);
        this.drawAvatar(ctx, bp, stepSize, t, false, '#f472b6', '#fbbf24', 'β', squashX, squashY);
      }
    }

    // 18. Pooled 360-Particle 3D Spark Field
    for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
      const p = this.particles[i];
      if (!p.alive) continue;
      const pt = projectUV(p.u, p.v, p.z);
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, p.size * alpha * pt.scale, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // 19. Subtle Hit / False-Alarm Perimeter Glow Feedback
    if (this.hitFlash) {
      const age = t - this.hitFlash.birth;
      if (age < 0.45) {
        ctx.save();
        ctx.strokeStyle = this.hitFlash.color;
        ctx.globalAlpha = (1 - age / 0.45) * 0.75;
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, this.width - 8, this.height - 8);
        ctx.restore();
      } else {
        this.hitFlash = null;
      }
    }

    ctx.restore();
  }

  /**
   * Tactile step-lookahead directional chevrons on open neighbors of the live Explorer Orb.
   * Color-codes Tide Gate next-beat state (emerald = OPEN next, coral = LOCKED next).
   */
  drawLookaheadCues(ctx, cellCenterMap, m, state, size, stepSize, t) {
    const cur = state?.cell;
    if (!Number.isInteger(cur) || !this.maze?.cells?.[cur]) return;
    const pCur = cellCenterMap.get(cur);
    if (!pCur) return;
    const walls = this.maze.cells[cur].walls;
    const deltas = [
      [0, -1], [1, 0], [0, 1], [-1, 0],
    ];
    const col = cur % size;
    const row = Math.floor(cur / size);
    const pulse = 0.45 + 0.35 * Math.sin(t * 4.5);

    for (let d = 0; d < 4; d += 1) {
      if (walls[d]) continue;
      const nc = col + deltas[d][0];
      const nr = row + deltas[d][1];
      if (nc < 0 || nc >= size || nr < 0 || nr >= size) continue;
      const nb = nr * size + nc;
      // Don't invite into static Ember hazard
      if (m.hazards?.some(h => h.cell === nb && (!h.period || h.period <= 1))) continue;
      const pNb = cellCenterMap.get(nb);
      if (!pNb) continue;

      let cueColor = '#7dd3fc';
      const gate = m.gates?.find(g => g.cell === nb);
      if (gate) {
        if (gate.period && gate.period > 1) {
          const openNext = gate.openPhases.includes((state.step + 1) % gate.period);
          cueColor = openNext ? '#34d399' : '#fb7185';
        } else if (Number.isInteger(gate.openOnSwitch)) {
          const unlocked = (state.switchMask & (1 << gate.openOnSwitch)) !== 0;
          cueColor = unlocked ? '#34d399' : '#fbbf24';
        }
      }

      const mx = pCur.x + (pNb.x - pCur.x) * 0.46;
      const my = pCur.y + (pNb.y - pCur.y) * 0.46;
      const angle = Math.atan2(pNb.y - pCur.y, pNb.x - pCur.x);
      const sz = Math.max(4.5, stepSize * 0.095);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = cueColor;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-sz * 0.6, -sz);
      ctx.lineTo(sz * 0.65, 0);
      ctx.lineTo(-sz * 0.6, sz);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * True depth-sorted, directional-lit 3D extruded luminous walls with cast floor shadows!
   */
  drawExtrudedWalls3D(ctx, size, active, fVert, cVert, world, wallStyle, t) {
    const drawn = new Set();
    const style = wallStyle % 12;
    const segments = [];

    for (let i = 0; i < active.length; i += 1) {
      const c = active[i];
      const col = c % size;
      const row = Math.floor(c / size);
      const walls = this.maze.cells[c].walls;
      const segs = [
        [col, row, col + 1, row],
        [col + 1, row, col + 1, row + 1],
        [col, row + 1, col + 1, row + 1],
        [col, row, col, row + 1],
      ];
      for (let d = 0; d < 4; d += 1) {
        if (!walls[d]) continue;
        const [x1, y1, x2, y2] = segs[d];
        const key = `${Math.min(x1, x2)},${Math.min(y1, y2)}:${Math.max(x1, x2)},${Math.max(y1, y2)}`;
        if (drawn.has(key)) continue;
        drawn.add(key);

        const fa = fVert(x1, y1);
        const fb = fVert(x2, y2);
        const ca = cVert(x1, y1);
        const cb = cVert(x2, y2);
        const avgZ = (fa.z + fb.z + ca.z + cb.z) * 0.25;
        segments.push({ fa, fb, ca, cb, avgZ });
      }
    }

    // Painter's back-to-front depth sort
    segments.sort((a, b) => a.avgZ - b.avgZ);

    const k = this.mini ? 0.72 : 1;
    const shimmer = 0.84 + 0.16 * Math.sin(t * 2.4);
    const beamColor = style % 3 === 1 ? world.accent2 : world.wall;
    const baseWidth = (style === 2 ? 3.8 : style === 5 ? 2.6 : 3.1) * k;

    // Upper-left directional key light L = (-0.64, -0.77) -> cast floor shadow toward (+6.5, +8.5)
    const lx = -0.64;
    const ly = -0.77;
    const sdx = 6.5 * k;
    const sdy = 8.5 * k;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Pass 1: Soft directional cast floor shadows projected beneath all 3D walls
    ctx.fillStyle = 'rgba(2, 8, 20, 0.30)';
    for (let i = 0; i < segments.length; i += 1) {
      const { fa, fb } = segments[i];
      ctx.beginPath();
      ctx.moveTo(fa.x, fa.y);
      ctx.lineTo(fb.x, fb.y);
      ctx.lineTo(fb.x + sdx, fb.y + sdy);
      ctx.lineTo(fa.x + sdx, fa.y + sdy);
      ctx.closePath();
      ctx.fill();
    }

    // Pass 2: Painter-sorted directional-lit 3D wall faces + specular top bevels
    for (let i = 0; i < segments.length; i += 1) {
      const { fa, fb, ca, cb } = segments[i];

      // Compute 2D face normal for directional shading
      const dx = fb.x - fa.x;
      const dy = fb.y - fa.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const sunDot = Math.abs(nx * lx + ny * ly); // 0..1 grazing to sunlit

      // 1. Translucent 3D extruded wall body quad
      ctx.beginPath();
      ctx.moveTo(fa.x, fa.y);
      ctx.lineTo(fb.x, fb.y);
      ctx.lineTo(cb.x, cb.y);
      ctx.lineTo(ca.x, ca.y);
      ctx.closePath();
      ctx.fillStyle = `${beamColor}30`;
      ctx.fill();

      // Directional light glaze (sunlit faces brighten, oblique faces deepen cleanly)
      if (sunDot > 0.45) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(sunDot - 0.45) * 0.28})`;
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(4, 14, 28, ${(0.45 - sunDot) * 0.42})`;
        ctx.fill();
      }

      // 2. Subtle base contact occlusion line on floor
      ctx.beginPath();
      ctx.moveTo(fa.x, fa.y);
      ctx.lineTo(fb.x, fb.y);
      ctx.strokeStyle = 'rgba(2, 10, 22, 0.48)';
      ctx.lineWidth = 2.1 * k;
      ctx.stroke();

      // 3. Vertical architectural edge pillars
      ctx.beginPath();
      ctx.moveTo(fa.x, fa.y);
      ctx.lineTo(ca.x, ca.y);
      ctx.moveTo(fb.x, fb.y);
      ctx.lineTo(cb.x, cb.y);
      ctx.strokeStyle = `${beamColor}5c`;
      ctx.lineWidth = 1.4 * k;
      ctx.stroke();

      // 4. Outer luminous crown aura
      ctx.beginPath();
      ctx.moveTo(ca.x, ca.y);
      ctx.lineTo(cb.x, cb.y);
      ctx.strokeStyle = `${beamColor}3d`;
      ctx.lineWidth = baseWidth + 4.0 * k;
      ctx.stroke();

      // 5. Crisp glowing architectural top rail
      ctx.beginPath();
      ctx.moveTo(ca.x, ca.y);
      ctx.lineTo(cb.x, cb.y);
      if (style === 5 || style === 11) {
        ctx.setLineDash([8 * k, 4 * k]);
        ctx.lineDashOffset = -t * 14;
      }
      ctx.strokeStyle = beamColor;
      ctx.globalAlpha = shimmer;
      ctx.lineWidth = baseWidth;
      ctx.stroke();
      ctx.setLineDash([]);

      // 6. Specular highlight filament along sunlit crown edges
      if (sunDot > 0.5 && !this.mini) {
        ctx.beginPath();
        ctx.moveTo(ca.x, ca.y);
        ctx.lineTo(cb.x, cb.y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.globalAlpha = sunDot * 0.72;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 7. Corner crown jewel on crystalline/circuit wall styles
      if ((style === 1 || style === 4 || style === 8) && !this.mini) {
        ctx.beginPath();
        ctx.arc(ca.x, ca.y, 2.3, 0, TAU);
        ctx.fillStyle = '#f0f9ff';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawMechanics(ctx, cellCenterMap, m, state, stepSize, t, world, isKidLevel) {
    // Hazards (Dancing Layered Flame Embers & Pulsing Rivals)
    if (m.hazards) {
      for (let i = 0; i < m.hazards.length; i += 1) {
        const h = m.hazards[i];
        const pt = cellCenterMap.get(h.cell);
        if (!pt) continue;
        const r = stepSize * 0.28 * pt.scale;
        const isPulsing = Boolean(h.period && h.period > 1);
        const nextBlocked = isPulsing ? ((state.step + 1) % h.period === (h.phase || 0)) : true;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        if (isPulsing) {
          ctx.beginPath();
          ctx.arc(0, 0, r * (nextBlocked ? 1.15 : 0.95), 0, TAU);
          ctx.fillStyle = nextBlocked ? 'rgba(244, 63, 94, 0.34)' : 'rgba(52, 211, 153, 0.18)';
          ctx.strokeStyle = nextBlocked ? '#fb7185' : '#34d399';
          ctx.lineWidth = nextBlocked ? 2.8 : 2;
          ctx.fill();
          ctx.stroke();
          const ang = t * (nextBlocked ? 4.0 : 1.8);
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * r * 0.86, Math.sin(ang) * r * 0.86, 3.6, 0, TAU);
          ctx.fillStyle = nextBlocked ? '#fda4af' : '#6ee7b7';
          ctx.fill();
          ctx.fillStyle = nextBlocked ? '#ffe4e6' : '#d1fae5';
          ctx.font = `800 ${Math.round(r * 0.6)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(nextBlocked ? 'HOT' : 'OPEN', 0, 1);
        } else {
          // Layered dancing Flame / Ember hazard (immediately intuitive even for a 5-year-old!)
          const flicker = 1 + Math.sin(t * 7.5 + i * 2) * 0.11;
          const sway = Math.sin(t * 6.2 + i) * r * 0.14;
          const eg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.4 * flicker);
          eg.addColorStop(0, '#fde047');
          eg.addColorStop(0.45, '#f97316');
          eg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.4 * flicker, 0, TAU);
          ctx.fill();

          // Outer crimson-orange flame silhouette
          ctx.beginPath();
          ctx.moveTo(0 + sway, -r * 1.05 * flicker);
          ctx.quadraticCurveTo(r * 0.92, -r * 0.2, r * 0.72, r * 0.45);
          ctx.quadraticCurveTo(0, r * 1.05, -r * 0.72, r * 0.45);
          ctx.quadraticCurveTo(-r * 0.92, -r * 0.2, 0 + sway, -r * 1.05 * flicker);
          ctx.closePath();
          ctx.fillStyle = '#ea580c';
          ctx.strokeStyle = '#fed7aa';
          ctx.lineWidth = 1.6;
          ctx.fill();
          ctx.stroke();

          // Inner bright golden core flame
          ctx.beginPath();
          ctx.moveTo(sway * 0.5, -r * 0.56 * flicker);
          ctx.quadraticCurveTo(r * 0.44, 0, r * 0.34, r * 0.36);
          ctx.quadraticCurveTo(0, r * 0.66, -r * 0.34, r * 0.36);
          ctx.quadraticCurveTo(-r * 0.44, 0, sway * 0.5, -r * 0.56 * flicker);
          ctx.closePath();
          ctx.fillStyle = '#fde047';
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Switches (Concrete Golden Key icon on Level 1; clean S1/S2/⇄ switches on Levels 2–12)
    if (m.switches) {
      for (let i = 0; i < m.switches.length; i += 1) {
        const sw = m.switches[i];
        const pt = cellCenterMap.get(sw.cell);
        if (!pt) continue;
        const pressed = (state.switchMask & (1 << i)) !== 0;
        const r = stepSize * 0.28 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        const color = sw.kind === 'invert-current' ? '#f472b6' : (pressed ? '#34d399' : '#fbbf24');
        ctx.beginPath();
        ctx.arc(0, 0, r * (1 + Math.sin(t * 3.4 + i) * 0.08), 0, TAU);
        ctx.fillStyle = `${color}34`;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.fill();
        ctx.stroke();

        if (isKidLevel && !pressed) {
          // Drawn Golden Key icon for age-5 intuition!
          ctx.rotate(Math.sin(t * 2.6) * 0.16 - 0.3);
          ctx.strokeStyle = '#fef08a';
          ctx.fillStyle = '#fbbf24';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(-r * 0.28, 0, r * 0.26, 0, TAU);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-r * 0.02, 0);
          ctx.lineTo(r * 0.56, 0);
          ctx.moveTo(r * 0.3, 0);
          ctx.lineTo(r * 0.3, r * 0.24);
          ctx.moveTo(r * 0.5, 0);
          ctx.lineTo(r * 0.5, r * 0.2);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#fffbeb';
          ctx.font = `800 ${Math.round(r * 0.84)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const label = sw.kind === 'invert-current' ? '⇄' : (pressed ? '✓' : `S${i + 1}`);
          ctx.fillText(label, 0, 1);
        }
        ctx.restore();
      }
    }

    // Gates (Padlock Color Door on Level 1; Switch Gates & Articulated Mechanical Iris Tide Gates on L2–L12)
    if (m.gates) {
      for (let i = 0; i < m.gates.length; i += 1) {
        const g = m.gates[i];
        const pt = cellCenterMap.get(g.cell);
        if (!pt) continue;
        const r = stepSize * 0.33 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        if (Number.isInteger(g.openOnSwitch)) {
          const isOpen = (state.switchMask & (1 << g.openOnSwitch)) !== 0;
          if (isOpen) {
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.82)';
            ctx.lineWidth = 2.2;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64);
            ctx.setLineDash([]);
          } else {
            ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.roundRect(-r, -r, r * 2, r * 2, 6);
            ctx.fill();
            ctx.stroke();
            if (isKidLevel) {
              // Concrete Padlock icon for age-5 intuition!
              ctx.strokeStyle = '#fef3c7';
              ctx.fillStyle = '#fbbf24';
              ctx.lineWidth = 2.1;
              ctx.beginPath();
              ctx.arc(0, -r * 0.16, r * 0.26, Math.PI, 0);
              ctx.stroke();
              ctx.beginPath();
              ctx.roundRect(-r * 0.36, -r * 0.14, r * 0.72, r * 0.56, 3);
              ctx.fill();
              ctx.stroke();
            } else {
              ctx.fillStyle = '#fef3c7';
              ctx.font = `800 ${Math.round(r * 0.74)}px system-ui, sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(`G${g.openOnSwitch + 1}`, 0, 1);
            }
          }
        } else if (g.period && g.period > 1) {
          // Articulated Mechanical Iris Tide Gate + rotating beat-pointer needle
          const nextBeat = (state.step + 1) % g.period;
          const openNext = g.openPhases.includes(nextBeat);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.fillStyle = openNext ? 'rgba(52, 211, 153, 0.24)' : 'rgba(244, 63, 94, 0.28)';
          ctx.fill();

          // Articulated iris shutter blades (open wide when openNext, close inward when locked)
          const blades = g.period * 2;
          const aperture = openNext ? r * 0.68 : r * 0.24;
          ctx.strokeStyle = openNext ? 'rgba(110, 231, 183, 0.7)' : 'rgba(253, 164, 175, 0.75)';
          ctx.lineWidth = 1.6;
          for (let b = 0; b < blades; b += 1) {
            const ba = (b * TAU) / blades + (openNext ? 0.35 : 0);
            ctx.beginPath();
            ctx.moveTo(Math.cos(ba) * r * 0.92, Math.sin(ba) * r * 0.92);
            ctx.lineTo(Math.cos(ba + 0.55) * aperture, Math.sin(ba + 0.55) * aperture);
            ctx.stroke();
          }

          // Segmented beat dial arcs
          for (let seg = 0; seg < g.period; seg += 1) {
            const a0 = -Math.PI / 2 + (seg * TAU) / g.period + 0.1;
            const a1 = -Math.PI / 2 + ((seg + 1) * TAU) / g.period - 0.1;
            const isOpenBeat = g.openPhases.includes(seg);
            const isCurrentNext = seg === nextBeat;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.94, a0, a1);
            ctx.strokeStyle = isOpenBeat ? '#34d399' : '#fb7185';
            ctx.globalAlpha = isCurrentNext ? 1 : 0.36;
            ctx.lineWidth = isCurrentNext ? 4.4 : 2.2;
            ctx.stroke();
          }
          ctx.globalAlpha = 1;

          // Active beat pointer tick
          const ptrAngle = -Math.PI / 2 + ((nextBeat + 0.5) * TAU) / g.period;
          ctx.beginPath();
          ctx.arc(Math.cos(ptrAngle) * r * 1.08, Math.sin(ptrAngle) * r * 1.08, 3.1, 0, TAU);
          ctx.fillStyle = openNext ? '#6ee7b7' : '#fda4af';
          ctx.fill();

          ctx.fillStyle = openNext ? '#d1fae5' : '#ffe4e6';
          ctx.font = `800 ${Math.round(r * 0.55)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const tag = g.period === 2 ? (g.openPhases[0] === 0 ? 'EVEN' : 'ODD') : `B${g.openPhases[0]}`;
          ctx.fillText(tag, 0, 1);
        }
        ctx.restore();
      }
    }

    // Energy Wells (+) & Drain Fields (-)
    if (m.energy) {
      for (let i = 0; i < m.energy.length; i += 1) {
        const e = m.energy[i];
        const pt = cellCenterMap.get(e.cell);
        if (!pt) continue;
        const collected = e.delta > 0 && (state.collectedMask & (1 << i)) !== 0;
        const r = stepSize * 0.28 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        if (collected) {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.58, 0, TAU);
          ctx.stroke();
        } else {
          const isWell = e.delta > 0;
          const isLethalTrap = e.delta <= -4;
          const color = isWell ? '#ffd166' : (isLethalTrap ? '#f43f5e' : '#e879f9');
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.fillStyle = isWell ? 'rgba(255, 209, 102, 0.28)' : (isLethalTrap ? 'rgba(244, 63, 94, 0.34)' : 'rgba(232, 121, 249, 0.26)');
          ctx.strokeStyle = color;
          ctx.lineWidth = isLethalTrap ? 2.8 : 2.2;
          ctx.fill();
          ctx.stroke();

          const pips = Math.min(4, Math.abs(e.delta));
          for (let k = 0; k < pips; k += 1) {
            const a = t * (isWell ? 2.5 : -3.1) + (k * TAU) / pips;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18, 2.5, 0, TAU);
            ctx.fillStyle = color;
            ctx.fill();
          }
          ctx.fillStyle = '#fffbeb';
          ctx.font = `800 ${Math.round(r * 0.85)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isWell ? `+${e.delta}` : `${e.delta}`, 0, 1);
        }
        ctx.restore();
      }
    }

    // Polarity Prisms (rotating crystalline octahedron)
    if (m.prisms) {
      for (let i = 0; i < m.prisms.length; i += 1) {
        const pr = m.prisms[i];
        const pt = cellCenterMap.get(pr.cell);
        if (!pt) continue;
        const r = stepSize * 0.31 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(t * 1.55);
        const grad = ctx.createLinearGradient(-r, -r, r, r);
        grad.addColorStop(0, '#2dd4bf');
        grad.addColorStop(1, '#fbbf24');
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.86, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.86, 0);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.88;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Star Shortcuts (Level 1 — Radiant Spinning Golden Star!)
    if (m.stars) {
      for (let i = 0; i < m.stars.length; i += 1) {
        const st = m.stars[i];
        const pt = cellCenterMap.get(st.cell);
        if (!pt) continue;
        const r = stepSize * 0.3 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.45);
        sg.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
        sg.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.45, 0, TAU);
        ctx.fill();

        drawStar(ctx, 0, 0, r * (1 + Math.sin(t * 3.8) * 0.1), r * 0.46, 5, -Math.PI / 2 + Math.sin(t * 1.5) * 0.28);
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    void world;
  }

  drawTrail(ctx, route, cellCenterMap, c1, c2, t, isPartner) {
    if (!route || route.length < 2 || !this.maze) return;
    const size = this.maze.size;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let prevCell = null;
    let prevPt = null;
    for (let i = 0; i < route.length; i += 1) {
      const cell = route[i];
      const pt = cellCenterMap.get(cell);
      if (!pt) continue;
      if (prevPt === null) {
        ctx.moveTo(pt.x, pt.y);
      } else {
        const dist = Math.abs((cell % size) - (prevCell % size))
          + Math.abs(Math.floor(cell / size) - Math.floor(prevCell / size));
        if (dist > 1) {
          const span = Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y);
          const archLift = Math.max(52, span * 0.4) + Math.sin(t * 2.6) * 7;
          ctx.quadraticCurveTo((prevPt.x + pt.x) * 0.5, (prevPt.y + pt.y) * 0.5 - archLift, pt.x, pt.y);
        } else if (dist === 1) {
          ctx.lineTo(pt.x, pt.y);
        }
      }
      prevCell = cell;
      prevPt = pt;
    }
    ctx.strokeStyle = `${c1}48`;
    ctx.lineWidth = isPartner ? 8.5 : 11.5;
    ctx.stroke();

    ctx.strokeStyle = c1;
    ctx.lineWidth = isPartner ? 3.3 : 4.4;
    ctx.stroke();

    ctx.strokeStyle = c2;
    ctx.lineWidth = 2.1;
    ctx.setLineDash([7, 11]);
    ctx.lineDashOffset = -t * 30;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawStartAndGoals(ctx, cellCenterMap, stepSize, t, m, isKidLevel) {
    const startPt = cellCenterMap.get(this.maze.start);
    if (startPt) {
      const r = stepSize * 0.27 * startPt.scale;
      ctx.save();
      ctx.translate(startPt.x, startPt.y);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.1;
      ctx.fill();
      ctx.stroke();

      if (isKidLevel) {
        // Friendly pulsing Launch Pad ring (zero dry "IN" text on Level 1!)
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.52 + Math.sin(t * 3.2) * 0.1), 0, TAU);
        ctx.strokeStyle = '#a7f3d0';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#d1fae5';
        ctx.font = `800 ${Math.round(r * 0.72)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(m.partner ? 'α' : 'IN', 0, 1);
      }
      ctx.restore();
    }

    const drawGoalBeacon = (cell, label, primary, secondary, rainbowStar = false) => {
      const pt = cellCenterMap.get(cell);
      if (!pt) return;
      const r = stepSize * 0.33 * pt.scale;
      ctx.save();
      ctx.translate(pt.x, pt.y);

      if (rainbowStar) {
        // Radiant spinning Rainbow Star Beacon for Level 1 (Age 5+ unmistakable goal!)
        const rings = ['#fb7185', '#fbbf24', '#34d399', '#e879f9'];
        for (let i = 0; i < rings.length; i += 1) {
          ctx.save();
          ctx.rotate(t * (1.2 + i * 0.35) * (i % 2 === 0 ? 1 : -1));
          ctx.beginPath();
          ctx.arc(0, 0, r * (1.22 - i * 0.14), 0, Math.PI * 1.3);
          ctx.strokeStyle = rings[i];
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.restore();
        }
        drawStar(ctx, 0, 0, r * 0.78, r * 0.38, 6, t * 0.8);
        const gg = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.8);
        gg.addColorStop(0, '#ffffff');
        gg.addColorStop(0.55, '#fde047');
        gg.addColorStop(1, '#34d399');
        ctx.fillStyle = gg;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
        return;
      }

      ctx.save();
      ctx.rotate(t * 1.15);
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.14, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const gg = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      gg.addColorStop(0, secondary);
      gg.addColorStop(1, primary);
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64, 7);
      ctx.fillStyle = gg;
      ctx.fill();
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#181008';
      ctx.font = `900 ${Math.round(r * 0.64)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      ctx.restore();
    };

    drawGoalBeacon(this.maze.end, m.partner ? 'α★' : 'OUT', '#34d399', '#fde047', isKidLevel);
    if (m.partner) {
      drawGoalBeacon(m.partner.end, 'β★', '#e879f9', '#fbcfe8', false);
    }
  }

  drawAvatar(ctx, pt, stepSize, t, isKidOrb, c1, c2, badge, squashX = 1, squashY = 1) {
    const r = stepSize * 0.29 * pt.scale;
    const pulse = 1 + Math.sin(t * 5) * 0.07;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(squashX, squashY);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.62 * pulse);
    glow.addColorStop(0, `${c1}bb`);
    glow.addColorStop(1, `${c1}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.62 * pulse, 0, TAU);
    ctx.fill();

    if (isKidOrb) {
      // Friendly luminous Jade-Gold Explorer Orb with expressive twin sparkle eyes!
      ctx.save();
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96 * pulse, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const og = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r * 0.76);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.5, '#6ee7b7');
      og.addColorStop(1, '#10b981');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76 * pulse, 0, TAU);
      ctx.fillStyle = og;
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 2.4;
      ctx.fill();
      ctx.stroke();

      // Friendly subtle eyes
      ctx.fillStyle = '#0b1c15';
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.08, r * 0.1, 0, TAU);
      ctx.arc(r * 0.22, -r * 0.08, r * 0.1, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.19, -r * 0.11, r * 0.04, 0, TAU);
      ctx.arc(r * 0.25, -r * 0.11, r * 0.04, 0, TAU);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74 * pulse, 0, TAU);
      ctx.fillStyle = c1;
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 2.4;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, TAU);
      ctx.fillStyle = c2;
      ctx.fill();
    }

    if (badge) {
      ctx.fillStyle = '#181008';
      ctx.font = `900 ${Math.round(r * 0.75)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, 0, 1);
    }
    ctx.restore();
  }

  /**
   * 3D Extruded Luminous Showcase Manifold during Ready / Countdown overlays.
   */
  renderIdleShowcase(ctx, t, motionScale) {
    const world = getWorld(2); // Obsidian Forge
    drawWorldBackdrop(ctx, this.width, this.height, t, world, motionScale);
    const vp = this.getViewport();
    const pres = { manifoldId: 12, morphAmplitude: 0.72 };
    const n = 5;

    ctx.save();
    for (let gy = 0; gy <= n; gy += 1) {
      ctx.beginPath();
      for (let gx = 0; gx <= n; gx += 1) {
        const [u, v] = cornerToUV(gx, gy, n);
        const pt = projectManifoldPoint(u, v, t, pres, vp, null, motionScale, null, 0);
        if (gx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    for (let gx = 0; gx <= n; gx += 1) {
      ctx.beginPath();
      for (let gy = 0; gy <= n; gy += 1) {
        const [u, v] = cornerToUV(gx, gy, n);
        const pt = projectManifoldPoint(u, v, t, pres, vp, null, motionScale, null, 0.08);
        if (gy === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.3)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }
}
