import { clamp } from '../utils/math';
import { createSoundscapeBuffers } from './soundscapeBuffers';
import { getAmbienceWeights } from './soundscapeZones';

const SESSION_KEY = 'tawang-audio-muted';
const VOLUME_KEY = 'tawang-audio-volume';

// D Major Pentatonic Himalayan bansuri flute palette (warm, contemplative, timeless)
const FLUTE_SCALE = {
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  A4: 440.0,
  B4: 493.88,
  D5: 587.33,
  E5: 659.25,
};

// Slow, spacious, serene melodic phrases (never hurried, generous rests between phrases)
const FLUTE_PHRASES = [
  [
    { n: 'A4', d: 2.6, g: 0.78 },
    { n: 'B4', d: 1.5, g: 0.65 },
    { n: 'A4', d: 2.2, g: 0.7 },
    { n: 'Fs4', d: 3.6, g: 0.74 },
  ],
  [
    { n: 'D4', d: 2.8, g: 0.7 },
    { n: 'E4', d: 1.8, g: 0.68 },
    { n: 'Fs4', d: 2.4, g: 0.75 },
    { n: 'A4', d: 3.8, g: 0.8 },
  ],
  [
    { n: 'D5', d: 2.4, g: 0.72 },
    { n: 'B4', d: 1.9, g: 0.68 },
    { n: 'A4', d: 2.5, g: 0.74 },
    { n: 'E4', d: 3.4, g: 0.65 },
  ],
  [
    { n: 'Fs4', d: 2.2, g: 0.7 },
    { n: 'A4', d: 2.1, g: 0.76 },
    { n: 'B4', d: 2.6, g: 0.74 },
    { n: 'D5', d: 3.8, g: 0.68 },
  ],
  [
    { n: 'B4', d: 2.0, g: 0.66 },
    { n: 'A4', d: 2.2, g: 0.72 },
    { n: 'Fs4', d: 1.8, g: 0.64 },
    { n: 'E4', d: 2.1, g: 0.62 },
    { n: 'D4', d: 4.0, g: 0.7 },
  ],
  [
    { n: 'E5', d: 2.2, g: 0.62 },
    { n: 'D5', d: 2.4, g: 0.7 },
    { n: 'A4', d: 4.2, g: 0.74 },
  ],
];

// Soft warm harmonic pad chords underneath the flute (no buzz, pure gentle fifths & maj7s)
const PAD_CHORDS = [
  [146.83, 220.0, 293.66], // D sus / open fifth
  [164.81, 220.0, 293.66], // Em7 / airy modal color
  [123.47, 185.0, 293.66], // Bm7 warmth
  [110.0, 164.81, 293.66], // A sus4 serenity
];

const BIRD_PHRASES = [
  [1.0, 1.13, 0.96],
  [1.0, 1.18],
  [1.09, 1.0, 0.92],
  [1.0, 1.08, 1.2],
];

/**
 * Original Procedural Cinematic Himalayan Soundscape Engine:
 *  - Shared single AudioContext initialized strictly on explicit user interaction
 *  - Separate internal `musicBus` (bansuri-inspired flute, warm pad, subtle drone) &
 *    `ambienceBus` (location-specific wind, gusts, flag flutter, river, waterfall, lake, birds, bell)
 *  - Zero external copyrighted recordings, zero chanting, zero singing bowls, zero percussion
 *  - Continuous background music — scrolling NEVER stops or restarts the melody
 *  - Single-source-of-truth snapshot synced instantaneously with React UI
 */
class HimalayanSoundscapeEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicBus = null;
    this.ambienceBus = null;
    this.sanctuarySend = null;
    this.valleySend = null;
    this.buffers = null;
    this.buses = null;
    this.persistentNodes = [];
    this.padOscs = [];

    this.muted = true;
    this.isPlaying = false;
    this.volume = this._getSavedVolume();
    this.musicLevel = 0.78;
    this.ambienceLevel = 0.68;

    this.lastProgress = 0;
    this.lastUpdateMs = 0;
    this.waterfallProximity = 0;
    this.reducedMotion = false;

    this.activeVoices = 0;
    this.maxVoices = 6;
    this.schedulerTimer = null;
    this.nextFluteAt = 0;
    this.nextPadAt = 0;
    this.nextBellAt = 0;
    this.nextBirdAt = 0;
    this.phraseIdx = 0;
    this.chordIdx = 0;

    this.listeners = new Set();
  }

  getSavedMuted() {
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY);
      return raw === null ? true : raw === '1';
    } catch {
      return true;
    }
  }

  _saveMuted(m) {
    try {
      window.sessionStorage.setItem(SESSION_KEY, m ? '1' : '0');
    } catch {
      // ignore
    }
  }

  _getSavedVolume() {
    try {
      const raw = window.sessionStorage.getItem(VOLUME_KEY);
      if (raw === null) return 0.72;
      const v = parseFloat(raw);
      return Number.isFinite(v) ? clamp(v, 0, 1) : 0.72;
    } catch {
      return 0.72;
    }
  }

  _saveVolume(v) {
    try {
      window.sessionStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      // ignore
    }
  }

  getSnapshot() {
    return {
      muted: this.muted,
      enabled: !this.muted,
      isPlaying: this.isPlaying,
      trackMissing: false,
      volume: this.volume,
    };
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  _initGraph() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master warm chain preventing harsh highs, rumble boom, or clipping
    const subCut = ctx.createBiquadFilter();
    subCut.type = 'highpass';
    subCut.frequency.value = 38;
    subCut.Q.value = 0.5;

    const warmShelf = ctx.createBiquadFilter();
    warmShelf.type = 'highshelf';
    warmShelf.frequency.value = 3600;
    warmShelf.gain.value = -4.2;

    const masterLpf = ctx.createBiquadFilter();
    masterLpf.type = 'lowpass';
    masterLpf.frequency.value = 6600;
    masterLpf.Q.value = 0.45;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 24;
    compressor.ratio.value = 2.8;
    compressor.attack.value = 0.06;
    compressor.release.value = 0.4;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0;

    subCut.connect(warmShelf);
    warmShelf.connect(masterLpf);
    masterLpf.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;

    // Separate internal buses for continuous meditation music vs environmental ambience
    const musicBus = ctx.createGain();
    musicBus.gain.value = this.musicLevel;
    musicBus.connect(subCut);
    this.musicBus = musicBus;

    const ambienceBus = ctx.createGain();
    ambienceBus.gain.value = this.ambienceLevel;
    ambienceBus.connect(subCut);
    this.ambienceBus = ambienceBus;

    const buffers = createSoundscapeBuffers(ctx);
    this.buffers = buffers;

    // Warm stereo convolution reverbs
    const sanctuarySend = ctx.createConvolver();
    sanctuarySend.buffer = buffers.sanctuaryIR;
    const sanctuaryOut = ctx.createGain();
    sanctuaryOut.gain.value = 0.58;
    sanctuarySend.connect(sanctuaryOut);
    sanctuaryOut.connect(musicBus);
    this.sanctuarySend = sanctuarySend;

    const valleySend = ctx.createConvolver();
    valleySend.buffer = buffers.valleyIR;
    const valleyOut = ctx.createGain();
    valleyOut.gain.value = 0.42;
    valleySend.connect(valleyOut);
    valleyOut.connect(ambienceBus);
    this.valleySend = valleySend;

    const nodes = [];
    const makeLoop = (buf, rate = 1.0) => {
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.playbackRate.value = rate;
      nodes.push(s);
      return s;
    };

    // === A. CONTINUOUS MEDITATION MUSIC LAYER (never stops/restarts on scroll) ===
    // 1. Subtle deep warm ambient drone (pure D2 + A2 sine, velvet quiet cushion)
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.085;
    const droneLpf = ctx.createBiquadFilter();
    droneLpf.type = 'lowpass';
    droneLpf.frequency.value = 240;
    [
      { hz: 73.42, type: 'sine', a: 0.62 }, // D2
      { hz: 110.0, type: 'sine', a: 0.34 }, // A2
      { hz: 146.83, type: 'triangle', a: 0.14 }, // D3 velvet fifth warmth
    ].forEach(({ hz, type, a }) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = hz;
      const g = ctx.createGain();
      g.gain.value = a;
      osc.connect(g);
      g.connect(droneLpf);
      nodes.push(osc);
    });
    droneLpf.connect(droneGain);
    droneGain.connect(musicBus);
    droneGain.connect(sanctuarySend);

    // 2. Sustained warm evolving chord pad (3 smooth oscillators glided softly across PAD_CHORDS)
    const padGain = ctx.createGain();
    padGain.gain.value = 0.058;
    const padLpf = ctx.createBiquadFilter();
    padLpf.type = 'lowpass';
    padLpf.frequency.value = 540;
    const padOscs = PAD_CHORDS[0].map((hz) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = hz;
      const og = ctx.createGain();
      og.gain.value = 0.32;
      osc.connect(og);
      og.connect(padLpf);
      nodes.push(osc);
      return osc;
    });
    padLpf.connect(padGain);
    padGain.connect(musicBus);
    padGain.connect(sanctuarySend);
    this.padOscs = padOscs;

    // === B. LOCATION-SPECIFIC ENVIRONMENTAL AMBIENCE LAYERS (reused continuously!) ===
    // 1. Gentle mountain breeze
    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.0;
    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 300;
    makeLoop(buffers.breeze, 0.94).connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(ambienceBus);

    // 2. High-altitude rolling wind gusts (Bumla Pass only)
    const gustGain = ctx.createGain();
    gustGain.gain.value = 0.0;
    const gustFilter = ctx.createBiquadFilter();
    gustFilter.type = 'bandpass';
    gustFilter.frequency.value = 440;
    gustFilter.Q.value = 0.9;
    const gustLfo = ctx.createOscillator();
    gustLfo.type = 'sine';
    gustLfo.frequency.value = 0.095;
    const gustDepth = ctx.createGain();
    gustDepth.gain.value = 180;
    gustLfo.connect(gustDepth);
    gustDepth.connect(gustFilter.frequency);
    nodes.push(gustLfo);
    makeLoop(buffers.breeze, 1.24).connect(gustFilter);
    gustFilter.connect(gustGain);
    gustGain.connect(ambienceBus);
    gustGain.connect(valleySend);

    // 3. Subtle prayer-flag cloth flutter (sparse organic gusts at Bumla Pass ONLY)
    const flagGain = ctx.createGain();
    flagGain.gain.value = 0.0;
    const flagFilter = ctx.createBiquadFilter();
    flagFilter.type = 'bandpass';
    flagFilter.frequency.value = 780;
    flagFilter.Q.value = 1.6;
    makeLoop(buffers.flagFlutter, 1.0).connect(flagFilter);
    flagFilter.connect(flagGain);
    flagGain.connect(ambienceBus);

    // 4. Gentle flowing river whisper (Jang valley)
    const riverGain = ctx.createGain();
    riverGain.gain.value = 0.0;
    const riverFilter = ctx.createBiquadFilter();
    riverFilter.type = 'bandpass';
    riverFilter.frequency.value = 480;
    riverFilter.Q.value = 0.65;
    makeLoop(buffers.waterfall, 0.78).connect(riverFilter);
    riverFilter.connect(riverGain);
    riverGain.connect(ambienceBus);
    riverGain.connect(valleySend);

    // 5. Layered cascading Nuranang waterfall (rich body + fine misty splash)
    const fallsBodyGain = ctx.createGain();
    fallsBodyGain.gain.value = 0.0;
    const fallsBodyFilter = ctx.createBiquadFilter();
    fallsBodyFilter.type = 'lowpass';
    fallsBodyFilter.frequency.value = 780;
    makeLoop(buffers.waterfall, 0.92).connect(fallsBodyFilter);
    fallsBodyFilter.connect(fallsBodyGain);
    fallsBodyGain.connect(ambienceBus);
    fallsBodyGain.connect(valleySend);

    const fallsSplashGain = ctx.createGain();
    fallsSplashGain.gain.value = 0.0;
    const fallsSplashFilter = ctx.createBiquadFilter();
    fallsSplashFilter.type = 'bandpass';
    fallsSplashFilter.frequency.value = 1580;
    fallsSplashFilter.Q.value = 0.55;
    makeLoop(buffers.waterfall, 1.46).connect(fallsSplashFilter);
    fallsSplashFilter.connect(fallsSplashGain);
    fallsSplashGain.connect(valleySend);

    // 6. Calm Madhuri Lake shoreline lapping (quieter & more spacious than waterfall)
    const lakeGain = ctx.createGain();
    lakeGain.gain.value = 0.0;
    const lakeFilter = ctx.createBiquadFilter();
    lakeFilter.type = 'bandpass';
    lakeFilter.frequency.value = 390;
    lakeFilter.Q.value = 0.75;
    makeLoop(buffers.lake, 0.96).connect(lakeFilter);
    lakeFilter.connect(lakeGain);
    lakeGain.connect(ambienceBus);
    lakeGain.connect(valleySend);

    nodes.forEach((n) => n.start());
    this.persistentNodes = nodes;

    this.buses = {
      breezeGain,
      breezeFilter,
      gustGain,
      flagGain,
      riverGain,
      fallsBodyGain,
      fallsSplashGain,
      lakeGain,
    };

    return true;
  }

  _trackVoice(sec) {
    this.activeVoices++;
    window.setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, Math.ceil((sec + 0.35) * 1000));
  }

  /** Plays a gentle, breathy Himalayan bansuri-inspired flute phrase */
  _playFlutePhrase() {
    if (!this.ctx || !this.musicBus || this.muted) return 4;
    const phrase = FLUTE_PHRASES[this.phraseIdx % FLUTE_PHRASES.length];
    this.phraseIdx++;

    const now = this.ctx.currentTime + 0.05;
    const out = this.ctx.createGain();
    out.gain.value = 1.0;

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 2150;
    lpf.Q.value = 0.6;

    const dryGain = this.ctx.createGain();
    dryGain.gain.value = 0.42;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.78;

    out.connect(lpf);
    lpf.connect(dryGain);
    lpf.connect(wetGain);
    dryGain.connect(this.musicBus);
    wetGain.connect(this.sanctuarySend);

    let t = now;
    const cleanupList = [];

    phrase.forEach((step) => {
      const freq = FLUTE_SCALE[step.n];
      const dur = step.d;
      const amp = step.g * 0.145;

      // Expressive bamboo-flute fundamental + gentle octave/third harmonics
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq * 0.992, t);
      osc1.frequency.exponentialRampToValueAtTime(freq, t + 0.16); // subtle gentle slide into pitch

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, t);

      const g2 = this.ctx.createGain();
      g2.gain.value = 0.16;

      // Subtle natural delayed vibrato (enters gently after attack like a live player)
      const vib = this.ctx.createOscillator();
      vib.type = 'sine';
      vib.frequency.value = 4.4 + Math.random() * 0.4;
      const vibGain = this.ctx.createGain();
      vibGain.gain.setValueAtTime(0.0, t);
      vibGain.gain.linearRampToValueAtTime(freq * 0.0085, t + Math.min(0.65, dur * 0.4));
      vib.connect(vibGain);
      vibGain.connect(osc1.frequency);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amp, t + Math.min(0.38, dur * 0.22));
      env.gain.setValueAtTime(amp * 0.92, t + dur * 0.68);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc1.connect(env);
      osc2.connect(g2);
      g2.connect(env);

      // Soft breathy airiness pitched to the flute note
      let breathSrc = null;
      if (this.buffers?.breath) {
        breathSrc = this.ctx.createBufferSource();
        breathSrc.buffer = this.buffers.breath;
        const bpf = this.ctx.createBiquadFilter();
        bpf.type = 'bandpass';
        bpf.frequency.value = freq * 1.05;
        bpf.Q.value = 4.2;
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.linearRampToValueAtTime(amp * 0.42, t + 0.18);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        breathSrc.connect(bpf);
        bpf.connect(bg);
        bg.connect(out);
        breathSrc.start(t, Math.random() * 3.0, dur + 0.05);
      }

      env.connect(out);
      osc1.start(t);
      osc2.start(t);
      vib.start(t);
      osc1.stop(t + dur + 0.08);
      osc2.stop(t + dur + 0.08);
      vib.stop(t + dur + 0.08);
      cleanupList.push(osc1, osc2, vib, env, g2, vibGain);
      if (breathSrc) cleanupList.push(breathSrc);

      t += dur - 0.14; // soft breathing legato overlap
    });

    const totalDur = t - now + 0.4;
    this._trackVoice(totalDur);
    window.setTimeout(() => {
      cleanupList.forEach((n) => {
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      });
      try {
        out.disconnect();
        lpf.disconnect();
        dryGain.disconnect();
        wetGain.disconnect();
      } catch {
        // ignore
      }
    }, Math.ceil((totalDur + 4.8) * 1000));

    return totalDur;
  }

  /** Smoothly glides the warm pad chord every ~16–22 s */
  _shiftPadChord() {
    if (!this.ctx || !this.padOscs.length || this.muted) return;
    this.chordIdx = (this.chordIdx + 1) % PAD_CHORDS.length;
    const chord = PAD_CHORDS[this.chordIdx];
    const now = this.ctx.currentTime;
    this.padOscs.forEach((osc, i) => {
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.setTargetAtTime(chord[i], now, 2.8);
    });
  }

  /** Sparse authentic-sounding Tibetan-style bronze monastery bell (monastery ONLY) */
  _playMonasteryBell(weight) {
    if (!this.ctx || !this.valleySend || this.muted || this.activeVoices >= this.maxVoices) return;
    const now = this.ctx.currentTime;
    const base = 196.0; // Warm low bronze G3
    const partials = [
      { ratio: 1.0, amp: 1.0, dec: 1.0 },
      { ratio: 2.0, amp: 0.42, dec: 0.72 },
      { ratio: 2.756, amp: 0.28, dec: 0.54 },
      { ratio: 4.07, amp: 0.12, dec: 0.34 },
    ];
    const decay = 9.2;

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 840;
    const dryG = this.ctx.createGain();
    dryG.gain.value = 0.35;
    const wetG = this.ctx.createGain();
    wetG.gain.value = 0.75;

    lpf.connect(dryG);
    lpf.connect(wetG);
    dryG.connect(this.ambienceBus);
    wetG.connect(this.sanctuarySend);

    const peak = weight * 0.085;
    const nodes = [lpf, dryG, wetG];
    partials.forEach((part) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * part.ratio * (0.998 + Math.random() * 0.004);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      // Soft felt-mallet attack eliminates harsh metallic clang
      env.gain.linearRampToValueAtTime(peak * part.amp, now + 0.055);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decay * part.dec);
      osc.connect(env);
      env.connect(lpf);
      osc.start(now);
      osc.stop(now + decay * part.dec + 0.12);
      nodes.push(osc, env);
    });

    this._trackVoice(decay);
    window.setTimeout(() => {
      nodes.forEach((n) => {
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      });
    }, Math.ceil((decay + 4.8) * 1000));
  }

  /** Soft distant Himalayan songbird call sitting far across the valley reverb */
  _playDistantBird(weight) {
    if (!this.ctx || !this.valleySend || this.muted || this.activeVoices >= this.maxVoices) return;
    const now = this.ctx.currentTime;
    const phrase = BIRD_PHRASES[Math.floor(Math.random() * BIRD_PHRASES.length)];
    const baseFreq = 1360 + Math.random() * 640;

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 2200;

    const nodes = [lpf];
    if (typeof this.ctx.createStereoPanner === 'function') {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = (Math.random() - 0.5) * 1.45;
      lpf.connect(pan);
      pan.connect(this.valleySend);
      nodes.push(pan);
    } else {
      lpf.connect(this.valleySend);
    }

    let t = now;
    phrase.forEach((ratio, idx) => {
      const dur = 0.14 + Math.random() * 0.1;
      const gap = 0.09 + Math.random() * 0.14;
      const f0 = baseFreq * ratio;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.1, t + dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(f0 * (idx === phrase.length - 1 ? 0.92 : 0.98), t + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(weight * 0.015, t + dur * 0.26);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(g);
      g.connect(lpf);
      osc.start(t);
      osc.stop(t + dur + 0.04);
      nodes.push(osc, g);
      t += dur + gap;
    });

    const total = Math.max(1.0, t - now);
    this._trackVoice(total);
    window.setTimeout(() => {
      nodes.forEach((n) => {
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      });
    }, Math.ceil((total + 3.6) * 1000));
  }

  _startScheduler() {
    if (this.schedulerTimer !== null) return;
    const nowMs = performance.now();
    this.nextFluteAt = nowMs + 900;
    this.nextPadAt = nowMs + 16000;
    this.nextBellAt = nowMs + 2200;
    this.nextBirdAt = nowMs + 4200;

    this.schedulerTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = performance.now();
      const w = getAmbienceWeights(this.lastProgress);
      const quiet = this.reducedMotion ? 0.72 : 1.0;

      if (t >= this.nextFluteAt) {
        const dur = this._playFlutePhrase();
        this.nextFluteAt = t + dur * 1000 + 3200 + Math.random() * 3400;
      }

      if (t >= this.nextPadAt) {
        this._shiftPadChord();
        this.nextPadAt = t + 16000 + Math.random() * 6000;
      }

      if (w.bell > 0.22 && t >= this.nextBellAt) {
        this._playMonasteryBell(w.bell * quiet);
        this.nextBellAt = t + 22000 + Math.random() * 14000;
      }

      if (w.birds > 0.28 && t >= this.nextBirdAt) {
        this._playDistantBird(w.birds * quiet);
        this.nextBirdAt = t + 9000 + Math.random() * 11000;
      }
    }, 320);
  }

  _stopScheduler() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  /** Smoothly updates ONLY location-specific ambience gain values — zero node creation! */
  updateProgress(globalP) {
    const p = clamp(globalP, 0, 1);
    this.lastProgress = p;
    if (!this.ctx || !this.buses || this.muted) return;

    const nowMs = performance.now();
    if (nowMs - this.lastUpdateMs < 75) return;
    this.lastUpdateMs = nowMs;

    const w = getAmbienceWeights(p);
    const now = this.ctx.currentTime;
    const tc = this.reducedMotion ? 0.72 : 0.48;

    this.buses.breezeGain.gain.setTargetAtTime(w.breeze * 0.2, now, tc);
    this.buses.breezeFilter.frequency.setTargetAtTime(w.breezeCutoff, now, tc);
    this.buses.gustGain.gain.setTargetAtTime(w.gust * 0.14, now, tc);
    this.buses.flagGain.gain.setTargetAtTime(w.flagFlutter * 0.09, now, tc);
    this.buses.riverGain.gain.setTargetAtTime(w.river * 0.13, now, tc);

    const prox = 0.56 + this.waterfallProximity * 0.58;
    this.buses.fallsBodyGain.gain.setTargetAtTime(w.fallsBody * 0.36 * prox, now, tc);
    this.buses.fallsSplashGain.gain.setTargetAtTime(w.fallsSplash * 0.14 * prox, now, tc);
    this.buses.lakeGain.gain.setTargetAtTime(w.lake * 0.15, now, tc);
  }

  setWaterfallProximity(intensity = 0) {
    this.waterfallProximity = clamp(intensity, 0, 1);
  }

  setVolume(val) {
    this.volume = clamp(val, 0, 1);
    this._saveVolume(this.volume);
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.88, this.ctx.currentTime, 0.12);
    }
    this._emit();
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    this._saveMuted(this.muted);
    this._emit();

    if (this.muted) {
      this._stopScheduler();
      this.isPlaying = false;
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0, now, 0.24);
      }
      this._emit();
      return false;
    }

    if (!this._initGraph()) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.isPlaying = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume * 0.88, now + (this.reducedMotion ? 1.8 : 1.25));

    this.lastUpdateMs = 0;
    this.updateProgress(this.lastProgress);
    this._startScheduler();
    this._emit();
    return true;
  }

  toggle() {
    return this.setMuted(!this.muted);
  }

  dispose() {
    this._stopScheduler();
    this.muted = true;
    this.isPlaying = false;
    this.persistentNodes.forEach((n) => {
      try {
        n.stop();
        n.disconnect();
      } catch {
        // ignore
      }
    });
    this.persistentNodes = [];
    this.padOscs = [];
    this.buses = null;
    this.buffers = null;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.musicBus = null;
      this.ambienceBus = null;
      this.sanctuarySend = null;
      this.valleySend = null;
    }
    this._emit();
  }
}

export const environmentalAudio = new HimalayanSoundscapeEngine();
