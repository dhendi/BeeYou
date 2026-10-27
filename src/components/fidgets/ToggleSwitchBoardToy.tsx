import React, { useState, useCallback } from 'react';
import { Zap, AlertTriangle, ShieldAlert, Power, Sliders, CheckCircle2 } from 'lucide-react';
import { t } from '../../services/translator';
import { audioEngine, triggerHaptic, FidgetToyProps } from './FidgetAudioEngine';

interface BatSwitch {
  id: string;
  label: string;
  sub: string;
  color: string;
  glowHex: string;
}

const BAT_SWITCHES: BatSwitch[] = [
  { id: 'radar', label: 'RADAR-01', sub: 'PULSE', color: 'emerald', glowHex: '#10b981' },
  { id: 'beacon', label: 'BEACON-02', sub: 'OPTIC', color: 'cyan', glowHex: '#06b6d4' },
  { id: 'aux', label: 'AUX PUMP', sub: 'HYDR', color: 'amber', glowHex: '#f59e0b' },
  { id: 'stabilizer', label: 'GYRO-STAB', sub: 'CORE', color: 'rose', glowHex: '#f43f5e' },
];

export const ToggleSwitchBoardToy: React.FC<FidgetToyProps> = ({ soundEnabled, hapticEnabled }) => {
  const [masterPower, setMasterPower] = useState<boolean>(true);
  const [safetyCoverOpen, setSafetyCoverOpen] = useState<boolean>(false);
  const [safetySwitchActive, setSafetySwitchActive] = useState<boolean>(false);
  const [switchStates, setSwitchStates] = useState<Record<string, boolean>>({
    radar: true,
    beacon: false,
    aux: true,
    stabilizer: false,
  });
  const [sliderVal, setSliderVal] = useState<number>(65);

  const toggleMaster = () => {
    setMasterPower((prev) => {
      const next = !prev;
      audioEngine.playSwitchLatch(soundEnabled);
      triggerHaptic(next ? 45 : 30, hapticEnabled);
      return next;
    });
  };

  const toggleSafetyCover = () => {
    setSafetyCoverOpen((prev) => {
      const next = !prev;
      // Spring flip sound
      audioEngine.playSwitch('relay', soundEnabled);
      triggerHaptic(20, hapticEnabled);
      // If closing safety cover, trip the switch back to off
      if (!next && safetySwitchActive) {
        setSafetySwitchActive(false);
      }
      return next;
    });
  };

  const toggleSafetySwitch = () => {
    if (!safetyCoverOpen) {
      // Must open cover first!
      toggleSafetyCover();
      return;
    }
    setSafetySwitchActive((prev) => {
      const next = !prev;
      audioEngine.playSwitchLatch(soundEnabled);
      triggerHaptic(next ? 55 : 30, hapticEnabled);
      return next;
    });
  };

  const toggleBatSwitch = (id: string) => {
    setSwitchStates((prev) => {
      const next = !prev[id];
      audioEngine.playSwitchLatch(soundEnabled);
      triggerHaptic(next ? 32 : 22, hapticEnabled);
      return { ...prev, [id]: next };
    });
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setSliderVal(val);
    audioEngine.playSpinnerTick(soundEnabled);
    triggerHaptic(8, hapticEnabled);
  };

  // Count active circuits
  const activeCount = Object.values(switchStates).filter(Boolean).length + (safetySwitchActive ? 1 : 0);

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-5 w-full max-w-lg mx-auto select-none">
      {/* Top Console Status Bar */}
      <div className="flex items-center justify-between w-full px-2">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-2xl border flex items-center justify-center transition-all ${
            masterPower
              ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
              : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <Zap className={`w-4 h-4 ${masterPower ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {t('Industrial Switchgear')}
            </p>
            <p className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <span className={masterPower ? 'text-emerald-400' : 'text-slate-500'}>
                {masterPower ? t('BUS ENERGIZED') : t('BUS OFFLINE')}
              </span>
              <span className="text-slate-500">•</span>
              <span className="text-slate-400 font-mono text-[11px]">
                {activeCount}/5 {t('circuits')}
              </span>
            </p>
          </div>
        </div>

        {/* Master Circuit Quick Indicator */}
        <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded-xl border border-white/10">
          <div className={`w-2 h-2 rounded-full transition-all ${
            masterPower ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-700'
          }`} />
          <span className="text-[10px] font-mono font-bold text-slate-300">
            {masterPower ? '24V DC' : '0V STANDBY'}
          </span>
        </div>
      </div>

      {/* Heavy Aircraft & Machine Switchgear Console Box */}
      <div className="w-full rounded-3xl p-3 sm:p-6 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-slate-700/80 shadow-[0_24px_48px_rgba(0,0,0,0.6),inset_0_1px_2px_rgba(255,255,255,0.15)] flex flex-col gap-3 sm:gap-5 relative overflow-hidden">
        {/* Top Warning Hazard Strip */}
        <div className="h-2 w-full -mt-2 -mx-2 rounded-t-xl opacity-80 bg-[repeating-linear-gradient(45deg,#f59e0b,#f59e0b_10px,#0f172a_10px,#0f172a_20px)]" />

        {/* Top Row: Master Circuit Breaker & Safety Molle Switch */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 w-full">
          {/* Section 1: Heavy Master Rocker */}
          <div className="bg-black/50 p-2.5 sm:p-4 rounded-2xl border border-slate-800 shadow-inner flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Power className="w-3 h-3 text-emerald-400" />
                {t('Master Bus')}
              </p>
              <p className="text-[9px] text-slate-500 font-mono mt-0.5">{t('MAIN BREAKER')}</p>
            </div>

            <button
              type="button"
              onClick={toggleMaster}
              className={`w-full mt-3 py-3 px-4 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between font-black text-xs ${
                masterPower
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                  : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>{masterPower ? t('ENERGIZED') : t('ISOLATED')}</span>
              <div className={`w-3 h-3 rounded-full border ${
                masterPower ? 'bg-white border-emerald-200 animate-ping' : 'bg-slate-600 border-slate-500'
              }`} />
            </button>
          </div>

          {/* Section 2: Red Aircraft Safety Molle Switch */}
          <div className="bg-black/50 p-4 rounded-2xl border border-slate-800 shadow-inner flex flex-col justify-between relative overflow-hidden">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-rose-400 flex items-center gap-1">
                <ShieldAlert className="w-3 h-3" />
                {t('Safety Guard')}
              </p>
              <p className="text-[9px] text-slate-500 font-mono mt-0.5">{t('CRITICAL RELAY')}</p>
            </div>

            <div className="flex items-center gap-2 mt-3">
              {/* Molle Red Safety Guard Flip Button */}
              <button
                type="button"
                onClick={toggleSafetyCover}
                title={safetyCoverOpen ? t('Close safety cover') : t('Open safety cover')}
                aria-label={t('Toggle safety guard')}
                className={`flex-1 py-3 px-2 rounded-xl border-2 text-[10px] font-black transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  safetyCoverOpen
                    ? 'bg-rose-950/60 border-rose-500/80 text-rose-300 ring-2 ring-rose-500/30'
                    : 'bg-rose-600 hover:bg-rose-500 border-rose-400 text-white shadow-md'
                }`}
              >
                <span>{safetyCoverOpen ? t('GUARD OPEN') : t('FLIP COVER')}</span>
              </button>

              {/* The Heavy Chrome Toggle Lever Inside */}
              <button
                type="button"
                onClick={toggleSafetySwitch}
                disabled={!safetyCoverOpen}
                aria-label={t('Armed toggle lever')}
                className={`w-14 py-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center relative ${
                  !safetyCoverOpen
                    ? 'opacity-40 bg-slate-900 border-slate-800 cursor-not-allowed'
                    : safetySwitchActive && masterPower
                    ? 'bg-rose-600 border-rose-400 text-white shadow-[0_0_18px_rgba(244,63,94,0.6)] animate-pulse'
                    : 'bg-slate-800 border-slate-600 text-slate-400'
                }`}
              >
                <div className={`w-4 h-6 rounded-full border transition-transform duration-150 ${
                  safetySwitchActive ? '-translate-y-1 bg-gradient-to-t from-slate-300 to-white' : 'translate-y-1 bg-slate-500'
                }`} />
              </button>
            </div>
          </div>
        </div>

        {/* Middle Section: 4 Heavy Bat-Toggle Switches */}
        <div className="bg-black/50 p-2.5 sm:p-4 rounded-2xl border border-slate-800 shadow-inner">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2 sm:mb-3">
            {t('Instrument Relays (Bat-Toggles)')}
          </p>

          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {BAT_SWITCHES.map((sw, idx) => {
              const isOn = switchStates[sw.id];
              const isPoweredOn = isOn && masterPower;

              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => toggleBatSwitch(sw.id)}
                  className={`py-2.5 sm:py-4 px-1.5 sm:px-2 rounded-2xl border-2 transition-all flex flex-col items-center justify-between gap-1.5 sm:gap-2 cursor-pointer relative ${
                    isPoweredOn
                      ? 'bg-slate-900/90 border-slate-600 shadow-[inset_0_2px_8px_rgba(0,0,0,0.8)]'
                      : 'bg-slate-900/50 border-slate-800/80 shadow-inner'
                  }`}
                >
                  {/* Jewel Pilot LED Indicator Light */}
                  <div
                    className="w-3.5 h-3.5 rounded-full border transition-all"
                    style={{
                      backgroundColor: isPoweredOn ? sw.glowHex : '#1e293b',
                      borderColor: isPoweredOn ? '#ffffff' : '#334155',
                      boxShadow: isPoweredOn
                        ? `0 0 10px ${sw.glowHex}, 0 0 20px ${sw.glowHex}`
                        : 'none',
                    }}
                  />

                  {/* 3D Chrome Bat Lever Throw */}
                  <div className="w-8 h-12 bg-black/60 rounded-xl p-1 flex items-center justify-center border border-slate-800 shadow-inner">
                    <div
                      className={`w-4 h-7 rounded-full transition-transform duration-150 border border-slate-400 bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 shadow-md ${
                        isOn ? '-translate-y-2 rotate-[-12deg]' : 'translate-y-2 rotate-[12deg]'
                      }`}
                    />
                  </div>

                  {/* Stamped Stencil Labels */}
                  <div className="text-center">
                    <p className="text-[10px] font-mono font-black text-slate-300 tracking-tight">
                      {sw.label}
                    </p>
                    <p className="text-[8px] font-mono font-bold text-slate-500 mt-0.5">
                      {isOn ? 'ENGAGED' : 'OFF'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Section: Calibrated Potentiometer Slider & VU Meter */}
        <div className="bg-black/50 p-2.5 sm:p-4 rounded-2xl border border-slate-800 shadow-inner flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              {t('Sensory Frequency Rheostat')}
            </span>
            <span className="font-mono text-amber-400 text-sm">{sliderVal}%</span>
          </div>

          {/* Stepped LED VU Meter Bar */}
          <div className="flex gap-1 w-full py-1">
            {Array.from({ length: 20 }, (_, i) => {
              const segVal = (i + 1) * 5;
              const isLit = masterPower && sliderVal >= segVal;
              const isPeak = segVal >= 85;
              const isWarn = segVal >= 70 && segVal < 85;

              return (
                <div
                  key={i}
                  className={`flex-1 h-3 rounded-xs transition-all ${
                    isLit
                      ? isPeak
                        ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'
                        : isWarn
                        ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                        : 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                      : 'bg-slate-800/60'
                  }`}
                />
              );
            })}
          </div>

          {/* Custom Styled Heavy Slider Track */}
          <input
            type="range"
            min="0"
            max="100"
            value={sliderVal}
            onChange={handleSliderChange}
            className="w-full accent-amber-400 cursor-pointer h-3 bg-slate-800 rounded-lg transition-all"
          />
        </div>
      </div>
    </div>
  );
};
