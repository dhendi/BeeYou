import { createContext } from './gl.js';
import { SandSim, TW } from './sim.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SandAudio } from './audio.js';
import { PRESETS, PRESET_ORDER } from './presets.js';
import { SCREENS, SCREEN_ORDER, drawScreen } from './screens.js';

export { PRESETS, PRESET_ORDER, SCREENS, SCREEN_ORDER };

const SUBSTEPS = 3;
const INTRO = 1.8;
const UA = typeof navigator !== 'undefined' ? navigator.userAgent : '';
const IOS = /iP(hone|ad|od)/.test(UA) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ANDROID = /Android/i.test(UA);
const QUALITY = [
  { dpr: 3, grains: 1 },
  { dpr: 2, grains: 1 },
  { dpr: 1.5, grains: 1 },
  { dpr: 1.5, grains: 0.75 },
  { dpr: 1.5, grains: 0.55 },
];

function glObjects(obj) {
  const found = new Set();
  const visit = (v, d) => {
    if (!v || typeof v !== 'object' || d > 2) return;
    if (v instanceof WebGLTexture || v instanceof WebGLFramebuffer) found.add(v);
    else if (Array.isArray(v)) v.forEach((x) => visit(x, d + 1));
    else if (Object.getPrototypeOf(v) === Object.prototype) Object.values(v).forEach((x) => visit(x, d + 1));
  };
  if (obj) Object.values(obj).forEach((v) => visit(v, 0));
  return found;
}

function replacing(gl, obj, fn) {
  const before = glObjects(obj);
  fn();
  const after = glObjects(obj);
  for (const o of before) {
    if (after.has(o)) continue;
    if (o instanceof WebGLTexture) gl.deleteTexture(o);
    else gl.deleteFramebuffer(o);
  }
}

function screenAngle() {
  if (typeof window === 'undefined') return 0;
  const o = window.screen?.orientation;
  const legacy = typeof window.orientation === 'number' ? window.orientation : null;
  const a = IOS && legacy !== null ? legacy : (o && typeof o.angle === 'number' ? o.angle : legacy || 0);
  return ((Math.round(a / 90) * 90) % 360 + 360) % 360;
}

function pourEnvelope(t) {
  return Math.min(1, t / 0.15) * Math.max(0, Math.min(1, 1 - (t - 1.6) / 0.9));
}

export class SafeSandEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = options;
    this.presetKey = PRESETS[options.presetKey] ? options.presetKey : 'river';
    this.screenKey = SCREENS[options.screenKey] ? options.screenKey : 'light';
    this.soundOn = options.sound !== false;
    this.hapticsOn = options.haptics !== false;

    this.coarse = typeof window !== 'undefined' ? matchMedia('(pointer: coarse)').matches : false;
    this.ppi = options.ppi || (this.coarse ? 160 : 96);
    this.mmPerPx = 25.4 / this.ppi;

    this.gl = null;
    this.sim = null;
    this.renderer = null;
    this.input = null;
    this.audio = null;

    this.dpr = 1;
    this.view = { w: 0, h: 0, vw: 0, vh: 0, angle: -1, dpr: 0 };
    this.started = false;
    this.introT = 0;
    this.lastT = 0;
    this.running = true;
    this.rafId = 0;
    this.lost = false;
    this.needsDraw = true;
    this.seed = Date.now() % 100000;
    this.perf = {
      level: 0, base: 0, idle: [], samples: [], t0: 0, hold: 0, pourEnd: 0, probe: 0, probeSamples: [], suspect: 0, ema: 16.7, median: 0, capped: false,
    };
    this.hap = { jerk: -1e9, finger: -1e9, last: -1e9, peak: 0 };
    this.boundHandlers = [];

    this.init();
  }

  particleBudget(areaMm2) {
    const want = areaMm2 * (this.options.density || 8);
    const minSide = typeof window !== 'undefined' ? Math.min(window.innerWidth, window.innerHeight) : 600;
    const cap = this.options.maxGrains || (this.coarse ? (minSide > 600 ? 240000 : 200000) : 400000);
    return Math.max(65536, Math.min(cap, want));
  }

  worldSize() {
    return [this.view.w * this.mmPerPx, this.view.h * this.mmPerPx];
  }

  layout(force = false) {
    if (!this.canvas || typeof window === 'undefined') return false;
    const angle = this.coarse ? screenAngle() : 0;
    const vw = window.innerWidth, vh = window.innerHeight;
    const side = angle % 180 !== 0;
    const w = side ? vh : vw, h = side ? vw : vh;
    const want = Math.min(window.devicePixelRatio || 1, QUALITY[this.perf.level].dpr);
    if (!force && this.view.vw === vw && this.view.vh === vh && this.view.angle === angle && this.view.dpr === want) return false;
    this.view = { w, h, vw, vh, angle, dpr: want };
    this.dpr = want;

    const canvas = this.canvas;
    canvas.width = Math.round(w * this.dpr);
    canvas.height = Math.round(h * this.dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.style.left = (vw - w) / 2 + 'px';
    canvas.style.top = (vh - h) / 2 + 'px';
    canvas.style.transform = angle ? `rotate(${-angle}deg)` : '';

    const th = (angle * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
    if (this.input) {
      this.input.toLocal = angle
        ? (x, y) => {
            const dx = x - vw / 2, dy = y - vh / 2;
            return [dx * c - dy * s + w / 2, dx * s + dy * c + h / 2];
          }
        : (x, y) => [x, y];
    }

    if (this.renderer && this.gl) {
      replacing(this.gl, this.renderer, () => this.renderer.resize(canvas.width, canvas.height, Math.min(1, 1.2 / this.dpr)));
      this.refreshScreen();
    }
    this.perf.hold = performance.now() + 2500;
    return true;
  }

  refreshScreen() {
    if (!this.renderer || !this.canvas) return;
    const sc = SCREENS[this.screenKey] || SCREENS.light;
    this.renderer.look.screenGain = sc.gain;
    this.renderer.look.shadowK = sc.shadowK;
    this.renderer.setScreen(drawScreen(this.screenKey, this.canvas.width, this.canvas.height, this.dpr));
    this.needsDraw = true;
  }

  applyQuality() {
    if (!this.sim || !this.sim.count) return;
    const TWfloor = (n) => Math.floor(n / TW) * TW;
    this.sim.active = Math.min(this.sim.count, Math.max(65536, TWfloor(this.sim.count * QUALITY[this.perf.level].grains)));
  }

  resetWorld(intro = true, amount = 1) {
    if (!this.sim || !this.gl) return;
    const [W, H] = this.worldSize();
    if (!this.sim.world || Math.abs(this.sim.world[0] - W) > 0.01 || Math.abs(this.sim.world[1] - H) > 0.01 || !this.sim.count) {
      replacing(this.gl, this.sim, () => this.sim.resize(W, H, this.particleBudget(W * H)));
    }
    this.sim.setPreset(PRESETS[this.presetKey] || PRESETS.river);
    this.sim.pour({ seed: this.seed++, intro, amount });
    this.applyQuality();
    this.introT = intro ? INTRO : 0;
    this.needsDraw = true;
  }

  readParticles() {
    if (!this.sim || !this.gl) return { A: new Float32Array(0), B: new Float32Array(0) };
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sim.state[this.sim.cur].fb);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    const A = new Float32Array(this.sim.count * 4);
    gl.readPixels(0, 0, TW, this.sim.TH, gl.RGBA, gl.FLOAT, A);
    gl.readBuffer(gl.COLOR_ATTACHMENT1);
    const B = new Float32Array(this.sim.count * 4);
    gl.readPixels(0, 0, TW, this.sim.TH, gl.RGBA, gl.FLOAT, B);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { A, B };
  }

  remapWorld() {
    if (!this.sim || !this.gl) return this.resetWorld(false);
    const [W, H] = this.worldSize();
    if (Math.abs(this.sim.world[0] - W) < 0.5 && Math.abs(this.sim.world[1] - H) < 0.5) return;
    const { A, B } = this.readParticles();
    const sx = W / this.sim.world[0], sy = H / this.sim.world[1];
    for (let i = 0; i < this.sim.count; i++) {
      if (B[i * 4 + 3] < 0.5) continue;
      A[i * 4] = Math.min(W - 0.3, Math.max(0.3, A[i * 4] * sx));
      A[i * 4 + 1] = Math.min(H - 0.3, Math.max(0.3, A[i * 4 + 1] * sy));
    }
    replacing(this.gl, this.sim, () => this.sim.resize(W, H, this.sim.count));
    for (const s of this.sim.state) {
      this.gl.bindTexture(this.gl.TEXTURE_2D, s.A);
      this.gl.texSubImage2D(this.gl.TEXTURE_2D, 0, 0, 0, TW, this.sim.TH, this.gl.RGBA, this.gl.FLOAT, A);
      this.gl.bindTexture(this.gl.TEXTURE_2D, s.B);
      this.gl.texSubImage2D(this.gl.TEXTURE_2D, 0, 0, 0, TW, this.sim.TH, this.gl.RGBA, this.gl.FLOAT, B);
    }
    this.applyQuality();
    this.needsDraw = true;
  }

  buildGL() {
    const ctx = createContext(this.canvas);
    this.gl = ctx.gl;
    this.sim = new SandSim(this.gl, ctx.floatBlend);
    this.renderer = new Renderer(this.gl);
  }

  init() {
    this.input = new Input(this.canvas, this.mmPerPx);
    this.audio = new SandAudio();
    this.buildGL();
    this.layout(true);
    this.resetWorld(true, 1);
    this.bindEvents();
    this.start();
  }

  bindEvents() {
    const block = (e) => { if (e.cancelable) e.preventDefault(); };
    this.canvas.addEventListener('touchmove', block, { passive: false });
    this.boundHandlers.push({ target: this.canvas, type: 'touchmove', fn: block });

    const onResize = () => {
      if (this.lost || !this.sim) return;
      if (this.layout()) this.remapWorld();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 60));
    window.screen?.orientation?.addEventListener?.('change', onResize);
    this.boundHandlers.push({ target: window, type: 'resize', fn: onResize });

    const onVisibility = () => {
      this.setRunning(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.boundHandlers.push({ target: document, type: 'visibilitychange', fn: onVisibility });
  }

  setRunning(on) {
    if (on === this.running) return;
    this.running = on;
    if (on) {
      this.lastT = 0;
      this.schedule();
      this.audio?.resume();
    } else {
      this.cancelLoop();
      this.audio?.suspend();
    }
  }

  schedule() {
    if (!this.rafId && this.running && !this.lost) {
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
  }

  cancelLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  frame(dt) {
    if (!this.sim || !this.renderer || !this.input) return;
    const grav = this.input.gravity(dt);
    const fingers = this.input.fingers(dt, SUBSTEPS);
    this.sim.splat();
    for (let s = 0; s < SUBSTEPS; s++) {
      if (s === 2) this.sim.splat();
      this.sim.step(dt / SUBSTEPS, grav, fingers.map((f) => f.subs[s]));
    }
    this.renderer.draw(this.sim, this.input.light());
    const st = this.sim.readStats();
    this.introT = Math.max(0, this.introT - dt);
    const flowN = (st.flow / Math.max(1, this.sim.world[0] * this.sim.world[1])) * 0.9;
    const level = Math.min(1, Math.pow(Math.max(0, flowN - 0.01) / 1000, 0.3));
    const pour = this.introT > 0 ? pourEnvelope(INTRO - this.introT) : 0;
    if (this.audio) {
      const presetSize = PRESETS[this.presetKey]?.size?.[0] || 0.19;
      this.audio.update(level, pour, Math.max(0.85, Math.min(1.3, 0.19 / presetSize)));
    }
    this.haptics(level, fingers.length > 0, dt);

    if (this.options.onStats) {
      this.options.onStats({
        volume: st.volume,
        flow: st.flow,
        coverage: st.coverage,
        active: this.sim.active,
        count: this.sim.count,
      });
    }
  }

  haptics(level, touching, dt) {
    if (!this.hapticsOn || !this.started || typeof navigator === 'undefined' || !navigator.vibrate) return;
    const now = performance.now();
    if (this.input.hasMotion && Math.abs(Math.hypot(...this.input.motion) - 9.81) > 6) this.hap.jerk = now;
    if (touching) this.hap.finger = now;
    this.hap.peak = Math.max(level, this.hap.peak * Math.exp(-dt / 0.3));
    if (now - this.hap.jerk < 700 && now - this.hap.finger > 300 && this.hap.peak > 0.45 && level < this.hap.peak * 0.5 && now - this.hap.last > 450) {
      navigator.vibrate(Math.round(8 + 14 * Math.min(1, this.hap.peak)));
      this.hap.last = now;
      this.hap.peak = level;
    }
  }

  loop(t) {
    this.rafId = 0;
    if (!this.running || this.lost) return;
    const raw = this.lastT ? t - this.lastT : 0;
    this.lastT = t;
    const idle = (!this.started && !this.needsDraw);
    if (!idle) {
      this.frame(raw > 0 ? Math.min(raw / 1000, 1 / 30) : 1 / 60);
      this.needsDraw = false;
    }
    this.schedule();
  }

  start() {
    this.started = true;
    if (this.input) this.input.requestMotion().catch(() => {});
    if (this.soundOn && this.audio) this.audio.start();
    this.schedule();
  }

  addSand(amount = 0.25) {
    if (!this.sim) return 0;
    const added = this.sim.addSand(amount);
    this.introT = 0.9;
    this.needsDraw = true;
    if (this.hapticsOn && typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(22);
    }
    return added;
  }

  setPreset(key) {
    if (!PRESETS[key]) return;
    this.presetKey = key;
    this.resetWorld(true);
  }

  setScreen(key) {
    if (!SCREENS[key]) return;
    this.screenKey = key;
    this.refreshScreen();
  }

  setSound(enabled) {
    this.soundOn = !!enabled;
    if (this.audio) {
      if (this.soundOn) this.audio.start();
      this.audio.setEnabled(this.soundOn);
    }
  }

  setHaptics(enabled) {
    this.hapticsOn = !!enabled;
  }

  pourAgain() {
    this.resetWorld(true);
  }

  shake() {
    if (!this.input) return;
    // Deliver synthetic scattering impulse
    const original = this.input.override;
    const randAngle = Math.random() * Math.PI * 2;
    this.input.override = [Math.cos(randAngle) * 45, Math.sin(randAngle) * 45, 12];
    setTimeout(() => {
      this.input.override = original;
    }, 250);
  }

  tiltManual(gx, gy) {
    if (!this.input) return;
    const gz = Math.sqrt(Math.max(0.1, 1 - Math.min(1, gx * gx + gy * gy))) * 9.81;
    this.input.override = [gx * 9.81, gy * 9.81, gz];
  }

  releaseManualTilt() {
    if (!this.input) return;
    this.input.override = null;
  }

  destroy() {
    this.cancelLoop();
    this.running = false;
    for (const h of this.boundHandlers) {
      h.target.removeEventListener(h.type, h.fn);
    }
    this.boundHandlers = [];
    if (this.audio) {
      this.audio.suspend();
      this.audio = null;
    }
    if (this.gl) {
      // Free GL resources
      const numTextures = this.gl.getParameter(this.gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) || 16;
      for (let i = 0; i < numTextures; i++) {
        this.gl.activeTexture(this.gl.TEXTURE0 + i);
        this.gl.bindTexture(this.gl.TEXTURE_2D, null);
      }
      this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    }
    this.sim = null;
    this.renderer = null;
    this.input = null;
  }
}
