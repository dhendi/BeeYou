import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, RotateCw, Zap, Shield, Pause } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

type SpinnerSkin = 'brass' | 'rainbow' | 'carbon' | 'honey';
type BearingType = 'ceramic' | 'steel' | 'damped';

interface SkinConfig {
  name: string;
  bodyGradient: string;
  bodyBorder: string;
  armShadow: string;
  bearingRing: string;
  ballColor: string;
  capGradient: string;
  capBorder: string;
  glowColor: string;
}

const SKINS: Record<SpinnerSkin, SkinConfig> = {
  brass: {
    name: 'Machined Brass',
    bodyGradient: 'from-amber-300 via-yellow-400 to-amber-600',
    bodyBorder: 'border-yellow-200/90',
    armShadow: 'drop-shadow(0 14px 20px rgba(180,83,9,0.55))',
    bearingRing: 'from-slate-300 via-slate-100 to-slate-400 border-slate-400',
    ballColor: 'from-white via-slate-200 to-slate-400',
    capGradient: 'from-amber-200 via-yellow-300 to-amber-500',
    capBorder: 'border-yellow-200',
    glowColor: 'rgba(234, 179, 8, 0.5)',
  },
  rainbow: {
    name: 'Titanium Iris',
    bodyGradient: 'from-pink-500 via-purple-500 to-cyan-400',
    bodyBorder: 'border-white/70',
    armShadow: 'drop-shadow(0 14px 20px rgba(168,85,247,0.55))',
    bearingRing: 'from-indigo-300 via-pink-200 to-cyan-300 border-white/60',
    ballColor: 'from-white via-cyan-100 to-slate-300',
    capGradient: 'from-purple-400 via-pink-300 to-cyan-300',
    capBorder: 'border-pink-200',
    glowColor: 'rgba(236, 72, 153, 0.5)',
  },
  carbon: {
    name: 'Stealth Carbon',
    bodyGradient: 'from-slate-800 via-zinc-900 to-black',
    bodyBorder: 'border-cyan-400/50',
    armShadow: 'drop-shadow(0 14px 24px rgba(0,0,0,0.85))',
    bearingRing: 'from-slate-700 via-zinc-800 to-slate-900 border-cyan-400/70',
    ballColor: 'from-cyan-100 via-slate-200 to-cyan-400',
    capGradient: 'from-slate-800 via-zinc-900 to-black',
    capBorder: 'border-cyan-400/80',
    glowColor: 'rgba(6, 182, 212, 0.5)',
  },
  honey: {
    name: 'Honey Amber',
    bodyGradient: 'from-amber-400 via-amber-500 to-orange-600',
    bodyBorder: 'border-amber-200/90',
    armShadow: 'drop-shadow(0 14px 20px rgba(217,119,6,0.55))',
    bearingRing: 'from-amber-200 via-orange-300 to-amber-400 border-amber-300',
    ballColor: 'from-white via-amber-100 to-slate-300',
    capGradient: 'from-amber-300 via-amber-100 to-orange-500',
    capBorder: 'border-amber-200',
    glowColor: 'rgba(245, 158, 11, 0.5)',
  },
};

const BEARINGS: Record<BearingType, { label: string; friction: number }> = {
  ceramic: { label: 'Ceramic Pro (Low Friction)', friction: 0.994 },
  steel: { label: 'Steel Hybrid', friction: 0.988 },
  damped: { label: 'Damped', friction: 0.980 },
};

export const PhysicsFidgetSpinnerToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [rpm, setRpm] = useState<number>(0);
  const [maxRpm, setMaxRpm] = useState<number>(0);
  const [spinSeconds, setSpinSeconds] = useState<number>(0);
  const [skin, setSkin] = useState<SpinnerSkin>('brass');
  const [bearing, setBearing] = useState<BearingType>('ceramic');

  // Recommendation 2: Direct DOM transform ref & angle ref (eliminates 60fps React re-renders)
  const angleRef = useRef<number>(0);
  const spinnerBladeRef = useRef<HTMLDivElement | null>(null);
  const blurAuraRef = useRef<HTMLDivElement | null>(null);
  const lastUiUpdateRef = useRef<number>(0);

  const velocityRef = useRef<number>(0);
  const lastAngleRef = useRef<number>(0);
  const animRef = useRef<number | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragCenterRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });
  const touchHistoryRef = useRef<{ angle: number; time: number }[]>([]);
  const spinStartRef = useRef<number | null>(null);

  const currentSkin = SKINS[skin];
  const currentBearing = BEARINGS[bearing];

  // Physics loop with Direct DOM transforms
  useEffect(() => {
    let lastTickAngle = 0;

    const loop = () => {
      const now = Date.now();

      if (!isDraggingRef.current) {
        // Apply bearing friction
        velocityRef.current *= currentBearing.friction;

        if (Math.abs(velocityRef.current) < 0.04) {
          velocityRef.current = 0;
          spinStartRef.current = null;
        }

        if (velocityRef.current !== 0) {
          angleRef.current = (angleRef.current + velocityRef.current) % 360;

          // Acoustic bearing tick on blade pass
          if (Math.abs(angleRef.current - lastTickAngle) >= 120 || (lastTickAngle > 300 && angleRef.current < 60)) {
            lastTickAngle = angleRef.current;
            audioEngine.playSpinnerTick(soundEnabled);
            triggerHaptic(8, hapticEnabled);
          }

          // Direct DOM transform without triggering React state re-render
          if (spinnerBladeRef.current) {
            spinnerBladeRef.current.style.transform = `rotate(${angleRef.current}deg)`;
          }
        }
      }

      // Throttled UI stats update (every 120ms instead of every frame)
      if (now - lastUiUpdateRef.current >= 120) {
        lastUiUpdateRef.current = now;
        const currentRpm = Math.round((Math.abs(velocityRef.current) * 60) / 360 * 60);
        setRpm(currentRpm);
        if (currentRpm > 0) {
          setMaxRpm((prev) => Math.max(prev, currentRpm));
        }
        if (spinStartRef.current) {
          setSpinSeconds(Math.floor((now - spinStartRef.current) / 1000));
        }

        // Direct opacity update for blur aura
        if (blurAuraRef.current) {
          blurAuraRef.current.style.opacity = String(Math.min(0.85, currentRpm / 450));
        }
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
    touchHistoryRef.current = [{ angle: startAngle, time: Date.now() }];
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
    touchHistoryRef.current.push({ angle: curAngle, time: now });
    if (touchHistoryRef.current.length > 5) touchHistoryRef.current.shift();

    angleRef.current = (angleRef.current + diff) % 360;
    if (spinnerBladeRef.current) {
      spinnerBladeRef.current.style.transform = `rotate(${angleRef.current}deg)`;
    }
    lastAngleRef.current = curAngle;
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    // Calculate angular flick momentum
    const history = touchHistoryRef.current;
    if (history.length >= 2) {
      const first = history[0];
      const last = history[history.length - 1];
      const dt = Math.max(8, last.time - first.time);
      let dAngle = last.angle - first.angle;
      if (dAngle > 180) dAngle -= 360;
      if (dAngle < -180) dAngle += 360;

      const releaseVelocity = (dAngle / dt) * 18;
      const clamped = Math.max(-65, Math.min(65, releaseVelocity));
      velocityRef.current = clamped;

      if (Math.abs(clamped) > 5) {
        spinStartRef.current = Date.now();
        audioEngine.playSpinnerTick(soundEnabled);
        triggerHaptic(25, hapticEnabled);
      }
    }
  };

  const flickPower = (speed: number) => {
    velocityRef.current = speed;
    spinStartRef.current = Date.now();
    audioEngine.playSpinnerTick(soundEnabled);
    triggerHaptic(35, hapticEnabled);
  };

  const brakeSpinner = () => {
    velocityRef.current = 0;
    triggerHaptic(20, hapticEnabled);
  };

  // Ball bearings inside the center 608 race (8 steel spheres revolving)
  const centerBallBearingCount = 8;
  const outerBallBearingCount = 6;
  const blurOpacity = Math.min(0.85, rpm / 450);

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-4 w-full max-w-md mx-auto select-none">
      {/* Top Header: RPM Tachometer, Duration, Max Speed */}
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

        {/* Spin Duration */}
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{t('Spin Time')}</p>
          <p className="text-xs font-mono font-bold text-slate-300">{spinSeconds}s</p>
        </div>
      </div>

      {/* Skin & Bearing Type Switchers */}
      <div className="flex flex-wrap items-center justify-between w-full gap-2 px-1">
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
              {t(b)}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive 3D Fidget Spinner Arena (Multi-Race Steel Ball Bearings) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'none' }}
        className="w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-gradient-to-b from-slate-900 via-slate-950 to-black border-2 border-white/10 flex items-center justify-center cursor-grab active:cursor-grabbing relative shadow-[inset_0_4px_24px_rgba(0,0,0,0.8),0_16px_36px_rgba(0,0,0,0.6)] backdrop-blur-md"
      >
        {/* Optical Speed Motion Blur Aura when spinning fast */}
        <div
          ref={blurAuraRef}
          className="absolute inset-4 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle, transparent 40%, ${currentSkin.glowColor} 65%, transparent 75%)`,
            opacity: blurOpacity,
            filter: 'blur(10px)',
          }}
        />

        {/* Revolving Spinner Tri-Blade Assembly (Direct GPU Composited Transform) */}
        <div
          ref={spinnerBladeRef}
          style={{
            transform: `rotate(${angleRef.current}deg)`,
            filter: currentSkin.armShadow,
          }}
          className="w-56 h-56 sm:w-64 sm:h-64 scale-[0.80] sm:scale-100 origin-center relative flex items-center justify-center pointer-events-none will-change-transform"
        >
          {/* 3 Symmetric Weighted Arms at 0, 120, 240 deg */}
          {[0, 120, 240].map((deg) => (
            <div
              key={deg}
              style={{ transform: `rotate(${deg}deg) translateY(-54px)` }}
              className="absolute flex flex-col items-center"
            >
              {/* Arm Outer Housing with Metallic Chamfers */}
              <div
                className={`w-16 h-16 sm:w-18 sm:h-18 rounded-full border-2 bg-gradient-to-br ${currentSkin.bodyGradient} ${currentSkin.bodyBorder} shadow-[0_8px_16px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.7)] flex items-center justify-center relative`}
              >
                {/* Outer 608 Counterweight Bearing Assembly */}
                <div
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 bg-gradient-to-b ${currentSkin.bearingRing} shadow-[inset_0_3px_6px_rgba(0,0,0,0.7)] flex items-center justify-center relative`}
                >
                  {/* Individual Steel Ball Bearings in Outer Race */}
                  {Array.from({ length: outerBallBearingCount }, (_, bIdx) => {
                    const bAngle = (bIdx * 2 * Math.PI) / outerBallBearingCount;
                    const bx = Math.cos(bAngle) * 14;
                    const by = Math.sin(bAngle) * 14;

                    return (
                      <div
                        key={bIdx}
                        style={{
                          transform: `translate(${bx}px, ${by}px)`,
                        }}
                        className={`absolute w-2.5 h-2.5 rounded-full bg-gradient-to-br ${currentSkin.ballColor} border border-white/60 shadow-[0_1px_3px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.9)]`}
                      />
                    );
                  })}

                  {/* Inner Steel Bearing Core Bushing */}
                  <div className="w-5 h-5 rounded-full bg-gradient-to-b from-slate-400 to-slate-700 border border-slate-500 shadow-inner flex items-center justify-center z-10">
                    <div className="w-2 h-2 rounded-full bg-slate-950" />
                  </div>
                </div>
              </div>

              {/* Connecting Arm Neck Webbing */}
              <div
                className={`w-9 h-14 -mt-2 bg-gradient-to-b ${currentSkin.bodyGradient} border-x border-white/20 -z-10 shadow-md`}
              />
            </div>
          ))}

          {/* Center 608 Bearing Assembly with 8 Revolving Steel Ball Bearings */}
          <div
            className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 bg-gradient-to-b ${currentSkin.bearingRing} shadow-[0_8px_20px_rgba(0,0,0,0.8),inset_0_4px_8px_rgba(0,0,0,0.8)] flex items-center justify-center relative z-10`}
          >
            {/* 8 Steel Ball Bearings Revolving around Center Ring */}
            {Array.from({ length: centerBallBearingCount }, (_, bIdx) => {
              const bAngle = (bIdx * 2 * Math.PI) / centerBallBearingCount;
              const bx = Math.cos(bAngle) * 26;
              const by = Math.sin(bAngle) * 26;

              return (
                <div
                  key={bIdx}
                  style={{
                    transform: `translate(${bx}px, ${by}px)`,
                  }}
                  className={`absolute w-3 h-3 rounded-full bg-gradient-to-br ${currentSkin.ballColor} border border-white/70 shadow-[0_2px_4px_rgba(0,0,0,0.8),inset_0_1px_2px_rgba(255,255,255,0.9)]`}
                />
              );
            })}

            {/* Central Concave Finger Rest Cap */}
            <div
              className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br ${currentSkin.capGradient} border-2 ${currentSkin.capBorder} shadow-[0_6px_16px_rgba(0,0,0,0.7),inset_0_2px_4px_rgba(255,255,255,0.9)] flex items-center justify-center z-20`}
            >
              {/* Knurled Traction Grip Ring */}
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-black/30 shadow-[inset_0_3px_6px_rgba(0,0,0,0.7)] flex items-center justify-center bg-black/15">
                <div className="w-4 h-4 rounded-full bg-white/40 border border-white/60 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-black/50" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons: Power Spin Left, Brake, Power Spin Right */}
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
          onClick={brakeSpinner}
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
