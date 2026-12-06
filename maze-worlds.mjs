/**
 * MazeVision v6 — N-tropy-Caliber 3D Morphing Manifolds, 24 Living Worlds,
 * Mechanic-Coupled 3D Elevation Fields & Expressive Web Audio Synth.
 *
 * Pure Canvas2D + Analytic 3D Perspective Projection (zero WebGL stalls, 60fps everywhere).
 * Supports real 3D wall extrusion (zOffset), gameplay shockwave ripples, and live
 * mechanic-coupled 3D surface elevation (domed energy wells, depressed drains,
 * portal funnels, and beat-pulsing tide rings).
 */

const TAU = Math.PI * 2;

export const MANIFOLDS = Object.freeze([
  Object.freeze({ id: 0, name: 'Sunlit Ripple', kidFriendly: true }),
  Object.freeze({ id: 1, name: 'Amber Swell', kidFriendly: false }),
  Object.freeze({ id: 2, name: 'Orbital Plane', kidFriendly: false }),
  Object.freeze({ id: 3, name: 'Hyperbolic Saddle', kidFriendly: false }),
  Object.freeze({ id: 4, name: 'Toroidal Arch', kidFriendly: false }),
  Object.freeze({ id: 5, name: 'Vortex Twirl', kidFriendly: false }),
  Object.freeze({ id: 6, name: 'Floating Pavilion', kidFriendly: true }),
  Object.freeze({ id: 7, name: 'Prism Facet', kidFriendly: false }),
  Object.freeze({ id: 8, name: 'Gravity Well', kidFriendly: false }),
  Object.freeze({ id: 9, name: 'Harmonic Ribbon', kidFriendly: false }),
  Object.freeze({ id: 10, name: 'Gyroscopic Gimbal', kidFriendly: false }),
  Object.freeze({ id: 11, name: 'Quantum Procedural', kidFriendly: false }),
  Object.freeze({ id: 12, name: 'Möbius Wave', kidFriendly: false }),
  Object.freeze({ id: 13, name: 'Helix Basin', kidFriendly: false }),
  Object.freeze({ id: 14, name: 'Crystalline Dome', kidFriendly: true }),
  Object.freeze({ id: 15, name: 'Magnetic Attractor', kidFriendly: false }),
]);

export const WORLDS = Object.freeze([
  // 6 bright kid-friendly worlds (0, 1, 5, 9, 13, 18) + 18 deep warm-obsidian / botanical / astral worlds
  { id: 0, name: 'Sunlit Meadow', bg0: '#162418', bg1: '#243d25', bg2: '#0c140d', accent: '#4de8b0', accent2: '#ffd166', wall: '#7bf2b8', floor: 'rgba(34, 68, 42, 0.58)', motes: 'fireflies' },
  { id: 1, name: 'Saffron Lagoon', bg0: '#211810', bg1: '#3b2918', bg2: '#110c08', accent: '#fbbf24', accent2: '#34d399', wall: '#fcd34d', floor: 'rgba(62, 42, 22, 0.58)', motes: 'caustics' },
  { id: 2, name: 'Obsidian Forge', bg0: '#18100d', bg1: '#301c14', bg2: '#0c0705', accent: '#f59e0b', accent2: '#fb7185', wall: '#fbbf24', floor: 'rgba(54, 30, 20, 0.62)', motes: 'embers' },
  { id: 3, name: 'Jade Sanctuary', bg0: '#0a1c17', bg1: '#14382d', bg2: '#05100c', accent: '#34d399', accent2: '#fcd34d', wall: '#6ee7b7', floor: 'rgba(18, 56, 44, 0.6)', motes: 'spores' },
  { id: 4, name: 'Orchid Nebula', bg0: '#1a0e20', bg1: '#33193f', bg2: '#0d0711', accent: '#e879f9', accent2: '#fbbf24', wall: '#f0abfc', floor: 'rgba(52, 24, 64, 0.58)', motes: 'nebula' },
  { id: 5, name: 'Honey Orchard', bg0: '#22190d', bg1: '#3d2c15', bg2: '#120d06', accent: '#ffd166', accent2: '#6ee7b7', wall: '#fde08d', floor: 'rgba(66, 48, 22, 0.58)', motes: 'stars' },
  { id: 6, name: 'Copper Clockwork', bg0: '#1c120b', bg1: '#342013', bg2: '#0f0906', accent: '#f59e0b', accent2: '#fb923c', wall: '#fbbf24', floor: 'rgba(58, 36, 20, 0.6)', motes: 'rings' },
  { id: 7, name: 'Opal Quartz', bg0: '#1b141a', bg1: '#31232f', bg2: '#0e0a0e', accent: '#f9a8d4', accent2: '#fde68a', wall: '#fbcfe8', floor: 'rgba(54, 38, 52, 0.58)', motes: 'shards' },
  { id: 8, name: 'Solar Corona', bg0: '#1f0d0f', bg1: '#3b171b', bg2: '#110607', accent: '#fb923c', accent2: '#fde047', wall: '#fdba74', floor: 'rgba(66, 24, 28, 0.6)', motes: 'embers' },
  { id: 9, name: 'Amber Lanterns', bg0: '#1b150e', bg1: '#332618', bg2: '#0e0b07', accent: '#fbbf24', accent2: '#34d399', wall: '#fcd34d', floor: 'rgba(56, 42, 26, 0.58)', motes: 'lanterns' },
  { id: 10, name: 'Gilded Lattice', bg0: '#14120e', bg1: '#27231a', bg2: '#0a0907', accent: '#f59e0b', accent2: '#34d399', wall: '#fbbf24', floor: 'rgba(44, 38, 28, 0.62)', motes: 'grid' },
  { id: 11, name: 'Emerald Canopy', bg0: '#0a1c13', bg1: '#143825', bg2: '#050f0a', accent: '#34d399', accent2: '#a7f3d0', wall: '#6ee7b7', floor: 'rgba(20, 58, 38, 0.6)', motes: 'fireflies' },
  { id: 12, name: 'Amethyst Drift', bg0: '#180d20', bg1: '#2f183d', bg2: '#0c0610', accent: '#e879f9', accent2: '#fb923c', wall: '#f0abfc', floor: 'rgba(50, 26, 66, 0.58)', motes: 'nebula' },
  { id: 13, name: 'Terracotta Garden', bg0: '#211510', bg1: '#3c251c', bg2: '#110a08', accent: '#fb923c', accent2: '#4de8b0', wall: '#fdba74', floor: 'rgba(66, 40, 30, 0.58)', motes: 'stars' },
  { id: 14, name: 'Crimson Dusk', bg0: '#1c0f16', bg1: '#351b29', bg2: '#0e070b', accent: '#fb7185', accent2: '#fbbf24', wall: '#fda4af', floor: 'rgba(58, 28, 44, 0.6)', motes: 'aurora' },
  { id: 15, name: 'Obsidian Velvet', bg0: '#13100d', bg1: '#241e17', bg2: '#090706', accent: '#fbbf24', accent2: '#34d399', wall: '#f5c26b', floor: 'rgba(40, 32, 24, 0.62)', motes: 'rings' },
  { id: 16, name: 'Cinnabar Kiln', bg0: '#200f0b', bg1: '#3d1c14', bg2: '#100705', accent: '#f97316', accent2: '#fde047', wall: '#fb923c', floor: 'rgba(68, 30, 20, 0.6)', motes: 'embers' },
  { id: 17, name: 'Moss & Brass', bg0: '#141a10', bg1: '#26331d', bg2: '#0a0d08', accent: '#a3e635', accent2: '#fbbf24', wall: '#bef264', floor: 'rgba(42, 56, 30, 0.58)', motes: 'spores' },
  { id: 18, name: 'Apricot Dawn', bg0: '#221712', bg1: '#3f2a20', bg2: '#120c09', accent: '#fdba74', accent2: '#6ee7b7', wall: '#fed7aa', floor: 'rgba(70, 46, 34, 0.56)', motes: 'lanterns' },
  { id: 19, name: 'Bronze Astrolabe', bg0: '#18130d', bg1: '#2f2418', bg2: '#0c0906', accent: '#eab308', accent2: '#f472b6', wall: '#facc15', floor: 'rgba(52, 40, 26, 0.6)', motes: 'rings' },
  { id: 20, name: 'Malachite Vault', bg0: '#091b14', bg1: '#123628', bg2: '#040e0a', accent: '#2dd4bf', accent2: '#fbbf24', wall: '#5eead4', floor: 'rgba(18, 56, 44, 0.6)', motes: 'caustics' },
  { id: 21, name: 'Garnet Prism', bg0: '#1d0d13', bg1: '#381723', bg2: '#0f0609', accent: '#f43f5e', accent2: '#fde047', wall: '#fb7185', floor: 'rgba(62, 24, 38, 0.6)', motes: 'shards' },
  { id: 22, name: 'Saffron Aurora', bg0: '#1a140b', bg1: '#332614', bg2: '#0d0a05', accent: '#fbbf24', accent2: '#4de8b0', wall: '#fde047', floor: 'rgba(58, 44, 22, 0.58)', motes: 'aurora' },
  { id: 23, name: 'Plum Observatory', bg0: '#180f1d', bg1: '#2d1c37', bg2: '#0c070f', accent: '#c084fc', accent2: '#f59e0b', wall: '#d8b4fe', floor: 'rgba(48, 30, 58, 0.6)', motes: 'stars' },
]);

export function getWorld(worldId = 0) {
  const idx = ((Number(worldId) || 0) % WORLDS.length + WORLDS.length) % WORLDS.length;
  return WORLDS[idx];
}

export function createProceduralParams(seed = 1337) {
  let s = (Number(seed) >>> 0) || 0x9e3779b9;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    fx: 1.3 + next() * 2.1,
    fy: 1.3 + next() * 2.1,
    wx: 0.7 + next() * 1.1,
    wy: 0.6 + next() * 1.0,
    phase: next() * TAU,
    twist: (next() - 0.5) * 0.24,
    tiltX: (next() - 0.5) * 0.24,
    tiltY: (next() - 0.5) * 0.22,
    dome: (next() - 0.5) * 0.22,
  };
}

/**
 * Build a lightweight list of normalized (u, v) elevation influencers directly from live
 * maze mechanics so Energy Wells dome up, Drains depress down, Portals carve funnels,
 * and Tide Gates pulse concentric rings in the 3D surface!
 */
export function buildMechanicElevationField(maze, playState = null) {
  if (!maze) return null;
  const m = maze.mechanics || {};
  const size = maze.size || 6;
  const nodes = [];
  const toUV = cell => [((cell % size + 0.5) / size) * 2 - 1, ((Math.floor(cell / size) + 0.5) / size) * 2 - 1];

  if (m.energy) {
    for (let i = 0; i < m.energy.length; i += 1) {
      const e = m.energy[i];
      const collected = e.delta > 0 && playState && (playState.collectedMask & (1 << i)) !== 0;
      if (collected) continue;
      const [u, v] = toUV(e.cell);
      nodes.push({ u, v, amp: e.delta > 0 ? 0.14 : -0.17, radius: 0.42, pulse: e.delta > 0 ? 2.2 : -3.0 });
    }
  }
  if (m.portals) {
    for (let i = 0; i < m.portals.length; i += 1) {
      const p = m.portals[i];
      for (const c of [p.a, p.b]) {
        const [u, v] = toUV(c);
        nodes.push({ u, v, amp: -0.16, radius: 0.44, pulse: 2.8 });
      }
    }
  }
  if (m.gates) {
    const step = playState?.step ?? 0;
    for (let i = 0; i < m.gates.length; i += 1) {
      const g = m.gates[i];
      if (g.period && g.period > 1) {
        const openNext = g.openPhases.includes((step + 1) % g.period);
        const [u, v] = toUV(g.cell);
        nodes.push({ u, v, amp: openNext ? 0.1 : -0.11, radius: 0.36, pulse: 3.4 });
      }
    }
  }
  if (m.prisms) {
    for (let i = 0; i < m.prisms.length; i += 1) {
      const [u, v] = toUV(m.prisms[i].cell);
      nodes.push({ u, v, amp: 0.13, radius: 0.38, pulse: 2.5 });
    }
  }
  return nodes.length ? nodes : null;
}

/**
 * Project normalized grid coordinate (u, v) in [-1, 1] onto 2D viewport pixel (x, y, z, scale)
 * through a living 3D morphing manifold, mechanic-coupled elevation field, gameplay shockwave ripples,
 * and optional vertical extrusion height `zOffset` (used for real 3D extruded walls!).
 */
export function projectManifoldPoint(
  u,
  v,
  t,
  presentation,
  viewport,
  ripples = null,
  motionScale = 1,
  elevationField = null,
  zOffset = 0,
) {
  const amp = (presentation?.morphAmplitude ?? 0.38) * motionScale;
  const mId = ((presentation?.manifoldId ?? 0) % 16 + 16) % 16;

  let x = u;
  let y = v;
  let z = zOffset;

  // Give even flat mode a tiny architectural tilt when walls are extruded so 3D depth reads cleanly
  let pitch = zOffset !== 0 ? 0.16 : 0;
  let roll = 0;
  let yaw = 0;

  if (amp > 0.001) {
    const r = Math.hypot(u, v);
    const angle = Math.atan2(v, u);

    switch (mId) {
      case 0: // Sunlit Ripple
        z += Math.sin(u * 2.3 + t * 1.35) * Math.cos(v * 2.1 - t * 1.1) * 0.14 * amp;
        pitch = 0.14 + Math.sin(t * 0.65) * 0.1 * amp;
        roll = Math.cos(t * 0.55) * 0.08 * amp;
        break;
      case 1: // Amber Swell
        z += (Math.sin(u * 2.6 + t * 1.55) * 0.16 + Math.cos(v * 2.2 - t * 1.2) * 0.13) * amp;
        pitch = 0.2 * amp + Math.sin(t * 0.7) * 0.1 * amp;
        roll = Math.cos(t * 0.55) * 0.12 * amp;
        break;
      case 2: // Orbital Plane
        pitch = 0.16 + Math.sin(t * 0.72) * 0.2 * amp;
        roll = Math.cos(t * 0.62) * 0.18 * amp;
        yaw = Math.sin(t * 0.44) * 0.09 * amp;
        z += Math.cos(r * 2.8 - t * 1.6) * 0.12 * amp;
        break;
      case 3: // Hyperbolic Saddle
        z += (u * u - v * v) * 0.24 * Math.sin(t * 0.95) * amp + Math.sin((u + v) * 2.0 + t * 1.3) * 0.08 * amp;
        pitch = 0.18 * amp + 0.08;
        roll = Math.sin(t * 0.5) * 0.12 * amp;
        break;
      case 4: // Toroidal Arch
        z += (Math.cos(u * 1.45) * 0.22 + Math.cos(v * 1.35) * 0.14) * (0.65 + 0.35 * Math.sin(t * 1.1)) * amp;
        pitch = 0.22 * amp + Math.cos(t * 0.6) * 0.08 * amp;
        break;
      case 5: { // Vortex Twirl
        const tw = Math.sin(t * 0.85) * 0.14 * amp * (1 - r * 0.35);
        const ca = Math.cos(tw);
        const sa = Math.sin(tw);
        x = u * ca - v * sa;
        y = u * sa + v * ca;
        z += Math.sin(r * 3.6 - t * 2.1 + angle * 2) * 0.11 * amp;
        pitch = 0.16 * amp + 0.08;
        break;
      }
      case 6: // Floating Pavilion
        z += (0.08 * Math.sin(t * 1.1) + 0.06 * Math.cos((u - v) * 1.8 + t * 0.9)) * amp;
        pitch = 0.15 + Math.sin(t * 0.55) * 0.06 * amp;
        roll = Math.cos(t * 0.45) * 0.06 * amp;
        break;
      case 7: // Prism Facet
        z += (Math.abs(u) + Math.abs(v) - 0.85) * -0.18 * Math.cos(t * 0.9) * amp + Math.sin(u * 3 - v * 2 + t * 1.4) * 0.07 * amp;
        pitch = 0.18 * amp + 0.08;
        yaw = Math.sin(t * 0.5) * 0.08 * amp;
        break;
      case 8: // Gravity Well
        z += (-0.28 * Math.exp(-r * r * 1.7) * (0.7 + 0.3 * Math.sin(t * 1.5)) + 0.08 * Math.sin(r * 4.5 - t * 2.2)) * amp;
        pitch = 0.22 * amp + 0.08;
        roll = Math.sin(t * 0.52) * 0.1 * amp;
        break;
      case 9: // Harmonic Ribbon
        z += Math.sin((u * 1.9 + v * 1.9) * 1.4 - t * 1.8) * 0.17 * amp;
        pitch = 0.12 + Math.cos(t * 0.65) * 0.16 * amp;
        roll = Math.sin(t * 0.58) * 0.14 * amp;
        break;
      case 10: // Gyroscopic Gimbal
        pitch = 0.12 + Math.sin(t * 0.88) * 0.22 * amp;
        roll = Math.cos(t * 0.74) * 0.2 * amp;
        yaw = Math.sin(t * 0.48) * 0.1 * amp;
        z += Math.sin(u * 2.2 - t * 1.2) * Math.sin(v * 2.2 + t * 1.1) * 0.1 * amp;
        break;
      case 12: { // Möbius Wave
        const shear = Math.sin(v * 1.7 + t * 1.1) * 0.09 * amp;
        x = u + shear * v;
        z += Math.sin(u * 2.5 + v * 1.6 - t * 1.5) * 0.16 * amp;
        pitch = 0.18 * amp + 0.08;
        roll = Math.sin(t * 0.66) * 0.13 * amp;
        break;
      }
      case 13: // Helix Basin
        z += (Math.sin(angle * 2 + r * 3.2 - t * 1.9) * 0.14 - 0.12 * Math.exp(-r * r * 2)) * amp;
        pitch = 0.2 * amp + 0.08;
        yaw = Math.cos(t * 0.42) * 0.07 * amp;
        break;
      case 14: // Crystalline Dome
        z += (0.2 * Math.cos(r * 1.25) * (0.78 + 0.22 * Math.sin(t * 1.05))) * amp;
        pitch = 0.16 + Math.sin(t * 0.5) * 0.07 * amp;
        roll = Math.cos(t * 0.48) * 0.07 * amp;
        break;
      case 15: // Magnetic Attractor
        z += (Math.sin(Math.hypot(u - 0.45, v) * 4.2 - t * 2) - Math.sin(Math.hypot(u + 0.45, v) * 4.2 - t * 2)) * 0.11 * amp;
        pitch = 0.19 * amp + 0.08;
        roll = Math.cos(t * 0.6) * 0.12 * amp;
        break;
      default: { // 11: Quantum Procedural
        const p = presentation?._proc || (presentation && (presentation._proc = createProceduralParams(presentation.proceduralSeed))) || createProceduralParams(1337);
        z += (
          Math.sin(u * p.fx + t * p.wx + p.phase) * 0.12
          + Math.cos(v * p.fy - t * p.wy) * 0.12
          + (1 - r * r) * p.dome
        ) * amp;
        const tw = Math.sin(t * 0.72 + p.phase) * p.twist * amp;
        const ca = Math.cos(tw);
        const sa = Math.sin(tw);
        x = u * ca - v * sa;
        y = u * sa + v * ca;
        pitch = p.tiltX * Math.sin(t * 0.6 + p.phase) * amp + 0.16;
        roll = p.tiltY * Math.cos(t * 0.52) * amp;
        break;
      }
    }

    // Functional mechanic-coupled elevation (domed energy wells, depressed drains, portal funnels)
    if (elevationField && elevationField.length) {
      for (let i = 0; i < elevationField.length; i += 1) {
        const node = elevationField[i];
        const d2 = (u - node.u) * (u - node.u) + (v - node.v) * (v - node.v);
        const r2 = node.radius * node.radius;
        if (d2 > r2 * 4) continue;
        const beat = 0.8 + 0.2 * Math.sin(t * node.pulse);
        z += node.amp * beat * Math.exp(-d2 / r2) * Math.min(1, amp + 0.45);
      }
    }

    // Live gameplay shockwave ripples
    if (ripples && ripples.length) {
      for (let i = 0; i < ripples.length; i += 1) {
        const rp = ripples[i];
        const age = t - rp.birth;
        if (age < 0 || age > 1.35) continue;
        const dist = Math.hypot(u - rp.u, v - rp.v);
        const radius = age * 2.35;
        const band = Math.exp(-Math.pow((dist - radius) * 5.2, 2));
        const decay = 1 - age / 1.35;
        z += band * decay * rp.strength * 0.24;
      }
    }
  } else if (ripples && ripples.length) {
    for (let i = 0; i < ripples.length; i += 1) {
      const rp = ripples[i];
      const age = t - rp.birth;
      if (age < 0 || age > 0.9) continue;
      const dist = Math.hypot(u - rp.u, v - rp.v);
      const band = Math.exp(-Math.pow((dist - age * 2.1) * 5.5, 2));
      z += band * (1 - age / 0.9) * rp.strength * 0.08;
    }
  }

  // 3D rotation (yaw, pitch, roll)
  if (yaw) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const nx = x * cy - y * sy;
    const ny = x * sy + y * cy;
    x = nx;
    y = ny;
  }
  if (pitch) {
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const ny = y * cp - z * sp;
    const nz = y * sp + z * cp;
    y = ny;
    z = nz;
  }
  if (roll) {
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const nx = x * cr + z * sr;
    const nz = -x * sr + z * cr;
    x = nx;
    z = nz;
  }

  const camDist = 3.6;
  const persp = camDist / Math.max(1.35, camDist - z);
  const px = viewport.cx + x * viewport.half * persp;
  const py = viewport.cy + y * viewport.half * persp;
  return { x: px, y: py, z, scale: persp };
}

/**
 * Draw rich multi-layered 60fps living world atmosphere with zero per-frame object allocations.
 */
export function drawWorldBackdrop(ctx, width, height, t, world, motionScale = 1) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const rad = Math.hypot(cx, cy);
  const phase = t * motionScale;

  // 1. Living breathing radial atmosphere
  const grad = ctx.createRadialGradient(
    cx + Math.sin(phase * 0.35) * width * 0.1,
    cy + Math.cos(phase * 0.28) * height * 0.09,
    rad * 0.05,
    cx,
    cy,
    rad * 1.08,
  );
  grad.addColorStop(0, world.bg1);
  grad.addColorStop(0.56, world.bg0);
  grad.addColorStop(1, world.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  // 2. Specialized kinetic architectural backdrop motif
  if (world.motes === 'aurora') {
    for (let band = 0; band < 3; band += 1) {
      ctx.beginPath();
      const baseY = height * (0.22 + band * 0.27);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= width; x += width / 14) {
        const y = baseY + Math.sin(x * 0.0085 + phase * (0.55 + band * 0.2) + band * 1.8) * (30 + band * 10);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = band % 2 === 0 ? `${world.accent}22` : `${world.accent2}1c`;
      ctx.lineWidth = 36 - band * 6;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else if (world.motes === 'rings') {
    for (let i = 0; i < 5; i += 1) {
      const r = Math.min(width, height) * (0.18 + i * 0.115) + Math.sin(phase * 0.7 + i) * 6;
      const a0 = phase * (0.16 - i * 0.032) * (i % 2 === 0 ? 1 : -1);
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a0 + Math.PI * 1.48);
      ctx.strokeStyle = i % 2 === 0 ? `${world.accent}24` : `${world.accent2}1d`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  } else if (world.motes === 'caustics') {
    for (let i = 0; i < 4; i += 1) {
      const r = ((phase * 34 + i * width * 0.22) % (width * 0.85)) + 24;
      const alpha = Math.max(0, 1 - r / (width * 0.88)) * 0.22;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(phase * 0.4 + i) * 28, cy + Math.cos(phase * 0.35 + i) * 24, r, 0, TAU);
      ctx.strokeStyle = i % 2 === 0 ? world.accent : world.accent2;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (world.motes === 'grid') {
    ctx.strokeStyle = `${world.accent}16`;
    ctx.lineWidth = 1;
    const step = Math.max(36, Math.min(width, height) / 10);
    const offset = (phase * 14) % step;
    for (let x = offset; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = offset; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (world.motes === 'nebula') {
    for (let i = 0; i < 3; i += 1) {
      const nx = cx + Math.cos(phase * 0.22 + i * 2.1) * width * 0.28;
      const ny = cy + Math.sin(phase * 0.19 + i * 1.7) * height * 0.26;
      const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, Math.min(width, height) * 0.38);
      ng.addColorStop(0, i % 2 === 0 ? `${world.accent}20` : `${world.accent2}1a`);
      ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng;
      ctx.fillRect(0, 0, width, height);
    }
  } else if (world.motes === 'shards') {
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * TAU + phase * 0.08;
      const dist = Math.min(width, height) * 0.39;
      const sx = cx + Math.cos(ang) * dist;
      const sy = cy + Math.sin(ang) * dist;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang + phase * 0.2);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 18);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.strokeStyle = i % 2 === 0 ? `${world.accent}24` : `${world.accent2}1f`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Parallax drifting luminous motes (34 deterministic particles + subtle constellation links)
  const count = 34;
  let prevMx = 0;
  let prevMy = 0;
  for (let i = 0; i < count; i += 1) {
    const h1 = ((i * 73 + world.id * 31) % 97) / 97;
    const h2 = ((i * 41 + world.id * 17) % 89) / 89;
    const speed = 0.015 + (i % 5) * 0.006;
    let mx;
    let my;
    if (world.motes === 'embers' || world.motes === 'lanterns' || world.motes === 'spores') {
      mx = ((h1 + Math.sin(phase * 0.65 + i) * 0.035) % 1 + 1) % 1 * width;
      my = ((h2 - phase * speed) % 1 + 1) % 1 * height;
    } else {
      mx = ((h1 + Math.cos(phase * (0.24 + (i % 3) * 0.11) + i) * 0.06) % 1 + 1) % 1 * width;
      my = ((h2 + Math.sin(phase * (0.21 + (i % 4) * 0.09) + i * 1.4) * 0.06) % 1 + 1) % 1 * height;
    }
    const pulse = 0.44 + 0.56 * (0.5 + 0.5 * Math.sin(phase * 1.9 + i * 1.3));
    const radius = (world.motes === 'lanterns' ? 3.2 : 1.6) + (i % 3) * 0.9;

    if (world.motes === 'stars' && i > 0 && i % 4 !== 0 && Math.hypot(mx - prevMx, my - prevMy) < width * 0.22) {
      ctx.beginPath();
      ctx.moveTo(prevMx, prevMy);
      ctx.lineTo(mx, my);
      ctx.strokeStyle = `${world.accent}18`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    prevMx = mx;
    prevMy = my;

    ctx.beginPath();
    ctx.arc(mx, my, radius, 0, TAU);
    ctx.fillStyle = i % 3 === 0 ? world.accent2 : world.accent;
    ctx.globalAlpha = pulse * 0.36;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Procedural Web Audio pentatonic synthesizer with organic pitch variation.
 */
export class MazeSound {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
    this.stepCounter = 0;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try { this.ctx = new AudioCtx(); } catch { return null; }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, { duration = 0.11, type = 'sine', gain = 0.06, slideTo = null, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(event) {
    if (!this.enabled) return;
    const jitter = 0.96 + ((this.stepCounter * 37) % 9) * 0.01;
    switch (event) {
      case 'step': {
        this.stepCounter += 1;
        const pent = [392.0, 440.0, 493.88, 523.25, 587.33];
        const base = pent[this.stepCounter % pent.length] * jitter;
        this.tone(base, { duration: 0.075, type: 'triangle', gain: 0.042, slideTo: base * 1.12 });
        break;
      }
      case 'switch':
        this.tone(523.25, { duration: 0.11, type: 'sine', gain: 0.06 });
        this.tone(659.25, { duration: 0.15, type: 'triangle', gain: 0.055, delay: 0.055 });
        this.tone(783.99, { duration: 0.16, type: 'sine', gain: 0.045, delay: 0.11 });
        break;
      case 'warp':
        this.tone(293.66, { duration: 0.24, type: 'sine', gain: 0.065, slideTo: 880 });
        this.tone(587.33, { duration: 0.2, type: 'triangle', gain: 0.042, slideTo: 1174.66, delay: 0.045 });
        break;
      case 'prism':
        this.tone(587.33, { duration: 0.17, type: 'triangle', gain: 0.06 });
        this.tone(880, { duration: 0.22, type: 'sine', gain: 0.05, delay: 0.05 });
        this.tone(1174.66, { duration: 0.2, type: 'sine', gain: 0.036, delay: 0.1 });
        break;
      case 'energy':
        this.tone(659.25, { duration: 0.12, type: 'sine', gain: 0.055, slideTo: 880 });
        break;
      case 'drain':
        this.tone(260, { duration: 0.16, type: 'sawtooth', gain: 0.032, slideTo: 155 });
        break;
      case 'goal':
        this.tone(523.25, { duration: 0.14, type: 'triangle', gain: 0.065 });
        this.tone(659.25, { duration: 0.15, type: 'triangle', gain: 0.06, delay: 0.075 });
        this.tone(783.99, { duration: 0.18, type: 'sine', gain: 0.065, delay: 0.15 });
        this.tone(1046.5, { duration: 0.28, type: 'sine', gain: 0.062, delay: 0.225 });
        break;
      case 'hit':
        this.tone(587.33, { duration: 0.12, type: 'sine', gain: 0.065 });
        this.tone(880, { duration: 0.18, type: 'triangle', gain: 0.06, delay: 0.065 });
        break;
      case 'false':
        this.tone(220, { duration: 0.17, type: 'triangle', gain: 0.05, slideTo: 160 });
        break;
      case 'blocked':
        this.tone(170 * jitter, { duration: 0.085, type: 'sine', gain: 0.045, slideTo: 118 });
        break;
      default:
        break;
    }
  }
}
