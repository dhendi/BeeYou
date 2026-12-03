import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { Grid, Heart, Star, Layers, CircleDot, Zap, Waves, RotateCw, Palette } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

export type PopShape = 'grid' | 'heart' | 'star' | 'honeycomb' | 'turtle_shell' | 'dino_footprint' | 'lily_pad';
export type SiliconePaletteMode = 'rainbow' | 'unicorn' | 'mint' | 'sunset';

export const SHAPE_PATTERNS: Record<PopShape, number[][]> = {
  grid: [
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
  ],
  heart: [
    [0, 1, 1, 0, 1, 1, 0],
    [1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 0, 0],
    [0, 0, 0, 1, 0, 0, 0],
  ],
  star: [
    [0, 0, 0, 1, 0, 0, 0],
    [0, 0, 1, 1, 1, 0, 0],
    [1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 0],
    [0, 1, 0, 0, 0, 1, 0],
  ],
  honeycomb: [
    [0, 1, 1, 1, 0],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 1, 1, 0],
  ],
  turtle_shell: [
    [0, 0, 1, 1, 0, 0],
    [0, 1, 1, 1, 1, 0],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 0, 0],
  ],
  dino_footprint: [
    [0, 1, 0, 1, 0, 1, 0],
    [0, 1, 1, 1, 1, 1, 0],
    [1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 0, 0],
    [0, 0, 0, 1, 0, 0, 0],
  ],
  lily_pad: [
    [0, 1, 1, 1, 1, 0],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 0, 0, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 0],
  ],
};

// Soft Matte Pastel Silicone Palettes (Authentic Toy Colors)
export const PALETTE_MODES: Record<SiliconePaletteMode, {
  name: string;
  dotColor: string;
  rows: { fill: string; rim: string; well: string; shadow: string; text: string }[];
}> = {
  rainbow: {
    name: 'Pastel Rainbow',
    dotColor: 'bg-rose-400',
    rows: [
      { fill: '#f472b6', rim: '#f43f5e', well: '#881337', shadow: 'rgba(244,114,182,0.4)', text: '#ffffff' }, // Rose Pink
      { fill: '#fb923c', rim: '#ea580c', well: '#7c2d12', shadow: 'rgba(251,146,60,0.4)', text: '#ffffff' },  // Peach Orange
      { fill: '#facc15', rim: '#ca8a04', well: '#713f12', shadow: 'rgba(250,204,21,0.4)', text: '#713f12' },  // Lemon Yellow
      { fill: '#4ade80', rim: '#16a34a', well: '#14532d', shadow: 'rgba(74,222,128,0.4)', text: '#ffffff' },  // Mint Green
      { fill: '#38bdf8', rim: '#0284c7', well: '#0c4a6e', shadow: 'rgba(56,189,248,0.4)', text: '#ffffff' },  // Sky Blue
      { fill: '#c084fc', rim: '#9333ea', well: '#581c87', shadow: 'rgba(192,132,252,0.4)', text: '#ffffff' }, // Lilac Purple
    ],
  },
  unicorn: {
    name: 'Unicorn Candy',
    dotColor: 'bg-fuchsia-400',
    rows: [
      { fill: '#f472b6', rim: '#db2777', well: '#831843', shadow: 'rgba(244,114,182,0.4)', text: '#ffffff' },
      { fill: '#c084fc', rim: '#9333ea', well: '#581c87', shadow: 'rgba(192,132,252,0.4)', text: '#ffffff' },
      { fill: '#38bdf8', rim: '#0284c7', well: '#0c4a6e', shadow: 'rgba(56,189,248,0.4)', text: '#ffffff' },
      { fill: '#f472b6', rim: '#db2777', well: '#831843', shadow: 'rgba(244,114,182,0.4)', text: '#ffffff' },
      { fill: '#c084fc', rim: '#9333ea', well: '#581c87', shadow: 'rgba(192,132,252,0.4)', text: '#ffffff' },
      { fill: '#38bdf8', rim: '#0284c7', well: '#0c4a6e', shadow: 'rgba(56,189,248,0.4)', text: '#ffffff' },
    ],
  },
  mint: {
    name: 'Seafoam Lagoon',
    dotColor: 'bg-teal-400',
    rows: [
      { fill: '#2dd4bf', rim: '#0d9488', well: '#134e4a', shadow: 'rgba(45,212,191,0.4)', text: '#ffffff' },
      { fill: '#34d399', rim: '#059669', well: '#064e3b', shadow: 'rgba(52,211,153,0.4)', text: '#ffffff' },
      { fill: '#38bdf8', rim: '#0284c7', well: '#0c4a6e', shadow: 'rgba(56,189,248,0.4)', text: '#ffffff' },
      { fill: '#2dd4bf', rim: '#0d9488', well: '#134e4a', shadow: 'rgba(45,212,191,0.4)', text: '#ffffff' },
      { fill: '#34d399', rim: '#059669', well: '#064e3b', shadow: 'rgba(52,211,153,0.4)', text: '#ffffff' },
      { fill: '#38bdf8', rim: '#0284c7', well: '#0c4a6e', shadow: 'rgba(56,189,248,0.4)', text: '#ffffff' },
    ],
  },
  sunset: {
    name: 'Sunset Coral',
    dotColor: 'bg-amber-400',
    rows: [
      { fill: '#fb7185', rim: '#e11d48', well: '#881337', shadow: 'rgba(251,113,133,0.4)', text: '#ffffff' },
      { fill: '#fb923c', rim: '#ea580c', well: '#7c2d12', shadow: 'rgba(251,146,60,0.4)', text: '#ffffff' },
      { fill: '#facc15', rim: '#ca8a04', well: '#713f12', shadow: 'rgba(250,204,21,0.4)', text: '#713f12' },
      { fill: '#fb7185', rim: '#e11d48', well: '#881337', shadow: 'rgba(251,113,133,0.4)', text: '#ffffff' },
      { fill: '#fb923c', rim: '#ea580c', well: '#7c2d12', shadow: 'rgba(251,146,60,0.4)', text: '#ffffff' },
      { fill: '#facc15', rim: '#ca8a04', well: '#713f12', shadow: 'rgba(250,204,21,0.4)', text: '#713f12' },
    ],
  },
};

// Embossed characters on bubbles (A-Z, 1-9, symbols)
const EMBOSSED_CHARS = [
  'A', 'B', 'C', 'D', 'E', 'F',
  'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'O', 'P', 'Q', 'R',
  'S', 'T', 'U', 'V', 'W', 'X',
  'Y', 'Z', '1', '2', '3', '4',
  '1', '2', '3', '4', '5', '6',
];

export const PopItToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const { activeTheme } = useApp();
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const [shape, setShape] = useState<PopShape>(
    isFrogTheme ? 'lily_pad' : isDinoTheme ? 'dino_footprint' : isTurtleTheme ? 'turtle_shell' : 'grid'
  );
  const [paletteMode, setPaletteMode] = useState<SiliconePaletteMode>('rainbow');
  const [popped, setPopped] = useState<Set<string>>(new Set());
  const [isFlipped, setIsFlipped] = useState(false);
  const isPointerDownRef = useRef(false);
  const poppedInStrokeRef = useRef<Set<string>>(new Set());
  const lastPopTimeRef = useRef<Map<string, number>>(new Map());
  const rafMovePendingRef = useRef(false);
  const lastPointerCoordsRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const trayRef = useRef<HTMLDivElement | null>(null);

  const pattern = SHAPE_PATTERNS[shape];
  const activePalette = PALETTE_MODES[paletteMode];
  let totalBubbles = 0;
  pattern.forEach((row) => row.forEach((cell) => { if (cell === 1) totalBubbles++; }));

  const handlePop = (r: number, c: number) => {
    const key = `${r}-${c}`;
    const now = performance.now();
    const lastTime = lastPopTimeRef.current.get(key) || 0;
    // 180ms debounce: eliminates mobile synthetic click double-fire while keeping fast tapping responsive
    if (now - lastTime < 180) {
      return;
    }
    lastPopTimeRef.current.set(key, now);
    poppedInStrokeRef.current.add(key);

    const isCurrentlyPopped = popped.has(key);
    const effectivePopped = isFlipped ? !isCurrentlyPopped : isCurrentlyPopped;
    const poppingIn = !effectivePopped;

    setPopped((prev) => {
      const next = new Set(prev);
      if (isCurrentlyPopped) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });

    const pitch = 0.94 + ((r + c) * 0.035) + (Math.random() * 0.04 - 0.02);
    audioEngine.playPopIt(poppingIn, pitch, soundEnabled);
    triggerHaptic(poppingIn ? 28 : 20, hapticEnabled);
  };

  const popBubbleAtPoint = (clientX: number, clientY: number) => {
    if (typeof document === 'undefined') return;
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return;
    const bubbleEl = el.closest('[data-pop-key]');
    if (!bubbleEl) return;
    const key = bubbleEl.getAttribute('data-pop-key');
    if (!key || poppedInStrokeRef.current.has(key)) return;

    const [rStr, cStr] = key.split('-');
    const r = parseInt(rStr, 10);
    const c = parseInt(cStr, 10);
    if (!Number.isNaN(r) && !Number.isNaN(c)) {
      handlePop(r, c);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    isPointerDownRef.current = true;
    poppedInStrokeRef.current.clear();
    popBubbleAtPoint(e.clientX, e.clientY);
  };

  // Recommendation 3: RAF-throttled touch drag hit-testing (prevents 120fps layout recalcs on phones)
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isPointerDownRef.current) return;
    lastPointerCoordsRef.current = { x: e.clientX, y: e.clientY };
    if (!rafMovePendingRef.current) {
      rafMovePendingRef.current = true;
      requestAnimationFrame(() => {
        rafMovePendingRef.current = false;
        if (isPointerDownRef.current) {
          popBubbleAtPoint(lastPointerCoordsRef.current.x, lastPointerCoordsRef.current.y);
        }
      });
    }
  };

  const handlePointerEnd = () => {
    isPointerDownRef.current = false;
    poppedInStrokeRef.current.clear();
  };

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
    audioEngine.playPopIt(false, 0.82, soundEnabled);
    triggerHaptic(35, hapticEnabled);
  };

  const handlePopAll = () => {
    const all = new Set<string>();
    const unpopped: { r: number; c: number }[] = [];
    pattern.forEach((row, r) => {
      row.forEach((cell, c) => {
        if (cell === 1) {
          all.add(`${r}-${c}`);
          if (!popped.has(`${r}-${c}`)) unpopped.push({ r, c });
        }
      });
    });
    setPopped(all);
    unpopped.forEach((item, idx) => {
      setTimeout(() => {
        audioEngine.playPopIt(true, 0.9 + ((item.r + item.c) * 0.03), soundEnabled);
        triggerHaptic(14, hapticEnabled);
      }, idx * 26);
    });
  };

  const handleReset = () => {
    setPopped(new Set());
    audioEngine.playPopIt(false, 0.75, soundEnabled);
    triggerHaptic(30, hapticEnabled);
  };

  const poppedCount = isFlipped ? totalBubbles - popped.size : popped.size;

  return (
    <div
      className="flex flex-col items-center justify-between h-full w-full max-w-lg mx-auto select-none touch-none py-1"
    >
      {/* 1. Top Controls: Shape, Palette & Score */}
      <div className="flex flex-wrap items-center justify-between w-full px-2 gap-2 mb-2">
        {/* Shape Selector */}
        <div className="flex items-center gap-1 bg-white/10 dark:bg-slate-800/80 p-1 rounded-2xl backdrop-blur-md border border-white/10 overflow-x-auto scrollbar-none">
          {[
            { id: 'grid' as const, label: 'Grid', icon: Grid },
            { id: 'heart' as const, label: 'Heart', icon: Heart },
            { id: 'star' as const, label: 'Star', icon: Star },
            { id: 'honeycomb' as const, label: 'Hex', icon: Layers },
            { id: 'turtle_shell' as const, label: 'Shell', icon: CircleDot },
            { id: 'dino_footprint' as const, label: 'Dino', icon: Zap },
            { id: 'lily_pad' as const, label: 'Pond', icon: Waves },
          ].map((s) => {
            const Icon = s.icon;
            const isSelected = shape === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setShape(s.id);
                  setPopped(new Set());
                  triggerHaptic(15, hapticEnabled);
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-amber-400 text-amber-950 shadow-md scale-105'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t(s.label)}</span>
              </button>
            );
          })}
        </div>

        {/* Palette Selector & Tally */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-900/60 p-1 rounded-xl border border-white/10">
            {(['rainbow', 'unicorn', 'mint', 'sunset'] as SiliconePaletteMode[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => { setPaletteMode(p); triggerHaptic(12, hapticEnabled); }}
                title={PALETTE_MODES[p].name}
                aria-label={PALETTE_MODES[p].name}
                className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${PALETTE_MODES[p].dotColor} ${
                  paletteMode === p ? 'ring-2 ring-white scale-110 shadow-xs' : 'opacity-40 hover:opacity-100 hover:scale-105'
                }`}
              />
            ))}
          </div>

          <div className="px-3 py-1 rounded-full bg-white/10 dark:bg-slate-800/80 border border-white/10 text-xs font-black text-amber-300">
            {poppedCount} / {totalBubbles}
          </div>
        </div>
      </div>

      {/* 2. Authentic Matte Silicone Tray with 3D Card Flip */}
      <div
        ref={trayRef}
        className="flex-1 flex items-center justify-center w-full py-2 touch-none cursor-pointer"
        style={{ perspective: '1200px' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div
          className="relative transition-transform duration-500 ease-out flex flex-col items-center justify-center p-3 sm:p-6 rounded-[2.2rem] sm:rounded-[2.8rem] shadow-[0_24px_48px_rgba(0,0,0,0.6),inset_0_4px_8px_rgba(255,255,255,0.25)] border-4 border-white/30 touch-none"
          style={{
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            transformStyle: 'preserve-3d',
            background: 'linear-gradient(145deg, #334155, #1e293b)',
          }}
        >
          {pattern.map((row, r) => (
            <div key={r} className="flex gap-1.5 sm:gap-3.5 my-0.5 sm:my-1 pointer-events-none">
              {row.map((cell, c) => {
                if (cell === 0) {
                  return <div key={c} className="w-9 h-9 sm:w-12 sm:h-12" />;
                }

                const key = `${r}-${c}`;
                const isRawPopped = popped.has(key);
                const isVisualPopped = isFlipped ? !isRawPopped : isRawPopped;
                const paletteRow = activePalette.rows[r % activePalette.rows.length];
                const charIdx = (r * 6 + c) % EMBOSSED_CHARS.length;
                const char = EMBOSSED_CHARS[charIdx];

                return (
                  <div
                    key={c}
                    data-pop-key={key}
                    className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer select-none pointer-events-auto touch-none active:scale-95 transition-transform"
                    style={{
                      background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.25) 100%)',
                      boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.8), 0 1px 2px rgba(255,255,255,0.15)',
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      isPointerDownRef.current = true;
                      poppedInStrokeRef.current.clear();
                      if (soundEnabled) audioEngine.unlock();
                      handlePop(r, c);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (soundEnabled) audioEngine.unlock();
                      handlePop(r, c);
                    }}
                  >
                    {/* Authentic 3D Bi-Stable Silicone Dome */}
                    <div
                      className="w-7.5 h-7.5 sm:w-10 sm:h-10 rounded-full transition-transform duration-100 flex items-center justify-center relative select-none will-change-transform"
                      style={{
                        backgroundColor: paletteRow.fill,
                        transform: isVisualPopped ? 'scale(0.85) translateY(2px)' : 'scale(1.0) translateY(-2px)',
                        boxShadow: isVisualPopped
                          ? 'inset 0 6px 12px rgba(0,0,0,0.7), inset 0 -2px 4px rgba(255,255,255,0.3), 0 1px 2px rgba(0,0,0,0.4)'
                          : `0 6px 14px ${paletteRow.shadow}, inset 0 3px 5px rgba(255,255,255,0.9), inset 0 -4px 6px rgba(0,0,0,0.2)`,
                        border: isVisualPopped ? '1.5px solid rgba(0,0,0,0.3)' : '1px solid rgba(255,255,255,0.5)',
                      }}
                    >
                      {/* Silicone Circular Flex Ring */}
                      <div
                        className="rounded-full transition-transform duration-100 flex items-center justify-center will-change-transform"
                        style={{
                          width: isVisualPopped ? '16px' : '10px',
                          height: isVisualPopped ? '16px' : '10px',
                          border: isVisualPopped ? '2px solid rgba(255,255,255,0.35)' : 'none',
                          background: isVisualPopped ? 'rgba(0,0,0,0.15)' : 'transparent',
                        }}
                      >
                        {/* Embossed Character on Silicone Dome */}
                        <span
                          className="font-black text-[11px] pointer-events-none transition-opacity duration-100"
                          style={{
                            color: paletteRow.text,
                            opacity: isVisualPopped ? 0.35 : 0.85,
                            textShadow: isVisualPopped
                              ? 'none'
                              : '0 1px 2px rgba(0,0,0,0.2), 0 -1px 1px rgba(255,255,255,0.6)',
                          }}
                        >
                          {char}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* 3. Bottom Tactile Action Toolbar */}
      <div className="flex items-center justify-center gap-3 w-full max-w-sm px-2 pt-2">
        <button
          type="button"
          onClick={handleFlip}
          className="flex-1 py-2.5 px-4 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-black flex items-center justify-center gap-2 border border-white/15 backdrop-blur-md shadow-lg transition cursor-pointer"
        >
          <RotateCw className="w-4 h-4 text-amber-300" />
          <span>{isFlipped ? t('Flip Back') : t('Flip Over 3D')}</span>
        </button>

        <button
          type="button"
          onClick={handlePopAll}
          className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 active:scale-95 text-slate-950 text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition cursor-pointer"
        >
          <span>{t('Pop All')}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-slate-300 hover:text-white border border-white/15 backdrop-blur-md transition cursor-pointer"
          title={t('Reset')}
        >
          <Grid className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
