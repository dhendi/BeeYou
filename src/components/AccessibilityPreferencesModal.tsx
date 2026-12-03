import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  X, 
  Eye, 
  Mic,
  Volume2, 
  SlidersHorizontal,
  Check, 
  Crown,
  Star,
  VolumeX,
  Zap,
  Columns2,
  Columns3,
  LayoutGrid,
  Grid3X3,
  Palette,
  Square,
  Type,
  Calendar,
  MessageSquare,
  AlertCircle,
  Wind,
  Pill,
  Heart,
  Users,
  Clock,
  Play,
  CornerUpLeft,
  TrendingUp,
  RotateCcw,
  ToggleLeft,
  FolderArchive,
  Moon,
  Contrast,
  Plus,
  Trash2,
  Volume1,
  Lock,
  Pointer,
  ShieldCheck,
} from 'lucide-react';
import { DwellMode, STORAGE_KEYS } from '../types/aac';
import {
  loadPronunciationOverrides,
  savePronunciationOverrides,
  applyPronunciationOverrides,
} from '../utils/pronunciationOverrides';
import { PronunciationOverride, TimerAlertSound } from '../types';
import {
  loadScanningConfig,
  saveScanningConfig,
  formatSwitchKeyLabel,
  SwitchScanningConfig,
  SwitchScanMode,
  SwitchScanPattern,
} from '../utils/aacScanning';
import { AACBackupSyncModal } from './aac';
import { playChime, prewarmCoreAudioVocabulary, stopSpeaking, TIMER_ALERT_SOUNDS, playTimerAlertSound } from '../utils/audio';
import { triggerHaptic, setHapticsEnabled, getHapticIntensity, setHapticIntensity, HapticIntensity } from '../services/haptics';
import { getVoicePersonaById } from '../data/voicePersonasData';
import { t } from '../services/translator';
import { getSmartFlowFrequencyStats, clearSmartFlowFrequencyData } from '../utils/smartFlowFrequency';
import { useModalFocus } from '../hooks/useModalFocus';

export const AccessibilityPreferencesModal: React.FC = () => {
  const {
    showAccessibilityModal,
    setShowAccessibilityModal,
    settings,
    updateSettings,
    isPremium,
    triggerUpgrade,
    speak,
    setVoiceLoadingState,
    offlineVoices,
    visualTimerAlertSound,
    setVisualTimerAlertSound,
    setTheme,
    activeThemeId,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'visuals' | 'voice' | 'audio'>('visuals');
  const [hapticIntensity, setHapticIntensityState] = useState<HapticIntensity>(getHapticIntensity);
  const [freqStats, setFreqStats] = useState(() => getSmartFlowFrequencyStats());
  const [activeGridStage, setActiveGridStage] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('beeyou_grid_stage');
      if (saved) return Number(saved) || 3;
    } catch {}
    return 3;
  });
  const [scanningConfig, setScanningConfig] = useState<SwitchScanningConfig>(loadScanningConfig);
  const [showBackupSyncModal, setShowBackupSyncModal] = useState<boolean>(false);
  const [pronunciationList, setPronunciationList] = useState<PronunciationOverride[]>(loadPronunciationOverrides);
  const [newWord, setNewWord] = useState('');
  const [newPhonetic, setNewPhonetic] = useState('');
  const [showAddPronunciation, setShowAddPronunciation] = useState(false);

  // Touch Ergonomics & Dwell Mode state
  const [dwellMode, setDwellMode] = useState<DwellMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DWELL_MODE);
      if (saved === 'dwell' || saved === 'release' || saved === 'direct') return saved;
    } catch {}
    return (settings.dwellMode as DwellMode) || 'direct';
  });
  const [dwellDurationMs, setDwellDurationMs] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DWELL_DURATION_MS);
      if (saved) return parseInt(saved, 10);
    } catch {}
    return settings.dwellDurationMs || 1000;
  });
  const [dwellRestPauseMs, setDwellRestPauseMs] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DWELL_REST_PAUSE_MS);
      if (saved) return parseInt(saved, 10);
    } catch {}
    return settings.dwellRestPauseMs || 400;
  });
  const [testDwellProgress, setTestDwellProgress] = useState<number>(0);
  const [testDwellStatus, setTestDwellStatus] = useState<string>('Rest pointer or hold here');
  const testDwellTimerRef = React.useRef<any>(null);

  // Timer alert preview state
  const [previewingAlertSoundId, setPreviewingAlertSoundId] = useState<TimerAlertSound | null>(null);
  const alertPreviewTimeoutRef = React.useRef<any>(null);

  const handlePreviewAlertSound = (soundId: TimerAlertSound) => {
    if (alertPreviewTimeoutRef.current) {
      clearTimeout(alertPreviewTimeoutRef.current);
    }
    setPreviewingAlertSoundId(soundId);
    playTimerAlertSound(soundId);
    const dur = soundId === 'melody' || soundId === 'cosmic' ? 1600 : soundId === 'bell' ? 1400 : 1200;
    alertPreviewTimeoutRef.current = setTimeout(() => {
      setPreviewingAlertSoundId(null);
    }, dur);
  };

  useEffect(() => {
    return () => {
      if (alertPreviewTimeoutRef.current) {
        clearTimeout(alertPreviewTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (showAccessibilityModal) {
      setFreqStats(getSmartFlowFrequencyStats());
      setScanningConfig(loadScanningConfig());
      setPronunciationList(loadPronunciationOverrides());
      try {
        const saved = localStorage.getItem('beeyou_grid_stage');
        if (saved) setActiveGridStage(Number(saved) || 3);
      } catch {}
    }
  }, [showAccessibilityModal]);

  const handleAddPronunciation = () => {
    if (!newWord.trim() || !newPhonetic.trim()) return;
    const newItem: PronunciationOverride = {
      id: `override-${Date.now()}`,
      word: newWord.trim(),
      phoneticReplacement: newPhonetic.trim(),
      enabled: true,
    };
    const updated = [...pronunciationList, newItem];
    setPronunciationList(updated);
    savePronunciationOverrides(updated);
    updateSettings({ pronunciationOverrides: updated });
    setNewWord('');
    setNewPhonetic('');
    setShowAddPronunciation(false);
    playChime('star');
  };

  const handleDeletePronunciation = (id: string) => {
    const updated = pronunciationList.filter((item) => item.id !== id);
    setPronunciationList(updated);
    savePronunciationOverrides(updated);
    updateSettings({ pronunciationOverrides: updated });
    playChime('clear');
  };

  const handleTogglePronunciation = (id: string) => {
    const updated = pronunciationList.map((item) =>
      item.id === id ? { ...item, enabled: !item.enabled } : item
    );
    setPronunciationList(updated);
    savePronunciationOverrides(updated);
    updateSettings({ pronunciationOverrides: updated });
    playChime('tap');
  };

  const updateScanConfig = (updates: Partial<SwitchScanningConfig>) => {
    const next = { ...scanningConfig, ...updates };
    setScanningConfig(next);
    saveScanningConfig(next);
  };

  const activeLanguage = (settings.language || 'en').toLowerCase().split(/[-_]/)[0];
  const activeVoiceName = useMemo(() => {
    if (offlineVoices && offlineVoices.length > 0) {
      const found = offlineVoices.find(
        (v) => v.voiceURI === settings.selectedVoiceURI || v.name === settings.selectedVoiceURI
      );
      if (found) return found.name;
      return offlineVoices[0].name;
    }
    return t("System Default");
  }, [offlineVoices, settings.selectedVoiceURI, t]);

  const isSensoryNightActive = activeThemeId === 'theme-sensory-night' || settings.aacButtonColorMode === 'sensory_night';
  const isCviActive = activeThemeId === 'theme-high-contrast-yellow' || settings.aacButtonColorMode === 'high_contrast_yellow' || (Boolean(settings.highContrast) && !isSensoryNightActive);
  const isNeutralActive = !isSensoryNightActive && !isCviActive && (settings.colorCodingEnabled === false || settings.aacButtonColorMode === 'neutral_monochrome');
  const isFitzgeraldActive = !isSensoryNightActive && !isCviActive && !isNeutralActive;

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const modalRef = React.useRef<HTMLDivElement>(null);

  const handleClose = () => {
    stopSpeaking();
    if (settings.soundEffects) playChime('tap');
    setShowAccessibilityModal(false);
  };

  useModalFocus({
    isOpen: showAccessibilityModal,
    onClose: handleClose,
    containerRef: modalRef,
    modalId: 'accessibility-preferences',
    priority: 15,
  });

  if (!showAccessibilityModal) return null;

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("Accessibility & Sensory Preferences")}
      aria-labelledby="accessibility-modal-title"
      className="fixed inset-0 z-[150] flex items-center justify-center p-2 sm:p-4 pb-[max(1rem,calc(env(safe-area-inset-bottom,0px)+3.5rem))] overflow-y-auto overscroll-contain bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className={`w-full max-w-2xl max-h-[min(84dvh,800px)] sm:max-h-[min(90dvh,850px)] rounded-[24px] sm:rounded-[36px] shadow-[0_20px_50px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden border-2 animate-in zoom-in-95 duration-200 transition-colors ${
        isSensoryNightActive
          ? 'bg-[#0B0F19] border-slate-800 text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.5)]'
          : isCviActive
          ? 'bg-black border-2 border-[#FFD600] text-[#FFD600] shadow-[0_20px_50px_rgba(255,214,0,0.2)]'
          : 'bg-[#FAF7F2] border-[#E0D8CB] text-[#2D241E]'
      }`}>
        
        {/* Modal Top Header */}
        <div className={`px-4 py-3 sm:px-6 sm:py-5 [@media(max-height:500px)]:py-1.5 border-b flex items-center justify-between shrink-0 transition-colors ${
          isSensoryNightActive
            ? 'bg-[#0E1726] border-slate-800 text-slate-100'
            : isCviActive
            ? 'bg-black border-b-2 border-[#FFD600] text-[#FFD600]'
            : 'bg-[#FCF9F2] border-[#E0D8CB] text-[#2D241E]'
        }`}>
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 pr-2">
            <span className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs ${
              isSensoryNightActive
                ? 'bg-slate-800 text-sky-300 border border-slate-700'
                : isCviActive
                ? 'bg-black text-[#FFD600] border-2 border-[#FFD600]'
                : 'bg-[#EFE9DF] text-[#4A2F0F] border border-[#E0D8CB]'
            }`}>
              <SlidersHorizontal className={`w-4 h-4 sm:w-5 sm:h-5 ${isSensoryNightActive ? 'text-sky-300' : isCviActive ? 'text-[#FFD600]' : 'text-amber-800'}`} />
            </span>
            <div className="min-w-0">
              <h2 id="accessibility-modal-title" className={`font-black text-sm sm:text-lg leading-tight line-clamp-1 sm:line-clamp-none ${
                isSensoryNightActive ? 'text-slate-100' : isCviActive ? 'text-[#FFD600]' : 'text-[#2D241E]'
              }`}>
                <span className="sm:hidden">{t("Accessibility Preferences")}</span>
                <span className="hidden sm:inline">{t("Accessibility & Sensory Preferences")}</span>
              </h2>
              <p className={`text-[11px] sm:text-xs font-semibold mt-0.5 line-clamp-1 sm:line-clamp-none ${
                isSensoryNightActive ? 'text-slate-400' : isCviActive ? 'text-yellow-100/80' : 'text-[#7A6C60]'
              }`}>
                {t("Customize colors, sounds, voice narration, and visible tools")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 shrink-0 shadow-2xs ${
              isSensoryNightActive
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                : isCviActive
                ? 'bg-black hover:bg-zinc-900 text-[#FFD600] border-2 border-[#FFD600]'
                : 'bg-[#EFE9DF] hover:bg-[#E5DFD4] text-[#4A2F0F] border border-[#E0D8CB]'
            }`}
            title={t("Close")}
            aria-label={t("Close modal")}
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Tab Navigation (Silicone Tray Style) */}
        <div className={`px-3 sm:px-6 pt-2.5 pb-2 border-b shrink-0 transition-colors ${
          isSensoryNightActive
            ? 'bg-[#0E1726] border-slate-800'
            : isCviActive
            ? 'bg-black border-b-2 border-[#FFD600]'
            : 'bg-[#FCF9F2] border-[#E0D8CB]'
        }`}>
          <div className={`flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 rounded-2xl border transition-colors ${
            isSensoryNightActive
              ? 'bg-slate-900 border-slate-800'
              : isCviActive
              ? 'bg-black border border-[#FFD600]'
              : 'bg-[#EFE9DF] border-[#E0D8CB]'
          }`}>
            <button
              type="button"
              data-tab="visuals"
              onClick={() => {
                setActiveTab('visuals');
                playChime('tap');
              }}
              className={`flex-1 min-w-0 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer text-center leading-tight ${
                activeTab === 'visuals'
                  ? isSensoryNightActive
                    ? 'bg-[#0B0F19] text-sky-300 shadow-[0_2px_8px_rgba(0,0,0,0.4)] border border-slate-700'
                    : isCviActive
                    ? 'bg-black text-[#FFD600] shadow-[0_2px_8px_rgba(255,214,0,0.2)] border-2 border-[#FFD600]'
                    : 'bg-[#FCF9F2] text-[#2D241E] shadow-[0_2px_8px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] border border-[#E0D8CB]'
                  : isSensoryNightActive
                  ? 'text-slate-400 hover:text-slate-200'
                  : isCviActive
                  ? 'text-zinc-400 hover:text-[#FFD600]'
                  : 'text-[#7A6C60] hover:text-[#2D241E]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E28743] shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">{t("Colors & Visuals")}</span>
              <span className="sm:hidden whitespace-nowrap">{t("Visuals")}</span>
            </button>

            <button
              type="button"
              data-tab="voice"
              onClick={() => {
                setActiveTab('voice');
                playChime('tap');
              }}
              className={`flex-1 min-w-0 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer text-center leading-tight ${
                activeTab === 'voice'
                  ? isSensoryNightActive
                    ? 'bg-[#0B0F19] text-sky-300 shadow-[0_2px_8px_rgba(0,0,0,0.4)] border border-slate-700'
                    : isCviActive
                    ? 'bg-black text-[#FFD600] shadow-[0_2px_8px_rgba(255,214,0,0.2)] border-2 border-[#FFD600]'
                    : 'bg-[#FCF9F2] text-[#2D241E] shadow-[0_2px_8px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] border border-[#E0D8CB]'
                  : isSensoryNightActive
                  ? 'text-slate-400 hover:text-slate-200'
                  : isCviActive
                  ? 'text-zinc-400 hover:text-[#FFD600]'
                  : 'text-[#7A6C60] hover:text-[#2D241E]'
              }`}
            >
              <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D97706] shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">{t("Voice")}</span>
              <span className="sm:hidden whitespace-nowrap">{t("Voice")}</span>
            </button>

            <button
              type="button"
              data-tab="audio"
              onClick={() => {
                setActiveTab('audio');
                playChime('tap');
              }}
              className={`flex-1 min-w-0 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer text-center leading-tight ${
                activeTab === 'audio'
                  ? isSensoryNightActive
                    ? 'bg-[#0B0F19] text-sky-300 shadow-[0_2px_8px_rgba(0,0,0,0.4)] border border-slate-700'
                    : isCviActive
                    ? 'bg-black text-[#FFD600] shadow-[0_2px_8px_rgba(255,214,0,0.2)] border-2 border-[#FFD600]'
                    : 'bg-[#FCF9F2] text-[#2D241E] shadow-[0_2px_8px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] border border-[#E0D8CB]'
                  : isSensoryNightActive
                  ? 'text-slate-400 hover:text-slate-200'
                  : isCviActive
                  ? 'text-zinc-400 hover:text-[#FFD600]'
                  : 'text-[#7A6C60] hover:text-[#2D241E]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5B8E7D] shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">{t("Sound & Audio")}</span>
              <span className="sm:hidden whitespace-nowrap">{t("Sound")}</span>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div id="accessibility-modal-scroll-container" className={`p-3.5 sm:p-6 pb-28 sm:pb-16 overflow-y-auto flex-1 space-y-3.5 sm:space-y-4 transition-colors ${
          isSensoryNightActive
            ? 'bg-[#0B0F19] text-slate-100'
            : isCviActive
            ? 'bg-black text-[#FFD600]'
            : 'bg-[#FAF7F2] text-[#2D241E]'
        }`}>
          {activeTab === 'visuals' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Color Coding Choice */}
              <div className={`p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] border-2 shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-3 transition-colors ${
                isSensoryNightActive
                  ? 'bg-[#0E1726] border-slate-800 text-slate-100'
                  : isCviActive
                  ? 'bg-black border-2 border-[#FFD600] text-[#FFD600]'
                  : 'bg-[#FCF9F2] border-[#E0D8CB] text-[#2D241E]'
              }`}>
                <div>
                  <h3 className={`font-black text-sm sm:text-base ${
                    isSensoryNightActive ? 'text-slate-100' : isCviActive ? 'text-[#FFD600]' : 'text-[#2D241E]'
                  }`}>
                    {t("Color-Coded Cards & Tiles")}
                  </h3>
                  <p className={`text-xs font-semibold mt-0.5 break-words ${
                    isSensoryNightActive ? 'text-slate-400' : isCviActive ? 'text-yellow-100/80' : 'text-[#7A6C60]'
                  }`}>
                    {t("Choose whether buttons and categories have distinctive soft color tints or a neutral oat milk monochrome look.")}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  {/* Option 1: Fitzgerald Color-Coded */}
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({
                        colorCodingEnabled: true,
                        aacButtonColorMode: 'fitzgerald',
                        highContrast: false,
                      });
                      if (setTheme) setTheme('theme-classic');
                      if (typeof document !== 'undefined') document.documentElement.classList.remove('dark');
                      playChime('tap');
                    }}
                    className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left flex items-start gap-2.5 sm:gap-3 transition-all cursor-pointer min-w-0 ${
                      isFitzgeraldActive
                        ? 'border-[#E2A44E] bg-[#FDF4E7] shadow-[0_3px_10px_rgba(226,164,78,0.15)] text-[#4A2F0F] font-black'
                        : isSensoryNightActive
                        ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-400'
                        : isCviActive
                        ? 'border-zinc-800 bg-black hover:bg-zinc-900 text-zinc-400'
                        : 'border-[#E0D8CB] bg-[#FAF7F2] hover:bg-white text-[#6B5E52]'
                    }`}
                  >
                    <span className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isSensoryNightActive
                        ? 'bg-slate-800 border border-slate-700 text-amber-300'
                        : isCviActive
                        ? 'bg-zinc-900 border border-zinc-700 text-amber-300'
                        : 'bg-amber-100/80 border border-amber-300 text-amber-800'
                    }`}>
                      <Palette className="w-4 h-4 sm:w-5 sm:h-5" />
                    </span>
                    <div className="min-w-0">
                      <span className="font-black text-xs sm:text-sm block truncate">{t("Fitzgerald Color-Coded")}</span>
                      <span className={`text-[11px] font-semibold block leading-tight mt-0.5 break-words ${
                        isSensoryNightActive ? 'text-slate-400' : isCviActive ? 'text-zinc-400' : 'text-[#7A6C60]'
                      }`}>
                        {t("SLP standard colors (yellow subjects, green verbs, orange nouns, blue adjectives).")}
                      </span>
                    </div>
                  </button>

                  {/* Option 2: High Contrast CVI Gold */}
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({
                        colorCodingEnabled: true,
                        aacButtonColorMode: 'high_contrast_yellow',
                        highContrast: true,
                      });
                      if (setTheme) setTheme('theme-high-contrast-yellow');
                      if (typeof document !== 'undefined') document.documentElement.classList.add('dark');
                      playChime('tap');
                    }}
                    className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left flex items-start gap-2.5 sm:gap-3 transition-all cursor-pointer min-w-0 ${
                      isCviActive
                        ? 'border-[#FFD600] bg-black text-[#FFD600] shadow-[0_3px_10px_rgba(255,214,0,0.3)] ring-2 ring-[#FFD600] font-black'
                        : isSensoryNightActive
                        ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-400'
                        : 'border-[#E0D8CB] bg-[#FAF7F2] hover:bg-white text-[#6B5E52]'
                    }`}
                  >
                    <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-black border-2 border-[#FFD600] text-[#FFD600] flex items-center justify-center shrink-0 font-black">
                      <Contrast className="w-4 h-4 sm:w-5 sm:h-5" />
                    </span>
                    <div className="min-w-0">
                      <span className="font-black text-xs sm:text-sm block truncate flex items-center gap-1.5">
                        <span>{t("High Contrast CVI Gold")}</span>
                        <span className="text-[9px] bg-[#FFD600] text-black px-1.5 py-0.2 rounded font-black">CVI</span>
                      </span>
                      <span className={`text-[11px] font-semibold block leading-tight mt-0.5 break-words ${
                        isCviActive ? 'text-yellow-100/90' : isSensoryNightActive ? 'text-slate-400' : 'text-[#7A6C60]'
                      }`}>
                        {t("APH gold standard yellow-on-black for Cortical Visual Impairment & low vision.")}
                      </span>
                    </div>
                  </button>

                  {/* Option 3: Midnight Sensory Calming */}
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({
                        colorCodingEnabled: true,
                        aacButtonColorMode: 'sensory_night',
                        highContrast: false,
                      });
                      if (setTheme) setTheme('theme-sensory-night');
                      if (typeof document !== 'undefined') document.documentElement.classList.add('dark');
                      playChime('tap');
                    }}
                    className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left flex items-start gap-2.5 sm:gap-3 transition-all cursor-pointer min-w-0 ${
                      isSensoryNightActive
                        ? 'border-sky-400 bg-[#0E1726] text-sky-300 shadow-[0_3px_10px_rgba(56,189,248,0.25)] ring-2 ring-sky-400 font-black'
                        : isCviActive
                        ? 'border-zinc-800 bg-black hover:bg-zinc-900 text-zinc-400'
                        : 'border-[#E0D8CB] bg-[#FAF7F2] hover:bg-white text-[#6B5E52]'
                    }`}
                  >
                    <span className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isSensoryNightActive
                        ? 'bg-[#0B0F19] border border-sky-500/50 text-sky-300'
                        : 'bg-[#0B0F19] border border-slate-700 text-sky-300'
                    }`}>
                      <Moon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </span>
                    <div className="min-w-0">
                      <span className="font-black text-xs sm:text-sm block truncate flex items-center gap-1.5">
                        <span>{t("Midnight Sensory Calming")}</span>
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-black ${
                          isSensoryNightActive ? 'bg-sky-500 text-black' : 'bg-slate-800 text-sky-300'
                        }`}>Dark</span>
                      </span>
                      <span className={`text-[11px] font-semibold block leading-tight mt-0.5 break-words ${
                        isSensoryNightActive ? 'text-slate-300' : 'text-[#7A6C60]'
                      }`}>
                        {t("Zero-glare deep navy/slate tiles for evening routines and sensory light sensitivity.")}
                      </span>
                    </div>
                  </button>

                  {/* Option 4: Neutral / Low-Stimulation */}
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({
                        colorCodingEnabled: false,
                        aacButtonColorMode: 'neutral_monochrome',
                        highContrast: false,
                      });
                      if (setTheme && (activeThemeId === 'theme-sensory-night' || activeThemeId === 'theme-high-contrast-yellow')) {
                        setTheme('theme-classic');
                      }
                      if (typeof document !== 'undefined') document.documentElement.classList.remove('dark');
                      playChime('tap');
                    }}
                    className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left flex items-start gap-2.5 sm:gap-3 transition-all cursor-pointer min-w-0 ${
                      isNeutralActive
                        ? isSensoryNightActive
                          ? 'border-sky-400 bg-slate-900 text-slate-100 font-black'
                          : isCviActive
                          ? 'border-[#FFD600] bg-zinc-900 text-white font-black'
                          : 'border-[#E2A44E] bg-[#FDF4E7] shadow-[0_3px_10px_rgba(226,164,78,0.15)] text-[#4A2F0F] font-black'
                        : isSensoryNightActive
                        ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-400'
                        : isCviActive
                        ? 'border-zinc-800 bg-black hover:bg-zinc-900 text-zinc-400'
                        : 'border-[#E0D8CB] bg-[#FAF7F2] hover:bg-white text-[#6B5E52]'
                    }`}
                  >
                    <span className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isSensoryNightActive
                        ? 'bg-slate-800 border border-slate-700 text-slate-300'
                        : isCviActive
                        ? 'bg-zinc-900 border border-zinc-700 text-zinc-300'
                        : 'bg-stone-100 border border-stone-300 text-stone-600'
                    }`}>
                      <Square className="w-4 h-4 sm:w-5 sm:h-5" />
                    </span>
                    <div className="min-w-0">
                      <span className="font-black text-xs sm:text-sm block truncate">{t("Neutral / Low-Stimulation")}</span>
                      <span className={`text-[11px] font-semibold block leading-tight mt-0.5 break-words ${
                        isSensoryNightActive ? 'text-slate-400' : isCviActive ? 'text-zinc-400' : 'text-[#7A6C60]'
                      }`}>
                        {t("Clean, uniform silicone oat milk tiles without bright color fills.")}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* High Contrast Outlines */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0 pr-1">
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t("High-Contrast Tactile Outlines")}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5 break-words">
                    {t("Darker, bolder outlines around buttons and cards for low-vision clarity.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5 sm:mt-0">
                  <input
                    type="checkbox"
                    checked={settings.highContrast}
                    onChange={(e) => updateSettings({ highContrast: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#E28743]"></div>
                </label>
              </div>

              {/* Reduce Motion */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0 pr-1">
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t("Reduce Motion & Floating Animations")}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5 break-words">
                    {t("Disables scale pulses, particle effects, and moving transitions for a steady visual space.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5 sm:mt-0">
                  <input
                    type="checkbox"
                    checked={settings.reduceMotion}
                    onChange={(e) => updateSettings({ reduceMotion: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#E28743]"></div>
                </label>
              </div>

              {/* Color-Coded Action Cards */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0 pr-1">
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t("Color-Coded Action Cards")}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5 break-words">
                    {t("Show category pastel colors across Tools, Me, and Communicate action cards instead of the default theme yellow.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5 sm:mt-0">
                  <input
                    type="checkbox"
                    checked={settings.colorCodedActionCards || false}
                    onChange={(e) => updateSettings({ colorCodedActionCards: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#E28743]"></div>
                </label>
              </div>

              {/* Text Scaling & Dynamic Type */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-3">
                <div>
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base flex items-center gap-1.5">
                    <Type className="w-4 h-4 text-[#E28743]" />
                    <span>{t("Text Size & Dynamic Scaling")}</span>
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                    {t("Adjust text scaling for comfortable reading and visual clarity across all cards and schedules.")}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  {[
                    { key: 'standard', label: 'Standard', scale: '100%' },
                    { key: 'large', label: 'Large', scale: '112%' },
                    { key: 'extra_large', label: 'Jumbo', scale: '125%' },
                  ].map((sizeOpt) => {
                    const isSelected = (settings.textSize || 'standard') === sizeOpt.key;
                    return (
                      <button
                        key={sizeOpt.key}
                        type="button"
                        onClick={() => {
                          updateSettings({ textSize: sizeOpt.key as any });
                          try {
                            localStorage.setItem('beeyou_text_size', sizeOpt.key);
                          } catch {}
                          playChime('tap');
                        }}
                        className={`py-2 px-1 sm:p-3 rounded-2xl border-2 text-center transition-all cursor-pointer min-w-0 ${
                          isSelected
                            ? 'border-[#E2A44E] bg-[#FDF4E7] text-[#4A2F0F] shadow-xs font-black'
                            : 'border-[#E0D8CB] bg-[#FAF7F2] hover:bg-white text-[#6B5E52]'
                        }`}
                      >
                        <span className="font-black text-xs sm:text-sm block truncate w-full">{t(sizeOpt.label)}</span>
                        <span className="text-[10px] text-[#7A6C60] font-bold block mt-0.5">{sizeOpt.scale}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dyslexia-Friendly Typography */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0 pr-1">
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t("Dyslexia-Friendly Letterforms")}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5 break-words">
                    {t("High-legibility typeface with weighted bottoms and distinct character shapes to prevent letter flipping.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5 sm:mt-0">
                  <input
                    type="checkbox"
                    checked={settings.dyslexiaFont || false}
                    onChange={(e) => updateSettings({ dyslexiaFont: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#E28743]"></div>
                </label>
              </div>

              {/* Large Navigation Bar Toggle */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0 pr-1">
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t("Large Navigation Bar")}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5 break-words">
                    {t("Extra-large icons and labels on the 5 bottom navigation tabs (Home, AAC, Schedule, Toolkit, Me) for easier switching.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5 sm:mt-0">
                  <input
                    type="checkbox"
                    aria-label={t("Large Navigation Bar")}
                    checked={settings.largeNavBar || false}
                    onChange={(e) => {
                      updateSettings({ largeNavBar: e.target.checked });
                      playChime('tap');
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#E28743]"></div>
                </label>
              </div>

              {/* AAC Button Size / Grid Density */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-3">
                <div>
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-[#E28743]" />
                    <span>{t("AAC Button Size & Grid Density")}</span>
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5 break-words">
                    {t("Enlarge button targets for motor-friendly tapping or make them compact to fit more tiles.")}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                  {[
                    { cols: 2, label: 'Jumbo', desc: 'Largest targets (2 cols)', icon: Columns2 },
                    { cols: 3, label: 'Large', desc: 'Enlarged buttons (3 cols)', icon: Columns3 },
                    { cols: 4, label: 'Standard', desc: 'Balanced grid (4 cols)', icon: LayoutGrid },
                    { cols: 6, label: 'Compact', desc: 'High density (6 cols)', icon: Grid3X3 },
                  ].map((preset) => {
                    const isSelected = settings.gridColumns === preset.cols;
                    const PresetIcon = preset.icon;
                    return (
                      <button
                        key={preset.cols}
                        type="button"
                        onClick={() => {
                          const mappedSize = preset.cols <= 3 ? 'large' : preset.cols >= 6 ? 'small' : 'medium';
                          updateSettings({
                            gridColumns: preset.cols as 2 | 3 | 4 | 6 | 8,
                            largeButtonMode: preset.cols <= 3,
                          });
                          try {
                            localStorage.setItem('beeyou_aac_button_size', mappedSize);
                            window.dispatchEvent(new CustomEvent('beeyou_aac_button_size_change', { detail: { size: mappedSize } }));
                          } catch {}
                          playChime('tap');
                        }}
                        className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer min-w-0 ${
                          isSelected
                            ? 'border-[#E2A44E] bg-[#FDF4E7] text-[#4A2F0F] shadow-xs font-black'
                            : 'border-[#E0D8CB] bg-[#FAF7F2] hover:bg-white text-[#6B5E52]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-colors ${
                            isSelected ? 'bg-amber-200/60 text-[#4A2F0F]' : 'bg-[#EFE9DF] text-[#7A6C60]'
                          }`}>
                            <PresetIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          </span>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-[#E2A44E] text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 min-w-0">
                          <span className="font-black text-xs block truncate">{t(preset.label)}</span>
                          <span className="text-[10px] text-[#7A6C60] font-semibold block leading-tight mt-0.5 break-words">
                            {t(preset.desc)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clinical Core Board Grid Stages (Pro 60 and Pro 84) */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-black text-[#2D241E] text-sm sm:text-base flex items-center gap-1.5">
                      <LayoutGrid className="w-4 h-4 text-amber-600" />
                      <span>{t("Core Board Presets (Pro 60 & Pro 84)")}</span>
                    </h4>
                    <p className="text-xs text-[#7A6C60] font-semibold mt-0.5 break-words">
                      {t("Choose primary vocabulary density. Expand from early 4-tile cause and effect to clinical 60 and 84-location matrix boards.")}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-2.5">
                  {[
                    { stage: 1, label: 'Stage 1', badge: '4 Tiles', desc: 'Cause & Effect' },
                    { stage: 2, label: 'Stage 2', badge: '12 Tiles', desc: 'Early Expansion' },
                    { stage: 3, label: 'Standard', badge: '30 Tiles', desc: 'Core + Folders' },
                    { stage: 4, label: 'Pro 60', badge: '60 Tiles', desc: '6x10 Clinical Matrix' },
                    { stage: 5, label: 'Pro 84', badge: '84 Tiles', desc: '7x12 Full Board' },
                  ].map((preset) => {
                    const isSelected = activeGridStage === preset.stage;
                    return (
                      <button
                        key={preset.stage}
                        type="button"
                        onClick={() => {
                          setActiveGridStage(preset.stage);
                          try {
                            localStorage.setItem('beeyou_grid_stage', String(preset.stage));
                            window.dispatchEvent(new CustomEvent('beeyou_grid_stage_change', { detail: { stage: preset.stage } }));
                          } catch {}
                          playChime('tap');
                        }}
                        className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer min-w-0 ${
                          isSelected
                            ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs font-black'
                            : 'border-[#E0D8CB] bg-[#FAF7F2] hover:bg-white text-[#6B5E52]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                            isSelected ? 'bg-amber-200 text-amber-900' : 'bg-[#EFE9DF] text-[#7A6C60]'
                          }`}>
                            {preset.badge}
                          </span>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 min-w-0">
                          <span className="font-black text-xs block truncate">{t(preset.label)}</span>
                          <span className="text-[10px] text-[#7A6C60] font-semibold block leading-tight mt-0.5 break-words">
                            {t(preset.desc)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SmartFlow Auto-Return to Core */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="space-y-0.5">
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base flex items-center gap-1.5">
                    <CornerUpLeft className="w-4 h-4 text-indigo-600 stroke-[2.5]" />
                    <span>{t("SmartFlow Auto-Return to Core")}</span>
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold">
                    {t("Automatically return to the Core board after selecting a word in a category folder for fluent, rapid sentence building.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.smartFlowAutoReturn ?? true}
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      updateSettings({ smartFlowAutoReturn: enabled });
                      try {
                        localStorage.setItem('beeyou_smartflow_autoreturn', String(enabled));
                        window.dispatchEvent(new CustomEvent('beeyou_smartflow_autoreturn_change', { detail: { enabled } }));
                      } catch {}
                      playChime('tap');
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {/* SmartFlow Dynamic Verb Conjugation */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Type className="w-4 h-4 text-purple-600 stroke-[2.5] shrink-0" />
                    <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                      {t("SmartFlow Dynamic Verb Conjugation")}
                    </h4>
                  </div>
                  <p className="text-xs text-[#7A6C60] font-semibold">
                    {t("Live subject-verb agreement: verb buttons dynamically adapt to match active subjects (e.g. 'He' -> 'Wants', 'Goes', 'Eats').")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 self-start sm:self-center mt-0.5 sm:mt-0">
                  <input
                    type="checkbox"
                    checked={settings.smartFlowDynamicConjugation ?? true}
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      updateSettings({ smartFlowDynamicConjugation: enabled });
                      try {
                        localStorage.setItem('beeyou_smartflow_dynamic_conjugation', String(enabled));
                        window.dispatchEvent(new CustomEvent('beeyou_smartflow_conjugation_change', { detail: { enabled } }));
                      } catch {}
                      playChime('tap');
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-purple-600"></div>
                </label>
              </div>

              {/* SmartFlow Adaptive Personal Frequency Learning */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-3">
                <div className="flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-600 stroke-[2.5] shrink-0" />
                      <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                        {t("SmartFlow Personal Phrase Learning")}
                      </h4>
                    </div>
                    <p className="text-xs text-[#7A6C60] font-semibold">
                      {t("Learns favorite phrase combinations completely on-device. Automatically floats the child's most spoken real-world words to candidate #1.")}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0 self-start sm:self-center mt-0.5 sm:mt-0">
                    <input
                      type="checkbox"
                      checked={settings.smartFlowFrequencyLearning ?? true}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        updateSettings({ smartFlowFrequencyLearning: enabled });
                        try {
                          localStorage.setItem('beeyou_smartflow_freq_learning', String(enabled));
                        } catch {}
                        playChime('tap');
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                {/* On-device frequency stats & reset control */}
                <div className="pt-2.5 border-t border-[#E8DEC8] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[#7A6C60]">
                    <span className="font-bold text-[#2D241E] whitespace-nowrap">
                      {freqStats.distinctWordsCount} {t("distinct words")}
                    </span>
                    <span className="hidden min-[380px]:inline text-slate-400">•</span>
                    <span className="whitespace-nowrap">
                      {freqStats.totalWordsRecorded} {t("total uses recorded")}
                    </span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                      {t("100% On-Device")}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      clearSmartFlowFrequencyData();
                      setFreqStats(getSmartFlowFrequencyStats());
                      playChime('clear');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFE8DC] hover:bg-[#E2D8C6] active:scale-95 text-[#5A4D41] hover:text-[#2D241E] font-bold text-xs transition-all cursor-pointer shadow-2xs self-start sm:self-auto shrink-0"
                    title={t("Reset learned personal frequency cache")}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t("Reset History")}</span>
                  </button>
                </div>

                {freqStats.topWords.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[11px] font-bold text-[#7A6C60] mr-1">{t("Top Words:")}</span>
                    {freqStats.topWords.slice(0, 5).map((tw) => (
                      <span
                        key={tw.word}
                        className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/60 font-semibold text-[11px]"
                      >
                        {tw.word} <span className="opacity-60 text-[10px]">×{tw.count}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Auditory Scanning & Switch Access (Clinical Motor Accessibility) */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-4">
                <div className="flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ToggleLeft className="w-4 h-4 text-amber-600 stroke-[2.5] shrink-0" />
                        <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                          {t("Auditory Scanning & Switch Access")}
                        </h4>
                      </div>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-extrabold px-2 py-0.5 rounded-full uppercase whitespace-nowrap shrink-0">
                        {t("Motor Access")}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A6C60] font-semibold">
                      {t("Enable assistive switch hardware, keyboard triggers, or single-touch scanning with optional whispered auditory cues for users with motor or visual challenges.")}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={scanningConfig.enabled}
                      onChange={(e) => {
                        updateScanConfig({ enabled: e.target.checked });
                        playChime('tap');
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-amber-500"></div>
                  </label>
                </div>

                {scanningConfig.enabled && (
                  <div className="space-y-3.5 pt-2 border-t border-[#E8DEC8] animate-in fade-in duration-150">
                    {/* Scan Mode Selection */}
                    <div>
                      <label className="block text-xs font-bold text-[#5A4D41] mb-1.5">
                        {t("Scanning Method")}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          {
                            id: 'auto' as SwitchScanMode,
                            label: t('1-Switch Auto Scan'),
                            desc: t('Timer steps automatically; single switch selects'),
                          },
                          {
                            id: 'step' as SwitchScanMode,
                            label: t('2-Switch Step Scan'),
                            desc: t('Switch 1 advances; Switch 2 selects'),
                          },
                        ].map((modeOpt) => {
                          const isSel = scanningConfig.mode === modeOpt.id;
                          return (
                            <button
                              key={modeOpt.id}
                              type="button"
                              onClick={() => {
                                updateScanConfig({ mode: modeOpt.id });
                                playChime('tap');
                              }}
                              className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                                isSel
                                  ? 'border-amber-500 bg-amber-50 text-amber-950 font-black shadow-2xs'
                                  : 'border-[#E0D8CB] bg-white text-[#6B5E52] hover:bg-stone-50'
                              }`}
                            >
                              <div className="text-xs font-black">{modeOpt.label}</div>
                              <div className="text-[10px] text-[#7A6C60] font-medium mt-0.5 leading-snug">{modeOpt.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Scan Pattern */}
                    <div>
                      <label className="block text-xs font-bold text-[#5A4D41] mb-1.5">
                        {t("Scan Pattern")}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          {
                            id: 'row_column' as SwitchScanPattern,
                            label: t('Row-Column Scanning'),
                            desc: t('Scans rows first, then drills into items'),
                          },
                          {
                            id: 'linear' as SwitchScanPattern,
                            label: t('Linear Scanning'),
                            desc: t('Moves step-by-step through each tile'),
                          },
                        ].map((patOpt) => {
                          const isSel = scanningConfig.pattern === patOpt.id;
                          return (
                            <button
                              key={patOpt.id}
                              type="button"
                              onClick={() => {
                                updateScanConfig({ pattern: patOpt.id });
                                playChime('tap');
                              }}
                              className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                                isSel
                                  ? 'border-amber-500 bg-amber-50 text-amber-950 font-black shadow-2xs'
                                  : 'border-[#E0D8CB] bg-white text-[#6B5E52] hover:bg-stone-50'
                              }`}
                            >
                              <div className="text-xs font-black">{patOpt.label}</div>
                              <div className="text-[10px] text-[#7A6C60] font-medium mt-0.5 leading-snug">{patOpt.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Scan Speed / Dwell Interval */}
                    {scanningConfig.mode === 'auto' && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-bold text-[#5A4D41]">
                            {t("Auto-Scan Step Speed")}
                          </label>
                          <span className="text-xs font-black text-amber-800">
                            {scanningConfig.speedMs / 1000}s
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {[800, 1000, 1200, 1500, 2000].map((ms) => {
                            const isSel = scanningConfig.speedMs === ms;
                            return (
                              <button
                                key={ms}
                                type="button"
                                onClick={() => {
                                  updateScanConfig({ speedMs: ms });
                                  playChime('tap');
                                }}
                                className={`py-1.5 rounded-lg border text-xs font-black transition-all cursor-pointer ${
                                  isSel
                                    ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-2xs'
                                    : 'bg-white text-stone-600 border-[#E0D8CB] hover:bg-stone-50'
                                }`}
                              >
                                {ms / 1000}s
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Auditory Whisper Cueing */}
                    <div className="pt-2 border-t border-[#E8DEC8] flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-[#2D241E]">
                          {t("Auditory Whisper Cueing")}
                        </div>
                        <div className="text-[10px] text-[#7A6C60]">
                          {t("Whispers item name quietly before selection to assist non-reading or visually impaired communicators.")}
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={scanningConfig.auditoryCueing}
                          onChange={(e) => {
                            updateScanConfig({ auditoryCueing: e.target.checked });
                            playChime('tap');
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-6 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all after:shadow-xs peer-checked:bg-amber-500"></div>
                      </label>
                    </div>

                    {/* Hardware Trigger Key Assignments */}
                    <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/60 text-[11px] text-amber-950 space-y-1">
                      <div className="font-black text-xs text-amber-900">{t("Switch Hardware & Keyboard Mapping:")}</div>
                      <div className="flex items-center justify-between">
                        <span>{scanningConfig.mode === 'auto' ? t("Switch 1 (Select)") : t("Switch 1 (Step)")}:</span>
                        <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-amber-300 font-bold">{formatSwitchKeyLabel(scanningConfig.switch1Key)}</code>
                      </div>
                      {scanningConfig.mode === 'step' && (
                        <div className="flex items-center justify-between">
                          <span>{t("Switch 2 (Select)")}:</span>
                          <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-amber-300 font-bold">{formatSwitchKeyLabel(scanningConfig.switch2Key)}</code>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* AAC Vocabulary Backup & Cross-Device Sync */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <FolderArchive className="w-4 h-4 text-indigo-600 stroke-[2.5] shrink-0" />
                    <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                      {t("AAC Vocabulary Backup & Cross-Device Sync")}
                    </h4>
                  </div>
                  <p className="text-xs text-[#7A6C60] font-semibold">
                    {t("Export or restore custom words, recordings, favorite phrases, and category folders as a portable .beeyou bundle file.")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowBackupSyncModal(true);
                    playChime('tap');
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs cursor-pointer active:scale-95 transition-all shadow-xs self-start sm:self-auto shrink-0 whitespace-nowrap"
                >
                  {t("Open Backup Studio")}
                </button>
              </div>

              {/* Touch Ergonomics, Dwell Access & Guided Access Kiosk */}
              <div className="p-4 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Pointer className="w-4 h-4 text-amber-600 stroke-[2.5] shrink-0" />
                        <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                          {t("Touch Ergonomics & Dwell Pointer Access")}
                        </h4>
                      </div>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-extrabold px-2 py-0.5 rounded-full uppercase whitespace-nowrap shrink-0">
                        {t("Motor Access")}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A6C60] font-semibold">
                      {t("Configure dwell activation, release selection, and debounce timers for motor tremors, eye-gaze cameras, and head pointers.")}
                    </p>
                  </div>
                </div>

                {/* Dwell Mode Selection */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#5A4D41]">
                    {t("Selection Activation Method")}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: 'direct' as DwellMode, label: t('Direct Tap'), desc: t('Instant click on press') },
                      { id: 'dwell' as DwellMode, label: t('Dwell Time'), desc: t('Hold or hover with progress ring') },
                      { id: 'release' as DwellMode, label: t('Touch Release'), desc: t('Activates upon finger lift') },
                    ].map((m) => {
                      const isSelected = dwellMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setDwellMode(m.id);
                            updateSettings({ dwellMode: m.id });
                            try {
                              localStorage.setItem(STORAGE_KEYS.DWELL_MODE, m.id);
                              window.dispatchEvent(new CustomEvent('beeyou_dwell_mode_change', { detail: { mode: m.id } }));
                            } catch {}
                            playChime('tap');
                          }}
                          className={`p-3 rounded-2xl text-left border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-100/90 border-amber-500 shadow-xs'
                              : 'bg-white hover:bg-[#F5EFE6] border-[#E0D8CB] text-slate-700'
                          }`}
                        >
                          <div className="text-xs font-black text-slate-900">{m.label}</div>
                          <div className="text-[11px] text-slate-500 font-medium mt-0.5">{m.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dwell Settings Options (when Dwell is active) */}
                {dwellMode === 'dwell' && (
                  <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3 animate-in fade-in">
                    <div>
                      <div className="flex items-center justify-between text-xs font-bold text-amber-950 mb-1.5">
                        <span>{t("Dwell Hold Duration")}</span>
                        <span className="font-mono bg-white px-2 py-0.5 rounded-md border border-amber-300 text-amber-900 font-black">
                          {dwellDurationMs / 1000}s ({dwellDurationMs}ms)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {[500, 800, 1000, 1200, 1500, 2000].map((ms) => (
                          <button
                            key={ms}
                            type="button"
                            onClick={() => {
                              setDwellDurationMs(ms);
                              updateSettings({ dwellDurationMs: ms });
                              try {
                                localStorage.setItem(STORAGE_KEYS.DWELL_DURATION_MS, String(ms));
                                window.dispatchEvent(new CustomEvent('beeyou_dwell_duration_change', { detail: { durationMs: ms } }));
                              } catch {}
                              playChime('tap');
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              dwellDurationMs === ms
                                ? 'bg-amber-500 text-white shadow-xs font-black'
                                : 'bg-white hover:bg-amber-100/60 text-amber-950 border border-amber-300'
                            }`}
                          >
                            {ms / 1000}s {ms === 1000 ? `(${t('Default')})` : ''}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Interactive Dwell Test Pad */}
                    <div className="pt-2 border-t border-amber-200/80">
                      <label className="block text-[11px] font-bold text-amber-900 mb-1.5">
                        {t("Interactive Dwell Test Pad (Practice resting pointer or holding finger):")}
                      </label>
                      <button
                        type="button"
                        onPointerEnter={() => {
                          if (testDwellTimerRef.current) clearInterval(testDwellTimerRef.current);
                          setTestDwellStatus(t('Dwelling... hold steady'));
                          setTestDwellProgress(0);
                          const start = performance.now();
                          testDwellTimerRef.current = setInterval(() => {
                            const elapsed = performance.now() - start;
                            const progress = Math.min(100, Math.round((elapsed / dwellDurationMs) * 100));
                            setTestDwellProgress(progress);
                            if (progress >= 100) {
                              clearInterval(testDwellTimerRef.current);
                              testDwellTimerRef.current = null;
                              setTestDwellStatus(t('Dwell Activated! Perfect!'));
                              playChime('complete');
                            }
                          }, 25);
                        }}
                        onPointerLeave={() => {
                          if (testDwellTimerRef.current) clearInterval(testDwellTimerRef.current);
                          setTestDwellProgress(0);
                          setTestDwellStatus(t('Rest pointer or hold here'));
                        }}
                        className="w-full py-4 px-4 rounded-2xl bg-white border-2 border-dashed border-amber-400 text-amber-950 font-black text-xs flex items-center justify-center gap-3 relative overflow-hidden cursor-pointer shadow-xs"
                      >
                        {/* Visual Dwell Fill Bar */}
                        <div
                          className="absolute inset-y-0 left-0 bg-amber-400/30 transition-all duration-75 pointer-events-none"
                          style={{ width: `${testDwellProgress}%` }}
                        />
                        <div className="relative z-10 flex items-center gap-2">
                          <Pointer className="w-4 h-4 text-amber-600" />
                          <span>{testDwellStatus}</span>
                          {testDwellProgress > 0 && testDwellProgress < 100 && (
                            <span className="font-mono text-[10px] bg-amber-100 px-1.5 py-0.5 rounded font-black text-amber-800">
                              {testDwellProgress}%
                            </span>
                          )}
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Weather Temperature Unit */}
              <div className="p-3.5 sm:p-5 rounded-[22px] sm:rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t("Weather Temperature Unit")}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                    {t("Display weather and sensory comfort tips in Fahrenheit (°F) or Celsius (°C).")}
                  </p>
                </div>
                <div className="flex items-center bg-[#EFE8DC] rounded-xl p-1 gap-1 text-xs font-black shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({ temperatureUnit: 'F' });
                      try {
                        localStorage.setItem('beeyou_temperature_unit', 'F');
                      } catch {}
                      playChime('tap');
                    }}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      (settings.temperatureUnit || 'F') === 'F' ? 'bg-[#FED676] text-amber-950 shadow-2xs font-black' : 'text-[#7A6C60] hover:text-[#2D241E]'
                    }`}
                  >
                    °F
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({ temperatureUnit: 'C' });
                      try {
                        localStorage.setItem('beeyou_temperature_unit', 'C');
                      } catch {}
                      playChime('tap');
                    }}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      settings.temperatureUnit === 'C' ? 'bg-[#FED676] text-amber-950 shadow-2xs font-black' : 'text-[#7A6C60] hover:text-[#2D241E]'
                    }`}
                  >
                    °C
                  </button>
                </div>
              </div>

              {/* Bottom scroll clearance spacer */}
              <div className="h-16 sm:h-8 shrink-0 pointer-events-none" aria-hidden="true" />
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Sound Effects / Chimes */}
              <div className="p-4 sm:p-5 rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t("Sound Effects & Chimes")}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                    {t("Play gentle tactile chime feedback on tap, star awards, and routine step completion.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.soundEffects}
                    onChange={(e) => updateSettings({ soundEffects: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#5B8E7D]"></div>
                </label>
              </div>

              {/* Timer Alert Sound Customization */}
              <div className="p-4 sm:p-5 rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="font-black text-[#2D241E] text-sm sm:text-base flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#5B8E7D]" aria-hidden="true" />
                      {t("Timer Alert Sound")}
                    </h4>
                    <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                      {t("Choose the sound that plays when any visual pie clock or routine timer expires.")}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {TIMER_ALERT_SOUNDS.map((snd) => {
                    const isSelected = (settings.timerAlertSound || visualTimerAlertSound || 'gentle_chime') === snd.id;
                    return (
                      <div
                        key={snd.id}
                        role="button"
                        tabIndex={0}
                        data-sound-id={snd.id}
                        aria-label={`${t('Select')} ${t(snd.label)}`}
                        onClick={() => {
                          updateSettings({ timerAlertSound: snd.id });
                          setVisualTimerAlertSound(snd.id);
                          handlePreviewAlertSound(snd.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            updateSettings({ timerAlertSound: snd.id });
                            setVisualTimerAlertSound(snd.id);
                            handlePreviewAlertSound(snd.id);
                          }
                        }}
                        className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between gap-3 text-left ${
                          isSelected
                            ? 'bg-[#EBF3F0] border-[#5B8E7D] shadow-sm'
                            : 'bg-white hover:bg-[#F9F7F2] border-[#E0D8CB] text-[#2D241E]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-xs text-[#2D241E] truncate">{t(snd.label)}</span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                              {t(snd.tag)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#7A6C60] font-medium truncate mt-0.5">
                            {t(snd.description)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePreviewAlertSound(snd.id);
                            }}
                            aria-label={`${t('Preview')} ${t(snd.label)}`}
                            title={t('Play sound preview')}
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all active:scale-95 shadow-2xs ${
                              previewingAlertSoundId === snd.id
                                ? 'bg-[#5B8E7D] text-white border-[#5B8E7D] ring-2 ring-[#5B8E7D]/30'
                                : 'bg-white hover:bg-slate-100 border-slate-200 text-[#5B8E7D]'
                            }`}
                          >
                            {previewingAlertSoundId === snd.id ? (
                              <Volume2 className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
                            )}
                          </button>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-[#5B8E7D] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Gentle Tactile Haptics (Vibration) */}
              <div className="p-4 sm:p-5 rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                      {t("Gentle Tactile Haptics (Vibration)")}
                    </h4>
                    <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                      {t("Soft sensory vibration feedback when tapping AAC cards, completing routine steps, and sliding sound volumes.")}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settings.hapticsEnabled ?? false}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        updateSettings({ hapticsEnabled: enabled });
                        setHapticsEnabled(enabled);
                        if (enabled) {
                          triggerHaptic('light', true);
                        }
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#5B8E7D]"></div>
                  </label>
                </div>

                {settings.hapticsEnabled && (
                  <div className="pt-2 border-t border-[#E0D8CB]/60">
                    <div className="flex items-center justify-between text-xs font-bold text-[#6B5E52] mb-1.5">
                      <span>{t("Vibration Strength")}:</span>
                      <span className="text-[#A76318] capitalize font-black">{t(hapticIntensity)}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#EFE9DF] rounded-2xl">
                      {(['off', 'gentle', 'crisp', 'strong'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            setHapticIntensity(lvl);
                            setHapticIntensityState(lvl);
                            updateSettings({ hapticIntensity: lvl });
                            if (lvl !== 'off') {
                              triggerHaptic(lvl === 'gentle' ? 'light' : lvl === 'strong' ? 'warning' : 'medium', true);
                            }
                          }}
                          className={`py-1.5 rounded-xl text-xs font-black capitalize transition-all cursor-pointer ${
                            hapticIntensity === lvl
                              ? 'bg-white text-[#2D241E] shadow-2xs font-black'
                              : 'text-[#7A6C60] hover:text-[#2D241E]'
                          }`}
                        >
                          {t(lvl)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom scroll clearance spacer */}
              <div className="h-16 sm:h-8 shrink-0 pointer-events-none" aria-hidden="true" />
            </div>
          )}

          {activeTab === 'voice' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Voices: Installed Device System Voices */}
              <div className={`p-4 sm:p-5 rounded-[28px] border-2 shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-4 transition-colors ${
                isSensoryNightActive
                  ? 'bg-[#0E1726] border-slate-800 text-slate-100'
                  : isCviActive
                  ? 'bg-black border-2 border-[#FFD600] text-[#FFD600]'
                  : 'bg-[#FCF9F2] border-[#E0D8CB] text-[#2D241E]'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className={`font-black text-sm sm:text-base ${
                      isSensoryNightActive ? 'text-slate-100' : isCviActive ? 'text-[#FFD600]' : 'text-[#2D241E]'
                    }`}>
                      {t("Voices")} {offlineVoices && offlineVoices.length > 0 && `(${offlineVoices.length})`}
                    </h4>
                    <p className={`text-xs font-semibold mt-0.5 ${
                      isSensoryNightActive ? 'text-slate-400' : isCviActive ? 'text-yellow-100/80' : 'text-[#7A6C60]'
                    }`}>
                      {t("Choose which voice speaks for you from your device's installed system voices.")}
                    </p>
                  </div>

                  {/* Active Voice Pill */}
                  <div className={`self-start sm:self-auto px-3 py-1.5 rounded-xl border text-xs font-black flex items-center gap-1.5 shrink-0 shadow-2xs ${
                    isSensoryNightActive
                      ? 'bg-slate-900 border-sky-500/50 text-sky-300'
                      : isCviActive
                      ? 'bg-black border-[#FFD600] text-[#FFD600]'
                      : 'bg-[#FDF4E7] border-[#E2A44E] text-[#4A2F0F]'
                  }`}>
                    <span>{t("Active:")}</span>
                    <span className="truncate max-w-[150px]">{activeVoiceName}</span>
                  </div>
                </div>

                {/* Device Voices List */}
                <div className="max-h-80 overflow-y-auto pr-1 space-y-2 rounded-2xl">
                  {offlineVoices && offlineVoices.length > 0 ? (
                    offlineVoices.map((v, index) => {
                      const isDefaultVoice = index === 0;
                      const isVoiceActive =
                        settings.selectedVoiceURI === v.voiceURI ||
                        settings.selectedVoiceURI === v.name ||
                        (!settings.selectedVoiceURI && isDefaultVoice);

                      return (
                        <div
                          key={v.voiceURI || `${v.name}-${index}`}
                          onClick={() => {
                            stopSpeaking();
                            updateSettings({ voicePersona: 'system', selectedVoiceURI: v.voiceURI });
                            playChime('tap');
                          }}
                          className={`p-3 sm:p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            isVoiceActive
                              ? isSensoryNightActive
                                ? 'bg-[#0B0F19] border-sky-400 text-sky-200 ring-1 ring-sky-400'
                                : isCviActive
                                ? 'bg-black border-2 border-[#FFD600] text-[#FFD600] ring-2 ring-[#FFD600]'
                                : 'bg-[#FDF4E7] border-[#E2A44E] shadow-xs text-[#4A2F0F]'
                              : isSensoryNightActive
                              ? 'bg-slate-900/60 hover:bg-slate-800 border-slate-800 text-slate-300'
                              : isCviActive
                              ? 'bg-black hover:bg-zinc-900 border-zinc-800 text-zinc-300'
                              : 'bg-white hover:bg-[#FAF7F2] border-[#E0D8CB] text-[#2D241E]'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h5 className="font-black text-xs sm:text-sm truncate max-w-[220px] sm:max-w-xs">
                                {v.name}
                              </h5>
                              {isDefaultVoice && (
                                <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black shrink-0 ${
                                  isSensoryNightActive
                                    ? 'bg-sky-950 text-sky-300 border border-sky-800'
                                    : isCviActive
                                    ? 'bg-[#FFD600] text-black font-black'
                                    : 'bg-emerald-100 border border-emerald-300 text-emerald-950'
                                }`}>
                                  {t("Native Default")}
                                </span>
                              )}
                              {isVoiceActive && (
                                <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black flex items-center gap-1 shrink-0 ${
                                  isSensoryNightActive
                                    ? 'bg-sky-500 text-black'
                                    : isCviActive
                                    ? 'bg-[#FFD600] text-black'
                                    : 'bg-[#5B8E7D] text-white'
                                }`}>
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  <span>{t("Active")}</span>
                                </span>
                              )}
                            </div>
                            <span className={`text-[11px] font-medium block mt-0.5 ${
                              isSensoryNightActive ? 'text-slate-400' : isCviActive ? 'text-yellow-100/70' : 'text-[#7A6C60]'
                            }`}>
                              {v.lang || t("System Voice")}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                playChime('tap');
                                speak(t('Hello! This is your selected speaking voice.'), {
                                  voiceURI: v.voiceURI || v.name,
                                  voicePersona: 'system',
                                  lang: v.lang || activeLanguage,
                                  rate: settings.voiceRate || 1.0,
                                  pitch: settings.voicePitch ?? 1.0,
                                  previewAudio: true,
                                  force: true,
                                });
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border active:scale-95 shadow-2xs ${
                                isSensoryNightActive
                                  ? 'bg-slate-800 hover:bg-sky-500 hover:text-black text-sky-300 border-slate-700'
                                  : isCviActive
                                  ? 'bg-black hover:bg-[#FFD600] hover:text-black text-[#FFD600] border-2 border-[#FFD600]'
                                  : 'bg-[#EFE9DF] hover:bg-[#E2A44E] hover:text-white text-[#4A2F0F] border-[#E0D8CB]'
                              }`}
                              title={`${t("Audition")} ${v.name}`}
                            >
                              <span>{t("Audition")}</span>
                            </button>
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                isVoiceActive
                                  ? isSensoryNightActive
                                    ? 'border-sky-400 bg-sky-400 text-black'
                                    : isCviActive
                                    ? 'border-[#FFD600] bg-[#FFD600] text-black font-black'
                                    : 'border-[#E2A44E] bg-[#E2A44E] text-white'
                                  : isSensoryNightActive
                                  ? 'border-slate-700 bg-slate-800'
                                  : isCviActive
                                  ? 'border-zinc-700 bg-zinc-900'
                                  : 'border-[#C8BFB3] bg-white'
                              }`}
                            >
                              {isVoiceActive && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className={`p-4 rounded-2xl border text-center text-xs space-y-2 ${
                      isSensoryNightActive
                        ? 'bg-slate-900 border-slate-800 text-slate-300'
                        : isCviActive
                        ? 'bg-black border-[#FFD600] text-[#FFD600]'
                        : 'bg-white border-[#E0D8CB] text-[#7A6C60]'
                    }`}>
                      <p className="font-bold">{t("System Default Voice Active")}</p>
                      <button
                        type="button"
                        onClick={() => {
                          playChime('tap');
                          speak(t('Hello! This is your system voice.'), {
                            voicePersona: 'system',
                            previewAudio: true,
                            force: true,
                          });
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-[#EFE9DF] text-[#4A2F0F] font-bold text-xs cursor-pointer hover:bg-[#E2A44E] hover:text-white transition-all shadow-2xs"
                      >
                        {t("Audition System Voice")}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Auto-Speak Tapped AAC Words */}
              <div className="p-4 sm:p-5 rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t("Auto-Speak Tapped AAC Words")}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                    {t("Instantly speak each vocabulary word aloud when tapped on the AAC sensory board.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.autoSpeakSentence}
                    onChange={(e) => updateSettings({ autoSpeakSentence: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#5B8E7D]"></div>
                </label>
              </div>

              {/* Spoken Announcements */}
              <div className="p-4 sm:p-5 rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                    {t('Spoken Announcements ("Say What\'s Happening")')}
                  </h4>
                  <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                    {t("Speak aloud routine steps and timer updates. Turn off for a silent, quiet visual space.")}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={settings.spokenAnnouncements ?? false}
                    onChange={(e) => updateSettings({ spokenAnnouncements: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-[#E0D8CB] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all after:shadow-xs peer-checked:bg-[#5B8E7D]"></div>
                </label>
              </div>

              {/* Smart Voice Profile: Speed, Pitch & Acoustics */}
              <div className="p-4 sm:p-5 rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-4">
                <div className="flex items-start sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-black text-[#2D241E] text-sm sm:text-base flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-[#5B8E7D] stroke-[2.5]" />
                      <span>{t("Voice Tuning (Rate & Pitch)")}</span>
                    </h4>
                    <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                      {t("Fine-tune how BeeYou speaks to match personal comfort, auditory processing, and clarity.")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        updateSettings({ voiceRate: 1.0, voicePitch: 1.0 });
                        playChime('tap');
                      }}
                      title={t("Reset to default rate and pitch")}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E0D8CB] bg-white hover:bg-stone-50 text-[#7A6C60] text-xs font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span className="hidden sm:inline">{t("Reset")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const activePersona = settings.voicePersona || 'system';
                        const pObj = getVoicePersonaById(activePersona);
                        const targetLang = pObj.language && pObj.language !== 'all' ? pObj.language : activeLanguage;
                        speak(t('Hello! This is your BeeYou communication voice.'), {
                          voicePersona: activePersona,
                          voiceURI: settings.selectedVoiceURI || undefined,
                          lang: targetLang,
                          previewAudio: true,
                          force: true,
                          rate: settings.voiceRate || 1.0,
                          pitch: settings.voicePitch ?? 1.0,
                        });
                      }}
                      className="px-3.5 py-2 bg-[#5B8E7D] hover:bg-[#4E7D6D] text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs active:scale-95 flex items-center gap-1.5"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{t("Test Voice")}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Speech Rate */}
                  <div className="bg-white/80 p-3.5 rounded-2xl border border-[#E8DEC8] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-[#2D241E]">{t("Speech Rate")}</span>
                      <span className="font-black px-2 py-0.5 rounded-full bg-[#EBF3F0] text-[#2C6250]">
                        {(settings.voiceRate || 1.0).toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.6"
                      max="1.5"
                      step="0.05"
                      value={settings.voiceRate ?? 1.0}
                      onChange={(e) => updateSettings({ voiceRate: parseFloat(e.target.value) })}
                      className="w-full accent-[#5B8E7D] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-[#8C7E72] font-semibold">
                      <span>{t("Slower (0.6x)")}</span>
                      <span>{t("Normal (1.0x)")}</span>
                      <span>{t("Faster (1.5x)")}</span>
                    </div>
                  </div>

                  {/* Speech Pitch */}
                  <div className="bg-white/80 p-3.5 rounded-2xl border border-[#E8DEC8] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-[#2D241E]">{t("Voice Pitch")}</span>
                      <span className="font-black px-2 py-0.5 rounded-full bg-[#EBF3F0] text-[#2C6250]">
                        {(settings.voicePitch ?? 1.0).toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.6"
                      max="1.4"
                      step="0.05"
                      value={settings.voicePitch ?? 1.0}
                      onChange={(e) => updateSettings({ voicePitch: parseFloat(e.target.value) })}
                      className="w-full accent-[#5B8E7D] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-[#8C7E72] font-semibold">
                      <span>{t("Deeper (0.6x)")}</span>
                      <span>{t("Natural (1.0x)")}</span>
                      <span>{t("Higher (1.4x)")}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Phonetic Pronunciation Overrides Dictionary */}
              <div className="p-4 sm:p-5 rounded-[28px] bg-[#FCF9F2] border-2 border-[#E0D8CB] shadow-[0_3px_12px_rgba(0,0,0,0.02)] space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <Volume1 className="w-4 h-4 text-amber-600 stroke-[2.5] shrink-0" />
                        <h4 className="font-black text-[#2D241E] text-sm sm:text-base">
                          {t("Phonetic Pronunciation Dictionary")}
                        </h4>
                      </div>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-extrabold px-2 py-0.5 rounded-full uppercase shrink-0">
                        {t("SLP / Parent Overrides")}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A6C60] font-semibold mt-1">
                      {t("Teach BeeYou how to pronounce custom family nicknames, unusual names, local slang, or tricky AAC words.")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddPronunciation(!showAddPronunciation);
                      playChime('tap');
                    }}
                    className="self-start sm:self-auto px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs active:scale-95 shrink-0 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    <span>{t("Add Word")}</span>
                  </button>
                </div>

                {/* Add Rule Form */}
                {showAddPronunciation && (
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 border-2 border-amber-200/80 space-y-3 animate-in fade-in duration-150">
                    <div className="text-xs font-black text-amber-950">
                      {t("New Pronunciation Override")}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-amber-900 mb-1">
                          {t("When AAC reads:")}
                        </label>
                        <input
                          type="text"
                          value={newWord}
                          onChange={(e) => setNewWord(e.target.value)}
                          placeholder={t("e.g. Joaquin, Xavier, Abuela")}
                          className="w-full px-3 py-2 bg-white rounded-xl border border-amber-200 text-xs font-bold text-[#2D241E] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-amber-900 mb-1">
                          {t("Pronounce it phonetically as:")}
                        </label>
                        <input
                          type="text"
                          value={newPhonetic}
                          onChange={(e) => setNewPhonetic(e.target.value)}
                          placeholder={t("e.g. Wah-keen, ZAY-vee-er, Ah-BWAY-lah")}
                          className="w-full px-3 py-2 bg-white rounded-xl border border-amber-200 text-xs font-bold text-[#2D241E] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (newPhonetic.trim()) {
                            speak(newPhonetic.trim(), {
                              voicePersona: settings.voicePersona || 'system',
                              voiceURI: settings.selectedVoiceURI || undefined,
                              lang: activeLanguage,
                              previewAudio: true,
                              force: true,
                              rate: settings.voiceRate || 1.0,
                              pitch: settings.voicePitch ?? 1.0,
                            });
                          }
                        }}
                        disabled={!newPhonetic.trim()}
                        className="px-2.5 py-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100/50 text-amber-900 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{t("Test Sound")}</span>
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddPronunciation(false);
                            setNewWord('');
                            setNewPhonetic('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-transparent hover:bg-stone-200/50 text-stone-600 text-xs font-bold transition-all cursor-pointer"
                        >
                          {t("Cancel")}
                        </button>
                        <button
                          type="button"
                          onClick={handleAddPronunciation}
                          disabled={!newWord.trim() || !newPhonetic.trim()}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                        >
                          {t("Save Override")}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Overrides List */}
                {pronunciationList.length > 0 ? (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {pronunciationList.map((item) => (
                      <div
                        key={item.id}
                        className={`p-2.5 sm:p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                          item.enabled
                            ? 'bg-white border-[#E0D8CB] shadow-2xs'
                            : 'bg-stone-50 border-stone-200 opacity-60'
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-2 flex-wrap">
                          <span className="font-black text-xs sm:text-sm text-[#2D241E] truncate max-w-[120px] sm:max-w-[160px]">
                            {item.word}
                          </span>
                          <span className="text-[10px] text-stone-400 font-bold">→</span>
                          <span className="font-semibold text-xs text-[#5B8E7D] bg-[#EBF3F0] px-2 py-0.5 rounded-lg font-mono truncate max-w-[140px] sm:max-w-[200px]">
                            "{item.phoneticReplacement}"
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Test Listen Button */}
                          <button
                            type="button"
                            onClick={() => {
                              speak(item.phoneticReplacement, {
                                voicePersona: settings.voicePersona || 'system',
                                voiceURI: settings.selectedVoiceURI || undefined,
                                lang: activeLanguage,
                                previewAudio: true,
                                force: true,
                                rate: settings.voiceRate || 1.0,
                                pitch: settings.voicePitch ?? 1.0,
                              });
                            }}
                            title={t("Preview pronunciation")}
                            className="p-1.5 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-all cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>
                          {/* Toggle Enabled */}
                          <button
                            type="button"
                            onClick={() => handleTogglePronunciation(item.id)}
                            title={item.enabled ? t("Disable override") : t("Enable override")}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black transition-all cursor-pointer ${
                              item.enabled
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-stone-200 text-stone-600'
                            }`}
                          >
                            {item.enabled ? t("Active") : t("Off")}
                          </button>
                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDeletePronunciation(item.id)}
                            title={t("Delete override")}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-white/60 border border-dashed border-[#DCD3C3] text-center text-xs text-[#7A6C60]">
                    {t("No pronunciation overrides added yet. BeeYou speaks all standard words naturally. Add words above to customize family nicknames or local terms.")}
                  </div>
                )}
              </div>

              {/* Bottom scroll clearance spacer */}
              <div className="h-16 sm:h-8 shrink-0 pointer-events-none" aria-hidden="true" />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`px-4 py-2.5 sm:px-6 sm:py-3.5 border-t flex items-center justify-end shrink-0 transition-colors ${
          isSensoryNightActive
            ? 'bg-[#0E1726] border-slate-800'
            : isCviActive
            ? 'bg-black border-t-2 border-[#FFD600]'
            : 'bg-[#FCF9F2] border-[#E0D8CB]'
        }`}>
          <button
            type="button"
            onClick={handleClose}
            className={`w-full sm:w-auto px-6 py-2.5 rounded-2xl font-black text-xs sm:text-sm cursor-pointer active:scale-95 transition-all shadow-md text-center ${
              isSensoryNightActive
                ? 'bg-sky-500 hover:bg-sky-400 text-black'
                : isCviActive
                ? 'bg-[#FFD600] hover:bg-[#FFE55B] text-black font-black'
                : 'bg-[#2D241E] hover:bg-[#1E1814] text-white'
            }`}
          >
            {t("Done")}
          </button>
        </div>
      </div>

      {/* AAC Vocabulary Backup & Cross-Device Sync Modal */}
      <AACBackupSyncModal
        isOpen={showBackupSyncModal}
        onClose={() => setShowBackupSyncModal(false)}
      />
    </div>
  );
};
