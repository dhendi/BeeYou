import { enableSilentModePlayback, unlockAudioHardwareNode } from '../../utils/audio/context';

export interface TiltSandAudioOptions {
  /** Relative brightness per preset: 0.65 (volcanic/river) .. 1.15 (coral/beach) */
  brightness?: number;
  /** Coarse/fine tuning: 0.5 (fine silt) .. 1.5 (coarse pebbles) */
  grainScale?: number;
}

export class TiltSandAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private fallbackGain: GainNode | null = null;
  private fallbackSource: AudioBufferSourceNode | null = null;
  private enabled = true;
  private initialized = false;
  private initializing = false;
  private destroyed = false;
  private brightness = 1.0;
  private grainScale = 1.0;
  private lastWallThudTime = 0;

  public async unlockAndInit(options?: TiltSandAudioOptions): Promise<void> {
    if (this.destroyed) return;
    if (options?.brightness !== undefined) this.brightness = options.brightness;
    if (options?.grainScale !== undefined) this.grainScale = options.grainScale;

    enableSilentModePlayback();

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      const ctx = this.ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      unlockAudioHardwareNode(ctx);

      if (!this.masterGain) {
        this.masterGain = ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.enabled ? 0.85 : 0.0, ctx.currentTime);
        this.masterGain.connect(ctx.destination);
      }

      if (this.initialized || this.initializing) return;
      this.initializing = true;

      if (typeof AudioWorkletNode !== 'undefined' && ctx.audioWorklet) {
        try {
          // Load same-origin static module to satisfy strict CSP script-src 'self'
          await ctx.audioWorklet.addModule('/worklets/sand-worklet.js');

          if (this.destroyed) return;
          const node = new AudioWorkletNode(ctx, 'beeyou-sand-granular-processor', {
            numberOfInputs: 0,
            numberOfOutputs: 1,
            outputChannelCount: [1],
          });
          node.connect(this.masterGain);
          this.workletNode = node;
          this.syncWorkletStaticParams();
          this.initialized = true;
          this.initializing = false;
          return;
        } catch {
          // Fall through cleanly to Web Audio filtered noise fallback
        }
      }

      this.initFallbackGraph(ctx);
      this.initialized = true;
      this.initializing = false;
    } catch {
      this.initializing = false;
    }
  }

  private initFallbackGraph(ctx: AudioContext): void {
    if (!this.masterGain || this.fallbackSource) return;
    try {
      const length = Math.floor(ctx.sampleRate * 1.5);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        // Sparse granular click impulse texture rather than continuous flat noise
        const r = Math.random();
        data[i] = r < 0.22 ? (Math.random() * 2 - 1) * 0.8 : (Math.random() * 2 - 1) * 0.06;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(3400 * this.brightness, ctx.currentTime);
      bandpass.Q.setValueAtTime(1.1, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);

      source.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.masterGain);
      source.start();

      this.fallbackSource = source;
      this.fallbackGain = gain;
    } catch {}
  }

  private syncWorkletStaticParams(): void {
    if (!this.ctx || !this.workletNode) return;
    const t = this.ctx.currentTime;
    try {
      const pBright = this.workletNode.parameters.get('brightness');
      const pScale = this.workletNode.parameters.get('grainScale');
      pBright?.setTargetAtTime(this.brightness, t, 0.05);
      pScale?.setTargetAtTime(this.grainScale, t, 0.05);
    } catch {}
  }

  public setOptions(options: TiltSandAudioOptions): void {
    if (options.brightness !== undefined) this.brightness = options.brightness;
    if (options.grainScale !== undefined) this.grainScale = options.grainScale;
    this.syncWorkletStaticParams();
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(enabled ? 0.85 : 0.0, t, 0.03);
    if (!enabled) {
      this.updateMotion(0, 0);
    }
  }

  /**
   * Drives live sand rustling & pebble impacts from GPU motion energy (0..1) and wall slam spike (0..1).
   */
  public updateMotion(motionEnergy: number, impactEnergy: number): void {
    if (!this.ctx || this.destroyed) return;
    if (!this.enabled) {
      motionEnergy = 0;
      impactEnergy = 0;
    }

    const clampedMotion = Math.max(0, Math.min(1, motionEnergy));
    const clampedImpact = Math.max(0, Math.min(1, impactEnergy));
    const t = this.ctx.currentTime;

    if (this.workletNode) {
      try {
        const pMotion = this.workletNode.parameters.get('motion');
        const pImpact = this.workletNode.parameters.get('impact');
        pMotion?.setTargetAtTime(clampedMotion, t, 0.025);
        pImpact?.setTargetAtTime(clampedImpact, t, 0.008);
      } catch {}
      return;
    }

    if (this.fallbackGain) {
      const level = clampedMotion < 0.005 ? 0 : Math.min(0.28, clampedMotion * 0.24 + clampedImpact * 0.14);
      this.fallbackGain.gain.setTargetAtTime(level, t, 0.03);
    }
  }

  /**
   * Plays a tactile glass-edge container thud when a high-velocity sand wave slams into a boundary.
   */
  public triggerWallImpact(intensity: number): void {
    if (!this.enabled || !this.ctx || !this.masterGain || this.destroyed) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWallThudTime < 140 || intensity < 0.18) return;
    this.lastWallThudTime = nowMs;

    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145 + intensity * 45, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.075);

      const vol = Math.min(0.18, intensity * 0.16);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.085);
    } catch {}
  }

  public destroy(): void {
    this.destroyed = true;
    try {
      this.workletNode?.disconnect();
    } catch {}
    try {
      this.fallbackSource?.stop();
      this.fallbackSource?.disconnect();
    } catch {}
    try {
      this.masterGain?.disconnect();
    } catch {}
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.workletNode = null;
    this.fallbackSource = null;
    this.fallbackGain = null;
    this.masterGain = null;
    this.ctx = null;
  }
}
