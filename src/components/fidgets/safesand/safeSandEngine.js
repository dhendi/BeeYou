import { createContext } from './gl.js';
import { SandSim, TW } from './sim.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SandAudio } from './audio.js';
import { PRESETS, PRESET_ORDER } from './presets.js';
import { SCREENS, SCREEN_ORDER, drawScreen } from './screens.js';
import { Canvas2DSandFallback } from './canvasFallback.js';

export { PRESETS, PRESET_ORDER, SCREENS, SCREEN_ORDER };

const INTRO = 1.65;
const UA = typeof navigator !== 'undefined' ? navigator.userAgent : '';
const IOS = /iP(hone|ad|od)/.test(UA) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const QUALITY = [
  { dpr: 1.5, grains: 1, substeps: 2 },
  { dpr: 1.25, grains: 0.72, substeps: 2 },
  { dpr: 1.0, grains: 0.50, substeps: 1 },
  { dpr: 1.0, grains: 0.34, substeps: 1 },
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
  return Math.min(1, t / 0.15) * Math.max(0, Math.min(1, 1 - (t - 1.45) / 0.85));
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
    this.fallback2D = null;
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
    this.idleFrames = 0;
    this.sleeping = false;
    this.subBuf = [null];
    this.seed = Date.now() % 100000;
    this.perf = {
      level: 0,
      samples: [],
      t0: 0,
      hold: 0,
      ema: 16.7,
      slowBottomCount: 0,
    };
    this.hap = { jerk: -1e9, finger: -1e9, last: -1e9, peak: 0 };
    this.boundHandlers = [];
    this.shakeTimeout = null;

    this.init();
  }

  particleBudget(areaMm2) {
    const want = areaMm2 * (this.options.density || 6.5);
    const minSide = typeof window !== 'undefined' ? Math.min(window.innerWidth, window.innerHeight) : 600;
    const cap = this.options.maxGrains || (this.coarse ? (minSide > 600 ? 105000 : 90000) : 125000);
    return Math.max(32768, Math.min(cap, want));
  }

  worldSize() {
    return [this.view.w * this.mmPerPx, this.view.h * this.mmPerPx];
  }

  wake() {
    this.idleFrames = 0;
    this.sleeping = false;
    this.needsDraw = true;
  }

  layout(force = false) {
    if (!this.canvas || typeof window === 'undefined') return false;
    const hwAngle = screenAngle();
    const angle = this.coarse ? hwAngle : 0;
    const vw = window.innerWidth, vh = window.innerHeight;
    const side = angle % 180 !== 0;
    const w = side ? vh : vw, h = side ? vw : vh;
    const want = Math.min(window.devicePixelRatio || 1, QUALITY[this.perf.level].dpr);
    if (!force && this.view.vw === vw && this.view.vh === vh && this.view.angle === angle && this.view.dpr === want) {
      if (this.input) this.input.sensorAngle = angle ? 0 : hwAngle;
      return false;
    }
    this.view = { w, h, vw, vh, angle, dpr: want };
    this.dpr = want;

    if (this.input) {
      this.input.sensorAngle = angle ? 0 : hwAngle;
    }

    if (this.fallback2D) {
      this.fallback2D.resize(vw, vh, want);
      this.wake();
      return true;
    }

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
      replacing(this.gl, this.renderer, () => this.renderer.resize(canvas.width, canvas.height, Math.min(1, 1.0 / this.dpr)));
      this.refreshScreen();
    }
    this.perf.hold = performance.now() + 1800;
    this.wake();
    return true;
  }

  refreshScreen() {
    if (this.fallback2D) {
      this.fallback2D.setScreen(this.screenKey);
      this.wake();
      return;
    }
    if (!this.renderer || !this.canvas) return;
    const sc = SCREENS[this.screenKey] || SCREENS.light;
    this.renderer.look.screenGain = sc.gain;
    this.renderer.look.shadowK = sc.shadowK;
    this.renderer.setScreen(drawScreen(this.screenKey, this.canvas.width, this.canvas.height, this.dpr));
    this.wake();
  }

  applyQuality() {
    if (!this.sim || !this.sim.count) return;
    const TWfloor = (n) => Math.floor(n / TW) * TW;
    this.sim.active = Math.min(this.sim.count, Math.max(32768, TWfloor(this.sim.count * QUALITY[this.perf.level].grains)));
  }

  resetWorld(intro = true, amount = 1) {
    if (this.fallback2D) {
      this.fallback2D.setPreset(this.presetKey);
      this.wake();
      return;
    }
    if (!this.sim || !this.gl) return;
    const [W, H] = this.worldSize();
    if (!this.sim.world || Math.abs(this.sim.world[0] - W) > 0.01 || Math.abs(this.sim.world[1] - H) > 0.01 || !this.sim.count) {
      replacing(this.gl, this.sim, () => this.sim.resize(W, H, this.particleBudget(W * H)));
    }
    this.sim.setPreset(PRESETS[this.presetKey] || PRESETS.river);
    this.sim.pour({ seed: this.seed++, intro, amount });
    this.applyQuality();
    this.introT = intro ? INTRO : 0;
    this.wake();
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
    if (this.fallback2D) {
      this.fallback2D.resize(window.innerWidth || 390, window.innerHeight || 844, this.dpr);
      this.wake();
      return;
    }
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
    this.wake();
  }

  cleanupGLResources() {
    if (!this.gl) return;
    try {
      const numTextures = this.gl.getParameter(this.gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) || 16;
      for (let i = 0; i < numTextures; i++) {
        this.gl.activeTexture(this.gl.TEXTURE0 + i);
        this.gl.bindTexture(this.gl.TEXTURE_2D, null);
      }
      this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    } catch {}
    this.gl = null;
    this.sim = null;
    this.renderer = null;
  }

  switchToCanvasFallback() {
    if (this.fallback2D || !this.canvas) return;
    this.cleanupGLResources();
    this.lost = false;
    this.fallback2D = new Canvas2DSandFallback(this.canvas, this.input, this.audio, {
      presetKey: this.presetKey,
      screenKey: this.screenKey,
      haptics: this.hapticsOn,
      mmPerPx: this.mmPerPx,
    });
    this.wake();
  }

  buildGL() {
    const ctx = createContext(this.canvas);
    this.gl = ctx.gl;
    this.sim = new SandSim(this.gl, ctx.floatBlend);
    this.renderer = new Renderer(this.gl);
  }

  init() {
    this.input = new Input(this.canvas, this.mmPerPx);
    if (this.options.onMotionStateChange) {
      this.input.onMotionStateChange = this.options.onMotionStateChange;
      this.options.onMotionStateChange(this.input.motionState);
    }
    this.input.onTouchStart = () => {
      this.wake();
    };
    this.audio = new SandAudio();

    try {
      this.buildGL();
      this.layout(true);
      this.resetWorld(true, 1);
    } catch {
      this.switchToCanvasFallback();
      this.layout(true);
    }

    this.bindEvents();
    this.start();
  }

  bindEvents() {
    const addListener = (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts);
      this.boundHandlers.push({ target, type, fn });
    };

    const block = (e) => { if (e.cancelable) e.preventDefault(); };
    addListener(this.canvas, 'touchmove', block, { passive: false });

    const onResize = () => {
      if (this.lost) return;
      if (this.layout()) this.remapWorld();
    };
    const onOrientationChange = () => setTimeout(onResize, 60);
    addListener(window, 'resize', onResize);
    addListener(window, 'orientationchange', onOrientationChange);
    if (window.screen?.orientation?.addEventListener) {
      addListener(window.screen.orientation, 'change', onResize);
    }

    const onVisibility = () => {
      this.setRunning(!document.hidden);
    };
    addListener(document, 'visibilitychange', onVisibility);

    const onKeyWake = () => this.wake();
    addListener(window, 'keydown', onKeyWake);

    const onContextLost = (e) => {
      e.preventDefault();
      this.switchToCanvasFallback();
    };
    addListener(this.canvas, 'webglcontextlost', onContextLost);
  }

  setRunning(on) {
    if (on === this.running) return;
    this.running = on;
    if (on) {
      this.lastT = 0;
      this.perf.hold = performance.now() + 1800;
      this.perf.samples.length = 0;
      this.wake();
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

  measurePerf(ms) {
    if (this.fallback2D) return;
    const now = performance.now();
    this.perf.ema += (Math.min(ms, 250) - this.perf.ema) * 0.08;
    if (!this.started || this.sleeping || this.introT > 0 || now < this.perf.hold) {
      this.perf.samples.length = 0;
      this.perf.t0 = now;
      return;
    }
    this.perf.samples.push(ms);
    if (now - this.perf.t0 < 950 || this.perf.samples.length < 24) return;
    const s = this.perf.samples.slice().sort((a, b) => a - b);
    const med = s[s.length >> 1];
    this.perf.samples.length = 0;
    this.perf.t0 = now;

    if (med > 26 && this.perf.level < QUALITY.length - 1) {
      this.degrade();
      return;
    }
    if (this.perf.level >= QUALITY.length - 1 && med > 85) {
      this.perf.slowBottomCount++;
      if (this.perf.slowBottomCount >= 2) {
        this.switchToCanvasFallback();
      }
    } else {
      this.perf.slowBottomCount = 0;
    }
  }

  degrade() {
    if (this.perf.level >= QUALITY.length - 1) return;
    this.perf.level++;
    this.layout();
    this.applyQuality();
    this.perf.hold = performance.now() + 1600;
    this.wake();
  }

  frame(dt) {
    if (!this.input) return;
    const grav = this.input.gravity(dt);
    const q = QUALITY[this.perf.level] || QUALITY[0];
    const substeps = this.fallback2D ? 1 : (q.substeps || 2);
    const fingers = this.input.fingers(dt, substeps);

    if (fingers.length > 0 || this.input.hasMovedRecently || this.input.override || this.introT > 0) {
      this.wake();
    }

    if (this.sleeping && !this.needsDraw) {
      return;
    }

    if (this.fallback2D) {
      const level = this.fallback2D.stepAndDraw(dt, grav, fingers);
      this.introT = Math.max(0, this.introT - dt);
      const pour = this.introT > 0 ? pourEnvelope(INTRO - this.introT) : 0;
      if (this.audio) {
        const presetSize = PRESETS[this.presetKey]?.size?.[0] || 0.19;
        this.audio.update(level, pour, Math.max(0.85, Math.min(1.3, 0.19 / presetSize)));
      }
      this.haptics(level, fingers.length > 0, dt);
      if (this.fallback2D.settledFrames >= 24 && !this.input.hasMovedRecently && fingers.length === 0 && !this.input.override) {
        this.sleeping = true;
      }
      return;
    }

    if (!this.sim || !this.renderer) return;
    this.sim.splat();
    for (let s = 0; s < substeps; s++) {
      if (s === substeps - 1 && substeps > 1) this.sim.splat();
      const stepFingers = this.subBuf;
      stepFingers.length = fingers.length;
      for (let i = 0; i < fingers.length; i++) {
        stepFingers[i] = fingers[i].subs[s];
      }
      this.sim.step(dt / substeps, grav, stepFingers);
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

    if (
      this.introT <= 0 &&
      fingers.length === 0 &&
      !this.input.hasMovedRecently &&
      !this.input.override &&
      st.flow < 18
    ) {
      this.idleFrames++;
      if (this.idleFrames >= 22) {
        this.sleeping = true;
        if (this.audio) this.audio.update(0, 0, 1);
      }
    } else {
      this.idleFrames = 0;
    }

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
    const sensorVec = this.input?.activeSensorVector?.();
    if (sensorVec && Math.abs(Math.hypot(sensorVec[0], sensorVec[1], sensorVec[2]) - 9.81) > 6) this.hap.jerk = now;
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
    if (raw > 0) this.measurePerf(raw);
    const idle = (!this.started && !this.needsDraw);
    if (!idle) {
      this.frame(raw > 0 ? Math.min(raw / 1000, 1 / 30) : 1 / 60);
      this.needsDraw = false;
    }
    this.schedule();
  }

  async requestMotion() {
    if (!this.input) return false;
    this.wake();
    return this.input.requestMotion();
  }

  getMotionState() {
    return this.input?.motionState || 'unsupported';
  }

  start() {
    this.started = true;
    if (this.input && this.input.motionState !== 'needs_permission') {
      void this.input.requestMotion().catch(() => {});
    }
    if (this.soundOn && this.audio) this.audio.start();
    this.schedule();
  }

  addSand(amount = 0.25) {
    this.wake();
    if (this.fallback2D) {
      const added = this.fallback2D.addSand(amount);
      this.introT = 0.7;
      if (this.hapticsOn && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(22);
      }
      return added;
    }
    if (!this.sim) return 0;
    const added = this.sim.addSand(amount);
    this.introT = 0.9;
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
    this.wake();
    const original = this.input.override;
    const randAngle = Math.random() * Math.PI * 2;
    this.input.override = [Math.cos(randAngle) * 45, Math.sin(randAngle) * 45, 12];
    if (this.shakeTimeout) clearTimeout(this.shakeTimeout);
    this.shakeTimeout = setTimeout(() => {
      if (this.input) this.input.override = original;
      this.shakeTimeout = null;
    }, 250);
  }

  /**
   * Manual directional tilt in screen coordinates:
   * gx: -1 (left) .. +1 (right)
   * gy: -1 (up) .. +1 (down)
   */
  tiltManual(gx, gy) {
    if (!this.input) return;
    this.wake();
    const gz = Math.sqrt(Math.max(0.1, 1 - Math.min(1, gx * gx + gy * gy))) * 9.81;
    this.input.override = [-gx * 9.81, -gy * 9.81, gz];
  }

  releaseManualTilt() {
    if (!this.input) return;
    this.input.override = null;
    this.wake();
  }

  destroy() {
    this.cancelLoop();
    this.running = false;
    if (this.shakeTimeout) {
      clearTimeout(this.shakeTimeout);
      this.shakeTimeout = null;
    }
    for (const h of this.boundHandlers) {
      h.target.removeEventListener(h.type, h.fn);
    }
    this.boundHandlers = [];
    if (this.input) {
      this.input.destroy();
      this.input = null;
    }
    if (this.audio) {
      this.audio.suspend();
      this.audio = null;
    }
    this.cleanupGLResources();
    this.fallback2D = null;
  }
}
