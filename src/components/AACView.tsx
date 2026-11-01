import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AACCategory, AACItem, FavoriteSentence, AACFolder } from '../types';
import { Folder, FolderPlus, Plus, Edit3, Trash2, Check, Compass, Lock, Unlock, Mic, History, Volume2, Sun, Moon, Star, CornerDownRight } from 'lucide-react';
import { AACFolderEditorModal } from './AACFolderEditorModal';
import { AAC_SCENES } from '../data/aacScenesData';
import {
  QuickChatModal,
  MulberryAttributionModal,
  SentenceInspectorModal,
  GrammarInflectionsModal,
  AACSentenceStrip,
  AACFavoritesView,
  AACTileGrid,
  AACToolbar,
  SmartFlowPredictor,
  AACWordFinderModal,
  WordFinderResult,
  AACSwitchScanBar,
  AACBackupSyncModal,
  AACQuickRecordModal,
  AACKioskModal,
  AacVoiceSettingsModal,
  FOLDER_TILES,
} from './aac';
import { useAacScanning } from '../hooks/useAacScanning';
import { getSmartFlowPredictions, SmartFlowIntentMode } from '../utils/smartFlowPredictor';
import { getSmartFlowGrammarContext, SmartFlowGrammarState } from '../utils/smartFlowGrammar';
const AACSymbolPickerModal = React.lazy(() => import('./AACSymbolPickerModal').then((m) => ({ default: m.AACSymbolPickerModal })));
const AACWordEditorModal = React.lazy(() => import('./AACWordEditorModal').then((m) => ({ default: m.AACWordEditorModal })));
const AACGuideModal = React.lazy(() => import('./AACGuideModal').then((m) => ({ default: m.AACGuideModal })));
import { CoachMarksOverlay, CoachMarkStep } from './CoachMarksOverlay';
import { getWordInflections, WordInflection } from '../utils/aacInflections';
import { t } from '../services/translator';
import { ParentalGateModal } from './common/ParentalGateModal';
import { GridStage, DwellMode, AACButtonSize, STORAGE_KEYS } from '../types/aac';
import { PRO_60_CORE_ITEMS, PRO_84_CORE_ITEMS } from '../data/aacProGridsData';

import { autocorrectAacGrammar } from '../utils/aacGrammar';
import { getGrammaticalCategoryLabel } from '../utils/aacHelpers';
import { registerScrollCancel } from '../utils/touchScrollGuard';
import { getDefaultVoicePersonaForLanguage } from '../data/voicePersonasData';
import { prewarmPhrases, prewarmCoreAudioVocabulary } from '../utils/audio/speech';
import { isVoicePackLoaded } from '../services/aacPreloadService';
import { preloadPiperVoice } from '../services/piperTtsService';
export { getGrammaticalCategoryLabel };


const AAC_COACH_STEPS: CoachMarkStep[] = [
  {
    targetSelector: '[data-tour="aac-categories"]',
    title: '1. Vocabulary Categories',
    instruction: 'Tap category folders like Food, Drinks, Play, or Favorite Sentences to browse words.',
    mascotHint: 'Click any folder above or tap Next!',
  },
  {
    targetSelector: '[data-tour="aac-sentence-strip"]',
    title: '2. Sentence Builder Strip',
    instruction: 'Words you tap appear here. Tap SPEAK to hear your entire sentence spoken aloud with high quality voice output!',
    mascotHint: 'Tap SPEAK to talk with your voice!',
  },
  {
    targetSelector: '[data-tour="aac-quickchat"]',
    title: '3. Quick Chat Expressions',
    instruction: 'Tap Quick Chat to instantly say common phrases (Yes, No, Help, Thank You) without clearing your sentence.',
    mascotHint: 'Click for instant everyday phrases!',
  },
  {
    targetSelector: '[data-tour="aac-symbols"]',
    title: '4. Clinical Symbols Studio',
    instruction: 'Tap Symbols to search and add thousands of research-backed AAC symbols from the Mulberry Library.',
    mascotHint: 'Add new words anytime!',
  },
];
import { AlertTriangle, X } from 'lucide-react';
import { playChime, playAudioUrl } from '../utils/audio';


export const AACView: React.FC = () => {
  const {
    aacItems,
    sentence,
    setSentence,
    addToSentence,
    speakSentence,
    clearSentence,
    removeLastFromSentence,
    removeSentenceItemAtIndex,
    saveSentenceAsQuickPhrase,
    favoriteSentences,
    addFavoriteSentence,
    deleteFavoriteSentence,
    togglePinFavoriteSentence,
    recordSentenceSpoken,
    showAacGuideModal,
    setShowAacGuideModal,
    settings,
    plansChanged,
    adventures,
    speak,
    isSpeaking,
    isPreparingSpeech,
    stopSpeaking,
    activeTheme,
    aacActiveScene,
    setAacActiveScene,
    setShowAacKeyboardModal,
    addAacItem,
    updateAacItem,
    toggleAacFavorite,
    deleteAacItem,
    importAacPack,
    upgradeAllAacToClinicalSymbols,
    aacFolders,
    setAacFolders,
    addAacFolder,
    updateAacFolder,
    deleteAacFolder,
    isPremium,
    triggerUpgrade,
    triggerVoicePreload,
    openPrintSchedule,
    setShowAccessibilityModal,
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<AACCategory | 'all' | 'favorite_sentences'>('core');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSymbolPicker, setShowSymbolPicker] = useState(false);
  const [showWordEditor, setShowWordEditor] = useState(false);
  const [editingItem, setEditingItem] = useState<AACItem | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showFolderEditor, setShowFolderEditor] = useState(false);
  const [editingFolder, setEditingFolder] = useState<AACFolder | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; label: string; isFolder?: boolean } | null>(null);
  const [instantSpeakMode, setInstantSpeakMode] = useState(false);
  const [isSentenceBarCollapsed, setIsSentenceBarCollapsed] = useState(false);
  const [isCoachMarksActive, setIsCoachMarksActive] = useState(false);
  const [showWordFinder, setShowWordFinder] = useState(false);
  const [activeWordFinderGuide, setActiveWordFinderGuide] = useState<WordFinderResult | null>(null);
  const [showBackupModal, setShowBackupModal] = useState<boolean>(false);
  const [showVoiceSettingsModal, setShowVoiceSettingsModal] = useState<boolean>(false);

  // Recent Spoken Phrases Strip State (persisted in localStorage)
  const [recentPhrases, setRecentPhrases] = useState<Array<{ id: string; text: string; items?: AACItem[] }>>(() => {
    try {
      const saved = localStorage.getItem('beeyou_aac_recent_phrases');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 6);
      }
    } catch {}
    return [
      { id: 'rec-1', text: 'I need a break' },
      { id: 'rec-2', text: 'Yes, thank you' },
      { id: 'rec-3', text: 'I want a drink' },
    ];
  });

  const recordRecentPhrase = (text: string, items?: AACItem[]) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setRecentPhrases((prev) => {
      const filtered = prev.filter((p) => p.text.toLowerCase() !== trimmed.toLowerCase());
      const updated = [{ id: `rec-${Date.now()}`, text: trimmed, items }, ...filtered].slice(0, 6);
      try {
        localStorage.setItem('beeyou_aac_recent_phrases', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleSpeakRecentPhrase = (item: { id: string; text: string; items?: AACItem[] }) => {
    playChime('tap');
    speak(item.text, { force: true });
    recordRecentPhrase(item.text, item.items);
  };

  const handleLoadRecentPhraseIntoSentence = (item: { id: string; text: string; items?: AACItem[] }) => {
    playChime('tap');
    if (item.items && item.items.length > 0) {
      setSentence(item.items);
      return;
    }
    const words = item.text.trim().split(/\s+/);
    const newItems: AACItem[] = words.map((w, idx) => {
      const match = aacItems.find((ai) => ai.label.toLowerCase() === w.toLowerCase());
      if (match) return { ...match, id: `rec-token-${Date.now()}-${idx}` };
      return {
        id: `rec-token-${Date.now()}-${idx}`,
        label: w,
        speechText: w,
        emoji: '',
        colorType: 'social',
        category: 'core',
        motorIndex: 9999,
        isCustom: true,
      };
    });
    setSentence(newItems);
  };

  const handleClearRecentPhrases = () => {
    playChime('tap');
    setRecentPhrases([]);
    try {
      localStorage.removeItem('beeyou_aac_recent_phrases');
    } catch {}
  };

  // ── TIME-AWARE CONTEXTUAL AAC SUGGESTIONS & FAVORITES ──
  const getCurrentTimeContext = (): 'morning' | 'day' | 'night' => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'day';
    return 'night';
  };

  const [timeContext, setTimeContext] = useState<'morning' | 'day' | 'night'>(getCurrentTimeContext);
  const [favoritePhrases, setFavoritePhrases] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_favorite_aac_phrases');
      if (saved) return JSON.parse(saved);
    } catch {}
    return ['I need help', 'I want a break', 'Yes please', 'No thank you'];
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const toggleFavoritePhrase = (phrase: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    playChime('tap');
    setFavoritePhrases((prev) => {
      const exists = prev.includes(phrase);
      const next = exists ? prev.filter((p) => p !== phrase) : [...prev, phrase];
      try {
        localStorage.setItem('beeyou_favorite_aac_phrases', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const TIME_SUGGESTIONS: Record<'morning' | 'day' | 'night', { label: string; icon: any; phrases: string[] }> = {
    morning: {
      label: 'Morning',
      icon: Sun,
      phrases: ['Good morning', 'I want breakfast', 'Brush teeth', 'Get dressed', 'Drink water', 'I am ready'],
    },
    day: {
      label: 'Daytime',
      icon: Compass,
      phrases: ['I need a break', 'I want lunch', 'Can I play?', 'Bathroom please', 'I feel tired', 'Help me please'],
    },
    night: {
      label: 'Bedtime',
      icon: Moon,
      phrases: ['Good night', 'I want dinner', 'Quiet time please', 'Read a story', 'I feel sleepy', 'Comfort hug'],
    },
  };

  // Gradual Onboarding Grid Stage State (1 = 4 tiles, 2 = 12 tiles, 3 = Standard 30, 4 = Pro 60, 5 = Pro 84)
  const [gridStage, setGridStage] = useState<GridStage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.GRID_STAGE);
      if (saved === '1' || saved === '2' || saved === '3' || saved === '4' || saved === '5') {
        return Number(saved) as GridStage;
      }
      if (saved === '60') return 4;
      if (saved === '84') return 5;
    } catch {}
    return 3;
  });

  // Touch Ergonomics Dwell Mode & Parameters
  const [dwellMode, setDwellMode] = useState<DwellMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DWELL_MODE);
      if (saved === 'dwell' || saved === 'release' || saved === 'direct') return saved;
    } catch {}
    return (settings?.dwellMode as DwellMode) || 'direct';
  });

  const [dwellDurationMs, setDwellDurationMs] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DWELL_DURATION_MS);
      if (saved) return parseInt(saved, 10);
    } catch {}
    return settings?.dwellDurationMs || 1000;
  });

  const [dwellRestPauseMs, setDwellRestPauseMs] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DWELL_REST_PAUSE_MS);
      if (saved) return parseInt(saved, 10);
    } catch {}
    return settings?.dwellRestPauseMs || 400;
  });

  // Guided Access / Kiosk Lockdown Mode State
  const [isKioskLocked, setIsKioskLocked] = useState<boolean>(() => {
    if (settings?.aacKioskEnabled !== undefined) return settings.aacKioskEnabled;
    try {
      return localStorage.getItem(STORAGE_KEYS.AAC_KIOSK_ENABLED) === 'true';
    } catch {
      return false;
    }
  });
  const [isKioskModalOpen, setIsKioskModalOpen] = useState<boolean>(false);

  // Quick Voice Recording Target
  const [quickRecordTarget, setQuickRecordTarget] = useState<AACItem | null>(null);

  // Standard AAC Button Density / Size (small | medium | large)
  const [buttonSize, setButtonSize] = useState<AACButtonSize>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BUTTON_SIZE);
      if (saved === 'small' || saved === 'medium' || saved === 'large') return saved as AACButtonSize;
    } catch {}
    return 'medium';
  });

  // SmartFlow Quick-Return to Core Board Auto-Navigation
  const [isSmartFlowAutoReturn, setIsSmartFlowAutoReturn] = useState<boolean>(() => {
    if (settings?.smartFlowAutoReturn !== undefined) return settings.smartFlowAutoReturn;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SMARTFLOW_AUTO_RETURN);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const [isFolderLatched, setIsFolderLatched] = useState<boolean>(false);

  const handleToggleAutoReturn = () => {
    const nextVal = !isSmartFlowAutoReturn;
    setIsSmartFlowAutoReturn(nextVal);
    try {
      localStorage.setItem(STORAGE_KEYS.SMARTFLOW_AUTO_RETURN, String(nextVal));
      window.dispatchEvent(new CustomEvent('beeyou_smartflow_autoreturn_change', { detail: { enabled: nextVal } }));
    } catch {}
  };

  useEffect(() => {
    if (settings?.smartFlowAutoReturn !== undefined) {
      setIsSmartFlowAutoReturn(settings.smartFlowAutoReturn);
    }
  }, [settings?.smartFlowAutoReturn]);

  // SmartFlow Dynamic Verb Conjugation (Phase 3: Live Subject-Verb Agreement)
  const [isSmartFlowConjugation, setIsSmartFlowConjugation] = useState<boolean>(() => {
    if (settings?.smartFlowDynamicConjugation !== undefined) return settings.smartFlowDynamicConjugation;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SMARTFLOW_DYNAMIC_CONJUGATION);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const handleToggleSmartFlowConjugation = () => {
    const nextVal = !isSmartFlowConjugation;
    setIsSmartFlowConjugation(nextVal);
    try {
      localStorage.setItem(STORAGE_KEYS.SMARTFLOW_DYNAMIC_CONJUGATION, String(nextVal));
      window.dispatchEvent(new CustomEvent('beeyou_smartflow_conjugation_change', { detail: { enabled: nextVal } }));
    } catch {}
  };

  useEffect(() => {
    if (settings?.smartFlowDynamicConjugation !== undefined) {
      setIsSmartFlowConjugation(settings.smartFlowDynamicConjugation);
    }
  }, [settings?.smartFlowDynamicConjugation]);

  const handleSetButtonSize = (size: AACButtonSize) => {
    setButtonSize(size);
    try {
      localStorage.setItem(STORAGE_KEYS.BUTTON_SIZE, size);
      window.dispatchEvent(new CustomEvent('beeyou_aac_button_size_change', { detail: { size } }));
    } catch {}
    playChime('tap');
  };

  useEffect(() => {
    const handleStageChange = (e: any) => {
      if (e?.detail?.stage) setGridStage(e.detail.stage);
    };
    const handleDwellChange = (e: any) => {
      if (e?.detail?.mode) setDwellMode(e.detail.mode);
    };
    const handleButtonSizeChange = (e: any) => {
      if (e?.detail?.size) setButtonSize(e.detail.size);
    };
    const handleSmartFlowAutoReturnChange = (e: any) => {
      if (e?.detail?.enabled !== undefined) setIsSmartFlowAutoReturn(e.detail.enabled);
    };
    const handleSmartFlowConjugationChange = (e: any) => {
      if (e?.detail?.enabled !== undefined) setIsSmartFlowConjugation(e.detail.enabled);
    };
    const handleDwellDurationChange = (e: any) => {
      if (e?.detail?.durationMs) setDwellDurationMs(e.detail.durationMs);
    };
    const handleKioskLockChange = (e: any) => {
      if (e?.detail?.locked !== undefined) setIsKioskLocked(e.detail.locked);
    };

    window.addEventListener('beeyou_grid_stage_change', handleStageChange);
    window.addEventListener('beeyou_dwell_mode_change', handleDwellChange);
    window.addEventListener('beeyou_dwell_duration_change', handleDwellDurationChange);
    window.addEventListener('beeyou_kiosk_lock_change', handleKioskLockChange);
    window.addEventListener('beeyou_aac_button_size_change', handleButtonSizeChange);
    window.addEventListener('beeyou_smartflow_autoreturn_change', handleSmartFlowAutoReturnChange);
    window.addEventListener('beeyou_smartflow_conjugation_change', handleSmartFlowConjugationChange);
    return () => {
      window.removeEventListener('beeyou_grid_stage_change', handleStageChange);
      window.removeEventListener('beeyou_dwell_mode_change', handleDwellChange);
      window.removeEventListener('beeyou_dwell_duration_change', handleDwellDurationChange);
      window.removeEventListener('beeyou_kiosk_lock_change', handleKioskLockChange);
      window.removeEventListener('beeyou_aac_button_size_change', handleButtonSizeChange);
      window.removeEventListener('beeyou_smartflow_autoreturn_change', handleSmartFlowAutoReturnChange);
      window.removeEventListener('beeyou_smartflow_conjugation_change', handleSmartFlowConjugationChange);
    };
  }, []);

  const rawPersona = settings?.voicePersona || 'system';
  const effectivePersona = rawPersona === 'system'
    ? (getDefaultVoicePersonaForLanguage(settings?.language || 'en') || 'amy')
    : rawPersona;

  // Pre-warm high-frequency core communication vocabulary for 0ms offline audio playback
  useEffect(() => {
    const l = settings?.language || 'en';
    preloadPiperVoice(effectivePersona, l).catch(() => {});
    void prewarmCoreAudioVocabulary(effectivePersona, l);
    if (rawPersona !== 'system' && !isVoicePackLoaded(effectivePersona, l)) {
      triggerVoicePreload(effectivePersona, l);
    }
  }, [effectivePersona, rawPersona, settings?.language]);


  // Proloquo2Go Features State
  const [showQuickChatDrawer, setShowQuickChatDrawer] = useState(false);
  const [isMaskingMode, setIsMaskingMode] = useState(false);
  const [showAttributionModal, setShowAttributionModal] = useState(false);
  const [parentalGateTarget, setParentalGateTarget] = useState<{ url: string; title: string } | null>(null);
  const [inflectionTarget, setInflectionTarget] = useState<{ item: AACItem; inflections: WordInflection[] } | null>(null);

  const [maskedItemIds, setMaskedItemIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_aac_masked_ids');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const longPressTimerRef = useRef<any>(null);
  const isTileLongPressRef = useRef<boolean>(false);
  const [inspectingSentence, setInspectingSentence] = useState<FavoriteSentence | null>(null);
  const longPressSentenceTimerRef = useRef<any>(null);
  const isSentenceLongPressRef = useRef<boolean>(false);

  const handleSentencePressStart = (fav: FavoriteSentence) => {
    isSentenceLongPressRef.current = false;
    if (longPressSentenceTimerRef.current) {
      clearTimeout(longPressSentenceTimerRef.current);
    }
    longPressSentenceTimerRef.current = setTimeout(() => {
      isSentenceLongPressRef.current = true;
      playChime('star');
      setInspectingSentence(fav);
    }, 400);
  };

  const handleSentencePressEnd = () => {
    if (longPressSentenceTimerRef.current) {
      clearTimeout(longPressSentenceTimerRef.current);
      longPressSentenceTimerRef.current = null;
    }
  };

  const toggleMaskItem = (id: string) => {
    setMaskedItemIds((prev) => {
      const updated = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('beeyou_aac_masked_ids', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    playChime('tap');
  };

  // Contextual phrases detection
  const isDentistDay = true;
  const dentistAdventure = adventures.find((a) => a.id === 'adv-dentist');

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';
  const isTrainTheme = activeTheme?.category === 'train' || activeTheme?.id === 'theme-trains';
  const isSpaceTheme = activeTheme?.category === 'space' || activeTheme?.id === 'theme-space';
  const isOceanTheme = activeTheme?.category === 'ocean' || activeTheme?.id === 'theme-ocean';
  const isFairytaleTheme = activeTheme?.category === 'fantasy' || activeTheme?.id === 'theme-fantasy';
  const isRacingTheme = activeTheme?.category === 'racing' || activeTheme?.id === 'theme-racing';



  const categories: { id: AACCategory | 'all' | 'favorite_sentences'; label: string; iconSrc: string }[] = [
    { id: 'core', label: t('Core Board'), iconSrc: '/assets/stickers/aac_core.webp' },
    { id: 'favorite_sentences', label: t('Favorite Sentences'), iconSrc: '/assets/stickers/aac_sentences.webp' },
    { id: 'favorites', label: t('Favorites'), iconSrc: '/assets/stickers/aac_favorites.webp' },
    { id: 'food', label: t('Food'), iconSrc: '/assets/stickers/aac_food.webp' },
    { id: 'drinks', label: t('Drinks'), iconSrc: '/assets/stickers/aac_drinks.webp' },
    { id: 'activities', label: t('Play & Fun'), iconSrc: '/assets/stickers/aac_activities.webp' },
    { id: 'places', label: t('Places'), iconSrc: '/assets/stickers/aac_places.webp' },
    { id: 'people', label: t('People'), iconSrc: '/assets/stickers/aac_people.webp' },
    { id: 'feelings', label: t('Feelings'), iconSrc: '/assets/stickers/aac_feelings.webp' },
    { id: 'sensory', label: t('Sensory'), iconSrc: '/assets/stickers/aac_sensory.webp' },
    { id: 'all', label: t('All Words'), iconSrc: '/assets/stickers/aac_all_words.webp' },
  ];

  // Filter items while keeping consistent motor planning order (sorted by motorIndex)
  const filteredItems = aacItems
    .filter((item) => {
      if (searchQuery.trim()) {
        return item.label.toLowerCase().includes(searchQuery.toLowerCase());
      }
      if (activeCategory === 'favorites') {
        return item.isFavorite === true || item.category === 'favorites';
      }
      if (activeCategory === 'all') return true;
      if (activeCategory === 'core') return item.category === 'core';
      return item.category === activeCategory;
    })
    .sort((a, b) => a.motorIndex - b.motorIndex);

  // Styling based on AAC Button Color Mode: Fitzgerald Key (default) vs Theme Tinted vs High Contrast White vs Neutral Monochrome
  const getColorStyles = (colorType: AACItem['colorType']) => {
    const mode = settings.aacButtonColorMode || 'fitzgerald';

    if (activeTheme?.id === 'theme-high-contrast-yellow' || mode === 'high_contrast_yellow') {
      if (colorType === 'emergency') {
        return 'bg-black hover:bg-neutral-900 text-[#FF5555] border-3 border-[#FF5555] ring-[#FF5555] font-black shadow-none';
      }
      return 'bg-black hover:bg-neutral-900 text-[#FFD600] border-3 border-[#FFD600] ring-[#FFD600] font-black shadow-none';
    }

    if (activeTheme?.id === 'theme-sensory-night' || mode === 'sensory_night') {
      if (colorType === 'emergency') {
        return 'bg-rose-950/80 hover:bg-rose-900 text-rose-200 border-2 border-rose-600 ring-rose-500 font-black';
      }
      return 'bg-[#0E1726] hover:bg-[#152338] text-slate-100 border-2 border-slate-700 ring-sky-500 font-bold';
    }

    if (settings.colorCodingEnabled === false || mode === 'neutral_monochrome') {
      if (colorType === 'emergency') {
        return 'bg-rose-50 hover:bg-rose-100 text-rose-950 border-2 border-rose-300 ring-rose-400 font-bold';
      }
      return 'bg-white hover:bg-stone-50 text-stone-900 border-2 border-stone-200 ring-stone-300 font-semibold';
    }

    if (mode === 'theme') {
      if (colorType === 'emergency') {
        return 'bg-rose-100 hover:bg-rose-200 text-rose-950 border-rose-300 ring-rose-400 font-black';
      }
      const primaryLight = activeTheme?.palette?.primaryLight || 'bg-slate-50';
      const primaryBorder = activeTheme?.palette?.primaryBorder || 'border-slate-300';
      const textAccent = activeTheme?.palette?.textAccent || 'text-slate-950';
      return `${primaryLight} hover:brightness-95 ${textAccent} ${primaryBorder} ring-slate-400`;
    }

    if (mode === 'high_contrast_white') {
      if (colorType === 'emergency') {
        return 'bg-rose-100 hover:bg-rose-200 text-rose-950 border-2 border-rose-600 font-black';
      }
      return 'bg-white hover:bg-slate-100 text-slate-950 border-2 border-slate-900';
    }

    // Standardized Modified Fitzgerald Key Styling:
    // Nouns: Soft Orange (#FED7AA / border #F97316)
    // Verbs: Soft Green (#BBF7D0 / border #22C55E)
    // Descriptors/Adjectives: Soft Blue (#BAE6FD / border #0284C7)
    // People/Pronouns: Soft Yellow (#FEF08A / border #EAB308)
    // Social/Phrases: Soft Pink/Purple (#FBCFE8 / border #DB2777)
    switch (colorType) {
      case 'subject':
        return 'bg-[#FEF08A] hover:bg-[#FDE047] text-yellow-950 border-2 border-[#EAB308] ring-yellow-400 shadow-xs font-semibold';
      case 'verb':
        return 'bg-[#BBF7D0] hover:bg-[#86EFAC] text-emerald-950 border-2 border-[#22C55E] ring-emerald-400 shadow-xs font-semibold';
      case 'noun':
        return 'bg-[#FED7AA] hover:bg-[#FDBA74] text-orange-950 border-2 border-[#F97316] ring-orange-400 shadow-xs font-semibold';
      case 'adjective':
        return 'bg-[#BAE6FD] hover:bg-[#7DD3FC] text-sky-950 border-2 border-[#0284C7] ring-sky-400 shadow-xs font-semibold';
      case 'social':
        return 'bg-[#FBCFE8] hover:bg-[#F472B6] text-pink-950 border-2 border-[#DB2777] ring-pink-400 shadow-xs font-semibold';
      case 'emergency':
        return 'bg-rose-100 hover:bg-rose-200 text-rose-950 border-2 border-rose-500 ring-rose-400 font-black shadow-xs';
      default:
        return 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-2 border-slate-300 ring-slate-300 font-semibold';
    }
  };

  // SmartFlow Next-Word Predictions & Spotlight Focus
  const [isSmartFlowVisible, setIsSmartFlowVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('beeyou_smartflow_predictor_visible');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const [isSmartFlowSpotlight, setIsSmartFlowSpotlight] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('beeyou_smartflow_spotlight_enabled');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const [smartFlowIntent, setSmartFlowIntent] = useState<SmartFlowIntentMode>('talk');
  const [frequencyTick, setFrequencyTick] = useState(0);

  useEffect(() => {
    const handleFreqUpdate = () => setFrequencyTick((prev) => prev + 1);
    const handleStageUpdate = (e: any) => {
      const stage = e?.detail?.stage;
      if (stage) setGridStage(stage);
    };
    window.addEventListener('beeyou_smartflow_freq_updated', handleFreqUpdate);
    window.addEventListener('beeyou_grid_stage_change', handleStageUpdate);
    return () => {
      window.removeEventListener('beeyou_smartflow_freq_updated', handleFreqUpdate);
      window.removeEventListener('beeyou_grid_stage_change', handleStageUpdate);
    };
  }, []);

  const smartFlowPredictions = React.useMemo(() => {
    return getSmartFlowPredictions(sentence, aacItems, {
      language: settings.language,
      limit: 8,
      intentMode: smartFlowIntent,
      enableFrequencyLearning: settings.smartFlowFrequencyLearning !== false,
    });
  }, [sentence, aacItems, settings.language, smartFlowIntent, settings.smartFlowFrequencyLearning, frequencyTick]);

  const smartFlowPredictedLabelSet = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of smartFlowPredictions) {
      if (p.label) set.add(p.label.trim().toLowerCase());
    }
    return set;
  }, [smartFlowPredictions]);

  const smartFlowGrammarContext = React.useMemo(() => {
    return getSmartFlowGrammarContext(sentence);
  }, [sentence]);

  const handleToggleSmartFlowVisible = () => {
    setIsSmartFlowVisible((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('beeyou_smartflow_predictor_visible', String(next));
      } catch {}
      return next;
    });
    playChime('tap');
  };

  const handleToggleSmartFlowSpotlight = () => {
    setIsSmartFlowSpotlight((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('beeyou_smartflow_spotlight_enabled', String(next));
      } catch {}
      return next;
    });
    playChime('tap');
  };

  const triggerSmartFlowAutoReturn = () => {
    if (
      isSmartFlowAutoReturn &&
      !isFolderLatched &&
      activeCategory !== 'core' &&
      activeCategory !== 'all' &&
      activeCategory !== 'favorites' &&
      activeCategory !== 'favorite_sentences' &&
      !activeSceneData &&
      !isEditMode &&
      !isMaskingMode
    ) {
      setTimeout(() => {
        setActiveCategory('core');
        if (settings?.soundEffects) {
          playChime('tap');
        }
      }, 180);
    }
  };

  const handleSelectSmartFlowPrediction = (item: AACItem) => {
    addToSentence(item);
    playChime('tap');
    setSmartFlowIntent('talk');
    const textToPrewarm = (item.speechText || item.label || '').trim();
    if (textToPrewarm) {
      prewarmPhrases([textToPrewarm], effectivePersona, settings.language || 'en');
    }
    triggerSmartFlowAutoReturn();
  };

  const handleStartWordFinderGuide = (result: WordFinderResult) => {
    setShowWordFinder(false);
    setActiveWordFinderGuide(result);
    // If the item is in a scene, open that scene directly
    if (result.locationType === 'scene' && result.sceneId) {
      setAacActiveScene(result.sceneId);
      return;
    }
    // If the item is in a folder:
    if (result.locationType === 'folder' && result.folder) {
      // Step 1: Start on Core board so child learns which folder to open!
      setAacActiveScene(null);
      setActiveCategory('core');
      setIsFolderLatched(true); // Keep folder open once entered
      return;
    }
    // If the item is on Core board:
    setAacActiveScene(null);
    setActiveCategory('core');
  };

  const guidedState = React.useMemo(() => {
    if (!activeWordFinderGuide) return null;

    if (activeWordFinderGuide.locationType === 'folder' && activeWordFinderGuide.folder) {
      if (activeCategory === 'core') {
        return {
          targetId: activeWordFinderGuide.folder.id,
          stepLabel: 'STEP 1',
          bannerTitle: `Step 1 of 2: Tap "${activeWordFinderGuide.folder.label}" folder to find "${activeWordFinderGuide.item.label}"`,
        };
      }
      if (activeCategory === activeWordFinderGuide.folder.category) {
        return {
          targetId: activeWordFinderGuide.item.id,
          stepLabel: 'HERE!',
          bannerTitle: `Step 2 of 2: Tap "${activeWordFinderGuide.item.label}"!`,
        };
      }
    }

    if (activeWordFinderGuide.locationType === 'core') {
      return {
        targetId: activeWordFinderGuide.item.id,
        stepLabel: 'HERE!',
        bannerTitle: `Word Finder: Here is "${activeWordFinderGuide.item.label}" on your Core Board!`,
      };
    }

    if (activeWordFinderGuide.locationType === 'scene') {
      return {
        targetId: activeWordFinderGuide.item.id,
        stepLabel: 'HERE!',
        bannerTitle: `Word Finder: Here is "${activeWordFinderGuide.item.label}" in the scene!`,
      };
    }

    return null;
  }, [activeWordFinderGuide, activeCategory]);

  const activeSceneData = aacActiveScene ? AAC_SCENES.find((s) => s.id === aacActiveScene) : null;

  const displayedItems = activeSceneData
    ? (searchQuery.trim()
        ? activeSceneData.items.filter((item) =>
            item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.speechText || '').toLowerCase().includes(searchQuery.toLowerCase())
          )
        : activeSceneData.items)
    : (() => {
        if (activeCategory === 'core' && !searchQuery.trim()) {
          if (gridStage === 1) {
            // Stage 1: 4 oversized Cause & Effect tiles (WANT, MORE, STOP, HELP)
            const stage1Ids = ['want', 'more', 'stop', 'help'];
            const stage1Items = filteredItems.filter((i) => stage1Ids.includes(i.id.toLowerCase()));
            return stage1Items.length >= 4 ? stage1Items : filteredItems.slice(0, 4);
          }
          if (gridStage === 2) {
            // Stage 2: 12 motor planning expansion words plus custom/pack words
            const stage2Ids = ['want', 'more', 'go', 'like', 'stop', 'help', 'yes', 'no', 'me', 'you', 'eat', 'play'];
            const stage2Items = filteredItems.filter((i) => stage2Ids.includes(i.id.toLowerCase()) || i.isCustom);
            return stage2Items.length >= 8 ? stage2Items : filteredItems.slice(0, 12);
          }
          if (gridStage === 4) {
            // Stage 4: Pro 60 (53 core items + 7 folders = 60 total locations)
            const userCustoms = filteredItems.filter((i) => i.isCustom);
            return [...PRO_60_CORE_ITEMS, ...userCustoms];
          }
          if (gridStage === 5) {
            // Stage 5: Pro 84 (75 core items + 9 folders = 84 total locations)
            const userCustoms = filteredItems.filter((i) => i.isCustom);
            return [...PRO_84_CORE_ITEMS, ...userCustoms];
          }
        }
        return filteredItems;
      })();

  // Hydrate and pre-warm all currently visible board tiles into L1 RAM & decoded AudioBuffer
  // so the very first tap on any built-in tile ("Want", "Need", etc.) plays in 0ms
  useEffect(() => {
    if (!displayedItems || displayedItems.length === 0) return;
    const l = settings?.language || 'en';
    const visiblePhrases = displayedItems
      .slice(0, 84)
      .map((item) =>
        item.speechText && t(item.speechText) !== item.speechText
          ? t(item.speechText)
          : t(item.label)
      )
      .filter(Boolean);
    if (visiblePhrases.length > 0) {
      prewarmPhrases(visiblePhrases, effectivePersona, l);
    }
  }, [effectivePersona, settings?.language, activeCategory, gridStage, aacActiveScene, displayedItems.length]);

  // Standardized AAC Button Density: small, medium, and large maintain identical sizes across 4, 12, Standard, 60, and 84 stages
  const gridColsClass = (() => {
    if (gridStage === 5) {
      // Pro 84: 6 cols on phone, up to 12 cols on desktop/tablet (7 rows x 12 cols = 84 items)
      return 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 2xl:grid-cols-12 w-full';
    }
    if (gridStage === 4) {
      // Pro 60: 5 cols on phone, up to 10 cols on desktop/tablet (6 rows x 10 cols = 60 items)
      return 'grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-10 w-full';
    }
    if (buttonSize === 'large') {
      return 'grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 w-full';
    }
    if (buttonSize === 'small') {
      return 'grid-cols-4 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-12 w-full';
    }
    // 'medium' (default balanced AAC standard)
    return 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 w-full';
  })();

  const buttonSizeStyles = (() => {
    if ((gridStage === 4 || gridStage === 5) && buttonSize !== 'large') {
      return {
        tilePadding: 'p-1 sm:p-1.5',
        folderPadding: 'p-1 sm:p-1.5',
        folderBadge: 'top-0.5 right-0.5 text-[7px] sm:text-[7.5px] px-1 py-0.2 rounded gap-0.5',
        folderBadgeIcon: 'w-2 h-2',
        folderSymbolArea: 'pt-2.5 sm:pt-3 pb-0.5 px-0.5',
        symbolArea: 'pt-2 sm:pt-2.5 pb-0.5 px-0.5',
        labelFont: 'text-[8.5px] sm:text-[9.5px] md:text-[10px]',
        folderFont: 'text-[8.5px] sm:text-[9.5px]',
        categoryTag: 'text-[6.5px] px-0.5 py-0.2',
      };
    }
    switch (buttonSize) {
      case 'small':
        return {
          tilePadding: 'p-1 sm:p-1.5',
          folderPadding: 'p-1 sm:p-1.5',
          folderBadge: 'top-1 right-1 text-[7.5px] sm:text-[8px] px-1 py-0.5 rounded gap-0.5',
          folderBadgeIcon: 'w-2 h-2',
          folderSymbolArea: 'pt-3.5 sm:pt-4 pb-0.5 px-0.5',
          symbolArea: 'pt-2.5 sm:pt-3 pb-0.5 px-0.5',
          labelFont: 'text-[9px] sm:text-[10px] md:text-[11px]',
          folderFont: 'text-[9px] sm:text-[10px]',
          categoryTag: 'text-[7px] px-1 py-0.2',
        };
      case 'large':
        return {
          tilePadding: 'p-3 sm:p-4 md:p-5',
          folderPadding: 'p-3 sm:p-4 md:p-5',
          folderBadge: 'top-2 right-2 text-[10px] sm:text-xs px-2 py-0.5 rounded-md gap-1',
          folderBadgeIcon: 'w-3 h-3',
          folderSymbolArea: 'pt-5 sm:pt-6 pb-1 px-1',
          symbolArea: 'pt-4 sm:pt-5 pb-1 px-1',
          labelFont: 'text-sm sm:text-base md:text-lg lg:text-xl font-black',
          folderFont: 'text-xs sm:text-base md:text-lg font-black',
          categoryTag: 'text-[9px] sm:text-[10px] md:text-xs px-2 py-0.5 font-black',
        };
      case 'medium':
      default:
        return {
          tilePadding: 'p-2',
          folderPadding: 'p-2',
          folderBadge: 'top-1.5 right-1.5 text-[8.5px] sm:text-[9px] px-1.5 py-0.5 rounded-md gap-0.5',
          folderBadgeIcon: 'w-2.5 h-2.5',
          folderSymbolArea: 'pt-4 sm:pt-4.5 pb-0.5 px-1',
          symbolArea: 'pt-3 sm:pt-3.5 pb-0.5 px-1',
          labelFont: 'text-[10px] sm:text-xs',
          folderFont: 'text-[11px] sm:text-xs',
          categoryTag: 'text-[8px] px-1.5 py-0.5',
        };
    }
  })();

  const handleTileClick = (item: AACItem) => {
    // If a long press was triggered, suppress the subsequent click event to prevent inserting the base uninflected word
    if (isTileLongPressRef.current) {
      isTileLongPressRef.current = false;
      return;
    }

    const gestureTime = performance.now();

    // Complete active Word Finder guide when target item is reached and tapped
    if (activeWordFinderGuide) {
      const isTarget = item.id === activeWordFinderGuide.item.id || item.label.toLowerCase() === activeWordFinderGuide.item.label.toLowerCase();
      if (isTarget) {
        setActiveWordFinderGuide(null);
      }
    }

    if (isMaskingMode) {
      toggleMaskItem(item.id);
      return;
    }
    if (isEditMode) {
      setEditingItem(item);
      setShowWordEditor(true);
      return;
    }
    const speech = (item.speechText && t(item.speechText) !== item.speechText)
      ? t(item.speechText)
      : t(item.label);
    if (instantSpeakMode) {
      if (settings.soundEffects) playChime('tap');
      if (item.audioDataUrl) {
        void playAudioUrl(item.audioDataUrl, speech);
      } else {
        void speak(speech, { gestureTime });
      }
    } else {
      addToSentence({ ...item, originalLabel: item.originalLabel || item.label, label: t(item.label), speechText: speech }, { gestureTime });
    }
    triggerSmartFlowAutoReturn();
  };

  const handleLongPressStart = (item: AACItem) => {
    isTileLongPressRef.current = false;
    const inflections = getWordInflections(item.label, item.colorType);
    if (inflections.length > 1) {
      longPressTimerRef.current = setTimeout(() => {
        isTileLongPressRef.current = true;
        setInflectionTarget({ item, inflections });
        playChime('star');
      }, 450);
    }
  };

  const handleLongPressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    // Safety fallback: reset long press guard after touch release window
    setTimeout(() => {
      isTileLongPressRef.current = false;
    }, 150);
  };

  useEffect(() => {
    return registerScrollCancel(() => {
      handleLongPressEnd();
    });
  }, []);

  const handleSelectInflection = (inf: WordInflection) => {
    if (!inflectionTarget) return;
    const gestureTime = performance.now();
    const modifiedItem: AACItem = {
      ...inflectionTarget.item,
      label: inf.label,
      speechText: inf.speechText,
    };
    if (instantSpeakMode) {
      speak(inf.speechText || inf.label, { gestureTime });
    } else {
      addToSentence(modifiedItem, { gestureTime });
    }
    playChime('tap');
    setInflectionTarget(null);
    triggerSmartFlowAutoReturn();
  };

  // Auditory Scanning & Switch Access integration
  const visibleScanningFolders = React.useMemo(() => {
    if (activeCategory !== 'core' || gridStage < 3 || searchQuery || aacActiveScene) {
      return [];
    }
    const folderList = aacFolders && aacFolders.length > 0 ? aacFolders : FOLDER_TILES;
    return folderList.filter((f) => {
      if (gridStage === 3 || gridStage === 4) {
        if (f.id === 'folder-clothes' || f.id === 'folder-school') return false;
      }
      return true;
    });
  }, [activeCategory, gridStage, searchQuery, aacActiveScene, aacFolders]);

  const scanning = useAacScanning({
    folders: visibleScanningFolders,
    displayedItems,
    onSelectFolder: (folder) => {
      setActiveCategory(folder.category as AACCategory);
      setIsFolderLatched(false);
      playChime('tap');
    },
    onSelectTile: (item) => {
      handleTileClick(item);
    },
    columnsCount: gridStage === 5 ? 12 : gridStage === 4 ? 10 : gridStage === 3 ? 6 : gridStage === 2 ? 4 : 2,
  });

  const currentScannedLabel = React.useMemo(() => {
    if (!scanning.focusedId) return undefined;
    const foundFolder = visibleScanningFolders.find((f) => f.id === scanning.focusedId);
    if (foundFolder) return foundFolder.label;
    const foundItem = displayedItems.find((i) => i.id === scanning.focusedId);
    if (foundItem) return foundItem.label;
    return undefined;
  }, [scanning.focusedId, visibleScanningFolders, displayedItems]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 relative w-full px-1.5 sm:px-3 py-1">
      {/* TOP CONTROLS & HEADER */}
      <div className="space-y-1.5 shrink-0 z-20">
        
        {/* 1. SITUATIONAL SCENE PHRASES (If Active) */}
        {activeSceneData && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-2 flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
              <span className="px-1.5 py-0.5 rounded bg-indigo-200/60 text-indigo-900 font-extrabold text-[10px] uppercase tracking-wide">Scene</span>
              <span>{activeSceneData.label} — Quick Phrases</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin">
              {activeSceneData.phrases.map((phrase, idx) => (
                <button
                  key={idx}
                  onClick={() => speak(phrase)}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-100 text-indigo-950 font-bold text-xs border border-indigo-200 shadow-2xs shrink-0 active:scale-95 cursor-pointer whitespace-nowrap touch-manipulation"
                >
                  {phrase}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 1.7 TIME-AWARE CONTEXTUAL AAC SUGGESTIONS & FAVORITES BAR */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-1 px-1.5 bg-white/90 dark:bg-slate-900/90 rounded-2xl border border-stone-200/90 dark:border-slate-800 shadow-2xs scrollbar-none">
          {/* Time Context Switcher Pills */}
          <div className="flex items-center gap-1 shrink-0 pr-1.5 border-r border-stone-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setShowFavoritesOnly(false);
                setTimeContext('morning');
              }}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                !showFavoritesOnly && timeContext === 'morning'
                  ? 'bg-amber-400 text-amber-950 font-black shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-slate-800'
              }`}
              title={t('Morning phrases')}
            >
              <Sun className="w-3 h-3 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">{t('Morning')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowFavoritesOnly(false);
                setTimeContext('day');
              }}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                !showFavoritesOnly && timeContext === 'day'
                  ? 'bg-amber-400 text-amber-950 font-black shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-slate-800'
              }`}
              title={t('Daytime phrases')}
            >
              <Compass className="w-3 h-3 text-sky-600 dark:text-sky-400" />
              <span className="hidden sm:inline">{t('Day')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowFavoritesOnly(false);
                setTimeContext('night');
              }}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                !showFavoritesOnly && timeContext === 'night'
                  ? 'bg-amber-400 text-amber-950 font-black shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-slate-800'
              }`}
              title={t('Bedtime & evening phrases')}
            >
              <Moon className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">{t('Bedtime')}</span>
            </button>

            {/* Favorites Filter Button */}
            <button
              type="button"
              onClick={() => setShowFavoritesOnly((prev) => !prev)}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                showFavoritesOnly
                  ? 'bg-amber-500 text-amber-950 font-black shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-slate-800'
              }`}
              title={t('Show favorite phrases')}
            >
              <Star className={`w-3 h-3 ${showFavoritesOnly ? 'fill-current' : 'text-amber-500'}`} />
              <span className="hidden sm:inline">{t('Favorites')}</span>
              {favoritePhrases.length > 0 && (
                <span className="text-[9px] font-mono opacity-80">({favoritePhrases.length})</span>
              )}
            </button>

            {/* Voice & SmartFlow Quick Settings */}
            <button
              type="button"
              onClick={() => {
                setShowVoiceSettingsModal(true);
                playChime('tap');
              }}
              className="px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100"
              title={t('AAC Voice & SmartFlow Settings')}
            >
              <Volume2 className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
              <span className="capitalize font-black hidden xs:inline">{settings?.voicePersona || 'Voice'}</span>
            </button>
          </div>

          {/* Contextual Suggestion Chips */}
          <div className="flex items-center gap-1.5 flex-1 min-w-0 overflow-x-auto scrollbar-none">
            {(showFavoritesOnly ? favoritePhrases : TIME_SUGGESTIONS[timeContext].phrases).map((phrase) => {
              const isFav = favoritePhrases.includes(phrase);
              return (
                <div
                  key={phrase}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FCF9F2] dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/60 shadow-2xs shrink-0 group hover:border-amber-400 transition-all"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      speak(phrase, { force: true });
                      recordRecentPhrase(phrase);
                    }}
                    className="text-xs font-bold text-amber-950 dark:text-amber-100 cursor-pointer flex items-center gap-1.5 active:scale-95 transition-transform"
                    title={t('Tap to speak aloud')}
                  >
                    <Volume2 className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="truncate max-w-[130px] sm:max-w-[200px]">{t(phrase)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => toggleFavoritePhrase(phrase, e)}
                    className="p-0.5 rounded text-stone-400 hover:text-amber-500 cursor-pointer transition-colors"
                    title={isFav ? t('Remove from favorites') : t('Add to favorites')}
                    aria-label={isFav ? t('Remove from favorites') : t('Add to favorites')}
                  >
                    <Star className={`w-3 h-3 ${isFav ? 'fill-amber-400 text-amber-500' : 'text-stone-400 opacity-60 group-hover:opacity-100'}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* 1.8 RECENT SPOKEN PHRASES STRIP */}
        {recentPhrases.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 px-1.5 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-stone-200/90 dark:border-slate-800 shadow-2xs scrollbar-none">
            <div className="flex items-center gap-1 px-1 text-stone-500 dark:text-stone-400 shrink-0">
              <History className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="text-[10px] font-black uppercase tracking-wider hidden sm:inline text-stone-600 dark:text-stone-300">
                {t('Recents')}:
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-1 min-w-0 overflow-x-auto scrollbar-none">
              {recentPhrases.map((rec) => {
                const isFav = favoritePhrases.includes(rec.text);
                return (
                  <div
                    key={rec.id}
                    className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#FCF9F2] hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 text-amber-950 dark:text-amber-100 border border-amber-200/90 dark:border-amber-800/60 transition-all shrink-0 shadow-2xs group"
                  >
                    <button
                      type="button"
                      onClick={() => handleSpeakRecentPhrase(rec)}
                      className="text-xs font-bold cursor-pointer active:scale-95 flex items-center gap-1.5"
                      title={t('Tap to speak aloud')}
                      aria-label={`${t('Recent phrase')}: ${rec.text}`}
                    >
                      <Volume2 className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="truncate max-w-[130px] sm:max-w-[200px]">{rec.text}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadRecentPhraseIntoSentence(rec)}
                      className="p-1 rounded text-stone-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer transition-colors"
                      title={t('Load into sentence strip to edit or expand')}
                      aria-label={t('Load into sentence strip')}
                    >
                      <CornerDownRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => toggleFavoritePhrase(rec.text, e)}
                      className="p-0.5 rounded text-stone-400 hover:text-amber-500 cursor-pointer transition-colors"
                      title={isFav ? t('Remove from favorites') : t('Star to favorites')}
                    >
                      <Star className={`w-3 h-3 ${isFav ? 'fill-amber-400 text-amber-500' : 'text-stone-400 opacity-60 group-hover:opacity-100'}`} />
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleClearRecentPhrases}
              className="p-1 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0"
              title={t('Clear recents')}
              aria-label={t('Clear recent phrases')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2. SENTENCE BUILDER STRIP (Message Window) */}
        <AACSentenceStrip
          sentence={sentence}
          isSentenceBarCollapsed={isSentenceBarCollapsed}
          setIsSentenceBarCollapsed={setIsSentenceBarCollapsed}
          instantSpeakMode={instantSpeakMode}
          isSpeaking={isSpeaking}
          isPreparingSpeech={isPreparingSpeech}
          onSpeak={() => {
            const fullText = autocorrectAacGrammar(sentence, settings?.language || 'en');
            if (fullText.trim()) {
              recordRecentPhrase(fullText, sentence);
            }
            speakSentence(performance.now());
          }}
          onStopSpeaking={stopSpeaking}
          onRemoveLast={removeLastFromSentence}
          onRemoveAtIndex={(idx) => removeSentenceItemAtIndex(idx)}
          onSpeakWord={(item) => {
            if (item.audioDataUrl) {
              void playAudioUrl(item.audioDataUrl, item.speechText || item.label);
            } else {
              void speak(item.speechText || item.label);
            }
          }}
          onClear={clearSentence}
          onSaveQuickPhrase={saveSentenceAsQuickPhrase}
          onOpenKeyboard={() => {
            setShowAacKeyboardModal(true);
            playChime('tap');
          }}
          getColorStyles={getColorStyles}
          themeCategory={activeTheme?.category}
          themeId={activeTheme?.id}
          language={settings.language}
        />

        {/* 2.5 SMARTFLOW PREDICTIVE NEXT-WORD RIBBON */}
        <SmartFlowPredictor
          predictions={smartFlowPredictions}
          onSelectPrediction={handleSelectSmartFlowPrediction}
          getColorStyles={getColorStyles}
          isVisible={isSmartFlowVisible}
          onToggleVisible={handleToggleSmartFlowVisible}
          isSpotlightEnabled={isSmartFlowSpotlight}
          onToggleSpotlight={handleToggleSmartFlowSpotlight}
          isSentenceEmpty={sentence.length === 0}
          activeIntent={smartFlowIntent}
          onChangeIntent={setSmartFlowIntent}
          onPlayChime={() => {
            if (settings?.soundEffects) playChime('tap');
          }}
          themeCategory={activeTheme?.category}
        />

        {/* 3. CONTEXTUAL AAC STRIP (Plans changed / Dentist visit) */}
        {plansChanged.active ? (
          <div className="bg-[#FFF4E5] border-2 border-[#F0CA86] rounded-2xl p-2.5 flex flex-col gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#7A4B13]">
              <AlertTriangle className="w-4 h-4 text-[#D97706]" />
              <span>{t('Context Words: Plans Changed')}</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin">
              {plansChanged.relevantPhrases.slice(0, 5).map((phrase, idx) => (
                <button
                  key={idx}
                  onClick={() => speak(phrase)}
                  className="px-3 py-1.5 rounded-xl bg-[#FCF9F2] hover:bg-white text-[#4A2F0F] font-bold text-xs border border-[#E0D8CB] shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)] shrink-0 active:scale-95 cursor-pointer flex items-center gap-1.5 touch-manipulation"
                >
                  <img
                    src="/assets/stickers/aac_sentences.webp"
                    alt=""
                    aria-hidden="true"
                    className="w-3.5 h-3.5 object-contain pointer-events-none drop-shadow-2xs select-none"
                  />
                  <span>{phrase}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Word Finder Active Guided Walkthrough Banner */}
        {guidedState && (
          <div className="bg-amber-100/95 border-2 border-amber-400 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2 text-amber-950">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-200 border border-amber-400 flex items-center justify-center text-amber-900 shrink-0 shadow-2xs">
                <Compass className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <span className="font-black text-xs sm:text-sm block truncate">
                  {guidedState.bannerTitle}
                </span>
                <span className="text-[10px] text-amber-800 font-bold block">
                  {t("Follow the glowing beacon to train muscle memory.")}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveWordFinderGuide(null)}
              className="px-2.5 py-1 rounded-xl bg-white/90 hover:bg-white text-amber-950 text-xs font-bold border border-amber-300 transition-all cursor-pointer shadow-2xs shrink-0 active:scale-95"
            >
              {t("Cancel Guide")}
            </button>
          </div>
        )}

        {/* Guided Access Active Banner */}
        {isKioskLocked && (
          <div className="bg-amber-600 text-white px-4 py-2.5 rounded-2xl flex items-center justify-between shadow-md mb-2 border-2 border-amber-700 animate-in fade-in">
            <div className="flex items-center gap-2 text-xs font-black">
              <Lock className="w-4 h-4 text-white animate-pulse" />
              <span>{t('AAC Guided Access Active — Navigation and editing are locked')}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsKioskModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-black transition cursor-pointer flex items-center gap-1 active:scale-95"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>{t('Caregiver Unlock')}</span>
            </button>
          </div>
        )}

        <AACToolbar
          categories={categories}
          activeCategory={activeCategory}
          gridStage={gridStage}
          searchQuery={searchQuery}
          activeSceneData={activeSceneData}
          displayedItemsCount={displayedItems.length}
          isMaskingMode={isMaskingMode}
          isEditMode={isEditMode}
          instantSpeakMode={instantSpeakMode}
          buttonSize={buttonSize}
          themeCategory={activeTheme?.category}
          themeId={activeTheme?.id}
          isSmartFlowAutoReturn={isSmartFlowAutoReturn}
          isFolderLatched={isFolderLatched}
          onToggleFolderLatch={() => setIsFolderLatched((prev) => !prev)}
          onToggleAutoReturn={handleToggleAutoReturn}
          isKioskLocked={isKioskLocked}
          onToggleKioskLock={() => setIsKioskModalOpen(true)}
          onOpenWordFinder={() => setShowWordFinder(true)}
          onSelectCategory={(catId) => {
            setAacActiveScene(null);
            setActiveCategory(catId);
            setSearchQuery('');
            setIsFolderLatched(false);
          }}
          onOpenQuickChat={() => {
            if (!isPremium) {
              triggerUpgrade('Quick Chat expressions with instant social and urgent phrases are exclusive to BeeYou Plus! Start your 15-day free trial.');
              return;
            }
            setShowQuickChatDrawer(true);
          }}
          onToggleMaskingMode={() => setIsMaskingMode(!isMaskingMode)}
          onToggleInstantSpeakMode={() => setInstantSpeakMode(!instantSpeakMode)}
          onAddWord={() => {
            if (!isPremium) {
              triggerUpgrade('Creating custom AAC tiles with your own photos, drawings, and caregiver/child voice recordings is a BeeYou Plus feature! Start your 15-day free trial.');
              return;
            }
            setEditingItem(null);
            setShowWordEditor(true);
          }}
          onAddFolder={() => {
            if (!isPremium) {
              triggerUpgrade('Creating custom AAC folders is a BeeYou Plus feature! Start your 15-day free trial.');
              return;
            }
            setEditingFolder(null);
            setShowFolderEditor(true);
          }}
          folders={aacFolders}
          onToggleEditMode={() => setIsEditMode(!isEditMode)}
          onOpenSymbols={() => {
            setShowSymbolPicker(true);
          }}
          onOpenAttribution={() => setShowAttributionModal(true)}
          onOpenGuide={() => setIsCoachMarksActive(true)}
          onOpenBackupSync={() => setShowBackupModal(true)}
          isPremium={isPremium}
          onPrintBoard={() => {
            if (!isPremium) {
              triggerUpgrade('Printing physical AAC communication books & PECS boards is a BeeYou Plus feature! Start your 15-day free trial.');
              return;
            }
            openPrintSchedule({
              mode: 'aac',
              aacCategory: activeCategory === 'favorite_sentences' ? 'core' : activeCategory,
            });
          }}
          onChangeButtonSize={handleSetButtonSize}
          onChangeGridStage={(stage) => {
            setGridStage(stage);
            if (stage < 3 && !['core', 'favorite_sentences', 'favorites'].includes(activeCategory)) {
              setActiveCategory('core');
            }
            try {
              localStorage.setItem(STORAGE_KEYS.GRID_STAGE, stage.toString());
              window.dispatchEvent(new CustomEvent('beeyou_grid_stage_change', { detail: { stage } }));
            } catch {}
          }}
          playChime={playChime}
        />
      </div>

      {/* 6. SCROLLABLE MOTOR-PLANNING VOCABULARY GRID */}
      <div
        onScroll={handleLongPressEnd}
        onTouchMove={handleLongPressEnd}
        className="flex-1 overflow-y-auto min-h-0 pr-0.5 pb-[calc(env(safe-area-inset-bottom,0px)+7.5rem)] scrollbar-thin mt-1"
      >
        
        {/* Active Scene Banner */}
        {activeSceneData && (
          <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-purple-700 text-white rounded-2xl p-2.5 sm:p-3 flex items-center justify-between shadow-xs mb-2 animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-black text-xs uppercase tracking-wider">{activeSceneData.label.slice(0, 2)}</span>
              <div>
                <div className="font-black text-xs sm:text-sm leading-tight flex items-center gap-1.5">
                  <span>{activeSceneData.label} Scene</span>
                  <span className="text-[10px] bg-amber-400 text-amber-950 font-black px-2 py-0.5 rounded-full">
                    {displayedItems.length} Custom Words
                  </span>
                </div>
                <p className="text-[11px] text-indigo-100 font-medium mt-0.5">
                  {activeSceneData.description}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAacActiveScene(null);
                playChime('tap');
              }}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-black transition cursor-pointer flex items-center gap-1 shrink-0 ml-2"
              title="Return to Core Words"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Core</span>
            </button>
          </div>
        )}

        {/* FAVORITE SENTENCES VIEW */}
      {/* Edit Mode Active Banner */}
      {isEditMode && (
        <div className="bg-indigo-50 border-2 border-indigo-300 rounded-3xl p-3 sm:p-4 mb-3 flex flex-wrap items-center justify-between gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black text-indigo-950">
                {activeCategory === 'core' ? 'Core Board Edit Mode' : `Editing ${aacFolders.find(f => f.category === activeCategory)?.label || activeCategory} Board`}
              </div>
              <div className="text-[11px] text-indigo-700 font-medium">
                Tap the pencil on any tile to edit, or the red trash icon to remove.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade('Creating custom AAC tiles with your own photos, drawings, and caregiver/child voice recordings is a BeeYou Plus feature! Start your 15-day free trial.');
                  return;
                }
                setEditingItem(null);
                setShowWordEditor(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-black text-xs flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('Add Word')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade('Creating custom AAC folders is a BeeYou Plus feature! Start your 15-day free trial.');
                  return;
                }
                setEditingFolder(null);
                setShowFolderEditor(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{t('Add Folder')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditMode(false)}
              className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-black text-xs flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}

        {activeCategory === 'favorite_sentences' && !activeSceneData ? (
          <AACFavoritesView
            favoriteSentences={favoriteSentences}
            speak={speak}
            recordSentenceSpoken={recordSentenceSpoken}
            addToSentence={addToSentence}
            addFavoriteSentence={addFavoriteSentence}
            deleteFavoriteSentence={deleteFavoriteSentence}
            togglePinFavoriteSentence={togglePinFavoriteSentence}
            setInspectingSentence={setInspectingSentence}
            handleSentencePressStart={handleSentencePressStart}
            handleSentencePressEnd={handleSentencePressEnd}
            isSentenceLongPressRef={isSentenceLongPressRef}
          />
        ) : (
        <>
          {displayedItems.length === 0 && !searchQuery && activeCategory !== 'core' && activeCategory !== 'favorites' && activeCategory !== 'all' && (
            <div className="p-8 rounded-3xl border-2 border-dashed border-[#D8CEBA] bg-[#FCF9F2] text-center space-y-3 my-4 animate-in fade-in">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                <Folder className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-800">
                  {aacFolders.find((f) => f.category === activeCategory)?.label
                    ? `"${aacFolders.find((f) => f.category === activeCategory)?.label}" is empty`
                    : t('This folder is empty')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('Choose how you want to add words to this folder:')}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowSymbolPicker(true);
                    playChime('tap');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-all"
                  title="Open Instant 1-Tap Symbol Studio pre-targeted to this folder"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('Instant 1-Tap Symbol Studio')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isPremium) {
                      triggerUpgrade('Creating custom AAC tiles with your own photos, drawings, and caregiver/child voice recordings is a BeeYou Plus feature! Start your 15-day free trial.');
                      return;
                    }
                    setEditingItem(null);
                    setShowWordEditor(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-all"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>{t('Custom Word / Drawing')}</span>
                </button>
              </div>
            </div>
          )}

          <AACTileGrid
            activeCategory={activeCategory}
            gridStage={gridStage}
            searchQuery={searchQuery}
            activeSceneData={activeSceneData}
            displayedItems={displayedItems}
            maskedItemIds={maskedItemIds}
            isMaskingMode={isMaskingMode}
            isEditMode={isEditMode}
            buttonSize={buttonSize}
            gridColsClass={gridColsClass}
            buttonSizeStyles={buttonSizeStyles}
            themeCategory={activeTheme?.category}
            themeId={activeTheme?.id}
            aacStyling={activeTheme?.aacStyling}
            aacButtonColorMode={settings.aacButtonColorMode}
            folders={aacFolders}
            onEditFolder={(folder) => {
              if (!isPremium) {
                triggerUpgrade('Customizing AAC folders is a BeeYou Plus feature! Start your 15-day free trial.');
                return;
              }
              setEditingFolder(folder);
              setShowFolderEditor(true);
            }}
            onDeleteFolder={(folderId) => {
              const f = aacFolders.find((folder) => folder.id === folderId);
              setItemToDelete({ id: folderId, label: f?.label || 'Folder', isFolder: true });
            }}
            onDeleteTile={(itemId) => {
              const item = aacItems.find((it) => it.id === itemId);
              setItemToDelete({ id: itemId, label: item?.label || 'Word', isFolder: false });
            }}
            onSelectCategory={(cat) => {
              setActiveCategory(cat);
              setIsFolderLatched(false);
              playChime('tap');
            }}
            onTileClick={handleTileClick}
            onLongPressStart={handleLongPressStart}
            onLongPressEnd={handleLongPressEnd}
            onOpenInflections={(item, inflections) => setInflectionTarget({ item, inflections })}
            onToggleFavorite={toggleAacFavorite}
            onEditItem={(item) => {
              if (!isPremium) {
                triggerUpgrade('Customizing AAC tiles, uploading family photos, and recording caregiver/child voices is a BeeYou Plus feature! Start your 15-day free trial.');
                return;
              }
              setEditingItem(item);
              setShowWordEditor(true);
            }}
            getColorStyles={getColorStyles}
            smartFlowPredictedLabels={smartFlowPredictedLabelSet}
            isSmartFlowHighlightEnabled={isSmartFlowVisible}
            isSmartFlowSpotlightEnabled={isSmartFlowSpotlight}
            grammarTargetForm={smartFlowGrammarContext.state}
            isSmartFlowConjugationEnabled={isSmartFlowConjugation}
            guidedTargetId={guidedState?.targetId}
            guidedStepLabel={guidedState?.stepLabel}
            scannedTargetId={scanning.focusedId}
            bilingualModeEnabled={settings.bilingualModeEnabled}
            bilingualSecondaryLanguage={settings.bilingualSecondaryLanguage || 'es'}
            dwellMode={dwellMode}
            dwellDurationMs={dwellDurationMs}
            dwellRestPauseMs={dwellRestPauseMs}
            onQuickRecordVoice={(item) => setQuickRecordTarget(item)}
          />
        </>
        )}
      </div>

      {/* GRAMMAR INFLECTIONS POPUP */}
      <GrammarInflectionsModal
        target={inflectionTarget}
        onClose={() => setInflectionTarget(null)}
        onSelectInflection={handleSelectInflection}
      />

      {/* QUICK-CHAT DRAWER */}
      <QuickChatModal
        isOpen={showQuickChatDrawer}
        onClose={() => setShowQuickChatDrawer(false)}
        onSpeakPhrase={(phraseText) => {
          speak(phraseText);
          playChime('tap');
        }}
      />

      {/* Word & Favorite Phrase Editor Modal */}
      {showWordEditor && (
        <React.Suspense fallback={null}>
          <AACWordEditorModal
            isOpen={showWordEditor}
            onClose={() => {
              setShowWordEditor(false);
              setEditingItem(null);
            }}
            editingItem={editingItem}
            defaultCategory={activeCategory}
            existingItems={aacItems}
            availableFolders={aacFolders}
            onSave={(wordData) => {
              if (editingItem) {
                updateAacItem({
                  ...editingItem,
                  ...wordData,
                  id: editingItem.id,
                  motorIndex: editingItem.motorIndex,
                });
              } else {
                addAacItem(wordData);
              }
              const textToPrewarm = (wordData.speechText || wordData.label || '').trim();
              if (textToPrewarm) {
                prewarmPhrases([textToPrewarm], effectivePersona, settings?.language || 'en');
              }
            }}
            onDelete={(id) => {
              deleteAacItem(id);
            }}
            onImportPack={(pack) => {
              const corePackItems = pack.items.map((it: any) => ({
                ...it,
                category: 'core' as AACCategory,
                isFavorite: true,
              }));
              importAacPack(corePackItems);
              const phrases = pack.items.map((it: any) => it.speechText || it.label).filter(Boolean);
              if (phrases.length > 0) {
                prewarmPhrases(phrases, effectivePersona, settings?.language || 'en');
              }
              setActiveCategory('core');
              setSearchQuery('');
              setGridStage(3);
              try {
                localStorage.setItem(STORAGE_KEYS.GRID_STAGE, '3');
              } catch {}
              setShowWordEditor(false);
              setEditingItem(null);
            }}
          />
        </React.Suspense>
      )}

      {/* Online AAC Symbol & Button Studio Modal */}
      {showSymbolPicker && (
        <React.Suspense fallback={null}>
          <AACSymbolPickerModal
            isOpen={showSymbolPicker}
            onClose={() => setShowSymbolPicker(false)}
            activeCategory={activeCategory === 'all' || activeCategory === 'favorites' ? 'core' : activeCategory}
            existingItems={aacItems}
            availableFolders={aacFolders}
            onSelectSymbol={(sym) => {
              addAacItem({
                label: sym.label,
                speechText: sym.speechText || sym.label,
                photoUrl: sym.photoUrl,
                symbolId: sym.symbolId,
                symbolSource: sym.symbolSource || 'mulberry',
                arasaacId: sym.arasaacId,
                emoji: sym.emoji || '',
                category: sym.category || (activeCategory === 'all' || activeCategory === 'favorites' ? 'core' : activeCategory),
                colorType: sym.colorType || 'noun',
                isFavorite: true,
              });
              const textToPrewarm = (sym.speechText || sym.label || '').trim();
              if (textToPrewarm) {
                prewarmPhrases([textToPrewarm], effectivePersona, settings?.language || 'en');
              }
            }}
            onImportPack={(pack) => {
              const corePackItems = pack.items.map((it: any) => ({
                ...it,
                category: 'core' as AACCategory,
                isFavorite: true,
              }));
              importAacPack(corePackItems);
              const phrases = pack.items.map((it: any) => it.speechText || it.label).filter(Boolean);
              if (phrases.length > 0) {
                prewarmPhrases(phrases, effectivePersona, settings?.language || 'en');
              }
              setActiveCategory('core');
              setSearchQuery('');
              setGridStage(3);
              try {
                localStorage.setItem(STORAGE_KEYS.GRID_STAGE, '3');
              } catch {}
              setShowSymbolPicker(false);
            }}
            onUpgradeAll={upgradeAllAacToClinicalSymbols}
          />
        </React.Suspense>
      )}

      {/* AAC Folder Studio Modal */}
      {showFolderEditor && (
        <AACFolderEditorModal
          isOpen={showFolderEditor}
          onClose={() => {
            setShowFolderEditor(false);
            setEditingFolder(null);
          }}
          editingFolder={editingFolder}
          currentBoard={activeCategory === 'all' || activeCategory === 'favorites' ? 'core' : activeCategory}
          onSave={(folderData, options) => {
            if (editingFolder) {
              updateAacFolder({
                ...editingFolder,
                ...folderData,
                id: editingFolder.id,
                category: editingFolder.category,
              });
            } else {
              const created = addAacFolder(folderData);
              if (options?.addWordsImmediately && created?.category) {
                setActiveCategory(created.category as any);
                setShowSymbolPicker(true);
              }
            }
          }}
          onDelete={(id) => {
            deleteAacFolder(id);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl border-2 border-rose-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {itemToDelete.isFolder ? 'Remove Folder?' : 'Remove Word?'}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Are you sure you want to remove <strong>"{itemToDelete.label}"</strong> from the board?
              </p>
            </div>
            <div className="flex items-center gap-2 justify-center">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (itemToDelete.isFolder) {
                    deleteAacFolder(itemToDelete.id);
                  } else {
                    deleteAacItem(itemToDelete.id);
                  }
                  playChime('tap');
                  setItemToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer shadow-xs"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mulberry Symbols Licensing & Attribution Modal */}
      <MulberryAttributionModal
        isOpen={showAttributionModal}
        onClose={() => setShowAttributionModal(false)}
        onOpenExternalLink={(target) => setParentalGateTarget(target)}
      />

      {/* Live Interactive AAC Coach Marks Walkthrough */}
      <CoachMarksOverlay
        isActive={isCoachMarksActive}
        steps={AAC_COACH_STEPS}
        tourName="BeeYou AAC Voice Guide"
        onComplete={() => setIsCoachMarksActive(false)}
        onSkip={() => setIsCoachMarksActive(false)}
      />

      {/* Full Sentence Inspector Modal */}
      <SentenceInspectorModal
        inspectingSentence={inspectingSentence}
        onClose={() => setInspectingSentence(null)}
        onSpeakSentence={(fav) => {
          const spoken = t(fav.speechText || fav.text);
          if (fav.audioDataUrl) {
            playAudioUrl(fav.audioDataUrl, spoken);
          } else {
            speak(spoken);
          }
          recordSentenceSpoken(fav.text, fav.emoji);
          playChime('speak');
        }}
        onAddToSentenceBar={addToSentence}
        onTogglePin={(id) => {
          togglePinFavoriteSentence(id);
          setInspectingSentence((prev) => prev ? { ...prev, isParentPinned: !prev.isParentPinned } : null);
        }}
        onDeleteSentence={(id) => {
          deleteFavoriteSentence(id);
          setInspectingSentence(null);
        }}
        language={settings.language}
      />

      {/* AAC Guide / How-To Modal */}
      {showAacGuideModal && (
        <React.Suspense fallback={null}>
          <AACGuideModal
            isOpen={showAacGuideModal}
            onClose={() => setShowAacGuideModal(false)}
          />
        </React.Suspense>
      )}

      {/* Word Finder & Motor Path Guide Modal */}
      {showWordFinder && (
        <AACWordFinderModal
          isOpen={showWordFinder}
          onClose={() => setShowWordFinder(false)}
          allItems={aacItems}
          folders={aacFolders}
          onStartGuide={handleStartWordFinderGuide}
          onSpeakWord={(word) => speak(word)}
        />
      )}

      {/* Parental Gate for External Link Protection */}
      {parentalGateTarget && (
        <ParentalGateModal
          isOpen={!!parentalGateTarget}
          onClose={() => setParentalGateTarget(null)}
          onSuccess={() => {
            window.open(parentalGateTarget.url, '_blank', 'noopener,noreferrer');
          }}
          targetUrlTitle={parentalGateTarget.title}
          targetUrl={parentalGateTarget.url}
        />
      )}

      {/* Switch Scanning Controller Bar */}
      <AACSwitchScanBar
        config={scanning.scanConfig}
        isPaused={scanning.isPaused}
        onTogglePause={() => scanning.setIsPaused(!scanning.isPaused)}
        onStep={scanning.handleStep}
        onSelect={scanning.handleSelect}
        onOpenSettings={() => setShowAccessibilityModal(true)}
        focusedLabel={currentScannedLabel}
      />

      {/* AAC Vocabulary Backup & Cross-Device Sync Modal */}
      <AACBackupSyncModal
        isOpen={showBackupModal}
        onClose={() => setShowBackupModal(false)}
      />

      {/* AAC Voice Persona & SmartFlow Settings Modal */}
      <AacVoiceSettingsModal
        isOpen={showVoiceSettingsModal}
        onClose={() => setShowVoiceSettingsModal(false)}
        isSmartFlowVisible={isSmartFlowVisible}
        onToggleSmartFlowVisible={handleToggleSmartFlowVisible}
        isSpotlightEnabled={isSmartFlowSpotlight}
        onToggleSpotlight={handleToggleSmartFlowSpotlight}
        isSmartFlowConjugation={isSmartFlowConjugation}
        onToggleConjugation={handleToggleSmartFlowConjugation}
        isSmartFlowAutoReturn={isSmartFlowAutoReturn}
        onToggleAutoReturn={handleToggleAutoReturn}
      />

      {/* Quick Voice Recording Modal (Option 2) */}
      {quickRecordTarget && (
        <AACQuickRecordModal
          isOpen={!!quickRecordTarget}
          onClose={() => setQuickRecordTarget(null)}
          tileId={quickRecordTarget.id}
          tileLabel={quickRecordTarget.label}
          tileEmoji={quickRecordTarget.emoji}
          initialAudioDataUrl={quickRecordTarget.audioDataUrl}
          initialRecordedBy={quickRecordTarget.audioRecordedBy}
          onSaveVoice={(audioDataUrl, recordedBy) => {
            updateAacItem({
              ...quickRecordTarget,
              audioDataUrl,
              audioRecordedBy: audioDataUrl ? recordedBy : undefined,
              audioRecordedAt: audioDataUrl ? new Date().toISOString() : undefined,
              isCustom: true,
            });
            setQuickRecordTarget(null);
          }}
        />
      )}

      {/* Guided Access / Kiosk Lockdown PIN Modal (Option 3) */}
      <AACKioskModal
        isOpen={isKioskModalOpen}
        onClose={() => setIsKioskModalOpen(false)}
        isCurrentlyLocked={isKioskLocked}
        onUnlockSuccess={() => {
          setIsKioskLocked(false);
          try {
            localStorage.setItem(STORAGE_KEYS.AAC_KIOSK_ENABLED, 'false');
            if (document.fullscreenElement) {
              document.exitFullscreen?.().catch(() => {});
            }
            window.dispatchEvent(new CustomEvent('beeyou_kiosk_lock_change', { detail: { locked: false } }));
          } catch {}
        }}
        onLockConfirm={(pin) => {
          setIsKioskLocked(true);
          try {
            localStorage.setItem(STORAGE_KEYS.AAC_KIOSK_ENABLED, 'true');
            localStorage.setItem(STORAGE_KEYS.AAC_KIOSK_PIN, pin);
            if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
              document.documentElement.requestFullscreen().catch(() => {});
            }
            window.dispatchEvent(new CustomEvent('beeyou_kiosk_lock_change', { detail: { locked: true } }));
          } catch {}
        }}
        currentPin={(() => {
          try {
            return localStorage.getItem(STORAGE_KEYS.AAC_KIOSK_PIN) || settings?.aacKioskPin || '1234';
          } catch {
            return '1234';
          }
        })()}
        onUpdatePin={(newPin) => {
          try {
            localStorage.setItem(STORAGE_KEYS.AAC_KIOSK_PIN, newPin);
          } catch {}
        }}
      />
    </div>
  );
};
