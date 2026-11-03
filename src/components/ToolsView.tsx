import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, Wrench, HelpCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../services/translator';
import {
  FidgetBubblesSticker,
  BreathingCloudSticker,
  DecisionWheelSticker,
  CountdownTimerSticker,
  MusicSensorySticker,
  EyeSeeSticker,
  TurtlePondReedsSticker,
  TurtlePottedFernSticker,
  TurtlePondFidgetBubblesSticker,
  TurtleSandTimerSticker,
  TurtleWoodenWheelSticker,
  BeeMascotSticker,
  ArtCraftsSticker,
  TeenHeadphonesSticker,
  TurtleShellHeadphonesSticker,
  TurtleSpringLagoonPoolSticker,
} from './icons/JournalStickers';
import { playChime } from '../utils/audio';
import { getThemeWidgetStyles } from '../utils/themeWidgetHelper';
import {
  ToolkitCustomizerModal,
  DEFAULT_TOOLKIT_CARDS,
  ALL_TOOLKIT_CARDS_ENABLED,
  EMPTY_TOOLKIT_CARDS,
  ToolCardConfig,
  ToolCardId,
} from './ToolkitCustomizerModal';
import { CaregiverLockShield } from './CaregiverLockShield';
import { TabWidgetGuideModal } from './common/TabWidgetGuideModal';

type ToolCategory = 'all' | 'calm' | 'play' | 'focus' | 'sos';

export const ToolsView: React.FC = () => {
  const {
    settings,
    activeTheme,
    userAgeGroup,
    setShowFidgetModal,
    setShowCalmPaintModal,
    setShowDecisionWheelModal,
    setShowPieTimerModal,
    setShowNoiseMeterModal,
    setShowFluidSandboxModal,
    setShowWidgetStudioModal,
    openCopingToolkit,
    updateEnabledFeatures,
  } = useApp();

  const themeStyles = getThemeWidgetStyles(activeTheme);
  const isColorCoded = settings?.colorCodedActionCards === true;
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const [selectedCategory, setSelectedCategory] = useState<ToolCategory>('all');
  const [showCustomizer, setShowCustomizer] = useState<boolean>(false);
  const [showTabGuide, setShowTabGuide] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      const globalSeen = localStorage.getItem('beeyou_guide_seen_tools');
      if (globalSeen === 'true') return false;
      const profileId = localStorage.getItem('beeyou_active_profile_id') || 'default';
      const profileSeen = localStorage.getItem(`beeyou_guide_seen_tools_${profileId}`);
      if (profileSeen === 'true') return false;
      if (localStorage.getItem('beeyou_onboarding_completed') !== 'true') return false;
      return true;
    } catch {}
    return false;
  });

  const [toolsConfig, setToolsConfig] = useState<ToolCardConfig[]>(() => {
    try {
      const isCustomized = localStorage.getItem('beeyou_toolkit_customized') === 'true';
      if (!isCustomized) {
        return EMPTY_TOOLKIT_CARDS;
      }
      const saved = localStorage.getItem('beeyou_toolkit_cards_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // If the saved config is the legacy prototype default (8+ cards enabled), purge to clean blank slate
          const enabledCount = parsed.filter((p: any) => p.enabled).length;
          if (enabledCount >= 8) {
            localStorage.removeItem('beeyou_toolkit_customized');
            localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify(EMPTY_TOOLKIT_CARDS));
            return EMPTY_TOOLKIT_CARDS;
          }
          const sanitized = parsed.filter((p: any) => p.id !== 'five-point-scale');
          const existingIds = new Set(sanitized.map((p: any) => p.id));
          const missing = EMPTY_TOOLKIT_CARDS.filter((d) => !existingIds.has(d.id));
          return [...sanitized, ...missing];
        }
      }
    } catch {}
    return EMPTY_TOOLKIT_CARDS;
  });

  const handleUpdateConfig = (newConfig: ToolCardConfig[]) => {
    setToolsConfig(newConfig);
    try {
      localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify(newConfig));
      localStorage.setItem('beeyou_toolkit_customized', 'true');
    } catch {}

    const enabledIds = new Set(newConfig.filter((c) => c.enabled).map((c) => c.id));
    const featureUpdates: any = {};
    if (enabledIds.has('pie-timer')) featureUpdates.visualCountdownTimer = true;
    if (enabledIds.has('fidgets') || enabledIds.has('breathing') || enabledIds.has('decision-wheel')) {
      featureUpdates.sensoryBreathingPacer = true;
    }
    if (Object.keys(featureUpdates).length > 0 && updateEnabledFeatures) {
      updateEnabledFeatures(featureUpdates);
    }
  };

  const handleResetConfig = () => {
    setToolsConfig(EMPTY_TOOLKIT_CARDS);
    try {
      localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify(EMPTY_TOOLKIT_CARDS));
      localStorage.removeItem('beeyou_toolkit_customized');
    } catch {}
  };

  const toolDefinitions: Record<
    ToolCardId,
    {
      id: ToolCardId;
      category: ToolCategory;
      title: string;
      desc: string;
      badge: string;
      badgeClass: string;
      color: string;
      Sticker: React.FC<{ className?: string }>;
      action: () => void;
    }
  > = {
    fidgets: {
      id: 'fidgets',
      category: 'play',
      title: 'Digital Fidget Toys',
      desc: 'Tactile bubble popping with haptics, sensory sand ripples, and smooth marble rolling.',
      badge: 'Fidget & Play',
      badgeClass: isFrogTheme
        ? 'bg-lime-100 text-lime-800 border-lime-300'
        : 'bg-emerald-100 text-emerald-800 border-emerald-200',
      color: isFrogTheme
        ? 'border-2 border-lime-400/90 bg-lime-50/50 hover:bg-lime-50/90 text-lime-950'
        : 'border-2 border-emerald-300/80 bg-emerald-50/40 hover:bg-emerald-50/80 text-emerald-950',
      Sticker: isTurtleTheme ? TurtlePondFidgetBubblesSticker : FidgetBubblesSticker,
      action: () => setShowFidgetModal(true),
    },
    'calm-paint': {
      id: 'calm-paint',
      category: 'play',
      title: 'Calm Paint & Doodle',
      desc: 'Sensory fingerpainting, soothing coloring, gentle stamps, and creative doodling.',
      badge: 'Sensory Art',
      badgeClass: isFrogTheme
        ? 'bg-lime-100 text-lime-800 border-lime-300'
        : isTurtleTheme
        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
        : 'bg-rose-100 text-rose-800 border-rose-200',
      color: isFrogTheme
        ? 'border-2 border-lime-400/90 bg-lime-50/50 hover:bg-lime-50/90 text-lime-950'
        : isTurtleTheme
        ? 'border-2 border-emerald-300/80 bg-emerald-50/40 hover:bg-emerald-50/80 text-emerald-950'
        : 'border-2 border-rose-300/80 bg-rose-50/40 hover:bg-rose-50/80 text-rose-950',
      Sticker: ArtCraftsSticker,
      action: () => setShowCalmPaintModal(true),
    },
    breathing: {
      id: 'breathing',
      category: 'calm',
      title: 'Deep Sensory Breathing',
      desc: 'Visual breathing pacers (box breathing, flower breath, 4-7-8) with gentle audio chimes.',
      badge: 'Breathing Pacer',
      badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
      color: 'border-2 border-teal-300/80 bg-teal-50/40 hover:bg-teal-50/80 text-teal-950',
      Sticker: isTurtleTheme ? TurtlePottedFernSticker : BreathingCloudSticker,
      action: () => openCopingToolkit('breathing'),
    },
    'pie-timer': {
      id: 'pie-timer',
      category: 'focus',
      title: 'Visual Countdown Timer',
      desc: 'Tactile circular Time Timer countdown clock to clearly visualize remaining time and transitions.',
      badge: 'Visual Clock',
      badgeClass: isFrogTheme
        ? 'bg-lime-100 text-lime-800 border-lime-300'
        : 'bg-amber-100 text-amber-800 border-amber-200',
      color: isFrogTheme
        ? 'border-2 border-lime-400/90 bg-lime-50/50 hover:bg-lime-50/90 text-lime-950'
        : isDinoTheme
        ? 'border-2 border-green-300/80 bg-green-50/40 hover:bg-green-50/80 text-green-950'
        : isTurtleTheme
        ? 'border-2 border-emerald-300/80 bg-emerald-50/40 hover:bg-emerald-50/80 text-emerald-950'
        : 'border-2 border-amber-300/80 bg-amber-50/40 hover:bg-amber-50/80 text-amber-950',
      Sticker: isTurtleTheme ? TurtleSandTimerSticker : CountdownTimerSticker,
      action: () => setShowPieTimerModal(true),
    },
    'noise-meter': {
      id: 'noise-meter',
      category: 'sos',
      title: 'Sensory Sound Level Meter',
      desc: 'Real-time room noise decibel meter with sensory overload zones, ear protection prompts, and calm shortcuts.',
      badge: 'Sound & Noise',
      badgeClass: isFrogTheme
        ? 'bg-lime-100 text-lime-900 border-lime-300'
        : isTurtleTheme
        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
        : 'bg-amber-100 text-amber-900 border-amber-300',
      color: isFrogTheme
        ? 'border-2 border-lime-400/90 bg-lime-50/50 hover:bg-lime-50/90 text-lime-950'
        : isTurtleTheme
        ? 'border-2 border-emerald-300/80 bg-emerald-50/40 hover:bg-emerald-50/80 text-emerald-950'
        : 'border-2 border-amber-300/80 bg-amber-50/40 hover:bg-amber-50/80 text-amber-950',
      Sticker: isTurtleTheme ? TurtleShellHeadphonesSticker : TeenHeadphonesSticker,
      action: () => setShowNoiseMeterModal(true),
    },
    'fluid-sandbox': {
      id: 'fluid-sandbox',
      category: 'play',
      title: 'Kinetic Sand & Fluid Stim Sandbox',
      desc: 'Mesmerizing visual stim sandbox with fluid waves, kinetic sand dunes, lava blobs, and cosmic starlight.',
      badge: 'Visual Stim & Play',
      badgeClass: isFrogTheme
        ? 'bg-lime-100 text-lime-900 border-lime-300'
        : isTurtleTheme
        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
        : 'bg-indigo-100 text-indigo-900 border-indigo-300',
      color: isFrogTheme
        ? 'border-2 border-lime-400/90 bg-lime-50/50 hover:bg-lime-50/90 text-lime-950'
        : isTurtleTheme
        ? 'border-2 border-emerald-300/80 bg-emerald-50/40 hover:bg-emerald-50/80 text-emerald-950'
        : 'border-2 border-indigo-300/80 bg-indigo-50/40 hover:bg-indigo-50/80 text-indigo-950',
      Sticker: isTurtleTheme ? TurtleSpringLagoonPoolSticker : FidgetBubblesSticker,
      action: () => setShowFluidSandboxModal(true),
    },
    grounding: {
      id: 'grounding',
      category: 'calm',
      title: '5-4-3-2-1 Grounding',
      desc: 'Guided countdown exercise to reconnect with surroundings during anxiety or sensory overwhelm.',
      badge: 'Sensory Grounding',
      badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200',
      color: 'border-2 border-cyan-300/80 bg-cyan-50/40 hover:bg-cyan-50/80 text-cyan-950',
      Sticker: EyeSeeSticker,
      action: () => openCopingToolkit('grounding'),
    },
    'ambient-sounds': {
      id: 'ambient-sounds',
      category: 'calm',
      title: 'Soothing Ambient Sounds',
      desc: 'Multi-track ambient soundscape mixer (gentle rain, ocean waves, forest birds, white noise).',
      badge: 'Soundscapes',
      badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      color: 'border-2 border-indigo-300/80 bg-indigo-50/40 hover:bg-indigo-50/80 text-indigo-950',
      Sticker: isTurtleTheme ? TurtlePondReedsSticker : MusicSensorySticker,
      action: () => openCopingToolkit('sound'),
    },
    'decision-wheel': {
      id: 'decision-wheel',
      category: 'play',
      title: 'Decision Wheel Spinner',
      desc: 'Break choice paralysis and make fun, easy decisions with an animated spinning wheel.',
      badge: 'Choice Spinner',
      badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
      color: 'border-2 border-purple-300/80 bg-purple-50/40 hover:bg-purple-50/80 text-purple-950',
      Sticker: isTurtleTheme ? TurtleWoodenWheelSticker : DecisionWheelSticker,
      action: () => setShowDecisionWheelModal(true),
    },
    'widget-studio': {
      id: 'widget-studio',
      category: 'focus',
      title: 'Home Screen & Device Widgets',
      desc: 'Design and customize 1-tap widgets for your phone or tablet home screen.',
      badge: 'Device Widgets',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      color: 'border-2 border-amber-400/90 bg-amber-50/50 hover:bg-amber-50/90 text-amber-950',
      Sticker: DecisionWheelSticker,
      action: () => setShowWidgetStudioModal(true),
    },
  };

  const orderedCards = toolsConfig
    .filter((c) => c.enabled)
    .map((c) => toolDefinitions[c.id])
    .filter(Boolean);

  const filteredCards = selectedCategory === 'all'
    ? orderedCards
    : orderedCards.filter((c) => c.category === selectedCategory);

  const categories: { id: ToolCategory; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'calm', label: 'Calm & Reset' },
    { id: 'play', label: 'Sensory Play' },
    { id: 'focus', label: 'Time & Focus' },
    { id: 'sos', label: 'Emotion & SOS' },
  ];

  return (
    <div className="flex flex-col flex-1 max-w-5xl mx-auto w-full px-3 sm:px-6 py-4 pb-28 space-y-4">
      {/* 1. TOP ISLAND BANNER */}
      <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-amber-900/50 rounded-3xl p-3 flex items-center justify-between gap-2 shadow-2xs relative overflow-hidden">
        <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 overflow-hidden z-10">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-2xl bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200/90 dark:border-amber-800/60 flex items-center justify-center shrink-0 shadow-2xs">
            <Wrench className="w-5 h-5 sm:w-6 sm:h-6 text-amber-900 dark:text-amber-300 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <h1 className="text-sm sm:text-lg font-black text-stone-900 dark:text-stone-100 leading-tight">
                {userAgeGroup === 'adult' ? t('Sensory Toolkit') : t('Tools & Sensory')}
              </h1>
              <span className="shrink-0 text-[10px] sm:text-xs font-black px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                {orderedCards.length}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs font-semibold text-stone-500 dark:text-stone-400 leading-snug mt-0.5">
              {t('Fidgets • Calming • Timers • Coping')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 z-10 shrink-0">
          <CaregiverLockShield
            title="Toolkit Customization"
            onUnlocked={() => setShowCustomizer(true)}
          >
            <button
              type="button"
              onClick={() => setShowCustomizer(true)}
              className="px-2 sm:px-3.5 py-1.5 sm:py-2 min-h-[34px] sm:min-h-[38px] rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-[11px] sm:text-sm flex items-center gap-1 sm:gap-1.5 shadow-2xs active:scale-95 cursor-pointer transition-all border border-amber-500/80"
              title={t('Customize and reorder tools')}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-80 shrink-0" aria-hidden="true" />
              <span>{t('Customize')}</span>
            </button>
          </CaregiverLockShield>

          <button
            type="button"
            onClick={() => {
              setShowTabGuide(true);
              playChime('tap');
            }}
            className="p-1.5 sm:px-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-900 dark:text-amber-200 font-bold text-xs flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition-all border border-amber-300/80 dark:border-slate-700 min-h-[34px] sm:min-h-[38px]"
            title={t('Tools Guide')}
            aria-label={t('Tools Guide')}
          >
            <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-800 dark:text-amber-300 stroke-[2.2]" />
            <span className="hidden sm:inline">{t('Guide')}</span>
          </button>
        </div>

        <div className="w-16 h-16 opacity-20 pointer-events-none absolute right-2 -bottom-1">
          <BeeMascotSticker className="w-full h-full object-contain" />
        </div>
      </div>

      {/* 2. CATEGORY FILTER PILLS */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0" role="tablist" aria-label={t('Tool Categories')}>
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const count = cat.id === 'all'
            ? orderedCards.length
            : orderedCards.filter((c) => c.category === cat.id).length;

          return (
            <button
              key={cat.id}
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedCategory(cat.id);
                playChime('tap');
              }}
              className={`py-1.5 sm:py-2 px-2.5 sm:px-3.5 rounded-2xl font-black text-[11px] sm:text-sm whitespace-nowrap flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer border active:scale-95 ${
                isSelected
                  ? 'bg-[#E3F2CE] dark:bg-emerald-950/60 text-stone-900 dark:text-stone-100 border-lime-300 dark:border-emerald-700/60 shadow-xs'
                  : 'bg-[#FFFDF7] dark:bg-slate-900 text-stone-700 dark:text-stone-300 border-amber-200/70 dark:border-slate-800 hover:border-amber-300'
              }`}
            >
              <span>{t(cat.label)}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-lime-200/80 dark:bg-emerald-900/80 text-emerald-950 dark:text-emerald-200'
                    : 'bg-amber-100/80 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Tools Cards Grid or Empty State */}
      {orderedCards.length === 0 ? (
        <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-amber-900/60 rounded-3xl p-6 sm:p-10 text-center shadow-xs space-y-4 my-2 relative overflow-hidden">
          <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto flex items-center justify-center">
            <BeeMascotSticker className="w-full h-full object-contain drop-shadow-sm" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg sm:text-xl font-black text-stone-900 dark:text-stone-100">
              {t('What do you want on your tools?')}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 font-medium leading-relaxed">
              {t('Your tools library is currently empty. Choose which calming, sensory, and focus tools you want to see, or turn them on and off anytime.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCustomizer(true)}
              className="px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer flex items-center gap-2 border border-amber-500/80 active:scale-95"
            >
              <SlidersHorizontal className="w-4 h-4 stroke-[2.5]" />
              <span>{t('Choose Tools')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleUpdateConfig(ALL_TOOLKIT_CARDS_ENABLED);
                try {
                  localStorage.setItem('beeyou_toolkit_customized', 'true');
                  localStorage.setItem('beeyou_tools_setup_completed', 'true');
                } catch {}
                playChime('star');
              }}
              className="px-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-stone-300 font-bold text-xs sm:text-sm transition-all cursor-pointer border border-stone-200 dark:border-slate-700 active:scale-95"
            >
              {t('Turn All Tools ON')}
            </button>
          </div>
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="p-8 text-center rounded-3xl border-2 border-dashed border-stone-300 bg-stone-50/70 space-y-3 my-4">
          <p className="font-black text-slate-800 text-base">
            {t('No tools in this category are enabled.')}
          </p>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-xs transition-all cursor-pointer"
          >
            {t('View All Enabled Tools')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[540px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4.5 pt-1">
          {filteredCards.map((tool) => {
            const Sticker = tool.Sticker;
            const cardClass = isColorCoded
              ? tool.color
              : `${themeStyles.card} !p-4 sm:!p-5 !rounded-3xl`;
            const badgeClass = isColorCoded
              ? `inline-flex items-center justify-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap border shadow-2xs ${tool.badgeClass}`
              : `inline-flex items-center justify-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap border shadow-2xs ${themeStyles.adventureTag}`;

            const cardButton = (
              <button
                key={tool.id}
                type="button"
                onClick={tool.action}
                className={`w-full text-center p-4 sm:p-5 rounded-3xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-[0_4px_14px_rgba(245,184,101,0.18)] active:scale-[0.98] cursor-pointer transition-all flex flex-col items-center justify-between text-center gap-3 group focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none ${cardClass}`}
              >
                {/* Centered Top Badge */}
                <div className="w-full flex items-center justify-center">
                  <span className={badgeClass}>{t(tool.badge)}</span>
                </div>

                {/* Centered Feature Sticker */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center my-1 group-hover:scale-110 transition-transform shrink-0 drop-shadow-xs">
                  <Sticker className="w-full h-full object-contain" />
                </div>

                {/* Centered Title & Description */}
                <div className="w-full flex flex-col items-center text-center min-w-0">
                  <h3
                    className={`font-black text-sm sm:text-base leading-snug transition-colors text-center break-words ${
                      isColorCoded ? 'text-slate-900 group-hover:text-slate-950' : themeStyles.headerText
                    }`}
                  >
                    {t(tool.title)}
                  </h3>
                  <p
                    className={`text-xs font-medium leading-relaxed mt-1 text-center line-clamp-3 break-words ${
                      isColorCoded ? 'opacity-85' : themeStyles.headerSubtext
                    }`}
                  >
                    {t(tool.desc)}
                  </p>
                </div>
              </button>
            );

            // Option 4: Caregiver PIN / Lock on Widget Customization
            // Active ONLY for Child & Teen modes; completely OFF for adults.
            if (tool.id === 'widget-studio') {
              return (
                <CaregiverLockShield
                  key={tool.id}
                  title="Home Screen Widgets"
                  onUnlocked={tool.action}
                  className="w-full flex flex-col"
                >
                  {cardButton}
                </CaregiverLockShield>
              );
            }

            return cardButton;
          })}
        </div>
      )}

      {/* Toolkit Customizer Modal */}
      <ToolkitCustomizerModal
        isOpen={showCustomizer}
        onClose={() => setShowCustomizer(false)}
        cardsConfig={toolsConfig}
        onChange={handleUpdateConfig}
        onReset={handleResetConfig}
      />

      {/* Guide on how to add/customize sensory tools */}
      <TabWidgetGuideModal
        isOpen={showTabGuide}
        onClose={() => setShowTabGuide(false)}
        tabType="tools"
        onOpenCustomizer={() => setShowCustomizer(true)}
      />
    </div>
  );
};
