import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, RotateCw, Zap, Shield, Sparkles, Pause } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

type SpinnerSkin = 'brass' | 'rainbow' | 'carbon' | 'honey';
type BearingType = 'ceramic' | 'steel' | 'damped';

interface SkinConfig {
  name: string;
  bodyGradient: string;
  bodyBorder: string;
  bodyShadow: string;
  armShadow: string;
  weightBg: string;
  weightBorder: string;
  weightInner: string;
  coreCap: string;
  coreRing: string;
  blurGlow: string;
}

const SKINS: Record<SpinnerSkin, SkinConfig> = {
  brass: {
    name: 'Machined Brass',
    bodyGradient: 'from-amber-200 via-yellow-400 to-amber-600',
    bodyBorder: 'border-yellow-200/80',
    bodyShadow: 'shadow-[0_12px_28px_rgba(202,138,4,0.45),inset_0_2px_4px_rgba(255,255,255,0.8)]',
    armShadow: 'drop-shadow(0 8px 14px rgba(161,98,7,0.5))',
    weightBg: 'from-slate-200 via-slate-100 to-slate-400',
    weightBorder: 'border-slate-300',
    weightInner: 'bg-slate-700',
    coreCap: 'from-amber-300 via-yellow-100 to-amber-500',
    coreRing: 'border-yellow-300/80',
    blurGlow: 'rgba(234, 179, 8, 0.45)',
  },
  rainbow: {
    name: 'Titanium Iris',
    bodyGradient: 'from-pink-500 via-purple-500 to-cyan-400',
    bodyBorder: 'border-white/60',
    bodyShadow: 'shadow-[0_12px_28px_rgba(168,85,247,0.5),inset_0_2px_4px_rgba(255,255,255,0.7)]',
    armShadow: 'drop-shadow(0 8px 14px rgba(168,85,247,0.5))',
    weightBg: 'from-cyan-300 via-indigo-300 to-pink-300',
    weightBorder: 'border-white/50',
    weightInner: 'bg-purple-900',
    coreCap: 'from-purple-400 via-pink-200 to-cyan-300',
    coreRing: 'border-pink-300',
    blurGlow: 'rgba(236, 72, 153, 0.5)',
  },
  carbon: {
    name: 'Stealth Carbon',
    bodyGradient: 'from-slate-800 via-zinc-900 to-black',
    bodyBorder: 'border-cyan-400/40',
    bodyShadow: 'shadow-[0_12px_28px_rgba(0,0,0,0.8),inset_0_2px_3px_rgba(56,189,248,0.4)]',
    armShadow: 'drop-shadow(0 8px 16px rgba(0,0,0,0.8))',
    weightBg: 'from-slate-700 via-zinc-800 to-slate-900',
    weightBorder: 'border-cyan-400/60',
    weightInner: 'bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)]',
    coreCap: 'from-slate-800 via-zinc-900 to-black',
    coreRing: 'border-cyan-400/70',
    blurGlow: 'rgba(6, 182, 212, 0.45)',
  },
  honey: {
    name: 'Honey Amber',
    bodyGradient: 'from-amber-400 via-amber-500 to-orange-600',
    bodyBorder: 'border-amber-200/90',
    bodyShadow: 'shadow-[0_12px_28px_rgba(245,158,11,0.5),inset_0_2px_4px_rgba(255,255,255,0.9)]',
    armShadow: 'drop-shadow(0 8px 14px rgba(217,119,6,0.5))',
    weightBg: 'from-yellow-200 via-amber-300 to-orange-400',
    weightBorder: 'border-amber-300',
    weightInner: 'bg-amber-950',
    coreCap: 'from-amber-300 via-amber-100 to-orange-500',
    coreRing: 'border-amber-200',
    blurGlow: 'rgba(245, 158, 11, 0.5)',
  },
};

const BEARINGS: Record<BearingType, { label: string; friction: number; desc: string }> = {
  ceramic: { label: 'Ceramic Pro', friction: 0.993, desc: 'Ultra-low friction glide' },
  steel: { label: 'Steel Hybrid', friction: 0.988, desc: 'Balanced tactile feedback' },
  damped: { label: 'Damped', friction: 0.980, desc: 'Fast deceleration' },
};

export const PhysicsFidgetSpinnerToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [angle, setAngle] = useState<number>(0);
  const [rpm, setRpm] = useState<number>(0);
  const [maxRpm, setMaxRpm] = useState<number>(0);
  const [totalSpins, setTotalSpins] = useState<number>(0);
  const [spinSeconds, setSpinSeconds] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [skin, setSkin] = useState<SpinnerSkin>('brass');
  const [bearing, setBearing] = useState<BearingType>('ceramic');

  const velocityRef = useRef<number>(0);
  const lastAngleRef = useRef<number>(0);
  const animRef = useRef<number | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragCenterRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });
  const pointerHistoryRef = useRef<{ angle: number; time: number }[]>([]);
  const spinStartTimeRef = useRef<number | null>(null);

  const currentSkin = SKINS[skin];
  const currentBearing = BEARINGS[bearing];

  // Physics simulation loop
  useEffect(() => {
    let lastTickAngle = 0;

    const loop = () => {
      if (!isDraggingRef.current) {
        // Apply bearing friction
        velocityRef.current *= currentBearing.friction;

        // Stop jitter at very low speeds
        if (Math.abs(velocityRef.current) < 0.04) {
          velocityRef.current = 0;
          setIsSpinning(false);
          spinStartTimeRef.current = null;
        } else {
          setIsSpinning(true);
          if (!spinStartTimeRef.current) spinStartTimeRef.current = Date.now();
          setSpinSeconds(Math.floor((Date.now() - spinStartTimeRef.current) / 1000));
        }

        if (velocityRef.current !== 0) {
          setAngle((prev) => {
            const next = (prev + velocityRef.current) % 360;
            // Blade pass acoustic tick (every 120 degrees of rotation)
            if (Math.abs(next - lastTickAngle) >= 120 || (lastTickAngle > 300 && next < 60)) {
              lastTickAngle = next;
              audioEngine.playSpinnerTick(soundEnabled);
              triggerHaptic(8, hapticEnabled);
            }
            return next;
          });
        }
      }

      // Calculate RPM
      const currentRpm = Math.round((Math.abs(velocityRef.current) * 60) / 360 * 60);
      setRpm(currentRpm);
      if (currentRpm > 0) {
        setMaxRpm((prev) => Math.max(prev, currentRpm));
      }

      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [currentBearing.friction, soundEnabled, hapticEnabled]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    dragCenterRef.current = { cx, cy };

    const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
    const startAngle = (rad * 180) / Math.PI;
    lastAngleRef.current = startAngle;
    pointerHistoryRef.current = [{ angle: startAngle, time: Date.now() }];
    velocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const { cx, cy } = dragCenterRef.current;
    const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
    const curAngle = (rad * 180) / Math.PI;

    let diff = curAngle - lastAngleRef.current;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    const now = Date.now();
    pointerHistoryRef.current.push({ angle: curAngle, time: now });
    if (pointerHistoryRef.current.length > 5) pointerHistoryRef.current.shift();

    setAngle((prev) => (prev + diff) % 360);
    lastAngleRef.current = curAngle;
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    // Calculate release flick angular velocity from recent touch trajectory
    const history = pointerHistoryRef.current;
    if (history.length >= 2) {
      const first = history[0];
      const last = history[history.length - 1];
      const dt = Math.max(8, last.time - first.time);
      let dAngle = last.angle - first.angle;
      if (dAngle > 180) dAngle -= 360;
      if (dAngle < -180) dAngle += 360;

      // Impart realistic flick speed (clamped for stability)
      const releaseVelocity = (dAngle / dt) * 18;
      const clampedVelocity = Math.max(-65, Math.min(65, releaseVelocity));
      velocityRef.current = clampedVelocity;

      if (Math.abs(clampedVelocity) > 5) {
        setTotalSpins((prev) => prev + 1);
        spinStartTimeRef.current = Date.now();
        audioEngine.playSpinnerTick(soundEnabled);
        triggerHaptic(25, hapticEnabled);
      }
    }
  };

  const flickPower = (speed: number) => {
    velocityRef.current = speed;
    setTotalSpins((prev) => prev + 1);
    spinStartTimeRef.current = Date.now();
    audioEngine.playSpinnerTick(soundEnabled);
    triggerHaptic(35, hapticEnabled);
  };

  const stopSpinner = () => {
    velocityRef.current = 0;
    setIsSpinning(false);
    triggerHaptic(20, hapticEnabled);
  };

  // Blur intensity based on speed
  const blurOpacity = Math.min(0.85, rpm / 450);

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-md mx-auto select-none">
      {/* Top Header: RPM Speedometer, Record & Bearing Mode */}
      <div className="flex items-center justify-between w-full px-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-center shadow-inner">
            <Zap className={`w-4 h-4 ${rpm > 120 ? 'text-amber-400 animate-pulse' : 'text-slate-400'}`} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {t('RPM Tachometer')}
            </p>
            <p className="text-sm font-black text-slate-100 flex items-center gap-1.5">
              <span className="text-amber-400 text-base">{rpm}</span>
              <span className="text-[10px] text-slate-400">RPM</span>
              <span className="text-slate-500 font-bold ml-1">•</span>
              <span className="text-[11px] text-slate-400 font-semibold">{t('Max')}: {maxRpm}</span>
            </p>
          </div>
        </div>

        {/* Spin Duration & Total Counter */}
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{t('Spin Time')}</p>
          <p className="text-xs font-bold text-slate-300">
            {spinSeconds}s <span className="text-[10px] text-slate-500 font-semibold">({totalSpins} {t('spins')})</span>
          </p>
        </div>
      </div>

      {/* Skin & Bearing Pickers */}
      <div className="flex flex-wrap items-center justify-between w-full gap-2 px-1">
        {/* Skin Selector */}
        <div className="flex items-center gap-1 bg-slate-900/60 p-1 rounded-2xl border border-white/10 backdrop-blur-md shadow-inner">
          {(['brass', 'rainbow', 'carbon', 'honey'] as SpinnerSkin[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setSkin(s); triggerHaptic(12, hapticEnabled); }}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                skin === s
                  ? 'bg-white/20 text-white shadow-sm ring-1 ring-white/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t(SKINS[s].name)}
            </button>
          ))}
        </div>

        {/* Bearing Selector */}
        <div className="flex items-center gap-1 bg-slate-900/60 p-1 rounded-2xl border border-white/10 backdrop-blur-md">
          <Shield className="w-3.5 h-3.5 text-slate-400 ml-1.5 shrink-0" aria-hidden="true" />
          {(['ceramic', 'steel', 'damped'] as BearingType[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => { setBearing(b); triggerHaptic(12, hapticEnabled); }}
              className={`px-2 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                bearing === b
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t(BEARINGS[b].label)}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive 3D Fidget Spinner Arena */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'none' }}
        className="w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-gradient-to-b from-slate-900/80 via-slate-950/90 to-black/90 border-2 border-white/10 flex items-center justify-center cursor-grab active:cursor-grabbing relative shadow-[inset_0_4px_24px_rgba(0,0,0,0.8),0_16px_36px_rgba(0,0,0,0.5)] backdrop-blur-md"
      >
        {/* Subtle Radial Speed Trails / High-RPM Motion Blur Aura */}
        <div
          className="absolute inset-4 rounded-full transition-opacity duration-150 pointer-events-none"
          style={{
            background: `radial-gradient(circle, transparent 40%, ${currentSkin.blurGlow} 65%, transparent 75%)`,
            opacity: blurOpacity,
            filter: 'blur(10px)',
          }}
        />

        {/* Revolving Tri-Blade Spinner Body */}
        <div
          style={{
            transform: `rotate(${angle}deg)`,
            filter: currentSkin.armShadow,
          }}
          className="w-56 h-56 sm:w-64 sm:h-64 relative flex items-center justify-center pointer-events-none"
        >
          {/* 3 Ergonomic Symmetric Blades at 0, 120, 240 deg */}
          {[0, 120, 240].map((deg) => (
            <div
              key={deg}
              style={{ transform: `rotate(${deg}deg) translateY(-54px)` }}
              className="absolute flex flex-col items-center"
            >
              {/* Outer Counterweight Blade Housing */}
              <div
                className={`w-16 h-16 sm:w-18 sm:h-18 rounded-full border-2 bg-gradient-to-br ${currentSkin.bodyGradient} ${currentSkin.bodyBorder} ${currentSkin.bodyShadow} flex items-center justify-center relative`}
              >
                {/* Chamfer Top Rim Highlight */}
                <div className="absolute inset-0.5 rounded-full border border-white/40 pointer-events-none opacity-80" />

                {/* Precision Counterweight Bearing Ring Insert */}
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 bg-gradient-to-b ${currentSkin.weightBg} ${currentSkin.weightBorder} shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] flex items-center justify-center`}
                >
                  {/* Concentric Machined Inner Core */}
                  <div className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full ${currentSkin.weightInner} shadow-inner flex items-center justify-center`}>
                    <div className="w-1.5 h-1.5 rounded-full bg-white/40" />
                  </div>
                </div>
              </div>

              {/* Connecting Arm Neck Webbing */}
              <div
                className={`w-9 h-14 -mt-2 bg-gradient-to-b ${currentSkin.bodyGradient} border-x border-white/20 -z-10 shadow-md`}
              />
            </div>
          ))}

          {/* Central Precision Ball-Bearing Core Cap */}
          <div
            className={`w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-br ${currentSkin.coreCap} border-2 ${currentSkin.coreRing} shadow-[0_6px_16px_rgba(0,0,0,0.7),inset_0_2px_4px_rgba(255,255,255,0.8)] flex items-center justify-center z-20`}
          >
            {/* Concave Finger-Rest Thumb Dish */}
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-black/30 shadow-[inset_0_4px_8px_rgba(0,0,0,0.7)] flex items-center justify-center bg-black/15">
              <div className="w-4 h-4 rounded-full bg-white/30 border border-white/40 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-black/40" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Triggers: Flick Left, Brake, Flick Right */}
      <div className="flex items-center gap-2.5 w-full max-w-sm px-2">
        <button
          type="button"
          onClick={() => flickPower(-45)}
          className="flex-1 py-2.5 px-3 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border border-white/10 active:scale-95 backdrop-blur-md"
        >
          <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
          <span>{t('Power Spin')}</span>
        </button>

        <button
          type="button"
          onClick={stopSpinner}
          title={t('Brake spinner')}
          aria-label={t('Brake spinner')}
          className="py-2.5 px-4 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-400/30 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 active:scale-95 backdrop-blur-md"
        >
          <Pause className="w-3.5 h-3.5" />
          <span>{t('Brake')}</span>
        </button>

        <button
          type="button"
          onClick={() => flickPower(45)}
          className="flex-1 py-2.5 px-3 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border border-white/10 active:scale-95 backdrop-blur-md"
        >
          <span>{t('Power Spin')}</span>
          <RotateCw className="w-3.5 h-3.5 text-sky-400" />
        </button>
      </div>
    </div>
  );
};
