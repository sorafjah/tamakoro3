// 音はすべてその場で合成する
export class Audio2 {
  constructor() { this.on = true; }
  start() {
    if (!this.c) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* 古い端末 */ }
      const c = this.c = new A(); this.m = c.createGain(); this.m.gain.value = this.on ? 0.8 : 0; const k = c.createDynamicsCompressor(); this.m.connect(k); k.connect(c.destination);
      const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.93 + (Math.random() * 2 - 1) * 0.07; d[i] = l * 3 * (0.75 + 0.25 * Math.sin(i / c.sampleRate * Math.PI * 14)); } this.n = n;
      const s = c.createBufferSource(); s.buffer = n; s.loop = true; this.f = c.createBiquadFilter(); this.f.type = 'bandpass'; this.f.Q.value = 0.8; this.g = c.createGain(); this.g.gain.value = 0; s.connect(this.f); this.f.connect(this.g); this.g.connect(this.m); s.start(); this.s = s;
    }
    if (this.c.state !== 'running') this.c.resume().catch(() => {});
  }
  mute(on) { this.on = on; if (this.c) this.m.gain.setTargetAtTime(on ? 0.8 : 0, this.c.currentTime, 0.02); }
  roll(v) { if (!this.c) return; const t = this.c.currentTime; this.g.gain.setTargetAtTime(Math.min(0.9, v * 0.24), t, 0.05); this.f.frequency.setTargetAtTime(160 + v * 170, t, 0.05); this.s.playbackRate.setTargetAtTime(0.6 + v * 0.22, t, 0.05); }
  tone(f, d, { w = 'sine', v = 0.3, at = 0, to = 0, a = 0.005 } = {}) { if (!this.c) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = w; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g); g.connect(this.m); o.start(t); o.stop(t + d + 0.02); }
  bump(v) { if (!this.c || this.c.currentTime - (this.lb || 0) < 0.05) return; this.lb = this.c.currentTime; const k = Math.min(1, v / 4); this.tone(190 + k * 60, 0.13, { v: 0.15 + k * 0.5, to: 90, a: 0.002 }); this.tone(620 + Math.random() * 90, 0.05, { w: 'triangle', v: 0.05 + k * 0.2, a: 0.001 }); }
  star(n) { const f = [784, 988, 1175][Math.max(0, n - 1) % 3]; this.tone(f, 0.35, { v: 0.25 }); this.tone(f * 1.5, 0.45, { v: 0.18, at: 0.08 }); this.tone(f * 2, 0.5, { v: 0.1, at: 0.16 }); }
  flag() { this.tone(523, 0.16, { w: 'triangle', v: 0.25 }); this.tone(784, 0.3, { w: 'triangle', v: 0.25, at: 0.12 }); }
  fall() { this.tone(420, 0.26, { v: 0.24, to: 190 }); this.tone(150, 0.14, { v: 0.5, to: 90, at: 0.25 }); this.tone(170, 0.1, { v: 0.2, to: 110, at: 0.43 }); }
  foe() { this.tone(260, 0.12, { w: 'triangle', v: 0.35, to: 520 }); this.tone(520, 0.4, { v: 0.22, to: 150, at: 0.12 }); }
  goal() { this.tone(300, 0.25, { v: 0.25, to: 140 }); [523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone(f, 0.5, { w: 'triangle', v: 0.24, at: 0.2 + i * 0.09 }); this.tone(f / 2, 0.5, { v: 0.12, at: 0.2 + i * 0.09 }); }); }
  time() { this.tone(660, 0.25, { v: 0.22 }); this.tone(523, 0.45, { v: 0.22, at: 0.22 }); }
  flat() { this.tone(880, 0.12, { v: 0.2 }); this.tone(1320, 0.2, { v: 0.14, at: 0.07 }); }
  tap() { this.tone(700, 0.06, { w: 'triangle', v: 0.14 }); }
}
