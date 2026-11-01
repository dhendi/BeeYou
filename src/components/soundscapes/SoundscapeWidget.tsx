import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Square, 
  Volume2, 
  VolumeX, 
  Clock, 
  SlidersHorizontal,
  ChevronDown,
  Waves,
  Flame,
  CloudRain,
  Sunset,
  Palmtree,
  Wind
} from 'lucide-react';
import { SoundscapeId } from '../../types';
import { 
  playSoundscape, 
  stopSoundscape, 
  subscribeToSoundscapes, 
  setSoundscapeVolume, 
  getSavedSoundscapeVolume,
  playChime,
  subscribeToSoundscapeSleepTimer,
  setSoundscapeSleepTimer,
  getSoundscapeSleepTimer,
  SoundscapeSleepTimerState
} from '../../utils/audio';
import { SOUNDSCAPES_CATALOG } from '../../utils/audio/catalog';
import { FREE_SOUNDSCAPE_IDS } from './SoundChimeGrid';
import { ThemedSoundPodShape } from './ThemedSoundPodShape';
import { TeenHeadphonesSticker } from '../icons/JournalStickers';
import { useApp } from '../../context/AppContext';
import { t } from '../../services/translator';

export interface SoundscapeWidgetProps {
  isFullWidth?: boolean;
}

interface HoneycombPodDef {
  id: SoundscapeId;
  name: string;
  icon: (active: boolean) => React.ReactNode;
}

const HONEYCOMB_PODS: HoneycombPodDef[] = [
  {
    id: 'stream',
    name: 'River',
    icon: () => <Waves className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />,
  },
  {
    id: 'campfire',
    name: 'Campfire',
    icon: (active) => (
      <Flame
        className="w-5 h-5 sm:w-6 sm:h-6"
        strokeWidth={2}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={0.25}
      />
    ),
  },
  {
    id: 'rain',
    name: 'Rain',
    icon: () => <CloudRain className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />,
  },
  {
    id: 'rain_roof',
    name: 'Rain On Roof',
    icon: () => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 sm:w-6 sm:h-6">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        <path d="M7 3l-1.5 2.5" />
        <path d="M12 1.5v2" />
        <path d="M17 3l1.5 2.5" />
      </svg>
    ),
  },
  {
    id: 'ocean',
    name: 'Ocean',
    icon: () => <Sunset className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />,
  },
  {
    id: 'beach',
    name: 'Beach',
    icon: () => <Palmtree className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />,
  },
  {
    id: 'fireplace',
    name: 'Fireplace',
    icon: (active) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 sm:w-6 sm:h-6">
        <path d="M3 21h18" />
        <path d="M5 21V6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v15" />
        <path d="M2 5h20" />
        <path d="M9 21v-4a3 3 0 0 1 6 0v4" />
        <path d="M12 13c-.8 1-1.2 1.8-1.2 2.6a1.2 1.2 0 0 0 2.4 0c0-.8-.4-1.6-1.2-2.6z" fill={active ? 'currentColor' : 'none'} fillOpacity={0.4} />
      </svg>
    ),
  },
  {
    id: 'wind_chimes',
    name: 'Winds',
    icon: () => <Wind className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />,
  },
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
  const [selectedId, setSelectedId] = useState<SoundscapeId>('ocean');
  const [volume, setVolume] = useState<number>(() => getSavedSoundscapeVolume('ocean'));
  const [previousVolume, setPreviousVolume] = useState<number>(0.5);
  const [sleepTimer, setSleepTimer] = useState<SoundscapeSleepTimerState>(() => getSoundscapeSleepTimer());
  const [showTimerMenu, setShowTimerMenu] = useState<boolean>(false);
  const timerMenuRef = useRef<HTMLDivElement>(null);

  // Close timer dropdown on click outside
  useEffect(() => {
    if (!showTimerMenu) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (timerMenuRef.current && !timerMenuRef.current.contains(e.target as Node)) {
        setShowTimerMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showTimerMenu]);

  const timerMinutes = sleepTimer.minutes;
  const timerSecondsLeft = sleepTimer.secondsLeft;
  const isFading = sleepTimer.isFading;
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

  // Subscribe to centralized sleep & focus timer with gentle sensory fade-out
  useEffect(() => {
    const unsub = subscribeToSoundscapeSleepTimer((st) => {
      setSleepTimer(st);
    });
    return () => unsub();
  }, []);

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
    setSoundscapeSleepTimer(minutes);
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
        playBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25',
        stopBtn: 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25 ring-2 ring-rose-400/50',
        accentText: 'text-emerald-700 dark:text-emerald-300',
      };
    }
    if (isDinoTheme) {
      return {
        card: 'bg-amber-50/50 dark:bg-stone-900/90 border-amber-300/80 dark:border-amber-700/60 text-amber-950 dark:text-amber-50',
        badge: 'bg-amber-100/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700',
        playBtn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/25',
        stopBtn: 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25 ring-2 ring-rose-400/50',
        accentText: 'text-amber-800 dark:text-amber-300',
      };
    }
    if (isFrogTheme) {
      return {
        card: 'bg-lime-50/50 dark:bg-stone-900/90 border-lime-300/80 dark:border-lime-700/60 text-lime-950 dark:text-lime-50',
        badge: 'bg-lime-100/80 dark:bg-lime-900/40 text-lime-900 dark:text-lime-200 border-lime-300 dark:border-lime-700',
        playBtn: 'bg-lime-600 hover:bg-lime-700 text-white shadow-lime-600/25',
        stopBtn: 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25 ring-2 ring-rose-400/50',
        accentText: 'text-lime-800 dark:text-lime-300',
      };
    }
    // Classic Warm Honeycomb Bee palette
    return {
      card: 'bg-[#FCF9F2] dark:bg-stone-900/90 border-[#E8DFC2] dark:border-stone-700/60 text-[#2D241E] dark:text-stone-100',
      badge: 'bg-amber-100/90 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700',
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
        <div className="flex items-center gap-3 min-w-0 flex-1">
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
            title={t('Explore all soundscapes & mixer')}
            aria-label={t('Explore all soundscapes & mixer')}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── 2. HONEYCOMB SOUND PODS ── */}
      <div className="flex items-start justify-start sm:justify-between gap-1.5 sm:gap-2.5 overflow-x-auto pb-2 pt-1 scrollbar-none -mx-1 px-1">
        {HONEYCOMB_PODS.map((pod) => {
          const isActive = activeSoundIds.includes(pod.id);
          const isLocked = !isPremium && !FREE_SOUNDSCAPE_IDS.includes(pod.id);

          return (
            <div key={pod.id} className="flex flex-col items-center shrink-0 w-[52px] sm:w-[58px] group">
              {/* Tactile Honeycomb Pod Button */}
              <button
                type="button"
                onClick={() => handlePresetClick(pod.id)}
                aria-label={`${t(pod.name)} sound pod. ${isActive ? 'Currently playing' : 'Tap to play'}`}
                aria-pressed={isActive}
                className={`relative w-[48px] h-[54px] sm:w-[54px] sm:h-[60px] flex items-center justify-center cursor-pointer transition-all duration-300 transform active:scale-92 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${
                  isActive
                    ? 'drop-shadow-[0_0_16px_rgba(245,158,11,0.65)] text-[#451A03] scale-105'
                    : 'drop-shadow-[0_2px_4px_rgba(120,94,58,0.08)] text-[#6B512F] hover:text-[#451A03] hover:scale-103'
                }`}
              >
                {isLocked && (
                  <span className="absolute -top-1 -right-1 z-20 px-1 py-0.2 rounded-full bg-amber-400 text-amber-950 text-[8px] font-black shadow-2xs">
                    Plus
                  </span>
                )}

                {/* Custom Honeycomb Hexagon Shape */}
                <ThemedSoundPodShape
                  id={pod.id}
                  isPlaying={isActive}
                  type="wood"
                  isNightMode={false}
                  themeCategory="classic"
                />

                {/* Content Vector Icon */}
                <div className="relative z-10 flex items-center justify-center pointer-events-none">
                  {pod.icon(isActive)}
                </div>

                {/* Active Calming Audio Wave Pulse Indicator */}
                {isActive && (
                  <span className="absolute -bottom-1 z-20 flex items-center gap-0.5 bg-amber-600 dark:bg-amber-500 text-white px-1.5 py-0.5 rounded-full shadow-2xs pointer-events-none">
                    <span className="w-0.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDuration: '0.8s' }} />
                    <span className="w-0.5 h-2.5 bg-white rounded-full animate-bounce" style={{ animationDuration: '0.6s' }} />
                    <span className="w-0.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDuration: '0.9s' }} />
                  </span>
                )}
              </button>

              {/* Centered Name Below Pod */}
              <span
                className={`mt-1.5 text-center text-[10.5px] sm:text-[11.5px] leading-tight select-none transition-colors line-clamp-2 px-0.5 ${
                  isActive
                    ? 'font-black text-[#451A03] dark:text-amber-300'
                    : 'font-bold text-[#2D241E] dark:text-stone-300 group-hover:text-black dark:group-hover:text-white'
                }`}
              >
                {t(pod.name)}
              </span>
            </div>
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

        {/* Sleep / Focus Timer Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick Sleep Timer Pills for one-tap auto shut-off */}
          <div className="flex items-center gap-1">
            {[15, 30, 45].map((mins) => {
              const isSelected = timerMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleSelectTimer(isSelected ? null : mins)}
                  className={`min-h-[30px] px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer active:scale-95 ${
                    isSelected
                      ? 'bg-amber-400 text-amber-950 border-amber-500 font-black shadow-2xs'
                      : 'bg-white/80 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-stone-50'
                  }`}
                  title={`${mins} ${t('minutes sleep timer')}`}
                >
                  {mins}m
                </button>
              );
            })}
          </div>

          {/* Sleep / Focus Timer Dropdown & Active Countdown Badge */}
          <div ref={timerMenuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowTimerMenu((prev) => !prev)}
              className={`min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                timerMinutes !== null
                  ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700'
                  : 'bg-white/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-stone-50'
              }`}
              title={t('Set an automatic shut-off timer')}
              aria-label={t('Set an automatic shut-off timer')}
            >
              <Clock className={`w-3.5 h-3.5 ${timerMinutes !== null ? 'animate-spin text-amber-600 dark:text-amber-400' : 'text-stone-500 dark:text-stone-400'}`} style={timerMinutes !== null ? { animationDuration: '6s' } : undefined} />
              {timerSecondsLeft !== null ? (
                <span className={`font-black tabular-nums ${isFading ? 'text-purple-600 dark:text-purple-300 animate-pulse' : 'text-amber-700 dark:text-amber-300'}`}>
                  {isFading ? t('Fading out...') : formatCountdown(timerSecondsLeft)}
                </span>
              ) : (
                <span className="hidden sm:inline">{t('More')}</span>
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
  </div>
);
};
