import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Keyboard, Zap, RotateCcw } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

interface SwitchConfig {
  id: string;
  name: string;
  code: string;
  sub: string;
  switchType: 'blue' | 'brown' | 'red' | 'relay';
  keyBinding: string;
  glowColor: string;
  accentHex: string;
  capColor: string;
  legendColor: string;
}

const SWITCHES: SwitchConfig[] = [
  {
    id: 'blue',
    name: 'Cherry Blue',
    code: 'CLK',
    sub: 'Crisp Click',
    switchType: 'blue',
    keyBinding: '1',
    glowColor: 'rgba(56, 189, 248, 0.75)',
    accentHex: '#38bdf8',
    capColor: 'from-slate-700 via-slate-800 to-slate-900 border-sky-400/30',
    legendColor: 'text-sky-300',
  },
  {
    id: 'jade',
    name: 'Box Jade',
    code: 'THK',
    sub: 'Heavy Thock',
    switchType: 'brown',
    keyBinding: '2',
    glowColor: 'rgba(16, 185, 129, 0.75)',
    accentHex: '#10b981',
    capColor: 'from-slate-700 via-slate-800 to-slate-900 border-emerald-400/30',
    legendColor: 'text-emerald-300',
  },
  {
    id: 'red',
    name: 'Gateron Red',
    code: 'LIN',
    sub: 'Smooth Bounce',
    switchType: 'red',
    keyBinding: '3',
    glowColor: 'rgba(244, 63, 94, 0.75)',
    accentHex: '#f43f5e',
    capColor: 'from-slate-700 via-slate-800 to-slate-900 border-rose-400/30',
    legendColor: 'text-rose-300',
  },
  {
    id: 'cream',
    name: 'Novel Cream',
    code: 'TAC',
    sub: 'Soft Bump',
    switchType: 'relay',
    keyBinding: '4',
    glowColor: 'rgba(245, 158, 11, 0.75)',
    accentHex: '#f59e0b',
    capColor: 'from-slate-700 via-slate-800 to-slate-900 border-amber-400/30',
    legendColor: 'text-amber-300',
  },
];

export const MechanicalClickerToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [clickCount, setClickCount] = useState<number>(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [cps, setCps] = useState<number>(0);
  const clickTimestamps = useRef<number[]>([]);

  // Update CPS (Clicks Per Second)
  const recordClick = useCallback(() => {
    const now = Date.now();
    clickTimestamps.current.push(now);
    clickTimestamps.current = clickTimestamps.current.filter((ts) => now - ts <= 1000);
    setCps(clickTimestamps.current.length);
  }, []);

  const pressSwitch = useCallback((sw: SwitchConfig) => {
    setActiveKey(sw.id);
    setClickCount((p) => p + 1);
    recordClick();
    audioEngine.playSwitch(sw.switchType, soundEnabled);
    triggerHaptic(sw.switchType === 'blue' ? 32 : sw.switchType === 'brown' ? 26 : 18, hapticEnabled);
    setTimeout(() => {
      setActiveKey((cur) => (cur === sw.id ? null : cur));
    }, 110);
  }, [soundEnabled, hapticEnabled, recordClick]);

  const pressSpacebar = useCallback(() => {
    setActiveKey('spacebar');
    setClickCount((p) => p + 1);
    recordClick();
    audioEngine.playSwitch('brown', soundEnabled);
    triggerHaptic(42, hapticEnabled);
    setTimeout(() => {
      setActiveKey((cur) => (cur === 'spacebar' ? null : cur));
    }, 130);
  }, [soundEnabled, hapticEnabled, recordClick]);

  // Physical keyboard key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid intercepting input if user is typing in form elements
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        pressSpacebar();
        return;
      }

      const match = SWITCHES.find((s) => s.keyBinding === e.key || s.code.toLowerCase().startsWith(e.key.toLowerCase()));
      if (match) {
        e.preventDefault();
        pressSwitch(match);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pressSwitch, pressSpacebar]);

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-md mx-auto select-none">
      {/* Top Header Bar: Stats, CPS Speedometer, Reset */}
      <div className="flex items-center justify-between w-full px-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center text-slate-300 shadow-inner">
            <Keyboard className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {t('Macro Pad')}
            </p>
            <p className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <span>{clickCount}</span>
              <span className="text-slate-500">{t('presses')}</span>
            </p>
          </div>
        </div>

        {/* CPS Meter & Reset */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded-xl border border-slate-800">
            <Zap className={`w-3.5 h-3.5 ${cps > 0 ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`} />
            <span className="text-xs font-black text-slate-200">{cps}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase">CPS</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setClickCount(0);
              clickTimestamps.current = [];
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

      {/* CNC Anodized Aluminum Switch Tester Pad Chassis */}
      <div className="relative w-full rounded-3xl p-5 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-slate-700/60 shadow-[0_24px_48px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.15)] flex flex-col gap-4">
        {/* Chassis Hex Torx Corner Screws */}
        <div className="absolute top-2.5 left-2.5 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-400 shadow-inner flex items-center justify-center opacity-70">
          <div className="w-1 h-0.5 bg-slate-700 rotate-45" />
        </div>
        <div className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-400 shadow-inner flex items-center justify-center opacity-70">
          <div className="w-1 h-0.5 bg-slate-700 -rotate-45" />
        </div>
        <div className="absolute bottom-2.5 left-2.5 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-400 shadow-inner flex items-center justify-center opacity-70">
          <div className="w-1 h-0.5 bg-slate-700 -rotate-45" />
        </div>
        <div className="absolute bottom-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-400 shadow-inner flex items-center justify-center opacity-70">
          <div className="w-1 h-0.5 bg-slate-700 rotate-45" />
        </div>

        {/* 2x2 Switch Matrix */}
        <div className="grid grid-cols-2 gap-4 w-full">
          {SWITCHES.map((sw) => {
            const isPressed = activeKey === sw.id;

            return (
              <div key={sw.id} className="relative group">
                {/* Switch Underglow Halo when pressed */}
                <div
                  className="absolute -inset-1 rounded-2xl blur-md transition-opacity duration-150 pointer-events-none"
                  style={{
                    backgroundColor: sw.accentHex,
                    opacity: isPressed ? 0.65 : 0.04,
                  }}
                />

                {/* Switch Housing Well in Plate */}
                <div className="w-full rounded-2xl bg-black/60 p-1 border border-slate-800 shadow-[inset_0_3px_6px_rgba(0,0,0,0.8)]">
                  {/* Physical 3D Sculpted Keycap */}
                  <button
                    type="button"
                    onClick={() => pressSwitch(sw)}
                    className={`w-full p-4 rounded-xl border transition-all duration-75 cursor-pointer flex flex-col items-center justify-center relative bg-gradient-to-b ${sw.capColor} ${
                      isPressed
                        ? 'translate-y-1.5 shadow-[0_1px_0_#0f172a,inset_0_3px_5px_rgba(0,0,0,0.7)]'
                        : 'shadow-[0_6px_0_#090d16,0_10px_16px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.2)] hover:-translate-y-0.5'
                    }`}
                  >
                    {/* Top Cylindrical Dish Inset Shadow */}
                    <div className="absolute inset-1 rounded-lg border border-white/5 pointer-events-none shadow-[inset_0_1px_3px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.5)]" />

                    {/* Glowing LED Status Dot on Switch Cap */}
                    <div
                      className="w-2 h-2 rounded-full mb-1.5 transition-all"
                      style={{
                        backgroundColor: sw.accentHex,
                        boxShadow: isPressed
                          ? `0 0 10px ${sw.accentHex}, 0 0 18px ${sw.accentHex}`
                          : `0 0 4px ${sw.accentHex}`,
                        opacity: isPressed ? 1 : 0.6,
                      }}
                    />

                    {/* Legend Code */}
                    <span className={`font-black text-sm tracking-wider ${sw.legendColor}`}>
                      {sw.code}
                    </span>

                    {/* Switch Profile Name */}
                    <span className="text-[11px] font-bold text-slate-300 mt-0.5">
                      {t(sw.name)}
                    </span>

                    {/* Tactile Subtitle */}
                    <span className="text-[9px] font-semibold text-slate-400 opacity-80">
                      {t(sw.sub)}
                    </span>

                    {/* Keybinding Indicator */}
                    <span className="absolute bottom-1 right-2 text-[9px] font-mono font-bold text-slate-500">
                      [{sw.keyBinding}]
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* 6.25u Realistic Mechanical Spacebar */}
        <div className="relative w-full">
          {/* Spacebar Underglow Halo */}
          <div
            className="absolute -inset-1 rounded-2xl blur-md transition-opacity duration-150 pointer-events-none"
            style={{
              backgroundColor: '#6366f1',
              opacity: activeKey === 'spacebar' ? 0.55 : 0.05,
            }}
          />

          {/* Plate Well */}
          <div className="w-full rounded-2xl bg-black/60 p-1 border border-slate-800 shadow-[inset_0_3px_6px_rgba(0,0,0,0.8)]">
            <button
              type="button"
              onClick={pressSpacebar}
              className={`w-full py-4 px-6 rounded-xl border border-indigo-400/30 transition-all duration-75 cursor-pointer flex items-center justify-center gap-3 relative bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 ${
                activeKey === 'spacebar'
                  ? 'translate-y-1.5 shadow-[0_1px_0_#0f172a,inset_0_3px_5px_rgba(0,0,0,0.7)]'
                  : 'shadow-[0_6px_0_#090d16,0_10px_16px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.2)] hover:-translate-y-0.5'
              }`}
            >
              {/* Stabilizer Wire Visual Guide Lines */}
              <div className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-0.5 bg-slate-500/50 rounded-full" />
              <div className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-0.5 bg-slate-500/50 rounded-full" />

              <Keyboard className="w-4 h-4 text-indigo-400" aria-hidden="true" />
              <span className="font-black text-xs sm:text-sm text-slate-200 tracking-wider uppercase">
                {t('Heavy Thock Spacebar')}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-400 ml-1">
                [Space]
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
