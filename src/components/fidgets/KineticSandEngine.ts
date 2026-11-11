/**
 * High-Fidelity Kinetic Sand Granular Physics & Stratification Engine
 * 
 * Simulates true kinetic sand behavior:
 * - Cohesive angle-of-repose granular avalanches
 * - Multi-color sediment stratification (layered sand art)
 * - Tactile knife slicing and trench carving with raised displacement banks
 * - Zen rake combed sand grooves
 * - Embossed shape stamping (Star, Heart, Turtle, Flower, Honeycomb)
 * - Directional 3D surface shading with micro-grain matte texture
 * - Fluid falling sand ribbons and tumbling grains
 */

export type SandTool = 'pour' | 'slice' | 'rake' | 'stamp' | 'smooth';
export type SandStampShape = 'star' | 'heart' | 'turtle' | 'flower' | 'bee';

export interface SandLayer {
  color: string;
  h: number; // height in pixels
}

export interface SandColumn {
  layers: SandLayer[];
  totalH: number;
}

export interface FallingSandParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
}

export interface TumblingGrain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export interface KineticSandEngineOptions {
  onAudioCrunch?: (intensity: number, tool?: SandTool) => void;
  onAudioChime?: (xRatio: number, yRatio: number) => void;
}

export class KineticSandEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width: number = 800;
  private height: number = 600;
  private columnWidth: number = 3;
  private columnCount: number = 266;
  private columns: SandColumn[] = [];
  
  private fallingParticles: FallingSandParticle[] = [];
  private tumblingGrains: TumblingGrain[] = [];
  
  public activeTool: SandTool = 'pour';
  public activeColor: string = '#ec4899'; // Default: Kinetic Neon Pink
  public isRainbowPour: boolean = false;
  private rainbowHue: number = 0;
  public activeStamp: SandStampShape = 'star';

  private options: KineticSandEngineOptions;
  private lastCrunchTime: number = 0;

  constructor(canvas: HTMLCanvasElement, options: KineticSandEngineOptions = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not get 2D canvas context for KineticSandEngine');
    this.ctx = ctx;
    this.options = options;
    this.resize();
    this.initDefaultDunes(['#3b82f6', '#ec4899', '#f59e0b', '#10b981']);
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width || window.innerWidth));
    const h = Math.max(240, Math.floor(rect.height || window.innerHeight));
    
    if (this.width === w && this.height === h && this.columns.length > 0) {
      return;
    }

    const oldWidth = this.width;
    const oldHeight = this.height;
    const oldCols = this.columns;

    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;

    this.columnWidth = 3;
    this.columnCount = Math.ceil(w / this.columnWidth);

    if (oldCols.length > 0) {
      // Resample columns smoothly to new width
      const newCols: SandColumn[] = [];
      for (let i = 0; i < this.columnCount; i++) {
        const u = i / this.columnCount;
        const oldIdx = Math.min(oldCols.length - 1, Math.floor(u * oldCols.length));
        const srcCol = oldCols[oldIdx];
        const heightScale = h / (oldHeight || h);
        
        const scaledLayers = srcCol.layers.map((l) => ({
          color: l.color,
          h: l.h * heightScale,
        }));
        const totalH = scaledLayers.reduce((acc, l) => acc + l.h, 0);
        newCols.push({ layers: scaledLayers, totalH });
      }
      this.columns = newCols;
    } else {
      this.initDefaultDunes(['#3b82f6', '#ec4899', '#f59e0b', '#10b981']);
    }
  }

  /**
   * Initializes organic wavy dunes with pre-stratified colorful sand layers
   */
  public initDefaultDunes(strataColors: string[] = ['#3b82f6', '#ec4899', '#f59e0b', '#10b981']): void {
    this.columns = [];
    const baseColors = strataColors.length > 0 ? strataColors : ['#ec4899', '#06b6d4', '#f59e0b'];
    
    for (let i = 0; i < this.columnCount; i++) {
      const x = i * this.columnWidth;
      // Gentle wavy dunes
      const duneProfile =
        110 +
        Math.sin(x * 0.008) * 45 +
        Math.cos(x * 0.02) * 28 +
        Math.sin(x * 0.04) * 12;

      const layers: SandLayer[] = [];
      const layerH = duneProfile / baseColors.length;

      for (let k = 0; k < baseColors.length; k++) {
        layers.push({
          color: baseColors[k],
          h: Math.max(2, layerH + (Math.sin(x * 0.015 + k) * 6)),
        });
      }

      const totalH = layers.reduce((acc, l) => acc + l.h, 0);
      this.columns.push({ layers, totalH });
    }

    this.fallingParticles = [];
    this.tumblingGrains = [];
  }

  /**
   * Clears sand down to a minimal flat bottom layer
   */
  public clearSand(baseColor: string = '#f59e0b'): void {
    this.columns = [];
    for (let i = 0; i < this.columnCount; i++) {
      this.columns.push({
        layers: [{ color: baseColor, h: 25 }],
        totalH: 25,
      });
    }
    this.fallingParticles = [];
    this.tumblingGrains = [];
  }

  /**
   * Pours a silky flowing stream of kinetic sand from touch coordinates
   */
  public pourAt(x: number, y: number, colorOverride?: string): void {
    let color = colorOverride || this.activeColor;
    if (this.isRainbowPour) {
      this.rainbowHue = (this.rainbowHue + 1.8) % 360;
      color = `hsl(${this.rainbowHue}, 85%, 60%)`;
    }

    this.triggerCrunch(0.6);

    // Spawn 4-7 falling particles with cohesive ribbon clustering
    const count = 5;
    for (let i = 0; i < count; i++) {
      const offsetX = (Math.random() - 0.5) * 16;
      const offsetY = (Math.random() - 0.5) * 12;
      this.fallingParticles.push({
        x: x + offsetX,
        y: y + offsetY,
        vx: (Math.random() - 0.5) * 1.8,
        vy: 2.5 + Math.random() * 3.5,
        color,
        size: 3.2 + Math.random() * 2.2,
        alpha: 0.95,
      });
    }

    // Direct sand deposition if pointer is close to dune surface
    const colIdx = Math.max(0, Math.min(this.columnCount - 1, Math.floor(x / this.columnWidth)));
    const surfaceY = this.height - this.columns[colIdx].totalH;
    if (y >= surfaceY - 40) {
      this.depositSand(colIdx, color, 1.8);
    }
  }

  /**
   * Carves/slices through settled sand with raised displacement lips
   */
  public sliceAt(x: number, y: number, radius = 24): void {
    const colIdx = Math.floor(x / this.columnWidth);
    const colRadius = Math.ceil(radius / this.columnWidth);
    let sandDisplaced = 0;

    for (let i = -colRadius; i <= colRadius; i++) {
      const idx = colIdx + i;
      if (idx < 0 || idx >= this.columnCount) continue;

      const col = this.columns[idx];
      const surfaceY = this.height - col.totalH;

      // Check if touch penetrates into sand
      if (y > surfaceY) {
        const penetration = Math.min(col.totalH - 8, (y - surfaceY) * 0.45);
        if (penetration > 0.5) {
          this.removeSandFromTop(col, penetration);
          sandDisplaced += penetration;

          // Scatter slice crumb particles
          if (Math.random() < 0.35) {
            this.tumblingGrains.push({
              x: idx * this.columnWidth,
              y: this.height - col.totalH,
              vx: (i > 0 ? 1 : -1) * (1.5 + Math.random() * 3),
              vy: -1.2 - Math.random() * 2.5,
              color: col.layers[col.layers.length - 1]?.color || this.activeColor,
              size: 2.5 + Math.random() * 2,
              life: 30,
            });
          }
        }
      }
    }

    // Displace scooped sand to side banks (raised cut ridges)
    if (sandDisplaced > 0) {
      this.triggerCrunch(0.85);
      const leftBank = Math.max(0, colIdx - colRadius - 2);
      const rightBank = Math.min(this.columnCount - 1, colIdx + colRadius + 2);
      const share = sandDisplaced * 0.45;
      this.depositSand(leftBank, this.activeColor, share * 0.5);
      this.depositSand(rightBank, this.activeColor, share * 0.5);
    }
  }

  /**
   * Creates zen garden sinusoidal combed rake grooves
   */
  public rakeAt(x: number, y: number, width = 45): void {
    const colIdx = Math.floor(x / this.columnWidth);
    const colRadius = Math.ceil(width / 2 / this.columnWidth);
    this.triggerCrunch(0.4);

    for (let i = -colRadius; i <= colRadius; i++) {
      const idx = colIdx + i;
      if (idx < 0 || idx >= this.columnCount) continue;
      const col = this.columns[idx];
      const surfaceY = this.height - col.totalH;

      if (y > surfaceY - 20) {
        // High-frequency rake comb wave
        const groove = Math.sin(idx * 0.75) * 5.5;
        if (col.totalH + groove > 12) {
          if (groove > 0) {
            this.depositSand(idx, this.activeColor, groove * 0.3);
          } else {
            this.removeSandFromTop(col, Math.abs(groove) * 0.3);
          }
        }
      }
    }
  }

  /**
   * Embosses a tactile cookie-cutter stamp into the sand
   */
  public stampAt(x: number, y: number, shape: SandStampShape = this.activeStamp): void {
    const colIdx = Math.floor(x / this.columnWidth);
    const radius = 38;
    const colRadius = Math.ceil(radius / this.columnWidth);
    this.triggerCrunch(1.0);

    for (let i = -colRadius; i <= colRadius; i++) {
      const idx = colIdx + i;
      if (idx < 0 || idx >= this.columnCount) continue;
      const col = this.columns[idx];
      const normX = i / colRadius; // -1 to +1

      let depth = 0;
      switch (shape) {
        case 'star':
          depth = Math.abs(Math.sin(normX * Math.PI * 3)) * 14;
          break;
        case 'heart':
          depth = (1 - Math.abs(normX)) * 16 - (normX > -0.2 && normX < 0.2 ? 6 : 0);
          break;
        case 'turtle':
          depth = Math.cos(normX * Math.PI * 0.5) * 15;
          break;
        case 'bee':
        case 'flower':
        default:
          depth = (1 - normX * normX) * 14;
          break;
      }

      if (depth > 2 && col.totalH > 20) {
        this.removeSandFromTop(col, depth * 0.55);
        // Stamp rim (raised lip around stamp)
        if (Math.abs(normX) > 0.8) {
          this.depositSand(idx, this.activeColor, depth * 0.45);
        }
      }
    }
  }

  /**
   * Gently levels out peaks and flattens sand
   */
  public smoothAt(x: number, y: number, radius = 50): void {
    const colIdx = Math.floor(x / this.columnWidth);
    const colRadius = Math.ceil(radius / this.columnWidth);
    this.triggerCrunch(0.35);

    let avgH = 0;
    let count = 0;
    for (let i = -colRadius; i <= colRadius; i++) {
      const idx = colIdx + i;
      if (idx >= 0 && idx < this.columnCount) {
        avgH += this.columns[idx].totalH;
        count++;
      }
    }
    if (count === 0) return;
    avgH /= count;

    for (let i = -colRadius; i <= colRadius; i++) {
      const idx = colIdx + i;
      if (idx >= 0 && idx < this.columnCount) {
        const col = this.columns[idx];
        const diff = avgH - col.totalH;
        if (diff > 0) {
          this.depositSand(idx, this.activeColor, diff * 0.15);
        } else if (diff < 0) {
          this.removeSandFromTop(col, Math.abs(diff) * 0.15);
        }
      }
    }
  }

  /**
   * Drops a massive rainbow shower of kinetic sand across the sandbox
   */
  public showerBurst(colors: string[]): void {
    this.triggerCrunch(1.0);
    const palette = colors.length > 0 ? colors : ['#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#8b5cf6'];
    
    for (let i = 0; i < 240; i++) {
      const x = this.width * 0.08 + Math.random() * (this.width * 0.84);
      const color = palette[Math.floor(Math.random() * palette.length)];
      this.fallingParticles.push({
        x,
        y: Math.random() * 90,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 3 + Math.random() * 5.5,
        color,
        size: 3.5 + Math.random() * 3,
        alpha: 0.95,
      });
    }
  }

  /**
   * Deposits sand volume onto a column with multi-column Gaussian dispersion
   */
  private depositSand(colIdx: number, color: string, amount: number): void {
    const spread = [-2, -1, 0, 1, 2];
    const weights = [0.1, 0.25, 0.4, 0.25, 0.1];

    for (let k = 0; k < spread.length; k++) {
      const idx = colIdx + spread[k];
      if (idx < 0 || idx >= this.columnCount) continue;
      const col = this.columns[idx];
      const deltaH = amount * weights[k];

      // Max ceiling cap (keep 50px buffer from screen top)
      if (col.totalH + deltaH > this.height - 50) continue;

      if (col.layers.length === 0) {
        col.layers.push({ color, h: deltaH });
      } else {
        const topLayer = col.layers[col.layers.length - 1];
        if (topLayer.color === color) {
          topLayer.h += deltaH;
        } else {
          // New stratified sediment layer!
          col.layers.push({ color, h: deltaH });
        }
      }
      col.totalH += deltaH;
    }
  }

  /**
   * Removes sand height from the top layer of a column (used by slice/carve)
   */
  private removeSandFromTop(col: SandColumn, amount: number): void {
    let remaining = amount;
    while (remaining > 0 && col.layers.length > 0) {
      const topLayer = col.layers[col.layers.length - 1];
      if (topLayer.h <= remaining) {
        remaining -= topLayer.h;
        col.totalH -= topLayer.h;
        col.layers.pop();
      } else {
        topLayer.h -= remaining;
        col.totalH -= remaining;
        remaining = 0;
      }
    }
    if (col.totalH < 5) col.totalH = 5;
  }

  /**
   * Sound synthesizer trigger for tactile sand squish/crunch
   */
  private triggerCrunch(intensity = 0.5): void {
    const now = Date.now();
    if (now - this.lastCrunchTime < 75) return;
    this.lastCrunchTime = now;
    if (this.options.onAudioCrunch) {
      this.options.onAudioCrunch(intensity, this.activeTool);
    }
  }

  /**
   * Granular Physics Simulation Step (Avalanches & Particle Motion)
   */
  public update(): void {
    // 1. Update falling streaming particles
    for (let i = this.fallingParticles.length - 1; i >= 0; i--) {
      const p = this.fallingParticles[i];
      p.vy += 0.38; // gravity
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;

      const colIdx = Math.floor(p.x / this.columnWidth);
      if (colIdx >= 0 && colIdx < this.columnCount) {
        const surfaceY = this.height - this.columns[colIdx].totalH;
        if (p.y >= surfaceY - p.size) {
          // Sand hits the dune surface!
          this.depositSand(colIdx, p.color, p.size * 0.6);
          this.fallingParticles.splice(i, 1);

          // Subtle tumble grain on impact
          if (Math.random() < 0.25) {
            this.tumblingGrains.push({
              x: p.x,
              y: surfaceY,
              vx: p.vx * 0.7 + (Math.random() - 0.5) * 1.5,
              vy: -0.6 - Math.random() * 1.2,
              color: p.color,
              size: p.size * 0.75,
              life: 25,
            });
          }
          continue;
        }
      }

      // Despawn if out of bounds
      if (p.y > this.height || p.x < 0 || p.x > this.width) {
        this.fallingParticles.splice(i, 1);
      }
    }

    // 2. Update active tumbling grains
    for (let i = this.tumblingGrains.length - 1; i >= 0; i--) {
      const g = this.tumblingGrains[i];
      g.vy += 0.3;
      g.x += g.vx;
      g.y += g.vy;
      g.vx *= 0.94;
      g.life--;

      const colIdx = Math.floor(g.x / this.columnWidth);
      if (colIdx >= 0 && colIdx < this.columnCount) {
        const surfaceY = this.height - this.columns[colIdx].totalH;
        if (g.y >= surfaceY) {
          g.y = surfaceY;
          g.vy = 0;
          g.vx *= 0.8;
        }
      }

      if (g.life <= 0 || g.y > this.height) {
        this.tumblingGrains.splice(i, 1);
      }
    }

    // 3. Physical Avalanche (Angle-of-Repose granular shear)
    // Run two alternating passes (left-to-right, right-to-left) to avoid bias
    const maxSlope = 3.6; // Critical angle of repose (~45-50 degrees)
    const viscosity = 0.36; // Kinetic sand viscous damping

    // Pass A: Left to Right
    for (let i = 0; i < this.columnCount - 1; i++) {
      const c1 = this.columns[i];
      const c2 = this.columns[i + 1];
      const diff = c1.totalH - c2.totalH;

      if (diff > maxSlope) {
        const slip = (diff - maxSlope) * viscosity;
        this.transferSand(c1, c2, slip);
        if (slip > 1.4 && Math.random() < 0.12) {
          this.tumblingGrains.push({
            x: (i + 1) * this.columnWidth,
            y: this.height - c2.totalH,
            vx: 0.8 + Math.random() * 1.5,
            vy: -0.2,
            color: c1.layers[c1.layers.length - 1]?.color || this.activeColor,
            size: 2.5,
            life: 20,
          });
        }
      }
    }

    // Pass B: Right to Left
    for (let i = this.columnCount - 1; i > 0; i--) {
      const c1 = this.columns[i];
      const c2 = this.columns[i - 1];
      const diff = c1.totalH - c2.totalH;

      if (diff > maxSlope) {
        const slip = (diff - maxSlope) * viscosity;
        this.transferSand(c1, c2, slip);
        if (slip > 1.4 && Math.random() < 0.12) {
          this.tumblingGrains.push({
            x: (i - 1) * this.columnWidth,
            y: this.height - c2.totalH,
            vx: -0.8 - Math.random() * 1.5,
            vy: -0.2,
            color: c1.layers[c1.layers.length - 1]?.color || this.activeColor,
            size: 2.5,
            life: 20,
          });
        }
      }
    }
  }

  /**
   * Transfers sand height from donor column to receiver column while preserving color strata
   */
  private transferSand(donor: SandColumn, receiver: SandColumn, amount: number): void {
    if (donor.layers.length === 0 || amount <= 0) return;

    let transferRemaining = amount;
    while (transferRemaining > 0 && donor.layers.length > 0) {
      const topDonorLayer = donor.layers[donor.layers.length - 1];
      const takeAmount = Math.min(topDonorLayer.h, transferRemaining);

      topDonorLayer.h -= takeAmount;
      donor.totalH -= takeAmount;
      transferRemaining -= takeAmount;

      // Add to receiver
      if (receiver.layers.length > 0 && receiver.layers[receiver.layers.length - 1].color === topDonorLayer.color) {
        receiver.layers[receiver.layers.length - 1].h += takeAmount;
      } else {
        receiver.layers.push({ color: topDonorLayer.color, h: takeAmount });
      }
      receiver.totalH += takeAmount;

      if (topDonorLayer.h <= 0.05) {
        donor.layers.pop();
      }
    }
  }

  /**
   * High-Fidelity Stratified Shader & Tactile Granular Render
   */
  public render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Dark Velvety Sensory Sand Tray Background
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 0, w, h);

    // Subtle ambient gradient vignette
    const bgGrad = ctx.createRadialGradient(w / 2, h * 0.45, 80, w / 2, h * 0.5, w * 0.75);
    bgGrad.addColorStop(0, 'rgba(30, 27, 46, 0.6)');
    bgGrad.addColorStop(1, 'rgba(11, 15, 25, 0.95)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Render Layered Sand Columns with 3D Normal Lighting & Micro-Grain Matte Texture
    for (let i = 0; i < this.columnCount; i++) {
      const col = this.columns[i];
      if (col.totalH <= 0 || col.layers.length === 0) continue;

      const x = i * this.columnWidth;

      // Compute local slope normal for diffuse light shading
      const prevH = i > 0 ? this.columns[i - 1].totalH : col.totalH;
      const nextH = i < this.columnCount - 1 ? this.columns[i + 1].totalH : col.totalH;
      const slope = (nextH - prevH) / (2 * this.columnWidth); // dH/dx

      // Light source from top-left (-0.6, 0.8)
      // Slopes facing top-left get sunlit highlights, opposite get ambient shadows
      const lightFactor = Math.max(-0.25, Math.min(0.28, -slope * 0.18));

      let currentBottomY = h;

      for (let k = 0; k < col.layers.length; k++) {
        const layer = col.layers[k];
        if (layer.h <= 0) continue;

        const layerTopY = currentBottomY - layer.h;
        const baseRgb = this.parseColorToRgb(layer.color);

        // Apply 3D slope lighting & micro-grain noise
        // Deterministic grain hash based on x and k
        const grainNoise = ((Math.sin(x * 12.9898 + k * 78.233) * 43758.5453) % 1) * 0.08 - 0.04;
        const totalMod = lightFactor + grainNoise;

        const r = Math.max(0, Math.min(255, Math.round(baseRgb.r * (1 + totalMod))));
        const g = Math.max(0, Math.min(255, Math.round(baseRgb.g * (1 + totalMod))));
        const b = Math.max(0, Math.min(255, Math.round(baseRgb.b * (1 + totalMod))));

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillRect(x, layerTopY, this.columnWidth + 0.6, layer.h + 0.6);

        // Subtle 1px crevice shadow line between stratified color layers
        if (k > 0) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.fillRect(x, currentBottomY - 0.7, this.columnWidth + 0.6, 1.2);
        }

        currentBottomY = layerTopY;
      }

      // 3. Tactile dune crest highlight (velvety rim light on top surface)
      const surfaceY = currentBottomY;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(x, surfaceY, this.columnWidth + 0.6, 1.5);

      // Micro surface grains along dune crests
      if ((i % 4 === 0) && Math.sin(x * 0.4) > 0.4) {
        const topColor = col.layers[col.layers.length - 1]?.color || '#ffffff';
        ctx.fillStyle = topColor;
        ctx.beginPath();
        ctx.arc(x + 1, surfaceY - 1, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Render Active Tumbler Grains
    for (let i = 0; i < this.tumblingGrains.length; i++) {
      const g = this.tumblingGrains[i];
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Render Falling Kinetic Sand Stream Particles & Ribbons
    for (let i = 0; i < this.fallingParticles.length; i++) {
      const p = this.fallingParticles[i];
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      // Fluid motion tail
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * 0.75;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 1.5, p.y - p.vy * 1.5);
      ctx.stroke();
    }
  }

  /**
   * Fast RGB parser supporting hex and hsl colors
   */
  private parseColorToRgb(colorStr: string): { r: number; g: number; b: number } {
    if (colorStr.startsWith('#')) {
      const clean = colorStr.replace('#', '');
      const num = parseInt(clean, 16);
      return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255,
      };
    } else if (colorStr.startsWith('hsl')) {
      const match = colorStr.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
      if (match) {
        const h = parseInt(match[1]) / 360;
        const s = parseInt(match[2]) / 100;
        const l = parseInt(match[3]) / 100;
        return this.hslToRgb(h, s, l);
      }
    }
    return { r: 236, g: 72, b: 153 }; // Fallback Pink
  }

  private hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255),
    };
  }

  public destroy(): void {
    this.columns = [];
    this.fallingParticles = [];
    this.tumblingGrains = [];
  }
}
