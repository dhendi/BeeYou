import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, Heart, HelpCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { getThemeWidgetStyles } from '../utils/themeWidgetHelper';
import { EnabledFeatures } from '../types';
import {
  ThermometerSticker,
  MedicationSticker,
  ReadingBookSticker,
  ConnectHeartSticker,
  SpoonSticker,
  TurtleBambooSpoonsSticker,
  EveningMoonSticker,
  BeeMascotSticker,
  ChildPersonaSticker,
  IdCardSticker,
  WritingJournalSticker,
} from './icons/JournalStickers';
import {
  MeCustomizerModal,
  ALL_ME_CARDS_ENABLED,
  EMPTY_ME_CARDS,
  MeCardConfig,
  MeCardId,
} from './MeCustomizerModal';
import { CaregiverLockShield } from './CaregiverLockShield';
import { TabWidgetGuideModal } from './common/TabWidgetGuideModal';

export const MeView: React.FC = () => {
  const {
    settings,
    userAgeGroup,
    enabledFeatures,
    medications,
    moodJournalEntries,
    dailyRecollections,
    getCyclePhaseInfo,
    getTodaySpoonEntry,
    setShowFivePointModal,
    setShowMedicationModal,
    setShowMoodJournalModal,
    setShowCycleTrackerModal,
    setShowSpoonModal,
    setShowRecollectionModal,
    setShowAboutMeModal,
    setShowPassportModal,
    childProfile,
    activeTheme,
    updateEnabledFeatures,
  } = useApp();

  const themeStyles = getThemeWidgetStyles(activeTheme);
  const isColorCoded = settings?.colorCodedActionCards === true;
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isTeenOrAdult = userAgeGroup === 'teen' || userAgeGroup === 'adult';
  const cycleInfo = getCyclePhaseInfo ? getCyclePhaseInfo() : null;
  const todaySpoon = getTodaySpoonEntry();
  const nextMed = medications.find((m) => m.active);

  const [showCustomizer, setShowCustomizer] = useState<boolean>(false);
  const [showTabGuide, setShowTabGuide] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      const globalSeen = localStorage.getItem('beeyou_guide_seen_me');
      if (globalSeen === 'true') return false;
      const profileId = localStorage.getItem('beeyou_active_profile_id') || 'default';
      const profileSeen = localStorage.getItem(`beeyou_guide_seen_me_${profileId}`);
      if (profileSeen === 'true') return false;
      if (localStorage.getItem('beeyou_onboarding_completed') !== 'true') return false;
      return true;
    } catch {}
    return false;
  });
  const [cardsConfig, setCardsConfig] = useState<MeCardConfig[]>(() => {
    try {
      const isCustomized = localStorage.getItem('beeyou_me_customized') === 'true';
      if (!isCustomized) {
        return EMPTY_ME_CARDS;
      }
      const saved = localStorage.getItem('beeyou_me_cards_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // If the saved config is the legacy prototype default (8 cards enabled), purge to clean blank slate
          const enabledCount = parsed.filter((p: any) => p.enabled).length;
          if (enabledCount >= 8) {
            localStorage.removeItem('beeyou_me_customized');
            localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify(EMPTY_ME_CARDS));
            return EMPTY_ME_CARDS;
          }
          const existingIds = new Set(parsed.map((p: any) => p.id));
          const missing = EMPTY_ME_CARDS.filter((d) => !existingIds.has(d.id));
          return [...parsed, ...missing];
        }
      }
    } catch {}
    // Pristine blank slate: all cards disabled by default
    return EMPTY_ME_CARDS;
  });

  const handleUpdateConfig = (newConfig: MeCardConfig[]) => {
    setCardsConfig(newConfig);
    try {
      localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify(newConfig));
      localStorage.setItem('beeyou_me_customized', 'true');
      localStorage.setItem('beeyou_me_setup_completed', 'true');
    } catch {}

    const enabledIds = new Set(newConfig.filter((c) => c.enabled).map((c) => c.id));
    const featureUpdates: Partial<EnabledFeatures> = {};
    if (enabledIds.has('mood-journal')) featureUpdates.moodJournal = true;
    if (enabledIds.has('medications')) featureUpdates.medicationReminders = true;
    if (enabledIds.has('evening-reflection')) featureUpdates.dailyMoodRecollection = true;
    if (enabledIds.has('cycle-tracker')) featureUpdates.cycleTracker = true;
    if (Object.keys(featureUpdates).length > 0 && updateEnabledFeatures) {
      updateEnabledFeatures(featureUpdates);
    }
  };

  const handleResetConfig = () => {
    const emptyConfig = EMPTY_ME_CARDS;
    setCardsConfig(emptyConfig);
    try {
      localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify(emptyConfig));
      localStorage.removeItem('beeyou_me_customized');
      localStorage.removeItem('beeyou_me_setup_completed');
    } catch {}
  };

  const cardDefinitions: Record<
    MeCardId,
    {
      id: MeCardId;
      title: string;
      desc: string;
      badge: string;
      badgeClass: string;
      color: string;
      stickerBox: string;
      Sticker: React.FC<{ className?: string }>;
      show: boolean;
      action: () => void;
    }
  > = {
    'about-me': {
      id: 'about-me',
      title: isTeenOrAdult ? 'Advocacy & Medical ID' : 'About Me & Digital ID',
      desc: childProfile?.name
        ? `${childProfile.name}'s Safety ID card, emergency contacts, conditions & AAC tips.`
        : 'Emergency contacts, AAC communication notice, medical notes, and wallet card.',
      badge: 'Safety & ID',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      color: 'border-2 border-emerald-300/80 bg-emerald-50/40 hover:bg-emerald-50/80 text-emerald-950',
      stickerBox: 'bg-white border-emerald-200/90 shadow-2xs',
      Sticker: IdCardSticker,
      show: true,
      action: () => {
        setShowAboutMeModal(true);
        playChime('tap');
      },
    },
    'communication-passport': {
      id: 'communication-passport',
      title: 'Communication Passport',
      desc: '1-page printable summary for teachers, dentists & therapists with sensory triggers & coping items.',
      badge: 'Advocacy Profile',
      badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
      color: 'border-2 border-sky-300/80 bg-sky-50/40 hover:bg-sky-50/80 text-sky-950',
      stickerBox: 'bg-white border-sky-200/90 shadow-2xs',
      Sticker: ReadingBookSticker,
      show: true,
      action: () => {
        setShowPassportModal(true);
        playChime('tap');
      },
    },
    feelings: {
      id: 'feelings',
      title: 'Feelings & Thermometer',
      desc: 'Check in on your emotions, sensory energy, and find coping tools on the 5-point scale.',
      badge: 'Regulation',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
      color: 'border-2 border-amber-300/80 bg-amber-50/40 hover:bg-amber-50/80 text-amber-950',
      stickerBox: 'bg-white border-amber-200/90 shadow-2xs',
      Sticker: ThermometerSticker,
      show: true,
      action: () => {
        setShowFivePointModal(true);
        playChime('tap');
      },
    },
    medications: {
      id: 'medications',
      title: 'Medications & Health',
      desc: nextMed
        ? `${medications.filter((m) => m.active).length} Active Reminders. Next: ${nextMed.name}`
        : 'Set dosage reminders, view schedules, and track your supply inventory.',
      badge: 'Health & Doses',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      color: 'border-2 border-blue-300/80 bg-blue-50/40 hover:bg-blue-50/80 text-blue-950',
      stickerBox: 'bg-white border-blue-200/90 shadow-2xs',
      Sticker: MedicationSticker,
      show: true,
      action: () => {
        setShowMedicationModal(true);
        playChime('tap');
      },
    },
    'evening-reflection': {
      id: 'evening-reflection',
      title: 'Evening Reflection & Wins',
      desc:
        dailyRecollections.length > 0
          ? `${dailyRecollections.length} days recorded. Log your evening review, sensory triggers, and therapist summary.`
          : 'Look back on the highlights of your day, sensory wins, and generate therapist summaries.',
      badge: 'Therapy & Daily Review',
      badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
      color: 'border-2 border-teal-300/80 bg-teal-50/40 hover:bg-teal-50/80 text-teal-950',
      stickerBox: 'bg-white border-teal-200/90 shadow-2xs',
      Sticker: EveningMoonSticker,
      show: true,
      action: () => {
        setShowRecollectionModal(true);
        playChime('tap');
      },
    },
    'cycle-tracker': {
      id: 'cycle-tracker',
      title: 'Cycle & Hormonal Rhythm',
      desc: cycleInfo
        ? `Day ${cycleInfo.currentCycleDay} • ${cycleInfo.phaseLabel}. Track sensory & energy rhythms.`
        : 'Track your hormonal cycle and sensory sensitivity changes.',
      badge: 'Sensory Rhythm',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      color: 'border-2 border-rose-300/80 bg-rose-50/40 hover:bg-rose-50/80 text-rose-950',
      stickerBox: 'bg-white border-rose-200/90 shadow-2xs',
      Sticker: ConnectHeartSticker,
      show: true,
      action: () => {
        setShowCycleTrackerModal(true);
        playChime('tap');
      },
    },
    'mood-journal': {
      id: 'mood-journal',
      title: 'Mood & Trigger Journal',
      desc: `${moodJournalEntries.length} entries recorded. Track triggers, reflections, and patterns.`,
      badge: 'Reflective Log',
      badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      color: 'border-2 border-indigo-300/80 bg-indigo-50/40 hover:bg-indigo-50/80 text-indigo-950',
      stickerBox: 'bg-white border-indigo-200/90 shadow-2xs',
      Sticker: WritingJournalSticker,
      show: true,
      action: () => {
        setShowMoodJournalModal(true);
        playChime('tap');
      },
    },
    'spoon-budget': {
      id: 'spoon-budget',
      title: 'Spoon Theory Stamina Budget',
      desc: todaySpoon
        ? `${Math.max(0, todaySpoon.totalSpoons - todaySpoon.usedSpoons)} of ${todaySpoon.totalSpoons} spoons remaining today.`
        : 'Track daily physical and social energy spoons to pace yourself and prevent burnout.',
      badge: 'Energy Tracker',
      badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
      color: 'border-2 border-purple-300/80 bg-purple-50/40 hover:bg-purple-50/80 text-purple-950',
      stickerBox: 'bg-white border-purple-200/90 shadow-2xs',
      Sticker: isTurtleTheme ? TurtleBambooSpoonsSticker : SpoonSticker,
      show: true,
      action: () => {
        setShowSpoonModal(true);
        playChime('tap');
      },
    },
  };

  const orderedCards = cardsConfig
    .filter((c) => c.enabled)
    .map((c) => cardDefinitions[c.id])
    .filter((card) => card && card.show);

  return (
    <div className="flex flex-col flex-1 max-w-4xl mx-auto w-full px-3 sm:px-5 py-3 pb-24 space-y-4">
      {/* 1. TOP ISLAND BANNER */}
      <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-amber-900/50 rounded-3xl p-3 flex items-center justify-between gap-2 shadow-2xs relative overflow-hidden">
        <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 overflow-hidden z-10">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-2xl bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200/90 dark:border-amber-800/60 flex items-center justify-center shrink-0 shadow-2xs">
            <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-amber-900 dark:text-amber-300 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <h1 className="text-sm sm:text-lg font-black text-stone-900 dark:text-stone-100 leading-tight">
                {t('Me & Wellbeing')}
              </h1>
              <span className="shrink-0 text-[10px] sm:text-xs font-black px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                {orderedCards.length}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs font-semibold text-stone-500 dark:text-stone-400 leading-snug mt-0.5">
              {t('Identity • Safety • Feelings • Health • Energy')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 z-10 shrink-0">
          <CaregiverLockShield
            title="Me Customization"
            onUnlocked={() => setShowCustomizer(true)}
          >
            <button
              type="button"
              onClick={() => setShowCustomizer(true)}
              className="px-2 sm:px-3.5 py-1.5 sm:py-2 min-h-[34px] sm:min-h-[38px] rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-[11px] sm:text-sm flex items-center gap-1 sm:gap-1.5 shadow-2xs active:scale-95 cursor-pointer transition-all border border-amber-500/80"
              title={t('Customize and reorder Me cards')}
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
            title={t('Me Guide')}
            aria-label={t('Me Guide')}
          >
            <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-800 dark:text-amber-300 stroke-[2.2]" />
            <span className="hidden sm:inline">{t('Guide')}</span>
          </button>
        </div>

        <div className="w-14 h-14 opacity-10 pointer-events-none absolute right-24 sm:right-28 -bottom-1 hidden xs:block">
          <BeeMascotSticker className="w-full h-full object-contain" />
        </div>
      </div>

      {/* Grid of Personal & Wellness Tools or Empty State */}
      {orderedCards.length === 0 ? (
        <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-amber-900/60 rounded-3xl p-6 sm:p-10 text-center shadow-xs space-y-4 my-2 relative overflow-hidden">
          <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto flex items-center justify-center">
            <BeeMascotSticker className="w-full h-full object-contain drop-shadow-sm" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg sm:text-xl font-black text-stone-900 dark:text-stone-100">
              {t('What do you want on your Me & Wellbeing tab?')}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 font-medium leading-relaxed">
              {t('Your Me & Wellbeing section is currently empty. Choose which cards, logs, and self-advocacy tools you want to see, or turn them on and off anytime.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCustomizer(true)}
              className="px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer flex items-center gap-2 border border-amber-500/80 active:scale-95"
            >
              <SlidersHorizontal className="w-4 h-4 stroke-[2.5]" />
              <span>{t('Choose Cards')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleUpdateConfig(ALL_ME_CARDS_ENABLED);
                try {
                  localStorage.setItem('beeyou_me_customized', 'true');
                  localStorage.setItem('beeyou_me_setup_completed', 'true');
                } catch {}
                playChime('star');
              }}
              className="px-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-stone-300 font-bold text-xs sm:text-sm transition-all cursor-pointer border border-stone-200 dark:border-slate-700 active:scale-95"
            >
              {t('Turn All Cards ON')}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[540px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4.5">
          {orderedCards.map((card) => {
            const Sticker = card.Sticker;
            const cardClass = isColorCoded
              ? card.color
              : `${themeStyles.card} !p-4 sm:!p-5 !rounded-3xl`;
            const badgeClass = isColorCoded
              ? `inline-flex items-center justify-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap border shadow-2xs ${card.badgeClass}`
              : `inline-flex items-center justify-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap border shadow-2xs ${themeStyles.adventureTag}`;

            return (
              <button
                key={card.id}
                type="button"
                onClick={card.action}
                className={`w-full text-center p-4 sm:p-5 rounded-3xl active:scale-[0.98] cursor-pointer transition-all flex flex-col items-center justify-between text-center gap-3 group shadow-xs hover:shadow-md ${cardClass}`}
              >
                {/* Centered Top Badge */}
                <div className="w-full flex items-center justify-center">
                  <span className={badgeClass}>{t(card.badge)}</span>
                </div>

                {/* Centered Feature Sticker */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center my-1 group-hover:scale-110 transition-transform shrink-0 drop-shadow-xs">
                  <Sticker className="w-full h-full object-contain" />
                </div>

                {/* Centered Title & Description */}
                <div className="w-full flex flex-col items-center text-center min-w-0">
                  <h3
                    className={`font-black text-sm sm:text-base leading-snug break-words text-center ${
                      isColorCoded ? 'text-slate-900' : themeStyles.headerText
                    }`}
                  >
                    {t(card.title)}
                  </h3>
                  <p
                    className={`text-xs font-medium leading-relaxed mt-1 text-center line-clamp-3 break-words ${
                      isColorCoded ? 'opacity-85 text-slate-700' : themeStyles.headerSubtext
                    }`}
                  >
                    {t(card.desc)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Me Customizer Modal */}
      <MeCustomizerModal
        isOpen={showCustomizer}
        onClose={() => setShowCustomizer(false)}
        cardsConfig={cardsConfig}
        onChange={handleUpdateConfig}
        onReset={handleResetConfig}
      />

      {/* Guide on how to add/customize wellbeing cards */}
      <TabWidgetGuideModal
        isOpen={showTabGuide}
        onClose={() => setShowTabGuide(false)}
        tabType="me"
        onOpenCustomizer={() => setShowCustomizer(true)}
      />
    </div>
  );
};
