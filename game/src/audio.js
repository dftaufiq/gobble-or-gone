// audio.js — tiny WebAudio synth for Gobble or Gone: every sound is generated,
// no audio files. Gobbles, alarms, pickups, stings and the escape fanfare.

export class SoundBox {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'square', vol = 0.12, when = 0, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  gobble() { this.tone(320, 0.09, 'sawtooth', 0.1, 0, -140); this.tone(280, 0.09, 'sawtooth', 0.1, 0.1, -120); this.tone(340, 0.12, 'sawtooth', 0.1, 0.2, -160); }
  pickup() { this.tone(660, 0.07, 'square', 0.1); this.tone(990, 0.1, 'square', 0.1, 0.07); }
  corn() { this.tone(523, 0.08, 'triangle', 0.14); this.tone(659, 0.08, 'triangle', 0.14, 0.08); this.tone(784, 0.14, 'triangle', 0.14, 0.16); }
  spotted() { this.tone(880, 0.1, 'square', 0.13); this.tone(880, 0.14, 'square', 0.13, 0.14); }
  bark() { this.tone(180, 0.07, 'sawtooth', 0.14, 0, -60); this.tone(180, 0.07, 'sawtooth', 0.14, 0.11, -60); }
  hurt() { this.tone(220, 0.25, 'sawtooth', 0.15, 0, -160); }
  gate() { this.tone(392, 0.1, 'triangle', 0.14); this.tone(523, 0.1, 'triangle', 0.14, 0.1); this.tone(659, 0.1, 'triangle', 0.14, 0.2); this.tone(784, 0.22, 'triangle', 0.14, 0.3); }
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.14, i * 0.13)); }
  sting() { [392, 370, 349, 311].forEach((f, i) => this.tone(f, 0.22, 'sawtooth', 0.12, i * 0.18)); }
}
