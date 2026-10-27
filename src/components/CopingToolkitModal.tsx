import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { X } from 'lucide-react';
import { 
  playChime, 
  stopSoundscape, 
  getSavedSoundscapeVolume,
  subscribeToSoundscapes, 
  getActiveSoundscapes, 
  SOUNDSCAPES_CATALOG 
} from '../utils/audio';
import { SoundscapeId } from '../types';
import { t } from '../services/translator';
import { SoundChimeGrid } from './soundscapes/SoundChimeGrid';
import { RoutineStickerIcon, TURTLE_STICKER_SWAPS, DINO_STICKER_SWAPS } from './icons/JournalStickers';

export const CopingToolkitModal: React.FC = () => {
  const {
    showCopingToolkit,
    setShowCopingToolkit,
    speak,
    announce,
    childProfile,
    isPremium,
    triggerUpgrade,
    setShowPieTimerModal,
    activeVisualTimer,
    startVisualTimer,
    pauseVisualTimer,
    resumeVisualTimer,
    resetVisualTimer,
    breathingConfig,
    calmStrategies,
    setShowEditCalmModal,
    copingToolkitTab,
    setCopingToolkitTab,
    settings,
    activeTheme,
  } = useApp();

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const activeTab: 'breathing' | 'strategies' | 'timer' | 'grounding' | 'sound' = copingToolkitTab || 'breathing';

  // Breathing state with live countdown
  type BreathePhaseType = 'inhale' | 'hold' | 'exhale' | 'rest';
  const [breathePhaseType, setBreathePhaseType] = useState<BreathePhaseType>('inhale');
  const [breatheSecondsLeft, setBreatheSecondsLeft] = useState<number>(4);
  const [breatheScale, setBreatheScale] = useState(1);
  const [breatheTransitionDuration, setBreatheTransitionDuration] = useState<number>(4);
  const [breathingAudioEnabled, setBreathingAudioEnabled] = useState(false);

  // Timer state (synchronized with global activeVisualTimer)
  const [localTimerMinutes, setLocalTimerMinutes] = useState(3);
  const timerMinutes = activeVisualTimer?.totalSeconds
    ? Math.max(1, Math.round(activeVisualTimer.totalSeconds / 60))
    : localTimerMinutes;
  const timerSecondsLeft = activeVisualTimer ? activeVisualTimer.secondsLeft : localTimerMinutes * 60;
  const isTimerRunning = activeVisualTimer?.isRunning ?? false;

  // Multi-track combinable soundscape state with persistent volume memory
  const [activeSoundIds, setActiveSoundIds] = useState<SoundscapeId[]>(() => getActiveSoundscapes());
  const [soundVolumes, setSoundVolumes] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    SOUNDSCAPES_CATALOG.forEach((s) => {
      map[s.id] = getSavedSoundscapeVolume(s.id);
    });
    return map;
  });

  // Grounding state
  const [groundingStep, setGroundingStep] = useState(0);

  // Strategy category filter
  const [strategyFilter, setStrategyFilter] = useState<string>('all');

  // Subscribe to live multi-track soundscape changes
  useEffect(() => {
    const unsub = subscribeToSoundscapes((ids) => {
      setActiveSoundIds(ids);
      setSoundVolumes((prev) => {
        const next = { ...prev };
        ids.forEach((id) => {
          next[id] = getSavedSoundscapeVolume(id);
        });
        return next;
      });
    });
    return () => unsub();
  }, []);

  const inhaleSec = breathingConfig?.inhaleSec || 4;
  const holdSec = breathingConfig?.holdSec || 3;
  const exhaleSec = breathingConfig?.exhaleSec || 4;
  const pauseSec = breathingConfig?.pauseSec ?? 1;

  // Breathing loop with live countdown & smooth duration synchronization
  useEffect(() => {
    if (!showCopingToolkit || activeTab !== 'breathing') return;

    let currentPhase: BreathePhaseType = 'inhale';
    let secondsRemaining = inhaleSec;

    setBreathePhaseType('inhale');
    setBreatheSecondsLeft(inhaleSec);
    setBreatheScale(1);
    setBreatheTransitionDuration(inhaleSec);

    const frameId = requestAnimationFrame(() => {
      setBreatheScale(1.35);
    });

    if (settings?.soundEffects && breathingAudioEnabled) {
      playChime('breathe');
    }

    const interval = setInterval(() => {
      secondsRemaining -= 1;

      if (secondsRemaining > 0) {
        setBreatheSecondsLeft(secondsRemaining);
      } else {
        // Phase transition when counter hits 0
        if (currentPhase === 'inhale') {
          if (holdSec > 0) {
            currentPhase = 'hold';
            secondsRemaining = holdSec;
            setBreathePhaseType('hold');
            setBreatheSecondsLeft(holdSec);
            setBreatheTransitionDuration(0.3);
          } else {
            currentPhase = 'exhale';
            secondsRemaining = exhaleSec;
            setBreathePhaseType('exhale');
            setBreatheSecondsLeft(exhaleSec);
            setBreatheScale(1.0);
            setBreatheTransitionDuration(exhaleSec);
          }
        } else if (currentPhase === 'hold') {
          currentPhase = 'exhale';
          secondsRemaining = exhaleSec;
          setBreathePhaseType('exhale');
          setBreatheSecondsLeft(exhaleSec);
          setBreatheScale(1.0);
          setBreatheTransitionDuration(exhaleSec);
        } else if (currentPhase === 'exhale') {
          if (pauseSec > 0) {
            currentPhase = 'rest';
            secondsRemaining = pauseSec;
            setBreathePhaseType('rest');
            setBreatheSecondsLeft(pauseSec);
            setBreatheTransitionDuration(0.3);
          } else {
            currentPhase = 'inhale';
            secondsRemaining = inhaleSec;
            setBreathePhaseType('inhale');
            setBreatheSecondsLeft(inhaleSec);
            setBreatheScale(1.35);
            setBreatheTransitionDuration(inhaleSec);
            if (settings?.soundEffects && breathingAudioEnabled) {
              playChime('breathe');
            }
          }
        } else if (currentPhase === 'rest') {
          currentPhase = 'inhale';
          secondsRemaining = inhaleSec;
          setBreathePhaseType('inhale');
          setBreatheSecondsLeft(inhaleSec);
          setBreatheScale(1.35);
          setBreatheTransitionDuration(inhaleSec);
          if (settings?.soundEffects && breathingAudioEnabled) {
            playChime('breathe');
          }
        }
      }
    }, 1000);

    return () => {
      cancelAnimationFrame(frameId);
      clearInterval(interval);
      setBreatheScale(1);
    };
  }, [showCopingToolkit, activeTab, inhaleSec, holdSec, exhaleSec, pauseSec, settings?.soundEffects, breathingAudioEnabled]);

  // Stop soundscapes whenever modal is closed or unmounted
  useEffect(() => {
    if (!showCopingToolkit) {
      stopSoundscape();
    }
    return () => {
      stopSoundscape();
    };
  }, [showCopingToolkit]);

  const selectTab = (tab: 'breathing' | 'strategies' | 'timer' | 'grounding' | 'sound') => {
    setCopingToolkitTab(tab);
  };

  if (!showCopingToolkit) return null;

  const startBreakTimer = (mins: number) => {
    setLocalTimerMinutes(mins);
    startVisualTimer(mins * 60, 'break', t('Break Timer'));
  };

  const getBreathePhaseTitle = (phase: BreathePhaseType) => {
    switch (phase) {
      case 'inhale':
        return t('Inhale');
      case 'hold':
        return t('Hold gently');
      case 'exhale':
        return t('Exhale softly');
      case 'rest':
        return t('Rest');
      default:
        return t('Breathe');
    }
  };

  const getThemedStickerSrc = (src: string) => {
    if (isTurtleTheme && TURTLE_STICKER_SWAPS[src]) return TURTLE_STICKER_SWAPS[src];
    if (isDinoTheme && DINO_STICKER_SWAPS[src]) return DINO_STICKER_SWAPS[src];
    return src;
  };

  const groundingItems = [
    {
      step: 5,
      title: 'Look Around: 5 things you can see',
      prompt: 'Notice colors, shapes, or lights in the room.',
      stickerSrc: getThemedStickerSrc('/assets/stickers/eye_see.webp'),
    },
    {
      step: 4,
      title: 'Touch Gently: 4 things you can feel',
      prompt: 'Touch your soft clothes, the cool floor, or your comfort toy.',
      stickerSrc: '/assets/stickers/grounding_touch_hand.webp',
    },
    {
      step: 3,
      title: 'Listen Closely: 3 things you can hear',
      prompt: 'Listen to the quiet hum, birds outside, or your own breath.',
      stickerSrc: '/assets/stickers/grounding_hear_ear.webp',
    },
    {
      step: 2,
      title: 'Smell: 2 scents around you',
      prompt: 'Take a soft breath through your nose.',
      stickerSrc: '/assets/stickers/grounding_smell_nose.webp',
    },
    {
      step: 1,
      title: 'Taste / Sip: 1 cool sip of water',
      prompt: 'Take a gentle swallow or relax your jaw.',
      stickerSrc: getThemedStickerSrc('/assets/stickers/routine_water_drink.webp'),
    },
  ];

  const toolHeaderConfig: Record<string, { title: string; subtitle: string; stickerSrc?: string }> = {
    sound: {
      title: 'Sensory Room Soundscapes',
      subtitle: 'Procedural acoustic masking & soothing sensory frequencies',
      stickerSrc: isTurtleTheme ? '/assets/stickers/turtle_pond_reeds.webp' : getThemedStickerSrc('/assets/stickers/music_sensory.webp'),
    },
    breathing: {
      title: 'Sensory Breathing Pacer',
      subtitle: 'Follow the gentle bubble to pause, breathe, and reset',
      stickerSrc: getThemedStickerSrc('/assets/stickers/breathing_cloud.webp'),
    },
    grounding: {
      title: '5-4-3-2-1 Grounding',
      subtitle: 'Sensory countdown to reset during overwhelm',
      stickerSrc: getThemedStickerSrc('/assets/stickers/eye_see.webp'),
    },
    timer: {
      title: 'Break Timer',
      subtitle: 'Gentle visual timer to pause and reset',
      stickerSrc: getThemedStickerSrc('/assets/stickers/timer_clock.webp'),
    },
    strategies: {
      title: 'Calming Coping Strategies',
      subtitle: 'Personalized regulation and comfort strategies',
      stickerSrc: getThemedStickerSrc('/assets/stickers/fav_love_heart.webp'),
    },
  };

  const headerInfo = toolHeaderConfig[activeTab] || {
    title: 'Calm & Coping Toolkit',
    subtitle: 'Safe space to pause, breathe, and reset',
  };

  const quickNeeds = [
    { text: 'I want a glass of water.', stickerSrc: getThemedStickerSrc('/assets/stickers/routine_water_drink.webp') },
    { text: 'Can I have a hug?', stickerSrc: getThemedStickerSrc('/assets/stickers/fav_love_heart.webp') },
    { text: 'I want to sit quietly.', stickerSrc: isTurtleTheme ? '/assets/stickers/turtle_whispering_reed_quiet.webp' : getThemedStickerSrc('/assets/stickers/fav_quiet_break.webp') },
    { text: 'I want my comfort item.', stickerSrc: isTurtleTheme ? '/assets/stickers/turtle_cozy_shell_retreat.webp' : getThemedStickerSrc('/assets/stickers/toy_box.webp') },
    { text: 'Can we go home?', stickerSrc: isTurtleTheme ? '/assets/stickers/turtle_moss_cottage_home.webp' : '/assets/stickers/home_house.webp' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(headerInfo.title)}
      className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={() => {
        stopSoundscape();
        setShowCopingToolkit(false);
      }}
    >
      <div
        className={`bg-[#FFFDF7] dark:bg-slate-900 w-full ${activeTab === 'sound' ? 'max-w-4xl' : 'max-w-lg'} max-h-[calc(100dvh-2.5rem)] rounded-3xl shadow-2xl border-2 ${
          isFrogTheme
            ? 'border-lime-400 dark:border-lime-500/60'
            : isTurtleTheme
            ? 'border-emerald-300 dark:border-emerald-500/60'
            : isDinoTheme
              ? 'border-green-400 dark:border-green-500/60'
              : 'border-amber-300 dark:border-amber-500/60'
        } overflow-hidden flex flex-col animate-in zoom-in-95 duration-150 transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`${
          isFrogTheme
            ? 'bg-gradient-to-r from-lime-600 via-emerald-700 to-teal-800'
            : isTurtleTheme
            ? 'bg-gradient-to-r from-emerald-600 via-teal-700 to-emerald-800'
            : isDinoTheme
              ? 'bg-gradient-to-r from-green-700 via-emerald-800 to-amber-900'
              : 'bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500'
        } p-3.5 sm:p-5 text-white flex items-center justify-between gap-2 shrink-0 shadow-xs`}>
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/30 flex items-center justify-center p-1.5 shadow-2xs shrink-0">
              {headerInfo.stickerSrc ? (
                <img
                  src={headerInfo.stickerSrc}
                  alt={headerInfo.title}
                  className="w-7 h-7 sm:w-9 sm:h-9 object-contain drop-shadow-xs select-none pointer-events-none"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = 'none';
                  }}
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-black text-white leading-tight drop-shadow-2xs">{t(headerInfo.title)}</h2>
              <p className="text-[11px] sm:text-xs text-amber-100 font-medium leading-snug mt-0.5">{t(headerInfo.subtitle)}</p>
            </div>
          </div>
          <button
            type="button"
            data-compact="true"
            onClick={() => {
              playChime('tap');
              stopSoundscape();
              setShowCopingToolkit(false);
            }}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white/20 hover:bg-white/30 text-white active:scale-95 transition-all cursor-pointer flex items-center justify-center backdrop-blur-xs shrink-0 focus-visible:ring-4 ${
              isFrogTheme ? 'focus-visible:ring-lime-300' : isDinoTheme ? 'focus-visible:ring-green-300' : isTurtleTheme ? 'focus-visible:ring-emerald-300' : 'focus-visible:ring-amber-300'
            } focus-visible:outline-none`}
            aria-label="Close"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab Selector - only shown when not on sound tool */}
        {activeTab !== 'sound' && (
          <div className={`grid grid-cols-2 sm:flex sm:flex-wrap border-b-2 ${
            isFrogTheme ? 'border-lime-200/80 bg-[#F4F9F1]' : isDinoTheme ? 'border-green-200/80 bg-[#F2F8F1]' : isTurtleTheme ? 'border-emerald-200/80 bg-[#EEF7F2]' : 'border-amber-200/80 bg-[#FFF9EE]'
          } p-2 gap-1.5 sm:gap-2 shrink-0`}>
            {[
              { id: 'breathing', label: 'Deep Breathing', stickerSrc: '/assets/stickers/breathing_cloud.webp' },
              { id: 'strategies', label: 'Calm Tools', stickerSrc: '/assets/stickers/fav_love_heart.webp' },
              { id: 'timer', label: 'Break Timer', stickerSrc: '/assets/stickers/timer_clock.webp' },
              { id: 'grounding', label: '5-4-3-2-1', stickerSrc: '/assets/stickers/eye_see.webp' },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-compact="true"
                  onClick={() => {
                    playChime('tap');
                    selectTab(tab.id as any);
                  }}
                  className={`py-2 px-2.5 sm:px-3.5 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer whitespace-nowrap min-h-[38px] sm:min-h-[42px] active:scale-95 ${
                    isActive
                      ? isFrogTheme
                        ? 'bg-gradient-to-r from-lime-600 to-emerald-700 text-white shadow-sm ring-2 ring-lime-400'
                        : isDinoTheme
                        ? 'bg-gradient-to-r from-green-600 to-emerald-700 text-white shadow-sm ring-2 ring-green-400'
                        : isTurtleTheme
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-sm ring-2 ring-emerald-400'
                          : 'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-sm ring-2 ring-amber-300'
                      : isFrogTheme
                        ? 'bg-white/80 hover:bg-lime-100/70 text-slate-700 border border-lime-200/70'
                        : isDinoTheme
                        ? 'bg-white/80 hover:bg-green-100/70 text-slate-700 border border-green-200/70'
                        : isTurtleTheme
                          ? 'bg-white/80 hover:bg-emerald-100/70 text-slate-700 border border-emerald-200/70'
                          : 'bg-white/80 hover:bg-amber-100/70 text-slate-700 border border-amber-200/70'
                  }`}
                >
                  <img
                    src={getThemedStickerSrc(tab.stickerSrc)}
                    alt={tab.label}
                    className="w-4 h-4 sm:w-5 sm:h-5 object-contain select-none pointer-events-none drop-shadow-2xs shrink-0"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                  <span>{t(tab.label)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Tab Content */}
        <div className="p-3.5 sm:p-6 overflow-y-auto flex-1 min-h-0 flex flex-col items-stretch justify-start text-left">
          {/* TAB 1: BREATHING */}
          {activeTab === 'breathing' && (
            <div className="flex flex-col items-center justify-center py-4 w-full">
              <div
                className="w-48 h-48 rounded-full bg-gradient-to-tr from-amber-300 via-amber-200 to-yellow-300 flex items-center justify-center shadow-lg transition-transform ease-in-out border-4 border-white ring-8 ring-amber-200/50"
                style={{
                  transform: `scale(${breatheScale})`,
                  transitionDuration: `${breatheTransitionDuration}s`,
                }}
              >
                <div className="w-34 h-34 rounded-full bg-white/95 backdrop-blur-xs flex flex-col items-center justify-center p-3 text-amber-950 shadow-inner">
                  <img
                    src="/assets/stickers/calm_wind.webp"
                    alt="Breathe"
                    className="w-10 h-10 object-contain drop-shadow-2xs select-none pointer-events-none mb-1 animate-pulse"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                  <span className="font-black text-sm sm:text-base tracking-tight leading-tight text-center text-amber-950">
                    {getBreathePhaseTitle(breathePhaseType)}
                  </span>
                  <span
                    key={`${breathePhaseType}-${breatheSecondsLeft}`}
                    className="font-bold text-xs sm:text-sm text-amber-900/80 mt-0.5 tabular-nums select-none"
                  >
                    ({breatheSecondsLeft}s)
                  </span>
                </div>
              </div>
              <p className="text-slate-700 font-medium text-xs sm:text-sm mt-6 max-w-xs text-center leading-relaxed">
                {t('Follow the gentle bubble. Breathe in slowly through your nose, hold, and breathe out like blowing a dandelion.')}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playChime('tap');
                    setShowEditCalmModal(true);
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-black border-2 border-amber-200/90 flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-95"
                >
                  <span>{t('Customize Pace')} ({inhaleSec}s - {holdSec}s - {exhaleSec}s)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playChime('tap');
                    setBreathingAudioEnabled((prev) => !prev);
                  }}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-black border-2 flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-95 ${
                    breathingAudioEnabled
                      ? 'bg-amber-500 hover:bg-amber-600 text-amber-950 border-amber-600 shadow-xs ring-2 ring-amber-300'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-200/90'
                  }`}
                  aria-label={breathingAudioEnabled ? t('Mute chime cue') : t('Enable chime cue')}
                >
                  <span>{breathingAudioEnabled ? t('Chime Sound: On') : t('Chime Sound: Off')}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB: CALM TOOLS & COPING STRATEGIES */}
          {activeTab === 'strategies' && (
            <div className="w-full flex flex-col gap-3 text-left animate-in fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-[#2D241E]">{t('Calming Coping Strategies')}</h3>
                  <p className="text-xs text-[#7A4D05] font-semibold leading-snug">{t('Pick a comforting activity to regulate your nervous system')}</p>
                </div>
                <button
                  type="button"
                  data-compact="true"
                  onClick={() => {
                    playChime('tap');
                    setShowEditCalmModal(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-black border-2 border-amber-300 flex items-center justify-center cursor-pointer shadow-2xs active:scale-95 shrink-0"
                >
                  <span>{t('Customize')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {calmStrategies.map((strat) => (
                  <div
                    key={strat.id}
                    className="p-3 sm:p-3.5 rounded-2xl bg-white hover:bg-amber-50/50 border-2 border-amber-200/80 hover:border-amber-300 transition-all flex flex-col justify-between gap-2.5 shadow-2xs group"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 p-1 rounded-2xl bg-[#FFF2D4] border border-[#FED676] shadow-2xs group-hover:scale-105 transition shrink-0 flex items-center justify-center">
                        <RoutineStickerIcon emoji={strat.emoji} title={strat.title} className="w-7 h-7 sm:w-8 sm:h-8 object-contain" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs sm:text-sm font-black text-slate-800 leading-snug">{t(strat.title)}</p>
                          {strat.durationMin && (
                            <span className="text-[10px] font-black text-amber-950 bg-amber-100/90 border border-amber-300/80 px-2 py-0.5 rounded-md shrink-0">
                              {strat.durationMin}m
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug font-medium">
                          {t(strat.instruction)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-amber-100">
                      <button
                        type="button"
                        data-compact="true"
                        onClick={() => {
                          speak(strat.instruction ? t(strat.instruction) : t(strat.title));
                          playChime('tap');
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 text-xs font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      >
                        <span>{t('Read')}</span>
                      </button>
                      {strat.durationMin && (
                        <button
                          type="button"
                          data-compact="true"
                          onClick={() => {
                            startBreakTimer(strat.durationMin || 3);
                            selectTab('timer');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-white text-xs font-black flex items-center justify-center cursor-pointer shadow-xs active:scale-95"
                        >
                          <span>{t('Start')} {strat.durationMin}m {t('Timer')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: VISUAL BREAK TIMER */}
          {activeTab === 'timer' && (
            <div className="w-full flex flex-col items-center">
              <div className="text-4xl sm:text-6xl font-black text-[#2D241E] my-2 sm:my-4 font-mono tracking-wider drop-shadow-2xs">
                {Math.floor(timerSecondsLeft / 60)}:
                {String(timerSecondsLeft % 60).padStart(2, '0')}
              </div>

              {/* Progress bar */}
              <div className="w-full max-w-xs bg-amber-100/80 h-3.5 sm:h-4 rounded-full overflow-hidden mb-4 sm:mb-6 border-2 border-amber-300 shadow-inner">
                <div
                  className="bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 h-full transition-all duration-1000 rounded-full"
                  style={{
                    width: `${((timerMinutes * 60 - timerSecondsLeft) / (timerMinutes * 60)) * 100}%`,
                  }}
                />
              </div>

              {/* Timer presets */}
              <div className="grid grid-cols-4 gap-2 w-full max-w-xs mb-4">
                {[1, 3, 5, 10].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    data-compact="true"
                    onClick={() => startBreakTimer(mins)}
                    className={`px-2 py-2 rounded-2xl font-black text-xs sm:text-sm border-2 transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                      timerMinutes === mins && isTimerRunning
                        ? 'bg-[#FED676] text-[#2D241E] border-amber-400 shadow-xs ring-2 ring-amber-300'
                        : 'bg-white hover:bg-amber-50 text-slate-700 border-amber-200/90'
                    }`}
                  >
                    {mins} {t('min')}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (isTimerRunning) {
                      pauseVisualTimer();
                    } else if (activeVisualTimer && timerSecondsLeft > 0) {
                      resumeVisualTimer();
                    } else {
                      startVisualTimer(timerMinutes * 60, 'break', t('Break Timer'));
                    }
                  }}
                  className={`px-5 sm:px-6 py-2.5 rounded-2xl font-black text-xs sm:text-sm shadow-[0_3px_0_0_#B45309] transition-all active:translate-y-0.5 active:shadow-none cursor-pointer ${
                    isTimerRunning
                      ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 border border-amber-500'
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-white'
                  }`}
                >
                  {isTimerRunning ? t('Pause Timer') : t('Start Timer')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetVisualTimer(timerMinutes * 60);
                  }}
                  className="px-4 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-950 font-black text-xs sm:text-sm border-2 border-amber-200/90 cursor-pointer active:scale-95"
                >
                  {t('Reset')}
                </button>
              </div>

              {/* Quick shortcut to open Full Visual Pie Clock */}
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setShowPieTimerModal(true);
                }}
                className="mt-4 sm:mt-6 flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FFF2D4] hover:bg-[#FED676]/60 border-2 border-[#FED676] text-amber-950 text-xs font-black transition-all cursor-pointer shadow-2xs active:scale-95"
              >
                <img src="/assets/stickers/timer_clock.webp" alt="Pie Clock" className="w-5 h-5 object-contain drop-shadow-2xs select-none" />
                <span>{t('Open Full Pie Clock')}</span>
              </button>
            </div>
          )}

          {/* TAB 3: GROUNDING */}
          {activeTab === 'grounding' && (
            <div className="w-full max-w-md flex flex-col items-center mx-auto text-center py-2">
              <div className="w-20 h-20 rounded-3xl bg-[#FFF2D4] border-2 border-[#FED676] flex items-center justify-center p-2 mb-3 shadow-xs">
                {groundingItems[groundingStep].stickerSrc ? (
                  <img
                    src={groundingItems[groundingStep].stickerSrc}
                    alt={groundingItems[groundingStep].title}
                    className="w-14 h-14 object-contain drop-shadow-xs select-none pointer-events-none"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : null}
              </div>
              <h3 className="text-lg font-black text-[#2D241E] mb-1">
                {t(groundingItems[groundingStep].title)}
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm font-medium mb-6 max-w-sm leading-relaxed">
                {t(groundingItems[groundingStep].prompt)}
              </p>

              <div className="flex items-center gap-2.5 mb-6">
                {groundingItems.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      playChime('tap');
                      setGroundingStep(idx);
                    }}
                    className={`w-9 h-9 rounded-full font-black text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                      groundingStep === idx
                        ? 'bg-amber-500 text-amber-950 ring-2 ring-amber-400 shadow-xs'
                        : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                    }`}
                  >
                    {item.step}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  if (groundingStep < groundingItems.length - 1) {
                    setGroundingStep((p) => p + 1);
                    playChime('tap');
                  } else {
                    playChime('complete');
                    announce('Grounding exercise complete. You are doing great.');
                    setGroundingStep(0);
                  }
                }}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black text-sm shadow-[0_4px_0_0_#B45309] active:translate-y-0.5 active:shadow-none cursor-pointer transition-all"
              >
                {groundingStep < groundingItems.length - 1 ? t('Next Step') : t('All Finished!')}
              </button>
            </div>
          )}

          {/* TAB 4: SENSORY ROOM SOUNDSCAPES */}
          {activeTab === 'sound' && (
            <div className="w-full flex flex-col items-stretch py-1 text-left animate-in fade-in duration-200">
              <SoundChimeGrid
                activeSoundIds={activeSoundIds}
                soundVolumes={soundVolumes}
                onVolumeChange={(id, val) => {
                  setSoundVolumes((prev) => ({ ...prev, [id]: val }));
                }}
                isPremium={isPremium}
                onTriggerUpgrade={triggerUpgrade}
              />
            </div>
          )}

          {/* Quick Communication Strip - rendered inside scrollable area so it never covers up the active tool */}
          {activeTab !== 'sound' && (
            <div className={`mt-5 p-3 sm:p-4 rounded-2xl border-2 w-full ${
              isFrogTheme
                ? 'bg-[#F4F9F1] border-lime-200/80 text-lime-950'
                : isDinoTheme
                ? 'bg-[#F2F8F1] border-green-200/80 text-green-950'
                : isTurtleTheme
                  ? 'bg-[#EEF7F2] border-emerald-200/80 text-emerald-950'
                  : 'bg-[#FFF9EE] border-amber-200/80 text-amber-950'
            }`}>
              <div className="text-[11px] font-black uppercase tracking-wider mb-2 text-center">
                {t('Things you can ask for right now:')}
              </div>
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                {quickNeeds.map((need, idx) => (
                  <button
                    key={idx}
                    type="button"
                    data-compact="true"
                    aria-label={`Speak phrase: ${need.text}`}
                    onClick={() => {
                      speak(t(need.text));
                      playChime('tap');
                    }}
                    className={`px-3 py-2 min-h-[40px] rounded-xl bg-white ${
                      isFrogTheme
                        ? 'hover:bg-lime-100/70 border border-lime-200/90 hover:border-lime-400 focus-visible:ring-lime-400'
                        : isDinoTheme
                        ? 'hover:bg-green-100/70 border border-green-200/90 hover:border-green-400 focus-visible:ring-green-400'
                        : isTurtleTheme
                          ? 'hover:bg-emerald-100/70 border border-emerald-200/90 hover:border-emerald-400 focus-visible:ring-emerald-400'
                          : 'hover:bg-amber-100/70 border border-amber-200/90 hover:border-amber-400 focus-visible:ring-amber-400'
                    } text-[#2D241E] font-black text-xs sm:text-sm shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer flex items-center justify-center gap-2 transition-all focus-visible:ring-4 focus-visible:outline-none`}
                  >
                    <img
                      src={need.stickerSrc}
                      alt={need.text}
                      className="w-5 h-5 object-contain drop-shadow-2xs shrink-0 select-none pointer-events-none"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                        const icon = e.currentTarget.parentElement?.querySelector('.need-fallback-icon');
                        if (icon) (icon as HTMLElement).style.display = 'block';
                      }}
                    />
                    <span>{t(need.text)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
