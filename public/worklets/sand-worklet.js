class SandGranularProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'motion', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'impact', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'brightness', defaultValue: 1.0, minValue: 0.4, maxValue: 1.5, automationRate: 'k-rate' },
      { name: 'grainScale', defaultValue: 1.0, minValue: 0.5, maxValue: 1.8, automationRate: 'k-rate' }
    ];
  }

  constructor() {
    super();
    this.seed = 0x13579BDF;
    this.smoothMotion = 0;
    this.impactEnv = 0;
    this.bp1a = 0;
    this.bp1b = 0;
    this.bp2a = 0;
    this.bp2b = 0;
    this.low1 = 0;
    this.low2 = 0;
  }

  rand() {
    let x = this.seed | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seed = x;
    return (x >>> 0) / 4294967296;
  }

  process(_inputs, outputs, parameters) {
    const out = outputs[0]?.[0];
    if (!out) return true;

    const targetMotion = parameters.motion[0];
    const targetImpact = parameters.impact[0];
    const brightness = parameters.brightness[0];
    const grainScale = parameters.grainScale[0];

    if (targetImpact > 0.02) {
      this.impactEnv = Math.min(1.0, Math.max(this.impactEnv, targetImpact));
    }

    const sr = sampleRate || 48000;
    const f1 = Math.min(0.42, (2800 * brightness) / (sr * (0.85 + 0.15 * grainScale)));
    const f2 = Math.min(0.46, (5600 * brightness) / (sr * (0.9 + 0.1 * grainScale)));
    const fLow = Math.min(0.25, (680 / Math.max(0.6, grainScale)) / sr);

    const k1 = 2.0 * Math.sin(Math.PI * f1);
    const k2 = 2.0 * Math.sin(Math.PI * f2);
    const kLow = 2.0 * Math.sin(Math.PI * fLow);
    const qHi = 0.28;
    const qLow = 0.38;

    for (let i = 0; i < out.length; i++) {
      this.smoothMotion += (targetMotion - this.smoothMotion) * 0.0045;
      this.impactEnv *= 0.9965;

      const m = this.smoothMotion;
      if (m < 0.0008 && this.impactEnv < 0.0008 && Math.abs(this.bp1a) < 1e-6 && Math.abs(this.low1) < 1e-6) {
        out[i] = 0;
        continue;
      }

      const grainProb = Math.min(0.42, m * (0.34 / Math.max(0.65, grainScale)));
      let excHi = 0;
      if (this.rand() < grainProb) {
        const amp = (0.3 + 0.7 * this.rand()) * (this.rand() > 0.5 ? 1 : -1);
        excHi = amp * (0.3 + 0.7 * m);
      }

      const pebbleProb = m * 0.012 * grainScale + this.impactEnv * 0.045;
      let excLow = 0;
      if (this.rand() < pebbleProb) {
        excLow = (this.rand() * 2 - 1) * (0.28 * m + 0.95 * this.impactEnv);
      }

      this.bp1a += k1 * (excHi - this.bp1b - qHi * this.bp1a);
      this.bp1b += k1 * this.bp1a;

      this.bp2a += k2 * (excHi * 0.65 - this.bp2b - 0.34 * this.bp2a);
      this.bp2b += k2 * this.bp2a;

      this.low1 += kLow * (excLow - this.low2 - qLow * this.low1);
      this.low2 += kLow * this.low1;

      const sample = (this.bp1a * 0.42 + this.bp2a * 0.36 + this.low1 * 0.52) * 0.45;
      out[i] = Math.tanh(sample * 1.4) * 0.55;
    }

    return true;
  }
}

registerProcessor('beeyou-sand-granular-processor', SandGranularProcessor);
