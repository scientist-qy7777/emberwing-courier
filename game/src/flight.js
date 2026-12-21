// Flight model: throttle, lift/stall, bank, wind, fuel, rings and landing rules.
import { clamp, lerp } from './config.js';
import { runwayZ } from './world.js';

export function stepFlight(state, input, dt, t) {
  // input: {bank:-1..1, pitch:-1..1, throttleDelta, brake}
  const m = state.mission;
  state.time += dt;
  state.throttle = clamp(state.throttle + input.throttleDelta * dt, 0, 1);
  if (state.fuel <= 0) state.throttle = Math.max(0, state.throttle - dt * 0.5);

  const authority = clamp(state.speed / 150, 0.35, 1.25);
  state.bank = lerp(state.bank, input.bank * authority, 1 - Math.exp(-dt * 5.5));
  state.pitch = lerp(state.pitch, input.pitch * authority, 1 - Math.exp(-dt * 4.5));
  state.pitchVis = lerp(state.pitchVis, state.pitch, 1 - Math.exp(-dt * 6));

  const targetSpeed = state.throttle * 305 - state.pitch * 46 - (input.brake ? 85 : 0);
  state.speed += clamp(targetSpeed - state.speed, -95 * dt, 62 * dt);
  state.speed = clamp(state.speed, 0, 330);
  state.stalled = state.speed < 82 && state.altitude > 4;

  const lift = clamp((state.speed - 78) / 90, 0, 1);
  let climb = state.pitch * 92 * lift - (1 - lift) * 58;
  if (state.fuel <= 0) climb -= 16;
  state.altitude = clamp(state.altitude + climb * dt, 0, 720);
  state.planeY = (state.altitude - 330) * 0.5;

  state.windNow = Math.sin(state.time * 0.35 + state.dist * 0.0004) * m.wind;
  state.planeX = clamp(state.planeX + (state.bank * state.speed * 0.62 + state.windNow * 46) * dt, -285, 285);
  state.heading = (state.heading + state.bank * dt * 26 + 360) % 360;
  state.dist += (state.speed / 3.6) * dt * 2.35;

  state.fuel = Math.max(0, state.fuel - dt * (0.32 + state.throttle * 0.95));
  if (state.altitude < 16 && state.phase === 'fly') {
    state.hull = Math.max(0, state.hull - dt * 26);
  }

  // rings
  const ring = state.rings[state.ringIndex];
  if (ring && state.dist >= ring.z) {
    const dx = state.planeX - ring.x, dy = state.planeY - ring.y;
    const d = Math.hypot(dx, dy);
    if (d <= ring.r) {
      ring.state = 'passed';
      const perfect = d <= ring.r * 0.45;
      state.score += perfect ? 250 : 150;
      state.events.push({ type: 'ring', perfect });
    } else {
      ring.state = 'missed';
      state.hull = Math.max(0, state.hull - 4);
      state.events.push({ type: 'miss' });
    }
    state.ringIndex++;
    if (state.ringIndex >= state.rings.length) state.phase = 'land';
  }

  // landing / crash
  const rz = runwayZ(m);
  if (state.phase === 'land' && state.dist >= rz) {
    const centred = Math.abs(state.planeX) < 58;
    const slowEnough = state.speed >= 72 && state.speed <= 168;
    if (state.altitude <= 78 && centred && slowEnough) {
      state.score += 400 + Math.round(state.fuel * 2) + Math.round(state.hull);
      state.events.push({ type: 'landed' });
    } else if (state.altitude <= 26) {
      state.events.push({ type: 'crashed' });
    } else {
      state.dist = rz - 2700;
      state.fuel = Math.max(0, state.fuel - 3);
      state.events.push({ type: 'goaround' });
    }
  } else if (state.altitude <= 0.5 && state.phase === 'fly') {
    state.events.push({ type: 'crashed' });
  }
  if (state.hull <= 0) state.events.push({ type: 'crashed' });
  void t;
  return state;
}

