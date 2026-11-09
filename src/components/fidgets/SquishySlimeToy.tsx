import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Palette, RotateCcw, Droplets, Sliders, Sun, Eye, X } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';
import { createFluidSimulation, FluidEngineInstance, ColorRGB } from './PavelFluidEngine';

type SlimePalette = 'emerald' | 'galaxy' | 'gold' | 'matcha' | 'rainbow';

interface PaletteConfig {
  name: string;
  colors: ColorRGB[];
  dotColor: string;
  glow: string;
}

const PALETTES: Record<SlimePalette, PaletteConfig> = {
  emerald: {
    name: 'Cosmic Emerald & Gold',
    colors: [
      { r: 0.05, g: 0.95, b: 0.55 },
      { r: 0.95, g: 0.82, b: 0.15 },
      { r: 0.1, g: 0.8, b: 0.9 },
      { r: 0.85, g: 0.45, b: 0.1 },
    ],
    dotColor: 'bg-emerald-400',
    glow: 'rgba(16, 185, 129, 0.45)',
  },
  galaxy: {
    name: 'Neon Galaxy',
    colors: [
      { r: 0.95, g: 0.1, b: 0.85 },
      { r: 0.2, g: 0.65, b: 1.0 },
      { r: 0.75, g: 0.2, b: 1.0 },
      { r: 0.1, g: 0.95, b: 0.9 },
    ],
    dotColor: 'bg-fuchsia-500',
    glow: 'rgba(217, 70, 239, 0.45)',
  },
  gold: {
    name: 'Liquid Gold',
    colors: [
      { r: 1.0, g: 0.8, b: 0.15 },
      { r: 1.0, g: 0.5, b: 0.1 },
      { r: 0.95, g: 0.9, b: 0.3 },
      { r: 1.0, g: 0.35, b: 0.15 },
    ],
    dotColor: 'bg-amber-400',
    glow: 'rgba(251, 191, 36, 0.45)',
  },
  matcha: {
    name: 'Aurora Borealis',
    colors: [
      { r: 0.1, g: 0.95, b: 0.75 },
      { r: 0.2, g: 0.7, b: 1.0 },
      { r: 0.6, g: 1.0, b: 0.3 },
      { r: 0.3, g: 0.4, b: 0.95 },
    ],
    dotColor: 'bg-teal-400',
    glow: 'rgba(45, 212, 191, 0.45)',
  },
  rainbow: {
    name: 'Prism Rainbow',
    colors: [], // Passing empty triggers smooth full-spectrum HSV ribbon cycling
    dotColor: 'bg-gradient-to-r from-pink-500 via-amber-400 to-sky-400',
    glow: 'rgba(168, 85, 247, 0.45)',
  },
};

export const SquishySlimeToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const isMobile = typeof window !== 'undefined' && (window.innerWidth < 768 || ('ontouchstart' in window && navigator.maxTouchPoints > 0));

  const [palette, setPalette] = useState<SlimePalette>('emerald');
  const [swirlCount, setSwirlCount] = useState<number>(0);
  const [fxOpen, setFxOpen] = useState<boolean>(false);
  const [is2DFallback, setIs2DFallback] = useState<boolean>(false);

  // FX Parameters: Mobile defaults optimize for 60fps performance without thermal throttle
  const [sunrays, setSunrays] = useState<boolean>(!isMobile);
  const [sunraysWeight, setSunraysWeight] = useState<number>(1.0);
  const [shading, setShading] = useState<boolean>(true);
  const [bloom, setBloom] = useState<boolean>(!isMobile);
  const [bloomIntensity, setBloomIntensity] = useState<number>(0.8);
  const [vorticity, setVorticity] = useState<number>(30);
  const [splatRadius, setSplatRadius] = useState<number>(0.25);
  const [densityDissipation, setDensityDissipation] = useState<number>(1.0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fluidRef = useRef<FluidEngineInstance | null>(null);
  const particles2DRef = useRef<{ x: number; y: number; vx: number; vy: number; radius: number; color: string; alpha: number }[]>([]);
  const anim2DRef = useRef<number | null>(null);

  const currentPalette = PALETTES[palette];

  const handleSplatEvent = useCallback(() => {
    setSwirlCount((p) => p + 1);
    audioEngine.playSquish(1.0 + (Math.random() * 0.3 - 0.15), soundEnabled);
    triggerHaptic(18, hapticEnabled);
  }, [soundEnabled, hapticEnabled]);

  // Safe WebGL initialization with automated fallback to 2D canvas on older devices
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (is2DFallback) {
      // High-performance 2D Canvas squishy liquid slime engine
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resize2D = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = canvas.clientWidth * dpr;
        canvas.height = canvas.clientHeight * dpr;
      };
      resize2D();
      window.addEventListener('resize', resize2D);

      let isDown = false;
      const getPaletteColor = () => {
        if (currentPalette.colors.length === 0) {
          const hue = (Date.now() / 15) % 360;
          return `hsl(${hue}, 90%, 60%)`;
        }
        const c = currentPalette.colors[Math.floor(Math.random() * currentPalette.colors.length)];
        return `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
      };

      const add2DSplat = (clientX: number, clientY: number, count = 4) => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const x = (clientX - rect.left) * dpr;
        const y = (clientY - rect.top) * dpr;

        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (Math.random() * 3 + 1) * dpr;
          particles2DRef.current.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: (Math.random() * 24 + 16) * dpr,
            color: getPaletteColor(),
            alpha: 1.0,
          });
        }
        if (particles2DRef.current.length > 80) {
          particles2DRef.current.splice(0, particles2DRef.current.length - 80);
        }
        handleSplatEvent();
      };

      const onPointerDown = (e: PointerEvent) => {
        isDown = true;
        add2DSplat(e.clientX, e.clientY, 8);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!isDown) return;
        add2DSplat(e.clientX, e.clientY, 3);
      };
      const onPointerUp = () => {
        isDown = false;
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);

      const render2D = () => {
        if (!ctx) return;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.globalCompositeOperation = 'lighter';
        for (let i = particles2DRef.current.length - 1; i >= 0; i--) {
          const p = particles2DRef.current[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.95;
          p.vy *= 0.95;
          p.radius *= 0.985;
          p.alpha -= 0.012;

          if (p.alpha <= 0.01 || p.radius < 2) {
            particles2DRef.current.splice(i, 1);
            continue;
          }

          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          grad.addColorStop(0, p.color);
          grad.addColorStop(0.5, p.color);
          grad.addColorStop(1, 'transparent');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';

        anim2DRef.current = requestAnimationFrame(render2D);
      };
      anim2DRef.current = requestAnimationFrame(render2D);

      return () => {
        window.removeEventListener('resize', resize2D);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        if (anim2DRef.current) cancelAnimationFrame(anim2DRef.current);
      };
    }

    // Try WebGL Simulation
    try {
      const fluid = createFluidSimulation(canvas, {
        onSplat: handleSplatEvent,
        palette: currentPalette.colors.length > 0 ? currentPalette.colors : undefined,
      });
      fluidRef.current = fluid;

      const onResize = () => fluid.resize();
      window.addEventListener('resize', onResize);

      return () => {
        window.removeEventListener('resize', onResize);
        fluid.destroy();
        fluidRef.current = null;
      };
    } catch (err) {
      console.warn('WebGL Fluid simulation failed. Activating smooth 2D canvas fallback:', err);
      setIs2DFallback(true);
    }
  }, [handleSplatEvent, is2DFallback]);

  // Sync palette
  useEffect(() => {
    if (fluidRef.current) {
      fluidRef.current.setPalette(currentPalette.colors.length > 0 ? currentPalette.colors : null);
    }
  }, [palette, currentPalette]);

  // Sync FX params to fluid engine
  useEffect(() => {
    fluidRef.current?.setSunrays(sunrays);
  }, [sunrays]);

  useEffect(() => {
    fluidRef.current?.setSunraysWeight(sunraysWeight);
  }, [sunraysWeight]);

  useEffect(() => {
    fluidRef.current?.setShading(shading);
  }, [shading]);

  useEffect(() => {
    fluidRef.current?.setBloom(bloom);
  }, [bloom]);

  useEffect(() => {
    fluidRef.current?.setBloomIntensity(bloomIntensity);
  }, [bloomIntensity]);

  useEffect(() => {
    fluidRef.current?.setVorticity(vorticity);
  }, [vorticity]);

  useEffect(() => {
    fluidRef.current?.setSplatRadius(splatRadius);
  }, [splatRadius]);

  useEffect(() => {
    fluidRef.current?.setDensityDissipation(densityDissipation);
  }, [densityDissipation]);

  const handleRandomSplash = () => {
    if (is2DFallback) {
      if (canvasRef.current) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvasRef.current.width;
        const h = canvasRef.current.height;
        for (let s = 0; s < 6; s++) {
          const cx = Math.random() * w;
          const cy = Math.random() * h;
          const col = currentPalette.colors.length === 0
            ? `hsl(${Math.random() * 360}, 90%, 60%)`
            : (() => {
                const c = currentPalette.colors[Math.floor(Math.random() * currentPalette.colors.length)];
                return `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
              })();
          for (let i = 0; i < 4; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (Math.random() * 4 + 1) * dpr;
            particles2DRef.current.push({
              x: cx,
              y: cy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              radius: (Math.random() * 30 + 15) * dpr,
              color: col,
              alpha: 1.0,
            });
          }
        }
      }
      setSwirlCount((p) => p + 6);
      audioEngine.playSquish(1.15, soundEnabled);
      triggerHaptic(30, hapticEnabled);
      return;
    }

    if (fluidRef.current) {
      fluidRef.current.splatRandom(6);
      setSwirlCount((p) => p + 6);
      audioEngine.playSquish(1.15, soundEnabled);
      triggerHaptic(30, hapticEnabled);
    }
  };

  const handleClear = () => {
    if (is2DFallback) {
      particles2DRef.current = [];
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      triggerHaptic(20, hapticEnabled);
      return;
    }

    if (fluidRef.current) {
      fluidRef.current.clear();
      triggerHaptic(20, hapticEnabled);
    }
  };

  const handleResetDefaults = () => {
    setSunrays(true);
    setSunraysWeight(1.0);
    setShading(true);
    setBloom(true);
    setBloomIntensity(0.8);
    setVorticity(30);
    setSplatRadius(0.25);
    setDensityDissipation(1.0);
    triggerHaptic(15, hapticEnabled);
  };

  const activeFxCount = [sunrays, shading, bloom].filter(Boolean).length;

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-4xl mx-auto select-none px-2">
      {/* Top Controls: Palettes & Action Buttons */}
      <div className="flex flex-wrap items-center justify-between w-full gap-2 px-1">
        {/* Palette Selector */}
        <div className="flex items-center gap-1.5 bg-slate-900/80 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md shadow-inner">
          <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5 shrink-0" aria-hidden="true" />
          {(['emerald', 'galaxy', 'gold', 'matcha', 'rainbow'] as SlimePalette[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPalette(p);
                triggerHaptic(14, hapticEnabled);
              }}
              title={PALETTES[p].name}
              aria-label={PALETTES[p].name}
              className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${PALETTES[p].dotColor} ${
                palette === p ? 'ring-2 ring-white scale-110 shadow-xs' : 'opacity-40 hover:opacity-100 hover:scale-105'
              }`}
            />
          ))}
          <span className="text-xs font-bold text-slate-200 ml-1.5 pr-2 hidden sm:inline">
            {currentPalette.name}
          </span>
        </div>

        {/* Action Buttons: FX Controls Toggle, Splat & Clear */}
        <div className="flex items-center gap-2">
          {/* FX Controls Drawer Button */}
          <button
            type="button"
            onClick={() => {
              setFxOpen(!fxOpen);
              triggerHaptic(14, hapticEnabled);
            }}
            className={`flex items-center gap-1.5 py-1.5 px-3 rounded-2xl text-xs font-bold border backdrop-blur-md transition cursor-pointer ${
              fxOpen
                ? 'bg-amber-500/25 border-amber-400/50 text-amber-200 shadow-lg shadow-amber-500/10'
                : 'bg-white/10 hover:bg-white/15 border-white/10 text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            <span>{t('FX Settings')}</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 text-white font-mono">
              {activeFxCount}
            </span>
          </button>

          {/* Splash Burst Button */}
          <button
            type="button"
            onClick={handleRandomSplash}
            className="flex items-center gap-1.5 py-1.5 px-3 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 text-slate-200 text-xs font-bold border border-white/10 backdrop-blur-md transition cursor-pointer"
            title="Random fluid burst"
          >
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden xs:inline">{t('Splash')}</span>
          </button>

          {/* Reset / Clear Button */}
          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 text-slate-400 hover:text-rose-400 border border-white/10 backdrop-blur-md transition cursor-pointer"
            title="Clear fluid canvas"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Liquid Swirls Tally */}
          <div className="text-right pl-1 hidden sm:block">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
              {t('Swirls')}
            </p>
            <p className="text-xs font-mono font-bold text-fuchsia-400 leading-tight">
              {swirlCount}
            </p>
          </div>
        </div>
      </div>

      {/* Main Container: Expansive WebGL Canvas with FX Drawer Overlay */}
      <div
        className="w-full h-[46vh] sm:h-[65vh] rounded-3xl overflow-hidden relative border-2 border-white/15 bg-black"
        style={{
          boxShadow: `0 24px 60px ${currentPalette.glow}, inset 0 2px 8px rgba(0,0,0,0.9)`,
        }}
      >
        <canvas
          ref={canvasRef}
          style={{ touchAction: 'none' }}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />

        {/* Top Floating Status Pill */}
        <div className="absolute top-3 left-3 pointer-events-none flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[11px] font-bold text-slate-300">
            <Palette className="w-3 h-3 text-amber-400" />
            <span>{currentPalette.name}</span>
            <span className="text-white/40">·</span>
            <span className="text-emerald-400 font-mono text-[10px]">
              {sunrays ? 'Sunrays' : ''} {shading ? '· 3D Normal' : ''} {bloom ? '· Bloom' : ''}
            </span>
          </div>
        </div>

        {/* Collapsible FX Settings Modal Drawer */}
        {fxOpen && (
          <div className="absolute top-3 right-3 w-80 max-w-[calc(100%-24px)] bg-slate-950/92 backdrop-blur-xl border border-white/20 rounded-2xl p-4 shadow-2xl z-20 animate-in fade-in zoom-in-95 duration-150 text-slate-200">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-black uppercase tracking-wider text-white">
                  {t('Visual FX Controls')}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setFxOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Effect Toggles */}
              <div className="space-y-2">
                {/* 2D Canvas Safe Mode Toggle */}
                <div className="flex items-center justify-between p-2 rounded-xl bg-amber-500/10 border border-amber-400/20">
                  <div className="flex items-center gap-2">
                    <Droplets className="w-4 h-4 text-amber-400" />
                    <div>
                      <div className="font-bold text-white leading-tight">{t('2D Canvas Mode (Low-Spec)')}</div>
                      <div className="text-[10px] text-amber-200/70">{t('Ultra-lightweight fallback for older phones')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIs2DFallback(!is2DFallback);
                      triggerHaptic(15, hapticEnabled);
                    }}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      is2DFallback ? 'bg-amber-500' : 'bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                        is2DFallback ? 'left-5.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* Volumetric Sunrays */}
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                  <div className="flex items-center gap-2">
                    <Sun className="w-4 h-4 text-amber-400" />
                    <div>
                      <div className="font-bold text-white leading-tight">{t('Volumetric Sunrays')}</div>
                      <div className="text-[10px] text-slate-400">{t('Radial light ray shafts')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSunrays(!sunrays);
                      triggerHaptic(12, hapticEnabled);
                    }}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      sunrays ? 'bg-amber-500' : 'bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                        sunrays ? 'left-5.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* 3D Liquid Surface Shading */}
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-emerald-400" />
                    <div>
                      <div className="font-bold text-white leading-tight">{t('3D Surface Shading')}</div>
                      <div className="text-[10px] text-slate-400">{t('Liquid bevels & specular normals')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShading(!shading);
                      triggerHaptic(12, hapticEnabled);
                    }}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      shading ? 'bg-emerald-500' : 'bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                        shading ? 'left-5.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* Multi-Scale Bloom */}
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                  <div className="flex items-center gap-2">
                    <Sun className="w-4 h-4 text-fuchsia-400" />
                    <div>
                      <div className="font-bold text-white leading-tight">{t('Neon Bloom Glow')}</div>
                      <div className="text-[10px] text-slate-400">{t('Multi-scale neon radiance')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBloom(!bloom);
                      triggerHaptic(12, hapticEnabled);
                    }}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      bloom ? 'bg-fuchsia-500' : 'bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                        bloom ? 'left-5.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-2.5 pt-1">
                {/* Vorticity / Swirl Force */}
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-bold text-slate-300">{t('Vorticity (Curl Force)')}</span>
                    <span className="font-mono text-cyan-400">{vorticity}</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="50"
                    step="2"
                    value={vorticity}
                    onChange={(e) => setVorticity(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Splat Radius */}
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-bold text-slate-300">{t('Touch Splat Radius')}</span>
                    <span className="font-mono text-amber-400">{(splatRadius * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="0.45"
                    step="0.02"
                    value={splatRadius}
                    onChange={(e) => setSplatRadius(parseFloat(e.target.value))}
                    className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Sunrays Weight (if sunrays enabled) */}
                {sunrays && (
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-bold text-slate-300">{t('Sunray Exposure')}</span>
                      <span className="font-mono text-amber-300">{(sunraysWeight * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.3"
                      max="1.0"
                      step="0.05"
                      value={sunraysWeight}
                      onChange={(e) => setSunraysWeight(parseFloat(e.target.value))}
                      className="w-full accent-amber-300 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-between border-t border-white/10 pt-2.5 mt-2">
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="text-[11px] font-bold text-slate-400 hover:text-white transition cursor-pointer"
                >
                  {t('Reset Defaults')}
                </button>
                <button
                  type="button"
                  onClick={() => setFxOpen(false)}
                  className="px-3 py-1 rounded-xl bg-white/15 hover:bg-white/20 text-xs font-bold text-white transition cursor-pointer"
                >
                  {t('Done')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Floating bottom instruction pill */}
        <div className="absolute bottom-4 inset-x-0 flex justify-center pointer-events-none">
          <div className="text-center opacity-85 text-[11px] font-bold text-slate-200 backdrop-blur-md px-4 py-1.5 rounded-full bg-black/55 border border-white/10 shadow-xl">
            {t('Touch, swirl & knead with multiple fingers to create glowing liquid currents')}
          </div>
        </div>
      </div>
    </div>
  );
};
