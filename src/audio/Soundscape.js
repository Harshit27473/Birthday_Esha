/**
 * Audio & soundscape controller:
 * Streams "Sparkle" (/audio/sparkle.mp3) with smooth volume fades for background music,
 * layered with subtle Web Audio API chimes & page-turn effects.
 */
export class Soundscape {
  constructor() {
    this.ctx = null;
    this.sfxGain = null;
    this.bgm = null;
    this.fadeRaf = null;
    this.targetVolume = 0.55;
    this.enabled = false;
    this.theme = 'space';
  }

  init() {
    if (!this.bgm) {
      this.bgm = new Audio('/audio/sparkle.mp3');
      this.bgm.loop = true;
      this.bgm.preload = 'auto';
      this.bgm.volume = 0;
    }

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.25;
        this.sfxGain.connect(this.ctx.destination);
      }
    }
  }

  fadeBgmTo(target, durationMs = 700, onDone = null) {
    if (!this.bgm) return;
    if (this.fadeRaf) cancelAnimationFrame(this.fadeRaf);

    const startVol = this.bgm.volume;
    const startTime = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t * (2 - t);
      this.bgm.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(step);
      } else {
        this.fadeRaf = null;
        onDone?.();
      }
    };
    this.fadeRaf = requestAnimationFrame(step);
  }

  setTheme(themeId) {
    this.theme = themeId;
  }

  toggle() {
    this.init();

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.enabled = !this.enabled;

    if (this.bgm) {
      if (this.enabled) {
        const playPromise = this.bgm.play();
        if (playPromise?.catch) {
          playPromise.catch(() => {});
        }
        this.fadeBgmTo(this.targetVolume, 900);
      } else {
        this.fadeBgmTo(0, 450, () => {
          if (!this.enabled) this.bgm.pause();
        });
      }
    }

    return this.enabled;
  }

  enable() {
    if (!this.enabled) {
      return this.toggle();
    }
    return true;
  }

  scheduleSfxTone(freq, startTime, duration = 1.6, velocity = 0.08) {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 4, 2200), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 380), startTime + duration * 0.75);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(velocity, startTime + 0.018);
    env.gain.exponentialRampToValueAtTime(velocity * 0.3, startTime + duration * 0.3);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.06);
  }

  playChime(freq = 659.25, duration = 1.4) {
    if (!this.enabled || !this.ctx) return;
    this.scheduleSfxTone(freq, this.ctx.currentTime, duration, 0.075);
  }

  playPageTurn(dir = 1) {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.16;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(dir > 0 ? 900 : 1200, now);
    bp.frequency.exponentialRampToValueAtTime(dir > 0 ? 1500 : 750, now + 0.26);
    bp.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  playCometApproach() {
    if (!this.enabled || !this.ctx) return;
    const notes = [392.0, 440.0, 523.25, 659.25, 783.99];
    const now = this.ctx.currentTime;
    notes.forEach((f, i) => {
      this.scheduleSfxTone(f, now + i * 0.18, 1.5, 0.065);
    });
  }

  playStarkPowerUp() {
    if (!this.enabled || !this.ctx) return;
    const chord = [293.66, 440.0, 587.33, 698.46, 880.0];
    const now = this.ctx.currentTime;
    chord.forEach((f, i) => {
      this.scheduleSfxTone(f, now + i * 0.075, 1.8, 0.075);
    });
  }

  playWishArpeggio() {
    if (!this.enabled || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    const now = this.ctx.currentTime;
    notes.forEach((n, idx) => {
      this.scheduleSfxTone(n, now + idx * 0.095, 1.8, 0.075);
    });
  }

  playCakeCelebration() {
    if (!this.enabled || !this.ctx) return;
    // Gentle Happy Birthday melodic phrase in C major
    const phrase = [
      { f: 523.25, t: 0.0 },
      { f: 523.25, t: 0.22 },
      { f: 587.33, t: 0.44 },
      { f: 523.25, t: 0.78 },
      { f: 698.46, t: 1.12 },
      { f: 659.25, t: 1.48 },
    ];
    const now = this.ctx.currentTime;
    phrase.forEach((n) => {
      this.scheduleSfxTone(n.f, now + n.t, 1.6, 0.09);
    });
  }
}
