import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CircleDot, Gamepad2, Disc, Layers, Sparkles, RotateCcw } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

type ActiveFace = 'stone' | 'clicker' | 'joystick' | 'roller';
type StoneMineral = 'obsidian' | 'jade' | 'rose' | 'amber';

interface MineralConfig {
  name: string;
  stoneGradient: string;
  stoneBorder: string;
  dishGradient: string;
  glowColor: string;
  dotColor: string;
}

const MINERALS: Record<StoneMineral, MineralConfig> = {
  obsidian: {
    name: 'Obsidian Agate',
    stoneGradient: 'from-slate-800 via-zinc-900 to-black',
    stoneBorder: 'border-slate-700/80',
    dishGradient: 'from-black via-zinc-900 to-slate-900',
    glowColor: 'rgba(148, 163, 184, 0.45)',
    dotColor: 'bg-slate-500',
  },
  jade: {
    name: 'Imperial Jade',
    stoneGradient: 'from-emerald-700 via-emerald-800 to-teal-950',
    stoneBorder: 'border-emerald-600/70',
    dishGradient: 'from-emerald-950 via-teal-900 to-emerald-900',
    glowColor: 'rgba(52, 211, 153, 0.45)',
    dotColor: 'bg-emerald-400',
  },
  rose: {
    name: 'Rose Quartz',
    stoneGradient: 'from-rose-400 via-pink-600 to-rose-900',
    stoneBorder: 'border-pink-400/70',
    dishGradient: 'from-rose-950 via-pink-900 to-rose-900',
    glowColor: 'rgba(244, 114, 182, 0.45)',
    dotColor: 'bg-pink-400',
  },
  amber: {
    name: 'Baltic Amber',
    stoneGradient: 'from-amber-500 via-orange-600 to-amber-950',
    stoneBorder: 'border-amber-400/70',
    dishGradient: 'from-amber-950 via-orange-950 to-amber-900',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    dotColor: 'bg-amber-400',
  },
};

export const FidgetCubeWorryStoneToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [activeFace, setActiveFace] = useState<ActiveFace>('stone');
  const [mineral, setMineral] = useState<StoneMineral>('obsidian');

  // Stone rub states
  const [rubCount, setRubCount] = useState<number>(0);
  const [isRubbing, setIsRubbing] = useState<boolean>(false);
  const lastRubTimeRef = useRef<number>(0);

  // 5-Click Die states
  const [pressedBtn, setPressedBtn] = useState<number | null>(null);
  const [dieClicks, setDieClicks] = useState<number>(0);

  // Analog Joystick states
  const [joyOffset, setJoyOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyCenterRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });
  const isJoyDraggingRef = useRef<boolean>(false);

  // Roller states
  const [gearAngles, setGearAngles] = useState<[number, number, number]>([0, 0, 0]);
  const [ballDepressed, setBallDepressed] = useState<boolean>(false);

  const currentMineral = MINERALS[mineral];

  // Stone thumb rub handler
  const handleStoneRub = useCallback((e: React.PointerEvent) => {
    setIsRubbing(true);
    const now = Date.now();
    if (now - lastRubTimeRef.current > 120) {
      lastRubTimeRef.current = now;
      setRubCount((prev) => prev + 1);
      audioEngine.playStoneRub(soundEnabled);
      triggerHaptic(14, hapticEnabled);
    }
  }, [soundEnabled, hapticEnabled]);

  // 5-Die Button Click
  const handleDieBtn = (idx: number, isSilent: boolean) => {
    setPressedBtn(idx);
    setDieClicks((p) => p + 1);

    if (isSilent) {
      // Soft silicone silent button
      triggerHaptic(18, hapticEnabled);
    } else {
      // Audible mechanical snap
      audioEngine.playSwitch('blue', soundEnabled);
      triggerHaptic(32, hapticEnabled);
    }

    setTimeout(() => {
      setPressedBtn((cur) => (cur === idx ? null : cur));
    }, 110);
  };

  // Joystick pointer handlers
  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isJoyDraggingRef.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenterRef.current = {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
    };
    handleJoyMove(e);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isJoyDraggingRef.current) return;
    const { cx, cy } = joyCenterRef.current;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxRadius = 38;

    if (dist <= maxRadius) {
      setJoyOffset({ x: dx, y: dy });
    } else {
      const angle = Math.atan2(dy, dx);
      setJoyOffset({
        x: Math.cos(angle) * maxRadius,
        y: Math.sin(angle) * maxRadius,
      });
    }
  };

  const handleJoyUp = () => {
    if (!isJoyDraggingRef.current) return;
    isJoyDraggingRef.current = false;

    // Spring snap-back to center
    setJoyOffset({ x: 0, y: 0 });
    audioEngine.playSwitch('red', soundEnabled);
    triggerHaptic(22, hapticEnabled);
  };

  // Gear wheel roll handler
  const rollGear = (gearIdx: 0 | 1 | 2, delta: number) => {
    setGearAngles((prev) => {
      const next = [...prev] as [number, number, number];
      next[gearIdx] = (next[gearIdx] + delta) % 360;
      return next;
    });
    audioEngine.playGearClick(1.0 + gearIdx * 0.2, soundEnabled);
    triggerHaptic(10, hapticEnabled);
  };

  // Ball click handler
  const handleBallClick = () => {
    setBallDepressed(true);
    audioEngine.playSwitch('relay', soundEnabled);
    triggerHaptic(38, hapticEnabled);
    setTimeout(() => setBallDepressed(false), 140);
  };

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-5 w-full max-w-md mx-auto select-none">
      {/* Top Face Switcher Tabs */}
      <div className="flex items-center justify-between w-full px-2">
        <div className="flex items-center gap-1 bg-slate-900/70 p-1 rounded-2xl border border-white/10 backdrop-blur-md shadow-inner">
          {[
            { id: 'stone' as const, label: 'Worry Stone', icon: Disc },
            { id: 'clicker' as const, label: '5-Die Pad', icon: CircleDot },
            { id: 'joystick' as const, label: 'Analog Stick', icon: Gamepad2 },
            { id: 'roller' as const, label: 'Ball & Gears', icon: Layers },
          ].map((face) => {
            const Icon = face.icon;
            const isActive = activeFace === face.id;

            return (
              <button
                key={face.id}
                type="button"
                onClick={() => {
                  setActiveFace(face.id);
                  audioEngine.playSwitch('red', soundEnabled);
                  triggerHaptic(14, hapticEnabled);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-500 to-sky-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className={`${isActive ? 'inline' : 'hidden sm:inline'}`}>
                  {t(face.label)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Stats Indicator */}
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            {activeFace === 'stone' ? t('Strokes') : t('Interactions')}
          </p>
          <p className="text-xs font-black text-slate-200">
            {activeFace === 'stone' ? rubCount : dieClicks}
          </p>
        </div>
      </div>

      {/* Main Interactive Stage Box */}
      <div className="w-full rounded-3xl p-4 sm:p-6 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-slate-700/80 shadow-[0_24px_48px_rgba(0,0,0,0.6),inset_0_1px_2px_rgba(255,255,255,0.15)] flex flex-col items-center justify-center min-h-[240px] sm:min-h-[300px] relative">
        {/* FACE 1: Polished Natural Worry Stone */}
        {activeFace === 'stone' && (
          <div className="flex flex-col items-center gap-4 w-full animate-in zoom-in-95 duration-150">
            {/* Mineral Selector */}
            <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-2xl border border-white/10">
              {(['obsidian', 'jade', 'rose', 'amber'] as StoneMineral[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMineral(m); triggerHaptic(12, hapticEnabled); }}
                  title={MINERALS[m].name}
                  aria-label={MINERALS[m].name}
                  className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${MINERALS[m].dotColor} ${
                    mineral === m ? 'ring-2 ring-white scale-110 shadow-xs' : 'opacity-40 hover:opacity-100 hover:scale-105'
                  }`}
                />
              ))}
              <span className="text-[11px] font-bold text-slate-400 ml-1.5">{currentMineral.name}</span>
            </div>

            {/* Tumbled 3D River Stone with Smooth Thumb Groove */}
            <div
              onPointerDown={handleStoneRub}
              onPointerMove={(e) => { if (e.buttons === 1) handleStoneRub(e); }}
              onPointerUp={() => setIsRubbing(false)}
              onPointerLeave={() => setIsRubbing(false)}
              style={{ touchAction: 'none' }}
              className={`w-56 h-40 sm:w-64 sm:h-44 rounded-[50px] p-4 bg-gradient-to-br ${currentMineral.stoneGradient} border-2 ${currentMineral.stoneBorder} shadow-[0_16px_36px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.4)] flex items-center justify-center cursor-pointer relative transition-all duration-300 hover:scale-[1.02] active:scale-98`}
            >
              {/* Natural Mineral Vein Polish Sheen */}
              <div className="absolute top-2 left-8 w-32 h-6 rounded-full bg-white/20 rotate-[-12deg] blur-[1px] pointer-events-none" />

              {/* Deep Smooth Concave Carved Thumb Dish */}
              <div
                className={`w-36 h-24 rounded-[36px] bg-gradient-to-b ${currentMineral.dishGradient} border border-black/50 shadow-[inset_0_8px_16px_rgba(0,0,0,0.8),inset_0_-2px_4px_rgba(255,255,255,0.2)] flex items-center justify-center relative transition-shadow duration-200`}
                style={{
                  boxShadow: isRubbing
                    ? `inset 0 8px 16px rgba(0,0,0,0.8), 0 0 24px ${currentMineral.glowColor}`
                    : undefined,
                }}
              >
                {/* Friction Glow Core */}
                <div
                  className="w-16 h-10 rounded-full transition-opacity duration-150 pointer-events-none blur-[2px]"
                  style={{
                    backgroundColor: currentMineral.glowColor,
                    opacity: isRubbing ? 0.75 : 0.08,
                  }}
                />

                <span className="absolute bottom-2 text-[9px] font-bold text-slate-400/60 uppercase tracking-widest pointer-events-none">
                  {t('Rub Thumb')}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 font-semibold text-center">
              {rubCount > 0 ? `${rubCount} ${t('mindful strokes completed')}` : t('Rub your thumb gently along the smooth groove')}
            </p>
          </div>
        )}

        {/* FACE 2: 5-Click Die Pad */}
        {activeFace === 'clicker' && (
          <div className="flex flex-col items-center gap-4 w-full animate-in zoom-in-95 duration-150">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {t('Classic 5-Pip Die Face (3 Clicky, 2 Silent)')}
            </p>

            <div className="w-56 h-56 rounded-3xl bg-black/60 p-5 border border-slate-800 shadow-[inset_0_4px_12px_rgba(0,0,0,0.8)] relative grid grid-cols-3 grid-rows-3 gap-3">
              {[
                { idx: 0, isSilent: false, col: 'col-start-1 row-start-1' },
                { idx: 1, isSilent: true, col: 'col-start-3 row-start-1' },
                { idx: 2, isSilent: false, col: 'col-start-2 row-start-2' },
                { idx: 3, isSilent: true, col: 'col-start-1 row-start-3' },
                { idx: 4, isSilent: false, col: 'col-start-3 row-start-3' },
              ].map(({ idx, isSilent, col }) => {
                const isPressed = pressedBtn === idx;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleDieBtn(idx, isSilent)}
                    title={isSilent ? t('Silent silicone button') : t('Clicky mechanical button')}
                    className={`${col} w-11 h-11 rounded-full border-2 transition-all cursor-pointer flex items-center justify-center relative ${
                      isPressed
                        ? 'translate-y-1 shadow-[inset_0_3px_5px_rgba(0,0,0,0.8)] scale-95'
                        : isSilent
                        ? 'bg-slate-700/80 border-slate-600 text-slate-300 shadow-[0_4px_0_#1e293b,0_6px_8px_rgba(0,0,0,0.4)] hover:-translate-y-0.5'
                        : 'bg-gradient-to-b from-slate-200 to-slate-400 border-white text-slate-900 shadow-[0_4px_0_#475569,0_6px_8px_rgba(0,0,0,0.4)] hover:-translate-y-0.5'
                    }`}
                  >
                    <div className={`w-2.5 h-2.5 rounded-full ${
                      isSilent ? 'bg-slate-500' : 'bg-indigo-600'
                    }`} />
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] font-semibold text-slate-400">
              {t('White buttons click out loud • Dark buttons are silent silicone')}
            </p>
          </div>
        )}

        {/* FACE 3: 360° Analog Spring Thumbstick */}
        {activeFace === 'joystick' && (
          <div className="flex flex-col items-center gap-4 w-full animate-in zoom-in-95 duration-150">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {t('360° Spring-Loaded Analog Glide')}
            </p>

            <div
              onPointerDown={handleJoyDown}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyUp}
              onPointerCancel={handleJoyUp}
              style={{ touchAction: 'none' }}
              className="w-56 h-56 rounded-full bg-black/60 border-2 border-slate-800 shadow-[inset_0_6px_18px_rgba(0,0,0,0.9)] flex items-center justify-center cursor-grab active:cursor-grabbing relative"
            >
              {/* Center Rest Well */}
              <div className="w-20 h-20 rounded-full border border-slate-800/80 bg-slate-900/60 shadow-inner flex items-center justify-center pointer-events-none" />

              {/* Floating Thumbstick Mushroom Cap */}
              <div
                style={{
                  transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)`,
                  transition: isJoyDraggingRef.current ? 'none' : 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
                className="w-24 h-24 rounded-full bg-gradient-to-br from-slate-600 via-slate-700 to-slate-900 border-2 border-slate-500 shadow-[0_12px_24px_rgba(0,0,0,0.7),inset_0_2px_4px_rgba(255,255,255,0.4)] flex items-center justify-center absolute cursor-pointer pointer-events-none"
              >
                {/* Concentric Thumb Grip Grooves */}
                <div className="w-16 h-16 rounded-full border-2 border-slate-800/90 bg-slate-800 shadow-[inset_0_3px_6px_rgba(0,0,0,0.8)] flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full border border-slate-700 bg-slate-900/90 shadow-inner flex items-center justify-center">
                    <div className="w-4 h-4 rounded-full bg-slate-600 border border-slate-500" />
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[11px] font-semibold text-slate-400">
              {t('Tilt & glide the analog stick in any direction • Springs back automatically')}
            </p>
          </div>
        )}

        {/* FACE 4: Metal Ball & Ratchet Gears */}
        {activeFace === 'roller' && (
          <div className="flex flex-col items-center gap-5 w-full animate-in zoom-in-95 duration-150">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {t('Rolling Steel Sphere & 3 Clicky Gears')}
            </p>

            <div className="flex items-center justify-center gap-6 w-full max-w-xs">
              {/* Clickable Steel Sphere */}
              <button
                type="button"
                onClick={handleBallClick}
                title={t('Press steel ball bearing')}
                className={`w-20 h-20 rounded-full bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 border-2 border-white shadow-[0_8px_20px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.9)] flex items-center justify-center cursor-pointer transition-all relative ${
                  ballDepressed ? 'translate-y-1 scale-95 shadow-inner' : 'hover:-translate-y-0.5'
                }`}
              >
                {/* Specular curved reflection glint */}
                <div className="absolute top-2 left-3 w-6 h-3 rounded-full bg-white/95 rotate-[-30deg] blur-[0.4px] pointer-events-none" />
                <div className="w-2.5 h-2.5 rounded-full bg-black/20" />
              </button>

              {/* 3 Clicky Knurled Gears */}
              <div className="flex flex-col gap-2.5">
                {([0, 1, 2] as const).map((gearIdx) => (
                  <button
                    key={gearIdx}
                    type="button"
                    onClick={() => rollGear(gearIdx, 30)}
                    title={t('Spin ratchet gear')}
                    className="w-24 h-6 rounded-md bg-gradient-to-r from-slate-700 via-slate-600 to-slate-800 border border-slate-500 shadow-md flex items-center justify-around px-1 cursor-pointer transition-transform active:scale-95 overflow-hidden"
                  >
                    {/* Knurled Gear Teeth */}
                    {Array.from({ length: 6 }, (_, tIdx) => (
                      <div
                        key={tIdx}
                        className="w-1.5 h-4 bg-slate-900/80 rounded-xs shadow-inner"
                      />
                    ))}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] font-semibold text-slate-400">
              {t('Click the steel ball • Spin the 3 ratchet gears for satisfying teeth clicks')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
