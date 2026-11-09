import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  RotateCcw,
  Plus,
  Trash2,
  Sparkles,
  Shuffle,
  Volume2,
  VolumeX,
  Palette,
  Check,
  Flame,
  Award,
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { DecisionWheelOption } from '../types';
import { t } from '../services/translator';
import { TurtleWoodenWheelSticker, DinoRexSticker, FrogMascotSticker } from './icons/JournalStickers';

function polarToXY(cx: number, cy: number, r: number, angle: number) {
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  };
}

// Gentle sensory-friendly mechanical click sound for wheel ticks
function playWheelTick(volume = 0.07) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(550 + Math.random() * 120, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.03);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.035);
    setTimeout(() => {
      try { ctx.close(); } catch (e) {}
    }, 50);
  } catch (e) {}
}

interface WheelPreset {
  id: string;
  name: string;
  icon: string;
  options: DecisionWheelOption[];
}

const PRESETS: WheelPreset[] = [
  {
    id: 'food',
    name: 'What to Eat?',
    icon: '🍕',
    options: [
      { id: 'f-1', label: 'Crispy Pizza', emoji: '🍕', color: '#ef4444' },
      { id: 'f-2', label: 'Mac & Cheese', emoji: '🧀', color: '#f59e0b' },
      { id: 'f-3', label: 'Nuggets & Fries', emoji: '🍗', color: '#f97316' },
      { id: 'f-4', label: 'Pasta Bowl', emoji: '🍝', color: '#8b5cf6' },
      { id: 'f-5', label: 'Crunchy Tacos', emoji: '🌮', color: '#10b981' },
      { id: 'f-6', label: 'Warm Soup', emoji: '🥣', color: '#06b6d4' },
    ],
  },
  {
    id: 'play',
    name: 'What to Play?',
    icon: '🎲',
    options: [
      { id: 'p-1', label: 'Lego Building', emoji: '🧱', color: '#3b82f6' },
      { id: 'p-2', label: 'Board Game', emoji: '🎲', color: '#8b5cf6' },
      { id: 'p-3', label: 'Video Game', emoji: '🎮', color: '#6366f1' },
      { id: 'p-4', label: 'Drawing & Art', emoji: '🎨', color: '#ec4899' },
      { id: 'p-5', label: 'Puzzle Time', emoji: '🧩', color: '#10b981' },
      { id: 'p-6', label: 'Outdoor Play', emoji: '🌳', color: '#14b8a6' },
    ],
  },
  {
    id: 'sensory',
    name: 'Sensory Reset',
    icon: '🧘',
    options: [
      { id: 's-1', label: 'Deep Breaths', emoji: '🌬️', color: '#06b6d4' },
      { id: 's-2', label: 'Weighted Blanket', emoji: '🛋️', color: '#6366f1' },
      { id: 's-3', label: 'Squishy Fidget', emoji: '🧸', color: '#ec4899' },
      { id: 's-4', label: 'Calm Music', emoji: '🎵', color: '#8b5cf6' },
      { id: 's-5', label: 'Dim Lights', emoji: '💡', color: '#f59e0b' },
      { id: 's-6', label: 'Gentle Stretch', emoji: '🧘', color: '#10b981' },
    ],
  },
  {
    id: 'story',
    name: 'Bedtime Story',
    icon: '📖',
    options: [
      { id: 'b-1', label: 'Space Voyage', emoji: '🚀', color: '#6366f1' },
      { id: 'b-2', label: 'Dino Safari', emoji: '🦖', color: '#10b981' },
      { id: 'b-3', label: 'Animal Tales', emoji: '🦁', color: '#f59e0b' },
      { id: 'b-4', label: 'Magic Castle', emoji: '🏰', color: '#a855f7' },
      { id: 'b-5', label: 'Deep Ocean', emoji: '🐋', color: '#06b6d4' },
      { id: 'b-6', label: 'Friendly Dragon', emoji: '🐲', color: '#ef4444' },
    ],
  },
  {
    id: 'decision',
    name: 'Yes / No / Maybe',
    icon: '🪙',
    options: [
      { id: 'd-1', label: 'Yes! Do It!', emoji: '👍', color: '#10b981' },
      { id: 'd-2', label: 'Not Right Now', emoji: '🛑', color: '#ef4444' },
      { id: 'd-3', label: 'Maybe In 10m', emoji: '⏳', color: '#f59e0b' },
      { id: 'd-4', label: 'Ask Grown-up', emoji: '🤝', color: '#6366f1' },
    ],
  },
  {
    id: 'movement',
    name: 'Movement Break',
    icon: '⚡',
    options: [
      { id: 'm-1', label: '10 Star Jumps', emoji: '⚡', color: '#f59e0b' },
      { id: 'm-2', label: 'Silly Dance', emoji: '💃', color: '#ec4899' },
      { id: 'm-3', label: 'Wall Pushups', emoji: '🧱', color: '#3b82f6' },
      { id: 'm-4', label: 'Bear Crawl', emoji: '🐻', color: '#10b981' },
      { id: 'm-5', label: 'Shake Wiggles', emoji: '🪇', color: '#8b5cf6' },
    ],
  },
];

const COLOR_PALETTE = [
  '#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6',
  '#14b8a6', '#f97316', '#06b6d4', '#e11d48', '#84cc16', '#a855f7'
];

const SUGGESTED_EMOJIS = ['🍕', '🎲', '🎨', '📖', '🧘', '🧱', '🎮', '🌳', '🎵', '⭐', '🚀', '🦖'];

export const DecisionWheelModal: React.FC = () => {
  const {
    showDecisionWheelModal,
    setShowDecisionWheelModal,
    decisionWheelConfig,
    updateDecisionWheelConfig,
    speak,
    announce,
    activeTheme,
  } = useApp();

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const [, setLangVersion] = useState(0);
  useEffect(() => {
    const handleLangChanged = () => setLangVersion((v) => v + 1);
    window.addEventListener('beeyou_lang_changed', handleLangChanged);
    return () => window.removeEventListener('beeyou_lang_changed', handleLangChanged);
  }, []);

  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [tickerAngle, setTickerAngle] = useState(0);
  const [winner, setWinner] = useState<DecisionWheelOption | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);

  // New option inputs
  const [newLabel, setNewLabel] = useState('');
  const [newEmoji, setNewEmoji] = useState('⭐');
  const [newColor, setNewColor] = useState('#6366f1');

  const animRef = useRef<number | null>(null);
  const startAngleRef = useRef(0);
  const totalSpinRef = useRef(0);
  const lastSliceIdxRef = useRef(-1);
  const tickerDecayRef = useRef(0);

  const options = decisionWheelConfig.options || [];
  const count = options.length;

  // Center & geometry
  const cx = 160, cy = 160, r = 138;
  const sliceAngle = count > 0 ? (2 * Math.PI) / count : 2 * Math.PI;
  const sliceDeg = count > 0 ? 360 / count : 360;

  // Active preset matching
  const activePresetId = useMemo(() => {
    return PRESETS.find((p) => {
      if (p.options.length !== options.length) return false;
      return p.options.every((opt, i) => opt.label === options[i]?.label);
    })?.id || null;
  }, [options]);

  const loadPreset = (preset: WheelPreset) => {
    if (spinning) return;
    setWinner(null);
    setRotation(0);
    updateDecisionWheelConfig({ options: preset.options });
    playChime('star');
  };

  const spin = useCallback(() => {
    if (spinning || count < 2) return;
    setWinner(null);
    setShowConfetti(false);
    setSpinning(true);
    playChime('star');

    // 5 to 9 full spins + random offset avoiding boundaries
    const extraSpins = 5 + Math.floor(Math.random() * 4);
    let randomOffset = Math.random() * 360;
    if (randomOffset % sliceDeg < 4 || randomOffset % sliceDeg > sliceDeg - 4) {
      randomOffset = (randomOffset + sliceDeg / 2) % 360;
    }
    const finalAngle = rotation + extraSpins * 360 + randomOffset;
    totalSpinRef.current = finalAngle;
    startAngleRef.current = rotation;
    lastSliceIdxRef.current = -1;
    tickerDecayRef.current = 0;

    const duration = 3800 + Math.random() * 600;
    const start = performance.now();

    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Smooth deceleration cubic curve
      const eased = 1 - Math.pow(1 - progress, 3.2);
      const current = startAngleRef.current + (totalSpinRef.current - startAngleRef.current) * eased;
      setRotation(current);

      // Check for peg collision against ticker needle
      const sliceIdx = Math.floor(current / sliceDeg);
      if (sliceIdx !== lastSliceIdxRef.current) {
        lastSliceIdxRef.current = sliceIdx;
        tickerDecayRef.current = -20; // Kick needle to the left
        if (soundEnabled) {
          playWheelTick(0.06);
        }
      }

      // Spring decay for the needle
      tickerDecayRef.current *= 0.72;
      setTickerAngle(tickerDecayRef.current);

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        setRotation(totalSpinRef.current);
        setTickerAngle(0);
        setSpinning(false);

        // Determine winning slice at top (12 o'clock)
        const localAngle = (360 - (totalSpinRef.current % 360)) % 360;
        const winnerIdx = Math.floor(localAngle / sliceDeg) % count;
        const winnerOption = options[winnerIdx];
        if (winnerOption) {
          setWinner(winnerOption);
          setShowConfetti(true);
          const chosenText = `${t('The wheel chose!')} ${t(winnerOption.label)}`;
          announce(chosenText);
          speak(winnerOption.label);
          playChime('complete');
        }
      }
    };
    animRef.current = requestAnimationFrame(animate);
  }, [spinning, count, rotation, sliceDeg, soundEnabled, options, announce, speak]);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  const addOption = () => {
    if (!newLabel.trim()) return;
    const newOpt: DecisionWheelOption = {
      id: `opt-${Date.now()}`,
      label: newLabel.trim(),
      emoji: newEmoji.trim() || '⭐',
      color: newColor,
    };
    updateDecisionWheelConfig({ options: [...options, newOpt] });
    setNewLabel('');
    setNewEmoji('⭐');
    // Rotate to next palette color
    const nextColorIdx = (COLOR_PALETTE.indexOf(newColor) + 1) % COLOR_PALETTE.length;
    setNewColor(COLOR_PALETTE[nextColorIdx]);
    playChime('tap');
  };

  const removeOption = (id: string) => {
    if (options.length <= 2) return;
    updateDecisionWheelConfig({ options: options.filter((o) => o.id !== id) });
    if (winner?.id === id) setWinner(null);
    playChime('tap');
  };

  const shuffleColors = () => {
    const shuffledPalette = [...COLOR_PALETTE].sort(() => Math.random() - 0.5);
    const updated = options.map((opt, i) => ({
      ...opt,
      color: shuffledPalette[i % shuffledPalette.length],
    }));
    updateDecisionWheelConfig({ options: updated });
    playChime('star');
  };

  const shuffleOrder = () => {
    const shuffled = [...options].sort(() => Math.random() - 0.5);
    updateDecisionWheelConfig({ options: shuffled });
    playChime('star');
  };

  const resetToDefault = () => {
    if (PRESETS[0]) {
      loadPreset(PRESETS[0]);
    }
  };

  if (!showDecisionWheelModal) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Decision Wheel')}
      className="fixed inset-0 z-[200] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={() => setShowDecisionWheelModal(false)}
    >
      <div
        className="bg-white w-full max-w-lg max-h-[calc(100dvh-2rem)] rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-3 pb-3 sm:py-3.5 bg-gradient-to-b from-slate-50 to-white border-b border-slate-100 flex flex-col shrink-0">
          {/* Mobile Sheet Grab Handle */}
          <div className="w-10 h-1.5 rounded-full bg-slate-300 mx-auto mb-2 sm:hidden shrink-0" aria-hidden="true" />

          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
              {isTurtleTheme && (
                <div className="w-9 h-9 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-center justify-center p-1 shadow-xs shrink-0">
                  <TurtleWoodenWheelSticker className="w-full h-full object-contain" />
                </div>
              )}
              {isDinoTheme && (
                <div className="w-9 h-9 rounded-2xl bg-green-100 border border-green-400 flex items-center justify-center p-1 shadow-xs shrink-0">
                  <DinoRexSticker className="w-full h-full object-contain" />
                </div>
              )}
              {isFrogTheme && (
                <div className="w-9 h-9 rounded-2xl bg-lime-100 border border-lime-400 flex items-center justify-center p-1 shadow-xs shrink-0">
                  <FrogMascotSticker className="w-full h-full object-contain" />
                </div>
              )}
              {!isTurtleTheme && !isDinoTheme && !isFrogTheme && (
                <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center shadow-xs shrink-0 font-black">
                  <Sparkles className="w-5 h-5 text-amber-600" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 truncate">
                  {isFrogTheme
                    ? t('Ribbit Pond Peaceful Spinner')
                    : isTurtleTheme
                    ? t('Wise Turtle Sanctuary Spinner')
                    : isDinoTheme
                    ? t('Dino Kingdom Jurassic Spinner')
                    : t('Choice Paralysis Helper')}
                </p>
                <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">
                  {t('Decision Wheel')}
                </h2>
              </div>
            </div>

            {/* Header Right Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Sound Toggle */}
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                title={soundEnabled ? t('Mute Sound') : t('Enable Sound')}
                aria-label={soundEnabled ? t('Mute Sound') : t('Enable Sound')}
                className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-all border ${
                  soundEnabled
                    ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                    : 'bg-slate-100 text-slate-400 border-slate-200'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {/* Edit Toggle */}
              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                  editMode
                    ? isFrogTheme
                      ? 'bg-lime-600 text-white border-lime-500'
                      : isDinoTheme
                      ? 'bg-green-600 text-white border-green-500'
                      : isTurtleTheme
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
              >
                {editMode ? t('Done') : t('Edit')}
              </button>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setShowDecisionWheelModal(false)}
                aria-label={t('Close')}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Choice Paralysis Presets Pill Scroller */}
          {!editMode && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 pb-0.5 no-scrollbar">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-0.5">
                {t('Presets')}:
              </span>
              {PRESETS.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs scale-102'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>{preset.icon}</span>
                    <span className="text-[11px] whitespace-nowrap">{t(preset.name)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 flex flex-col items-center gap-4">
          {!editMode ? (
            <>
              {/* Confetti Sparkles Burst Overlay */}
              {showConfetti && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden z-20 flex items-center justify-center">
                  {[...Array(24)].map((_, i) => {
                    const angle = (i * 360) / 24;
                    const dist = 90 + (i % 3) * 35;
                    const color = COLOR_PALETTE[i % COLOR_PALETTE.length];
                    const delay = (i % 6) * 0.05;
                    const size = 6 + (i % 4) * 3;
                    return (
                      <div
                        key={i}
                        className="absolute rounded-full animate-ping"
                        style={{
                          width: `${size}px`,
                          height: `${size}px`,
                          backgroundColor: color,
                          transform: `rotate(${angle}deg) translate(${dist}px)`,
                          animationDuration: '1.2s',
                          animationDelay: `${delay}s`,
                          opacity: 0.85,
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* 3D Wheel SVG Container */}
              <div className="relative flex items-center justify-center my-1 select-none">
                <svg
                  width={310}
                  height={310}
                  viewBox="0 0 320 320"
                  className="w-[280px] h-[280px] sm:w-[310px] sm:h-[310px] drop-shadow-xl overflow-visible"
                >
                  <defs>
                    {/* Metallic Outer Chassis Ring Gradients */}
                    <radialGradient id="wheelBezelGold" cx="50%" cy="50%" r="50%">
                      <stop offset="84%" stopColor="#d97706" />
                      <stop offset="90%" stopColor="#fef08a" />
                      <stop offset="96%" stopColor="#b45309" />
                      <stop offset="100%" stopColor="#78350f" />
                    </radialGradient>
                    <radialGradient id="wheelBezelTurtle" cx="50%" cy="50%" r="50%">
                      <stop offset="84%" stopColor="#047857" />
                      <stop offset="90%" stopColor="#6ee7b7" />
                      <stop offset="96%" stopColor="#065f46" />
                      <stop offset="100%" stopColor="#064e3b" />
                    </radialGradient>
                    <radialGradient id="wheelBezelDino" cx="50%" cy="50%" r="50%">
                      <stop offset="84%" stopColor="#15803d" />
                      <stop offset="90%" stopColor="#86efac" />
                      <stop offset="96%" stopColor="#166534" />
                      <stop offset="100%" stopColor="#14532d" />
                    </radialGradient>
                    <radialGradient id="wheelBezelFrog" cx="50%" cy="50%" r="50%">
                      <stop offset="84%" stopColor="#4d7c0f" />
                      <stop offset="90%" stopColor="#bef264" />
                      <stop offset="96%" stopColor="#3f6212" />
                      <stop offset="100%" stopColor="#365314" />
                    </radialGradient>

                    {/* 3D Spherical Brass Peg Gradient */}
                    <radialGradient id="brassPeg" cx="35%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="45%" stopColor="#fef08a" />
                      <stop offset="80%" stopColor="#ca8a04" />
                      <stop offset="100%" stopColor="#713f12" />
                    </radialGradient>

                    {/* Center Spindle Domed Gem */}
                    <radialGradient id="centerGemDome" cx="35%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="35%" stopColor="#c7d2fe" />
                      <stop offset="70%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#3730a3" />
                    </radialGradient>

                    {/* 3D Curved Surface Convex Vignette */}
                    <radialGradient id="wheelConvexVignette" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
                      <stop offset="55%" stopColor="#000000" stopOpacity="0" />
                      <stop offset="92%" stopColor="#000000" stopOpacity="0.15" />
                      <stop offset="100%" stopColor="#000000" stopOpacity="0.4" />
                    </radialGradient>

                    {/* Drop Shadow Filters */}
                    <filter id="hubDropShadow" x="-30%" y="-30%" width="160%" height="160%">
                      <feDropShadow dx="0" dy="5" stdDeviation="5" floodOpacity="0.38" />
                    </filter>
                    <filter id="pegDropShadow" x="-30%" y="-30%" width="160%" height="160%">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.4" />
                    </filter>
                    <filter id="needleDropShadow" x="-40%" y="-40%" width="180%" height="180%">
                      <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodOpacity="0.45" />
                    </filter>
                  </defs>

                  {/* Outer Bezel Rim (Stationary Chassis) */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={156}
                    fill={
                      isTurtleTheme
                        ? 'url(#wheelBezelTurtle)'
                        : isDinoTheme
                        ? 'url(#wheelBezelDino)'
                        : isFrogTheme
                        ? 'url(#wheelBezelFrog)'
                        : 'url(#wheelBezelGold)'
                    }
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={147}
                    fill="#0f172a"
                    stroke="#fde047"
                    strokeWidth={1.5}
                  />

                  {/* ROTATING ROTOR GROUP (Slices, Emojis, Labels & Boundary Pegs) */}
                  <g
                    id="wheel-rotor"
                    transform={`rotate(${rotation} ${cx} ${cy})`}
                    style={{ willChange: 'transform' }}
                  >
                    {options.map((opt, i) => {
                      const startA = sliceAngle * i - Math.PI / 2;
                      const endA = startA + sliceAngle;
                      const midA = startA + sliceAngle / 2;
                      const p1 = polarToXY(cx, cy, r, startA);
                      const p2 = polarToXY(cx, cy, r, endA);
                      const midDeg = (midA * 180) / Math.PI;
                      const isUpsideDown = midDeg > 90 && midDeg < 270;

                      return (
                        <g key={opt.id} id={`slice-${i}`}>
                          {/* Wedge Path */}
                          <path
                            d={
                              count === 1
                                ? `M ${cx} ${cy} m -${r} 0 a ${r} ${r} 0 1 1 ${r * 2} 0 a ${r} ${r} 0 1 1 -${r * 2} 0`
                                : `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${r} ${r} 0 0 1 ${p2.x} ${p2.y} Z`
                            }
                            fill={opt.color}
                            stroke="rgba(255, 255, 255, 0.95)"
                            strokeWidth={2}
                          />

                          {/* Radial Content Ray */}
                          <g transform={`rotate(${midDeg} ${cx} ${cy})`}>
                            {/* Option Emoji near rim */}
                            <text
                              x={cx + 112}
                              y={cy + 1}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={count > 8 ? 17 : 21}
                              filter="drop-shadow(0 1px 2px rgba(0,0,0,0.5))"
                              transform={isUpsideDown ? `rotate(180 ${cx + 112} ${cy + 1})` : undefined}
                              style={{ userSelect: 'none', pointerEvents: 'none' }}
                            >
                              {opt.emoji}
                            </text>

                            {/* Option Label along ray */}
                            {(() => {
                              const len = opt.label.length;
                              const fontSize = count > 8 ? 8 : (len > 14 ? 8.5 : (len > 10 ? 9.5 : 11));
                              const displayLabel = len > 17 ? `${opt.label.slice(0, 16)}…` : opt.label;
                              return (
                                <text
                                  x={cx + 68}
                                  y={cy + 1}
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fill="#ffffff"
                                  fontSize={fontSize}
                                  fontWeight="900"
                                  letterSpacing="0.2px"
                                  filter="drop-shadow(0 1px 3px rgba(0,0,0,0.8))"
                                  transform={isUpsideDown ? `rotate(180 ${cx + 68} ${cy + 1})` : undefined}
                                  style={{ userSelect: 'none', pointerEvents: 'none' }}
                                >
                                  {displayLabel}
                                </text>
                              );
                            })()}
                          </g>
                        </g>
                      );
                    })}

                    {/* Convex 3D Radial Vignette Overlay */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill="url(#wheelConvexVignette)"
                      pointerEvents="none"
                    />

                    {/* Brass Boundary Pegs (rotate with the wheel) */}
                    {options.map((_, i) => {
                      const angle = sliceAngle * i - Math.PI / 2;
                      const pegPos = polarToXY(cx, cy, 142, angle);
                      return (
                        <g key={`peg-${i}`} filter="url(#pegDropShadow)">
                          <circle cx={pegPos.x} cy={pegPos.y} r={3.8} fill="url(#brassPeg)" />
                          <circle cx={pegPos.x - 1} cy={pegPos.y - 1} r={1.2} fill="#ffffff" />
                        </g>
                      );
                    })}
                  </g>

                  {/* CENTER DOMED HUB (Stationary or with spin mascot) */}
                  <g filter="url(#hubDropShadow)">
                    {/* Outer Gold Bevel Ring */}
                    <circle cx={cx} cy={cy} r={31} fill="#d97706" />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={28}
                      fill={
                        isTurtleTheme
                          ? 'url(#wheelBezelTurtle)'
                          : isDinoTheme
                          ? 'url(#wheelBezelDino)'
                          : isFrogTheme
                          ? 'url(#wheelBezelFrog)'
                          : 'url(#wheelBezelGold)'
                      }
                    />
                    {/* Inner Domed Cap */}
                    <circle cx={cx} cy={cy} r={23} fill="url(#centerGemDome)" />

                    {/* Central Icon / Star / Theme Mascot */}
                    {isTurtleTheme ? (
                      <g transform={`translate(${cx - 14}, ${cy - 14})`}>
                        <TurtleWoodenWheelSticker className="w-7 h-7 object-contain" />
                      </g>
                    ) : isDinoTheme ? (
                      <g transform={`translate(${cx - 13}, ${cy - 13})`}>
                        <DinoRexSticker className="w-6.5 h-6.5 object-contain" />
                      </g>
                    ) : isFrogTheme ? (
                      <g transform={`translate(${cx - 13}, ${cy - 13})`}>
                        <FrogMascotSticker className="w-6.5 h-6.5 object-contain" />
                      </g>
                    ) : (
                      <path
                        d={`M ${cx} ${cy - 9} L ${cx + 2.8} ${cy - 2.8} L ${cx + 9} ${cy - 2.8} L ${cx + 4.5} ${cy + 1.8} L ${cx + 6.3} ${cy + 8} L ${cx} ${cy + 4.5} L ${cx - 6.3} ${cy + 8} L ${cx - 4.5} ${cy + 1.8} L ${cx - 9} ${cy - 2.8} L ${cx - 2.8} ${cy - 2.8} Z`}
                        fill="#fef08a"
                        filter="drop-shadow(0 1px 2px rgba(0,0,0,0.5))"
                      />
                    )}
                    {/* Center Chrome Dot */}
                    <circle cx={cx} cy={cy} r={3} fill="#ffffff" />
                  </g>

                  {/* 3D MECHANICAL TICKER NEEDLE (with spring deflection physics) */}
                  <g
                    filter="url(#needleDropShadow)"
                    transform={`rotate(${tickerAngle} ${cx} 12)`}
                    style={{ transition: spinning ? 'none' : 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                  >
                    {/* Needle Shadow Outline */}
                    <path
                      d={`M ${cx - 11} 6 L ${cx + 11} 6 L ${cx} 34 Z`}
                      fill="#7f1d1d"
                    />
                    {/* Glossy Red Blade */}
                    <path
                      d={`M ${cx - 9} 7 L ${cx + 9} 7 L ${cx} 31 Z`}
                      fill="#ef4444"
                    />
                    {/* Center Highlight Streak */}
                    <polygon
                      points={`${cx - 4},8 ${cx},8 ${cx},26 ${cx - 2},26`}
                      fill="rgba(255, 255, 255, 0.45)"
                    />
                    {/* Top Brass Pivot Screw */}
                    <circle cx={cx} cy={10} r={5.5} fill="url(#brassPeg)" />
                    <circle cx={cx - 1.2} cy={8.8} r={1.6} fill="#ffffff" />
                  </g>
                </svg>
              </div>

              {/* Winner Reveal Card */}
              {winner && !spinning && (
                <div
                  className={`text-center px-5 py-4 rounded-3xl ${
                    isFrogTheme
                      ? 'bg-gradient-to-br from-lime-50 via-emerald-50 to-teal-100 border-2 border-lime-400'
                      : isTurtleTheme
                      ? 'bg-gradient-to-br from-emerald-50 to-teal-100 border-2 border-emerald-300'
                      : isDinoTheme
                      ? 'bg-gradient-to-br from-green-50 via-emerald-50 to-amber-100 border-2 border-green-400'
                      : 'bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-100 border-2 border-amber-300'
                  } w-full shadow-md animate-in zoom-in-95 duration-200 flex flex-col items-center gap-1.5`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-800">
                    <Award className="w-4 h-4 text-amber-600" />
                    <span>{t('The wheel chose!')}</span>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-3xl sm:text-4xl filter drop-shadow-sm">{winner.emoji}</span>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-900">{t(winner.label)}</h3>
                  </div>
                  {/* Winner Quick Action Buttons */}
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      type="button"
                      onClick={spin}
                      className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 shadow-xs cursor-pointer flex items-center gap-1.5 active:scale-95 transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('Spin Again')}</span>
                    </button>
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(winner.id)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-red-50 text-red-600 text-xs font-bold border border-red-200 shadow-xs cursor-pointer flex items-center gap-1.5 active:scale-95 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('Pick Next / Remove')}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Main Spin Button */}
              <button
                type="button"
                onClick={spin}
                disabled={spinning || count < 2}
                className={`w-full py-3.5 sm:py-4 rounded-3xl ${
                  isFrogTheme
                    ? 'bg-gradient-to-r from-lime-600 via-emerald-600 to-teal-600 hover:from-lime-500 hover:to-teal-500 shadow-lime-300/60'
                    : isTurtleTheme
                    ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-300/60'
                    : isDinoTheme
                    ? 'bg-gradient-to-r from-green-600 via-emerald-600 to-amber-600 hover:from-green-500 hover:to-amber-500 shadow-green-300/60'
                    : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 shadow-indigo-300/60'
                } text-white font-black text-lg sm:text-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-2.5`}
              >
                <RotateCcw className={`w-6 h-6 ${spinning ? 'animate-spin' : ''}`} />
                <span>{spinning ? t('Spinning...') : t('Spin the Wheel!')}</span>
              </button>
            </>
          ) : (
            /* Enhanced In-Place Edit Mode */
            <div className="w-full space-y-4">
              {/* Presets Grid */}
              <div className="space-y-1.5">
                <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                  {t('Quick Presets')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => loadPreset(p)}
                      className={`p-2 rounded-2xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                        activePresetId === p.id
                          ? 'bg-indigo-50 border-indigo-400 text-indigo-900 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-lg">{p.icon}</span>
                      <span className="text-xs font-bold truncate">{t(p.name)}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Add New Option Bar */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                  {t('Add New Option')}
                </p>
                <div className="flex gap-2">
                  {/* Emoji selector */}
                  <input
                    type="text"
                    value={newEmoji}
                    onChange={(e) => setNewEmoji(e.target.value)}
                    className="w-12 text-center border border-slate-300 rounded-xl px-2 py-2 text-base font-bold bg-white"
                    placeholder="⭐"
                    maxLength={2}
                  />
                  {/* Label */}
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder={t('Option name (e.g. Play Outside)')}
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold bg-white"
                    onKeyDown={(e) => e.key === 'Enter' && addOption()}
                  />
                  {/* Add button */}
                  <button
                    type="button"
                    onClick={addOption}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer transition-all flex items-center gap-1 active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">{t('Add')}</span>
                  </button>
                </div>

                {/* Quick Emoji Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                  <span className="text-[10px] font-bold text-slate-400 shrink-0">{t('Suggestions')}:</span>
                  {SUGGESTED_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setNewEmoji(em)}
                      className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center cursor-pointer transition-all ${
                        newEmoji === em ? 'bg-indigo-100 scale-110 shadow-xs' : 'bg-white hover:bg-slate-200'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              {/* Existing Options List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                    {t('Current Slices')} ({options.length})
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={shuffleColors}
                      title={t('Shuffle Colors')}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer transition-colors"
                    >
                      <Palette className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={shuffleOrder}
                      title={t('Shuffle Slices')}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer transition-colors"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={resetToDefault}
                      title={t('Reset to Default')}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-slate-100 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                  {options.map((opt, i) => (
                    <div
                      key={opt.id}
                      className="flex items-center gap-2 p-2 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:border-slate-300 transition-colors"
                    >
                      {/* Color Swatch / Cycle */}
                      <button
                        type="button"
                        onClick={() => {
                          const currentIdx = COLOR_PALETTE.indexOf(opt.color);
                          const nextColor = COLOR_PALETTE[(currentIdx + 1) % COLOR_PALETTE.length];
                          const updated = options.map((o) => (o.id === opt.id ? { ...o, color: nextColor } : o));
                          updateDecisionWheelConfig({ options: updated });
                        }}
                        style={{ backgroundColor: opt.color }}
                        title={t('Tap to change color')}
                        className="w-6 h-6 rounded-full shrink-0 shadow-xs cursor-pointer border border-white hover:scale-110 transition-transform"
                      />

                      {/* Emoji Input */}
                      <input
                        type="text"
                        value={opt.emoji}
                        onChange={(e) => {
                          const val = e.target.value;
                          const updated = options.map((o) => (o.id === opt.id ? { ...o, emoji: val } : o));
                          updateDecisionWheelConfig({ options: updated });
                        }}
                        className="w-8 text-center border border-slate-200 rounded-lg text-sm font-bold py-1 bg-slate-50"
                        maxLength={2}
                      />

                      {/* Label Input */}
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => {
                          const val = e.target.value;
                          const updated = options.map((o) => (o.id === opt.id ? { ...o, label: val } : o));
                          updateDecisionWheelConfig({ options: updated });
                        }}
                        className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-bold text-slate-800 bg-slate-50"
                      />

                      {/* Trash Button */}
                      <button
                        type="button"
                        onClick={() => removeOption(opt.id)}
                        disabled={options.length <= 2}
                        title={options.length <= 2 ? t('Wheel requires at least 2 options') : t('Delete option')}
                        className="p-1.5 text-slate-400 hover:text-red-500 disabled:opacity-20 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
