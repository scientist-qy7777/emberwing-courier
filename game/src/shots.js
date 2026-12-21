// Deterministic screenshot scenes (?shot=start|play|landing|end): real game state, frozen.
import { runwayZ } from './world.js';

export function applyShot(state, shot, resetMission) {
  state.frozen = true;
  state.frozenT = 12.4;
  if (shot === 'start') {
    resetMission(0);
    state.mode = 'title';
    state.dist = 260; state.bank = -0.22; state.pitchVis = 0.18;
    state.altitude = 360; state.planeY = 15; state.speed = 186; state.heading = 32;
  } else if (shot === 'play') {
    resetMission(0);
    state.mode = 'fly';
    const ring = state.rings[2];
    state.rings[0].state = 'passed'; state.rings[1].state = 'passed';
    state.ringIndex = 2; state.score = 500; state.time = 47;
    state.dist = ring.z - 640;
    state.planeX = ring.x - 42; state.altitude = 330 + (ring.y - 14) * 2;
    state.planeY = (state.altitude - 330) * 0.5;
    state.bank = 0.34; state.pitchVis = 0.22; state.speed = 204; state.throttle = 0.72;
    state.heading = 47; state.fuel = 76; state.hull = 96;
    state.toast = { text: state.str.perfect, until: 99 };
  } else if (shot === 'landing') {
    resetMission(2);
    state.mode = 'fly'; state.phase = 'land';
    state.rings.forEach((r) => { r.state = 'passed'; });
    state.ringIndex = state.rings.length;
    state.score = 1750; state.time = 132;
    state.dist = runwayZ(state.mission) - 560;
    state.planeX = -14; state.altitude = 96; state.planeY = (96 - 330) * 0.5;
    state.bank = -0.1; state.pitchVis = -0.16; state.speed = 138; state.throttle = 0.34;
    state.heading = 8; state.fuel = 41; state.hull = 92;
  } else if (shot === 'end') {
    resetMission(0);
    state.mode = 'end'; state.phase = 'land';
    state.rings.forEach((r, i) => { r.state = i === 4 ? 'missed' : 'passed'; });
    state.ringIndex = state.rings.length;
    state.score = 1580; state.time = 104; state.best = Math.max(state.best, 1580);
    state.dist = runwayZ(state.mission) - 620;
    state.planeX = 0; state.altitude = 74; state.planeY = (74 - 330) * 0.5;
    state.bank = 0.05; state.pitchVis = -0.08; state.speed = 126; state.throttle = 0.3;
    state.heading = 4; state.fuel = 52; state.hull = 96;
    state.result = 'landed'; state.resultText = state.str.landed;
  }
}
