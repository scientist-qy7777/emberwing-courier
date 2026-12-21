// Valley world: deterministic terrain features the renderer projects each frame.
import { mulberry32, clamp } from './config.js';

export function makeRings(mission, seed) {
  const rand = mulberry32(seed);
  const rings = [];
  let x = 0, y = 0;
  for (let i = 0; i < mission.rings; i++) {
    x = clamp(x + (rand() - 0.5) * 260, -190, 190);
    y = clamp(y + (rand() - 0.5) * 150, -95, 95);
    rings.push({ x, y, z: 1400 + i * mission.spacing, r: mission.ringRadius, state: 'open' });
  }
  return rings;
}

export function runwayZ(mission) {
  return 1400 + mission.rings * mission.spacing + 1500;
}

// Ground features in world units: lateral x, along-track z, kind.
export function featuresNear(zFrom, zTo, seed) {
  const out = [];
  const seg = 220;
  const first = Math.floor(zFrom / seg), last = Math.ceil(zTo / seg);
  for (let s = first; s <= last; s++) {
    const rand = mulberry32(seed + s * 7919);
    const n = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < n; i++) {
      const side = rand() < 0.5 ? -1 : 1;
      const x = side * (140 + rand() * 900);
      const kind = rand();
      out.push({
        x, z: s * seg + rand() * seg,
        kind: kind < 0.55 ? 'pine' : kind < 0.78 ? 'house' : kind < 0.92 ? 'rock' : 'lantern',
        scale: 0.7 + rand() * 0.9, hue: rand(),
      });
    }
    // river glints near the centre line and field patches further out
    out.push({ x: Math.sin(s * 0.7) * 260, z: s * seg + 60, kind: 'river', scale: 1, hue: rand() });
    out.push({ x: (rand() - 0.5) * 1600, z: s * seg + 140, kind: 'field', scale: 1 + rand(), hue: rand() });
  }
  return out;
}

export function ridgeProfile(seed, count, amp) {
  const rand = mulberry32(seed);
  const pts = [];
  let y = 0.5;
  for (let i = 0; i <= count; i++) {
    y = clamp(y + (rand() - 0.5) * 0.55, 0.08, 1);
    pts.push(y * amp);
  }
  return pts;
}

// Project a world point (lateral x, vertical y, ahead z) to screen space.
// Camera sits behind/above the plane; plane offset shifts the world opposite.
export function project(state, wx, wy, wz) {
  const dz = wz - state.dist;
  if (dz < 12) return null;
  const f = 620 / dz;
  return {
    x: 640 + (wx - state.planeX) * f,
    y: 408 - (wy - state.planeY) * f + state.pitchVis * 60,
    s: f, dz,
  };
}
