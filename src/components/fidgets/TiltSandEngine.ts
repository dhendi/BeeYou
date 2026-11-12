/**
 * BeeYou Original GPU WebGL2 Natural Top-Down Sand Simulator
 *
 * Designed around physical 3D gravity (gx, gy, gz) on a horizontal/tilted frosted glass tray:
 * - Up to 220,000 ultra-fine matte mineral grains (~0.25-0.4mm) plus ~0.8% smooth pebbles
 * - Zero worm-banding clumping: 2-pass smoothed heightfield + angle-of-repose slope avalanche
 * - Coulomb static & kinetic friction proportional to normal force |gz| + local pile depth
 * - Clean bare-glass finger plowing with banked furrow edges and directional soft shadows
 * - Non-blocking async 1x1 PBO kinetic telemetry driving granular audio synthesis
 */

export type TiltSandPresetId = 'river' | 'beach' | 'desert' | 'volcanic' | 'coral' | 'honey';
export type TiltSandBackdrop = 'light' | 'dark';
export type TiltSandTool = 'plow' | 'scoop' | 'pour';

export interface TiltSandPreset {
  id: TiltSandPresetId;
  name: string;
  subtitle: string;
  swatch: string;
  /** 6 authentic high-contrast natural mineral stops [R, G, B] 0..1 */
  palette: [number, number, number][];
  pebbleRatio: number;
  pebbleBoost: number;
  glassFriction: number;   // Friction on bare glass (low -> lone grains slide early)
  reposeSlope: number;     // tan(angle of repose): ~0.58 - 0.72
  grainSizeBaseMm: number;
  specularity: number;
  audioBrightness: number;
}

export const TILT_SAND_PRESETS: Record<TiltSandPresetId, TiltSandPreset> = {
  river: {
    id: 'river',
    name: 'River',
    subtitle: 'Natural river silt & pebbles',
    swatch: '#ACA496',
    palette: [
      [0.83, 0.80, 0.75], // Pale quartz grain
      [0.68, 0.65, 0.59], // Washed feldspar silt
      [0.54, 0.50, 0.45], // Cool stone grey
      [0.77, 0.71, 0.60], // Warm river ochre speck
      [0.24, 0.22, 0.20], // Dark mineral basalt fleck
      [0.91, 0.89, 0.85], // Bright silica highlight
    ],
    pebbleRatio: 0.009,
    pebbleBoost: 3.1,
    glassFriction: 0.14,
    reposeSlope: 0.64,
    grainSizeBaseMm: 0.27,
    specularity: 0.36,
    audioBrightness: 0.88,
  },
  beach: {
    id: 'beach',
    name: 'Beach',
    subtitle: 'Fine quartz & coastal shell',
    swatch: '#DFCFAF',
    palette: [
      [0.91, 0.86, 0.76], // Bleached quartz
      [0.84, 0.76, 0.62], // Warm coastal silica
      [0.75, 0.65, 0.50], // Golden shell tone
      [0.62, 0.54, 0.43], // Darker mineral tan
      [0.27, 0.24, 0.21], // Fine dark shell/biotite fleck
      [0.96, 0.94, 0.89], // White shell highlight
    ],
    pebbleRatio: 0.007,
    pebbleBoost: 2.8,
    glassFriction: 0.15,
    reposeSlope: 0.60,
    grainSizeBaseMm: 0.25,
    specularity: 0.52,
    audioBrightness: 1.08,
  },
  desert: {
    id: 'desert',
    name: 'Desert',
    subtitle: 'Fine terracotta & Sahara dune',
    swatch: '#D9945B',
    palette: [
      [0.88, 0.61, 0.37], // Terracotta dune
      [0.81, 0.52, 0.29], // Warm ochre
      [0.93, 0.73, 0.49], // Sunlit silica
      [0.67, 0.39, 0.21], // Burnt sienna
      [0.32, 0.19, 0.13], // Iron oxide fleck
      [0.96, 0.83, 0.62], // Pale dune crest
    ],
    pebbleRatio: 0.003,
    pebbleBoost: 2.4,
    glassFriction: 0.16,
    reposeSlope: 0.56,
    grainSizeBaseMm: 0.23,
    specularity: 0.35,
    audioBrightness: 1.15,
  },
  volcanic: {
    id: 'volcanic',
    name: 'Volcanic',
    subtitle: 'Black basalt & olivine specks',
    swatch: '#393736',
    palette: [
      [0.20, 0.20, 0.21], // Basalt dust
      [0.12, 0.12, 0.13], // Obsidian grain
      [0.33, 0.32, 0.31], // Pumice ash
      [0.44, 0.47, 0.34], // Olivine green fleck
      [0.45, 0.26, 0.20], // Garnet rust speck
      [0.52, 0.51, 0.49], // Silver ash highlight
    ],
    pebbleRatio: 0.008,
    pebbleBoost: 2.9,
    glassFriction: 0.17,
    reposeSlope: 0.68,
    grainSizeBaseMm: 0.26,
    specularity: 0.64,
    audioBrightness: 0.78,
  },
  coral: {
    id: 'coral',
    name: 'Coral',
    subtitle: 'Pink shell & seafoam dust',
    swatch: '#EAB9AE',
    palette: [
      [0.93, 0.76, 0.72], // Soft coral pink
      [0.96, 0.90, 0.87], // Bleached shell ivory
      [0.86, 0.62, 0.56], // Rose sandstone
      [0.77, 0.85, 0.82], // Seafoam calcite fleck
      [0.48, 0.36, 0.34], // Mineral shadow speck
      [0.98, 0.95, 0.93], // Pearl quartz
    ],
    pebbleRatio: 0.007,
    pebbleBoost: 2.7,
    glassFriction: 0.15,
    reposeSlope: 0.61,
    grainSizeBaseMm: 0.25,
    specularity: 0.58,
    audioBrightness: 1.12,
  },
  honey: {
    id: 'honey',
    name: 'Honey',
    subtitle: 'Golden amber & sunlit quartz',
    swatch: '#EBB64C',
    palette: [
      [0.93, 0.73, 0.31], // Warm amber
      [0.84, 0.59, 0.20], // Deep wildflower honey
      [0.97, 0.86, 0.58], // Pale beeswax quartz
      [0.71, 0.46, 0.16], // Caramel grain
      [0.36, 0.24, 0.12], // Cinnamon mineral fleck
      [0.99, 0.94, 0.80], // Ivory highlight
    ],
    pebbleRatio: 0.006,
    pebbleBoost: 2.6,
    glassFriction: 0.15,
    reposeSlope: 0.61,
    grainSizeBaseMm: 0.25,
    specularity: 0.65,
    audioBrightness: 1.05,
  },
};

export interface TiltSandEngineConfig {
  presetId?: TiltSandPresetId;
  backdrop?: TiltSandBackdrop;
  amountRatio?: number; // 0..1
  grainSizeScale?: number; // 0.6..1.8
  gravityScale?: number; // 0.3..1.7
  onTelemetry?: (motionEnergy: number, wallImpact: number) => void;
  onQualityChange?: (qualityLabel: string) => void;
}

const MAX_GRAINS = 220_000;
const MIN_GRAINS = 60_000;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL2 shader creation failed');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`Shader error: ${log}`);
  }
  return shader;
}

function linkProgram(
  gl: WebGL2RenderingContext,
  vsSource: string,
  fsSource: string,
  transformFeedbackVaryings?: string[]
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error('WebGL2 program creation failed');
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  if (transformFeedbackVaryings && transformFeedbackVaryings.length > 0) {
    gl.transformFeedbackVaryings(prog, transformFeedbackVaryings, gl.SEPARATE_ATTRIBS);
  }
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || 'Unknown program link error';
    gl.deleteProgram(prog);
    throw new Error(`Program link error: ${log}`);
  }
  return prog;
}

function createQuadBuffer(gl: WebGL2RenderingContext): WebGLBuffer {
  const buf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  return buf;
}

// Smooth 2D value noise for organic windblown sand patch seeding
function hash2(ix: number, iy: number, seed: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number, seed: number): number {
  return (
    0.58 * valueNoise2D(x, y, seed) +
    0.29 * valueNoise2D(x * 2.13, y * 2.13, seed + 19.3) +
    0.13 * valueNoise2D(x * 4.41, y * 4.41, seed + 47.1)
  );
}

export function isWebGL2Supported(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2'));
  } catch {
    return false;
  }
}

export class TiltSandEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private isDestroyed = false;

  private useFloatField = false;
  private cssWidth = 430;
  private cssHeight = 800;
  private renderDpr = 2.0;
  private maxDprCap = 2.5;
  private simWidthMm = 82;
  private simHeightMm = 152;
  private pxPerMm = 5.2;
  private areaScale = 1.0;

  private gridW = 160;
  private gridH = 260;

  private activeGrainCount = 175_000;
  private qualityStep = 0;

  private preset: TiltSandPreset = TILT_SAND_PRESETS.river;
  private backdrop: TiltSandBackdrop = 'light';
  private amountRatio = 0.72;
  private grainSizeScale = 1.0;
  private gravityScale = 1.0;
  private onTelemetry?: (motionEnergy: number, wallImpact: number) => void;
  private onQualityChange?: (qualityLabel: string) => void;

  // 3D normalized gravity vector: (0, 0, -1) = device lying flat on desk!
  private gravity3D = { x: 0, y: 0, z: -1 };
  private jerkAccelMm = { x: 0, y: 0 };
  private touchActive = false;
  private touchTool: TiltSandTool = 'plow';
  private touchPrevMm = { x: 0, y: 0 };
  private touchCurrMm = { x: 0, y: 0 };
  private touchVelMm = { x: 0, y: 0 };
  private stepCount = 0;

  private pingPongIndex = 0;
  private posVelBuffers: [WebGLBuffer, WebGLBuffer];
  private stateBuffers: [WebGLBuffer, WebGLBuffer];
  private propBuffer: WebGLBuffer;
  private stepVAOs: [WebGLVertexArrayObject, WebGLVertexArrayObject];
  private tfbObjects: [WebGLTransformFeedback, WebGLTransformFeedback];
  private splatVAOs: [WebGLVertexArrayObject, WebGLVertexArrayObject];
  private quadVAO: WebGLVertexArrayObject;
  private quadBuf: WebGLBuffer;

  private rawFieldTex!: WebGLTexture;
  private rawFieldFBO!: WebGLFramebuffer;
  private smoothTempTex!: WebGLTexture;
  private smoothTempFBO!: WebGLFramebuffer;
  private fieldTex!: WebGLTexture;
  private fieldFBO!: WebGLFramebuffer;
  private shadowTex!: WebGLTexture;
  private shadowFBO!: WebGLFramebuffer;
  private energySmallTex!: WebGLTexture;
  private energySmallFBO!: WebGLFramebuffer;
  private energy1x1Tex!: WebGLTexture;
  private energy1x1FBO!: WebGLFramebuffer;

  private energyPbo: WebGLBuffer | null = null;
  private energySync: WebGLSync | null = null;
  private pboPending = false;
  private lastMotionEnergy = 0;
  private lastWallImpact = 0;
  private cpuMotionDecay = 0;
  private cpuImpactDecay = 0;

  private progStep!: WebGLProgram;
  private progSplat!: WebGLProgram;
  private progSmooth!: WebGLProgram;
  private progShadow!: WebGLProgram;
  private progBg!: WebGLProgram;
  private progRender!: WebGLProgram;
  private progEnergyDown!: WebGLProgram;
  private progEnergyFinal!: WebGLProgram;

  private rafId: number | null = null;
  private lastFrameMs = 0;
  private slowFrameAccumMs = 0;

  constructor(canvas: HTMLCanvasElement, config: TiltSandEngineConfig = {}) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      desynchronized: true,
    }) as WebGL2RenderingContext | null;

    if (!gl) {
      throw new Error('WebGL2 is required for GPU Pocket Tilt Sand');
    }
    this.gl = gl;

    if (config.presetId && TILT_SAND_PRESETS[config.presetId]) {
      this.preset = TILT_SAND_PRESETS[config.presetId];
    }
    if (config.backdrop) this.backdrop = config.backdrop;
    if (config.amountRatio !== undefined) this.amountRatio = clamp(config.amountRatio, 0, 1);
    if (config.grainSizeScale !== undefined) this.grainSizeScale = clamp(config.grainSizeScale, 0.6, 1.8);
    if (config.gravityScale !== undefined) this.gravityScale = clamp(config.gravityScale, 0.25, 1.75);
    this.onTelemetry = config.onTelemetry;
    this.onQualityChange = config.onQualityChange;

    this.restoreAdaptiveQuality();
    this.detectFloatFieldSupport();
    this.updateDimensions();

    this.quadBuf = createQuadBuffer(gl);
    this.quadVAO = gl.createVertexArray()!;
    gl.bindVertexArray(this.quadVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.compileAllPrograms();

    const bufPos0 = gl.createBuffer()!;
    const bufPos1 = gl.createBuffer()!;
    const bufState0 = gl.createBuffer()!;
    const bufState1 = gl.createBuffer()!;
    const bufProps = gl.createBuffer()!;
    this.posVelBuffers = [bufPos0, bufPos1];
    this.stateBuffers = [bufState0, bufState1];
    this.propBuffer = bufProps;

    const bytes4 = MAX_GRAINS * 4 * 4;
    for (const b of [bufPos0, bufPos1, bufState0, bufState1]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, bytes4, gl.DYNAMIC_COPY);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufProps);
    gl.bufferData(gl.ARRAY_BUFFER, bytes4, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    this.stepVAOs = [gl.createVertexArray()!, gl.createVertexArray()!];
    this.tfbObjects = [gl.createTransformFeedback()!, gl.createTransformFeedback()!];
    this.splatVAOs = [gl.createVertexArray()!, gl.createVertexArray()!];

    for (let i = 0; i < 2; i++) {
      gl.bindVertexArray(this.stepVAOs[i]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.posVelBuffers[i]);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.stateBuffers[i]);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.propBuffer);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tfbObjects[i]);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, this.posVelBuffers[1 - i]);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, this.stateBuffers[1 - i]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);

      gl.bindVertexArray(this.splatVAOs[i]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.posVelBuffers[i]);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.stateBuffers[i]);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.propBuffer);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    this.energyPbo = gl.createBuffer();
    if (this.energyPbo) {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.energyPbo);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, 16, gl.STREAM_READ);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    }

    this.allocFramebuffers();
    this.populateGrains('natural');
    this.startLoop();
  }

  private restoreAdaptiveQuality(): void {
    try {
      const saved = localStorage.getItem('beeyou_tilt_sand_quality_v2');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!Number.isNaN(parsed) && parsed > 0) {
          this.qualityStep = Math.max(0, parsed - 1);
        }
      }
    } catch {}
    this.applyQualityStep();
  }

  private applyQualityStep(): void {
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    let dprCap = 2.5;
    if (this.qualityStep === 1) {
      dprCap = 2.0;
    } else if (this.qualityStep === 2) {
      dprCap = 1.6;
    } else if (this.qualityStep >= 3) {
      dprCap = 1.25;
    }
    this.maxDprCap = dprCap;
    this.renderDpr = Math.min(rawDpr, dprCap);
    // Sand amount is strictly preserved: grains NEVER disappear automatically over time!
    if (!this.activeGrainCount || this.activeGrainCount < MIN_GRAINS) {
      this.activeGrainCount = Math.floor(MIN_GRAINS + this.amountRatio * (MAX_GRAINS - MIN_GRAINS));
    }
  }

  private detectFloatFieldSupport(): void {
    const gl = this.gl;
    const extFloat = gl.getExtension('EXT_color_buffer_float');
    const extHalf = gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    if (!extFloat && !extHalf) {
      this.useFloatField = false;
      return;
    }
    try {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 8, 8, 0, gl.RGBA, gl.HALF_FLOAT, null);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      this.useFloatField = status === gl.FRAMEBUFFER_COMPLETE;
    } catch {
      this.useFloatField = false;
    }
  }

  private updateDimensions(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.cssWidth = Math.max(240, rect.width || window.innerWidth);
    this.cssHeight = Math.max(240, rect.height || window.innerHeight);

    const rawDpr = window.devicePixelRatio || 1;
    this.renderDpr = Math.min(rawDpr, this.maxDprCap);

    const targetW = Math.max(240, Math.round(this.cssWidth * this.renderDpr));
    const targetH = Math.max(240, Math.round(this.cssHeight * this.renderDpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    const shortCss = Math.min(this.cssWidth, this.cssHeight);
    const shortMm = clamp(shortCss / 5.4, 72, 132);
    this.pxPerMm = shortCss / shortMm;
    this.simWidthMm = this.cssWidth / this.pxPerMm;
    this.simHeightMm = this.cssHeight / this.pxPerMm;
    this.areaScale = clamp(Math.sqrt((this.simWidthMm * this.simHeightMm) / 14000), 0.85, 1.38);

    // Finer smooth grid (~1.8 cells/mm) eliminates discrete wave striping completely
    this.gridW = clamp(Math.round(this.simWidthMm * 1.75), 110, 300);
    this.gridH = clamp(Math.round(this.simHeightMm * 1.75), 110, 300);
  }

  private createTexture(w: number, h: number, isFloat: boolean): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (isFloat) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    return tex;
  }

  private createFBO(tex: WebGLTexture): WebGLFramebuffer {
    const gl = this.gl;
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return fbo;
  }

  private allocFramebuffers(): void {
    const gl = this.gl;
    [this.rawFieldTex, this.smoothTempTex, this.fieldTex, this.shadowTex, this.energySmallTex, this.energy1x1Tex].forEach(
      (t) => { if (t) gl.deleteTexture(t); }
    );
    [this.rawFieldFBO, this.smoothTempFBO, this.fieldFBO, this.shadowFBO, this.energySmallFBO, this.energy1x1FBO].forEach(
      (f) => { if (f) gl.deleteFramebuffer(f); }
    );

    this.rawFieldTex = this.createTexture(this.gridW, this.gridH, this.useFloatField);
    this.rawFieldFBO = this.createFBO(this.rawFieldTex);

    this.smoothTempTex = this.createTexture(this.gridW, this.gridH, this.useFloatField);
    this.smoothTempFBO = this.createFBO(this.smoothTempTex);

    this.fieldTex = this.createTexture(this.gridW, this.gridH, this.useFloatField);
    this.fieldFBO = this.createFBO(this.fieldTex);

    this.shadowTex = this.createTexture(this.gridW, this.gridH, false);
    this.shadowFBO = this.createFBO(this.shadowTex);

    this.energySmallTex = this.createTexture(8, 8, false);
    this.energySmallFBO = this.createFBO(this.energySmallTex);

    this.energy1x1Tex = this.createTexture(1, 1, false);
    this.energy1x1FBO = this.createFBO(this.energy1x1Tex);
  }

  private compileAllPrograms(): void {
    const gl = this.gl;
    const fieldHeader = this.useFloatField
      ? `#define FIELD_NORM 1.0\n#define HAS_FLOAT_FIELD 1\n`
      : `#define FIELD_NORM 16.0\n#define HAS_FLOAT_FIELD 0\n`;

    const vsQuad = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

    const fsDummy = `#version 300 es
precision highp float;
void main() {}`;

    // 1. Physics Step Transform Feedback Vertex Shader (3D Glass-Plate Granular Physics)
    const vsStep = `#version 300 es
precision highp float;
${fieldHeader}
layout(location = 0) in vec4 a_posVel; // (pxMm, pyMm, vx, vy)
layout(location = 1) in vec4 a_state;  // (restState, speed, initialSeed, impact)
layout(location = 2) in vec4 a_props;  // (sizeFactor, mineralSeed, massWeight, pebbleFlag)

uniform sampler2D u_fieldTex;
uniform vec2 u_simSize;
uniform vec3 u_gravityMm;      // (gx, gy, gz) in mm/s^2 on the glass plate!
uniform vec2 u_shakeMm;        // Linear jerk / shake impulse in mm/s^2
uniform vec2 u_gridTexel;      // 1.0 / vec2(gridW, gridH)
uniform float u_dt;
uniform float u_reposeSlope;
uniform float u_glassFriction;
uniform float u_time;
uniform float u_touchActive;
uniform float u_touchMode;     // 0=plow, 1=scoop, 2=scatter-fountain
uniform vec2 u_touchPrev;
uniform vec2 u_touchCurr;
uniform vec2 u_touchVel;
uniform float u_plowRadiusMm;

out vec4 v_posVel;
out vec4 v_state;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 pos = a_posVel.xy;
  vec2 vel = a_posVel.zw;
  float restFlag = a_state.x;
  float seed = a_props.y;
  float pebble = a_props.w;
  float impact = 0.0;

  float margin = 0.35 * a_props.x;
  pos = clamp(pos, vec2(margin), u_simSize - vec2(margin));

  // Finger / Mouse plowing directly down to bare glass with banked edges
  if (u_touchActive > 0.5) {
    vec2 seg = u_touchCurr - u_touchPrev;
    float segLenSq = dot(seg, seg);
    float proj = segLenSq > 1e-5 ? clamp(dot(pos - u_touchPrev, seg) / segLenSq, 0.0, 1.0) : 0.0;
    vec2 closest = u_touchPrev + seg * proj;
    vec2 diff = pos - closest;
    float dist = length(diff);

    if (u_touchMode < 0.5) {
      // PLOW: Clear bare glass inside finger core, scatter displaced grains softly into natural feathery banks
      float innerR = u_plowRadiusMm * 0.72;
      float outerR = u_plowRadiusMm * 1.25;
      if (dist < outerR) {
        vec2 pushDir = dist > 0.04 ? (diff / dist) : normalize(vec2(cos(seed * 6.283), sin(seed * 6.283)));
        vec2 tangDir = vec2(-pushDir.y, pushDir.x);
        float randA = hash12(pos + vec2(seed * 13.7, u_time));
        float randB = hash12(pos.yx + vec2(seed * 23.1, u_time));
        if (dist < innerR) {
          float pushDist = (innerR - dist) * 0.92 + u_plowRadiusMm * (0.12 + 0.58 * randA);
          pos += pushDir * pushDist + tangDir * ((randB - 0.5) * u_plowRadiusMm * 0.36);
          vel += pushDir * (110.0 + 130.0 * randA) + tangDir * ((randB - 0.5) * 90.0) + u_touchVel * (0.28 + 0.22 * randA);
        } else {
          float falloff = 1.0 - (dist - innerR) / (outerR - innerR);
          vel += pushDir * ((120.0 + 120.0 * randA) * falloff) + tangDir * ((randB - 0.5) * 60.0 * falloff) + u_touchVel * (0.24 * falloff);
        }
        restFlag = 0.0;
      }
    } else if (u_touchMode < 1.5) {
      // GATHER / SCOOP
      float scoopR = u_plowRadiusMm * 2.1;
      if (dist < scoopR && dist > 1.2) {
        float pull = (1.0 - dist / scoopR);
        vec2 inDir = -diff / dist;
        vel += inDir * (480.0 * pull * u_dt * 60.0) + u_touchVel * (0.20 * pull);
        restFlag = 0.0;
      }
    } else {
      // SCATTER FOUNTAIN
      float fR = u_plowRadiusMm * 1.75;
      if (dist < fR) {
        float strength = 1.0 - dist / fR;
        float angle = (hash12(pos + vec2(u_time, seed)) - 0.5) * 6.283;
        vec2 ejectDir = vec2(cos(angle), sin(angle));
        vel += ejectDir * (460.0 * strength) + u_touchVel * (0.3 * strength);
        restFlag = 0.0;
      }
    }
  }

  // Sample ultra-smooth 2-pass continuum density / pile height
  vec2 uv = clamp(pos / u_simSize, vec2(0.002), vec2(0.998));
  vec4 centerField = texture(u_fieldTex, uv) * FIELD_NORM;
  float rho = centerField.r;

  float stepX = u_gridTexel.x * 1.5;
  float stepY = u_gridTexel.y * 1.5;
  float rhoR = texture(u_fieldTex, clamp(uv + vec2(stepX, 0.0), vec2(0.0), vec2(1.0))).r * FIELD_NORM;
  float rhoL = texture(u_fieldTex, clamp(uv - vec2(stepX, 0.0), vec2(0.0), vec2(1.0))).r * FIELD_NORM;
  float rhoU = texture(u_fieldTex, clamp(uv + vec2(0.0, stepY), vec2(0.0), vec2(1.0))).r * FIELD_NORM;
  float rhoD = texture(u_fieldTex, clamp(uv - vec2(0.0, stepY), vec2(0.0), vec2(1.0))).r * FIELD_NORM;

  vec2 cellSizeMm = u_simSize * u_gridTexel;
  vec2 gradRho = vec2((rhoR - rhoL) / (3.0 * cellSizeMm.x), (rhoU - rhoD) / (3.0 * cellSizeMm.y));
  float gradLen = length(gradRho);

  // Normal pressing force |gz| on the glass plate (0 if flipped face-down!)
  float normalG = max(0.0, -u_gravityMm.z);
  float totalG = max(length(u_gravityMm), 100.0);

  // Tangential tilt force across the glass plate + inertial shake jerk
  vec2 lateralDrive = u_gravityMm.xy + u_shakeMm;

  // Slope-driven angle-of-repose avalanche:
  // Only steep dunes (slope > reposeSlope) or very over-compressed mounds cascade downslope!
  float effectiveSlope = gradLen * 1.15;
  if (rho > 0.45 && gradLen > 1e-4) {
    float reposeLimit = u_reposeSlope * (0.5 + 0.5 * (normalG / totalG));
    if (effectiveSlope > reposeLimit) {
      float excessSlope = effectiveSlope - reposeLimit;
      vec2 downSlope = -gradRho / gradLen;
      lateralDrive += downSlope * min(6800.0, excessSlope * 4200.0);
    }
  }

  // Gentle anti-stack ceiling when piled very deep (> 2.3 layers)
  // CRITICAL FIX: Use static spatial seed (NEVER u_time) so dunes remain 100% frozen when device is still!
  if (rho > 2.3) {
    float over = min(1.8, rho - 2.3);
    vec2 staticJitter = vec2(hash12(pos + vec2(seed * 37.1, seed * 13.7)) - 0.5, hash12(pos.yx + vec2(seed * 19.3, seed * 43.1)) - 0.5);
    vec2 pushOut = gradLen > 1e-4 ? normalize(-gradRho / gradLen + staticJitter * 0.4) : normalize(staticJitter + vec2(1e-4));
    pos += pushOut * min(cellSizeMm.x * 0.18, over * 0.08);
    if (gradLen > 0.06 || length(vel) > 6.0) {
      lateralDrive += pushOut * (over * 750.0);
    }
  }

  // Continuum velocity coupling calms interior dunes smoothly
  #if HAS_FLOAT_FIELD
  if (rho > 0.6) {
    vec2 gridVel = centerField.gb / max(rho, 0.05);
    float coupling = clamp((rho - 0.6) * 0.25, 0.0, 0.22);
    vel = mix(vel, gridVel, coupling);
  }
  #endif

  // Coulomb glass-tray & grain-bed static friction:
  // - On bare glass (low rho): low friction so individual grains roll early when tilted
  // - Inside a dune (high rho): higher inter-grain repose friction holds sand steady when flat!
  float grainVar = mix(0.86, 1.16, fract(seed * 11.73));
  float bedFactor = smoothstep(0.25, 1.0, rho);
  float mu = mix(u_glassFriction, u_reposeSlope * 0.95, bedFactor) * grainVar;
  // Slightly lower rolling resistance for smooth round pebbles
  mu *= mix(1.0, 0.68, pebble);

  float normalForce = max(normalG, totalG * 0.14);
  float fricDecel = mu * normalForce * (0.75 + 0.35 * bedFactor) * u_dt;
  float staticDriveThreshold = mu * normalForce * 0.72;

  // Static Coulomb Friction Threshold:
  // When device is still or driving force is below static friction limit, freeze grains immediately!
  float curSpeed = length(vel);
  float driveMag = length(lateralDrive);
  if (driveMag < staticDriveThreshold && curSpeed < 18.0) {
    vel = vec2(0.0);
    restFlag = min(1.0, restFlag + u_dt * 8.0);
  } else {
    float massScale = mix(1.0, 1.14, pebble);
    vel += lateralDrive * massScale * u_dt;

    float speed = length(vel);
    if (speed > 0.001) {
      if (speed <= fricDecel) {
        vel = vec2(0.0);
        restFlag = min(1.0, restFlag + u_dt * 6.0);
      } else {
        vel *= (speed - fricDecel) / speed;
        restFlag = max(0.0, restFlag - u_dt * 4.0);
      }
    } else {
      restFlag = min(1.0, restFlag + u_dt * 6.0);
    }
  }

  vel *= exp(-1.1 * u_dt);
  float maxSpeed = 1450.0;
  float curSpd = length(vel);
  if (curSpd > maxSpeed) {
    vel *= maxSpeed / curSpd;
  }

  pos += vel * u_dt;

  // Rigid Glass Tray Frame Boundaries
  float minX = margin;
  float maxX = u_simSize.x - margin;
  float minY = margin;
  float maxY = u_simSize.y - margin;
  float bounce = mix(0.12, 0.26, pebble);

  if (pos.x < minX) {
    if (vel.x < -110.0) impact = max(impact, clamp((-vel.x - 110.0) / 600.0, 0.0, 1.0));
    pos.x = minX;
    vel.x = abs(vel.x) * bounce;
    vel.y *= 0.86;
  } else if (pos.x > maxX) {
    if (vel.x > 110.0) impact = max(impact, clamp((vel.x - 110.0) / 600.0, 0.0, 1.0));
    pos.x = maxX;
    vel.x = -abs(vel.x) * bounce;
    vel.y *= 0.86;
  }

  if (pos.y < minY) {
    if (vel.y < -110.0) impact = max(impact, clamp((-vel.y - 110.0) / 600.0, 0.0, 1.0));
    pos.y = minY;
    vel.y = abs(vel.y) * bounce;
    vel.x *= 0.86;
  } else if (pos.y > maxY) {
    if (vel.y > 110.0) impact = max(impact, clamp((vel.y - 110.0) / 600.0, 0.0, 1.0));
    pos.y = maxY;
    vel.y = -abs(vel.y) * bounce;
    vel.x *= 0.86;
  }

  v_posVel = vec4(pos, vel);
  v_state = vec4(restFlag, length(vel), a_state.z, impact);
}`;

    // 2. Density & Energy Splat Shader
    const vsSplat = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a_posVel;
layout(location = 1) in vec4 a_state;
layout(location = 2) in vec4 a_props;

uniform vec2 u_simSize;
uniform float u_splatSizePx;
uniform float u_grainMassScale;

out vec2 v_vel;
out float v_mass;
out float v_energy;
out float v_impact;

void main() {
  vec2 ndc = (a_posVel.xy / u_simSize) * 2.0 - 1.0;
  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = u_splatSizePx * clamp(a_props.x, 0.75, 2.2);
  v_vel = a_posVel.zw;
  v_mass = a_props.z * u_grainMassScale;
  v_energy = clamp(a_state.y / 340.0, 0.0, 1.0);
  v_impact = a_state.w;
}`;

    const fsSplat = `#version 300 es
precision highp float;
${fieldHeader}
in vec2 v_vel;
in float v_mass;
in float v_energy;
in float v_impact;

out vec4 outColor;

void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r2 = dot(d, d);
  if (r2 > 0.25) discard;
  float kernel = (1.0 - r2 * 4.0);
  float w = v_mass * kernel * 1.4;
  #if HAS_FLOAT_FIELD
  outColor = vec4(w, w * v_vel.x, w * v_vel.y, (v_energy * 0.05 + v_impact * 0.35));
  #else
  outColor = vec4(w / FIELD_NORM, 0.0, 0.0, (v_energy * 0.03 + v_impact * 0.20));
  #endif
}`;

    // 3. Smooth Separable Gaussian Filter (eliminates grid discretization completely)
    const fsSmooth = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_axis;
out vec4 outColor;

void main() {
  vec4 acc = texture(u_tex, v_uv) * 0.2941;
  acc += texture(u_tex, clamp(v_uv + u_axis * 1.0, vec2(0.0), vec2(1.0))) * 0.2353;
  acc += texture(u_tex, clamp(v_uv - u_axis * 1.0, vec2(0.0), vec2(1.0))) * 0.2353;
  acc += texture(u_tex, clamp(v_uv + u_axis * 2.0, vec2(0.0), vec2(1.0))) * 0.11765;
  acc += texture(u_tex, clamp(v_uv - u_axis * 2.0, vec2(0.0), vec2(1.0))) * 0.11765;
  outColor = acc;
}`;

    // 4. Heightfield Slope Normals, Directional Dune Shadow & Ambient Occlusion
    const fsShadow = `#version 300 es
precision highp float;
${fieldHeader}
in vec2 v_uv;
uniform sampler2D u_fieldTex;
uniform vec2 u_texel;
uniform vec2 u_lightDir2D;

out vec4 outColor;

float sampleH(vec2 uv) {
  float r = texture(u_fieldTex, clamp(uv, vec2(0.0), vec2(1.0))).r * FIELD_NORM;
  return pow(clamp(r * 0.65, 0.0, 2.5), 0.72);
}

void main() {
  float h = sampleH(v_uv);
  float hR = sampleH(v_uv + vec2(u_texel.x * 1.6, 0.0));
  float hL = sampleH(v_uv - vec2(u_texel.x * 1.6, 0.0));
  float hU = sampleH(v_uv + vec2(0.0, u_texel.y * 1.6));
  float hD = sampleH(v_uv - vec2(0.0, u_texel.y * 1.6));

  float nx = (hL - hR) * 1.85;
  float ny = (hD - hU) * 1.85;
  vec3 normal = normalize(vec3(nx, ny, 1.0));

  // Soft raymarched directional dune shadow
  float shadowAcc = 0.0;
  vec2 stepUv = normalize(u_lightDir2D + vec2(0.0001)) * max(u_texel.x, u_texel.y) * 2.2;
  for (int i = 1; i <= 7; i++) {
    float fi = float(i);
    float hSample = sampleH(v_uv + stepUv * fi);
    float rayH = h + fi * 0.11;
    shadowAcc = max(shadowAcc, smoothstep(0.0, 0.30, hSample - rayH));
  }
  float shadow = clamp(1.0 - shadowAcc * 0.42, 0.52, 1.0);

  // Soft ambient occlusion at bank bases & furrow walls
  float avgNbr = (
    sampleH(v_uv + vec2(u_texel.x * 3.5, 0.0)) +
    sampleH(v_uv - vec2(u_texel.x * 3.5, 0.0)) +
    sampleH(v_uv + vec2(0.0, u_texel.y * 3.5)) +
    sampleH(v_uv - vec2(0.0, u_texel.y * 3.5))
  ) * 0.25;
  float cavity = max(0.0, avgNbr - h);
  float ao = clamp(1.0 - cavity * 0.55, 0.62, 1.0);

  outColor = vec4(normal.x * 0.5 + 0.5, normal.y * 0.5 + 0.5, shadow, ao);
}`;

    // 5. Frosted Glass Tray Backdrop & Soft Cast Sand Shadows
    const fsBg = `#version 300 es
precision highp float;
${fieldHeader}
in vec2 v_uv;
uniform sampler2D u_fieldTex;
uniform sampler2D u_shadowTex;
uniform float u_isDark;

out vec4 outColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 centered = v_uv - 0.5;
  float vig = dot(centered, centered);

  // Crisp natural frosted off-white glass (matching bright lightbox paper feel) or dark obsidian glass
  vec3 lightBg = mix(vec3(0.980, 0.976, 0.964), vec3(0.945, 0.937, 0.922), smoothstep(0.08, 0.68, vig));
  vec3 darkBg = mix(vec3(0.105, 0.102, 0.098), vec3(0.055, 0.052, 0.050), smoothstep(0.08, 0.68, vig));
  vec3 baseCol = mix(lightBg, darkBg, u_isDark);

  // Micro matte glass grain
  float micro = (hash12(gl_FragCoord.xy) - 0.5) * 0.009;
  baseCol += micro;

  // Soft cast drop-shadow onto bare glass along carved furrow rims & dense sand banks
  vec4 sh = texture(u_shadowTex, v_uv);
  float rho = texture(u_fieldTex, v_uv).r * FIELD_NORM;
  float rimShadow = clamp(1.0 - (1.0 - sh.b * sh.a) * 0.26, 0.72, 1.0);
  baseCol *= mix(rimShadow, 1.0, smoothstep(0.02, 0.18, rho));

  outColor = vec4(baseCol, 1.0);
}`;

    // 6. Photorealistic Fine Matte Mineral Grain & Pebble Renderer
    const vsRender = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a_posVel;
layout(location = 1) in vec4 a_state;
layout(location = 2) in vec4 a_props;

uniform vec2 u_simSize;
uniform float u_grainBasePx;

out vec2 v_uv;
out vec4 v_props;
out float v_speed;

void main() {
  v_uv = a_posVel.xy / u_simSize;
  vec2 ndc = v_uv * 2.0 - 1.0;
  gl_Position = vec4(ndc, 0.0, 1.0);
  // Tiny crisp grains (1.3..3.5px), slightly bigger rounded pebbles (~4.5..9px)
  gl_PointSize = clamp(u_grainBasePx * a_props.x, 1.35, 11.0);
  v_props = a_props;
  v_speed = clamp(a_state.y / 420.0, 0.0, 1.0);
}`;

    const fsRender = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec4 v_props;
in float v_speed;

uniform sampler2D u_shadowTex;
uniform vec3 u_palette[6];
uniform vec3 u_lightDir;
uniform float u_specularity;
uniform float u_isDark;

out vec4 outColor;

vec3 pickNaturalMineral(float seed, float pebble) {
  float t = fract(seed * 7.131);
  if (pebble > 0.5) {
    // Pebbles tend toward smooth quartz, feldspar, or slate tones
    if (t < 0.35) return mix(u_palette[0], u_palette[1], fract(seed * 19.1));
    if (t < 0.70) return mix(u_palette[1], u_palette[2], fract(seed * 29.3));
    return mix(u_palette[2], u_palette[3], fract(seed * 37.7));
  }
  // Fine sand has natural discrete mineral variety + dark flecks & bright quartz grains
  if (t < 0.25) return mix(u_palette[0], u_palette[1], fract(seed * 31.7));
  if (t < 0.50) return mix(u_palette[1], u_palette[2], fract(seed * 41.3));
  if (t < 0.70) return mix(u_palette[2], u_palette[3], fract(seed * 53.9));
  if (t < 0.84) return mix(u_palette[3], u_palette[4], fract(seed * 61.1) * 0.65);
  if (t < 0.93) return u_palette[4]; // Crisp dark mineral fleck
  return u_palette[5]; // Crisp bright quartz speck
}

void main() {
  float seed = v_props.y;
  float pebble = v_props.w;
  float specChance = fract(seed * 73.137);

  vec2 p = gl_PointCoord - 0.5;
  float ang = seed * 6.283185;
  float cs = cos(ang);
  float sn = sin(ang);
  vec2 rp = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
  float aspect = pebble > 0.5 ? mix(1.04, 1.24, fract(seed * 11.3)) : mix(1.08, 1.42, fract(seed * 13.7));
  rp.x *= aspect;
  float dist = length(rp);

  float radius = mix(0.46, 0.48, pebble);
  float alpha = 1.0 - smoothstep(radius - 0.16, radius, dist);
  if (alpha < 0.04) discard;

  // Macro dune slope normal, shadow, & cavity AO
  vec4 sh = texture(u_shadowTex, clamp(v_uv, vec2(0.0), vec2(1.0)));
  vec2 macroN = (sh.rg - 0.5) * 2.0;
  float shadow = sh.b;
  float ao = sh.a;

  // CRITICAL DIFFERENCE FOR NATURAL SAND:
  // Tiny grains stay matte/flat-faceted (88% macro slope normal) -> NO plastic marble/bubble look!
  // Only rare large pebbles get smooth 3D rounded stone curvature + subtle rim shadow!
  vec3 macroNormal = normalize(vec3(macroN * 0.95, 1.0));
  vec3 pebbleMicroN = normalize(vec3(p.x * 1.4, -p.y * 1.4, sqrt(max(0.05, 0.28 - dist * dist))));
  vec3 grainMicroN = normalize(vec3(p.x * 0.28, -p.y * 0.28, 1.0));

  vec3 N = pebble > 0.5
    ? normalize(mix(pebbleMicroN, macroNormal, 0.40))
    : normalize(mix(macroNormal, grainMicroN, 0.15));

  vec3 L = normalize(u_lightDir);
  float diff = clamp(dot(N, L), 0.0, 1.0);

  vec3 albedo = pickNaturalMineral(seed, pebble);
  albedo *= mix(0.88, 1.12, fract(seed * 19.31));

  // Pebble subtle rim ambient occlusion
  if (pebble > 0.5) {
    float rimShade = smoothstep(0.49, 0.30, dist);
    albedo *= mix(0.74, 1.04, rimShade);
  }

  float ambientLevel = mix(0.49, 0.38, u_isDark);
  vec3 skyFill = vec3(0.98, 0.96, 0.93) * ambientLevel * ao;
  vec3 sunKey = vec3(1.0, 0.97, 0.92) * diff * shadow * 0.50;

  // Subtle pinpoint quartz sparkle on ~7% of crystalline grains
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(N, H), 0.0), 48.0);
  float isGlint = pebble > 0.5 ? 0.35 : step(0.93, specChance);
  float glint = spec * isGlint * u_specularity * shadow * (0.7 + 0.5 * v_speed);

  vec3 litColor = albedo * (skyFill + sunKey) + vec3(1.0, 0.99, 0.95) * glint;
  outColor = vec4(litColor, alpha);
}`;

    // 7. Energy Telemetry Downsample Passes
    const fsEnergyDown = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_rawTex;
uniform vec2 u_texel;
out vec4 outColor;
void main() {
  vec4 acc = vec4(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      acc += texture(u_rawTex, clamp(v_uv + vec2(float(x), float(y)) * u_texel * 3.0, vec2(0.0), vec2(1.0)));
    }
  }
  outColor = acc / 9.0;
}`;

    const fsEnergyFinal = `#version 300 es
precision highp float;
uniform sampler2D u_smallTex;
out vec4 outColor;
void main() {
  vec4 total = vec4(0.0);
  for (int y = 0; y < 8; y++) {
    for (int x = 0; x < 8; x++) {
      vec2 uv = (vec2(float(x), float(y)) + 0.5) / 8.0;
      total += texture(u_smallTex, uv);
    }
  }
  outColor = total / 64.0;
}`;

    this.progStep = linkProgram(gl, vsStep, fsDummy, ['v_posVel', 'v_state']);
    this.progSplat = linkProgram(gl, vsSplat, fsSplat);
    this.progSmooth = linkProgram(gl, vsQuad, fsSmooth);
    this.progShadow = linkProgram(gl, vsQuad, fsShadow);
    this.progBg = linkProgram(gl, vsQuad, fsBg);
    this.progRender = linkProgram(gl, vsRender, fsRender);
    this.progEnergyDown = linkProgram(gl, vsQuad, fsEnergyDown);
    this.progEnergyFinal = linkProgram(gl, vsQuad, fsEnergyFinal);
  }

  public populateGrains(pattern: 'natural' | 'cascade' = 'natural'): void {
    const gl = this.gl;
    const posVel = new Float32Array(MAX_GRAINS * 4);
    const state = new Float32Array(MAX_GRAINS * 4);
    const props = new Float32Array(MAX_GRAINS * 4);

    const w = this.simWidthMm;
    const h = this.simHeightMm;
    const preset = this.preset;
    const seed = Math.random() * 100;

    // Fine mineral footprint calibrated to cover the tray naturally with organic clearings
    const cellArea = (w * h) / (this.gridW * this.gridH);
    const footprint = 0.022 * this.areaScale * this.areaScale;
    const calibratedMass = clamp(footprint / Math.max(0.05, cellArea), 0.015, 0.22);

    for (let i = 0; i < MAX_GRAINS; i++) {
      const i4 = i * 4;
      let px = 0;
      let py = 0;

      if (pattern === 'cascade') {
        // Organic FBM clouds + central pour waterfall drift
        let attempts = 0;
        while (attempts < 6) {
          const rx = Math.random();
          const ry = Math.random();
          const fbm = fbm2D(rx * 4.2, ry * 4.2, seed);
          const distCenter = Math.hypot((rx - 0.5) * 1.15, (ry - 0.48));
          const prob = fbm * 0.85 + (1.0 - clamp(distCenter * 0.9, 0, 1)) * 0.45;
          if (prob > 0.46 || attempts === 5) {
            px = w * clamp(rx + (Math.random() - 0.5) * 0.03, 0.005, 0.995);
            py = h * clamp(ry + (Math.random() - 0.5) * 0.03, 0.005, 0.995);
            break;
          }
          attempts++;
        }
        posVel[i4 + 2] = (Math.random() - 0.5) * 45;
        posVel[i4 + 3] = (Math.random() - 0.5) * 45;
      } else {
        // Natural windblown mineral sand drifts spread across the glass with airy clearings around edges
        let attempts = 0;
        while (attempts < 7) {
          const rx = Math.random();
          const ry = Math.random();
          const fbm = fbm2D(rx * 3.6, ry * 3.6, seed);
          const edgeDist = Math.hypot((rx - 0.5) * 0.85, (ry - 0.5) * 0.85);
          const mask = fbm * 0.95 + (1.0 - edgeDist) * 0.35;
          if (mask > 0.52 || attempts === 6) {
            px = w * clamp(rx + (Math.random() - 0.5) * 0.025, 0.005, 0.995);
            py = h * clamp(ry + (Math.random() - 0.5) * 0.025, 0.005, 0.995);
            break;
          }
          attempts++;
        }
        posVel[i4 + 2] = 0;
        posVel[i4 + 3] = 0;
      }

      posVel[i4] = px;
      posVel[i4 + 1] = py;

      const r3 = Math.random();
      const r4 = Math.random();
      const isPebble = r3 < preset.pebbleRatio ? 1.0 : 0.0;
      const sizeVar = isPebble ? preset.pebbleBoost * (0.85 + 0.45 * r4) : 0.65 + 0.72 * r4;
      const mineralSeed = Math.random();

      state[i4] = 1.0;
      state[i4 + 1] = 0.0;
      state[i4 + 2] = Math.random();
      state[i4 + 3] = 0.0;

      props[i4] = sizeVar;
      props[i4 + 1] = mineralSeed;
      props[i4 + 2] = calibratedMass * (isPebble ? 2.4 : Math.pow(sizeVar, 1.15));
      props[i4 + 3] = isPebble;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.posVelBuffers[0]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, posVel);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posVelBuffers[1]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, posVel);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.stateBuffers[0]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, state);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.stateBuffers[1]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, state);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.propBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, props);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    this.pingPongIndex = 0;
  }

  public setPreset(presetId: TiltSandPresetId): void {
    if (!TILT_SAND_PRESETS[presetId]) return;
    this.preset = TILT_SAND_PRESETS[presetId];
  }

  public setBackdrop(backdrop: TiltSandBackdrop): void {
    this.backdrop = backdrop;
  }

  public setAmountRatio(ratio: number): void {
    this.amountRatio = clamp(ratio, 0, 1);
    this.applyQualityStep();
  }

  public getActiveGrainCount(): number {
    return this.activeGrainCount;
  }

  public getMaxGrainCount(): number {
    return MAX_GRAINS;
  }

  /**
   * Adds additional sand grains into the tray without wiping or resetting existing sand art.
   * Grains cascade naturally from the top/center or specified coordinates.
   * Returns the updated total active grain count.
   */
  public addGrains(extraCount = 18_000, origin?: { x: number; y: number }): number {
    const currentCount = this.activeGrainCount;
    if (currentCount >= MAX_GRAINS) {
      return currentCount;
    }

    const toAdd = Math.min(extraCount, MAX_GRAINS - currentCount);
    const gl = this.gl;
    const w = this.simWidthMm;
    const h = this.simHeightMm;
    const preset = this.preset;

    const newPosVel = new Float32Array(toAdd * 4);
    const newState = new Float32Array(toAdd * 4);
    const newProps = new Float32Array(toAdd * 4);

    const cellArea = (w * h) / (this.gridW * this.gridH);
    const footprint = 0.022 * this.areaScale * this.areaScale;
    const calibratedMass = clamp(footprint / Math.max(0.05, cellArea), 0.015, 0.22);

    // Default pour point: slightly above screen center or top depending on tilt
    const pourX = origin?.x ?? (w * 0.5 + (Math.random() - 0.5) * w * 0.22);
    const pourY = origin?.y ?? (h * 0.88);

    for (let i = 0; i < toAdd; i++) {
      const i4 = i * 4;
      // Gentle hourglass / waterfall spread cone
      const spreadR = (Math.random() * 0.16 + 0.02) * Math.min(w, h);
      const angle = Math.random() * Math.PI * 2;
      const px = clamp(pourX + Math.cos(angle) * spreadR, 1.2, w - 1.2);
      const py = clamp(pourY + Math.sin(angle) * (spreadR * 0.45), 1.2, h - 1.2);

      newPosVel[i4] = px;
      newPosVel[i4 + 1] = py;
      // Initial cascade velocity downwards
      newPosVel[i4 + 2] = (Math.random() - 0.5) * 45;
      newPosVel[i4 + 3] = -45 - Math.random() * 95;

      const r3 = Math.random();
      const r4 = Math.random();
      const isPebble = r3 < preset.pebbleRatio ? 1.0 : 0.0;
      const sizeVar = isPebble ? preset.pebbleBoost * (0.85 + 0.45 * r4) : 0.65 + 0.72 * r4;

      newState[i4] = 0.0; // dynamic cascading state
      newState[i4 + 1] = 75.0; // speed
      newState[i4 + 2] = Math.random();
      newState[i4 + 3] = 0.0;

      newProps[i4] = sizeVar;
      newProps[i4 + 1] = Math.random();
      newProps[i4 + 2] = calibratedMass * (isPebble ? 2.4 : Math.pow(sizeVar, 1.15));
      newProps[i4 + 3] = isPebble;
    }

    const byteOffset = currentCount * 4 * 4;
    for (let b = 0; b < 2; b++) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.posVelBuffers[b]);
      gl.bufferSubData(gl.ARRAY_BUFFER, byteOffset, newPosVel);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.stateBuffers[b]);
      gl.bufferSubData(gl.ARRAY_BUFFER, byteOffset, newState);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.propBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, byteOffset, newProps);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    this.activeGrainCount = currentCount + toAdd;
    this.amountRatio = clamp((this.activeGrainCount - MIN_GRAINS) / (MAX_GRAINS - MIN_GRAINS), 0, 1);

    // Trigger physical pouring telemetry so audio produces satisfying gravel stream
    this.cpuMotionDecay = Math.max(this.cpuMotionDecay, 0.85);
    this.onTelemetry?.(0.75, 0.25);

    return this.activeGrainCount;
  }

  public setGrainSizeScale(scale: number): void {
    this.grainSizeScale = clamp(scale, 0.6, 1.8);
  }

  public setGravityScale(scale: number): void {
    this.gravityScale = clamp(scale, 0.25, 1.75);
  }

  public setTool(tool: TiltSandTool): void {
    this.touchTool = tool;
  }

  /**
   * Sets full 3D normalized gravity vector (where (0, 0, -1) rests flat on the glass plate).
   */
  public setGravityDirection(gx: number, gy: number, gz = -1): void {
    const len = Math.hypot(gx, gy, gz);
    if (len > 1e-4) {
      const capped = Math.min(len, 1.5);
      this.gravity3D.x = (gx / len) * capped;
      this.gravity3D.y = (gy / len) * capped;
      this.gravity3D.z = (gz / len) * capped;
    } else {
      this.gravity3D.x = 0;
      this.gravity3D.y = 0;
      this.gravity3D.z = -1;
    }
  }

  public addShakeImpulse(axMm: number, ayMm: number): void {
    this.jerkAccelMm.x = clamp(this.jerkAccelMm.x + axMm, -26000, 26000);
    this.jerkAccelMm.y = clamp(this.jerkAccelMm.y + ayMm, -26000, 26000);
    this.cpuMotionDecay = Math.min(1.0, this.cpuMotionDecay + 0.55);
  }

  public triggerShakeBurst(): void {
    const angle = Math.random() * Math.PI * 2;
    this.jerkAccelMm.x += Math.cos(angle) * 20000;
    this.jerkAccelMm.y += Math.sin(angle) * 20000;
    this.cpuMotionDecay = 0.85;
    this.cpuImpactDecay = 0.45;
  }

  public pointerDown(cssX: number, cssY: number): void {
    const mx = clamp(cssX / this.pxPerMm, 0, this.simWidthMm);
    const my = clamp((this.cssHeight - cssY) / this.pxPerMm, 0, this.simHeightMm);
    this.touchActive = true;
    this.touchPrevMm.x = mx;
    this.touchPrevMm.y = my;
    this.touchCurrMm.x = mx;
    this.touchCurrMm.y = my;
    this.touchVelMm.x = 0;
    this.touchVelMm.y = 0;
    this.cpuMotionDecay = Math.max(this.cpuMotionDecay, 0.2);
  }

  public pointerMove(cssX: number, cssY: number): void {
    if (!this.touchActive) return;
    const mx = clamp(cssX / this.pxPerMm, 0, this.simWidthMm);
    const my = clamp((this.cssHeight - cssY) / this.pxPerMm, 0, this.simHeightMm);
    const dx = mx - this.touchCurrMm.x;
    const dy = my - this.touchCurrMm.y;
    this.touchPrevMm.x = this.touchCurrMm.x;
    this.touchPrevMm.y = this.touchCurrMm.y;
    this.touchCurrMm.x = mx;
    this.touchCurrMm.y = my;
    this.touchVelMm.x = clamp(dx * 50.0, -1200, 1200);
    this.touchVelMm.y = clamp(dy * 50.0, -1200, 1200);

    const speed = Math.hypot(dx, dy);
    if (speed > 0.15) {
      this.cpuMotionDecay = Math.min(1.0, Math.max(this.cpuMotionDecay, clamp(speed / 8.0, 0.14, 0.85)));
    }
  }

  public pointerUp(): void {
    this.touchActive = false;
    this.touchVelMm.x = 0;
    this.touchVelMm.y = 0;
  }

  public resize(): void {
    if (this.isDestroyed) return;
    const oldW = this.gridW;
    const oldH = this.gridH;
    const oldSimW = this.simWidthMm;
    const oldSimH = this.simHeightMm;
    this.updateDimensions();
    if (oldW !== this.gridW || oldH !== this.gridH) {
      this.allocFramebuffers();
      if (Math.abs(oldSimW / this.simWidthMm - 1) > 0.25 || Math.abs(oldSimH / this.simHeightMm - 1) > 0.25) {
        this.populateGrains('natural');
      }
    }
  }

  private pollAsyncEnergy(): void {
    const gl = this.gl;
    if (this.energyPbo && this.pboPending && this.energySync) {
      const status = gl.clientWaitSync(this.energySync, 0, 0);
      if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
        gl.deleteSync(this.energySync);
        this.energySync = null;
        this.pboPending = false;

        const out = new Uint8Array(4);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.energyPbo);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, out);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);

        const gpuMotion = this.useFloatField
          ? clamp((out[3] / 255) * 5.0, 0, 1)
          : clamp((out[3] / 255) * 8.0, 0, 1);

        const accelImpact = Math.max(0, (this.lastMotionEnergy - gpuMotion) * 1.6);
        this.lastMotionEnergy = Math.max(gpuMotion, this.cpuMotionDecay * 0.45);
        this.lastWallImpact = Math.max(accelImpact > 0.24 ? accelImpact : 0, this.cpuImpactDecay);
        this.onTelemetry?.(this.lastMotionEnergy, this.lastWallImpact);
        return;
      }
    }

    if (!this.energyPbo) {
      this.lastMotionEnergy = this.cpuMotionDecay * 0.7;
      this.lastWallImpact = this.cpuImpactDecay;
      this.onTelemetry?.(this.lastMotionEnergy, this.lastWallImpact);
    }
  }

  private stepSimulation(dt: number): void {
    const gl = this.gl;
    const substeps = dt > 0.022 ? 2 : 1;
    const dtSub = clamp(dt / substeps, 0.005, 0.016);
    const count = this.activeGrainCount;

    const gScale = 9810.0 * this.gravityScale;
    const gX = this.gravity3D.x * gScale;
    const gY = this.gravity3D.y * gScale;
    const gZ = this.gravity3D.z * gScale;

    for (let s = 0; s < substeps; s++) {
      const srcIdx = this.pingPongIndex;
      const dstIdx = 1 - srcIdx;

      // 1A. Splat particles into rawFieldFBO
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rawFieldFBO);
      gl.viewport(0, 0, this.gridW, this.gridH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      gl.useProgram(this.progSplat);
      gl.uniform2f(gl.getUniformLocation(this.progSplat, 'u_simSize'), this.simWidthMm, this.simHeightMm);
      gl.uniform1f(gl.getUniformLocation(this.progSplat, 'u_splatSizePx'), 2.1 * this.grainSizeScale);
      gl.uniform1f(gl.getUniformLocation(this.progSplat, 'u_grainMassScale'), Math.pow(this.grainSizeScale, 1.25));
      gl.bindVertexArray(this.splatVAOs[srcIdx]);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);

      // 1B. Separable 2-pass smooth blur (X then Y) -> smooth organic heightfield with ZERO striping!
      gl.useProgram(this.progSmooth);
      gl.bindVertexArray(this.quadVAO);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.smoothTempFBO);
      gl.viewport(0, 0, this.gridW, this.gridH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.rawFieldTex);
      gl.uniform1i(gl.getUniformLocation(this.progSmooth, 'u_tex'), 0);
      gl.uniform2f(gl.getUniformLocation(this.progSmooth, 'u_axis'), 1 / this.gridW, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fieldFBO);
      gl.viewport(0, 0, this.gridW, this.gridH);
      gl.bindTexture(gl.TEXTURE_2D, this.smoothTempTex);
      gl.uniform2f(gl.getUniformLocation(this.progSmooth, 'u_axis'), 0, 1 / this.gridH);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);

      // 2. Transform Feedback physics step (srcIdx -> dstIdx)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.useProgram(this.progStep);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
      gl.uniform1i(gl.getUniformLocation(this.progStep, 'u_fieldTex'), 0);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_simSize'), this.simWidthMm, this.simHeightMm);
      gl.uniform3f(gl.getUniformLocation(this.progStep, 'u_gravityMm'), gX, gY, gZ);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_shakeMm'), this.jerkAccelMm.x, this.jerkAccelMm.y);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_gridTexel'), 1 / this.gridW, 1 / this.gridH);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_dt'), dtSub);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_reposeSlope'), this.preset.reposeSlope);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_glassFriction'), this.preset.glassFriction);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_time'), this.stepCount * 0.016);

      const modeNum = this.touchTool === 'scoop' ? 1.0 : this.touchTool === 'pour' ? 2.0 : 0.0;
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_touchActive'), this.touchActive ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_touchMode'), modeNum);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_touchPrev'), this.touchPrevMm.x, this.touchPrevMm.y);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_touchCurr'), this.touchCurrMm.x, this.touchCurrMm.y);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_touchVel'), this.touchVelMm.x, this.touchVelMm.y);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_plowRadiusMm'), 6.5 * this.areaScale);

      gl.bindVertexArray(this.stepVAOs[srcIdx]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tfbObjects[srcIdx]);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.endTransformFeedback();
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      gl.bindVertexArray(null);
      gl.disable(gl.RASTERIZER_DISCARD);

      this.touchPrevMm.x = this.touchCurrMm.x;
      this.touchPrevMm.y = this.touchCurrMm.y;
      this.pingPongIndex = dstIdx;
      this.stepCount++;
    }

    this.jerkAccelMm.x *= 0.72;
    this.jerkAccelMm.y *= 0.72;
    this.cpuMotionDecay *= 0.86;
    this.cpuImpactDecay *= 0.65;

    if (this.energyPbo && !this.pboPending && this.stepCount % 2 === 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.energySmallFBO);
      gl.viewport(0, 0, 8, 8);
      gl.useProgram(this.progEnergyDown);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.rawFieldTex);
      gl.uniform1i(gl.getUniformLocation(this.progEnergyDown, 'u_rawTex'), 0);
      gl.uniform2f(gl.getUniformLocation(this.progEnergyDown, 'u_texel'), 1 / this.gridW, 1 / this.gridH);
      gl.bindVertexArray(this.quadVAO);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.energy1x1FBO);
      gl.viewport(0, 0, 1, 1);
      gl.useProgram(this.progEnergyFinal);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.energySmallTex);
      gl.uniform1i(gl.getUniformLocation(this.progEnergyFinal, 'u_smallTex'), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);

      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.energyPbo);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      this.energySync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      this.pboPending = Boolean(this.energySync);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  }

  private renderScene(): void {
    const gl = this.gl;
    const activeIdx = this.pingPongIndex;
    const count = this.activeGrainCount;
    const isDarkVal = this.backdrop === 'dark' ? 1.0 : 0.0;

    // Top-right soft studio lighting shifting subtly with phone tilt
    const lx = clamp(-this.gravity3D.x * 0.35 + 0.36, -0.75, 0.75);
    const ly = clamp(-this.gravity3D.y * 0.35 + 0.48, -0.75, 0.85);
    const lz = 0.92;
    const lLen = Math.hypot(lx, ly, lz);
    const lNorm = [lx / lLen, ly / lLen, lz / lLen];

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFBO);
    gl.viewport(0, 0, this.gridW, this.gridH);
    gl.useProgram(this.progShadow);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.uniform1i(gl.getUniformLocation(this.progShadow, 'u_fieldTex'), 0);
    gl.uniform2f(gl.getUniformLocation(this.progShadow, 'u_texel'), 1 / this.gridW, 1 / this.gridH);
    gl.uniform2f(gl.getUniformLocation(this.progShadow, 'u_lightDir2D'), lNorm[0], lNorm[1]);
    gl.bindVertexArray(this.quadVAO);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.progBg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.uniform1i(gl.getUniformLocation(this.progBg, 'u_fieldTex'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.uniform1i(gl.getUniformLocation(this.progBg, 'u_shadowTex'), 1);
    gl.uniform1f(gl.getUniformLocation(this.progBg, 'u_isDark'), isDarkVal);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.progRender);

    const grainBasePx =
      this.preset.grainSizeBaseMm *
      this.grainSizeScale *
      this.areaScale *
      this.pxPerMm *
      this.renderDpr *
      1.26;

    gl.uniform2f(gl.getUniformLocation(this.progRender, 'u_simSize'), this.simWidthMm, this.simHeightMm);
    gl.uniform1f(gl.getUniformLocation(this.progRender, 'u_grainBasePx'), grainBasePx);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.uniform1i(gl.getUniformLocation(this.progRender, 'u_shadowTex'), 0);

    const flatPalette = new Float32Array(18);
    for (let i = 0; i < 6; i++) {
      flatPalette[i * 3] = this.preset.palette[i][0];
      flatPalette[i * 3 + 1] = this.preset.palette[i][1];
      flatPalette[i * 3 + 2] = this.preset.palette[i][2];
    }
    gl.uniform3fv(gl.getUniformLocation(this.progRender, 'u_palette'), flatPalette);
    gl.uniform3f(gl.getUniformLocation(this.progRender, 'u_lightDir'), lNorm[0], lNorm[1], lNorm[2]);
    gl.uniform1f(gl.getUniformLocation(this.progRender, 'u_specularity'), this.preset.specularity);
    gl.uniform1f(gl.getUniformLocation(this.progRender, 'u_isDark'), isDarkVal);

    gl.bindVertexArray(this.splatVAOs[activeIdx]);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  }

  private monitorPerformance(deltaMs: number): void {
    // Only adapt DPR rendering resolution on sustained frame drops - NEVER cull grains!
    if (deltaMs > 48 && this.qualityStep < 3) {
      this.slowFrameAccumMs += deltaMs;
      if (this.slowFrameAccumMs > 3500) {
        this.qualityStep += 1;
        this.slowFrameAccumMs = 0;
        this.applyQualityStep();
        this.updateDimensions();
        try {
          localStorage.setItem('beeyou_tilt_sand_quality_v2', String(this.qualityStep));
        } catch {}
        this.onQualityChange?.(
          this.qualityStep === 1 ? 'Balanced' : this.qualityStep === 2 ? 'Smooth' : 'Battery'
        );
      }
    } else {
      this.slowFrameAccumMs = Math.max(0, this.slowFrameAccumMs - deltaMs * 0.5);
    }
  }

  private startLoop(): void {
    const tick = (nowMs: number) => {
      if (this.isDestroyed) return;
      if (!this.lastFrameMs) this.lastFrameMs = nowMs;
      const rawDtMs = nowMs - this.lastFrameMs;
      this.lastFrameMs = nowMs;

      if (rawDtMs > 0 && rawDtMs < 250) {
        this.monitorPerformance(rawDtMs);
      }

      const dtSec = clamp(rawDtMs / 1000, 0.004, 0.032);
      this.pollAsyncEnergy();
      this.stepSimulation(dtSec);
      this.renderScene();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    this.isDestroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    const gl = this.gl;
    if (this.energySync) {
      gl.deleteSync(this.energySync);
      this.energySync = null;
    }
    if (this.energyPbo) {
      gl.deleteBuffer(this.energyPbo);
      this.energyPbo = null;
    }

    [
      this.rawFieldTex,
      this.smoothTempTex,
      this.fieldTex,
      this.shadowTex,
      this.energySmallTex,
      this.energy1x1Tex,
    ].forEach((t) => { if (t) gl.deleteTexture(t); });

    [
      this.rawFieldFBO,
      this.smoothTempFBO,
      this.fieldFBO,
      this.shadowFBO,
      this.energySmallFBO,
      this.energy1x1FBO,
    ].forEach((f) => { if (f) gl.deleteFramebuffer(f); });

    [
      this.posVelBuffers[0],
      this.posVelBuffers[1],
      this.stateBuffers[0],
      this.stateBuffers[1],
      this.propBuffer,
      this.quadBuf,
    ].forEach((b) => { if (b) gl.deleteBuffer(b); });

    [this.stepVAOs[0], this.stepVAOs[1], this.splatVAOs[0], this.splatVAOs[1], this.quadVAO].forEach((v) => {
      if (v) gl.deleteVertexArray(v);
    });

    [this.tfbObjects[0], this.tfbObjects[1]].forEach((tfb) => {
      if (tfb) gl.deleteTransformFeedback(tfb);
    });

    [
      this.progStep,
      this.progSplat,
      this.progSmooth,
      this.progShadow,
      this.progBg,
      this.progRender,
      this.progEnergyDown,
      this.progEnergyFinal,
    ].forEach((p) => { if (p) gl.deleteProgram(p); });
  }
}
