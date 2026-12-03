// Web Audio Synthesizer for Realistic Tactile Feedback
export class FidgetAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private cachedSnapBuffer: AudioBuffer | null = null;
  private lastPopPerfMs = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  private enablePlaybackAudioSession() {
    try {
      if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
        const session = (navigator as any).audioSession;
        if (session && session.type !== 'playback') {
          session.type = 'playback';
        }
      }
    } catch {}
  }

  private init() {
    this.enablePlaybackAudioSession();
    if (!this.ctx && typeof window !== 'undefined') {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.limiter = this.ctx.createDynamicsCompressor();
          this.limiter.threshold.setValueAtTime(-1.0, this.ctx.currentTime);
          this.limiter.ratio.setValueAtTime(12.0, this.ctx.currentTime);
          this.limiter.connect(this.ctx.destination);

          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.setValueAtTime(0.58, this.ctx.currentTime);
          this.masterGain.connect(this.limiter);
        }
      } catch (e) {
        console.warn('Failed to initialize AudioContext:', e);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  unlock(): Promise<void> {
    this.init();
    if (!this.ctx) return Promise.resolve();
    if (this.ctx.state === 'running') return Promise.resolve();

    // Play a silent 1-sample buffer to unlock WebKit audio hardware inside the user gesture
    try {
      const silentBuf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silentBuf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {}

    return this.ctx.resume().catch(() => {});
  }

  private getDestination(): AudioNode {
    return this.masterGain || this.ctx?.destination || (null as any);
  }

  private emitPopIt(ctx: AudioContext, isPoppingIn: boolean, pitchModifier: number) {
    const now = ctx.currentTime;

    // 1. High-frequency silicone dome snap transient (cached buffer to eliminate allocations)
    const snapLen = 0.008;
    if (!this.cachedSnapBuffer) {
      const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * snapLen)), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.24));
      }
      this.cachedSnapBuffer = buf;
    }

    const snapSource = ctx.createBufferSource();
    snapSource.buffer = this.cachedSnapBuffer;

    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime((isPoppingIn ? 2600 : 1900) * pitchModifier, now);
    snapFilter.Q.setValueAtTime(3.6, now);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(isPoppingIn ? 0.55 : 0.36, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + snapLen);

    snapSource.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(this.getDestination());
    snapSource.start(now);

    // 2. Resonant air cavity plop/thock (Helmholtz dome displacement)
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();

    const startFreq = (isPoppingIn ? 460 : 350) * pitchModifier + (Math.random() * 20 - 10);
    const endFreq = (isPoppingIn ? 245 : 175) * pitchModifier;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.048);

    oscGain.gain.setValueAtTime(isPoppingIn ? 0.6 : 0.45, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    const cavityFilter = ctx.createBiquadFilter();
    cavityFilter.type = 'lowpass';
    cavityFilter.frequency.setValueAtTime(1450 * pitchModifier, now);

    osc.connect(cavityFilter);
    cavityFilter.connect(oscGain);
    oscGain.connect(this.getDestination());

    osc.start(now);
    osc.stop(now + 0.07);

    // 3. Tactile sub-bass thump
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime((isPoppingIn ? 135 : 108) * pitchModifier, now);
    subOsc.frequency.exponentialRampToValueAtTime(52, now + 0.038);

    subGain.gain.setValueAtTime(0.36, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

    subOsc.connect(subGain);
    subGain.connect(this.getDestination());

    subOsc.start(now);
    subOsc.stop(now + 0.045);
  }

  playPopIt(isPoppingIn = true, pitchModifier = 1.0, enabled = true) {
    if (!enabled) return;
    try {
      // Throttle ultra-rapid micro bursts (<12ms wall clock) without rejecting first tap at ctx.currentTime === 0
      const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (this.lastPopPerfMs > 0 && perfNow - this.lastPopPerfMs < 12) return;
      this.lastPopPerfMs = perfNow;

      this.init();
      if (!this.ctx) return;

      if (this.ctx.state === 'running') {
        this.emitPopIt(this.ctx, isPoppingIn, pitchModifier);
      } else {
        this.unlock().then(() => {
          if (this.ctx && this.ctx.state === 'running') {
            this.emitPopIt(this.ctx, isPoppingIn, pitchModifier);
          }
        });
      }
    } catch (e) {}
  }

  playBubbleWrap(pitchModifier = 1.0, enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // 1. Explosive air burst rupture (transient noise burst)
      const burstLen = 0.024;
      const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * burstLen));
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const decay = Math.exp(-i / (bufferSize * 0.16));
        data[i] = (Math.random() * 2 - 1) * decay;
      }

      const burstSource = this.ctx.createBufferSource();
      burstSource.buffer = buffer;

      const burstFilter = this.ctx.createBiquadFilter();
      burstFilter.type = 'bandpass';
      burstFilter.frequency.setValueAtTime((4200 + Math.random() * 600) * pitchModifier, now);
      burstFilter.Q.setValueAtTime(2.5, now);

      const burstGain = this.ctx.createGain();
      burstGain.gain.setValueAtTime(0.55, now);
      burstGain.gain.exponentialRampToValueAtTime(0.001, now + burstLen);

      burstSource.connect(burstFilter);
      burstFilter.connect(burstGain);
      burstGain.connect(this.getDestination());
      burstSource.start(now);

      // 2. Rapid acoustic air decompression pop
      const airOsc = this.ctx.createOscillator();
      const airGain = this.ctx.createGain();
      airOsc.type = 'triangle';
      const airFreq = (1200 + Math.random() * 200) * pitchModifier;
      airOsc.frequency.setValueAtTime(airFreq, now);
      airOsc.frequency.exponentialRampToValueAtTime(260 * pitchModifier, now + 0.016);

      airGain.gain.setValueAtTime(0.45, now);
      airGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

      airOsc.connect(airGain);
      airGain.connect(this.getDestination());
      airOsc.start(now);
      airOsc.stop(now + 0.022);

      // 3. Post-pop plastic crinkle micro-crackles (realistic plastic relaxation)
      const crinkleCount = 2 + Math.floor(Math.random() * 2);
      for (let c = 0; c < crinkleCount; c++) {
        const crinkleDelay = 0.007 + (c * 0.007) + (Math.random() * 0.004);
        const crinkleLen = 0.005;
        const cBuffer = this.ctx.createBuffer(1, Math.max(1, Math.floor(this.ctx.sampleRate * crinkleLen)), this.ctx.sampleRate);
        const cData = cBuffer.getChannelData(0);
        for (let j = 0; j < cData.length; j++) {
          cData[j] = (Math.random() * 2 - 1) * Math.exp(-j / (cData.length * 0.2));
        }
        const cSource = this.ctx.createBufferSource();
        cSource.buffer = cBuffer;

        const cFilter = this.ctx.createBiquadFilter();
        cFilter.type = 'highpass';
        cFilter.frequency.setValueAtTime(3400 + Math.random() * 800, now + crinkleDelay);

        const cGain = this.ctx.createGain();
        cGain.gain.setValueAtTime(0.18 + Math.random() * 0.08, now + crinkleDelay);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + crinkleDelay + crinkleLen);

        cSource.connect(cFilter);
        cFilter.connect(cGain);
        cGain.connect(this.getDestination());
        cSource.start(now + crinkleDelay);
      }
    } catch (e) {}
  }

  playPlasticUnroll(enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const len = 0.14;
      const buf = this.ctx.createBuffer(1, Math.max(1, Math.floor(this.ctx.sampleRate * len)), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3600, now);
      filter.Q.setValueAtTime(1.8, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + len);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getDestination());
      src.start(now);
    } catch (e) {}
  }

  playPop(pitchModifier = 1.0, enabled = true) {
    this.playPopIt(true, pitchModifier, enabled);
  }

  playSwitch(type: 'blue' | 'brown' | 'red' | 'relay', enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      if (type === 'blue') {
        // High crisp tactile click
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1800, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.03);
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        osc.connect(gain);
        gain.connect(this.getDestination());
        osc.start(now);
        osc.stop(now + 0.035);
      } else if (type === 'brown') {
        // Muted thud click
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.05);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(this.getDestination());
        osc.start(now);
        osc.stop(now + 0.055);
      } else if (type === 'red') {
        // Soft linear bounce
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.04);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(gain);
        gain.connect(this.getDestination());
        osc.start(now);
        osc.stop(now + 0.045);
      } else {
        // Mechanical heavy toggle relay
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(900, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.04);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(gain);
        gain.connect(this.getDestination());
        osc.start(now);
        osc.stop(now + 0.045);
      }
    } catch (e) {}
  }

  playSpinnerTick(enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.015);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
      osc.connect(gain);
      gain.connect(this.getDestination());
      osc.start(now);
      osc.stop(now + 0.02);
    } catch (e) {}
  }

  playSwitchLatch(enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // Heavy metallic snap transient 1
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(1400, now);
      osc1.frequency.exponentialRampToValueAtTime(320, now + 0.012);
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.014);
      osc1.connect(gain1);
      gain1.connect(this.getDestination());
      osc1.start(now);
      osc1.stop(now + 0.016);

      // Chassis body resonant thunk transient 2
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(450, now + 0.008);
      osc2.frequency.exponentialRampToValueAtTime(110, now + 0.035);
      gain2.gain.setValueAtTime(0.28, now + 0.008);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc2.connect(gain2);
      gain2.connect(this.getDestination());
      osc2.start(now + 0.008);
      osc2.stop(now + 0.04);
    } catch (e) {}
  }

  playSquish(pitchModifier = 1.0, enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // 1. Wet fluid friction noise
      const len = 0.028;
      const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * len));
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100 * pitchModifier, now);
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.25, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + len);
      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.getDestination());
      noiseSource.start(now);

      // 2. Elastic gel wobble pop
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320 * pitchModifier, now);
      osc.frequency.exponentialRampToValueAtTime(140 * pitchModifier, now + 0.035);
      oscGain.gain.setValueAtTime(0.32, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(oscGain);
      oscGain.connect(this.getDestination());
      osc.start(now);
      osc.stop(now + 0.045);
    } catch (e) {}
  }

  playChime(frequency = 528, duration = 0.6, enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // 1. Pure calming fundamental
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(frequency, now);

      gain1.gain.setValueAtTime(0.22, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc1.connect(gain1);
      gain1.connect(this.getDestination());
      osc1.start(now);
      osc1.stop(now + duration + 0.05);

      // 2. Crystal shimmer overtone
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(frequency * 2.015, now);

      gain2.gain.setValueAtTime(0.08, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + (duration * 0.7));

      osc2.connect(gain2);
      gain2.connect(this.getDestination());
      osc2.start(now);
      osc2.stop(now + duration);
    } catch (e) {}
  }

  playStoneRub(enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const len = 0.035;
      const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * len));
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.Q.setValueAtTime(1.2, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + len);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.getDestination());
      source.start(now);
    } catch (e) {}
  }

  playGearClick(pitch = 1.0, enabled = true) {
    if (!enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2600 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(800 * pitch, now + 0.012);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);

      osc.connect(gain);
      gain.connect(this.getDestination());
      osc.start(now);
      osc.stop(now + 0.015);
    } catch (e) {}
  }
}

import { getHapticIntensity, getHapticMultiplier } from '../../services/haptics';

export const audioEngine = new FidgetAudioEngine();

export const triggerHaptic = (ms = 25, enabled = true) => {
  if (!enabled) return;
  const intensity = getHapticIntensity();
  if (intensity === 'off') return;
  const mult = getHapticMultiplier(intensity);
  const scaledMs = Math.max(5, Math.round(ms * mult));
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(scaledMs);
    } catch (e) {}
  }
};

export interface FidgetToyProps {
  soundEnabled: boolean;
  hapticEnabled: boolean;
}
