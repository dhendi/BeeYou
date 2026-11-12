/**
 * BeeYou Original GPU WebGL2 Tilt & Plow Sand Engine
 *
 * Implements a custom Eulerian-Lagrangian granular continuum + particle simulation
 * entirely in WebGL2 Transform Feedback + Dual Heightfield & Raymarched Shadow FBOs:
 * - Physical millimeter world scaling with earth gravity (9.81 m/s^2)
 * - Cohesive pile stacking + non-exploding XPBD density relaxation
 * - Coulomb static vs. isolated-grain friction (natural ~33-37 deg angle of repose)
 * - Finger / mouse plowing trenches & banks, pour cascade, shake scatter, & gather scoop
 * - Real-time heightfield normal lighting, ambient occlusion, raymarched shadows, and quartz glint
 * - Non-blocking async 1x1 PBO kinetic energy & wall-slam feedback for live granular audio
 */

export type TiltSandPresetId = 'beach' | 'river' | 'desert' | 'volcanic' | 'coral' | 'honey';
export type TiltSandBackdrop = 'light' | 'dark';
export type TiltSandTool = 'plow' | 'scoop' | 'pour';

export interface TiltSandPreset {
  id: TiltSandPresetId;
  name: string;
  subtitle: string;
  swatch: string;
  /** 5 mineral stops [R, G, B] normalized 0..1 */
  palette: [number, number, number][];
  pebbleRatio: number;
  pebbleBoost: number;
  staticFriction: number;
  isolatedFriction: number;
  grainSizeBaseMm: number;
  specularity: number;
  audioBrightness: number;
}

export const TILT_SAND_PRESETS: Record<TiltSandPresetId, TiltSandPreset> = {
  beach: {
    id: 'beach',
    name: 'Beach',
    subtitle: 'Sun-bleached quartz & shell',
    swatch: '#DFC99B',
    palette: [
      [0.92, 0.87, 0.76], // Warm quartz
      [0.86, 0.78, 0.61], // Sunlit silica
      [0.79, 0.68, 0.50], // Golden amber grain
      [0.96, 0.93, 0.86], // Bleached shell
      [0.39, 0.34, 0.28], // Dark hornblende fleck
    ],
    pebbleRatio: 0.035,
    pebbleBoost: 1.55,
    staticFriction: 0.66,
    isolatedFriction: 0.075,
    grainSizeBaseMm: 0.44,
    specularity: 0.55,
    audioBrightness: 1.08,
  },
  river: {
    id: 'river',
    name: 'River',
    subtitle: 'Smooth silt & slate pebbles',
    swatch: '#9B9281',
    palette: [
      [0.76, 0.72, 0.64], // Washed silt
      [0.64, 0.60, 0.53], // Feldspar stone
      [0.48, 0.46, 0.42], // Smooth slate
      [0.88, 0.85, 0.79], // Pale river quartz
      [0.52, 0.54, 0.46], // Mossy olive fleck
    ],
    pebbleRatio: 0.085,
    pebbleBoost: 1.85,
    staticFriction: 0.72,
    isolatedFriction: 0.065,
    grainSizeBaseMm: 0.48,
    specularity: 0.42,
    audioBrightness: 0.82,
  },
  desert: {
    id: 'desert',
    name: 'Desert',
    subtitle: 'Warm terracotta & ochre',
    swatch: '#D88B4E',
    palette: [
      [0.87, 0.57, 0.33], // Terracotta ochre
      [0.91, 0.68, 0.40], // Sunlit Sahara gold
      [0.74, 0.41, 0.22], // Burnt sienna
      [0.94, 0.78, 0.53], // Windblown highlight
      [0.45, 0.24, 0.14], // Iron oxide fleck
    ],
    pebbleRatio: 0.015,
    pebbleBoost: 1.35,
    staticFriction: 0.59,
    isolatedFriction: 0.085,
    grainSizeBaseMm: 0.39,
    specularity: 0.38,
    audioBrightness: 1.16,
  },
  volcanic: {
    id: 'volcanic',
    name: 'Volcanic',
    subtitle: 'Obsidian basalt & olivine',
    swatch: '#383636',
    palette: [
      [0.19, 0.19, 0.20], // Basalt grain
      [0.11, 0.11, 0.12], // Deep obsidian
      [0.32, 0.31, 0.30], // Pumice ash
      [0.42, 0.46, 0.30], // Olivine green fleck
      [0.44, 0.23, 0.17], // Garnet rust speck
    ],
    pebbleRatio: 0.045,
    pebbleBoost: 1.65,
    staticFriction: 0.75,
    isolatedFriction: 0.08,
    grainSizeBaseMm: 0.46,
    specularity: 0.68,
    audioBrightness: 0.76,
  },
  coral: {
    id: 'coral',
    name: 'Coral',
    subtitle: 'Blush shell & seafoam',
    swatch: '#EAB5AA',
    palette: [
      [0.94, 0.75, 0.70], // Coral blush
      [0.97, 0.92, 0.89], // Shell ivory
      [0.90, 0.63, 0.56], // Deep salmon rose
      [0.80, 0.89, 0.86], // Seafoam calcite
      [0.95, 0.82, 0.79], // Rose quartz shimmer
    ],
    pebbleRatio: 0.04,
    pebbleBoost: 1.5,
    staticFriction: 0.64,
    isolatedFriction: 0.075,
    grainSizeBaseMm: 0.43,
    specularity: 0.62,
    audioBrightness: 1.12,
  },
  honey: {
    id: 'honey',
    name: 'Honey',
    subtitle: 'Golden amber & beeswax',
    swatch: '#F3B43F',
    palette: [
      [0.96, 0.73, 0.25], // Wildflower gold
      [0.89, 0.57, 0.14], // Deep amber honey
      [0.98, 0.87, 0.58], // Sunlit beeswax
      [0.99, 0.95, 0.82], // Ivory pollen
      [0.62, 0.35, 0.12], // Warm cinnamon speck
    ],
    pebbleRatio: 0.03,
    pebbleBoost: 1.5,
    staticFriction: 0.63,
    isolatedFriction: 0.075,
    grainSizeBaseMm: 0.43,
    specularity: 0.7,
    audioBrightness: 1.04,
  },
};

export interface TiltSandEngineConfig {
  presetId?: TiltSandPresetId;
  backdrop?: TiltSandBackdrop;
  amountRatio?: number; // 0..1 (scales active grain count)
  grainSizeScale?: number; // 0.6..1.8
  gravityScale?: number; // 0.3..1.7
  onTelemetry?: (motionEnergy: number, wallImpact: number) => void;
  onQualityChange?: (qualityLabel: string) => void;
}

const MAX_GRAINS = 160_000;
const MIN_GRAINS = 36_000;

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

export function isWebGL2Supported(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export class TiltSandEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private isDestroyed = false;

  private useFloatField = false;
  private cssWidth = 390;
  private cssHeight = 760;
  private renderDpr = 2.0;
  private maxDprCap = 2.5;
  private simWidthMm = 75;
  private simHeightMm = 146;
  private pxPerMm = 5.2;
  private areaScale = 1.0;

  private gridW = 128;
  private gridH = 240;

  private activeGrainCount = 110_000;
  private qualityStep = 0; // 0=full, 1=dpr2, 2=dpr1.5, 3=reduced grains

  // Options
  private preset: TiltSandPreset = TILT_SAND_PRESETS.beach;
  private backdrop: TiltSandBackdrop = 'light';
  private amountRatio = 0.65;
  private grainSizeScale = 1.0;
  private gravityScale = 1.0;
  private onTelemetry?: (motionEnergy: number, wallImpact: number) => void;
  private onQualityChange?: (qualityLabel: string) => void;

  // Dynamic input forces
  private gravityNorm = { x: 0, y: -1 }; // Normalized unit gravity (0, -1 = straight down screen)
  private jerkAccelMm = { x: 0, y: 0 };
  private touchActive = false;
  private touchTool: TiltSandTool = 'plow';
  private touchPrevMm = { x: 0, y: 0 };
  private touchCurrMm = { x: 0, y: 0 };
  private touchVelMm = { x: 0, y: 0 };
  private manualPourQueue = 0;
  private stepCount = 0;

  // Ping-pong particle buffers & VAOs
  private pingPongIndex = 0;
  private posVelBuffers: [WebGLBuffer, WebGLBuffer];
  private stateBuffers: [WebGLBuffer, WebGLBuffer];
  private propBuffer: WebGLBuffer; // Static per-grain (sizeFactor, mineralSeed, crystalGlint, massWeight)
  private stepVAOs: [WebGLVertexArrayObject, WebGLVertexArrayObject];
  private tfbObjects: [WebGLTransformFeedback, WebGLTransformFeedback];
  private splatVAOs: [WebGLVertexArrayObject, WebGLVertexArrayObject];
  private quadVAO: WebGLVertexArrayObject;
  private quadBuf: WebGLBuffer;

  // Field FBOs & Textures
  private rawFieldTex!: WebGLTexture;
  private rawFieldFBO!: WebGLFramebuffer;
  private fieldTex!: WebGLTexture;
  private fieldFBO!: WebGLFramebuffer;
  private shadowTex!: WebGLTexture;
  private shadowFBO!: WebGLFramebuffer;
  private energySmallTex!: WebGLTexture;
  private energySmallFBO!: WebGLFramebuffer;
  private energy1x1Tex!: WebGLTexture;
  private energy1x1FBO!: WebGLFramebuffer;

  // Async 1x1 PBO readback for stall-free granular sound energy
  private energyPbo: WebGLBuffer | null = null;
  private energySync: WebGLSync | null = null;
  private pboPending = false;
  private lastMotionEnergy = 0;
  private lastWallImpact = 0;
  private cpuMotionDecay = 0;
  private cpuImpactDecay = 0;

  // Shader Programs
  private progStep!: WebGLProgram;
  private progSplat!: WebGLProgram;
  private progSmooth!: WebGLProgram;
  private progShadow!: WebGLProgram;
  private progBg!: WebGLProgram;
  private progRender!: WebGLProgram;
  private progEnergyDown!: WebGLProgram;
  private progEnergyFinal!: WebGLProgram;

  // Frame loop & adaptive quality monitoring
  private rafId: number | null = null;
  private lastFrameMs = 0;
  private slowFrameAccumMs = 0;
  private frameSamples: number[] = [];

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

    // Create grain particle buffers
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

    // Setup VAOs & TransformFeedback ping-pong pairs
    this.stepVAOs = [gl.createVertexArray()!, gl.createVertexArray()!];
    this.tfbObjects = [gl.createTransformFeedback()!, gl.createTransformFeedback()!];
    this.splatVAOs = [gl.createVertexArray()!, gl.createVertexArray()!];

    for (let i = 0; i < 2; i++) {
      // Physics step input VAO reads buffer [i]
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

      // Transform feedback [i] writes into buffer [1 - i] (note: indexed by source i!)
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tfbObjects[i]);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, this.posVelBuffers[1 - i]);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, this.stateBuffers[1 - i]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);

      // Splat & Render VAO reads buffer [i]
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

    // PBO for stall-free energy telemetry
    this.energyPbo = gl.createBuffer();
    if (this.energyPbo) {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.energyPbo);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, 16, gl.STREAM_READ);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    }

    this.allocFramebuffers();
    this.populateGrains('cascade');
    this.startLoop();
  }

  private restoreAdaptiveQuality(): void {
    try {
      const saved = localStorage.getItem('beeyou_tilt_sand_quality');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!Number.isNaN(parsed) && parsed > 0) {
          // One step more optimistic than last session
          this.qualityStep = Math.max(0, parsed - 1);
        }
      }
    } catch {}
    this.applyQualityStep();
  }

  private applyQualityStep(): void {
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    let dprCap = 2.5;
    let grainCap = MAX_GRAINS;
    if (this.qualityStep === 1) {
      dprCap = 2.0;
    } else if (this.qualityStep === 2) {
      dprCap = 1.5;
      grainCap = 120_000;
    } else if (this.qualityStep >= 3) {
      dprCap = 1.25;
      grainCap = 82_000;
    }
    this.maxDprCap = dprCap;
    this.renderDpr = Math.min(rawDpr, dprCap);
    const scaledMax = Math.min(MAX_GRAINS, grainCap);
    const minCount = Math.min(MIN_GRAINS, scaledMax * 0.4);
    this.activeGrainCount = Math.floor(minCount + this.amountRatio * (scaledMax - minCount));
  }

  private detectFloatFieldSupport(): void {
    const gl = this.gl;
    const extFloat = gl.getExtension('EXT_color_buffer_float');
    const extHalf = gl.getExtension('EXT_color_buffer_half_float');
    const extLinear = gl.getExtension('OES_texture_float_linear');
    void extLinear;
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

    // Physical millimeter dimensions calibrated for both handheld phones and large monitors
    const shortCss = Math.min(this.cssWidth, this.cssHeight);
    const shortMm = clamp(shortCss / 5.2, 74, 128);
    this.pxPerMm = shortCss / shortMm;
    this.simWidthMm = this.cssWidth / this.pxPerMm;
    this.simHeightMm = this.cssHeight / this.pxPerMm;
    this.areaScale = clamp(Math.sqrt((this.simWidthMm * this.simHeightMm) / 13500), 0.9, 1.48);

    // Sim density grid (~1.4 cells per mm)
    this.gridW = clamp(Math.round(this.simWidthMm * 1.45), 96, 256);
    this.gridH = clamp(Math.round(this.simHeightMm * 1.45), 96, 256);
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
    const oldTexs = [this.rawFieldTex, this.fieldTex, this.shadowTex, this.energySmallTex, this.energy1x1Tex];
    const oldFbos = [this.rawFieldFBO, this.fieldFBO, this.shadowFBO, this.energySmallFBO, this.energy1x1FBO];
    oldTexs.forEach((t) => { if (t) gl.deleteTexture(t); });
    oldFbos.forEach((f) => { if (f) gl.deleteFramebuffer(f); });

    this.rawFieldTex = this.createTexture(this.gridW, this.gridH, this.useFloatField);
    this.rawFieldFBO = this.createFBO(this.rawFieldTex);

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
      : `#define FIELD_NORM 14.0\n#define HAS_FLOAT_FIELD 0\n`;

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

    // 1. Physics Step Transform Feedback Vertex Shader
    const vsStep = `#version 300 es
precision highp float;
${fieldHeader}
layout(location = 0) in vec4 a_posVel; // (pxMm, pyMm, vx, vy)
layout(location = 1) in vec4 a_state;  // (restTime, activeSeed, temp, impactEnergy)
layout(location = 2) in vec4 a_props;  // (sizeNorm, mineralSeed, crystalSpec, pebbleFlag)

uniform sampler2D u_fieldTex;
uniform vec2 u_simSize;
uniform vec2 u_gravityMm;      // Gravity acceleration in mm/s^2
uniform vec2 u_shakeMm;        // Linear jerk / shake impulse in mm/s^2
uniform vec2 u_gridTexel;      // 1.0 / vec2(gridW, gridH)
uniform float u_dt;
uniform float u_staticFriction;
uniform float u_isolatedFriction;
uniform float u_time;
uniform float u_pourActive;    // >0 triggers top pour stream for fraction of grains
uniform float u_touchActive;
uniform float u_touchMode;     // 0=plow, 1=scoop/gather, 2=pour-fountain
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

  // Clamp coordinates cleanly if viewport resized
  float margin = 0.45 * a_props.x;
  pos = clamp(pos, vec2(margin), u_simSize - vec2(margin));

  // Finger / Mouse interaction
  if (u_touchActive > 0.5) {
    vec2 seg = u_touchCurr - u_touchPrev;
    float segLenSq = dot(seg, seg);
    float proj = segLenSq > 1e-5 ? clamp(dot(pos - u_touchPrev, seg) / segLenSq, 0.0, 1.0) : 0.0;
    vec2 closest = u_touchPrev + seg * proj;
    vec2 diff = pos - closest;
    float dist = length(diff);

    if (u_touchMode < 0.5) {
      // PLOW: Carve deep channels & push sand banks laterally + forward
      if (dist < u_plowRadiusMm) {
        float normDist = dist / u_plowRadiusMm;
        float falloff = (1.0 - normDist);
        falloff = falloff * falloff;
        vec2 pushDir = dist > 0.05 ? (diff / dist) : normalize(vec2(cos(seed * 6.283), sin(seed * 6.283)));
        // Radial displacement out of finger path + sweep along finger velocity
        pos += pushDir * (u_plowRadiusMm * 0.28 * falloff);
        vel += pushDir * (380.0 * falloff) + u_touchVel * (0.48 * falloff);
        restFlag = 0.0;
      }
    } else if (u_touchMode < 1.5) {
      // SCOOP / GATHER: Gently draw surrounding sand together into a sculpted mound
      float scoopR = u_plowRadiusMm * 1.9;
      if (dist < scoopR && dist > 1.5) {
        float pull = (1.0 - dist / scoopR);
        vec2 inDir = -diff / dist;
        vel += inDir * (640.0 * pull * u_dt * 60.0) + u_touchVel * (0.22 * pull);
        restFlag = 0.0;
      }
    } else {
      // POUR FOUNTAIN: Fountain grains outward & upward from finger cursor
      float fR = u_plowRadiusMm * 1.65;
      if (dist < fR) {
        float strength = 1.0 - dist / fR;
        float angle = (hash12(pos + vec2(u_time, seed)) - 0.5) * 2.2;
        vec2 ejectDir = normalize(vec2(-u_gravityMm.x, -u_gravityMm.y) + vec2(sin(angle), cos(angle)) * 0.8);
        vel += ejectDir * (580.0 * strength);
        restFlag = 0.0;
      }
    }
  }

  // Sample smoothed density & continuum field
  vec2 uv = clamp(pos / u_simSize, vec2(0.002), vec2(0.998));
  vec4 centerField = texture(u_fieldTex, uv) * FIELD_NORM;
  float rho = centerField.r;

  float rhoR = texture(u_fieldTex, clamp(uv + vec2(u_gridTexel.x, 0.0), vec2(0.0), vec2(1.0))).r * FIELD_NORM;
  float rhoL = texture(u_fieldTex, clamp(uv - vec2(u_gridTexel.x, 0.0), vec2(0.0), vec2(1.0))).r * FIELD_NORM;
  float rhoU = texture(u_fieldTex, clamp(uv + vec2(0.0, u_gridTexel.y), vec2(0.0), vec2(1.0))).r * FIELD_NORM;
  float rhoD = texture(u_fieldTex, clamp(uv - vec2(0.0, u_gridTexel.y), vec2(0.0), vec2(1.0))).r * FIELD_NORM;

  vec2 cellSizeMm = u_simSize * u_gridTexel;
  vec2 gradRho = vec2((rhoR - rhoL) / (2.0 * cellSizeMm.x), (rhoU - rhoD) / (2.0 * cellSizeMm.y));

  // Gravity & shake acceleration
  vec2 totalAccel = u_gravityMm + u_shakeMm;
  // Slightly heavier pebbles settle quicker through fine dust
  float massFactor = mix(1.0, 1.12, pebble);
  vel += totalAccel * massFactor * u_dt;

  // Bounded organic position relaxation to maintain deep dunes with zero grid banding
  float packThreshold = 0.98;
  if (rho > packThreshold) {
    float over = rho - packThreshold;
    float gradLen = length(gradRho);
    vec2 dither = vec2(hash12(pos + vec2(seed, 1.7)) - 0.5, hash12(pos.yx + vec2(seed * 2.3, 4.1)) - 0.5) * 0.26;
    vec2 pushDir = gradLen > 1e-4
      ? normalize(-gradRho / gradLen + dither)
      : normalize(vec2(cos(seed * 25.13 + u_time), sin(seed * 25.13 + u_time)) + dither);

    float maxRelaxStep = min(cellSizeMm.x, cellSizeMm.y) * 0.38;
    float relaxMag = min(maxRelaxStep, over * 0.24);
    pos += pushDir * relaxMag;

    // Inelastic pressure feedback opposes compression velocity along normal
    float vn = dot(vel, pushDir);
    if (vn < 0.0) {
      vel -= pushDir * (vn * 0.86);
    }
    vel += pushDir * (min(160.0, over * 150.0) * u_dt * 14.0);
  }

  // Continuum momentum coupling when float grid available (calms deep interiors)
  #if HAS_FLOAT_FIELD
  if (rho > 0.38) {
    vec2 gridVel = centerField.gb / max(rho, 0.05);
    float coupling = clamp((rho - 0.38) * 0.38, 0.0, 0.28);
    vel = mix(vel, gridVel, coupling);
  }
  #endif

  // Coulomb Angle-of-Repose Static & Kinetic Friction
  float gravMag = max(length(u_gravityMm), 100.0);
  // Support pressure scales smoothly with grain packing density
  float support = clamp(rho * 1.12, 0.0, 2.2);
  float grainFricVar = mix(0.88, 1.14, fract(seed * 7.31));
  float effectiveMu = rho > 0.34
    ? mix(u_isolatedFriction, u_staticFriction * grainFricVar, smoothstep(0.34, 0.85, rho))
    : u_isolatedFriction * grainFricVar;

  float fricDecel = effectiveMu * max(0.35, support) * gravMag * u_dt;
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

  // Gentle air drag & maximum terminal speed clamp
  vel *= exp(-0.9 * u_dt);
  float maxSpeed = 1650.0;
  float curSpd = length(vel);
  if (curSpd > maxSpeed) {
    vel *= maxSpeed / curSpd;
  }

  // Integrate position
  pos += vel * u_dt;

  // Rigid Glass Tray Frame Collisions
  float minX = margin;
  float maxX = u_simSize.x - margin;
  float minY = margin;
  float maxY = u_simSize.y - margin;
  float bounce = mix(0.14, 0.28, pebble);

  if (pos.x < minX) {
    if (vel.x < -120.0) impact = max(impact, clamp((-vel.x - 120.0) / 650.0, 0.0, 1.0));
    pos.x = minX;
    vel.x = abs(vel.x) * bounce;
    vel.y *= 0.88;
  } else if (pos.x > maxX) {
    if (vel.x > 120.0) impact = max(impact, clamp((vel.x - 120.0) / 650.0, 0.0, 1.0));
    pos.x = maxX;
    vel.x = -abs(vel.x) * bounce;
    vel.y *= 0.88;
  }

  if (pos.y < minY) {
    if (vel.y < -120.0) impact = max(impact, clamp((-vel.y - 120.0) / 650.0, 0.0, 1.0));
    pos.y = minY;
    vel.y = abs(vel.y) * bounce;
    vel.x *= 0.88;
  } else if (pos.y > maxY) {
    if (vel.y > 120.0) impact = max(impact, clamp((vel.y - 120.0) / 650.0, 0.0, 1.0));
    pos.y = maxY;
    vel.y = -abs(vel.y) * bounce;
    vel.x *= 0.88;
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
  gl_PointSize = u_splatSizePx * clamp(a_props.x, 0.7, 1.6);
  v_vel = a_posVel.zw;
  v_mass = a_props.z * u_grainMassScale; // Calibrated volume scaled cleanly by grain size slider
  v_energy = clamp(a_state.y / 380.0, 0.0, 1.0);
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
  float w = v_mass * kernel * 1.45;
  #if HAS_FLOAT_FIELD
  outColor = vec4(w, w * v_vel.x, w * v_vel.y, (v_energy * 0.08 + v_impact * 0.45));
  #else
  outColor = vec4(w / FIELD_NORM, v_impact * 0.25, 0.0, v_energy * 0.04);
  #endif
}`;

    // 3. Field 3x3 Smoothing Filter Shader
    const fsSmooth = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_rawTex;
uniform vec2 u_texel;
out vec4 outColor;

void main() {
  vec4 c = texture(u_rawTex, v_uv) * 4.0;
  c += texture(u_rawTex, v_uv + vec2(u_texel.x, 0.0)) * 2.0;
  c += texture(u_rawTex, v_uv - vec2(u_texel.x, 0.0)) * 2.0;
  c += texture(u_rawTex, v_uv + vec2(0.0, u_texel.y)) * 2.0;
  c += texture(u_rawTex, v_uv - vec2(0.0, u_texel.y)) * 2.0;
  c += texture(u_rawTex, v_uv + vec2(u_texel.x, u_texel.y));
  c += texture(u_rawTex, v_uv + vec2(-u_texel.x, u_texel.y));
  c += texture(u_rawTex, v_uv + vec2(u_texel.x, -u_texel.y));
  c += texture(u_rawTex, v_uv + vec2(-u_texel.x, -u_texel.y));
  outColor = c / 16.0;
}`;

    // 4. Heightfield Normal, Raymarched Dune Shadow & Ambient Occlusion Pass
    const fsShadow = `#version 300 es
precision highp float;
${fieldHeader}
in vec2 v_uv;
uniform sampler2D u_fieldTex;
uniform vec2 u_texel;
uniform vec2 u_lightDir2D;

out vec4 outColor;

float sampleHeight(vec2 uv) {
  float r = texture(u_fieldTex, clamp(uv, vec2(0.0), vec2(1.0))).r * FIELD_NORM;
  return pow(clamp(r * 0.72, 0.0, 2.2), 0.75);
}

void main() {
  float h = sampleHeight(v_uv);
  float hR = sampleHeight(v_uv + vec2(u_texel.x * 1.4, 0.0));
  float hL = sampleHeight(v_uv - vec2(u_texel.x * 1.4, 0.0));
  float hU = sampleHeight(v_uv + vec2(0.0, u_texel.y * 1.4));
  float hD = sampleHeight(v_uv - vec2(0.0, u_texel.y * 1.4));

  float nx = (hL - hR) * 2.8;
  float ny = (hD - hU) * 2.8;
  vec3 normal = normalize(vec3(nx, ny, 1.0));

  // Screen-space short heightfield shadow raymarch along directional light
  float shadowAcc = 0.0;
  vec2 stepUv = normalize(u_lightDir2D + vec2(0.0001)) * max(u_texel.x, u_texel.y) * 2.4;
  for (int i = 1; i <= 7; i++) {
    float fi = float(i);
    float hSample = sampleHeight(v_uv + stepUv * fi);
    float rayH = h + fi * 0.095;
    shadowAcc = max(shadowAcc, smoothstep(0.0, 0.25, hSample - rayH));
  }
  float shadow = clamp(1.0 - shadowAcc * 0.72, 0.26, 1.0);

  // Ambient occlusion around dense ridges & carved troughs
  float avgNbr = (
    sampleHeight(v_uv + vec2(u_texel.x * 3.0, 0.0)) +
    sampleHeight(v_uv - vec2(u_texel.x * 3.0, 0.0)) +
    sampleHeight(v_uv + vec2(0.0, u_texel.y * 3.0)) +
    sampleHeight(v_uv - vec2(0.0, u_texel.y * 3.0))
  ) * 0.25;
  float cavity = max(0.0, avgNbr - h);
  float ao = clamp(1.0 - cavity * 0.85, 0.45, 1.0);

  outColor = vec4(normal.x * 0.5 + 0.5, normal.y * 0.5 + 0.5, shadow, ao);
}`;

    // 5. Glass Backdrop & Contact Shadows Pass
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

  vec3 lightBg = mix(vec3(0.968, 0.949, 0.914), vec3(0.905, 0.875, 0.824), smoothstep(0.05, 0.65, vig));
  vec3 darkBg = mix(vec3(0.115, 0.108, 0.102), vec3(0.058, 0.054, 0.051), smoothstep(0.05, 0.65, vig));
  vec3 baseCol = mix(lightBg, darkBg, u_isDark);

  // Micro matte glass texture (imperceptible paper grain)
  float micro = (hash12(gl_FragCoord.xy) - 0.5) * 0.012;
  baseCol += micro;

  // Cast shadow onto bare glass from adjacent tall sand ridges
  vec4 sh = texture(u_shadowTex, v_uv);
  float rho = texture(u_fieldTex, v_uv).r * FIELD_NORM;
  float exposedShadow = mix(1.0, sh.b * sh.a, 0.42);
  baseCol *= mix(exposedShadow, 1.0, smoothstep(0.05, 0.25, rho));

  outColor = vec4(baseCol, 1.0);
}`;

    // 6. Photorealistic Faceted Sand Grain Renderer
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
  gl_PointSize = clamp(u_grainBasePx * a_props.x, 1.8, 12.0);
  v_props = a_props;
  v_speed = clamp(a_state.y / 450.0, 0.0, 1.0);
}`;

    const fsRender = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec4 v_props;
in float v_speed;

uniform sampler2D u_shadowTex;
uniform vec3 u_palette[5];
uniform vec3 u_lightDir;
uniform float u_specularity;
uniform float u_isDark;

out vec4 outColor;

vec3 pickMineralColor(float seed) {
  float t = fract(seed * 3.17);
  if (t < 0.28) return mix(u_palette[0], u_palette[1], t / 0.28);
  if (t < 0.58) return mix(u_palette[1], u_palette[2], (t - 0.28) / 0.30);
  if (t < 0.84) return mix(u_palette[2], u_palette[3], (t - 0.58) / 0.26);
  if (t < 0.94) return u_palette[3];
  return u_palette[4];
}

void main() {
  float seed = v_props.y;
  float specChance = fract(seed * 73.137);
  float pebble = v_props.w;

  // Rotated faceted / elliptical grain SDF
  vec2 p = gl_PointCoord - 0.5;
  float ang = seed * 6.283185;
  float cs = cos(ang);
  float sn = sin(ang);
  vec2 rp = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
  float aspect = mix(1.08, 1.38, fract(seed * 13.7));
  rp.x *= aspect;
  float dist = length(rp);

  float radius = mix(0.45, 0.48, pebble);
  float alpha = 1.0 - smoothstep(radius - 0.11, radius, dist);
  if (alpha < 0.03) discard;

  // Macro pile normal, shadow & AO from heightfield
  vec4 sh = texture(u_shadowTex, clamp(v_uv, vec2(0.0), vec2(1.0)));
  vec2 macroN = (sh.rg - 0.5) * 2.0;
  float shadow = sh.b;
  float ao = sh.a;

  // Combine macro slope normal with individual 3D convex grain micro-normal
  float grainZ = sqrt(max(0.04, 0.26 - dist * dist));
  vec3 microN = normalize(vec3(p.x * 1.45, -p.y * 1.45, grainZ));
  vec3 macroNormal = normalize(vec3(macroN * 0.95, 1.0));
  vec3 N = normalize(mix(microN, macroNormal, 0.42));

  vec3 L = normalize(u_lightDir);
  float diff = clamp(dot(N, L), 0.0, 1.0);

  // Subtle tonal warmth variation per grain
  vec3 albedo = pickMineralColor(seed);
  albedo *= mix(0.90, 1.10, fract(seed * 19.31));

  // Ambient + Directional Diffuse * Shadow * AO
  float ambientLevel = mix(0.46, 0.36, u_isDark);
  vec3 skyFill = mix(vec3(0.96, 0.95, 0.93), vec3(0.75, 0.78, 0.84), u_isDark) * ambientLevel * ao;
  vec3 sunKey = vec3(1.02, 0.98, 0.92) * diff * shadow * 0.76;

  // Pinpoint crystalline quartz / mica sparkle when oriented toward light + camera
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 42.0);
  float isGlintGrain = step(0.86, specChance);
  float glint = spec * isGlintGrain * u_specularity * shadow * (0.8 + 0.5 * v_speed);

  vec3 litColor = albedo * (skyFill + sunKey) + vec3(1.0, 0.98, 0.92) * glint;
  outColor = vec4(litColor, alpha);
}`;

    // 7. Energy Telemetry Downsample Passes (8x8 then 1x1)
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

  public populateGrains(pattern: 'cascade' | 'dunes' = 'cascade'): void {
    const gl = this.gl;
    const posVel = new Float32Array(MAX_GRAINS * 4);
    const state = new Float32Array(MAX_GRAINS * 4);
    const props = new Float32Array(MAX_GRAINS * 4);

    const w = this.simWidthMm;
    const h = this.simHeightMm;
    const preset = this.preset;

    // Base area-calibrated mass per particle so dunes fill ~42% of any viewport naturally
    const cellArea = (w * h) / (this.gridW * this.gridH);
    const footprint = 0.048 * this.areaScale * this.areaScale;
    const calibratedMass = clamp(footprint / Math.max(0.08, cellArea), 0.025, 0.28);

    for (let i = 0; i < MAX_GRAINS; i++) {
      const i4 = i * 4;
      const r1 = Math.random();
      const r2 = Math.random();
      const r3 = Math.random();
      const r4 = Math.random();

      if (pattern === 'cascade') {
        // Organic central cascade funnel + contoured dune base leaving sunlit glass overhead
        const band = i % 3;
        if (band === 0) {
          posVel[i4] = w * (0.24 + 0.52 * r1);
          posVel[i4 + 1] = h * (0.28 + 0.52 * r2);
        } else {
          const wave = Math.sin(r1 * Math.PI * 2.5) * 0.06;
          posVel[i4] = w * (0.03 + 0.94 * r1);
          posVel[i4 + 1] = h * (0.03 + (0.34 + wave) * r2);
        }
        posVel[i4 + 2] = (r3 - 0.5) * 35;
        posVel[i4 + 3] = -r4 * 50;
      } else {
        const wave = Math.sin(r1 * Math.PI * 3.0) * 0.06;
        posVel[i4] = w * (0.03 + 0.94 * r1);
        posVel[i4 + 1] = h * (0.03 + (0.32 + wave) * r2);
        posVel[i4 + 2] = 0;
        posVel[i4 + 3] = 0;
      }

      const isPebble = r3 < preset.pebbleRatio ? 1.0 : 0.0;
      const sizeVar = isPebble ? preset.pebbleBoost * (0.9 + 0.35 * r4) : 0.74 + 0.56 * r4;
      const mineralSeed = Math.random();

      state[i4] = 0.0;
      state[i4 + 1] = 20.0;
      state[i4 + 2] = r1;
      state[i4 + 3] = 0.0;

      props[i4] = sizeVar;
      props[i4 + 1] = mineralSeed;
      props[i4 + 2] = calibratedMass * Math.pow(sizeVar, 1.25);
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

  public setGrainSizeScale(scale: number): void {
    this.grainSizeScale = clamp(scale, 0.6, 1.8);
  }

  public setGravityScale(scale: number): void {
    this.gravityScale = clamp(scale, 0.25, 1.75);
  }

  public setTool(tool: TiltSandTool): void {
    this.touchTool = tool;
  }

  public setGravityDirection(gx: number, gy: number): void {
    // Expects screen-oriented unit/g vector where (0, -1) is downward
    const len = Math.hypot(gx, gy);
    if (len > 1e-4) {
      const capped = Math.min(len, 1.5);
      this.gravityNorm.x = (gx / len) * capped;
      this.gravityNorm.y = (gy / len) * capped;
    } else {
      this.gravityNorm.x = 0;
      this.gravityNorm.y = 0;
    }
  }

  public addShakeImpulse(axMm: number, ayMm: number): void {
    this.jerkAccelMm.x = clamp(this.jerkAccelMm.x + axMm, -28000, 28000);
    this.jerkAccelMm.y = clamp(this.jerkAccelMm.y + ayMm, -28000, 28000);
    this.cpuMotionDecay = Math.min(1.0, this.cpuMotionDecay + 0.55);
  }

  public triggerShakeBurst(): void {
    const angle = Math.random() * Math.PI * 2;
    this.jerkAccelMm.x += Math.cos(angle) * 22000;
    this.jerkAccelMm.y += Math.abs(Math.sin(angle)) * 22000 + 14000;
    this.cpuMotionDecay = 0.9;
    this.cpuImpactDecay = 0.55;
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
    this.cpuMotionDecay = Math.max(this.cpuMotionDecay, 0.25);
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
    this.touchVelMm.x = clamp(dx * 55.0, -1400, 1400);
    this.touchVelMm.y = clamp(dy * 55.0, -1400, 1400);

    const speed = Math.hypot(dx, dy);
    if (speed > 0.2) {
      this.cpuMotionDecay = Math.min(1.0, Math.max(this.cpuMotionDecay, clamp(speed / 9.0, 0.15, 0.85)));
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
        this.populateGrains('dunes');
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

        // Energy channel from downsampled 1x1 FBO (normalized motion in A)
        const gpuMotion = this.useFloatField
          ? clamp((out[3] / 255) * 4.5, 0, 1)
          : clamp((out[3] / 255) * 7.5, 0, 1);

        // Sudden deceleration spike from sand wave slamming wall or jerk burst
        const accelImpact = Math.max(0, (this.lastMotionEnergy - gpuMotion) * 1.8);
        this.lastMotionEnergy = Math.max(gpuMotion, this.cpuMotionDecay * 0.45);
        this.lastWallImpact = Math.max(accelImpact > 0.25 ? accelImpact : 0, this.cpuImpactDecay);
        this.onTelemetry?.(this.lastMotionEnergy, this.lastWallImpact);
        return;
      }
    }

    // Fallback or pending frame: keep telemetry smooth from CPU motion estimate
    if (!this.energyPbo) {
      this.lastMotionEnergy = this.cpuMotionDecay * 0.7;
      this.lastWallImpact = this.cpuImpactDecay;
      this.onTelemetry?.(this.lastMotionEnergy, this.lastWallImpact);
    }
  }

  private stepSimulation(dt: number): void {
    const gl = this.gl;
    const substeps = dt > 0.022 ? 3 : 2;
    const dtSub = clamp(dt / substeps, 0.004, 0.01);
    const count = this.activeGrainCount;

    const gX = this.gravityNorm.x * 9810.0 * this.gravityScale;
    const gY = this.gravityNorm.y * 9810.0 * this.gravityScale;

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
      gl.uniform1f(gl.getUniformLocation(this.progSplat, 'u_splatSizePx'), 2.35 * this.grainSizeScale);
      gl.uniform1f(gl.getUniformLocation(this.progSplat, 'u_grainMassScale'), Math.pow(this.grainSizeScale, 1.32));
      gl.bindVertexArray(this.splatVAOs[srcIdx]);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);

      // 1B. Smooth grid field into fieldFBO
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fieldFBO);
      gl.viewport(0, 0, this.gridW, this.gridH);
      gl.useProgram(this.progSmooth);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.rawFieldTex);
      gl.uniform1i(gl.getUniformLocation(this.progSmooth, 'u_rawTex'), 0);
      gl.uniform2f(gl.getUniformLocation(this.progSmooth, 'u_texel'), 1 / this.gridW, 1 / this.gridH);
      gl.bindVertexArray(this.quadVAO);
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
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_gravityMm'), gX, gY);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_shakeMm'), this.jerkAccelMm.x, this.jerkAccelMm.y);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_gridTexel'), 1 / this.gridW, 1 / this.gridH);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_dt'), dtSub);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_staticFriction'), this.preset.staticFriction);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_isolatedFriction'), this.preset.isolatedFriction);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_time'), this.stepCount * 0.016);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_pourActive'), this.manualPourQueue);

      const modeNum = this.touchTool === 'scoop' ? 1.0 : this.touchTool === 'pour' ? 2.0 : 0.0;
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_touchActive'), this.touchActive ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_touchMode'), modeNum);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_touchPrev'), this.touchPrevMm.x, this.touchPrevMm.y);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_touchCurr'), this.touchCurrMm.x, this.touchCurrMm.y);
      gl.uniform2f(gl.getUniformLocation(this.progStep, 'u_touchVel'), this.touchVelMm.x, this.touchVelMm.y);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'u_plowRadiusMm'), 8.2 * this.areaScale);

      gl.bindVertexArray(this.stepVAOs[srcIdx]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tfbObjects[srcIdx]);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.endTransformFeedback();
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      gl.bindVertexArray(null);
      gl.disable(gl.RASTERIZER_DISCARD);

      // Update touchPrev toward touchCurr once consumed
      this.touchPrevMm.x = this.touchCurrMm.x;
      this.touchPrevMm.y = this.touchCurrMm.y;
      this.pingPongIndex = dstIdx;
      this.stepCount++;
    }

    // Decay transient CPU impulse states cleanly
    this.jerkAccelMm.x *= 0.72;
    this.jerkAccelMm.y *= 0.72;
    this.cpuMotionDecay *= 0.86;
    this.cpuImpactDecay *= 0.65;
    this.manualPourQueue = Math.max(0, this.manualPourQueue - dt);

    // Every 2 frames trigger non-blocking GPU energy downsample + PBO read
    if (this.energyPbo && !this.pboPending && (this.stepCount % 2 === 0)) {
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

    // Directional light shifts dynamically opposite gravity tilt for crisp physical highlights
    const lx = clamp(-this.gravityNorm.x * 0.42 + 0.34, -0.8, 0.8);
    const ly = clamp(-this.gravityNorm.y * 0.42 + 0.46, -0.8, 0.9);
    const lz = 0.88;
    const lLen = Math.hypot(lx, ly, lz);
    const lNorm = [lx / lLen, ly / lLen, lz / lLen];

    // 1. Heightfield shadow & normal map pass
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

    // 2. Render Glass Surface & Contact Shadows to main screen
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

    // 3. Render Lit & Shadowed Mineral Sand Grains
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.progRender);

    const grainBasePx =
      this.preset.grainSizeBaseMm *
      this.grainSizeScale *
      this.areaScale *
      this.pxPerMm *
      this.renderDpr *
      1.18;

    gl.uniform2f(gl.getUniformLocation(this.progRender, 'u_simSize'), this.simWidthMm, this.simHeightMm);
    gl.uniform1f(gl.getUniformLocation(this.progRender, 'u_grainBasePx'), grainBasePx);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.uniform1i(gl.getUniformLocation(this.progRender, 'u_shadowTex'), 0);

    const flatPalette = new Float32Array(15);
    for (let i = 0; i < 5; i++) {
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
    this.frameSamples.push(deltaMs);
    if (this.frameSamples.length > 45) this.frameSamples.shift();

    // Only step down on genuine slow frames (< ~24fps sustained), not 30fps battery-saver locks
    if (deltaMs > 42 && this.qualityStep < 3) {
      this.slowFrameAccumMs += deltaMs;
      if (this.slowFrameAccumMs > 2200) {
        this.qualityStep += 1;
        this.slowFrameAccumMs = 0;
        this.applyQualityStep();
        this.updateDimensions();
        try {
          localStorage.setItem('beeyou_tilt_sand_quality', String(this.qualityStep));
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
      this.fieldTex,
      this.shadowTex,
      this.energySmallTex,
      this.energy1x1Tex,
    ].forEach((t) => { if (t) gl.deleteTexture(t); });

    [
      this.rawFieldFBO,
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

    [
      this.stepVAOs[0],
      this.stepVAOs[1],
      this.splatVAOs[0],
      this.splatVAOs[1],
      this.quadVAO,
    ].forEach((v) => { if (v) gl.deleteVertexArray(v); });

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
