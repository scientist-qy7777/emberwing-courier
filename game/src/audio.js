// Procedural WebAudio: engine hum, ring chime, warnings. No audio files.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const osc = this.ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 62;
    const sub = this.ctx.createOscillator(); sub.type = 'triangle'; sub.frequency.value = 31;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 320;
    const gain = this.ctx.createGain(); gain.gain.value = 0;
    osc.connect(filter); sub.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    osc.start(); sub.start();
    this.engine = { osc, sub, gain, filter };
  }
  setEngine(throttle, speed, flying) {
    if (!this.engine) return;
    const t = this.ctx.currentTime;
    const on = flying && !this.muted;
    this.engine.gain.gain.setTargetAtTime(on ? 0.028 + throttle * 0.05 : 0, t, 0.12);
    this.engine.osc.frequency.setTargetAtTime(52 + throttle * 74 + speed * 0.06, t, 0.1);
    this.engine.sub.frequency.setTargetAtTime(26 + throttle * 37, t, 0.1);
    this.engine.filter.frequency.setTargetAtTime(240 + throttle * 520, t, 0.1);
  }
  tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  ring(perfect) { this.tone(perfect ? 880 : 660, 0.35, 'sine', 0.14); this.tone(perfect ? 1320 : 990, 0.45, 'sine', 0.1, 0.07); }
  miss() { this.tone(220, 0.3, 'triangle', 0.1, 0, -90); }
  warn() { this.tone(1180, 0.12, 'square', 0.035); }
  thud() { this.tone(72, 0.5, 'sine', 0.3, 0, -40); this.tone(180, 0.25, 'triangle', 0.12, 0, -120); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.13, i * 0.13)); }
  click() { this.tone(740, 0.08, 'triangle', 0.07); }
}
