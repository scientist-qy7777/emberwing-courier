// Emberwing Courier — game loop, flight model, missions and input.
import { MISSIONS, STR, VIEW_W, VIEW_H, clamp } from './config.js';
import { makeRings } from './world.js';
import { drawScene } from './render.js';
import { drawAircraft } from './aircraft.js';
import { drawHud, drawTitle, drawEnd, drawPaused } from './hud.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';
import { stepFlight } from './flight.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sound = new SoundBank();
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261220);
const shot = params.get('shot');

const state = {
  mode: 'title', phase: 'fly', lang: params.get('lang') === 'zh' ? 'zh' : 'en',
  missionIndex: 0, mission: MISSIONS[0], seed,
  dist: 0, planeX: 0, planeY: 0, altitude: 330, speed: 168, heading: 24,
  bank: 0, pitch: 0, pitchVis: 0, throttle: 0.62, fuel: 100, hull: 100,
  rings: [], ringIndex: 0, score: 0, time: 0, windNow: 0, stalled: false,
  particles: [], toast: null, landingHint: '', result: '', resultText: '',
  best: loadBest(), frozen: false, warnAt: 0,
};
state.str = STR[state.lang];

const keys = new Set();
let pointer = null;

function loadBest() {
  try { return Number(localStorage.getItem('emberwing-best') || 0); } catch { return 0; }
}
function saveBest() {
  try { localStorage.setItem('emberwing-best', String(state.best)); } catch { /* offline file */ }
}

export function resetMission(index) {
  state.missionIndex = clamp(index, 0, MISSIONS.length - 1);
  state.mission = MISSIONS[state.missionIndex];
  state.phase = 'fly';
  state.dist = 0; state.planeX = 0; state.altitude = 330; state.planeY = 0;
  state.speed = 168; state.heading = 24; state.bank = 0; state.pitch = 0; state.pitchVis = 0;
  state.throttle = 0.62; state.fuel = state.mission.fuel; state.hull = 100;
  state.rings = makeRings(state.mission, seed + state.missionIndex * 101);
  state.ringIndex = 0; state.score = 0; state.time = 0; state.stalled = false;
  state.particles = []; state.toast = null; state.landingHint = '';
  state.result = ''; state.resultText = '';
}

function toast(text, t) { state.toast = { text, until: t + 1.6 }; }

function burst(x, y, color, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 190;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      r: 2 + Math.random() * 3.5, life: 0.7 + Math.random() * 0.7, color,
    });
  }
}

function readInput(dt) {
  let bank = 0, pitch = 0, throttleDelta = 0;
  if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
  if (keys.has('arrowright') || keys.has('d')) bank += 1;
  if (keys.has('arrowup') || keys.has('w')) pitch += 1;
  if (keys.has('arrowdown') || keys.has('s')) pitch -= 1;
  if (keys.has('shift')) throttleDelta += 0.55;
  if (keys.has('control')) throttleDelta -= 0.55;
  if (keys.has('r')) throttleDelta += 0.55;
  if (keys.has('f')) throttleDelta -= 0.55;
  if (pointer) {
    bank = clamp((pointer.x - VIEW_W / 2) / 330, -1, 1);
    pitch = clamp((VIEW_H / 2 - pointer.y) / 270, -1, 1);
  }
  void dt;
  return { bank, pitch, throttleDelta, brake: keys.has('b') || keys.has(' ') };
}

function handleEvents(t) {
  for (const ev of state.events) {
    if (ev.type === 'ring') {
      toast(ev.perfect ? state.str.perfect : state.str.good, t);
      burst(640, 408, ev.perfect ? '#ffd166' : '#ffb454', ev.perfect ? 42 : 26);
      sound.ring(ev.perfect);
    } else if (ev.type === 'miss') {
      toast(state.str.missed, t); sound.miss();
    } else if (ev.type === 'goaround') {
      state.landingHint = state.str.goAround; toast(state.str.goAround, t); sound.warn();
    } else if (ev.type === 'landed') {
      endMission('landed', state.str.landed); sound.fanfare();
      burst(640, 430, '#4ade80', 60); burst(520, 380, '#ffd166', 40); burst(760, 380, '#7dd3fc', 40);
    } else if (ev.type === 'crashed') {
      endMission('crashed', state.str.crashed); sound.thud();
      burst(640, 500, '#f97316', 55); burst(640, 500, '#64748b', 35);
    }
  }
  state.events = [];
}

function endMission(result, text) {
  state.mode = 'end'; state.result = result; state.resultText = text;
  if (state.score > state.best) { state.best = state.score; saveBest(); }
  statusEl.textContent = `${text} ${state.str.score} ${state.score}`;
}

function startFlight() {
  sound.ensure(); sound.click();
  resetMission(state.missionIndex);
  state.mode = 'fly';
  statusEl.textContent = state.mission.brief[state.lang];
}

function advanceFromEnd() {
  sound.ensure(); sound.click();
  if (state.result === 'landed' && state.missionIndex < MISSIONS.length - 1) {
    resetMission(state.missionIndex + 1);
  } else {
    resetMission(state.missionIndex);
  }
  state.mode = 'fly';
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === 'l') {
    state.lang = state.lang === 'en' ? 'zh' : 'en';
    state.str = STR[state.lang];
  }
  if (k === 'm') { sound.ensure(); sound.muted = !sound.muted; }
  if (k === 'p' && (state.mode === 'fly' || state.mode === 'pause')) {
    state.mode = state.mode === 'fly' ? 'pause' : 'fly';
  }
  if (state.mode === 'title' && ['1', '2', '3'].includes(k)) {
    resetMission(Number(k) - 1);
  }
  if (k === 'enter') {
    if (state.mode === 'title') startFlight();
    else if (state.mode === 'end') advanceFromEnd();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / VIEW_W, r.height / VIEW_H);
  return {
    x: (e.clientX - r.left - (r.width - VIEW_W * scale) / 2) / scale,
    y: (e.clientY - r.top - (r.height - VIEW_H * scale) / 2) / scale,
  };
}
canvas.addEventListener('pointerdown', (e) => {
  sound.ensure();
  if (state.mode === 'title') { startFlight(); return; }
  if (state.mode === 'end') { advanceFromEnd(); return; }
  pointer = pointerPos(e);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => { if (pointer) pointer = pointerPos(e); });
canvas.addEventListener('pointerup', () => { pointer = null; });
canvas.addEventListener('pointercancel', () => { pointer = null; });

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

resetMission(0);
state.events = [];
if (shot) applyShot(state, shot, resetMission);

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  const t = state.frozen ? state.frozenT : now / 1000;

  if (state.mode === 'fly' && !state.frozen) {
    state.events = [];
    stepFlight(state, readInput(dt), dt, t);
    handleEvents(t);
    if ((state.stalled || state.altitude < 45) && t - state.warnAt > 0.9) {
      state.warnAt = t; sound.warn();
    }
    // exhaust puffs
    if (Math.random() < 0.55) {
      state.particles.push({
        x: 640 + (Math.random() - 0.5) * 26, y: 596,
        vx: (Math.random() - 0.5) * 24, vy: 66 + Math.random() * 40,
        r: 2.5 + Math.random() * 3, life: 0.55, color: 'rgba(226,232,240,0.8)',
      });
    }
  }
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 26 * dt; p.life -= dt * 0.9;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  sound.setEngine(state.throttle, state.speed, state.mode === 'fly');

  // letterbox fit
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05081a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW_W * scale) / 2, (canvas.height - VIEW_H * scale) / 2);
  ctx.beginPath(); ctx.rect(0, 0, VIEW_W, VIEW_H); ctx.clip();

  drawScene(ctx, state, t);
  drawAircraft(ctx, state, t);
  if (state.mode === 'title') drawTitle(ctx, state, t);
  else {
    drawHud(ctx, state, t);
    if (state.mode === 'pause') drawPaused(ctx, state);
    if (state.mode === 'end') drawEnd(ctx, state);
  }
}
requestAnimationFrame(frame);
