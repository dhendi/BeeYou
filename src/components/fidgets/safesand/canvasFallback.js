import { PRESETS } from './presets.js';
import { SCREENS, drawScreen } from './screens.js';

function srgbFromLinearPalette(pal) {
  const colors = [];
  let prev = 0;
  for (let i = 0; i < 8; i++) {
    const end = pal[i * 4 + 3];
    const r = Math.min(255, Math.round(Math.pow(Math.max(0, pal[i * 4]), 1 / 2.2) * 255));
    const g = Math.min(255, Math.round(Math.pow(Math.max(0, pal[i * 4 + 1]), 1 / 2.2) * 255));
    const b = Math.min(255, Math.round(Math.pow(Math.max(0, pal[i * 4 + 2]), 1 / 2.2) * 255));
    colors.push({ hex: `rgb(${r},${g},${b})`, stop: end, w: Math.max(0, end - prev) });
    prev = Math.max(prev, end);
  }
  return colors;
}

export class Canvas2DSandFallback {
  constructor(canvas, input, audio, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.input = input;
    this.audio = audio;
    this.presetKey = PRESETS[options.presetKey] ? options.presetKey : 'river';
    this.screenKey = SCREENS[options.screenKey] ? options.screenKey : 'light';
    this.hapticsOn = options.haptics !== false;
    this.mmPerPx = options.mmPerPx || 25.4 / 132;
    this.dpr = 1;
    this.w = 390;
    this.h = 844;
    this.worldW = 100;
    this.worldH = 200;
    this.count = 4600;
    this.px = new Float32Array(this.count);
    this.py = new Float32Array(this.count);
    this.vx = new Float32Array(this.count);
    this.vy = new Float32Array(this.count);
    this.rad = new Float32Array(this.count);
    this.cIdx = new Uint8Array(this.count);
    this.gridW = 40;
    this.gridH = 64;
    this.density = new Float32Array(this.gridW * this.gridH);
    this.paletteHex = [];
    this.bgCanvas = null;
    this.introT = 0;
    this.lastFlow = 0;
    this.settledFrames = 0;
    this.resize(window.innerWidth || 390, window.innerHeight || 844, Math.min(window.devicePixelRatio || 1, 1.5));
    this.pour(true);
  }

  resize(w, h, dpr) {
    this.w = Math.max(160, w);
    this.h = Math.max(160, h);
    this.dpr = Math.min(1.5, dpr || 1);
    this.worldW = this.w * this.mmPerPx;
    this.worldH = this.h * this.mmPerPx;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.canvas.style.left = '0px';
    this.canvas.style.top = '0px';
    this.canvas.style.transform = '';
    if (this.input) {
      this.input.toLocal = (x, y) => [x, y];
    }
    this.gridW = Math.max(24, Math.min(56, Math.round(this.worldW / 2.2)));
    this.gridH = Math.max(24, Math.min(72, Math.round(this.worldH / 2.2)));
    this.density = new Float32Array(this.gridW * this.gridH);
    this.refreshScreen();
  }

  refreshScreen() {
    this.bgCanvas = drawScreen(this.screenKey, this.canvas.width, this.canvas.height, this.dpr);
  }

  setPreset(key) {
    if (!PRESETS[key]) return;
    this.presetKey = key;
    this.pour(true);
  }

  setScreen(key) {
    if (!SCREENS[key]) return;
    this.screenKey = key;
    this.refreshScreen();
    this.settledFrames = 0;
  }

  pour(intro = true) {
    const preset = PRESETS[this.presetKey] || PRESETS.river;
    const stops = srgbFromLinearPalette(preset.palette);
    this.paletteHex = stops.map((s) => s.hex);
    const W = this.worldW;
    const H = this.worldH;
    const cx = W * 0.5;
    const cy = H * 0.48;
    const rx = W * 0.32;
    const ry = H * 0.25;
    for (let i = 0; i < this.count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * (0.28 + Math.random() * 0.72);
      this.px[i] = Math.min(W - 1, Math.max(1, cx + Math.cos(a) * rx * r));
      this.py[i] = Math.min(H - 1, Math.max(1, cy + Math.sin(a) * ry * r));
      this.vx[i] = intro ? (Math.random() - 0.5) * 18 : 0;
      this.vy[i] = intro ? (Math.random() - 0.5) * 18 : 0;
      const isPebble = i % 110 === 0;
      this.rad[i] = isPebble ? preset.size2[0] * 1.4 : preset.size[0] * 2.1 + Math.random() * 0.35;
      const roll = Math.random();
      let pick = 0;
      for (let k = 0; k < stops.length; k++) {
        if (roll <= stops[k].stop) {
          pick = k;
          break;
        }
      }
      this.cIdx[i] = pick;
    }
    this.introT = intro ? 0.65 : 0;
    this.settledFrames = 0;
  }

  addSand(amount = 0.25) {
    const W = this.worldW;
    const H = this.worldH;
    const cx = W * (0.45 + Math.random() * 0.1);
    const cy = H * (0.35 + Math.random() * 0.1);
    const countToPour = Math.max(250, Math.floor(this.count * Math.min(0.4, amount)));
    for (let k = 0; k < countToPour; k++) {
      const i = (Math.random() * this.count) | 0;
      const a = Math.random() * Math.PI * 2;
      const rad = 2 + Math.random() * 14;
      this.px[i] = Math.min(W - 1, Math.max(1, cx + Math.cos(a) * rad));
      this.py[i] = Math.min(H - 1, Math.max(1, cy + Math.sin(a) * rad));
      this.vx[i] = (Math.random() - 0.5) * 28;
      this.vy[i] = (Math.random() - 0.5) * 28;
    }
    this.introT = 0.55;
    this.settledFrames = 0;
    return countToPour;
  }

  stepAndDraw(dt, grav, fingers) {
    if (!this.ctx) return 0;
    const W = this.worldW;
    const H = this.worldH;
    const gw = this.gridW;
    const gh = this.gridH;
    const dens = this.density;
    const gx = grav[0] * 0.045;
    const gy = grav[1] * 0.045;
    const shake = grav[3] || 0;
    const preset = PRESETS[this.presetKey] || PRESETS.river;
    const mu = (preset.fric?.[0] || 0.14) * 320;
    const activeShake = shake > 1.2;

    if (fingers.length > 0 || activeShake || this.introT > 0 || this.input.hasMovedRecently) {
      this.settledFrames = 0;
    }

    if (this.settledFrames >= 24) {
      return 0;
    }

    dens.fill(0);
    for (let i = 0; i < this.count; i++) {
      const ix = Math.min(gw - 1, Math.max(0, ((this.px[i] / W) * gw) | 0));
      const iy = Math.min(gh - 1, Math.max(0, ((this.py[i] / H) * gh) | 0));
      dens[iy * gw + ix] += 1;
    }

    let flowSum = 0;
    const sub = fingers[0]?.subs?.[0];
    const damping = Math.exp(-dt * 4.5);

    for (let i = 0; i < this.count; i++) {
      let x = this.px[i];
      let y = this.py[i];
      let vx = this.vx[i] * damping;
      let vy = this.vy[i] * damping;

      const ix = Math.min(gw - 2, Math.max(1, ((x / W) * gw) | 0));
      const iy = Math.min(gh - 2, Math.max(1, ((y / H) * gh) | 0));
      const idx = iy * gw + ix;
      const gradX = dens[idx + 1] - dens[idx - 1];
      const gradY = dens[idx + gw] - dens[idx - gw];
      const spread = 24;

      let ax = gx - gradX * spread;
      let ay = gy - gradY * spread;
      if (activeShake) {
        ax += (Math.random() - 0.5) * shake * 420;
        ay += (Math.random() - 0.5) * shake * 420;
      }

      vx += ax * dt;
      vy += ay * dt;

      const sp = Math.hypot(vx, vy);
      const fr = mu * dt;
      if (sp <= fr && !activeShake) {
        vx = 0;
        vy = 0;
      } else if (sp > 0.001) {
        vx -= (vx / sp) * Math.min(sp, fr);
        vy -= (vy / sp) * Math.min(sp, fr);
      }

      x += vx * dt;
      y += vy * dt;

      if (sub) {
        const dx = x - sub.x1;
        const dy = y - sub.y1;
        const dist = Math.hypot(dx, dy);
        const R = sub.r * 1.45;
        if (dist < R) {
          const nx = dist > 0.001 ? dx / dist : Math.cos(i);
          const ny = dist > 0.001 ? dy / dist : Math.sin(i);
          x = sub.x1 + nx * (R + 0.35);
          y = sub.y1 + ny * (R + 0.35);
          vx += nx * 85 + sub.vx * 0.25;
          vy += ny * 85 + sub.vy * 0.25;
        }
      }

      const r = this.rad[i];
      if (x < r) { x = r; vx = Math.abs(vx) * 0.2; }
      else if (x > W - r) { x = W - r; vx = -Math.abs(vx) * 0.2; }
      if (y < r) { y = r; vy = Math.abs(vy) * 0.2; }
      else if (y > H - r) { y = H - r; vy = -Math.abs(vy) * 0.2; }

      this.px[i] = x;
      this.py[i] = y;
      this.vx[i] = vx;
      this.vy[i] = vy;
      flowSum += Math.abs(vx) + Math.abs(vy);
    }

    const avgFlow = flowSum / this.count;
    this.introT = Math.max(0, this.introT - dt);
    if (avgFlow < 0.8 && fingers.length === 0 && !activeShake && this.introT <= 0 && !this.input.hasMovedRecently) {
      this.settledFrames++;
    } else {
      this.settledFrames = 0;
    }

    const ctx = this.ctx;
    if (this.bgCanvas) {
      ctx.drawImage(this.bgCanvas, 0, 0);
    } else {
      ctx.fillStyle = this.screenKey === 'dark' ? '#080809' : '#f2f1ee';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    const scaleX = this.canvas.width / W;
    const scaleY = this.canvas.height / H;

    // Soft contact shadow pass
    ctx.fillStyle = this.screenKey === 'dark' ? 'rgba(0,0,0,0.35)' : 'rgba(30,24,18,0.12)';
    for (let i = 0; i < this.count; i += 2) {
      const px = this.px[i] * scaleX + 1.5;
      const py = this.py[i] * scaleY + 2;
      const sz = Math.max(1.5, this.rad[i] * scaleX * 1.9);
      ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
    }

    // Batched grain color buckets for minimal fillStyle churn
    const buckets = this.paletteHex.length;
    for (let b = 0; b < buckets; b++) {
      ctx.fillStyle = this.paletteHex[b];
      for (let i = 0; i < this.count; i++) {
        if (this.cIdx[i] !== b) continue;
        const px = this.px[i] * scaleX;
        const py = this.py[i] * scaleY;
        const sz = Math.max(1.4, this.rad[i] * scaleX * 1.7);
        ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
      }
    }

    this.lastFlow = avgFlow;
    return Math.min(1, avgFlow / 45);
  }
}
