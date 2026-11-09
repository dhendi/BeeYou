import React, { useState, useRef, useCallback } from 'react';
import { RotateCcw, Palette, Zap } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

export type BubbleWrapSize = 'regular' | 'jumbo' | 'pocket';
export type BubbleWrapTint = 'clear' | 'berry' | 'mint' | 'amber';

export const BUBBLE_WRAP_CONFIG: Record<BubbleWrapSize, { rows: number; cols: number; bubbleClass: string; pitchBase: number; label: string }> = {
  regular: { rows: 6, cols: 6, bubbleClass: 'w-9 h-9 sm:w-11 sm:h-11', pitchBase: 1.0, label: 'Classic' },
  jumbo: { rows: 4, cols: 4, bubbleClass: 'w-14 h-14 sm:w-20 sm:h-20', pitchBase: 0.78, label: 'Jumbo Pouch' },
  pocket: { rows: 7, cols: 5, bubbleClass: 'w-8 h-8 sm:w-11 sm:h-11', pitchBase: 1.08, label: 'Pocket Roll' },
};

const TINT_THEMES: Record<BubbleWrapTint, {
  name: string;
  sheetBg: string;
  sheetBorder: string;
  bubbleUnpopped: string;
  specular: string;
  rimRing: string;
  poppedCrinkle: string;
  poppedCrease: string;
  glowShadow: string;
  accentText: string;
  dotColor: string;
}> = {
  clear: {
    name: 'Crystal Air',
    sheetBg: 'bg-gradient-to-b from-sky-900/10 via-slate-900/15 to-sky-950/25 border-sky-400/20 shadow-[inset_0_2px_12px_rgba(56,189,248,0.08)]',
    sheetBorder: 'border-sky-300/30',
    bubbleUnpopped: 'from-white/95 via-sky-100/60 to-sky-400/30 ring-sky-300/40',
    specular: 'bg-white/95',
    rimRing: 'border-white/50 bg-white/10',
    poppedCrinkle: 'bg-sky-950/20 border-sky-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.3)]',
    poppedCrease: '#38bdf8',
    glowShadow: 'shadow-[0_6px_14px_-2px_rgba(56,189,248,0.35),inset_0_2px_3px_rgba(255,255,255,0.9)]',
    accentText: 'text-sky-400',
    dotColor: 'bg-sky-400',
  },
  berry: {
    name: 'Neon Berry',
    sheetBg: 'bg-gradient-to-b from-fuchsia-900/10 via-slate-900/15 to-pink-950/25 border-pink-400/20 shadow-[inset_0_2px_12px_rgba(236,72,153,0.08)]',
    sheetBorder: 'border-pink-300/30',
    bubbleUnpopped: 'from-white/95 via-pink-100/60 to-fuchsia-400/30 ring-pink-300/40',
    specular: 'bg-white/95',
    rimRing: 'border-white/50 bg-white/10',
    poppedCrinkle: 'bg-pink-950/20 border-pink-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.3)]',
    poppedCrease: '#f472b6',
    glowShadow: 'shadow-[0_6px_14px_-2px_rgba(236,72,153,0.35),inset_0_2px_3px_rgba(255,255,255,0.9)]',
    accentText: 'text-pink-400',
    dotColor: 'bg-pink-400',
  },
  mint: {
    name: 'Eco Mint',
    sheetBg: 'bg-gradient-to-b from-emerald-900/10 via-slate-900/15 to-teal-950/25 border-emerald-400/20 shadow-[inset_0_2px_12px_rgba(16,185,129,0.08)]',
    sheetBorder: 'border-emerald-300/30',
    bubbleUnpopped: 'from-white/95 via-emerald-100/60 to-teal-400/30 ring-emerald-300/40',
    specular: 'bg-white/95',
    rimRing: 'border-white/50 bg-white/10',
    poppedCrinkle: 'bg-emerald-950/20 border-emerald-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.3)]',
    poppedCrease: '#34d399',
    glowShadow: 'shadow-[0_6px_14px_-2px_rgba(16,185,129,0.35),inset_0_2px_3px_rgba(255,255,255,0.9)]',
    accentText: 'text-emerald-400',
    dotColor: 'bg-emerald-400',
  },
  amber: {
    name: 'Solar Amber',
    sheetBg: 'bg-gradient-to-b from-amber-900/10 via-slate-900/15 to-orange-950/25 border-amber-400/20 shadow-[inset_0_2px_12px_rgba(245,158,11,0.08)]',
    sheetBorder: 'border-amber-300/30',
    bubbleUnpopped: 'from-white/95 via-amber-100/60 to-orange-400/30 ring-amber-300/40',
    specular: 'bg-white/95',
    rimRing: 'border-white/50 bg-white/10',
    poppedCrinkle: 'bg-amber-950/20 border-amber-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.3)]',
    poppedCrease: '#fbbf24',
    glowShadow: 'shadow-[0_6px_14px_-2px_rgba(245,158,11,0.35),inset_0_2px_3px_rgba(255,255,255,0.9)]',
    accentText: 'text-amber-400',
    dotColor: 'bg-amber-400',
  },
};

export const BubbleWrapToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [sizeMode, setSizeMode] = useState<BubbleWrapSize>('regular');
  const [tint, setTint] = useState<BubbleWrapTint>('clear');
  const [popped, setPopped] = useState<Set<string>>(new Set());
  const [recentBurst, setRecentBurst] = useState<string | null>(null);
  const [totalSessionPops, setTotalSessionPops] = useState<number>(0);
  const [sheetKey, setSheetKey] = useState<number>(0);
  const [isPointerDown, setIsPointerDown] = useState<boolean>(false);

  const sheetRef = useRef<HTMLDivElement>(null);
  const rafMovePendingRef = useRef(false);
  const lastPointerCoordsRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastPopTimeRef = useRef<Map<string, number>>(new Map());

  const cfg = BUBBLE_WRAP_CONFIG[sizeMode];
  const theme = TINT_THEMES[tint];
  const totalInSheet = cfg.rows * cfg.cols;

  const popBubble = useCallback((r: number, c: number) => {
    const key = `${r}-${c}`;
    const now = performance.now();
    const lastTime = lastPopTimeRef.current.get(key) || 0;
    if (now - lastTime < 180) {
      return;
    }
    lastPopTimeRef.current.set(key, now);

    if (popped.has(key)) {
      // Popped bubbles should not make a sound
      return;
    }

    setPopped((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
    setTotalSessionPops((prev) => prev + 1);
    setRecentBurst(key);
    setTimeout(() => {
      setRecentBurst((current) => (current === key ? null : current));
    }, 220);

    const pitchVar = cfg.pitchBase + ((r * cfg.cols + c) % 5) * 0.04 + (Math.random() * 0.08 - 0.04);
    audioEngine.playBubbleWrap(pitchVar, soundEnabled);
    triggerHaptic(sizeMode === 'jumbo' ? 40 : 24, hapticEnabled);
  }, [popped, cfg, soundEnabled, hapticEnabled, sizeMode]);

  // Recommendation 3: Pointer drag support with RAF throttling (smooth on low-spec phones)
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isPointerDown) return;
    lastPointerCoordsRef.current = { x: e.clientX, y: e.clientY };
    if (!rafMovePendingRef.current) {
      rafMovePendingRef.current = true;
      requestAnimationFrame(() => {
        rafMovePendingRef.current = false;
        const elem = document.elementFromPoint(lastPointerCoordsRef.current.x, lastPointerCoordsRef.current.y);
        const bubbleBtn = elem?.closest('[data-bubble-key]');
        if (bubbleBtn) {
          const key = bubbleBtn.getAttribute('data-bubble-key');
          if (key) {
            const [r, c] = key.split('-').map(Number);
            if (!isNaN(r) && !isNaN(c)) {
              popBubble(r, c);
            }
          }
        }
      });
    }
  };

  const handleFreshSheet = () => {
    setPopped(new Set());
    setRecentBurst(null);
    setSheetKey((prev) => prev + 1);
    audioEngine.playPlasticUnroll(soundEnabled);
    triggerHaptic(35, hapticEnabled);
  };

  const handlePopAll = () => {
    const unpopped: { r: number; c: number }[] = [];
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        const k = `${r}-${c}`;
        if (!popped.has(k)) unpopped.push({ r, c });
      }
    }
    if (unpopped.length === 0) return;

    // Rapid cascading firecracker pops
    unpopped.forEach((item, idx) => {
      setTimeout(() => {
        setPopped((prev) => new Set(prev).add(`${item.r}-${item.c}`));
        setTotalSessionPops((prev) => prev + 1);
        const pitch = cfg.pitchBase + (Math.random() * 0.3 - 0.15);
        audioEngine.playBubbleWrap(pitch, soundEnabled);
        triggerHaptic(14, hapticEnabled);
      }, idx * 22);
    });
  };

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-4 w-full max-w-xl mx-auto select-none">
      {/* Top Controls: Tint Picker, Size Selector & Stats */}
      <div className="flex flex-wrap items-center justify-between w-full gap-2 px-1">
        {/* Size Selection */}
        <div className="flex items-center gap-1 bg-slate-900/60 backdrop-blur-md p-1 rounded-2xl border border-white/10 shadow-inner">
          {(['regular', 'jumbo', 'pocket'] as BubbleWrapSize[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setSizeMode(mode);
                setPopped(new Set());
                setSheetKey((k) => k + 1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                sizeMode === mode
                  ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t(BUBBLE_WRAP_CONFIG[mode].label)}
            </button>
          ))}
        </div>

        {/* Tint Palette Selector */}
        <div className="flex items-center gap-1.5 bg-slate-900/60 backdrop-blur-md px-2.5 py-1.5 rounded-2xl border border-white/10">
          <Palette className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          {(['clear', 'berry', 'mint', 'amber'] as BubbleWrapTint[]).map((tId) => (
            <button
              key={tId}
              type="button"
              onClick={() => setTint(tId)}
              title={TINT_THEMES[tId].name}
              aria-label={TINT_THEMES[tId].name}
              className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${TINT_THEMES[tId].dotColor} ${
                tint === tId ? 'ring-2 ring-white scale-110 shadow-xs' : 'opacity-50 hover:opacity-100 hover:scale-105'
              }`}
            />
          ))}
        </div>

        {/* Pop Stats */}
        <div className="text-right ml-auto">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{t('Popped')}</p>
          <p className={`text-sm font-black ${theme.accentText} flex items-center justify-end gap-1`}>
            <span>{popped.size}</span>
            <span className="text-slate-500 font-semibold">/</span>
            <span className="text-slate-300">{totalInSheet}</span>
            <span className="text-[11px] font-bold text-slate-400 ml-1">({totalSessionPops} {t('total')})</span>
          </p>
        </div>
      </div>

      {/* Realistic Cellophane Packaging Air Sheet Container */}
      <div
        ref={sheetRef}
        key={sheetKey}
        onPointerDown={(e) => {
          setIsPointerDown(true);
          const elem = document.elementFromPoint(e.clientX, e.clientY);
          const bubbleBtn = elem?.closest('[data-bubble-key]');
          if (bubbleBtn) {
            const key = bubbleBtn.getAttribute('data-bubble-key');
            if (key) {
              const [r, c] = key.split('-').map(Number);
              if (!isNaN(r) && !isNaN(c)) popBubble(r, c);
            }
          }
        }}
        onPointerUp={() => setIsPointerDown(false)}
        onPointerLeave={() => setIsPointerDown(false)}
        onPointerCancel={() => setIsPointerDown(false)}
        onPointerMove={handlePointerMove}
        style={{ touchAction: 'none' }}
        className={`p-2.5 sm:p-5 rounded-3xl border-2 ${theme.sheetBg} ${theme.sheetBorder} relative overflow-hidden flex flex-col items-center justify-center gap-1.5 sm:gap-2.5 backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-top-3`}
      >
        {/* Subtle Cellophane Sheet Texture Sheen */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.04] to-transparent pointer-events-none" />

        {Array.from({ length: cfg.rows }, (_, r) => (
          <div key={r} className="flex gap-1.5 sm:gap-2.5 z-10">
            {Array.from({ length: cfg.cols }, (_, c) => {
              const key = `${r}-${c}`;
              const isPopped = popped.has(key);
              const isBursting = recentBurst === key;

              return (
                <div
                  key={c}
                  data-bubble-key={key}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setIsPointerDown(true);
                    popBubble(r, c);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    popBubble(r, c);
                  }}
                  className={`${cfg.bubbleClass} relative rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center active:scale-95`}
                >
                  {/* Outer Welded Heat Seal Rim */}
                  <div
                    className={`absolute inset-0 rounded-full border transition-all pointer-events-none ${
                      isPopped ? 'border-white/10 bg-black/10' : 'border-white/30 dark:border-white/20 bg-white/5'
                    }`}
                  />

                  {/* Popped State: Organic Deflated Crinkle Membrane */}
                  {isPopped ? (
                    <div
                      className={`w-[86%] h-[86%] rounded-full transition-all duration-200 flex items-center justify-center relative overflow-hidden ${theme.poppedCrinkle}`}
                    >
                      {/* Realistic Plastic Wrinkle Creases */}
                      <svg
                        className="w-full h-full p-1 opacity-70 pointer-events-none"
                        viewBox="0 0 40 40"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M8 20 Q18 24 32 18"
                          stroke={theme.poppedCrease}
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          opacity="0.6"
                        />
                        <path
                          d="M12 11 Q22 17 28 29"
                          stroke={theme.poppedCrease}
                          strokeWidth="1"
                          strokeLinecap="round"
                          opacity="0.45"
                        />
                        <path
                          d="M26 10 Q21 21 14 31"
                          stroke="#ffffff"
                          strokeWidth="0.8"
                          strokeLinecap="round"
                          opacity="0.35"
                        />
                      </svg>
                      {/* Center Rupture Dimple */}
                      <div className="absolute w-2.5 h-2.5 rounded-full bg-black/30 border border-white/10" />
                    </div>
                  ) : (
                    /* Unpopped State: 3D High-Gloss Translucent Cellophane Dome */
                    <div
                      className={`w-full h-full rounded-full transition-transform duration-100 relative bg-gradient-to-br ${theme.bubbleUnpopped} ring-1 ${theme.glowShadow} hover:scale-105 active:scale-95 flex items-center justify-center`}
                    >
                      {/* Curving Gloss Specular Reflection (Top-Left) */}
                      <div className="absolute top-1 left-1.5 w-3.5 h-1.5 rounded-full bg-white/95 rotate-[-30deg] shadow-[0_0_3px_rgba(255,255,255,0.9)] pointer-events-none" />
                      {/* Micro Specular Pinpoint */}
                      <div className="absolute top-2.5 left-1 w-1 h-1 rounded-full bg-white pointer-events-none" />
                      {/* Secondary Bottom Refraction Arc */}
                      <div className="absolute bottom-1 right-1.5 w-2.5 h-1 rounded-full bg-white/40 rotate-[35deg] pointer-events-none" />
                      {/* Inner Air Pocket Core */}
                      <div className="w-1/2 h-1/2 rounded-full border border-white/40 opacity-70 pointer-events-none" />
                    </div>
                  )}

                  {/* Micro Pop Burst Shockwave Ripple */}
                  {isBursting && (
                    <div className="absolute inset-0 rounded-full border-2 border-white animate-ping pointer-events-none opacity-80" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Action Triggers */}
      <div className="flex items-center gap-3 w-full max-w-sm px-2">
        <button
          type="button"
          onClick={handleFreshSheet}
          className="flex-1 py-2.5 px-4 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 border border-white/10 shadow-sm transition-all cursor-pointer active:scale-95 backdrop-blur-md"
        >
          <RotateCcw className="w-4 h-4 text-slate-300" />
          <span>{t('Fresh Sheet')}</span>
        </button>

        <button
          type="button"
          onClick={handlePopAll}
          className={`flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-sky-500/20 to-indigo-500/20 hover:from-sky-500/30 hover:to-indigo-500/30 text-white text-xs font-bold flex items-center justify-center gap-2 border border-white/20 shadow-sm transition-all cursor-pointer active:scale-95 backdrop-blur-md`}
        >
          <Zap className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>{t('Pop All')}</span>
        </button>
      </div>
    </div>
  );
};
