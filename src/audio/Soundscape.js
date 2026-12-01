/**
 * Web Audio API procedural twilight soundscape.
 * Creates an ambient harmonic pad + crystalline chimes on portal transitions, memory opens, and birthday wishes.
 */
export class Soundscape {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.enabled = false;
    this.oscillators = [];
    this.lfo = null;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.Q.value = 1.2;

    filter.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Warm major-7th twilight pad (Fmaj7 voicing: F3, A3, C4, E4)
    const freqs = [174.61, 220.0, 261.63, 329.63];
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (i - 1.5) * 4.5;
      oscGain.gain.value = i === 0 ? 0.14 : 0.08;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      this.oscillators.push(osc);
    });

    // Gentle LFO breathing on the lowpass cutoff
    this.lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    this.lfo.frequency.value = 0.09;
    lfoGain.gain.value = 240;
    this.lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    this.lfo.start();
  }

  toggle() {
    if (!this.ctx) this.init();
    if (!this.ctx) return false;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.22 : 0.0001, now, 0.45);
    return this.enabled;
  }

  enable() {
    if (!this.enabled) {
      return this.toggle();
    }
    return true;
  }

  playChime(freq = 659.25, duration = 1.4) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playCometApproach() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(329.63, now);
    osc.frequency.exponentialRampToValueAtTime(880.0, now + 1.25);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.4);
  }

  playStarkPowerUp() {
    if (!this.enabled || !this.ctx) return;
    const chord = [261.63, 392.0, 523.25, 659.25];
    chord.forEach((f, i) => {
      setTimeout(() => this.playChime(f, 1.8), i * 70);
    });
  }

  playWishArpeggio() {
    if (!this.enabled || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playChime(n, 1.8), idx * 95);
    });
  }
}
