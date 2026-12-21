// Cockpit HUD: compass tape, altitude/speed tapes, lit instrument panel, screens.
import { clamp } from './config.js';
import { roundRect } from './aircraft.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';

export function drawHud(ctx, state, t) {
  const s = state.str;
  drawCompass(ctx, state);
  drawTape(ctx, 92, state.altitude, 40, s.alt, 'm', '#7dd3fc');
  drawTape(ctx, 1188, state.speed, 20, s.spd, 'km/h', '#fda4af');
  drawPanel(ctx, state, t);
  drawMissionBar(ctx, state);
  drawWarnings(ctx, state, t);
  if (state.toast && state.toast.until > t) drawToast(ctx, state.toast.text);
}

function glassPanel(ctx, x, y, w, h, r = 14) {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = 'rgba(8,14,30,0.62)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

function drawCompass(ctx, state) {
  const cx = 640, y = 26, w = 460;
  glassPanel(ctx, cx - w / 2, 10, w, 40, 12);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - w / 2 + 6, 12, w - 12, 36); ctx.clip();
  ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center';
  const pxPerDeg = 3.4;
  const firstTick = Math.floor((state.heading - 80) / 5) * 5;
  for (let tick = firstTick; tick <= state.heading + 80; tick += 5) {
    const hdg = ((tick % 360) + 360) % 360;
    const x = cx + (tick - state.heading) * pxPerDeg;
    const major = hdg % 30 === 0;
    ctx.strokeStyle = major ? '#ffd166' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + (major ? 18 : 13)); ctx.stroke();
    if (major) {
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[hdg] ?? String(hdg / 10).padStart(2, '0');
      ctx.fillStyle = label.length === 1 ? '#ffd166' : '#e2e8f0';
      ctx.fillText(label, x, y - 2);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ff7b33';
  ctx.beginPath(); ctx.moveTo(cx - 8, 52); ctx.lineTo(cx + 8, 52); ctx.lineTo(cx, 62); ctx.closePath(); ctx.fill();
  ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff7e0';
  ctx.fillText(`${state.str.hdg} ${String(Math.round(state.heading)).padStart(3, '0')}°`, cx, 82);
}

function drawTape(ctx, x, value, step, label, unit, color) {
  const cy = 330, h = 300;
  glassPanel(ctx, x - 44, cy - h / 2, 88, h, 14);
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 40, cy - h / 2 + 8, 80, h - 16); ctx.clip();
  ctx.font = `600 14px ${FONT}`; ctx.textAlign = 'center';
  const pxPerUnit = 1.55;
  const base = Math.round(value / step) * step;
  for (let v = base - step * 6; v <= base + step * 6; v += step) {
    if (v < 0) continue;
    const y = cy - (v - value) * pxPerUnit;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x - 14, y); ctx.stroke();
    ctx.fillStyle = '#cbd5e1'; ctx.fillText(String(v), x + 12, y + 5);
  }
  ctx.restore();
  // current value box
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, x - 40, cy - 19, 80, 38, 8); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = `800 21px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x, cy + 7);
  ctx.fillStyle = color; ctx.font = `700 13px ${FONT}`;
  ctx.fillText(`${label} ${unit}`, x, cy - h / 2 - 12);
}

function gauge(ctx, x, y, r, frac, label, valueText, color, dangerBelow = -1) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0b1220'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, r - 8, a0, a1); ctx.stroke();
  const danger = dangerBelow >= 0 && frac < dangerBelow;
  ctx.strokeStyle = danger ? '#ef4444' : color;
  ctx.beginPath(); ctx.arc(x, y, r - 8, a0, a0 + (a1 - a0) * clamp(frac, 0, 1)); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = a0 + (a1 - a0) * i / 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = i % 5 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 16), y + Math.sin(a) * (r - 16));
    ctx.lineTo(x + Math.cos(a) * (r - 21), y + Math.sin(a) * (r - 21));
    ctx.stroke();
  }
  const na = a0 + (a1 - a0) * clamp(frac, 0, 1);
  ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * (r - 18), y + Math.sin(na) * (r - 18)); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e2e8f0'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r - 8);
  ctx.fillStyle = '#ffffff'; ctx.font = `800 14px ${FONT}`;
  ctx.fillText(valueText, x, y + 20);
  ctx.restore();
}

function drawPanel(ctx, state, t) {
  const s = state.str;
  const y = 612, h = 98;
  glassPanel(ctx, 300, y, 680, h, 18);
  // artificial horizon
  const hx = 392, hy = y + 49, hr = 38;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-state.bank * 0.7);
  const pitchOff = state.pitchVis * 26;
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(-hr - 8, -hr - 8 + pitchOff, hr * 2 + 16, hr + 8);
  ctx.fillStyle = '#92600f'; ctx.fillRect(-hr - 8, pitchOff, hr * 2 + 16, hr + 8);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-hr, pitchOff); ctx.lineTo(hr, pitchOff); ctx.stroke();
  for (const off of [-18, -9, 9, 18]) {
    ctx.beginPath(); ctx.moveTo(-13, pitchOff + off); ctx.lineTo(13, pitchOff + off); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 26, hy); ctx.lineTo(hx - 8, hy); ctx.lineTo(hx, hy + 6); ctx.lineTo(hx + 8, hy); ctx.lineTo(hx + 26, hy);
  ctx.stroke();

  gauge(ctx, 492, hy, 40, state.speed / 320, s.spd, String(Math.round(state.speed)), '#fda4af');
  gauge(ctx, 588, hy, 40, state.altitude / 900, s.alt, String(Math.round(state.altitude)), '#7dd3fc');
  gauge(ctx, 684, hy, 40, state.fuel / 100, s.fuel, `${Math.round(state.fuel)}%`, '#fbbf24', 0.22);
  gauge(ctx, 780, hy, 40, state.hull / 100, s.hull, `${Math.round(state.hull)}%`, '#4ade80', 0.3);

  // throttle lever
  const tx = 878;
  ctx.fillStyle = '#0b1220'; roundRect(ctx, tx - 13, y + 14, 26, 70, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  const th = state.throttle * 58;
  const tg = ctx.createLinearGradient(0, y + 84, 0, y + 20);
  tg.addColorStop(0, '#22c55e'); tg.addColorStop(0.7, '#f59e0b'); tg.addColorStop(1, '#ef4444');
  ctx.fillStyle = tg; roundRect(ctx, tx - 8, y + 80 - th, 16, th + 4, 6); ctx.fill();
  ctx.fillStyle = '#fff7e0'; roundRect(ctx, tx - 15, y + 76 - th, 30, 9, 4); ctx.fill();
  ctx.fillStyle = '#e2e8f0'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(s.thr, tx, y + 97);
  void t;
}

function drawMissionBar(ctx, state) {
  const s = state.str;
  glassPanel(ctx, 18, 14, 372, 86, 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = `800 16px ${FONT}`;
  ctx.fillText(state.mission.name[state.lang], 34, 40);
  ctx.fillStyle = '#ffffff'; ctx.font = `800 24px ${FONT}`;
  ctx.fillText(`${s.score} ${state.score}`, 34, 72);
  ctx.fillStyle = '#cbd5e1'; ctx.font = `600 14px ${FONT}`;
  const done = state.rings.filter((r) => r.state === 'passed').length;
  ctx.fillText(`${s.ring} ${done}/${state.rings.length}  ${s.time} ${formatTime(state.time)}  ${s.wind} ${state.windNow >= 0 ? '→' : '←'}${Math.abs(state.windNow * 10).toFixed(0)}`, 196, 72);
  // ring pips
  state.rings.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(40 + i * 24, 90, 7, 0, Math.PI * 2);
    ctx.fillStyle = r.state === 'passed' ? '#4ade80' : r.state === 'missed' ? '#ef4444' : i === state.ringIndex ? '#ffd166' : 'rgba(255,255,255,0.3)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();
  });
  // objective line top-right
  glassPanel(ctx, 932, 14, 330, 52, 14);
  ctx.fillStyle = '#e2e8f0'; ctx.font = `600 14.5px ${FONT}`; ctx.textAlign = 'center';
  wrapText(ctx, state.phase === 'land' ? s.landNow : state.mission.brief[state.lang], 1097, 36, 310, 18, 2);
}

function drawWarnings(ctx, state, t) {
  const s = state.str;
  const msgs = [];
  if (state.stalled) msgs.push(s.stall);
  else if (state.altitude < 55 && state.phase === 'fly') msgs.push(s.terrain);
  if (state.fuel < 20 && state.fuel > 0) msgs.push(s.lowFuel);
  if (state.fuel <= 0) msgs.push(s.outFuel);
  if (state.phase === 'land' && state.landingHint) msgs.push(state.landingHint);
  msgs.slice(0, 2).forEach((msg, i) => {
    if (Math.sin(t * 6) < -0.55 && i === 0) return; // blink
    const w = Math.max(340, msg.length * 15);
    glassPanel(ctx, 640 - w / 2, 104 + i * 44, w, 38, 10);
    ctx.fillStyle = '#fca5a5'; ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(msg, 640, 129 + i * 44);
  });
}

function drawToast(ctx, text) {
  ctx.save();
  ctx.font = `900 34px ${FONT}`; ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(255,140,40,0.9)'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff3c4';
  ctx.fillText(text, 640, 196);
  ctx.restore();
}

export function drawTitle(ctx, state, t) {
  const s = state.str;
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,24,0.34)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(255,140,40,0.85)'; ctx.shadowBlur = 26;
  ctx.fillStyle = '#fff3c4'; ctx.font = `900 76px ${FONT}`;
  ctx.fillText(s.title, 640, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd9a0'; ctx.font = `600 23px ${FONT}`;
  ctx.fillText(s.subtitle, 640, 208);
  glassPanel(ctx, 290, 236, 700, 118, 18);
  ctx.fillStyle = '#ffffff'; ctx.font = `800 21px ${FONT}`;
  ctx.fillText(state.mission.name[state.lang], 640, 272);
  ctx.fillStyle = '#cbd5e1'; ctx.font = `500 17px ${FONT}`;
  wrapText(ctx, state.mission.brief[state.lang], 640, 302, 640, 22, 2);
  ctx.fillStyle = '#94a3b8'; ctx.font = `500 15px ${FONT}`;
  ctx.fillText(`1–3: ${state.lang === 'en' ? 'choose mission' : '选择任务'} · ${s.best} ${state.best}`, 640, 338);
  glassPanel(ctx, 240, 600, 800, 108, 18);
  const pulse = 0.72 + 0.28 * Math.sin(t * 3.4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166'; ctx.font = `900 27px ${FONT}`;
  ctx.fillText(s.start, 640, 636);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#e2e8f0'; ctx.font = `500 16px ${FONT}`;
  ctx.fillText(s.controls, 640, 672);
  ctx.fillStyle = '#94a3b8'; ctx.font = `500 14.5px ${FONT}`;
  ctx.fillText(s.mouse, 640, 698);
  ctx.restore();
}

export function drawEnd(ctx, state) {
  const s = state.str;
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,24,0.45)'; ctx.fillRect(0, 0, 1280, 720);
  glassPanel(ctx, 340, 168, 600, 330, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.result === 'landed' ? '#4ade80' : '#fca5a5';
  ctx.font = `900 40px ${FONT}`;
  ctx.fillText(state.result === 'landed' ? s.missionDone : '✈', 640, 238);
  ctx.fillStyle = '#ffffff'; ctx.font = `600 20px ${FONT}`;
  wrapText(ctx, state.resultText, 640, 282, 520, 26, 2);
  const done = state.rings.filter((r) => r.state === 'passed').length;
  ctx.font = `700 21px ${FONT}`; ctx.fillStyle = '#ffd166';
  ctx.fillText(`${s.score} ${state.score}    ${s.ring} ${done}/${state.rings.length}    ${s.time} ${formatTime(state.time)}`, 640, 356);
  ctx.fillStyle = '#cbd5e1'; ctx.font = `500 17px ${FONT}`;
  ctx.fillText(`${s.fuel} ${Math.max(0, Math.round(state.fuel))}% · ${s.hull} ${Math.max(0, Math.round(state.hull))}% · ${s.best} ${state.best}`, 640, 392);
  ctx.fillStyle = '#ffd166'; ctx.font = `900 23px ${FONT}`;
  ctx.fillText(state.result === 'landed' && state.missionIndex < 2 ? s.next : s.retry, 640, 456);
  ctx.restore();
}

export function drawPaused(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,24,0.5)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#fff3c4'; ctx.font = `900 44px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(state.str.paused, 640, 360);
  ctx.restore();
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60), ss = Math.floor(sec % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  // CJK fallback: hard-wrap long single token
  const out = [];
  for (const l of lines) {
    if (ctx.measureText(l).width <= maxW) { out.push(l); continue; }
    let cur = '';
    for (const ch of l) {
      if (ctx.measureText(cur + ch).width > maxW) { out.push(cur); cur = ch; } else cur += ch;
    }
    if (cur) out.push(cur);
  }
  out.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
}
