const G = 9810;

function getScreenAngleFallback() {
  if (typeof window === 'undefined') return 0;
  const o = window.screen?.orientation;
  const legacy = typeof window.orientation === 'number' ? window.orientation : null;
  const a = o && typeof o.angle === 'number' ? o.angle : (legacy || 0);
  return ((Math.round(a / 90) * 90) % 360 + 360) % 360;
}

export class Input {
  constructor(el, mmPerPx) {
    this.el = el;
    this.mmPerPx = mmPerPx;
    this.pointers = new Map();
    this.motion = null;
    this.orientationVec = null;
    this.sign = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? -1 : 1;
    this.toLocal = (x, y) => [x, y];
    this.sensorAngle = 0;
    this.lastMotionTime = 0;
    this.lastOrientationTime = 0;
    this.lastGrav = [0, 0, G, 0];
    this.hasMovedRecently = true;
    this.keyTilt = [0, 0];
    this.keys = new Set();
    this.override = null;
    this.up = [0, -0.35, 0.94];
    this.slow = null;
    this.shakeE = 0;
    this.onTouchStart = null;
    this.onMotionStateChange = null;
    this.motionState = this.detectInitialMotionState();
    this.listening = false;
    this.bindPointers();
    this.bindKeys();
  }

  detectInitialMotionState() {
    if (typeof window === 'undefined') return 'unsupported';
    const dm = window.DeviceMotionEvent;
    const doEv = window.DeviceOrientationEvent;
    const needsPerm =
      (dm && typeof dm.requestPermission === 'function') ||
      (doEv && typeof doEv.requestPermission === 'function');
    if (needsPerm) return 'needs_permission';
    if ('DeviceMotionEvent' in window || 'DeviceOrientationEvent' in window) return 'available';
    return 'unsupported';
  }

  setMotionState(state) {
    if (this.motionState === state) return;
    this.motionState = state;
    this.onMotionStateChange?.(state);
  }

  bindPointers() {
    const el = this.el;
    const pos = (e) => this.toLocal(e.clientX, e.clientY).map((c) => c * this.mmPerPx);
    const radius = (e) => {
      const w = Math.max(e.width || 0, e.height || 0);
      if (e.pointerType === 'touch' && w * this.mmPerPx > 3) return Math.min(7.5, Math.max(4.5, w * 0.5 * this.mmPerPx));
      return 4.75;
    };
    this._onPointerDown = (e) => {
      e.preventDefault();
      if (this.swallow?.(e)) return;
      if (this.motionState === 'needs_permission') {
        void this.requestMotion();
      }
      el.setPointerCapture?.(e.pointerId);
      const p = pos(e);
      this.pointers.set(e.pointerId, { path: [p], last: p, r: radius(e), v: [0, 0], fresh: true });
      this.onTouchStart?.(e);
    };
    this._onPointerMove = (e) => {
      const ptr = this.pointers.get(e.pointerId);
      if (!ptr) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ce of (evs.length ? evs : [e])) ptr.path.push(pos(ce));
      ptr.r = ptr.r * 0.8 + radius(e) * 0.2;
    };
    this._onPointerEnd = (e) => {
      const ptr = this.pointers.get(e.pointerId);
      if (!ptr) return;
      if (e.type === 'pointerup') ptr.path.push(pos(e));
      ptr.ended = true;
    };
    this._onTouchMove = (e) => { if (e.cancelable) e.preventDefault(); };
    this._onContextMenu = (e) => e.preventDefault();

    el.addEventListener('pointerdown', this._onPointerDown, { passive: false });
    el.addEventListener('pointermove', this._onPointerMove, { passive: false });
    el.addEventListener('pointerup', this._onPointerEnd);
    el.addEventListener('pointercancel', this._onPointerEnd);
    el.addEventListener('touchmove', this._onTouchMove, { passive: false });
    el.addEventListener('contextmenu', this._onContextMenu);
  }

  bindKeys() {
    this._onKeyDown = (e) => this.keys.add(e.key);
    this._onKeyUp = (e) => this.keys.delete(e.key);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  async requestMotion() {
    if (typeof window === 'undefined') return false;
    const DM = window.DeviceMotionEvent;
    const DO = window.DeviceOrientationEvent;
    let granted = true;

    if (DM && typeof DM.requestPermission === 'function') {
      try {
        const res = await DM.requestPermission();
        if (res !== 'granted') granted = false;
      } catch {
        granted = false;
      }
    }
    if (granted && DO && typeof DO.requestPermission === 'function') {
      try {
        const resO = await DO.requestPermission();
        if (resO !== 'granted') granted = false;
      } catch {
        // Ignore if orientation permission fails separately when motion succeeded
      }
    }

    if (!granted) {
      this.setMotionState('denied');
      return false;
    }

    if (!this.listening) {
      this.listening = true;
      this._onMotionHandler = (e) => this.onMotion(e);
      this._onOrientationHandler = (e) => this.onOrientation(e);
      window.addEventListener('devicemotion', this._onMotionHandler);
      window.addEventListener('deviceorientation', this._onOrientationHandler);
    }
    this.setMotionState('granted');
    return true;
  }

  rotateSensor(x, y) {
    const angle = this.sensorAngle ?? getScreenAngleFallback();
    if (!angle) return [x, y];
    const rad = (angle * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [x * c + y * s, -x * s + y * c];
  }

  onMotion(e) {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null || a.x === undefined || a.y === null || a.y === undefined) return;
    const rawX = a.x * this.sign;
    const rawY = -a.y * this.sign;
    const rawZ = (a.z ?? 9.81) * this.sign;
    const [rx, ry] = this.rotateSensor(rawX, rawY);
    const f = [rx, ry, rawZ];
    if (!this.motion) this.motion = f;
    else for (let i = 0; i < 3; i++) this.motion[i] = this.motion[i] * 0.3 + f[i] * 0.7;
    this.lastMotionTime = performance.now();
  }

  onOrientation(e) {
    if (typeof e.beta !== 'number' || typeof e.gamma !== 'number' || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
    const gammaRad = (Math.max(-85, Math.min(85, e.gamma)) * Math.PI) / 180;
    const betaRad = (Math.max(-85, Math.min(85, e.beta)) * Math.PI) / 180;
    // Mirror devicemotion gravity sign convention (-f becomes screen-space gravity)
    const rawX = -Math.sin(gammaRad) * 9.81;
    const rawY = -Math.sin(betaRad) * Math.cos(gammaRad) * 9.81;
    const rawZ = Math.cos(gammaRad) * Math.cos(betaRad) * 9.81;
    const [rx, ry] = this.rotateSensor(rawX, rawY);
    const f = [rx, ry, rawZ];
    if (!this.orientationVec) this.orientationVec = f;
    else for (let i = 0; i < 3; i++) this.orientationVec[i] = this.orientationVec[i] * 0.3 + f[i] * 0.7;
    this.lastOrientationTime = performance.now();
  }

  get hasMotion() {
    const now = performance.now();
    return (!!this.motion && now - this.lastMotionTime < 1200) ||
           (!!this.orientationVec && now - this.lastOrientationTime < 1200);
  }

  activeSensorVector() {
    const now = performance.now();
    if (this.motion && now - this.lastMotionTime < 1000) return this.motion;
    if (this.orientationVec && now - this.lastOrientationTime < 1200) return this.orientationVec;
    return null;
  }

  destroy() {
    if (this.el) {
      this.el.removeEventListener('pointerdown', this._onPointerDown);
      this.el.removeEventListener('pointermove', this._onPointerMove);
      this.el.removeEventListener('pointerup', this._onPointerEnd);
      this.el.removeEventListener('pointercancel', this._onPointerEnd);
      this.el.removeEventListener('touchmove', this._onTouchMove);
      this.el.removeEventListener('contextmenu', this._onContextMenu);
    }
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    if (this._onMotionHandler) window.removeEventListener('devicemotion', this._onMotionHandler);
    if (this._onOrientationHandler) window.removeEventListener('deviceorientation', this._onOrientationHandler);
  }

  gravity(dt) {
    let f;
    let sensorBoost = 1;
    const sensorVec = !this.override ? this.activeSensorVector() : null;
    if (this.override) {
      f = this.override.slice();
    } else if (sensorVec) {
      f = sensorVec.slice();
      // Gently enhance moderate planar tilt (~10-25 deg) while snapping flat table jitter to rest
      const planar = Math.hypot(f[0], f[1]);
      if (planar < 0.045 * 9.81) {
        f[0] = 0;
        f[1] = 0;
      } else {
        sensorBoost = 1.35;
      }
    } else {
      const k = this.keys;
      const rate = 1.4 * dt;
      if (k.has('ArrowLeft') || k.has('a') || k.has('A')) this.keyTilt[0] -= rate;
      if (k.has('ArrowRight') || k.has('d') || k.has('D')) this.keyTilt[0] += rate;
      if (k.has('ArrowUp') || k.has('w') || k.has('W')) this.keyTilt[1] -= rate;
      if (k.has('ArrowDown') || k.has('s') || k.has('S')) this.keyTilt[1] += rate;
      if (!(k.has('ArrowLeft') || k.has('ArrowRight') || k.has('a') || k.has('d') || k.has('A') || k.has('D'))) {
        this.keyTilt[0] *= Math.exp(-dt * 1.6);
      }
      if (!(k.has('ArrowUp') || k.has('ArrowDown') || k.has('w') || k.has('s') || k.has('W') || k.has('S'))) {
        this.keyTilt[1] *= Math.exp(-dt * 1.6);
      }
      for (let i = 0; i < 2; i++) {
        this.keyTilt[i] = Math.max(-1.4, Math.min(1.4, this.keyTilt[i]));
        if (Math.abs(this.keyTilt[i]) < 0.002) this.keyTilt[i] = 0;
      }
      const [tx, ty] = this.keyTilt;
      f = [-Math.sin(tx) * 9.81, -Math.sin(ty) * Math.cos(tx) * 9.81, Math.cos(tx) * Math.cos(ty) * 9.81];
      if (k.has(' ')) {
        f[0] += (Math.random() - 0.5) * 60;
        f[1] += (Math.random() - 0.5) * 60;
        f[2] += (Math.random() - 0.5) * 30;
      }
    }
    const n = Math.hypot(f[0], f[1], f[2]) || 1;
    const a = 1 - Math.exp(-dt * 3);
    for (let i = 0; i < 3; i++) this.up[i] += (f[i] / n - this.up[i]) * a;
    if (!this.slow) this.slow = f.slice();
    const ks = 1 - Math.exp(-dt / 0.1);
    let d2 = 0;
    for (let i = 0; i < 3; i++) { this.slow[i] += (f[i] - this.slow[i]) * ks; d2 += (f[i] - this.slow[i]) ** 2; }
    this.shakeE += (d2 - this.shakeE) * (1 - Math.exp(-dt / 0.6));
    const gx = -f[0] * 1000 * sensorBoost;
    const gy = -f[1] * 1000 * sensorBoost;
    const gz = f[2] * 1000;
    const shakeMag = Math.sqrt(this.shakeE);
    const deltaG = Math.abs(gx - this.lastGrav[0]) + Math.abs(gy - this.lastGrav[1]) + Math.abs(gz - this.lastGrav[2]);
    this.hasMovedRecently = deltaG > 120 || Math.hypot(gx, gy) > 450 || shakeMag > 0.6;
    this.lastGrav = [gx, gy, gz, shakeMag];
    return this.lastGrav;
  }

  light() {
    const u = this.up;
    const off = [-0.3, -0.42, 0];
    const l = [u[0] * 0.85 + off[0], u[1] * 0.85 + off[1], Math.max(u[2], 0.15) + 0.35];
    const n = Math.hypot(...l);
    return l.map((c) => c / n);
  }

  fingers(dt, substeps) {
    const out = [];
    for (const [id, p] of this.pointers) {
      const path = p.path;
      const cur = path[path.length - 1];
      const prevEnd = p.last;
      const pts = [prevEnd, ...path.slice(p.fresh ? 0 : 0)];
      const segLen = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        segLen.push(l); total += l;
      }
      const at = (t) => {
        if (total < 1e-6) return cur;
        let d = t * total;
        for (let i = 0; i < segLen.length; i++) {
          if (d <= segLen[i] || i === segLen.length - 1) {
            const k = segLen[i] > 0 ? Math.min(1, d / segLen[i]) : 1;
            return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
          }
          d -= segLen[i];
        }
        return cur;
      };
      const vx = (cur[0] - prevEnd[0]) / Math.max(dt, 1e-3);
      const vy = (cur[1] - prevEnd[1]) / Math.max(dt, 1e-3);
      p.v = [p.v[0] * 0.4 + vx * 0.6, p.v[1] * 0.4 + vy * 0.6];
      const subs = [];
      for (let s = 0; s < substeps; s++) {
        const a = at(s / substeps), b = at((s + 1) / substeps);
        subs.push({ x0: a[0], y0: a[1], x1: b[0], y1: b[1], vx: p.v[0], vy: p.v[1], r: p.r });
      }
      out.push({ id, subs, speed: Math.hypot(...p.v) });
      p.last = cur;
      p.path = [cur];
      p.fresh = false;
      if (p.ended) this.pointers.delete(id);
    }
    if (this.synthetic) {
      for (const f of this.synthetic) out.push(f);
      this.synthetic = null;
    }
    return out;
  }
}
