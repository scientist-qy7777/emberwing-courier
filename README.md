[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/scientist-qy7777/emberwing-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/scientist-qy7777/emberwing-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
# Emberwing Courier · 余烬信使

A complete, original flight game that runs offline in a desktop browser from its own
static files. You are the dawn mail courier of a lantern-lit valley: thread every
glowing ember ring over rivers, pine woods and farmhouse roofs, mind your fuel and
hull, then bring the little biplane home slow and centred on the runway.

Built for the make.fun bounty **"Make the best flight game"**
(best-flight-game-20261220-1200). No libraries, no network requests, no build step:
every pixel is hand-drawn canvas, every sound is procedural WebAudio.

## Play

Open `game/index.html` in desktop Chrome (or serve the folder: `node serve.ts`,
then visit the printed local address).

- **← → / A D** bank · **↑ ↓ / W S** pitch · **Shift / Ctrl** (or R / F) throttle
- **B / Space** brake · **P** pause · **M** mute · **L** English / 中文
- **Mouse / touch drag** also steers; **1–3** pick a mission on the title screen

## Missions

1. **Dawn Courier** — 6 wide rings at sunrise, gentle wind.
2. **Canyon Mail Run** — 8 tighter rings, real crosswinds over the river.
3. **Lantern Landing** — 8 rings at dusk, land by runway edge lights.

Flight rewards throttle and turn discipline: climb bleeds speed, slow flight stalls,
banking drifts you sideways, fuel burns faster at full throttle, and the landing
only counts slow (72–168 km/h), centred and low — otherwise you go around and burn
more fuel. The HUD is a lit cockpit: compass tape, altitude and speed tapes,
artificial horizon, and gauges for speed, altitude, fuel, hull and throttle.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`, one job each:
  `config`, `world`, `flight`, `render`, `aircraft`, `hud`, `audio`, `shots`, `main`)
- `screenshots/` — 4 real renders (`?shot=start|play|landing|end` scenes)
- `main.ts` + `vendor/makefun-game.ts` — hands the entry in, writes `dossier.json`
- `tests/flight.test.mjs` — flight-model tests (`node tests/flight.test.mjs`)

## License

MIT — see `LICENSE`.
