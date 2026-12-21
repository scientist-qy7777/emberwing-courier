// The Emberwing: a hand-drawn canvas biplane-courier in chase view.
export function drawAircraft(ctx, state, t) {
  const bob = Math.sin(t * 2.1) * 3;
  const cx = 640 + state.bank * -26;
  const cy = 512 + state.pitchVis * 34 + bob;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.bank * 0.62);
  const s = 1.12;
  ctx.scale(s, s);

  // soft shadow glow under wings
  ctx.fillStyle = 'rgba(10,16,40,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 58, 190, 20, 0, 0, Math.PI * 2); ctx.fill();

  const wingGrad = ctx.createLinearGradient(-210, 0, 210, 0);
  wingGrad.addColorStop(0, '#8c2f39'); wingGrad.addColorStop(0.5, '#e4572e'); wingGrad.addColorStop(1, '#8c2f39');
  const cream = '#ffe8c2';

  // lower wing
  ctx.fillStyle = wingGrad;
  roundedWing(ctx, -196, 26, 392, 26, 13);
  // struts
  ctx.strokeStyle = 'rgba(60,30,20,0.85)'; ctx.lineWidth = 5;
  for (const sx of [-150, -88, 88, 150]) {
    ctx.beginPath(); ctx.moveTo(sx, 30); ctx.lineTo(sx * 0.92, -16); ctx.stroke();
  }
  // upper wing (slightly swept, cream tips)
  ctx.fillStyle = wingGrad;
  roundedWing(ctx, -218, -34, 436, 30, 15);
  ctx.fillStyle = cream;
  roundedWing(ctx, -218, -34, 52, 30, 15);
  roundedWing(ctx, 166, -34, 52, 30, 15);
  // wing roundels: ember sun
  for (const rx of [-140, 140]) {
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(rx, -19, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(rx, -19, 6, 0, Math.PI * 2); ctx.fill();
  }
  // nav lights
  const blink = (t * 1.4) % 1 < 0.55;
  ctx.fillStyle = blink ? '#ff4757' : '#7a1f2b';
  ctx.beginPath(); ctx.arc(-214, -16, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = blink ? '#2ed573' : '#14532d';
  ctx.beginPath(); ctx.arc(214, -16, 6, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    glow(ctx, -214, -16, 26, 'rgba(255,71,87,0.5)');
    glow(ctx, 214, -16, 26, 'rgba(46,213,115,0.5)');
  }

  // fuselage: tapered body toward viewer, tail nearest camera
  const body = ctx.createLinearGradient(0, -46, 0, 74);
  body.addColorStop(0, '#f4a259'); body.addColorStop(0.55, '#bc4b26'); body.addColorStop(1, '#7c2d1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30, -30);
  ctx.quadraticCurveTo(-38, 26, -20, 62);
  ctx.quadraticCurveTo(0, 78, 20, 62);
  ctx.quadraticCurveTo(38, 26, 30, -30);
  ctx.quadraticCurveTo(0, -48, -30, -30);
  ctx.closePath(); ctx.fill();
  // cream spine stripe + mail satchel
  ctx.fillStyle = cream;
  ctx.beginPath(); ctx.ellipse(0, 8, 9, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b3a29';
  roundRect(ctx, -17, 30, 34, 26, 6); ctx.fill();
  ctx.fillStyle = '#ffd166'; roundRect(ctx, -4, 40, 8, 7, 2); ctx.fill();

  // cockpit canopy with pilot silhouette and lit rim
  const glass = ctx.createLinearGradient(0, -58, 0, -18);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(1, '#2e6ea8');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -34, 24, 20, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26324d';
  ctx.beginPath(); ctx.arc(0, -40, 9, 0, Math.PI * 2); ctx.fill(); // helmet
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-10, -44, 20, 4); // goggle strap glint
  ctx.strokeStyle = 'rgba(255,243,196,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(0, -34, 24, 20, 0, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();

  // tailplane + fin (nearest the camera, below fuselage)
  ctx.fillStyle = wingGrad;
  roundedWing(ctx, -96, 62, 192, 18, 9);
  ctx.fillStyle = cream;
  roundedWing(ctx, -96, 62, 30, 18, 9);
  roundedWing(ctx, 66, 62, 30, 18, 9);
  ctx.fillStyle = '#bc4b26';
  ctx.beginPath();
  ctx.moveTo(-7, 84); ctx.lineTo(0, 34); ctx.lineTo(9, 84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 66, 5, 0, Math.PI * 2); ctx.fill();

  // landing gear
  ctx.strokeStyle = '#333'; ctx.lineWidth = 5;
  for (const gx of [-52, 52]) {
    ctx.beginPath(); ctx.moveTo(gx * 0.5, 44); ctx.lineTo(gx, 74); ctx.stroke();
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath(); ctx.ellipse(gx, 80, 11, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9aa3b2';
    ctx.beginPath(); ctx.arc(gx, 80, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // wingtip vapour trails when banking hard
  if (Math.abs(state.bank) > 0.45 && state.mode === 'fly') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      const tx = cx + side * 238 * Math.cos(state.bank * 0.62);
      const ty = cy - 18 + side * 238 * Math.sin(state.bank * 0.62) * -1;
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + side * 30, ty + 46, tx - side * 14, ty + 108);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function roundedWing(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath(); ctx.fill();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
