// Every sound is synthesised with WebAudio — no files, no network.
// The context wakes on the first key press or click (autoplay rules),
// and M mutes the whole lake.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { gain = 0.2, freq = 800, q = 0.8, delay = 0, sweepTo = null } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    filter.Q.value = q;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, t0);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(env).connect(this.master);
    src.start(t0);
  }

  castWhoosh() { this.noise(0.45, { gain: 0.16, freq: 500, sweepTo: 2200, q: 1.6 }); }
  plop() {
    this.tone(320, 0.16, { type: 'sine', gain: 0.22, slideTo: 90 });
    this.noise(0.12, { gain: 0.1, freq: 900, sweepTo: 300 });
  }
  nibble() { this.tone(740, 0.07, { type: 'triangle', gain: 0.07 }); }
  bite() {
    this.tone(1180, 0.12, { type: 'triangle', gain: 0.22 });
    this.tone(1560, 0.18, { type: 'triangle', gain: 0.2, delay: 0.07 });
    this.noise(0.2, { gain: 0.14, freq: 1400, sweepTo: 500 });
  }
  reelClick() { this.noise(0.03, { gain: 0.05, freq: 2600, q: 3 }); }
  splash(big = false) {
    this.noise(big ? 0.5 : 0.28, { gain: big ? 0.26 : 0.15, freq: 1100, sweepTo: 350, q: 0.7 });
  }
  snap() {
    this.noise(0.08, { gain: 0.3, freq: 3200, q: 2 });
    this.tone(190, 0.3, { type: 'sawtooth', gain: 0.1, slideTo: 60, delay: 0.03 });
  }
  escape() { this.tone(520, 0.4, { type: 'triangle', gain: 0.14, slideTo: 180 }); }
  coin() {
    this.tone(1320, 0.09, { type: 'square', gain: 0.06 });
    this.tone(1760, 0.16, { type: 'square', gain: 0.06, delay: 0.07 });
  }
  buy() {
    this.coin();
    this.tone(880, 0.14, { type: 'triangle', gain: 0.14, delay: 0.14 });
  }
  denied() { this.tone(160, 0.18, { type: 'square', gain: 0.08, slideTo: 120 }); }
  catchFanfare(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', gain: 0.16, delay: i * 0.09 }));
    if (rarity >= 2) this.tone(1319, 0.4, { type: 'triangle', gain: 0.18, delay: 0.38 });
    if (rarity >= 4) this.tone(1568, 0.6, { type: 'sine', gain: 0.2, delay: 0.55 });
    this.splash(true);
  }
  duskBell() {
    this.tone(392, 1.1, { type: 'sine', gain: 0.18 });
    this.tone(587, 0.9, { type: 'sine', gain: 0.1, delay: 0.02 });
  }
}
