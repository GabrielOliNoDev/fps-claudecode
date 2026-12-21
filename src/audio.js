/** Sons 100% sintetizados (WebAudio), sem arquivos externos. */
export class Sfx {
  constructor() { this.ctx = null; }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.8;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    this.master.connect(comp); comp.connect(c.destination);
    // ruido
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = n;
    // reverb sintetica
    const len = Math.floor(c.sampleRate * 1.5);
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const dd = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    this.verb = c.createConvolver(); this.verb.buffer = ir;
    this.verbGain = c.createGain(); this.verbGain.gain.value = 0.35;
    this.verb.connect(this.verbGain); this.verbGain.connect(this.master);
  }

  _noise(at, dur, { type = 'bandpass', f0 = 1000, f1 = 1000, q = 1, gain = 0.5, attack = 0.001, verb = 0 }) {
    const c = this.ctx; if (!c) return;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    if (verb) { const v = c.createGain(); v.gain.value = verb; g.connect(v); v.connect(this.verb); }
    s.start(at, Math.random()); s.stop(at + dur + 0.05);
  }

  _tone(at, dur, { f0 = 200, f1 = 100, gain = 0.5, type = 'sine', verb = 0 }) {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(this.master);
    if (verb) { const v = c.createGain(); v.gain.value = verb; g.connect(v); v.connect(this.verb); }
    o.start(at); o.stop(at + dur + 0.02);
  }

  get t() { return this.ctx ? this.ctx.currentTime : 0; }

  shot(profile = 'pistol9') {
    if (!this.ctx) return; const t = this.t;
    const P = {
      pistol9: { crack: 3800, body: 2200, thump: 170, tg: 0.95, ng: 1.0, tail: 0.6 },
      deagle: { crack: 3000, body: 1600, thump: 110, tg: 1.3, ng: 1.2, tail: 0.9 },
      colt: { crack: 2600, body: 1300, thump: 100, tg: 1.2, ng: 1.1, tail: 0.9 },
      rifle556: { crack: 5200, body: 2800, thump: 140, tg: 0.9, ng: 1.2, tail: 1.0 },
      rifle762: { crack: 4400, body: 2000, thump: 95, tg: 1.3, ng: 1.3, tail: 1.2 },
      lever3030: { crack: 4200, body: 1800, thump: 105, tg: 1.2, ng: 1.2, tail: 1.1 },
      carcano: { crack: 4000, body: 1700, thump: 100, tg: 1.2, ng: 1.2, tail: 1.1 },
      sniper: { crack: 4600, body: 1700, thump: 80, tg: 1.5, ng: 1.5, tail: 1.5 },
    }[profile];
    if (profile === 'mp5sd') {
      this._noise(t, 0.05, { type: 'bandpass', f0: 1800, f1: 700, q: 0.8, gain: 0.32, verb: 0.2 });
      this._tone(t, 0.06, { f0: 220, f1: 90, gain: 0.35 });
      this._noise(t + 0.01, 0.12, { type: 'lowpass', f0: 900, f1: 200, gain: 0.2, verb: 0.3 });
      return;
    }
    const p = P || {};
    this._noise(t, 0.07, { type: 'bandpass', f0: p.crack, f1: 900, q: 0.7, gain: p.ng, verb: 0.9 });
    this._noise(t, 0.28, { type: 'lowpass', f0: p.body, f1: 260, q: 0.6, gain: 0.85 * p.ng, verb: 0.7 });
    this._tone(t, 0.2, { f0: p.thump, f1: 38, gain: p.tg, verb: 0.3 });
    this._noise(t + 0.01, p.tail, { type: 'lowpass', f0: 700, f1: 110, gain: 0.35, verb: 1.3 });
  }
  click(v = 1) {
    if (!this.ctx) return; const t = this.t;
    this._tone(t, 0.015, { f0: 2600, f1: 1900, gain: 0.22 * v, type: 'square' });
    this._noise(t, 0.03, { type: 'bandpass', f0: 2500, f1: 1500, q: 2, gain: 0.3 * v });
  }
  cock() { if (!this.ctx) return; this.click(1); const t = this.t; this._noise(t + 0.06, 0.05, { type: 'bandpass', f0: 1800, f1: 1000, q: 2, gain: 0.45 }); }
  gate() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.05, { type: 'bandpass', f0: 2200, f1: 1200, q: 2, gain: 0.5 }); this._tone(t, 0.03, { f0: 1500, f1: 1100, gain: 0.15, type: 'square' }); }
  rod() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.04, { type: 'bandpass', f0: 3000, f1: 2000, q: 3, gain: 0.35 }); this._tone(t, 0.06, { f0: 1200, f1: 900, gain: 0.1, type: 'triangle' }); }
  cartIn() { if (!this.ctx) return; const t = this.t; this._tone(t, 0.04, { f0: 3200, f1: 2600, gain: 0.12 }); this._noise(t, 0.04, { type: 'bandpass', f0: 2400, f1: 1500, q: 2, gain: 0.35 }); }
  boltUp() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.07, { type: 'bandpass', f0: 2400, f1: 1400, q: 2, gain: 0.45 }); this._tone(t, 0.03, { f0: 2800, f1: 2200, gain: 0.08, type: 'square' }); }
  boltBack() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.14, { type: 'bandpass', f0: 1800, f1: 2800, q: 1.5, gain: 0.4, attack: 0.03 }); this._tone(t + 0.12, 0.03, { f0: 1800, f1: 1400, gain: 0.15, type: 'square' }); }
  boltFwd() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.12, { type: 'bandpass', f0: 2800, f1: 1600, q: 1.5, gain: 0.45, attack: 0.03 }); this._tone(t + 0.1, 0.07, { f0: 300, f1: 140, gain: 0.4 }); }
  boltDown() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.06, { type: 'bandpass', f0: 1800, f1: 900, q: 1.5, gain: 0.6 }); this._tone(t, 0.08, { f0: 260, f1: 120, gain: 0.35 }); }
  leverOpen() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.16, { type: 'bandpass', f0: 1600, f1: 2600, q: 1.5, gain: 0.45, attack: 0.03 }); this._tone(t + 0.14, 0.03, { f0: 2000, f1: 1500, gain: 0.12, type: 'square' }); }
  leverClose() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.14, { type: 'bandpass', f0: 2600, f1: 1500, q: 1.5, gain: 0.5, attack: 0.03 }); this._tone(t + 0.12, 0.09, { f0: 320, f1: 130, gain: 0.5 }); this._noise(t + 0.12, 0.04, { type: 'highpass', f0: 3000, f1: 2500, gain: 0.25 }); }
  clipPing() { if (!this.ctx) return; const t = this.t; this._tone(t, 0.45, { f0: 3200, f1: 3150, gain: 0.12 }); this._noise(t, 0.04, { type: 'highpass', f0: 3500, f1: 2500, gain: 0.2 }); }
  clipIn() { if (!this.ctx) return; const t = this.t; this._noise(t, 0.07, { type: 'bandpass', f0: 1600, f1: 800, q: 1.5, gain: 0.7 }); this._tone(t, 0.1, { f0: 260, f1: 110, gain: 0.5 }); this._tone(t + 0.01, 0.05, { f0: 3000, f1: 2400, gain: 0.12, type: 'square' }); }
  dry() {
    if (!this.ctx) return; const t = this.t;
    this._tone(t, 0.02, { f0: 2400, f1: 1500, gain: 0.25, type: 'square' });
    this._noise(t, 0.05, { type: 'bandpass', f0: 2000, f1: 1200, q: 2, gain: 0.3 });
  }
  magOut() {
    if (!this.ctx) return; const t = this.t;
    this._tone(t, 0.015, { f0: 2200, f1: 1800, gain: 0.25, type: 'square' });
    this._noise(t + 0.02, 0.09, { type: 'lowpass', f0: 1400, f1: 400, gain: 0.5 });
  }
  magIn() {
    if (!this.ctx) return; const t = this.t;
    this._noise(t - 0.04, 0.06, { type: 'highpass', f0: 3000, f1: 2500, gain: 0.15 });
    this._noise(t, 0.07, { type: 'bandpass', f0: 1500, f1: 800, q: 1.5, gain: 0.75 });
    this._tone(t, 0.09, { f0: 240, f1: 110, gain: 0.55 });
    this._tone(t + 0.012, 0.03, { f0: 3400, f1: 2600, gain: 0.12, type: 'square' });
  }
  slideBack() {
    if (!this.ctx) return; const t = this.t;
    this._noise(t, 0.09, { type: 'bandpass', f0: 2600, f1: 1600, q: 1.2, gain: 0.5 });
    this._tone(t, 0.05, { f0: 3100, f1: 2700, gain: 0.07, type: 'square' });
  }
  slideForward() {
    if (!this.ctx) return; const t = this.t;
    this._noise(t, 0.06, { type: 'bandpass', f0: 2200, f1: 1100, q: 1.5, gain: 0.85 });
    this._tone(t, 0.1, { f0: 330, f1: 140, gain: 0.5 });
    this._tone(t, 0.05, { f0: 3500, f1: 3000, gain: 0.1, type: 'square' });
  }
  cloth(v = 0.3) {
    if (!this.ctx) return; const t = this.t;
    this._noise(t, 0.28, { type: 'bandpass', f0: 700, f1: 2200, q: 0.8, gain: v, attack: 0.08 });
  }
  clap() {
    if (!this.ctx) return; const t = this.t;
    this._noise(t, 0.05, { type: 'lowpass', f0: 900, f1: 300, gain: 0.4 });
  }
  unholster() {
    if (!this.ctx) return; const t = this.t;
    this._tone(t, 0.012, { f0: 1800, f1: 1500, gain: 0.2, type: 'square' });
    this._noise(t, 0.16, { type: 'bandpass', f0: 1800, f1: 3000, q: 2, gain: 0.25, attack: 0.03 });
  }
  holster() {
    if (!this.ctx) return; const t = this.t;
    this._noise(t, 0.1, { type: 'bandpass', f0: 2600, f1: 1400, q: 2, gain: 0.3 });
    this._tone(t + 0.07, 0.03, { f0: 1700, f1: 1300, gain: 0.2, type: 'square' });
  }
  step(v = 0.25) {
    if (!this.ctx) return; const t = this.t;
    this._noise(t, 0.09, { type: 'lowpass', f0: 500, f1: 150, gain: v });
  }
  casing() {
    if (!this.ctx) return; const t = this.t;
    const f = 4200 + Math.random() * 1500;
    this._tone(t, 0.12, { f0: f, f1: f * 0.9, gain: 0.07 });
    this._tone(t + 0.07, 0.09, { f0: f * 1.1, f1: f, gain: 0.04 });
  }
  magDrop() {
    if (!this.ctx) return; const t = this.t;
    this._noise(t, 0.08, { type: 'lowpass', f0: 1800, f1: 400, gain: 0.5 });
    this._tone(t, 0.06, { f0: 700, f1: 300, gain: 0.2 });
  }
  impact(kind) {
    if (!this.ctx) return; const t = this.t;
    if (kind === 'steel') {
      const f = 1500 + Math.random() * 600;
      this._tone(t, 0.5, { f0: f, f1: f * 0.97, gain: 0.35, verb: 0.3 });
      this._tone(t, 0.3, { f0: f * 2.4, f1: f * 2.3, gain: 0.15 });
      this._noise(t, 0.04, { type: 'highpass', f0: 3000, f1: 2000, gain: 0.3 });
    } else if (kind === 'wood') {
      this._noise(t, 0.08, { type: 'bandpass', f0: 800, f1: 300, q: 1, gain: 0.45 });
    } else if (kind === 'paper') {
      this._noise(t, 0.04, { type: 'highpass', f0: 3000, f1: 2000, gain: 0.12 });
    } else {
      this._noise(t, 0.1, { type: 'lowpass', f0: 1500, f1: 400, gain: 0.4 });
      this._noise(t, 0.03, { type: 'highpass', f0: 2500, f1: 2000, gain: 0.2 });
    }
  }
}
