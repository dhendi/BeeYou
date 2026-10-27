import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { Grid, Heart, Star, Layers, CircleDot, Zap, Waves, RotateCw, Sparkles } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

export type PopShape = 'grid' | 'heart' | 'star' | 'honeycomb' | 'turtle_shell' | 'dino_footprint' | 'lily_pad';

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

// Rich, tactile silicone colors with ambient lighting
export const SILICONE_ROWS = [
  { bg: 'from-[#ff758c] to-[#ff7eb3]', rim: '#f43f5e', well: '#881337', shadow: 'rgba(244,63,94,0.35)' },
  { bg: 'from-[#ff9f43] to-[#ffb142]', rim: '#f97316', well: '#7c2d12', shadow: 'rgba(249,115,22,0.35)' },
  { bg: 'from-[#ffd32a] to-[#ffdd59]', rim: '#eab308', well: '#713f12', shadow: 'rgba(234,179,8,0.35)' },
  { bg: 'from-[#10ac84] to-[#1dd1a1]', rim: '#10b981', well: '#064e3b', shadow: 'rgba(16,185,129,0.35)' },
  { bg: 'from-[#2e86de] to-[#54a0ff]', rim: '#0284c7', well: '#0c4a6e', shadow: 'rgba(2,132,199,0.35)' },
  { bg: 'from-[#9b59b6] to-[#af7ac5]', rim: '#9333ea', well: '#581c87', shadow: 'rgba(147,51,234,0.35)' },
  { bg: 'from-[#ff6b81] to-[#ff4757]', rim: '#ec4899', well: '#831843', shadow: 'rgba(236,72,153,0.35)' },
];

export const PopItToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const { activeTheme } = useApp();
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const [shape, setShape] = useState<PopShape>(
    isFrogTheme ? 'lily_pad' : isDinoTheme ? 'dino_footprint' : isTurtleTheme ? 'turtle_shell' : 'grid'
  );
  const [popped, setPopped] = useState<Set<string>>(new Set());
  const [isFlipped, setIsFlipped] = useState(false);
  const isPointerDownRef = useRef(false);

  const pattern = SHAPE_PATTERNS[shape];
  let totalBubbles = 0;
  pattern.forEach((row) => row.forEach((cell) => { if (cell === 1) totalBubbles++; }));

  const handlePop = (r: number, c: number) => {
    const key = `${r}-${c}`;
    const isCurrentlyPopped = popped.has(key);
    // When flipped, popping behaves reciprocally!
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
    triggerHaptic(poppingIn ? 26 : 18, hapticEnabled);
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
      onPointerDown={() => { isPointerDownRef.current = true; }}
      onPointerUp={() => { isPointerDownRef.current = false; }}
      onPointerLeave={() => { isPointerDownRef.current = false; }}
    >
      {/* 1. Top Shape Selector & Score Bar */}
      <div className="flex items-center justify-between w-full px-2 mb-2">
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

        <div className="flex items-center gap-2 pl-2">
          <div className="px-3 py-1 rounded-full bg-white/10 dark:bg-slate-800/80 border border-white/10 text-xs font-black text-amber-300">
            {poppedCount} / {totalBubbles}
          </div>
        </div>
      </div>

      {/* 2. 3D Silicone Pop-It Pad with Flip Container */}
      <div
        className="flex-1 flex items-center justify-center w-full py-2"
        style={{ perspective: '1200px' }}
      >
        <div
          className="relative transition-transform duration-500 ease-out flex flex-col items-center justify-center p-4 sm:p-5 rounded-[2.5rem] shadow-2xl border-4 border-white/20"
          style={{
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            transformStyle: 'preserve-3d',
            background: 'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 100%), #1e293b',
            boxShadow: '0 24px 48px -12px rgba(0,0,0,0.7), inset 0 3px 6px rgba(255,255,255,0.3), inset 0 -4px 8px rgba(0,0,0,0.5)',
          }}
        >
          {pattern.map((row, r) => (
            <div key={r} className="flex gap-2.5 sm:gap-3 my-1">
              {row.map((cell, c) => {
                if (cell === 0) {
                  return <div key={c} className="w-11 h-11 sm:w-12 sm:h-12" />;
                }

                const key = `${r}-${c}`;
                const isRawPopped = popped.has(key);
                // When flipped, the 3D visual perception inverts!
                const isVisualPopped = isFlipped ? !isRawPopped : isRawPopped;
                const palette = SILICONE_ROWS[r % SILICONE_ROWS.length];

                return (
                  <div
                    key={c}
                    className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer"
                    style={{
                      background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.2) 100%)',
                      boxShadow: 'inset 0 4px 6px rgba(0,0,0,0.7), 0 1px 1px rgba(255,255,255,0.1)',
                    }}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handlePop(r, c);
                    }}
                    onPointerEnter={() => {
                      if (isPointerDownRef.current) {
                        handlePop(r, c);
                      }
                    }}
                  >
                    {/* 3D Silicone Dome */}
                    <div
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all duration-150 flex items-center justify-center select-none"
                      style={{
                        background: isVisualPopped
                          ? `radial-gradient(circle at 50% 50%, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.1) 60%), linear-gradient(145deg, ${palette.rim}, ${palette.well})`
                          : `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 45%), linear-gradient(145deg, ${palette.rim}, ${palette.well})`,
                        transform: isVisualPopped ? 'scale(0.86) translateY(2px)' : 'scale(1) translateY(-1px)',
                        boxShadow: isVisualPopped
                          ? 'inset 0 5px 8px rgba(0,0,0,0.85), inset 0 -2px 4px rgba(255,255,255,0.2), 0 1px 2px rgba(0,0,0,0.4)'
                          : `0 6px 12px ${palette.shadow}, inset 0 2px 4px rgba(255,255,255,0.8), inset 0 -3px 6px rgba(0,0,0,0.35)`,
                        border: isVisualPopped ? '1.5px solid rgba(0,0,0,0.4)' : '1px solid rgba(255,255,255,0.4)',
                      }}
                    >
                      {/* Inner Silicone Flex Ring */}
                      <div
                        className="rounded-full transition-all duration-150"
                        style={{
                          width: isVisualPopped ? '14px' : '8px',
                          height: isVisualPopped ? '14px' : '8px',
                          border: isVisualPopped ? '2px solid rgba(255,255,255,0.25)' : 'none',
                          background: isVisualPopped ? 'transparent' : 'rgba(255,255,255,0.45)',
                          filter: isVisualPopped ? 'none' : 'blur(0.5px)',
                        }}
                      />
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
          <Sparkles className="w-4 h-4 stroke-[2.5]" />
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
