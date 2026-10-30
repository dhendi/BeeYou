import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Square, 
  Volume2, 
  VolumeX, 
  Clock, 
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';
import { SoundscapeId } from '../../types';
import { 
  playSoundscape, 
  stopSoundscape, 
  subscribeToSoundscapes, 
  setSoundscapeVolume, 
  getSavedSoundscapeVolume,
  playChime 
} from '../../utils/audio';
import { SOUNDSCAPES_CATALOG } from '../../utils/audio/catalog';
import { FREE_SOUNDSCAPE_IDS } from './SoundChimeGrid';
import { TeenHeadphonesSticker } from '../icons/JournalStickers';
import { useApp } from '../../context/AppContext';
import { t } from '../../services/translator';

export interface SoundscapeWidgetProps {
  isFullWidth?: boolean;
}

interface SoundscapePreset {
  id: SoundscapeId;
  label: string;
  emoji: string;
  tag: string;
}

const QUICK_PRESETS: SoundscapePreset[] = [
  { id: 'rain', label: 'Warm Rain', emoji: '🌧️', tag: 'Rain patter' },
  { id: 'ocean', label: 'Ocean Surf', emoji: '🌊', tag: 'Calm waves' },
  { id: 'stream', label: 'Forest Brook', emoji: '🌲', tag: 'Babbling water' },
  { id: 'white_noise', label: 'White Noise', emoji: '💨', tag: 'Gentle mask' },
  { id: 'brown_noise', label: 'Brown Noise', emoji: '🤎', tag: 'Deep rumble' },
  { id: 'cat_purr', label: 'Cozy Purr', emoji: '🐱', tag: 'Purring kitten' },
];

const TIMER_OPTIONS = [
  { label: 'Off', minutes: null },
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '45m', minutes: 45 },
  { label: '60m', minutes: 60 },
];

export const SoundscapeWidget: React.FC<SoundscapeWidgetProps> = ({ isFullWidth = false }) => {
  const { 
    activeTheme, 
    previewTheme, 
    isPremium, 
    triggerUpgrade, 
    setShowCopingToolkit, 
    setCopingToolkitTab 
  } = useApp();

  const currentTheme = previewTheme || activeTheme;
  const isTurtleTheme = currentTheme?.category === 'turtle' || currentTheme?.id === 'theme-turtle';
  const isDinoTheme = currentTheme?.category === 'dinosaur' || currentTheme?.id === 'theme-dino';
  const isFrogTheme = currentTheme?.category === 'frog' || currentTheme?.id === 'theme-frog';

  const [activeSoundIds, setActiveSoundIds] = useState<SoundscapeId[]>([]);
  const [selectedId, setSelectedId] = useState<SoundscapeId>('rain');
  const [volume, setVolume] = useState<number>(() => getSavedSoundscapeVolume('rain'));
  const [previousVolume, setPreviousVolume] = useState<number>(0.5);
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number | null>(null);
  const [showTimerMenu, setShowTimerMenu] = useState<boolean>(false);

  const timerEndsAtRef = useRef<number | null>(null);
  const isPlaying = activeSoundIds.length > 0;

  // Subscribe to live audio playback state
  useEffect(() => {
    const unsub = subscribeToSoundscapes((ids) => {
      setActiveSoundIds(ids);
      if (ids.length > 0) {
        setSelectedId(ids[0]);
        setVolume(getSavedSoundscapeVolume(ids[0]));
      }
    });
    return () => unsub();
  }, []);

  // Sleep & focus timer countdown handler
  useEffect(() => {
    if (!timerMinutes) {
      timerEndsAtRef.current = null;
      setTimerSecondsLeft(null);
      return;
    }

    timerEndsAtRef.current = Date.now() + timerMinutes * 60 * 1000;
    setTimerSecondsLeft(timerMinutes * 60);

    const interval = setInterval(() => {
      if (!timerEndsAtRef.current) return;
      const msLeft = timerEndsAtRef.current - Date.now();
      if (msLeft <= 0) {
        stopSoundscape();
        setTimerMinutes(null);
        setTimerSecondsLeft(null);
        timerEndsAtRef.current = null;
        clearInterval(interval);
      } else {
        setTimerSecondsLeft(Math.ceil(msLeft / 1000));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timerMinutes]);

  // When playback stops, reset timer if running
  useEffect(() => {
    if (!isPlaying && timerMinutes !== null) {
      setTimerMinutes(null);
      setTimerSecondsLeft(null);
      timerEndsAtRef.current = null;
    }
  }, [isPlaying, timerMinutes]);

  const handleMasterToggle = () => {
    playChime('tap');
    if (isPlaying) {
      stopSoundscape();
    } else {
      const isLocked = !isPremium && !FREE_SOUNDSCAPE_IDS.includes(selectedId);
      if (isLocked) {
        triggerUpgrade?.(t('Unlock all 29+ calming soundscapes and custom mixing with BeeYou Plus!'));
        return;
      }
      playSoundscape(selectedId, volume, isPremium);
    }
  };

  const handlePresetClick = (id: SoundscapeId) => {
    playChime('tap');
    const isLocked = !isPremium && !FREE_SOUNDSCAPE_IDS.includes(id);
    if (isLocked) {
      triggerUpgrade?.(t('Unlock all 29+ calming soundscapes and custom mixing with BeeYou Plus!'));
      return;
    }

    if (activeSoundIds.includes(id)) {
      stopSoundscape(id);
    } else {
      setSelectedId(id);
      playSoundscape(id, volume, isPremium);
    }
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    setSoundscapeVolume(newVol, selectedId);
  };

  const toggleMute = () => {
    playChime('tap');
    if (volume > 0) {
      setPreviousVolume(volume);
      handleVolumeChange(0);
    } else {
      handleVolumeChange(previousVolume > 0 ? previousVolume : 0.5);
    }
  };

  const handleSelectTimer = (minutes: number | null) => {
    playChime('tap');
    setTimerMinutes(minutes);
    setShowTimerMenu(false);
  };

  const handleOpenSoundboard = () => {
    playChime('tap');
    setCopingToolkitTab('sound');
    setShowCopingToolkit(true);
  };

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentSoundName = isPlaying
    ? (SOUNDSCAPES_CATALOG.find((s) => s.id === activeSoundIds[0])?.name || t('Active Sound'))
    : t('Calming background sounds');

  // Palette styling based on active theme
  const getPaletteClasses = () => {
    if (isTurtleTheme) {
      return {
        card: 'bg-emerald-50/50 dark:bg-stone-900/90 border-emerald-300/80 dark:border-emerald-700/60 text-emerald-950 dark:text-emerald-50',
        badge: 'bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700',
        activePill: 'bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-400/50',
        inactivePill: 'bg-white/80 dark:bg-stone-800/80 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100/70 border-emerald-200 dark:border-stone-700',
        playBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25',
        stopBtn: 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25 ring-2 ring-rose-400/50',
        accentText: 'text-emerald-700 dark:text-emerald-300',
      };
    }
    if (isDinoTheme) {
      return {
        card: 'bg-amber-50/50 dark:bg-stone-900/90 border-amber-300/80 dark:border-amber-700/60 text-amber-950 dark:text-amber-50',
        badge: 'bg-amber-100/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700',
        activePill: 'bg-amber-700 text-white border-amber-800 shadow-md ring-2 ring-amber-400/50',
        inactivePill: 'bg-white/80 dark:bg-stone-800/80 text-amber-900 dark:text-amber-100 hover:bg-amber-100/70 border-amber-200 dark:border-stone-700',
        playBtn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/25',
        stopBtn: 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25 ring-2 ring-rose-400/50',
        accentText: 'text-amber-800 dark:text-amber-300',
      };
    }
    if (isFrogTheme) {
      return {
        card: 'bg-lime-50/50 dark:bg-stone-900/90 border-lime-300/80 dark:border-lime-700/60 text-lime-950 dark:text-lime-50',
        badge: 'bg-lime-100/80 dark:bg-lime-900/40 text-lime-900 dark:text-lime-200 border-lime-300 dark:border-lime-700',
        activePill: 'bg-lime-600 text-white border-lime-700 shadow-md ring-2 ring-lime-400/50',
        inactivePill: 'bg-white/80 dark:bg-stone-800/80 text-lime-900 dark:text-lime-100 hover:bg-lime-100/70 border-lime-200 dark:border-stone-700',
        playBtn: 'bg-lime-600 hover:bg-lime-700 text-white shadow-lime-600/25',
        stopBtn: 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25 ring-2 ring-rose-400/50',
        accentText: 'text-lime-800 dark:text-lime-300',
      };
    }
    // Classic Warm Bee palette
    return {
      card: 'bg-amber-50/40 dark:bg-stone-900/90 border-amber-200/90 dark:border-amber-700/60 text-stone-900 dark:text-stone-100',
      badge: 'bg-amber-100/90 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700',
      activePill: 'bg-amber-500 text-white border-amber-600 shadow-md ring-2 ring-amber-300/70',
      inactivePill: 'bg-white/85 dark:bg-stone-800/80 text-stone-800 dark:text-stone-100 hover:bg-amber-100/70 border-amber-200 dark:border-stone-700',
      playBtn: 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/25',
      stopBtn: 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25 ring-2 ring-rose-400/50',
      accentText: 'text-amber-700 dark:text-amber-300',
    };
  };

  const palette = getPaletteClasses();

  return (
    <div 
      className={`w-full p-3.5 sm:p-4.5 rounded-2xl border-2 transition-all flex flex-col gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.03)] ${palette.card}`}
      aria-label="Sensory Soundscape Home Dashboard Widget"
    >
      {/* ── 1. HEADER ROW ── */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white dark:bg-stone-800 p-1 border border-stone-200/80 dark:border-stone-700 shadow-2xs flex items-center justify-center shrink-0">
            <TeenHeadphonesSticker size={32} className="w-8 h-8 object-contain" />
            {isPlaying && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-white dark:border-stone-900" />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-black text-sm sm:text-base leading-tight truncate">
                {t('Sensory Soundscape')}
              </h3>
              {isPlaying && (
                <div className="flex items-end gap-0.5 h-3 shrink-0" aria-label="Audio active">
                  <span className="w-0.5 h-3 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="w-0.5 h-2 bg-emerald-500 rounded-full animate-pulse delay-75" />
                  <span className="w-0.5 h-3.5 bg-emerald-500 rounded-full animate-pulse delay-150" />
                </div>
              )}
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-300 font-semibold truncate mt-0.5">
              {isPlaying ? `${t('Playing')}: ${currentSoundName}` : t('Calming background sounds')}
            </p>
          </div>
        </div>

        {/* Master Play / Stop Button + More Sounds Link */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleMasterToggle}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer ${
              isPlaying ? palette.stopBtn : palette.playBtn
            }`}
            title={isPlaying ? t('Stop all sounds') : t('Play calming soundscape')}
            aria-label={isPlaying ? t('Stop all sounds') : t('Play calming soundscape')}
          >
            {isPlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{t('Stop')}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t('Play')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenSoundboard}
            className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-white/90 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 shadow-2xs active:scale-95 transition-all cursor-pointer flex items-center justify-center"
            title={t('Explore all 29 soundscapes & mixer')}
            aria-label={t('Explore all 29 soundscapes & mixer')}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── 2. QUICK SOUND PRESETS ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 scrollbar-none -mx-1 px-1">
        {QUICK_PRESETS.map((preset) => {
          const isActive = activeSoundIds.includes(preset.id);
          const isLocked = !isPremium && !FREE_SOUNDSCAPE_IDS.includes(preset.id);

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetClick(preset.id)}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition-all flex items-center gap-1.5 cursor-pointer select-none active:scale-95 ${
                isActive ? palette.activePill : palette.inactivePill
              }`}
              title={`${preset.label} - ${preset.tag}`}
            >
              <span className="text-sm select-none">{preset.emoji}</span>
              <span className="whitespace-nowrap">{t(preset.label)}</span>
              {isActive && (
                <span className="flex items-end gap-0.5 h-2.5 ml-0.5">
                  <span className="w-0.5 h-2.5 bg-white rounded-full animate-pulse" />
                  <span className="w-0.5 h-1.5 bg-white rounded-full animate-pulse delay-75" />
                  <span className="w-0.5 h-2 bg-white rounded-full animate-pulse delay-150" />
                </span>
              )}
              {isLocked && (
                <span className="text-[10px] font-black uppercase px-1 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200 ml-0.5">
                  Plus
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── 3. VOLUME SLIDER & SLEEP/FOCUS TIMER ── */}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-stone-200/60 dark:border-stone-800/80">
        {/* Volume Slider */}
        <div className="flex items-center gap-2 flex-1 min-w-0 max-w-xs">
          <button
            type="button"
            onClick={toggleMute}
            className="text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
            title={volume === 0 ? t('Unmute volume') : t('Mute volume')}
            aria-label={volume === 0 ? t('Unmute volume') : t('Mute volume')}
          >
            {volume === 0 ? (
              <VolumeX className="w-4 h-4 text-stone-400" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-stone-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-current"
            style={{ accentColor: isTurtleTheme ? '#059669' : isDinoTheme ? '#c26433' : isFrogTheme ? '#65a30d' : '#f59e0b' }}
            aria-label={t('Soundscape volume slider')}
          />
          <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 tabular-nums w-8 text-right shrink-0">
            {Math.round(volume * 100)}%
          </span>
        </div>

        {/* Sleep / Focus Timer Dropdown */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setShowTimerMenu((prev) => !prev)}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
              timerMinutes !== null
                ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700'
                : 'bg-white/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-stone-50'
            }`}
            title={t('Set an automatic shut-off timer')}
            aria-label={t('Set an automatic shut-off timer')}
          >
            <Clock className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />
            {timerSecondsLeft !== null ? (
              <span className="font-black tabular-nums text-amber-700 dark:text-amber-300">
                {formatCountdown(timerSecondsLeft)}
              </span>
            ) : (
              <span>{t('Timer')}</span>
            )}
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {showTimerMenu && (
            <div 
              className="absolute right-0 bottom-full mb-1.5 z-30 bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xl p-1 flex flex-col min-w-[110px] animate-in fade-in zoom-in-95 duration-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-[10px] font-black uppercase text-stone-400 dark:text-stone-500 px-2 py-1">
                {t('Auto Stop')}
              </div>
              {TIMER_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleSelectTimer(opt.minutes)}
                  className={`text-left text-xs font-bold px-2 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between ${
                    timerMinutes === opt.minutes
                      ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200'
                      : 'hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  <span>{opt.minutes ? `${opt.minutes} ${t('mins')}` : t('Off')}</span>
                  {timerMinutes === opt.minutes && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
