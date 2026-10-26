import React, { useState, useRef } from 'react';
import { SlidersHorizontal, Heart, Plus, Crown, Users, Trash2, Download, Upload, QrCode, Database } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { getThemeWidgetStyles } from '../utils/themeWidgetHelper';
import { QrBoardTransferModal } from './QrBoardTransferModal';
import {
  ThermometerSticker,
  MedicationSticker,
  ReadingBookSticker,
  ConnectHeartSticker,
  SpoonSticker,
  TurtleBambooSpoonsSticker,
  EveningMoonSticker,
  BeeMascotSticker,
} from './icons/JournalStickers';
import {
  MeCustomizerModal,
  DEFAULT_ME_CARDS,
  MeCardConfig,
  MeCardId,
} from './MeCustomizerModal';
import { CaregiverLockShield } from './CaregiverLockShield';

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
    activeTheme,
    isPremium,
    triggerUpgrade,
    savedProfiles,
    activeProfileId,
    switchChildProfile,
    addChildProfile,
    deleteChildProfile,
    exportProfileBackup,
    importProfileBackup,
  } = useApp();

  const [showAddProfileForm, setShowAddProfileForm] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileEmoji, setNewProfileEmoji] = useState('🐝');
  const [showQrTransferModal, setShowQrTransferModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const PROFILE_EMOJIS = ['🐝', '🐢', '🦊', '🦋', '🦖', '🌈', '⭐', '🧸'];

  const handleExportBackup = () => {
    if (!isPremium) {
      triggerUpgrade(
        'Full Profile & AAC Backup (.json) is exclusive to BeeYou Plus! Upgrade to safeguard and export all custom voice tiles, routines, and child profiles.'
      );
      return;
    }
    const res = exportProfileBackup();
    if (res) {
      playChime('complete');
    }
  };

  const handleTriggerRestore = () => {
    if (!isPremium) {
      triggerUpgrade(
        'Restoring Profile & AAC backups is exclusive to BeeYou Plus! Upgrade to restore your child\'s custom tiles, schedules, and settings.'
      );
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;
        const res = importProfileBackup(text);
        if (res.success) {
          playChime('complete');
        } else {
          playChime('clear');
        }
      } catch (err) {}
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleOpenQrTransfer = () => {
    if (!isPremium) {
      triggerUpgrade(
        '1-Tap QR Board Transfer is exclusive to BeeYou Plus! Instantly beam custom communication boards and routines to school tablets and family phones.'
      );
      return;
    }
    setShowQrTransferModal(true);
  };

  const themeStyles = getThemeWidgetStyles(activeTheme);
  const isColorCoded = settings?.colorCodedActionCards === true;
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isTeenOrAdult = userAgeGroup === 'teen' || userAgeGroup === 'adult';
  const cycleInfo = getCyclePhaseInfo ? getCyclePhaseInfo() : null;
  const todaySpoon = getTodaySpoonEntry();
  const nextMed = medications.find((m) => m.active);

  const [showCustomizer, setShowCustomizer] = useState<boolean>(false);
  const [cardsConfig, setCardsConfig] = useState<MeCardConfig[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_me_cards_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((p: any) => p.id));
          const missing = DEFAULT_ME_CARDS.filter((d) => !existingIds.has(d.id));
          return [...parsed, ...missing];
        }
      }
    } catch {}
    return DEFAULT_ME_CARDS;
  });

  const handleUpdateConfig = (newConfig: MeCardConfig[]) => {
    setCardsConfig(newConfig);
    try {
      localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify(newConfig));
    } catch {}
  };

  const handleResetConfig = () => {
    setCardsConfig(DEFAULT_ME_CARDS);
    try {
      localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify(DEFAULT_ME_CARDS));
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
      show: enabledFeatures?.medicationReminders !== false,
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
      show: enabledFeatures?.dailyMoodRecollection !== false,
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
      Sticker: ReadingBookSticker,
      show: isTeenOrAdult && enabledFeatures?.moodJournal !== false,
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
      {/* 1. TOP ISLAND BANNER (Schedule Match) */}
      <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-amber-900/50 rounded-3xl p-3 flex items-center justify-between gap-2 shadow-2xs relative overflow-hidden">
        <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 overflow-hidden z-10">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-2xl bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200/90 dark:border-amber-800/60 flex items-center justify-center shrink-0 shadow-2xs">
            <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-amber-900 dark:text-amber-300 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0 overflow-hidden">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <h1 className="text-sm sm:text-lg font-black text-stone-900 dark:text-stone-100 leading-tight truncate">
                {t('Me & Wellbeing')}
              </h1>
              <span className="shrink-0 text-[10px] sm:text-xs font-black px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                {orderedCards.length}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs font-semibold text-stone-500 dark:text-stone-400 truncate mt-0.5">
              {t('Feelings • Reminders • Energy • Reflection')}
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
        </div>

        <div className="w-16 h-16 opacity-20 pointer-events-none absolute right-2 -bottom-1">
          <BeeMascotSticker className="w-full h-full object-contain" />
        </div>
      </div>

      {/* 1b. MULTIPLE PROFILES SWITCHER BAR (1 Free Profile / Up to 5 Profiles with BeeYou Plus) */}
      <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/80 dark:border-slate-800 rounded-3xl p-3 sm:p-3.5 shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span className="text-xs font-black text-stone-800 dark:text-stone-100">
              {t('Active Profile')}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[10px] font-black">
              {savedProfiles.length} / {isPremium ? 5 : 1} {t('Profiles')}
            </span>
          </div>

          {savedProfiles.length < 5 && (
            <button
              type="button"
              onClick={() => {
                if (!isPremium && savedProfiles.length >= 1) {
                  triggerUpgrade(
                    'BeeYou Basic includes 1 profile. Upgrade to BeeYou Plus to create up to 5 profiles for siblings, classroom students, or Home vs. School setups!'
                  );
                  return;
                }
                setShowAddProfileForm(!showAddProfileForm);
                playChime('tap');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-100/90 hover:bg-amber-200/80 text-amber-950 border border-amber-300 font-black text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-amber-700" />
              <span>{t('Add Profile')}</span>
              {!isPremium && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-300/80 text-amber-950 text-[9px] font-black flex items-center gap-0.5">
                  <Crown className="w-2.5 h-2.5 fill-amber-600 text-amber-700" />
                  <span>{t('Plus (Up to 5)')}</span>
                </span>
              )}
            </button>
          )}
        </div>

        {/* Profile Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-thin">
          {savedProfiles.map((prof) => {
            const isActive = prof.id === activeProfileId;
            return (
              <div
                key={prof.id}
                className={`flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-2xl border-2 text-xs font-black transition-all shrink-0 ${
                  isActive
                    ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-2xs'
                    : 'bg-white dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-stone-700 dark:text-stone-200 hover:border-amber-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => switchChildProfile(prof.id)}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{prof.avatarEmoji || '🐝'}</span>
                  <span className="max-w-[110px] truncate">{prof.name}</span>
                </button>
                {savedProfiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteChildProfile(prof.id)}
                    className="p-0.5 rounded-full hover:bg-black/10 text-stone-500 hover:text-rose-600 cursor-pointer ml-0.5"
                    title={t('Remove profile')}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Inline Add New Profile Form (for Plus users, up to 5 profiles) */}
        {showAddProfileForm && isPremium && savedProfiles.length < 5 && (
          <div className="pt-2 border-t border-amber-200/60 flex flex-col sm:flex-row sm:items-center gap-2 animate-in fade-in">
            <div className="flex items-center gap-1">
              {PROFILE_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setNewProfileEmoji(em)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm cursor-pointer transition-all ${
                    newProfileEmoji === em
                      ? 'bg-amber-300 ring-2 ring-amber-500 scale-105'
                      : 'bg-stone-100 hover:bg-stone-200'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              placeholder={t('Profile name (e.g. Lucas, Classroom B, School Setup)')}
              className="flex-1 px-3 py-1.5 rounded-xl border border-amber-300 bg-white text-xs font-bold text-stone-900 outline-none focus:ring-2 focus:ring-amber-400"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const ok = addChildProfile(newProfileName.trim() || `Profile ${savedProfiles.length + 1}`, newProfileEmoji);
                  if (ok) {
                    setNewProfileName('');
                    setShowAddProfileForm(false);
                  }
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer shadow-2xs"
              >
                {t('Create Profile')}
              </button>
              <button
                type="button"
                onClick={() => setShowAddProfileForm(false)}
                className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 font-bold text-xs cursor-pointer"
              >
                {t('Cancel')}
              </button>
            </div>
          </div>
        )}

        {/* Profile Backup, Restore & QR Board Transfer Row */}
        <div className="pt-2 border-t border-amber-200/60 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap text-xs">
          <div className="flex items-center gap-1.5 text-stone-600 dark:text-stone-300 font-bold">
            <Database className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span className="text-[11px] font-black">{t('Backup & QR Transfer')}</span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleExportBackup}
              className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-stone-700 dark:text-stone-200 hover:bg-amber-50 text-[11px] font-black flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition"
              title={t('Download full profile backup (.json)')}
            >
              <Download className="w-3 h-3 text-amber-700 dark:text-amber-400" />
              <span>{t('Backup')}</span>
              {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-700 fill-amber-500" />}
            </button>

            <button
              type="button"
              onClick={handleTriggerRestore}
              className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-stone-700 dark:text-stone-200 hover:bg-amber-50 text-[11px] font-black flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition"
              title={t('Restore profile from file (.json)')}
            >
              <Upload className="w-3 h-3 text-amber-700 dark:text-amber-400" />
              <span>{t('Restore')}</span>
              {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-700 fill-amber-500" />}
            </button>

            <button
              type="button"
              onClick={handleOpenQrTransfer}
              className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 border border-amber-500 text-[11px] font-black flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition"
              title={t('Beam communication board to another device via QR scan')}
            >
              <QrCode className="w-3 h-3 stroke-[2.5]" />
              <span>{t('1-Tap QR Transfer')}</span>
              {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-900 fill-amber-700" />}
            </button>
          </div>
        </div>

        <input
          type="file"
          ref={fileInputRef}
          accept=".json,application/json"
          className="hidden"
          onChange={handleFileImport}
        />
      </div>

      {/* Grid of Personal & Wellness Tools or Empty State */}
      {orderedCards.length === 0 ? (
        <div className="p-8 text-center rounded-3xl border-2 border-dashed border-stone-300 bg-stone-50/70 space-y-3 my-4">
          <p className="font-black text-slate-800 text-base">
            {t('All Me cards are currently hidden.')}
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto font-medium">
            {t('Tap customize to choose the health, reflection, and energy cards you need.')}
          </p>
          <button
            type="button"
            onClick={() => {
              handleUpdateConfig(DEFAULT_ME_CARDS);
              playChime('star');
            }}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs shadow-xs transition-all cursor-pointer"
          >
            {t('Show All Cards')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {orderedCards.map((card) => {
            const Sticker = card.Sticker;
            const cardClass = isColorCoded
              ? card.color
              : `${themeStyles.card} !p-4 sm:!p-5 !rounded-2xl`;
            const badgeClass = isColorCoded
              ? card.badgeClass
              : themeStyles.adventureTag;

            return (
              <button
                key={card.id}
                onClick={card.action}
                className={`w-full text-left p-4 sm:p-5 rounded-2xl active:scale-[0.98] cursor-pointer transition-all flex items-center justify-between gap-4 group ${cardClass}`}
              >
                <div className="min-w-0 flex-1">
                  <span className={badgeClass}>{t(card.badge)}</span>
                  <h3
                    className={`font-bold text-sm sm:text-base leading-snug truncate ${
                      isColorCoded ? 'text-slate-900' : themeStyles.headerText
                    }`}
                  >
                    {t(card.title)}
                  </h3>
                  <p
                    className={`text-xs font-medium leading-snug mt-0.5 line-clamp-1 ${
                      isColorCoded ? 'opacity-75 text-slate-600' : themeStyles.headerSubtext
                    }`}
                  >
                    {t(card.desc)}
                  </p>
                </div>
                <div className="w-13 h-13 sm:w-15 sm:h-15 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                  <Sticker className="w-full h-full object-contain" />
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

      {/* QR Board & Profile Transfer Modal */}
      <QrBoardTransferModal
        isOpen={showQrTransferModal}
        onClose={() => setShowQrTransferModal(false)}
      />
    </div>
  );
};
