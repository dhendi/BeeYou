import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Palette, Sparkles, RotateCcw, Droplets } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

type SlimePalette = 'galaxy' | 'gold' | 'matcha' | 'rainbow';

interface PaletteConfig {
  name: string;
  colors: [number, number, number][]; // RGB values (0-1)
  dotColor: string;
  glow: string;
}

const PALETTES: Record<SlimePalette, PaletteConfig> = {
  galaxy: {
    name: 'Neon Galaxy',
    colors: [
      [0.6, 0.1, 0.9],
      [0.1, 0.6, 1.0],
      [0.9, 0.2, 0.6],
      [0.3, 0.8, 1.0],
    ],
    dotColor: 'bg-fuchsia-500',
    glow: 'rgba(217, 70, 239, 0.4)',
  },
  gold: {
    name: 'Liquid Gold',
    colors: [
      [1.0, 0.7, 0.1],
      [1.0, 0.4, 0.1],
      [0.9, 0.8, 0.3],
      [1.0, 0.2, 0.3],
    ],
    dotColor: 'bg-amber-400',
    glow: 'rgba(251, 191, 36, 0.4)',
  },
  matcha: {
    name: 'Matcha Gel',
    colors: [
      [0.2, 0.8, 0.4],
      [0.1, 0.6, 0.7],
      [0.5, 0.9, 0.3],
      [0.2, 0.7, 0.5],
    ],
    dotColor: 'bg-emerald-400',
    glow: 'rgba(52, 211, 153, 0.4)',
  },
  rainbow: {
    name: 'Rainbow Pearl',
    colors: [
      [1.0, 0.2, 0.3],
      [1.0, 0.7, 0.1],
      [0.2, 0.8, 0.3],
      [0.1, 0.6, 1.0],
      [0.8, 0.2, 0.9],
    ],
    dotColor: 'bg-sky-400',
    glow: 'rgba(56, 189, 248, 0.4)',
  },
};

export const SquishySlimeToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [palette, setPalette] = useState<SlimePalette>('galaxy');
  const [splatCount, setSplatCount] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const currentPalette = PALETTES[palette];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Initialize WebGL context
    const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return;

    // Helper to compile shader
    const compileShader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };

    // Helper to create program
    const createProgram = (vsSource: string, fsSource: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSource));
      gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSource));
      gl.linkProgram(p);
      return p;
    };

    // Full-screen Quad Vertex Shader
    const baseVS = `
      precision mediump float;
      attribute vec2 aPosition;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform vec2 texelSize;
      void main () {
        vUv = aPosition * 0.5 + 0.5;
        vL = vUv - vec2(texelSize.x, 0.0);
        vR = vUv + vec2(texelSize.x, 0.0);
        vT = vUv + vec2(0.0, texelSize.y);
        vB = vUv - vec2(0.0, texelSize.y);
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;

    // Splat Fragment Shader (adds dye color and velocity impulse at pointer)
    const splatFS = `
      precision mediump float;
      varying vec2 vUv;
      uniform sampler2D uTarget;
      uniform float aspectRatio;
      uniform vec3 color;
      uniform vec2 point;
      uniform float radius;
      void main () {
        vec2 p = vUv - point.xy;
        p.x *= aspectRatio;
        vec3 splat = exp(-dot(p, p) / radius) * color;
        vec3 base = texture2D(uTarget, vUv).xyz;
        gl_FragColor = vec4(base + splat, 1.0);
      }
    `;

    // Advection Fragment Shader (moves dye and velocity along vector field)
    const advectionFS = `
      precision mediump float;
      varying vec2 vUv;
      uniform sampler2D uVelocity;
      uniform sampler2D uSource;
      uniform vec2 texelSize;
      uniform float dt;
      uniform float dissipation;
      void main () {
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        gl_FragColor = dissipation * texture2D(uSource, coord);
        gl_FragColor.a = 1.0;
      }
    `;

    // Curl (Vorticity) Shader (detects fluid swirls)
    const curlFS = `
      precision mediump float;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uVelocity, vL).y;
        float R = texture2D(uVelocity, vR).y;
        float T = texture2D(uVelocity, vT).x;
        float B = texture2D(uVelocity, vB).x;
        float vorticity = R - L - T + B;
        gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
      }
    `;

    // Vorticity confinement force shader (re-injects swirls back into velocity)
    const vorticityFS = `
      precision mediump float;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uVelocity;
      uniform sampler2D uCurl;
      uniform float curl;
      uniform float dt;
      void main () {
        float L = texture2D(uCurl, vL).x;
        float R = texture2D(uCurl, vR).x;
        float T = texture2D(uCurl, vT).x;
        float B = texture2D(uCurl, vB).x;
        float C = texture2D(uCurl, vUv).x;
        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001;
        force *= curl * C;
        force.y *= -1.0;
        vec2 vel = texture2D(uVelocity, vUv).xy;
        gl_FragColor = vec4(vel + force * dt, 0.0, 1.0);
      }
    `;

    // Divergence Shader
    const divergenceFS = `
      precision mediump float;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uVelocity, vL).x;
        float R = texture2D(uVelocity, vR).x;
        float T = texture2D(uVelocity, vT).y;
        float B = texture2D(uVelocity, vB).y;
        float div = 0.5 * (R - L + T - B);
        gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
      }
    `;

    // Pressure Poisson solver (Jacobi relaxation)
    const pressureFS = `
      precision mediump float;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uPressure;
      uniform sampler2D uDivergence;
      void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = (L + R + T + B - divergence) * 0.25;
        gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
      }
    `;

    // Gradient Subtraction Shader (makes velocity field incompressible)
    const gradientSubtractFS = `
      precision mediump float;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uPressure;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity.xy -= vec2(R - L, T - B);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `;

    // Display Render Shader (vibrant tone mapping & glow)
    const displayFS = `
      precision mediump float;
      varying vec2 vUv;
      uniform sampler2D uTexture;
      void main () {
        vec3 c = texture2D(uTexture, vUv).rgb;
        // Tone mapping & velvety specular curve
        c = c / (1.0 + c);
        c = pow(c, vec3(1.0 / 1.55));
        gl_FragColor = vec4(c, 1.0);
      }
    `;

    // Compile programs
    const splatProgram = createProgram(baseVS, splatFS);
    const advectionProgram = createProgram(baseVS, advectionFS);
    const curlProgram = createProgram(baseVS, curlFS);
    const vorticityProgram = createProgram(baseVS, vorticityFS);
    const divergenceProgram = createProgram(baseVS, divergenceFS);
    const pressureProgram = createProgram(baseVS, pressureFS);
    const gradientSubtractProgram = createProgram(baseVS, gradientSubtractFS);
    const displayProgram = createProgram(baseVS, displayFS);

    // Setup full-screen quad geometry
    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);

    // Framebuffer helper
    const simRes = 128;
    const dyeRes = 256;

    const createFBO = (w: number, h: number) => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

      return { fbo, tex, w, h };
    };

    const createDoubleFBO = (w: number, h: number) => {
      let fbo1 = createFBO(w, h);
      let fbo2 = createFBO(w, h);
      return {
        read: () => fbo1,
        write: () => fbo2,
        swap: () => {
          const t = fbo1;
          fbo1 = fbo2;
          fbo2 = t;
        },
      };
    };

    let density = createDoubleFBO(dyeRes, dyeRes);
    let velocity = createDoubleFBO(simRes, simRes);
    let divergence = createFBO(simRes, simRes);
    let curl = createFBO(simRes, simRes);
    let pressure = createDoubleFBO(simRes, simRes);

    const blit = (destination: WebGLFramebuffer | null, w: number, h: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, destination);
      gl.viewport(0, 0, w, h);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(0);
      gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
    };

    // Splat helper
    const splat = (x: number, y: number, dx: number, dy: number, color: [number, number, number]) => {
      // 1. Splat velocity
      gl.useProgram(splatProgram);
      gl.uniform1i(gl.getUniformLocation(splatProgram, 'uTarget'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read().tex);
      gl.uniform1f(gl.getUniformLocation(splatProgram, 'aspectRatio'), canvas.width / canvas.height);
      gl.uniform2f(gl.getUniformLocation(splatProgram, 'point'), x, y);
      gl.uniform3f(gl.getUniformLocation(splatProgram, 'color'), dx, dy, 0.0);
      gl.uniform1f(gl.getUniformLocation(splatProgram, 'radius'), 0.0016);
      blit(velocity.write().fbo, simRes, simRes);
      velocity.swap();

      // 2. Splat dye color
      gl.uniform1i(gl.getUniformLocation(splatProgram, 'uTarget'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, density.read().tex);
      gl.uniform3f(gl.getUniformLocation(splatProgram, 'color'), color[0] * 0.35, color[1] * 0.35, color[2] * 0.35);
      gl.uniform1f(gl.getUniformLocation(splatProgram, 'radius'), 0.0024);
      blit(density.write().fbo, dyeRes, dyeRes);
      density.swap();
    };

    // Seed initial fluid splash
    for (let i = 0; i < 4; i++) {
      const sx = 0.3 + Math.random() * 0.4;
      const sy = 0.3 + Math.random() * 0.4;
      const c = currentPalette.colors[i % currentPalette.colors.length];
      splat(sx, sy, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, c);
    }

    // Animation frame loop
    let animId: number;
    let lastTime = Date.now();

    const update = () => {
      const now = Date.now();
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;

      // 1. Compute curl (vorticity)
      gl.useProgram(curlProgram);
      gl.uniform2f(gl.getUniformLocation(curlProgram, 'texelSize'), 1.0 / simRes, 1.0 / simRes);
      gl.uniform1i(gl.getUniformLocation(curlProgram, 'uVelocity'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read().tex);
      blit(curl.fbo, simRes, simRes);

      // 2. Apply vorticity confinement force
      gl.useProgram(vorticityProgram);
      gl.uniform2f(gl.getUniformLocation(vorticityProgram, 'texelSize'), 1.0 / simRes, 1.0 / simRes);
      gl.uniform1i(gl.getUniformLocation(vorticityProgram, 'uVelocity'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read().tex);
      gl.uniform1i(gl.getUniformLocation(vorticityProgram, 'uCurl'), 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, curl.tex);
      gl.uniform1f(gl.getUniformLocation(vorticityProgram, 'curl'), 28.0); // rich curling swirls
      gl.uniform1f(gl.getUniformLocation(vorticityProgram, 'dt'), dt);
      blit(velocity.write().fbo, simRes, simRes);
      velocity.swap();

      // 3. Compute divergence
      gl.useProgram(divergenceProgram);
      gl.uniform2f(gl.getUniformLocation(divergenceProgram, 'texelSize'), 1.0 / simRes, 1.0 / simRes);
      gl.uniform1i(gl.getUniformLocation(divergenceProgram, 'uVelocity'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read().tex);
      blit(divergence.fbo, simRes, simRes);

      // 4. Solve pressure Poisson (Jacobi iteration)
      gl.useProgram(pressureProgram);
      gl.uniform2f(gl.getUniformLocation(pressureProgram, 'texelSize'), 1.0 / simRes, 1.0 / simRes);
      gl.uniform1i(gl.getUniformLocation(pressureProgram, 'uDivergence'), 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, divergence.tex);

      for (let i = 0; i < 18; i++) {
        gl.uniform1i(gl.getUniformLocation(pressureProgram, 'uPressure'), 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, pressure.read().tex);
        blit(pressure.write().fbo, simRes, simRes);
        pressure.swap();
      }

      // 5. Subtract pressure gradient from velocity
      gl.useProgram(gradientSubtractProgram);
      gl.uniform2f(gl.getUniformLocation(gradientSubtractProgram, 'texelSize'), 1.0 / simRes, 1.0 / simRes);
      gl.uniform1i(gl.getUniformLocation(gradientSubtractProgram, 'uPressure'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pressure.read().tex);
      gl.uniform1i(gl.getUniformLocation(gradientSubtractProgram, 'uVelocity'), 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read().tex);
      blit(velocity.write().fbo, simRes, simRes);
      velocity.swap();

      // 6. Advect velocity
      gl.useProgram(advectionProgram);
      gl.uniform2f(gl.getUniformLocation(advectionProgram, 'texelSize'), 1.0 / simRes, 1.0 / simRes);
      gl.uniform1i(gl.getUniformLocation(advectionProgram, 'uVelocity'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read().tex);
      gl.uniform1i(gl.getUniformLocation(advectionProgram, 'uSource'), 0);
      gl.uniform1f(gl.getUniformLocation(advectionProgram, 'dt'), dt);
      gl.uniform1f(gl.getUniformLocation(advectionProgram, 'dissipation'), 0.982);
      blit(velocity.write().fbo, simRes, simRes);
      velocity.swap();

      // 7. Advect dye
      gl.uniform2f(gl.getUniformLocation(advectionProgram, 'texelSize'), 1.0 / dyeRes, 1.0 / dyeRes);
      gl.uniform1i(gl.getUniformLocation(advectionProgram, 'uVelocity'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read().tex);
      gl.uniform1i(gl.getUniformLocation(advectionProgram, 'uSource'), 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, density.read().tex);
      gl.uniform1f(gl.getUniformLocation(advectionProgram, 'dissipation'), 0.988);
      blit(density.write().fbo, dyeRes, dyeRes);
      density.swap();

      // 8. Render to screen with display tone mapping
      gl.useProgram(displayProgram);
      gl.uniform1i(gl.getUniformLocation(displayProgram, 'uTexture'), 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, density.read().tex);
      blit(null, canvas.width, canvas.height);

      animId = requestAnimationFrame(update);
    };

    animId = requestAnimationFrame(update);

    // Pointer interaction tracking
    const pointers = new Map<number, { x: number; y: number; color: [number, number, number] }>();
    let colorIdx = 0;

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1.0 - (e.clientY - rect.top) / rect.height;
      const c = currentPalette.colors[colorIdx % currentPalette.colors.length];
      colorIdx++;

      pointers.set(e.pointerId, { x, y, color: c });
      splat(x, y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, c);
      setSplatCount((p) => p + 1);

      audioEngine.playSquish(1.0 + (Math.random() * 0.3 - 0.15), soundEnabled);
      triggerHaptic(20, hapticEnabled);
    };

    const onPointerMove = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;

      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1.0 - (e.clientY - rect.top) / rect.height;
      const dx = (x - p.x) * 450;
      const dy = (y - p.y) * 450;

      splat(x, y, dx, dy, p.color);
      p.x = x;
      p.y = y;
    };

    const onPointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, [currentPalette, soundEnabled, hapticEnabled]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      {/* Top Header: Palettes & Slime Stats */}
      <div className="flex items-center justify-between w-full px-2">
        <div className="flex items-center gap-1.5 bg-slate-900/60 p-1 rounded-2xl border border-white/10 backdrop-blur-md shadow-inner">
          <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5 shrink-0" aria-hidden="true" />
          {(['galaxy', 'gold', 'matcha', 'rainbow'] as SlimePalette[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => { setPalette(p); triggerHaptic(14, hapticEnabled); }}
              title={PALETTES[p].name}
              aria-label={PALETTES[p].name}
              className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${PALETTES[p].dotColor} ${
                palette === p ? 'ring-2 ring-white scale-110 shadow-xs' : 'opacity-40 hover:opacity-100 hover:scale-105'
              }`}
            />
          ))}
          <span className="text-[11px] font-bold text-slate-300 ml-1 pr-2">{currentPalette.name}</span>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            {t('Liquid Swirls')}
          </p>
          <p className="text-xs font-black text-slate-200 flex items-center justify-end gap-1.5">
            <span className="text-fuchsia-400 text-sm">{splatCount}</span>
            <span className="text-slate-500">{t('swirls')}</span>
          </p>
        </div>
      </div>

      {/* WebGL Fluid Slime Canvas Container */}
      <div
        className="relative rounded-3xl p-1 bg-gradient-to-b from-slate-900 via-slate-950 to-black border-2 border-white/10 shadow-[0_24px_48px_rgba(0,0,0,0.8),inset_0_2px_8px_rgba(0,0,0,0.9)] flex items-center justify-center overflow-hidden"
        style={{
          boxShadow: `0 20px 45px ${currentPalette.glow}, inset 0 2px 8px rgba(0,0,0,0.9)`,
        }}
      >
        <canvas
          ref={canvasRef}
          width={360}
          height={320}
          style={{ touchAction: 'none' }}
          className="rounded-2xl cursor-grab active:cursor-grabbing max-w-full block"
        />

        {/* Ambient bottom instruction */}
        <div className="absolute bottom-3 text-center pointer-events-none opacity-60 text-[10px] font-bold text-slate-300 backdrop-blur-xs px-3 py-1 rounded-full bg-black/30 border border-white/5">
          {t('Touch, swirl & knead with multiple fingers')}
        </div>
      </div>
    </div>
  );
};
