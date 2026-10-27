import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Palette, Sparkles, RotateCcw, Droplets } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';
import { createFluidSimulation, FluidEngineInstance, ColorRGB } from './PavelFluidEngine';

type SlimePalette = 'galaxy' | 'gold' | 'matcha' | 'rainbow';

interface PaletteConfig {
  name: string;
  colors: ColorRGB[];
  dotColor: string;
  glow: string;
}

const PALETTES: Record<SlimePalette, PaletteConfig> = {
  galaxy: {
    name: 'Neon Galaxy',
    colors: [
      { r: 0.9, g: 0.1, b: 0.8 },
      { r: 0.2, g: 0.6, b: 1.0 },
      { r: 0.7, g: 0.2, b: 1.0 },
      { r: 0.1, g: 0.9, b: 0.9 },
    ],
    dotColor: 'bg-fuchsia-500',
    glow: 'rgba(217, 70, 239, 0.45)',
  },
  gold: {
    name: 'Liquid Gold',
    colors: [
      { r: 1.0, g: 0.75, b: 0.1 },
      { r: 1.0, g: 0.45, b: 0.1 },
      { r: 0.9, g: 0.85, b: 0.25 },
      { r: 1.0, g: 0.3, b: 0.2 },
    ],
    dotColor: 'bg-amber-400',
    glow: 'rgba(251, 191, 36, 0.45)',
  },
  matcha: {
    name: 'Matcha Gel',
    colors: [
      { r: 0.2, g: 0.9, b: 0.4 },
      { r: 0.1, g: 0.7, b: 0.8 },
      { r: 0.6, g: 1.0, b: 0.3 },
      { r: 0.1, g: 0.9, b: 0.6 },
    ],
    dotColor: 'bg-emerald-400',
    glow: 'rgba(52, 211, 153, 0.45)',
  },
  rainbow: {
    name: 'Rainbow Pearl',
    colors: [
      { r: 1.0, g: 0.2, b: 0.3 },
      { r: 1.0, g: 0.75, b: 0.1 },
      { r: 0.2, g: 0.9, b: 0.3 },
      { r: 0.1, g: 0.6, b: 1.0 },
      { r: 0.8, g: 0.2, b: 0.9 },
    ],
    dotColor: 'bg-sky-400',
    glow: 'rgba(56, 189, 248, 0.45)',
  },
};

export const SquishySlimeToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [palette, setPalette] = useState<SlimePalette>('galaxy');
  const [swirlCount, setSwirlCount] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fluidRef = useRef<FluidEngineInstance | null>(null);

  const currentPalette = PALETTES[palette];

  const handleSplatEvent = useCallback(() => {
    setSwirlCount((p) => p + 1);
    audioEngine.playSquish(1.0 + (Math.random() * 0.3 - 0.15), soundEnabled);
    triggerHaptic(18, hapticEnabled);
  }, [soundEnabled, hapticEnabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const fluid = createFluidSimulation(canvas, {
      onSplat: handleSplatEvent,
      palette: currentPalette.colors,
    });
    fluidRef.current = fluid;

    const onResize = () => fluid.resize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      fluid.destroy();
      fluidRef.current = null;
    };
  }, [handleSplatEvent]);

  // Update palette when user selects different colorway
  useEffect(() => {
    if (fluidRef.current) {
      fluidRef.current.setPalette(currentPalette.colors);
    }
  }, [palette, currentPalette]);

  const handleRandomSplash = () => {
    if (fluidRef.current) {
      fluidRef.current.splatRandom(6);
      setSwirlCount((p) => p + 6);
      audioEngine.playSquish(1.15, soundEnabled);
      triggerHaptic(30, hapticEnabled);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-4xl mx-auto select-none px-2">
      {/* Top Controls: Palettes, Splash Button & Tally */}
      <div className="flex flex-wrap items-center justify-between w-full gap-2 px-1">
        {/* Palette Selector */}
        <div className="flex items-center gap-1.5 bg-slate-900/70 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md shadow-inner">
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
          <span className="text-xs font-bold text-slate-200 ml-1.5 pr-2">{currentPalette.name}</span>
        </div>

        {/* Action Button & Tally */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRandomSplash}
            className="flex items-center gap-1.5 py-1.5 px-3 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 text-slate-200 text-xs font-bold border border-white/10 backdrop-blur-md transition cursor-pointer"
          >
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            <span>{t('Splash Slime')}</span>
          </button>

          <div className="text-right">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {t('Liquid Swirls')}
            </p>
            <p className="text-xs font-black text-slate-200">
              <span className="text-fuchsia-400 font-mono text-sm">{swirlCount}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Expansive Edge-to-Edge WebGL Fluid Canvas */}
      <div
        className="w-full h-[62vh] sm:h-[68vh] rounded-3xl overflow-hidden relative border-2 border-white/15 bg-black"
        style={{
          boxShadow: `0 24px 60px ${currentPalette.glow}, inset 0 2px 8px rgba(0,0,0,0.9)`,
        }}
      >
        <canvas
          ref={canvasRef}
          style={{ touchAction: 'none' }}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />

        {/* Floating bottom instruction pill */}
        <div className="absolute bottom-4 inset-x-0 flex justify-center pointer-events-none">
          <div className="text-center opacity-70 text-[11px] font-bold text-slate-200 backdrop-blur-md px-4 py-1.5 rounded-full bg-black/40 border border-white/10 shadow-lg">
            {t('Touch, swirl & knead with multiple fingers to create glowing liquid currents')}
          </div>
        </div>
      </div>
    </div>
  );
};
