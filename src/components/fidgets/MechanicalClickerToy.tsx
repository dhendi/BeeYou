import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Keyboard, Zap, RotateCcw } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

interface SwitchProfile {
  id: string;
  name: string;
  code: string;
  type: 'blue' | 'brown' | 'red' | 'relay';
  keyBinding: string;
  stemColor: string;
  stemBorder: string;
  capTop: string;
  capFront: string;
  capSide: string;
  accentGlow: string;
  textColor: string;
  sub: string;
}

const SWITCH_PROFILES: SwitchProfile[] = [
  {
    id: 'blue',
    name: 'Cherry MX Blue',
    code: 'CLK',
    type: 'blue',
    keyBinding: '1',
    stemColor: 'bg-sky-500',
    stemBorder: 'border-sky-400',
    capTop: 'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 border-sky-400/40',
    capFront: 'bg-gradient-to-b from-slate-900 to-black border-slate-700',
    capSide: 'bg-gradient-to-r from-slate-800 to-slate-950 border-slate-700',
    accentGlow: '#0284c7',
    textColor: 'text-sky-300',
    sub: 'Clicky Snap',
  },
  {
    id: 'jade',
    name: 'Kailh Box Jade',
    code: 'THK',
    type: 'brown',
    keyBinding: '2',
    stemColor: 'bg-emerald-500',
    stemBorder: 'border-emerald-400',
    capTop: 'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 border-emerald-400/40',
    capFront: 'bg-gradient-to-b from-slate-900 to-black border-slate-700',
    capSide: 'bg-gradient-to-r from-slate-800 to-slate-950 border-slate-700',
    accentGlow: '#10b981',
    textColor: 'text-emerald-300',
    sub: 'Heavy Thock',
  },
  {
    id: 'red',
    name: 'Gateron Red',
    code: 'LIN',
    type: 'red',
    keyBinding: '3',
    stemColor: 'bg-rose-500',
    stemBorder: 'border-rose-400',
    capTop: 'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 border-rose-400/40',
    capFront: 'bg-gradient-to-b from-slate-900 to-black border-slate-700',
    capSide: 'bg-gradient-to-r from-slate-800 to-slate-950 border-slate-700',
    accentGlow: '#f43f5e',
    textColor: 'text-rose-300',
    sub: 'Smooth Linear',
  },
  {
    id: 'cream',
    name: 'NovelKeys Cream',
    code: 'TAC',
    type: 'relay',
    keyBinding: '4',
    stemColor: 'bg-amber-400',
    stemBorder: 'border-amber-300',
    capTop: 'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 border-amber-400/40',
    capFront: 'bg-gradient-to-b from-slate-900 to-black border-slate-700',
    capSide: 'bg-gradient-to-r from-slate-800 to-slate-950 border-slate-700',
    accentGlow: '#f59e0b',
    textColor: 'text-amber-300',
    sub: 'POM Tactile',
  },
];

export const MechanicalClickerToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [clickCount, setClickCount] = useState<number>(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [cps, setCps] = useState<number>(0);
  const clickTimes = useRef<number[]>([]);

  const registerClick = useCallback(() => {
    const now = Date.now();
    clickTimes.current.push(now);
    clickTimes.current = clickTimes.current.filter((t) => now - t <= 1000);
    setCps(clickTimes.current.length);
  }, []);

  const pressSwitch = useCallback((sw: SwitchProfile) => {
    setActiveKey(sw.id);
    setClickCount((c) => c + 1);
    registerClick();
    audioEngine.playSwitch(sw.type, soundEnabled);
    triggerHaptic(sw.type === 'blue' ? 35 : sw.type === 'brown' ? 28 : 20, hapticEnabled);
    setTimeout(() => {
      setActiveKey((cur) => (cur === sw.id ? null : cur));
    }, 110);
  }, [soundEnabled, hapticEnabled, registerClick]);

  const pressSpacebar = useCallback(() => {
    setActiveKey('spacebar');
    setClickCount((c) => c + 1);
    registerClick();
    audioEngine.playSwitch('brown', soundEnabled);
    triggerHaptic(45, hapticEnabled);
    setTimeout(() => {
      setActiveKey((cur) => (cur === 'spacebar' ? null : cur));
    }, 130);
  }, [soundEnabled, hapticEnabled, registerClick]);

  // Physical keyboard key listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        pressSpacebar();
        return;
      }

      const match = SWITCH_PROFILES.find((s) => s.keyBinding === e.key || s.code.toLowerCase().startsWith(e.key.toLowerCase()));
      if (match) {
        e.preventDefault();
        pressSwitch(match);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pressSwitch, pressSpacebar]);

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-md mx-auto select-none">
      {/* Top Header: Macro Pad Stats, CPS, Reset */}
      <div className="flex items-center justify-between w-full px-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center text-slate-300 shadow-inner">
            <Keyboard className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {t('3D Macro Pad')}
            </p>
            <p className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <span>{clickCount}</span>
              <span className="text-slate-500">{t('clicks')}</span>
            </p>
          </div>
        </div>

        {/* CPS Meter & Reset */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded-xl border border-slate-800">
            <Zap className={`w-3.5 h-3.5 ${cps > 0 ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`} />
            <span className="text-xs font-black text-slate-200">{cps}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase">CPS</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setClickCount(0);
              clickTimes.current = [];
              setCps(0);
            }}
            title={t('Reset click counter')}
            aria-label={t('Reset click counter')}
            className="w-8 h-8 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 text-slate-400 hover:text-slate-200 border border-slate-700/60 flex items-center justify-center transition-all cursor-pointer active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3D Isometric Mechanical Keyboard Stage (Yoav Kadosh preserve-3d architecture) */}
      <div
        className="w-full rounded-3xl p-6 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-slate-700/80 shadow-[0_24px_48px_rgba(0,0,0,0.7),inset_0_1px_2px_rgba(255,255,255,0.2)] flex flex-col items-center gap-6 relative"
        style={{
          perspective: '1000px',
        }}
      >
        {/* Chassis Brass Mounting Plate */}
        <div
          className="w-full flex flex-col gap-6"
          style={{
            transformStyle: 'preserve-3d',
            transform: 'rotateX(22deg)',
          }}
        >
          {/* 2x2 Switch Matrix */}
          <div className="grid grid-cols-2 gap-5 w-full">
            {SWITCH_PROFILES.map((sw) => {
              const isPressed = activeKey === sw.id;

              return (
                <div
                  key={sw.id}
                  className="relative h-28 sm:h-32 flex items-center justify-center"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Plate Well Socket underneath with visible Cross Stem (+) */}
                  <div className="absolute inset-1 rounded-2xl bg-black/80 border-2 border-slate-800 shadow-[inset_0_4px_12px_rgba(0,0,0,0.9)] flex items-center justify-center">
                    {/* Clear Switch Housing Case */}
                    <div className="w-14 h-14 rounded-xl border border-white/10 bg-white/5 flex items-center justify-center relative shadow-inner">
                      {/* Signature Switch Cross Stem (+) */}
                      <div className={`w-6 h-6 relative ${sw.stemColor} rounded-xs shadow-md`}>
                        {/* Horizontal Cross Arm */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-2 bg-inherit rounded-xs" />
                        {/* Vertical Cross Arm */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-6 bg-inherit rounded-xs" />
                      </div>

                      {/* Coiled Copper Switch Spring Graphic */}
                      <div className="absolute -bottom-1 w-4 h-2 border-b-2 border-amber-600/60 rounded-full" />
                    </div>

                    {/* Underglow LED Halo */}
                    <div
                      className="absolute inset-0 rounded-2xl transition-opacity duration-150 blur-md pointer-events-none"
                      style={{
                        backgroundColor: sw.accentGlow,
                        opacity: isPressed ? 0.75 : 0.08,
                      }}
                    />
                  </div>

                  {/* Physical 3D Extruded Keycap Cuboid (plunges 12px deep on click) */}
                  <div
                    onClick={() => pressSwitch(sw)}
                    className="absolute inset-1 rounded-2xl cursor-pointer transition-transform duration-75 select-none"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: isPressed ? 'translateZ(2px)' : 'translateZ(14px)',
                      filter: isPressed ? 'none' : 'drop-shadow(0 14px 10px rgba(0,0,0,0.55))',
                    }}
                  >
                    {/* TOP FACE (sculpted dish, legend, LED status) */}
                    <div
                      className={`absolute inset-0 rounded-xl border-2 p-3 flex flex-col items-center justify-center ${sw.capTop} shadow-[inset_0_2px_4px_rgba(255,255,255,0.25),inset_0_-2px_4px_rgba(0,0,0,0.6)]`}
                    >
                      {/* LED Status Bead */}
                      <div
                        className="w-2 h-2 rounded-full mb-1 transition-all"
                        style={{
                          backgroundColor: sw.accentGlow,
                          boxShadow: isPressed
                            ? `0 0 10px ${sw.accentGlow}, 0 0 16px ${sw.accentGlow}`
                            : `0 0 3px ${sw.accentGlow}`,
                        }}
                      />

                      <span className={`font-black text-sm tracking-widest ${sw.textColor}`}>
                        {sw.code}
                      </span>
                      <span className="text-[10px] font-bold text-slate-200 mt-0.5">
                        {t(sw.name)}
                      </span>
                      <span className="text-[8px] font-mono font-semibold text-slate-400 opacity-75">
                        {t(sw.sub)}
                      </span>

                      {/* Hardware Keybinding badge */}
                      <span className="absolute bottom-1 right-2 text-[9px] font-mono font-bold text-slate-500">
                        [{sw.keyBinding}]
                      </span>
                    </div>

                    {/* FRONT WALL FACE (Extruded downward height) */}
                    <div
                      className={`absolute bottom-0 left-0 right-0 h-3.5 rounded-b-xl border-x-2 border-b-2 ${sw.capFront}`}
                      style={{
                        transformOrigin: 'bottom',
                        transform: 'rotateX(-90deg)',
                      }}
                    />

                    {/* LEFT WALL FACE */}
                    <div
                      className={`absolute top-0 bottom-0 left-0 w-3.5 rounded-l-xl border-y-2 border-l-2 ${sw.capSide}`}
                      style={{
                        transformOrigin: 'left',
                        transform: 'rotateY(-90deg)',
                      }}
                    />

                    {/* RIGHT WALL FACE */}
                    <div
                      className={`absolute top-0 bottom-0 right-0 w-3.5 rounded-r-xl border-y-2 border-r-2 ${sw.capSide}`}
                      style={{
                        transformOrigin: 'right',
                        transform: 'rotateY(90deg)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* 6.25u Weighted Mechanical Spacebar with Stabilizers */}
          <div
            className="relative h-18 sm:h-20 w-full flex items-center justify-center"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Spacebar Plate Well with Stabilizer Wire */}
            <div className="absolute inset-1 rounded-2xl bg-black/80 border-2 border-slate-800 shadow-[inset_0_4px_12px_rgba(0,0,0,0.9)] flex items-center justify-between px-6">
              {/* Dual Stabilizer Housing Plungers */}
              <div className="w-5 h-5 rounded-xs bg-slate-700/80 border border-slate-600" />
              {/* Steel Stabilizer Wire Bar */}
              <div className="flex-1 h-0.5 bg-slate-500/60 mx-2" />
              <div className="w-5 h-5 rounded-xs bg-slate-700/80 border border-slate-600" />

              {/* Spacebar LED Glow */}
              <div
                className="absolute inset-0 rounded-2xl transition-opacity duration-150 blur-md pointer-events-none"
                style={{
                  backgroundColor: '#6366f1',
                  opacity: activeKey === 'spacebar' ? 0.65 : 0.05,
                }}
              />
            </div>

            {/* 3D Extruded Spacebar Keycap */}
            <div
              onClick={pressSpacebar}
              className="absolute inset-1 rounded-2xl cursor-pointer transition-transform duration-75 select-none"
              style={{
                transformStyle: 'preserve-3d',
                transform: activeKey === 'spacebar' ? 'translateZ(2px)' : 'translateZ(14px)',
                filter: activeKey === 'spacebar' ? 'none' : 'drop-shadow(0 14px 10px rgba(0,0,0,0.55))',
              }}
            >
              <div className="absolute inset-0 rounded-xl border-2 border-indigo-400/30 p-3 bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center gap-2.5 shadow-[inset_0_2px_4px_rgba(255,255,255,0.25),inset_0_-2px_4px_rgba(0,0,0,0.6)]">
                <Keyboard className="w-4 h-4 text-indigo-400" aria-hidden="true" />
                <span className="font-black text-xs sm:text-sm text-slate-200 tracking-widest uppercase">
                  {t('Heavy Thock Spacebar')}
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-400 ml-1">
                  [Space]
                </span>
              </div>

              {/* Front Face of Spacebar */}
              <div
                className="absolute bottom-0 left-0 right-0 h-3.5 rounded-b-xl border-x-2 border-b-2 bg-gradient-to-b from-slate-900 to-black border-slate-700"
                style={{
                  transformOrigin: 'bottom',
                  transform: 'rotateX(-90deg)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
