import React, { useState, useEffect, useMemo } from 'react';
import { 
  Crown, 
  Check, 
  Mic, 
  Plus, 
  Play, 
  Pause, 
  Trash2, 
  Volume2, 
  Search, 
  Filter, 
  Calendar, 
  Heart, 
  Shield, 
  X,
  RotateCcw,
  ListMusic,
  CheckCircle2,
  SlidersHorizontal,
  ChevronDown,
  LayoutGrid,
  Table,
  Loader2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AACItem, Routine, VisualScheduleStep } from '../../types';
import { AACWordEditorModal } from '../AACWordEditorModal';
import { AACQuickRecordModal } from '../aac/AACQuickRecordModal';
import { RoutineStickerIcon } from '../icons/JournalStickers';
// Clean minimalist accessible voice studio without redundant decorative icons
import { playChime, playAudioUrl, prewarmCoreAudioVocabulary, stopSpeaking } from '../../utils/audio';
import { isVoicePackLoaded } from '../../services/aacPreloadService';
import { subscribeToPiperVoiceProgress, isPiperVoiceReadySync } from '../../services/piperTtsService';
import { triggerHaptic, setHapticsEnabled } from '../../services/haptics';
import { VOICE_PERSONAS, VoicePersona, getVoicePersonaById, getVoicePersonasForLanguage } from '../../data/voicePersonasData';
import { t } from '../../services/translator';

interface CaregiverVoiceStudioTabProps {
  onShowNotification: (msg: string) => void;
  onStartTour?: () => void;
}


interface ClinicalPrompt {
  id: string;
  phrase: string;
  emoji: string;
  category: 'sensory' | 'needs' | 'routines' | 'affirmations';
  categoryLabel: string;
  clinicalNote: string;
}

const CLINICAL_PROMPTS: ClinicalPrompt[] = [
  // Sensory & Regulation
  { id: 'cp-break', phrase: 'I need a break', emoji: 'stop', category: 'sensory', categoryLabel: 'Sensory Safety', clinicalNote: 'De-escalation trigger before sensory overload' },
  { id: 'cp-loud', phrase: 'Too loud', emoji: 'headphones', category: 'sensory', categoryLabel: 'Sensory Safety', clinicalNote: 'Auditory overstimulation signal' },
  { id: 'cp-breath', phrase: 'Take a deep breath', emoji: 'lungs', category: 'sensory', categoryLabel: 'Sensory Safety', clinicalNote: 'Co-regulation breathing prompt with caregiver' },
  { id: 'cp-hug', phrase: 'Need a hug', emoji: 'hug', category: 'sensory', categoryLabel: 'Sensory Safety', clinicalNote: 'Proprioceptive deep pressure comfort' },
  { id: 'cp-space', phrase: 'Quiet retreat space', emoji: 'tent', category: 'sensory', categoryLabel: 'Sensory Safety', clinicalNote: 'Safe retreat pod navigation' },
  
  // Core Wants & Needs
  { id: 'cp-help', phrase: 'Help please', emoji: 'help', category: 'needs', categoryLabel: 'Wants & Needs', clinicalNote: 'Primary functional communicative autonomy goal' },
  { id: 'cp-water', phrase: 'I want water', emoji: 'water', category: 'needs', categoryLabel: 'Wants & Needs', clinicalNote: 'Essential hydration & bodily need' },
  { id: 'cp-snack', phrase: 'Snack please', emoji: 'apple', category: 'needs', categoryLabel: 'Wants & Needs', clinicalNote: 'Hunger regulation & oral sensory' },
  { id: 'cp-potty', phrase: 'Bathroom / Potty', emoji: 'toilet', category: 'needs', categoryLabel: 'Wants & Needs', clinicalNote: 'Interoception & hygiene independence' },
  { id: 'cp-alldone', phrase: 'All done', emoji: 'check', category: 'needs', categoryLabel: 'Wants & Needs', clinicalNote: 'Boundary setting & transition closure' },
  { id: 'cp-more', phrase: 'More please', emoji: 'plus', category: 'needs', categoryLabel: 'Wants & Needs', clinicalNote: 'High-frequency core vocabulary word' },

  // Daily Routine Transitions
  { id: 'cp-morning', phrase: 'Good morning!', emoji: 'sun', category: 'routines', categoryLabel: 'Daily Routines', clinicalNote: 'Warm morning orientation prompt' },
  { id: 'cp-teeth', phrase: 'Time to brush teeth', emoji: 'tooth', category: 'routines', categoryLabel: 'Daily Routines', clinicalNote: 'Oral motor hygiene transition' },
  { id: 'cp-shoes', phrase: 'Put shoes on', emoji: 'shoes', category: 'routines', categoryLabel: 'Daily Routines', clinicalNote: 'Community outing transition' },
  { id: 'cp-backpack', phrase: 'Backpack ready', emoji: 'backpack', category: 'routines', categoryLabel: 'Daily Routines', clinicalNote: 'School preparation independence' },
  { id: 'cp-bedtime', phrase: 'Time for bed, sweet dreams', emoji: 'moon', category: 'routines', categoryLabel: 'Daily Routines', clinicalNote: 'Calming bedtime wind-down' },

  // Affirmations & Co-Regulation
  { id: 'cp-proud', phrase: "I'm so proud of you!", emoji: 'star', category: 'affirmations', categoryLabel: 'Affirmation', clinicalNote: 'Positive neuro-affirming reinforcement' },
  { id: 'cp-safe', phrase: 'You are safe, take your time', emoji: 'heart', category: 'affirmations', categoryLabel: 'Affirmation', clinicalNote: 'Grounding reassurance in high anxiety' },
  { id: 'cp-great', phrase: 'You did it! High five!', emoji: 'celebrate', category: 'affirmations', categoryLabel: 'Affirmation', clinicalNote: 'Celebration of effort and autonomy' },
];

export const CaregiverVoiceStudioTab: React.FC<CaregiverVoiceStudioTabProps> = ({
  onShowNotification,
  onStartTour,
}) => {
  const {
    settings,
    updateSettings,
    speak,
    setShowAccessibilityModal,
    activeTheme,
    isPremium,
    subscription,
    getTrialDaysRemaining,
    triggerUpgrade,
    enabledFeatures,
    updateEnabledFeatures,
    triggerVoicePreload,
    setVoiceLoadingState,
    offlineVoices,
    aacItems,
    aacFolders,
    addAacItem,
    updateAacItem,
    deleteAacItem,
    routines,
    updateRoutine,
  } = useApp();

  const [voiceCategoryFilter, setVoiceCategoryFilter] = useState<'featured' | 'all' | 'free' | 'kids' | 'teens' | 'caring' | 'pro'>('featured');
  const [showAllCatalog, setShowAllCatalog] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [downloadingVoiceStatus, setDownloadingVoiceStatus] = useState<{ voiceId: string; pct: number } | null>(null);
  const [showCustomTileModal, setShowCustomTileModal] = useState(false);
  const [editingCustomItem, setEditingCustomItem] = useState<AACItem | null>(null);
  const recordedVoiceTiles = (aacItems || []).filter((item) => Boolean(item.audioDataUrl));
  const [studioSubTab, setStudioSubTab] = useState<'all' | 'aac' | 'routines' | 'prompts'>('all');
  const [voiceSearchQuery, setVoiceSearchQuery] = useState('');
  const [selectedSpeakerFilter, setSelectedSpeakerFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [quickRecordAacTarget, setQuickRecordAacTarget] = useState<AACItem | null>(null);
  const [quickRecordStepTarget, setQuickRecordStepTarget] = useState<{
    routineId: string;
    routineTitle: string;
    stepId: string;
    stepTitle: string;
    stepEmoji: string;
    audioDataUrl?: string;
    audioRecordedBy?: string;
  } | null>(null);
  const [quickRecordPromptTarget, setQuickRecordPromptTarget] = useState<{
    phrase: string;
    emoji: string;
    category: string;
  } | null>(null);
  const [showRoutineStepPicker, setShowRoutineStepPicker] = useState(false);
  const [activePickerRoutineId, setActivePickerRoutineId] = useState<string | null>(null);

  const recordedRoutineSteps = useMemo(() => {
    const list: Array<{
      routineId: string;
      routineTitle: string;
      routineEmoji: string;
      stepId: string;
      stepTitle: string;
      stepEmoji: string;
      audioDataUrl: string;
      audioRecordedBy?: string;
      audioRecordedAt?: string;
    }> = [];
    (routines || []).forEach((r) => {
      (r.steps || []).forEach((st) => {
        if (st.audioDataUrl) {
          list.push({
            routineId: r.id,
            routineTitle: r.title,
            routineEmoji: r.emoji,
            stepId: st.id,
            stepTitle: st.title,
            stepEmoji: st.emoji,
            audioDataUrl: st.audioDataUrl,
            audioRecordedBy: st.audioRecordedBy,
            audioRecordedAt: st.audioRecordedAt,
          });
        }
      });
    });
    return list;
  }, [routines]);

  const totalRecordedClips = recordedVoiceTiles.length + recordedRoutineSteps.length;

  const totalRecordedBytes = useMemo(() => {
    let bytes = 0;
    recordedVoiceTiles.forEach((t) => { if (t.audioDataUrl) bytes += t.audioDataUrl.length; });
    recordedRoutineSteps.forEach((s) => { if (s.audioDataUrl) bytes += s.audioDataUrl.length; });
    return bytes;
  }, [recordedVoiceTiles, recordedRoutineSteps]);

  const storageEstimateKb = Math.round(totalRecordedBytes / 1024);

  const getPromptStatus = (phrase: string) => {
    const matchAac = (aacItems || []).find(
      (item) => item.audioDataUrl && (
        item.label.toLowerCase() === phrase.toLowerCase() ||
        item.speechText?.toLowerCase() === phrase.toLowerCase()
      )
    );
    if (matchAac && matchAac.audioDataUrl) {
      return { isRecorded: true, speaker: matchAac.audioRecordedBy || 'Caregiver', audioDataUrl: matchAac.audioDataUrl };
    }
    for (const r of (routines || [])) {
      const matchStep = (r.steps || []).find(
        (st) => st.audioDataUrl && st.title.toLowerCase().includes(phrase.toLowerCase())
      );
      if (matchStep && matchStep.audioDataUrl) {
        return { isRecorded: true, speaker: matchStep.audioRecordedBy || 'Caregiver', audioDataUrl: matchStep.audioDataUrl };
      }
    }
    return { isRecorded: false, speaker: null, audioDataUrl: null };
  };

  const recordedPromptsCount = CLINICAL_PROMPTS.filter((p) => getPromptStatus(p.phrase).isRecorded).length;

  const handleDeleteAacVoice = (item: AACItem) => {
    updateAacItem({
      ...item,
      audioDataUrl: undefined,
      audioRecordedBy: undefined,
      audioRecordedAt: undefined,
    });
    playChime('clear');
    onShowNotification(t(`Voice recording removed from "${item.label}".`));
  };

  const handleDeleteRoutineVoice = (routineId: string, stepId: string, stepTitle: string) => {
    const targetRoutine = (routines || []).find((r) => r.id === routineId);
    if (!targetRoutine) return;
    const updatedSteps = targetRoutine.steps.map((st) =>
      st.id === stepId
        ? { ...st, audioDataUrl: undefined, audioRecordedBy: undefined, audioRecordedAt: undefined }
        : st
    );
    updateRoutine({ ...targetRoutine, steps: updatedSteps });
    playChime('clear');
    onShowNotification(t(`Voice recording removed from "${stepTitle}".`));
  };


  const FEATURED_VOICE_IDS = ['system', 'amy', 'ryan', 'lessac'];

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const activeLanguage = settings.language || 'en';
  const languagePersonas = getVoicePersonasForLanguage(activeLanguage);

  const activePersona = getVoicePersonaById(settings.voicePersona || 'amy');
  const systemVoiceObj = VOICE_PERSONAS.find((p) => p.id === 'system') || VOICE_PERSONAS[0];
  const effectiveActivePersona = activePersona;

  const handleAudition = async (persona: VoicePersona) => {
    if (playingVoiceId === persona.id) {
      stopSpeaking();
      setPlayingVoiceId(null);
      setDownloadingVoiceStatus(null);
      return;
    }
    stopSpeaking();

    const targetLang = persona.language && persona.language !== 'all' ? persona.language : (settings.language || 'en');

    // If neural voice is not yet on-device, show the voice loading screen so the user sees download progress
    if (persona.piperVoice && !isPiperVoiceReadySync(persona.id, targetLang)) {
      const textToPreview = persona.category === 'system' ? t(persona.previewText) : persona.previewText;
      setVoiceLoadingState({
        isOpen: true,
        persona: persona.id,
        language: targetLang,
        onReady: () => {
          setPlayingVoiceId(persona.id);
          speak(textToPreview, {
            voicePersona: persona.id,
            lang: targetLang,
            previewAudio: true,
            force: true,
          }).finally(() => {
            setPlayingVoiceId(null);
          });
        },
      });
      return;
    }

    setPlayingVoiceId(persona.id);

    try {
      const textToPreview = persona.category === 'system' ? t(persona.previewText) : persona.previewText;
      await speak(textToPreview, {
        voicePersona: persona.id,
        lang: targetLang,
        previewAudio: true,
        force: true,
      });
    } catch {
      onShowNotification(t('Audio preview unavailable.'));
    } finally {
      setPlayingVoiceId(null);
      setDownloadingVoiceStatus(null);
    }
  };

  const handleSelectVoice = (persona: VoicePersona) => {
    stopSpeaking();
    updateSettings({ voicePersona: persona.id });
    if (settings.soundEffects) playChime('star');
    triggerHaptic('light', true);
    onShowNotification(`Voice persona updated to ${persona.name}`);

    const targetLang = persona.language && persona.language !== 'all' ? persona.language : (settings.language || 'en');
    if (persona.piperVoice && !isPiperVoiceReadySync(persona.id, targetLang)) {
      const introText = persona.category === 'system' ? t(persona.previewText) : persona.previewText;
      setVoiceLoadingState({
        isOpen: true,
        persona: persona.id,
        language: targetLang,
        onReady: () => {
          speak(introText, {
            voicePersona: persona.id,
            lang: targetLang,
            previewAudio: true,
            force: true,
          });
        },
      });
    }
  };

  const filteredPersonas = languagePersonas.filter((p) => {
    if (voiceCategoryFilter === 'featured') {
      if (activeLanguage === 'en') return FEATURED_VOICE_IDS.includes(p.id);
      return true;
    }
    if (voiceCategoryFilter === 'all') {
      if (!showAllCatalog && activeLanguage === 'en') return FEATURED_VOICE_IDS.includes(p.id);
      return true;
    }
    if (voiceCategoryFilter === 'free') return p.category === 'system';
    if (voiceCategoryFilter === 'kids') return p.category === 'kids';
    if (voiceCategoryFilter === 'teens') return p.category === 'teens';
    if (voiceCategoryFilter === 'caring') return p.category === 'caring_women' || p.category === 'caring_men';
    if (voiceCategoryFilter === 'pro') return p.category === 'pro_women' || p.category === 'pro_men';
    return true;
  });

  const isAacActive = enabledFeatures?.aacCommunication !== false && enabledFeatures?.aac !== false;



  const handleToggleAac = () => {
    const next = !isAacActive;
    updateEnabledFeatures({
      aacCommunication: next,
      aac: next,
    });
    try {
      localStorage.setItem('beeyou_aac_enabled', String(next));
    } catch {}
    if (next) {
      const p = settings.voicePersona || 'amy';
      const l = settings.language || 'en';
      if (!isVoicePackLoaded(p, l)) {
        triggerVoicePreload(p, l, true);
      } else {
        prewarmCoreAudioVocabulary(p, l);
      }
      onShowNotification('AAC communication enabled! Speech voices pre-warmed for instant playback.');
    } else {
      onShowNotification('AAC communication turned off. Interface simplified for child device.');
    }
    if (settings.soundEffects) playChime('tap');
    triggerHaptic('light', true);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12 animate-fade-in">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-amber-50 via-orange-50/50 to-amber-100/60 border-2 border-amber-200/80 p-5 sm:p-7 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {t('Voice Studio & Sensory Preferences')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-200/80 text-amber-950 text-xs font-black">
                {VOICE_PERSONAS.length} {t('Personas')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-2xl">
              {t('Personalize your child or dependent\'s speech persona with soft childlike, teenage, maternal caring, and calm professional neural voices. All audio is instantly cached for zero lag and zero extra API cost.')}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => {
                setShowAccessibilityModal(true);
                playChime('tap');
              }}
              className="px-4 py-2.5 rounded-2xl bg-white hover:bg-stone-50 text-amber-950 font-black text-xs sm:text-sm border-2 border-amber-300 shadow-xs active:scale-95 transition-all cursor-pointer"
            >
              <span>{t('Open Full Preferences Modal')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* AAC Feature Master Switch Banner */}
      <div className={`rounded-3xl border-2 p-5 shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        isAacActive
          ? 'bg-emerald-50/70 border-emerald-300 dark:bg-emerald-950/20'
          : 'bg-stone-50 border-stone-300 dark:bg-stone-900/40'
      }`}>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm sm:text-base font-black text-slate-900">
              {t('AAC Speech & Communication Board')}
            </h4>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
              isAacActive ? 'bg-emerald-200 text-emerald-950' : 'bg-stone-200 text-stone-700'
            }`}>
              {isAacActive ? t('Active') : t('Disabled / Hidden')}
            </span>
          </div>
          <p className="text-xs text-stone-600 font-medium mt-0.5">
            {isAacActive
              ? t('Speech communication tiles are visible on the child device. Turn off if not needed to lighten device load.')
              : t('Turned off. Speech tiles and voice pre-loading are removed from child device for lighter, faster operation.')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleAac}
          className={`px-4 py-2.5 rounded-2xl font-black text-xs sm:text-sm transition-all cursor-pointer shadow-xs active:scale-95 shrink-0 flex items-center justify-center gap-2 border ${
            isAacActive
              ? 'bg-white hover:bg-rose-50 text-rose-800 border-rose-300'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
          }`}
        >
          <span>{isAacActive ? t('Turn Off AAC (Simplify Device)') : t('Turn On AAC (Load Voices)')}</span>
        </button>
      </div>

      {/* Free Local Neural Engine Banner */}
      <div className="rounded-3xl bg-emerald-50/70 border-2 border-emerald-200/90 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-950 text-[10px] font-black uppercase tracking-wider">
            {t('On-Device Neural Speech Engine')}
          </span>
          <h4 className="text-sm sm:text-base font-black text-slate-900 mt-1">
            {t('Piper TTS On-Device Neural Voices')}
          </h4>
          <p className="text-xs text-slate-600 font-medium max-w-xl leading-relaxed mt-0.5">
            {t('Runs 100% locally on your device with natural human cadence, seamless sentence prosody, 0ms latency, and zero cloud API fees.')}
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white font-black text-xs shrink-0 shadow-xs">
          {t('100% Free & Offline')}
        </span>
      </div>

      {/* Active Voice Spotlight Banner */}
      <div className="rounded-3xl bg-white border-2 border-amber-300/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-full">
              {t('Current Active Speech Voice')}
            </span>
            <span className="text-xs font-bold text-stone-500 capitalize">
              • {t(effectiveActivePersona.style)}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
            {t(effectiveActivePersona.name)}
          </h3>
          <p className="text-xs text-stone-600 font-medium truncate max-w-md">
            {t(effectiveActivePersona.description)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={playingVoiceId === effectiveActivePersona.id}
            onClick={() => handleAudition(effectiveActivePersona)}
            className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          >
            {downloadingVoiceStatus?.voiceId === effectiveActivePersona.id ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                <span>{t('Downloading...')} {downloadingVoiceStatus.pct}%</span>
              </>
            ) : (
              <span>{playingVoiceId === effectiveActivePersona.id ? t('Speaking...') : t('Audition Sample')}</span>
            )}
          </button>
        </div>
      </div>

      {/* Custom Caregiver & Child Voice Recording Studio (BeeYou Plus) */}
      <div className="rounded-3xl bg-gradient-to-br from-purple-50 via-indigo-50/40 to-purple-100/60 border-2 border-purple-200/90 p-5 sm:p-7 shadow-xs space-y-5">
        {/* Header & Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-2xs">
                <Mic className="w-3 h-3" />
                <span>{t('Caregiver Voice Studio')}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 border border-amber-300">
                <Crown className="w-3 h-3 fill-amber-500 text-amber-600" />
                <span>{t('BeeYou Plus')}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 text-[10px] font-bold">
                {storageEstimateKb} KB {t('Offline Storage')}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              {t("Record Authentic Family Voices for AAC Words & Daily Routines")}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-2xl mt-1 leading-relaxed">
              {t("Personalize your child's communication board and routine steps with familiar voices (Mom, Dad, Child, SLP, Sibling). Autistic and non-speaking children experience significantly greater emotional comfort, lower auditory processing fatigue, and faster response when hearing loved ones.")}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade('Recording custom caregiver or child voices is a BeeYou Plus feature! Start your 15-day free trial.');
                  return;
                }
                setEditingCustomItem(null);
                setShowCustomTileModal(true);
                playChime('tap');
              }}
              className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{t('Add Custom AAC Word')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade('Recording custom routine step voices is a BeeYou Plus feature! Start your 15-day free trial.');
                  return;
                }
                setShowRoutineStepPicker(true);
                playChime('tap');
              }}
              className="px-4 py-2.5 rounded-2xl bg-white hover:bg-stone-50 active:scale-95 text-purple-900 font-black text-xs sm:text-sm shadow-xs border-2 border-purple-300 transition-all cursor-pointer flex items-center gap-2"
            >
              <Calendar className="w-4 h-4 text-purple-600" />
              <span>{t('Voice a Routine Step')}</span>
            </button>
          </div>
        </div>

        {/* Executive Clinical Banners */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 bg-white/90 backdrop-blur-xs rounded-2xl border border-purple-200/80 shadow-2xs">
            <div className="text-[10px] font-black uppercase tracking-wider text-purple-700">{t('Total Voice Clips')}</div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{totalRecordedClips}</div>
            <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{t('Across AAC & schedules')}</div>
          </div>

          <div className="p-3 bg-white/90 backdrop-blur-xs rounded-2xl border border-purple-200/80 shadow-2xs">
            <div className="text-[10px] font-black uppercase tracking-wider text-indigo-700">{t('AAC Words Voiced')}</div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{recordedVoiceTiles.length}</div>
            <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{t('Speaking tiles with voice')}</div>
          </div>

          <div className="p-3 bg-white/90 backdrop-blur-xs rounded-2xl border border-purple-200/80 shadow-2xs">
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700">{t('Routine Steps Voiced')}</div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{recordedRoutineSteps.length}</div>
            <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{t('Daily schedule steps')}</div>
          </div>

          <div className="p-3 bg-white/90 backdrop-blur-xs rounded-2xl border border-purple-200/80 shadow-2xs">
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-700">{t('Clinical Core Words')}</div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              {recordedPromptsCount} <span className="text-xs font-bold text-slate-400">/ {CLINICAL_PROMPTS.length}</span>
            </div>
            <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{t('SLP foundational goals')}</div>
          </div>
        </div>

        {/* Subtab Segmented Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-purple-100/80 rounded-2xl overflow-x-auto">
          <button
            type="button"
            onClick={() => { setStudioSubTab('all'); playChime('tap'); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
              studioSubTab === 'all'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-purple-950 hover:bg-purple-200/60'
            }`}
          >
            {t('All Recordings')} ({totalRecordedClips})
          </button>

          <button
            type="button"
            onClick={() => { setStudioSubTab('aac'); playChime('tap'); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
              studioSubTab === 'aac'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-purple-950 hover:bg-purple-200/60'
            }`}
          >
            {t('AAC Speech Tiles')} ({recordedVoiceTiles.length})
          </button>

          <button
            type="button"
            onClick={() => { setStudioSubTab('routines'); playChime('tap'); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
              studioSubTab === 'routines'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-purple-950 hover:bg-purple-200/60'
            }`}
          >
            {t('Routine Steps')} ({recordedRoutineSteps.length})
          </button>

          <button
            type="button"
            onClick={() => { setStudioSubTab('prompts'); playChime('tap'); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
              studioSubTab === 'prompts'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-purple-950 hover:bg-purple-200/60'
            }`}
          >
            <span>{t('SLP Core Prompts')}</span>
            <span className="px-1.5 py-0.2 rounded-full bg-amber-300 text-amber-950 text-[10px] font-black">
              {recordedPromptsCount}/{CLINICAL_PROMPTS.length}
            </span>
          </button>
        </div>

        {/* Search & Speaker Filter Row (for recorded items) */}
        {studioSubTab !== 'prompts' && totalRecordedClips > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={voiceSearchQuery}
                onChange={(e) => setVoiceSearchQuery(e.target.value)}
                placeholder={t('Search by word, routine, or phrase...')}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-purple-200 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
              {voiceSearchQuery && (
                <button
                  type="button"
                  onClick={() => setVoiceSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-purple-900 flex items-center gap-1 mr-1">
                <Filter className="w-3 h-3 text-purple-600" />
                <span>{t('Speaker')}:</span>
              </span>
              {['all', 'Mom', 'Dad', 'Child', 'SLP', 'Other'].map((spk) => (
                <button
                  key={spk}
                  type="button"
                  onClick={() => { setSelectedSpeakerFilter(spk); playChime('tap'); }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    selectedSpeakerFilter === spk
                      ? 'bg-purple-600 text-white shadow-2xs font-black'
                      : 'bg-white hover:bg-purple-100/70 text-slate-700 border border-purple-200'
                  }`}
                >
                  {spk === 'all' ? t('All') : spk === 'Other' ? t('Other') : spk}
                </button>
              ))}

              <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-purple-200 ml-1">
                <button
                  type="button"
                  onClick={() => { setViewMode('grid'); playChime('tap'); }}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-purple-600 text-white shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title={t('Grid View')}
                  aria-label={t('Grid View')}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => { setViewMode('table'); playChime('tap'); }}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-purple-600 text-white shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title={t('Table View')}
                  aria-label={t('Table View')}
                >
                  <Table className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content Views */}
        {studioSubTab === 'prompts' ? (
          /* SLP & OT Clinical Core Prompts */
          <div className="space-y-4 pt-1">
            <div className="p-4 bg-white/90 rounded-2xl border border-purple-200 text-xs text-slate-600 font-medium leading-relaxed">
              <div className="font-black text-slate-900 text-sm mb-1">
                {t('Speech-Language & OT Foundational Vocabulary')}
              </div>
              <p>
                {t('Clinical research demonstrates that children adopt AAC with higher frequency and communicative intent when core functional words are recorded by trusted primary caregivers. Record these 18 high-impact phrases to give your child an immediate voice in their daily life.')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CLINICAL_PROMPTS.map((prompt) => {
                const status = getPromptStatus(prompt.phrase);
                return (
                  <div
                    key={prompt.id}
                    className={`p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                      status.isRecorded
                        ? 'bg-white border-emerald-300 shadow-2xs'
                        : 'bg-white/80 border-purple-200/80 hover:border-purple-300'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 shadow-2xs p-1.5">
                        <RoutineStickerIcon emoji={prompt.emoji} className="w-full h-full object-contain" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-2 py-0.2 rounded-full">
                            {prompt.categoryLabel}
                          </span>
                          {status.isRecorded && (
                            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.2 rounded-full flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                              <span>{status.speaker || 'Voiced'}</span>
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-black text-slate-900 mt-1 truncate">
                          "{prompt.phrase}"
                        </h4>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5 line-clamp-1">
                          {prompt.clinicalNote}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-center">
                      {status.isRecorded && status.audioDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            void playAudioUrl(status.audioDataUrl!, prompt.phrase);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 text-xs font-black flex items-center gap-1 cursor-pointer transition active:scale-95 shadow-2xs"
                          title={t('Play voice')}
                        >
                          <Play className="w-3.5 h-3.5 fill-purple-700 text-purple-700" />
                          <span className="hidden sm:inline">{t('Play')}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (!isPremium) {
                            triggerUpgrade('Recording custom caregiver voice prompts is a BeeYou Plus feature!');
                            return;
                          }
                          setQuickRecordPromptTarget({
                            phrase: prompt.phrase,
                            emoji: prompt.emoji,
                            category: prompt.category,
                          });
                          playChime('tap');
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer transition active:scale-95 shadow-2xs ${
                          status.isRecorded
                            ? 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                            : 'bg-purple-600 hover:bg-purple-700 text-white'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>{status.isRecorded ? t('Re-Record') : t('Record Voice')}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Recorded Items List (All, AAC, or Routines) */
          <div className="space-y-4 pt-1">
            {/* Routine Steps Section */}
            {(studioSubTab === 'all' || studioSubTab === 'routines') && recordedRoutineSteps.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-black uppercase tracking-wider text-purple-900 flex items-center justify-between">
                  <span>{t('Daily Routine Step Voices')} ({recordedRoutineSteps.length})</span>
                  <button
                    type="button"
                    onClick={() => setShowRoutineStepPicker(true)}
                    className="text-[11px] font-bold text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{t('Voice another step')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {recordedRoutineSteps
                    .filter((item) => {
                      if (voiceSearchQuery) {
                        const q = voiceSearchQuery.toLowerCase();
                        if (!item.stepTitle.toLowerCase().includes(q) && !item.routineTitle.toLowerCase().includes(q)) return false;
                      }
                      if (selectedSpeakerFilter !== 'all') {
                        if (selectedSpeakerFilter === 'Other') {
                          if (['Mom', 'Dad', 'Child', 'SLP'].includes(item.audioRecordedBy || '')) return false;
                        } else if (item.audioRecordedBy !== selectedSpeakerFilter) {
                          return false;
                        }
                      }
                      return true;
                    })
                    .map((item) => (
                      <div
                        key={`${item.routineId}-${item.stepId}`}
                        className="p-3.5 rounded-2xl bg-white border border-purple-200/90 shadow-2xs flex items-center justify-between gap-2 transition hover:shadow-xs"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-wider text-purple-700 flex items-center gap-1 truncate">
                            <RoutineStickerIcon emoji={item.routineEmoji} className="w-3.5 h-3.5 object-contain shrink-0" />
                            <span className="truncate">{item.routineTitle}</span>
                          </div>
                          <div className="font-black text-xs text-slate-900 flex items-center gap-1 mt-0.5 truncate">
                            <RoutineStickerIcon emoji={item.stepEmoji} className="w-3.5 h-3.5 object-contain shrink-0" />
                            <span className="truncate">{item.stepTitle}</span>
                          </div>
                          <div className="text-[10px] font-bold text-slate-500 mt-0.5 truncate">
                            <span className="inline-flex items-center gap-1"><Mic className="w-3 h-3 text-purple-600 inline" /> {item.audioRecordedBy || t('Caregiver')}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              void playAudioUrl(item.audioDataUrl, item.stepTitle);
                            }}
                            className="p-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 cursor-pointer transition active:scale-95 shadow-2xs"
                            title={t('Play')}
                          >
                            <Play className="w-3.5 h-3.5 fill-purple-700 text-purple-700" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setQuickRecordStepTarget(item);
                              playChime('tap');
                            }}
                            className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer transition active:scale-95"
                            title={t('Re-record')}
                          >
                            <Mic className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleDeleteRoutineVoice(item.routineId, item.stepId, item.stepTitle);
                            }}
                            className="p-2 rounded-xl hover:bg-rose-100 text-slate-400 hover:text-rose-600 cursor-pointer transition active:scale-95"
                            title={t('Delete recording')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* AAC Word Tiles Section */}
            {(studioSubTab === 'all' || studioSubTab === 'aac') && (
              <div className="space-y-2">
                <div className="text-xs font-black uppercase tracking-wider text-purple-900 flex items-center justify-between">
                  <span>{t('AAC Speaking Tile Voices')} ({recordedVoiceTiles.length})</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPremium) {
                        triggerUpgrade('Creating custom AAC voice tiles is a BeeYou Plus feature!');
                        return;
                      }
                      setEditingCustomItem(null);
                      setShowCustomTileModal(true);
                      playChime('tap');
                    }}
                    className="text-[11px] font-bold text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{t('Add custom word')}</span>
                  </button>
                </div>

                {recordedVoiceTiles.length === 0 ? (
                  <div className="p-6 bg-white/70 rounded-2xl border-2 border-dashed border-purple-200 text-center space-y-2">
                    <p className="text-xs text-slate-600 font-medium">
                      {t('No custom AAC tiles with voice recordings yet. You can voice existing words in the SLP Core Prompts tab, or add a custom word with family photos.')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setStudioSubTab('prompts')}
                      className="px-3.5 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-black cursor-pointer shadow-2xs hover:bg-purple-700"
                    >
                      {t('View SLP Core Prompts')}
                    </button>
                  </div>
                ) : viewMode === 'table' ? (
                  <div className="overflow-x-auto rounded-2xl border border-purple-200 bg-white shadow-2xs">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-purple-50/70 border-b border-purple-100 text-purple-900 font-black uppercase text-[10px] tracking-wider">
                          <th className="py-2.5 px-3">{t('Tile Word')}</th>
                          <th className="py-2.5 px-3">{t('Speaker')}</th>
                          <th className="py-2.5 px-3 text-right">{t('Actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-100/60 font-semibold text-slate-800">
                        {recordedVoiceTiles
                          .filter((tile) => {
                            if (voiceSearchQuery) {
                              const q = voiceSearchQuery.toLowerCase();
                              if (!tile.label.toLowerCase().includes(q) && !(tile.speechText || '').toLowerCase().includes(q)) return false;
                            }
                            if (selectedSpeakerFilter !== 'all') {
                              if (selectedSpeakerFilter === 'Other') {
                                if (['Mom', 'Dad', 'Child', 'SLP'].includes(tile.audioRecordedBy || '')) return false;
                              } else if (tile.audioRecordedBy !== selectedSpeakerFilter) {
                                return false;
                              }
                            }
                            return true;
                          })
                          .map((tile) => (
                            <tr key={tile.id} className="hover:bg-purple-50/40 transition-colors">
                              <td className="py-2 px-3">
                                <div className="flex items-center gap-2">
                                  <RoutineStickerIcon emoji={tile.emoji || 'message'} className="w-4 h-4 object-contain shrink-0" />
                                  <span className="font-black text-slate-900">{tile.label}</span>
                                </div>
                              </td>
                              <td className="py-2 px-3">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-full">
                                  <Mic className="w-2.5 h-2.5 text-purple-600" />
                                  <span>{tile.audioRecordedBy || t('Caregiver')}</span>
                                </span>
                              </td>
                              <td className="py-2 px-3 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (tile.audioDataUrl) {
                                        void playAudioUrl(tile.audioDataUrl, tile.speechText || tile.label);
                                      }
                                    }}
                                    className="p-1.5 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-900 cursor-pointer"
                                    title={t('Play')}
                                  >
                                    <Play className="w-3.5 h-3.5 fill-purple-700 text-purple-700" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!isPremium) {
                                        triggerUpgrade('Re-recording custom voice tiles is a BeeYou Plus feature!');
                                        return;
                                      }
                                      setQuickRecordAacTarget(tile);
                                      playChime('tap');
                                    }}
                                    className="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 cursor-pointer"
                                    title={t('Re-Record Voice')}
                                  >
                                    <Mic className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!isPremium) {
                                        triggerUpgrade('Editing custom voice tiles is a BeeYou Plus feature!');
                                        return;
                                      }
                                      setEditingCustomItem(tile);
                                      setShowCustomTileModal(true);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold cursor-pointer"
                                  >
                                    {t('Edit')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAacVoice(tile)}
                                    className="p-1.5 rounded-lg hover:bg-rose-100 text-slate-400 hover:text-rose-600 cursor-pointer"
                                    title={t('Delete recording')}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {recordedVoiceTiles
                      .filter((tile) => {
                        if (voiceSearchQuery) {
                          const q = voiceSearchQuery.toLowerCase();
                          if (!tile.label.toLowerCase().includes(q) && !(tile.speechText || '').toLowerCase().includes(q)) return false;
                        }
                        if (selectedSpeakerFilter !== 'all') {
                          if (selectedSpeakerFilter === 'Other') {
                            if (['Mom', 'Dad', 'Child', 'SLP'].includes(tile.audioRecordedBy || '')) return false;
                          } else if (tile.audioRecordedBy !== selectedSpeakerFilter) {
                            return false;
                          }
                        }
                        return true;
                      })
                      .map((tile) => (
                        <div
                          key={tile.id}
                          className="p-3.5 rounded-2xl bg-white border border-purple-200/90 shadow-2xs flex items-center justify-between gap-2 transition hover:shadow-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-black text-xs text-slate-900 flex items-center gap-1.5 truncate">
                              <RoutineStickerIcon emoji={tile.emoji || 'message'} className="w-4 h-4 object-contain shrink-0" />
                              <span className="truncate">{tile.label}</span>
                            </div>
                            <div className="text-[10px] font-bold text-purple-700 mt-0.5 truncate">
                              <span className="inline-flex items-center gap-1"><Mic className="w-3 h-3 text-purple-600 inline" /> {tile.audioRecordedBy || t('Caregiver')}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (tile.audioDataUrl) {
                                  void playAudioUrl(tile.audioDataUrl, tile.speechText || tile.label);
                                }
                              }}
                              className="p-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 cursor-pointer transition active:scale-95 shadow-2xs"
                              title={t('Play')}
                            >
                              <Play className="w-3.5 h-3.5 fill-purple-700 text-purple-700" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (!isPremium) {
                                  triggerUpgrade('Re-recording custom voice tiles is a BeeYou Plus feature!');
                                  return;
                                }
                                setQuickRecordAacTarget(tile);
                                playChime('tap');
                              }}
                              className="p-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 cursor-pointer transition active:scale-95"
                              title={t('Re-Record Voice')}
                            >
                              <Mic className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (!isPremium) {
                                  triggerUpgrade('Editing custom voice tiles is a BeeYou Plus feature!');
                                  return;
                                }
                                setEditingCustomItem(tile);
                                setShowCustomTileModal(true);
                              }}
                              className="px-2 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold cursor-pointer"
                            >
                              {t('Edit')}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteAacVoice(tile)}
                              className="p-2 rounded-xl hover:bg-rose-100 text-slate-400 hover:text-rose-600 cursor-pointer transition active:scale-95"
                              title={t('Delete recording')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Featured Free Default Voice Card */}
      <div className={`rounded-3xl border-2 p-5 shadow-xs transition-all ${
        settings.voicePersona === 'system'
          ? 'bg-emerald-50/90 border-emerald-400 shadow-xs'
          : 'bg-white border-emerald-300 hover:border-emerald-400'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-950 text-xs font-black">
                {t('100% Free • Zero API Credits • Offline')}
              </span>
              {(settings.voicePersona || 'system') === 'system' && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-black">
                  {t('Active Default Voice')}
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">
              {t('Default Native Voice (System Speech)')}
            </h3>
            <p className="text-xs text-stone-600 font-medium">
              {t('Uses your phone, tablet, or computer\'s built-in speech engine with 0ms delay, full offline reliability, and zero credit usage.')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={playingVoiceId === 'system'}
              onClick={() => handleAudition(systemVoiceObj)}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 text-slate-800 border border-stone-200 text-xs font-bold transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            >
              <span>{playingVoiceId === 'system' ? t('Speaking...') : t('Audition Native Voice')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectVoice(systemVoiceObj)}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs ${
                settings.voicePersona === 'system'
                  ? 'bg-emerald-600 text-white border border-emerald-700'
                  : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border border-emerald-300'
              }`}
            >
              {settings.voicePersona === 'system' ? t('Selected (Default Native)') : t('Use Native Voice')}
            </button>
          </div>
        </div>

        {/* On-Device Installed Voices Sub-Selector */}
        {offlineVoices && offlineVoices.length > 0 && (
          <div className="mt-4 pt-4 border-t border-emerald-200/80 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-1">
              <span className="text-xs font-black text-slate-800">
                {t('Choose Installed Device Voice')}:
              </span>
              <span className="text-[11px] font-semibold text-emerald-800">
                {`${offlineVoices.length} ${t('voices available on device')}`}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
              {offlineVoices.map((v, index) => {
                const isDefaultVoice = index === 0;
                const isVoiceSelected =
                  settings.selectedVoiceURI === v.voiceURI ||
                  settings.selectedVoiceURI === v.name ||
                  (!settings.selectedVoiceURI && isDefaultVoice);

                return (
                  <div
                    key={v.voiceURI}
                    onClick={() => {
                      updateSettings({ voicePersona: 'system', selectedVoiceURI: v.voiceURI });
                      triggerHaptic('light', true);
                      onShowNotification(`Selected on-device voice: ${v.name}`);
                    }}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between gap-2 ${
                      isVoiceSelected
                        ? 'bg-emerald-100/90 border-emerald-500 font-bold text-emerald-950 shadow-2xs'
                        : 'bg-white hover:bg-stone-50 border-stone-200 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold truncate">{v.name}</span>
                        {isDefaultVoice && (
                          <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-950 text-[9px] font-black shrink-0">
                            {t('Free Default')}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-stone-500 truncate">{v.lang}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speak('Hello! This is an on-device system voice.', {
                            voiceURI: v.voiceURI,
                            voicePersona: 'system',
                            previewAudio: true,
                            force: true,
                          });
                        }}
                        className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold cursor-pointer"
                      >
                        {t('Test')}
                      </button>
                      {isVoiceSelected && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 20 Neural Voices Grid Section */}
      <div className="rounded-3xl bg-white border-2 border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              {t('All Voices & Neural Personas')}
            </h3>
            <p className="text-xs text-stone-500 font-medium">
              {t('Choose between the built-in system voice or Piper on-device neural voices for natural, fluid sentences.')}
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { key: 'featured', label: activeLanguage === 'en' ? 'Curated (4 Voices + Native)' : `Voices (${languagePersonas.length})` },
              { key: 'all', label: `All (${languagePersonas.length})` },
              { key: 'free', label: 'Native' },
              { key: 'kids', label: 'Kids' },
              { key: 'teens', label: 'Teens' },
              { key: 'caring', label: 'Caring' },
              { key: 'pro', label: 'Professional' },
            ].map((cat) => {
              const isSelected = voiceCategoryFilter === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setVoiceCategoryFilter(cat.key as any);
                    playChime('tap');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                    isSelected
                      ? 'bg-amber-500 border-amber-600 text-white shadow-xs'
                      : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {t(cat.label)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Personas Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {filteredPersonas.map((persona) => {
            const effectiveVoicePersona = settings.voicePersona || 'amy';
            const isSelected = effectiveVoicePersona === persona.id;
            const isPlaying = playingVoiceId === persona.id;
            const isDownloading = downloadingVoiceStatus?.voiceId === persona.id;

            return (
              <div
                key={persona.id}
                className={`p-4 rounded-2xl border-2 flex flex-col justify-between transition-all relative ${
                  isSelected
                    ? 'border-amber-400 bg-amber-50/60 shadow-xs'
                    : 'border-stone-200/90 bg-stone-50/40 hover:bg-white hover:border-amber-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-black text-sm text-slate-900 truncate">
                          {t(persona.name)}
                        </h4>
                        {persona.category === 'system' && (
                          <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 border border-emerald-300 text-[10px] font-black text-emerald-950 shrink-0">
                            {t('Native Voice')}
                          </span>
                        )}
                        {(persona.id === 'amy' || persona.tagline.includes('Recommended')) && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-black text-amber-900 shrink-0">
                            {t('Recommended')}
                          </span>
                        )}
                        {persona.piperVoice && (
                          <span className="px-1.5 py-0.2 rounded-full bg-blue-50 border border-blue-200 text-[10px] font-bold text-blue-900 shrink-0">
                            {t('On-Device')}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-stone-500 block truncate mt-0.5">
                        {t(persona.style)}
                      </span>
                    </div>

                    {isSelected && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black shrink-0 shadow-2xs">
                        {t('Active')}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-stone-600 font-medium leading-relaxed mb-3">
                    {t(persona.description)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-stone-200/60">
                  <button
                    type="button"
                    disabled={isPlaying || isDownloading}
                    onClick={() => handleAudition(persona)}
                    className="flex-1 py-1.5 px-2.5 rounded-xl bg-white hover:bg-stone-50 text-slate-800 border border-stone-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                  >
                    {isDownloading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                        <span>{t('Downloading...')} {downloadingVoiceStatus.pct}%</span>
                      </>
                    ) : (
                      <span>{isPlaying ? t('Playing...') : t('Audition')}</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectVoice(persona)}
                    className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs ${
                      isSelected
                        ? 'bg-amber-500 text-white border border-amber-600'
                        : 'bg-stone-100 hover:bg-amber-100 text-stone-700 hover:text-amber-950 border border-stone-200'
                    }`}
                  >
                    {isSelected ? t('Selected') : t('Use Voice')}
                  </button>
                </div>
              </div>
            );
          })}

          {!showAllCatalog && (voiceCategoryFilter === 'featured' || voiceCategoryFilter === 'all') && (
            <div className="col-span-full pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAllCatalog(true);
                  setVoiceCategoryFilter('all');
                  playChime('tap');
                }}
                className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/70 hover:bg-amber-100/70 text-amber-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
              >
                <span>{t(`Show All ${VOICE_PERSONAS.length} Voices (Kids, Teens, Narrators & Multilingual)`)}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Speech Pacing & Fine-Tuning */}
      <div className="rounded-3xl bg-white border-2 border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-base sm:text-lg font-black text-slate-900">
            {t('Speech Rate & Sensory Comfort')}
          </h3>
          <p className="text-xs text-stone-500 font-medium">
            {t('Fine-tune voice pacing and pitch for clear sensory comprehension and comfort.')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Voice Speed Slider */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/90 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-800">
                {t('Speech Rate (Speed)')}
              </label>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-stone-200 text-amber-800">
                {(settings.voiceRate || 1.0).toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.6"
              step="0.05"
              value={settings.voiceRate || 1.0}
              onChange={(e) => updateSettings({ voiceRate: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-bold text-stone-400">
              <span>0.7x ({t('Calm & Slow')})</span>
              <span>1.0x ({t('Standard')})</span>
              <span>1.3x ({t('Youthful')})</span>
              <span>1.6x ({t('Fast')})</span>
            </div>
          </div>

          {/* Voice Pitch Slider */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/90 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-800">
                {t('Voice Tone (Pitch)')}
              </label>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-stone-200 text-amber-800">
                {(settings.voicePitch || 1.0).toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.3"
              step="0.05"
              value={settings.voicePitch || 1.0}
              onChange={(e) => updateSettings({ voicePitch: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-bold text-stone-400">
              <span>0.7x ({t('Deeper')})</span>
              <span>1.0x ({t('Standard')})</span>
              <span>1.3x ({t('Higher / Child')})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sensory & Tactile Accessibility Quick Toggles */}
      <div className="rounded-3xl bg-white border-2 border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-base sm:text-lg font-black text-slate-900">
            {t('Sensory & Accessibility Controls')}
          </h3>
          <p className="text-xs text-stone-500 font-medium">
            {t('Adjust tactile feedback, visual clarity, and audio chimes for neurodivergent sensory balance.')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {/* Sound Effects & Chimes */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/90 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-xs text-slate-900">
                {t('Sound Effects & Chimes')}
              </h4>
              <p className="text-[11px] text-stone-500 font-medium">
                {t('Soft feedback on taps & stars')}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.soundEffects}
                onChange={(e) => updateSettings({ soundEffects: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          {/* Gentle Tactile Haptics */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/90 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-xs text-slate-900">
                {t('Tactile Vibration (Haptics)')}
              </h4>
              <p className="text-[11px] text-stone-500 font-medium">
                {t('Gentle buzz on touch & buttons')}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.hapticsEnabled ?? false}
                onChange={(e) => {
                  const en = e.target.checked;
                  updateSettings({ hapticsEnabled: en });
                  setHapticsEnabled(en);
                  if (en) triggerHaptic('light', true);
                }}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          {/* Spoken Announcements */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/90 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-xs text-slate-900">
                {t('Spoken Announcements')}
              </h4>
              <p className="text-[11px] text-stone-500 font-medium">
                {t('Read routine steps aloud')}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.spokenAnnouncements ?? false}
                onChange={(e) => updateSettings({ spokenAnnouncements: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          {/* Auto-Speak Tapped AAC Words */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/90 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-xs text-slate-900">
                {t('Auto-Speak AAC Words')}
              </h4>
              <p className="text-[11px] text-stone-500 font-medium">
                {t('Instant speech on word card tap')}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.autoSpeakSentence}
                onChange={(e) => updateSettings({ autoSpeakSentence: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          {/* High Contrast Mode */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/90 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-xs text-slate-900">
                {t('High Contrast Text')}
              </h4>
              <p className="text-[11px] text-stone-500 font-medium">
                {t('Sharp borders & distinct outlines')}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.highContrast}
                onChange={(e) => updateSettings({ highContrast: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          {/* Dyslexia-Friendly Typography */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/90 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-xs text-slate-900">
                {t('Dyslexia-Friendly Font')}
              </h4>
              <p className="text-[11px] text-stone-500 font-medium">
                {t('Weighted bottoms to prevent flips')}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.dyslexiaFont || false}
                onChange={(e) => updateSettings({ dyslexiaFont: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>
        </div>
      </div>

      {showCustomTileModal && (
        <AACWordEditorModal
          isOpen={showCustomTileModal}
          onClose={() => {
            setShowCustomTileModal(false);
            setEditingCustomItem(null);
          }}
          editingItem={editingCustomItem}
          existingItems={aacItems}
          availableFolders={aacFolders}
          onSave={(wordData) => {
            if (editingCustomItem) {
              updateAacItem({
                ...editingCustomItem,
                ...wordData,
                id: editingCustomItem.id,
                motorIndex: editingCustomItem.motorIndex,
              });
              onShowNotification(t('Custom voice tile updated!'));
            } else {
              addAacItem(wordData);
              onShowNotification(t('Custom voice tile saved to AAC board!'));
            }
          }}
          onDelete={(id) => {
            deleteAacItem(id);
            onShowNotification(t('Custom tile removed.'));
          }}
        />
      )}

      {/* Routine Step Quick Voice Recorder */}
      {quickRecordStepTarget && (
        <AACQuickRecordModal
          isOpen={true}
          onClose={() => setQuickRecordStepTarget(null)}
          tileId={quickRecordStepTarget.stepId}
          tileLabel={quickRecordStepTarget.stepTitle}
          tileEmoji={quickRecordStepTarget.stepEmoji}
          initialAudioDataUrl={quickRecordStepTarget.audioDataUrl}
          initialRecordedBy={quickRecordStepTarget.audioRecordedBy}
          subtitle={`${quickRecordStepTarget.routineTitle} • Step`}
          onSaveVoice={(audioDataUrl, recordedBy) => {
            const targetRoutine = (routines || []).find((r) => r.id === quickRecordStepTarget.routineId);
            if (targetRoutine) {
              const updatedSteps = targetRoutine.steps.map((st) =>
                st.id === quickRecordStepTarget.stepId
                  ? {
                      ...st,
                      audioDataUrl,
                      audioRecordedBy: audioDataUrl ? recordedBy : undefined,
                      audioRecordedAt: audioDataUrl ? new Date().toISOString() : undefined,
                    }
                  : st
              );
              updateRoutine({ ...targetRoutine, steps: updatedSteps });
              setQuickRecordStepTarget(null);
              playChime('complete');
              onShowNotification(t(`Saved voice for step "${quickRecordStepTarget.stepTitle}" (${recordedBy || 'Caregiver'})`));
            }
          }}
        />
      )}

      {/* Clinical Priority Prompt Quick Voice Recorder */}
      {quickRecordPromptTarget && (
        <AACQuickRecordModal
          isOpen={true}
          onClose={() => setQuickRecordPromptTarget(null)}
          tileId={quickRecordPromptTarget.phrase}
          tileLabel={quickRecordPromptTarget.phrase}
          tileEmoji={quickRecordPromptTarget.emoji}
          initialAudioDataUrl={getPromptStatus(quickRecordPromptTarget.phrase).audioDataUrl || undefined}
          initialRecordedBy={getPromptStatus(quickRecordPromptTarget.phrase).speaker || 'Mom'}
          subtitle={`SLP Core Vocabulary • ${quickRecordPromptTarget.category}`}
          onSaveVoice={(audioDataUrl, recordedBy) => {
            if (audioDataUrl) {
              const existing = (aacItems || []).find(
                (i) => i.label.toLowerCase() === quickRecordPromptTarget.phrase.toLowerCase() ||
                       i.speechText?.toLowerCase() === quickRecordPromptTarget.phrase.toLowerCase()
              );
              if (existing) {
                updateAacItem({
                  ...existing,
                  audioDataUrl,
                  audioRecordedBy: recordedBy,
                  audioRecordedAt: new Date().toISOString(),
                  isCustom: true,
                });
              } else {
                addAacItem({
                  label: quickRecordPromptTarget.phrase,
                  speechText: quickRecordPromptTarget.phrase,
                  emoji: quickRecordPromptTarget.emoji,
                  category: 'core',
                  isCore: true,
                  audioDataUrl,
                  audioRecordedBy: recordedBy,
                  audioRecordedAt: new Date().toISOString(),
                  isCustom: true,
                });
              }
              setQuickRecordPromptTarget(null);
              playChime('complete');
              onShowNotification(t(`Recorded voice for "${quickRecordPromptTarget.phrase}" (${recordedBy || 'Caregiver'})`));
            } else {
              setQuickRecordPromptTarget(null);
            }
          }}
        />
      )}

      {/* AAC Tile Quick Voice Recorder */}
      {quickRecordAacTarget && (
        <AACQuickRecordModal
          isOpen={true}
          onClose={() => setQuickRecordAacTarget(null)}
          tileId={quickRecordAacTarget.id}
          tileLabel={quickRecordAacTarget.label}
          tileEmoji={quickRecordAacTarget.emoji || 'message'}
          initialAudioDataUrl={quickRecordAacTarget.audioDataUrl}
          initialRecordedBy={quickRecordAacTarget.audioRecordedBy || 'Mom'}
          subtitle={`AAC Vocabulary Tile • ${quickRecordAacTarget.category || 'Word'}`}
          onSaveVoice={(audioDataUrl, recordedBy) => {
            if (audioDataUrl) {
              updateAacItem({
                ...quickRecordAacTarget,
                audioDataUrl,
                audioRecordedBy: recordedBy,
                audioRecordedAt: new Date().toISOString(),
                isCustom: true,
              });
              setQuickRecordAacTarget(null);
              playChime('complete');
              onShowNotification(t(`Recorded voice for "${quickRecordAacTarget.label}" (${recordedBy || 'Caregiver'})`));
            } else {
              setQuickRecordAacTarget(null);
            }
          }}
        />
      )}

      {/* Routine Step Selector Modal */}
      {showRoutineStepPicker && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border-2 border-purple-200 overflow-hidden flex flex-col max-h-[85vh]"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight leading-tight">
                    {t('Select Routine Step to Voice')}
                  </h3>
                  <p className="text-xs text-purple-200 font-medium">
                    {t('Choose a routine and attach your comforting voice to its steps')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRoutineStepPicker(false)}
                className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Routine Selector Tabs */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  {t('Choose Routine')}:
                </label>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {(routines || []).map((r, idx) => {
                    const isSelected = activePickerRoutineId ? activePickerRoutineId === r.id : idx === 0;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setActivePickerRoutineId(r.id);
                          playChime('tap');
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-purple-600 text-white font-black shadow-xs'
                            : 'bg-stone-100 hover:bg-stone-200 text-slate-700'
                        }`}
                      >
                        <span>{r.emoji}</span>
                        <span>{r.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Steps in Selected Routine */}
              {(() => {
                const selectedRoutine = (routines || []).find((r, idx) =>
                  activePickerRoutineId ? r.id === activePickerRoutineId : idx === 0
                );
                if (!selectedRoutine || !selectedRoutine.steps || selectedRoutine.steps.length === 0) {
                  return (
                    <div className="p-6 bg-stone-50 rounded-2xl text-center text-xs text-slate-500 font-medium">
                      {t('This routine has no steps yet. Customize it in the Schedules tab.')}
                    </div>
                  );
                }

                return (
                  <div className="space-y-2">
                    <div className="text-[11px] font-black uppercase tracking-wider text-purple-900">
                      {selectedRoutine.title} {t('Steps')} ({selectedRoutine.steps.length})
                    </div>

                    <div className="space-y-2">
                      {selectedRoutine.steps.map((st, stepIdx) => (
                        <div
                          key={st.id}
                          className="p-3 bg-stone-50 rounded-2xl border border-stone-200 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-xs font-black text-slate-700 shrink-0">
                              {stepIdx + 1}
                            </span>
                            <div className="text-xl shrink-0">{st.emoji}</div>
                            <div className="min-w-0">
                              <h5 className="text-xs font-black text-slate-900 truncate">
                                {st.title}
                              </h5>
                              <div className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
                                {st.audioDataUrl ? (
                                  <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    <span>{t('Voice recorded')} ({st.audioRecordedBy || 'Caregiver'})</span>
                                  </span>
                                ) : (
                                  <span>{t('No custom voice yet (uses neural TTS)')}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {st.audioDataUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  void playAudioUrl(st.audioDataUrl!, st.title);
                                }}
                                className="p-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 cursor-pointer shadow-2xs"
                                title={t('Play')}
                              >
                                <Play className="w-3.5 h-3.5 fill-purple-700 text-purple-700" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setQuickRecordStepTarget({
                                  routineId: selectedRoutine.id,
                                  routineTitle: selectedRoutine.title,
                                  stepId: st.id,
                                  stepTitle: st.title,
                                  stepEmoji: st.emoji,
                                  audioDataUrl: st.audioDataUrl,
                                  audioRecordedBy: st.audioRecordedBy,
                                });
                                setShowRoutineStepPicker(false);
                                playChime('tap');
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer transition active:scale-95 shadow-2xs ${
                                st.audioDataUrl
                                  ? 'bg-stone-200 hover:bg-stone-300 text-slate-700'
                                  : 'bg-purple-600 hover:bg-purple-700 text-white'
                              }`}
                            >
                              <Mic className="w-3.5 h-3.5" />
                              <span>{st.audioDataUrl ? t('Re-Record') : t('Record Voice')}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
