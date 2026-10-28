import React from 'react';
import {
  Play,
  Pause,
  SkipForward,
  CheckCircle2,
  Volume2,
  VolumeX,
  Settings,
  HelpCircle,
} from 'lucide-react';
import { SwitchScanningConfig, saveScanningConfig } from '../../utils/aacScanning';
import { t } from '../../services/translator';
import { playChime } from '../../utils/audio';

interface AACSwitchScanBarProps {
  config: SwitchScanningConfig;
  isPaused: boolean;
  onTogglePause: () => void;
  onStep: () => void;
  onSelect: () => void;
  onOpenSettings: () => void;
  focusedLabel?: string;
}

export const AACSwitchScanBar: React.FC<AACSwitchScanBarProps> = ({
  config,
  isPaused,
  onTogglePause,
  onStep,
  onSelect,
  onOpenSettings,
  focusedLabel,
}) => {
  if (!config.enabled) return null;

  const toggleAuditory = () => {
    playChime('tap');
    saveScanningConfig({
      ...config,
      auditoryCueing: !config.auditoryCueing,
    });
  };

  return (
    <aside
      aria-label="Switch scanning accessibility controls"
      className="fixed bottom-2 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-xl bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-2 sm:p-2.5 border-2 border-amber-400 shadow-2xl flex items-center justify-between gap-2 animate-in slide-in-from-bottom-2"
    >
      {/* Left: Live status and focused item */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className="relative flex h-3 w-3 shrink-0">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isPaused ? 'bg-amber-400 opacity-50' : 'bg-emerald-400 opacity-75'}`}></span>
          <span className={`relative inline-flex rounded-full h-3 w-3 ${isPaused ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
        </span>
        <div className="min-w-0">
          <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1 truncate">
            <span>{config.mode === 'auto' ? t('1-Switch Auto Scan') : t('2-Switch Step Scan')}</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-300">{config.speedMs / 1000}s</span>
          </div>
          <div className="text-xs font-bold text-white truncate">
            {focusedLabel ? `"${focusedLabel}"` : (isPaused ? t('Paused') : t('Scanning...'))}
          </div>
        </div>
      </div>

      {/* Center / Right: Interactive Access Buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Step Button */}
        <button
          type="button"
          onClick={onStep}
          className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white font-bold text-xs flex items-center gap-1 cursor-pointer transition border border-slate-700 active:scale-95 shadow-xs"
          title={t('Step to next item (Switch 1)')}
        >
          <SkipForward className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">{t('Step')}</span>
        </button>

        {/* Select Button */}
        <button
          type="button"
          onClick={onSelect}
          className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-amber-950 font-black text-xs flex items-center gap-1 cursor-pointer transition active:scale-95 shadow-xs"
          title={t('Activate focused item (Switch 2 or Tap)')}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('Select')}</span>
        </button>

        {/* Pause / Resume Button (Auto mode only) */}
        {config.mode === 'auto' && (
          <button
            type="button"
            onClick={onTogglePause}
            className={`p-2 rounded-xl text-xs font-bold flex items-center justify-center cursor-pointer transition border active:scale-95 ${
              isPaused
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border-slate-700'
            }`}
            title={isPaused ? t('Resume auto-scan') : t('Pause auto-scan')}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        )}

        {/* Auditory Whisper Cue Toggle */}
        <button
          type="button"
          onClick={toggleAuditory}
          className={`p-2 rounded-xl text-xs font-bold flex items-center justify-center cursor-pointer transition border active:scale-95 ${
            config.auditoryCueing
              ? 'bg-slate-800 text-emerald-400 border-emerald-500/50'
              : 'bg-slate-800 text-slate-500 border-slate-700'
          }`}
          title={config.auditoryCueing ? t('Auditory whisper cue ON') : t('Auditory whisper cue OFF')}
        >
          {config.auditoryCueing ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>

        {/* Settings Button */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer border border-slate-700 transition active:scale-95"
          title={t('Switch Scanning Settings')}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
