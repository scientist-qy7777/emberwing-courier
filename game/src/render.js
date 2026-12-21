// Scene renderer: dawn sky, layered ridges, perspective valley, rings and runway.
import { clamp, lerp, mulberry32 } from './config.js';
import { featuresNear, project, ridgeProfile, runwayZ } from './world.js';

const ridges = [ridgeProfile(11, 26, 120), ridgeProfile(23, 22, 86), ridgeProfile(37, 18, 54)];

export function drawScene(ctx, state, t) {
  const m = state.mission;
  const horizon = 408 + state.pitchVis * 60;
  drawSky(ctx, state, horizon, t);
  drawRidges(ctx, state, horizon);
  drawTerrain(ctx, state, horizon, t);
  drawFeatures(ctx, state, t);
  drawRunway(ctx, state);
  drawRings(ctx, state, t);
  drawClouds(ctx, state, t);
  drawParticles(ctx, state);
  if (m.dusk > 0.4) drawVignette(ctx, m.dusk);
}

function drawSky(ctx, state, horizon, t) {
  const m = state.mission;
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 60);
  g.addColorStop(0, m.sky[0]); g.addColorStop(0.45, m.sky[1]);
  g.addColorStop(0.78, m.sky[2]); g.addColorStop(1, m.sky[3]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, horizon + 62);
  // stars fade in with dusk
  if (m.dusk > 0.05) {
    const rand = mulberry32(99);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 130; i++) {
      const x = rand() * 1280, y = rand() * horizon * 0.62;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.7 + i));
      ctx.globalAlpha = m.dusk * tw * (1 - y / horizon);
      ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }
  // sun / moon low over the valley, drifting with heading
  const sx = 640 - Math.sin(state.heading * Math.PI / 180) * 260 - state.planeX * 0.12;
  const sy = horizon - 128 + m.dusk * 46;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 240);
  glow.addColorStop(0, m.dusk > 0.5 ? 'rgba(255,217,236,0.55)' : 'rgba(255,220,150,0.75)');
  glow.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 240, sy - 240, 480, 480);
  ctx.fillStyle = m.sun;
  ctx.beginPath(); ctx.arc(sx, sy, m.dusk > 0.5 ? 30 : 42, 0, Math.PI * 2); ctx.fill();
  if (m.dusk > 0.5) { // crescent shadow
    ctx.fillStyle = m.sky[1];
    ctx.beginPath(); ctx.arc(sx + 16, sy - 8, 26, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRidges(ctx, state, horizon) {
  const layers = [
    { pts: ridges[0], color: 'rgba(74,64,120,0.75)', snow: 'rgba(255,240,230,0.9)', par: 0.015, base: 6 },
    { pts: ridges[1], color: 'rgba(52,74,96,0.88)', snow: 'rgba(240,248,255,0.75)', par: 0.035, base: 16 },
    { pts: ridges[2], color: '#2c4a3e', snow: null, par: 0.07, base: 30 },
  ];
  for (const L of layers) {
    const off = -state.planeX * L.par - state.dist * L.par * 0.4;
    ctx.fillStyle = L.color;
    ctx.beginPath();
    ctx.moveTo(-60, horizon + L.base);
    const step = 1400 / (L.pts.length - 1);
    L.pts.forEach((h, i) => ctx.lineTo(-60 + i * step + (off % step), horizon + L.base - h));
    ctx.lineTo(1340, horizon + L.base); ctx.closePath(); ctx.fill();
    if (L.snow) {
      ctx.fillStyle = L.snow;
      L.pts.forEach((h, i) => {
        if (h < 62) return;
        const x = -60 + i * step + (off % step), y = horizon + L.base - h;
        ctx.beginPath();
        ctx.moveTo(x - 17, y + 15); ctx.lineTo(x, y); ctx.lineTo(x + 17, y + 15);
        ctx.lineTo(x + 6, y + 11); ctx.lineTo(x, y + 17); ctx.lineTo(x - 7, y + 10);
        ctx.closePath(); ctx.fill();
      });
    }
  }
}

function drawTerrain(ctx, state, horizon, t) {
  const m = state.mission;
  const g = ctx.createLinearGradient(0, horizon, 0, 720);
  if (m.dusk > 0.5) { g.addColorStop(0, '#1d2b3a'); g.addColorStop(0.4, '#17301f'); g.addColorStop(1, '#0d2013'); }
  else if (m.dusk > 0.1) { g.addColorStop(0, '#7a8a4a'); g.addColorStop(0.35, '#4a7a3d'); g.addColorStop(1, '#274d24'); }
  else { g.addColorStop(0, '#9db86a'); g.addColorStop(0.35, '#5d9448'); g.addColorStop(1, '#2f6128'); }
  ctx.fillStyle = g; ctx.fillRect(0, horizon + 8, 1280, 720 - horizon);

  // perspective ground bands rushing beneath (speed lines of fields)
  const band = 300;
  const startZ = Math.floor(state.dist / band) * band;
  for (let i = 0; i < 16; i++) {
    const z = startZ + i * band;
    const p1 = project(state, -2600, -190, z);
    const p2 = project(state, 2600, -190, z + band);
    if (!p1 || !p2) continue;
    const seg = Math.floor(z / band);
    ctx.fillStyle = seg % 2 === 0 ? 'rgba(255,235,170,0.10)' : 'rgba(10,40,16,0.13)';
    ctx.beginPath();
    ctx.moveTo(0, clamp(p1.y, horizon, 760)); ctx.lineTo(1280, clamp(p1.y, horizon, 760));
    ctx.lineTo(1280, clamp(p2.y, horizon, 760)); ctx.lineTo(0, clamp(p2.y, horizon, 760));
    ctx.closePath(); ctx.fill();
  }
  // valley road converging to the runway town
  ctx.strokeStyle = m.dusk > 0.5 ? 'rgba(255,210,140,0.5)' : 'rgba(240,225,190,0.55)';
  ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const z = state.dist + 80 + i * 190;
    const wx = Math.sin(z * 0.0011) * 330;
    const p = project(state, wx, -190, z);
    if (!p) continue;
    if (i === 0) ctx.moveTo(p.x, Math.min(p.y, 740)); else ctx.lineTo(p.x, Math.max(p.y, horizon + 4));
  }
  ctx.stroke();
  void t;
}

function drawFeatures(ctx, state, t) {
  const feats = featuresNear(state.dist + 60, state.dist + 5200, state.seed)
    .map((f) => ({ f, p: project(state, f.x, -190, f.z) }))
    .filter((o) => o.p && o.p.y > 330 && o.p.y < 780 && o.p.x > -260 && o.p.x < 1540)
    .sort((a, b) => b.p.dz - a.p.dz);
  for (const { f, p } of feats) {
    const s = clamp(p.s, 0.02, 2.6) * f.scale;
    if (f.kind === 'pine') drawPine(ctx, p.x, p.y, s, state.mission.dusk);
    else if (f.kind === 'house') drawHouse(ctx, p.x, p.y, s, f.hue, state.mission.dusk, t);
    else if (f.kind === 'rock') drawRock(ctx, p.x, p.y, s);
    else if (f.kind === 'lantern') drawLantern(ctx, p.x, p.y, s, t);
    else if (f.kind === 'river') {
      ctx.fillStyle = state.mission.dusk > 0.5 ? 'rgba(120,180,255,0.35)' : 'rgba(140,210,255,0.5)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 130 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
    } else if (f.kind === 'field') {
      ctx.fillStyle = f.hue < 0.5 ? 'rgba(255,205,90,0.20)' : 'rgba(120,200,110,0.20)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 170 * s, 17 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawPine(ctx, x, y, s, dusk) {
  const h = 74 * s;
  ctx.fillStyle = '#4a3220'; ctx.fillRect(x - 2.5 * s, y - h * 0.22, 5 * s, h * 0.22);
  ctx.fillStyle = dusk > 0.5 ? '#12351f' : '#1e5631';
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s, yy = y - h * (0.2 + i * 0.27);
    ctx.beginPath(); ctx.moveTo(x - w, yy); ctx.lineTo(x, yy - h * 0.42); ctx.lineTo(x + w, yy); ctx.closePath(); ctx.fill();
  }
}
function drawHouse(ctx, x, y, s, hue, dusk, t) {
  const w = 54 * s, h = 34 * s;
  ctx.fillStyle = hue < 0.5 ? '#e8dcc4' : '#d9b48f';
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = '#8c3b2e';
  ctx.beginPath(); ctx.moveTo(x - w * 0.62, y - h); ctx.lineTo(x, y - h * 1.75); ctx.lineTo(x + w * 0.62, y - h); ctx.closePath(); ctx.fill();
  const lit = dusk > 0.15 || Math.sin(t * 0.7 + x) > 0.2;
  ctx.fillStyle = lit ? '#ffd166' : '#5a6b7d';
  ctx.fillRect(x - w * 0.3, y - h * 0.72, w * 0.18, h * 0.3);
  ctx.fillRect(x + w * 0.12, y - h * 0.72, w * 0.18, h * 0.3);
  if (dusk > 0.4 && lit) {
    const g = ctx.createRadialGradient(x, y - h * 0.5, 0, x, y - h * 0.5, 44 * s);
    g.addColorStop(0, 'rgba(255,209,102,0.4)'); g.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - h * 0.5, 44 * s, 0, Math.PI * 2); ctx.fill();
  }
}
function drawRock(ctx, x, y, s) {
  ctx.fillStyle = '#6b7280';
  ctx.beginPath();
  ctx.moveTo(x - 30 * s, y); ctx.lineTo(x - 12 * s, y - 34 * s); ctx.lineTo(x + 14 * s, y - 26 * s);
  ctx.lineTo(x + 30 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 34 * s); ctx.lineTo(x + 2 * s, y - 30 * s); ctx.lineTo(x - 4 * s, y - 12 * s); ctx.closePath(); ctx.fill();
}
function drawLantern(ctx, x, y, s, t) {
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = Math.max(1, 3 * s);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46 * s); ctx.stroke();
  const flick = 0.85 + 0.15 * Math.sin(t * 9 + x);
  const g = ctx.createRadialGradient(x, y - 52 * s, 0, x, y - 52 * s, 30 * s * flick);
  g.addColorStop(0, 'rgba(255,180,84,0.85)'); g.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 52 * s, 30 * s * flick, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb454';
  ctx.beginPath(); ctx.ellipse(x, y - 52 * s, 7 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawRings(ctx, state, t) {
  const sorted = [...state.rings].sort((a, b) => b.z - a.z);
  for (const ring of sorted) {
    if (ring.state === 'passed' || ring.state === 'missed') continue;
    const p = project(state, ring.x, ring.y, ring.z);
    if (!p || p.dz > 5200) continue;
    const r = Math.max(4, ring.r * p.s * 1.55);
    const isNext = ring === state.rings[state.ringIndex];
    const pulse = isNext ? 1 + Math.sin(t * 5) * 0.045 : 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    // glow halo
    const halo = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.5);
    halo.addColorStop(0, 'rgba(255,150,60,0)');
    halo.addColorStop(0.75, isNext ? 'rgba(255,150,60,0.35)' : 'rgba(255,150,60,0.14)');
    halo.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 1.5 * pulse, 0, Math.PI * 2); ctx.fill();
    // ring body: ember torus with lantern beads
    ctx.lineWidth = Math.max(2, r * 0.13);
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#ffd166'); grad.addColorStop(0.5, '#ff7b33'); grad.addColorStop(1, '#c73e1d');
    ctx.strokeStyle = grad;
    ctx.globalAlpha = isNext ? 1 : 0.62;
    ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.strokeStyle = 'rgba(255,243,196,0.95)';
    ctx.beginPath(); ctx.arc(0, 0, r * pulse * 0.9, 0, Math.PI * 2); ctx.stroke();
    const beads = 12;
    for (let i = 0; i < beads; i++) {
      const a = (i / beads) * Math.PI * 2 + t * (isNext ? 0.7 : 0.15);
      const bx = Math.cos(a) * r * pulse, by = Math.sin(a) * r * pulse;
      ctx.fillStyle = i % 2 ? '#ffe8c2' : '#ffb454';
      ctx.beginPath(); ctx.arc(bx, by, Math.max(1.4, r * 0.055), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (isNext && p.dz < 2600) {
      // guidance chevrons toward the active ring
      ctx.save();
      ctx.fillStyle = 'rgba(255,209,102,0.9)';
      ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(p.dz)}m`, p.x, p.y + r + 26);
      ctx.restore();
    }
  }
}

export function drawRunway(ctx, state) {
  const rz = runwayZ(state.mission);
  const near = project(state, 0, -190, rz);
  const far = project(state, 0, -190, rz + 1500);
  if (!near || !far) return;
  const wNear = clamp(230 * near.s, 8, 640), wFar = clamp(230 * far.s, 3, 260);
  const yNear = Math.min(near.y, 780), yFar = Math.max(far.y, 380);
  // apron glow + strip
  ctx.fillStyle = '#2b2f36';
  ctx.beginPath();
  ctx.moveTo(near.x - wNear, yNear); ctx.lineTo(near.x + wNear, yNear);
  ctx.lineTo(far.x + wFar, yFar); ctx.lineTo(far.x - wFar, yFar);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1.5, wNear * 0.02);
  ctx.beginPath();
  ctx.moveTo(near.x - wNear * 0.92, yNear); ctx.lineTo(far.x - wFar * 0.92, yFar);
  ctx.moveTo(near.x + wNear * 0.92, yNear); ctx.lineTo(far.x + wFar * 0.92, yFar);
  ctx.stroke();
  // centreline dashes + threshold bars
  ctx.fillStyle = '#f8fafc';
  for (let i = 0; i < 9; i++) {
    const f0 = i / 9, f1 = f0 + 0.045;
    const x0 = lerp(near.x, far.x, f0), yy0 = lerp(yNear, yFar, f0), ww0 = lerp(wNear, wFar, f0);
    const x1 = lerp(near.x, far.x, f1), yy1 = lerp(yNear, yFar, f1), ww1 = lerp(wNear, wFar, f1);
    ctx.beginPath();
    ctx.moveTo(x0 - ww0 * 0.045, yy0); ctx.lineTo(x0 + ww0 * 0.045, yy0);
    ctx.lineTo(x1 + ww1 * 0.045, yy1); ctx.lineTo(x1 - ww1 * 0.045, yy1);
    ctx.closePath(); ctx.fill();
  }
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const bx = near.x + i * wNear * 0.22;
    ctx.fillRect(bx - wNear * 0.05, yNear - Math.max(3, wNear * 0.09), wNear * 0.1, Math.max(3, wNear * 0.09));
  }
  // edge lights (amber) + PAPI lights
  for (let i = 0; i <= 10; i++) {
    const f = i / 10;
    const x = lerp(near.x, far.x, f), y = lerp(yNear, yFar, f), w = lerp(wNear, wFar, f);
    for (const side of [-1, 1]) {
      const lx = x + side * w * 1.04;
      const g = ctx.createRadialGradient(lx, y, 0, lx, y, Math.max(4, w * 0.16));
      g.addColorStop(0, 'rgba(255,190,80,0.95)'); g.addColorStop(1, 'rgba(255,160,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, y, Math.max(4, w * 0.16), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(lx, y, Math.max(1.6, w * 0.03), 0, Math.PI * 2); ctx.fill();
    }
  }
  // windsock + tower silhouette at the threshold
  const tx = near.x + wNear * 1.5, ty = yNear;
  const ts = clamp(near.s, 0.05, 1.6);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(tx, ty - 92 * ts, 16 * ts, 92 * ts);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(tx - 4 * ts, ty - 108 * ts, 24 * ts, 16 * ts);
  ctx.fillStyle = '#ff7b33';
  ctx.beginPath();
  ctx.moveTo(tx - 34 * ts, ty - 78 * ts); ctx.lineTo(tx - 6 * ts, ty - 84 * ts); ctx.lineTo(tx - 6 * ts, ty - 72 * ts);
  ctx.closePath(); ctx.fill();
}

function drawClouds(ctx, state, t) {
  const rand = mulberry32(7);
  for (let i = 0; i < 16; i++) {
    const baseX = rand() * 1600 - 160;
    const y = 40 + rand() * 240;
    const drift = ((state.dist * (0.02 + rand() * 0.03) + t * (4 + rand() * 6)) % 1700);
    const x = baseX - drift * 0.25 - state.planeX * (0.05 + rand() * 0.1);
    const s = 0.45 + rand() * 1.05;
    const warm = state.mission.dusk > 0.1;
    ctx.fillStyle = warm ? 'rgba(255,205,180,0.34)' : 'rgba(255,255,255,0.55)';
    for (const [ox, oy, r] of [[0, 0, 44], [38, 6, 34], [-40, 8, 30], [8, -14, 30]]) {
      ctx.beginPath(); ctx.ellipse(x + ox * s, y + oy * s, r * s, r * 0.42 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = warm ? 'rgba(255,150,110,0.28)' : 'rgba(190,215,240,0.4)';
    ctx.beginPath(); ctx.ellipse(x, y + 16 * s, 52 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx, strength) {
  const g = ctx.createRadialGradient(640, 360, 320, 640, 360, 820);
  g.addColorStop(0, 'rgba(0,0,20,0)');
  g.addColorStop(1, `rgba(2,4,24,${0.42 * strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
}
