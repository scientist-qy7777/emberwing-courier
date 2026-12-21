// Flight-model tests: run with `node tests/flight.test.mjs`.
import assert from 'node:assert';
import { MISSIONS } from '../game/src/config.js';
import { makeRings, runwayZ } from '../game/src/world.js';
import { stepFlight } from '../game/src/flight.js';

function fresh(missionIndex = 0) {
  const mission = MISSIONS[missionIndex];
  return {
    mission, missionIndex, phase: 'fly', dist: 0, planeX: 0, planeY: 0,
    altitude: 330, speed: 168, heading: 24, bank: 0, pitch: 0, pitchVis: 0,
    throttle: 0.62, fuel: mission.fuel, hull: 100,
    rings: makeRings(mission, 1), ringIndex: 0, score: 0, time: 0,
    windNow: 0, stalled: false, events: [],
  };
}
const idle = { bank: 0, pitch: 0, throttleDelta: 0, brake: false };
let passed = 0;
function check(name, fn) { fn(); passed++; console.log(`ok - ${name}`); }

check('rings are generated inside the flyable corridor', () => {
  const s = fresh();
  assert.equal(s.rings.length, 6);
  for (const r of s.rings) { assert.ok(Math.abs(r.x) <= 190); assert.ok(Math.abs(r.y) <= 95); }
});

check('throttle up accelerates and burns fuel', () => {
  const s = fresh();
  for (let i = 0; i < 120; i++) stepFlight(s, { ...idle, throttleDelta: 0.55 }, 1 / 60, 0);
  assert.ok(s.speed > 230, `speed ${s.speed}`);
  assert.ok(s.fuel < 100);
  assert.ok(s.dist > 150);
});

check('pitch up climbs, pitch down descends', () => {
  const up = fresh(), down = fresh();
  for (let i = 0; i < 90; i++) stepFlight(up, { ...idle, pitch: 1 }, 1 / 60, 0);
  for (let i = 0; i < 90; i++) stepFlight(down, { ...idle, pitch: -1 }, 1 / 60, 0);
  assert.ok(up.altitude > 380, `up ${up.altitude}`);
  assert.ok(down.altitude < 285, `down ${down.altitude}`);
});

check('banking moves the plane sideways and turns heading', () => {
  const s = fresh();
  for (let i = 0; i < 90; i++) stepFlight(s, { ...idle, bank: 1 }, 1 / 60, 0);
  assert.ok(s.planeX > 60, `x ${s.planeX}`);
  assert.ok(s.heading > 40, `hdg ${s.heading}`);
});

check('slow flight stalls and sinks', () => {
  const s = fresh();
  s.throttle = 0; s.speed = 70;
  for (let i = 0; i < 60; i++) stepFlight(s, idle, 1 / 60, 0);
  assert.equal(s.stalled, true);
  assert.ok(s.altitude < 320);
});

check('threading a ring scores, missing costs hull', () => {
  const s = fresh();
  const ring = s.rings[0];
  s.dist = ring.z - 1; s.planeX = ring.x; s.altitude = 330 + ring.y * 2; s.planeY = ring.y;
  stepFlight(s, idle, 1 / 30, 0);
  assert.equal(ring.state, 'passed');
  assert.ok(s.score >= 150);
  const s2 = fresh();
  s2.dist = s2.rings[0].z - 1; s2.planeX = 280; s2.altitude = 650; s2.planeY = 160;
  stepFlight(s2, idle, 1 / 30, 0);
  assert.equal(s2.rings[0].state, 'missed');
  assert.ok(s2.hull < 100);
});

check('clearing all rings switches to landing phase', () => {
  const s = fresh();
  s.ringIndex = s.rings.length - 1;
  const ring = s.rings[s.ringIndex];
  s.dist = ring.z - 1; s.planeX = ring.x; s.altitude = 330 + ring.y * 2; s.planeY = ring.y;
  stepFlight(s, idle, 1 / 30, 0);
  assert.equal(s.phase, 'land');
});

check('slow centred approach lands; fast approach goes around', () => {
  const s = fresh();
  s.phase = 'land'; s.ringIndex = s.rings.length;
  s.dist = runwayZ(s.mission) - 1; s.altitude = 60; s.speed = 130; s.planeX = 0;
  stepFlight(s, idle, 1 / 30, 0);
  assert.ok(s.events.some((e) => e.type === 'landed'));
  const fast = fresh();
  fast.phase = 'land'; fast.ringIndex = fast.rings.length;
  fast.dist = runwayZ(fast.mission) - 1; fast.altitude = 140; fast.speed = 260; fast.planeX = 0;
  stepFlight(fast, idle, 1 / 30, 0);
  assert.ok(fast.events.some((e) => e.type === 'goaround'));
  assert.ok(fast.dist < runwayZ(fast.mission) - 2000);
});

check('hitting the ground in cruise crashes', () => {
  const s = fresh();
  s.altitude = 2; s.speed = 60; s.throttle = 0;
  for (let i = 0; i < 30 && !s.events.length; i++) stepFlight(s, { ...idle, pitch: -1 }, 1 / 60, 0);
  assert.ok(s.events.some((e) => e.type === 'crashed'));
});

console.log(`\n${passed} flight tests passed`);
