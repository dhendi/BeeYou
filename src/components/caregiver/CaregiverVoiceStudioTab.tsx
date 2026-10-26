import React, { useState, useEffect } from 'react';
import { Crown, Check, Mic, Plus, Play } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AACItem } from '../../types';
import { AACWordEditorModal } from '../AACWordEditorModal';
// Clean minimalist accessible voice studio without redundant decorative icons
import { playChime, playAudioUrl, prewarmCoreAudioVocabulary, stopSpeaking } from '../../utils/audio';
import { isVoicePackLoaded } from '../../services/aacPreloadService';
import { triggerHaptic, setHapticsEnabled } from '../../services/haptics';
import { VOICE_PERSONAS, VoicePersona, getVoicePersonaById, getVoicePersonasForLanguage } from '../../data/voicePersonasData';
import { t } from '../../services/translator';

interface CaregiverVoiceStudioTabProps {
  onShowNotification: (msg: string) => void;
  onStartTour?: () => void;
}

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
    offlineVoices,
    aacItems,
    aacFolders,
    addAacItem,
    updateAacItem,
    deleteAacItem,
  } = useApp();

  const [voiceCategoryFilter, setVoiceCategoryFilter] = useState<'featured' | 'all' | 'free' | 'kids' | 'teens' | 'caring' | 'pro'>('featured');
  const [showAllCatalog, setShowAllCatalog] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [showCustomTileModal, setShowCustomTileModal] = useState(false);
  const [editingCustomItem, setEditingCustomItem] = useState<AACItem | null>(null);
  const recordedVoiceTiles = (aacItems || []).filter((item) => Boolean(item.audioDataUrl));

  const FEATURED_VOICE_IDS = ['system', 'amy', 'ryan', 'lessac', 'danny'];

  useEffect(() => {
    // Eagerly pre-warm audio previews for featured personas for instantaneous audition
    FEATURED_VOICE_IDS.forEach((id) => {
      if (id !== 'system') {
        const audio = new Audio(`/assets/audio/previews/${id}.mp3`);
        audio.preload = 'auto';
      }
    });
    return () => {
      stopSpeaking();
    };
  }, []);

  const activeLanguage = settings.language || 'en';
  const languagePersonas = getVoicePersonasForLanguage(activeLanguage);

  const activePersona = getVoicePersonaById(settings.voicePersona);
  const systemVoiceObj = VOICE_PERSONAS.find((p) => p.id === 'system') || VOICE_PERSONAS[0];
  const effectiveActivePersona = activePersona;

  const handleAudition = async (persona: VoicePersona) => {
    if (playingVoiceId === persona.id) {
      stopSpeaking();
      setPlayingVoiceId(null);
      return;
    }
    stopSpeaking();
    setPlayingVoiceId(persona.id);
    try {
      const textToPreview = persona.category === 'system' ? t(persona.previewText) : persona.previewText;
      await speak(textToPreview, {
        voicePersona: persona.id,
        previewAudio: true,
        force: true,
      });
    } catch {
      onShowNotification(t('Audio preview unavailable.'));
    } finally {
      setPlayingVoiceId(null);
    }
  };

  const handleSelectVoice = (persona: VoicePersona) => {
    stopSpeaking();
    updateSettings({ voicePersona: persona.id });
    if (settings.soundEffects) playChime('star');
    triggerHaptic('light', true);
    onShowNotification(`Voice persona updated to ${persona.name}`);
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
      const p = settings.voicePersona || 'system';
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
            className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <span>{playingVoiceId === effectiveActivePersona.id ? t('Speaking...') : t('Audition Sample')}</span>
          </button>
        </div>
      </div>

      {/* Custom Caregiver & Child Voice Recording Studio (BeeYou Plus) */}
      <div className="rounded-3xl bg-purple-50/80 border-2 border-purple-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <Mic className="w-3 h-3" />
                <span>{t('Custom Caregiver & Child Voice Studio')}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <Crown className="w-3 h-3 fill-amber-500 text-amber-600" />
                <span>{t('BeeYou Plus')}</span>
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
              {t("Record Mom, Dad, or Your Child's Own Voice on Custom AAC Tiles")}
            </h3>
            <p className="text-xs text-slate-600 font-medium max-w-2xl mt-0.5">
              {t('Create custom words with real family photos and record up to 15 seconds of familiar caregiver or child audio for comforting, personalized communication.')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isPremium) {
                triggerUpgrade('Recording custom caregiver or child voices and creating custom AAC tiles is a BeeYou Plus feature! Start your 15-day free trial.');
                return;
              }
              setEditingCustomItem(null);
              setShowCustomTileModal(true);
              playChime('tap');
            }}
            className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer shrink-0 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{t('Record Custom Voice Tile')}</span>
            {!isPremium && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-300 text-amber-950 text-[9px] font-black flex items-center gap-0.5">
                <Crown className="w-2.5 h-2.5 fill-amber-700 text-amber-800" />
                <span>{t('Plus')}</span>
              </span>
            )}
          </button>
        </div>

        {recordedVoiceTiles.length > 0 && (
          <div className="pt-3 border-t border-purple-200/70">
            <div className="text-[11px] font-black uppercase tracking-wider text-purple-900 mb-2">
              {t('Recorded Family Voice Tiles')} ({recordedVoiceTiles.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {recordedVoiceTiles.map((tile) => (
                <div
                  key={tile.id}
                  className="p-3 rounded-2xl bg-white border border-purple-200 flex items-center justify-between gap-2 shadow-2xs"
                >
                  <div className="min-w-0">
                    <div className="font-black text-xs text-slate-900 truncate">{tile.label}</div>
                    <div className="text-[10px] font-bold text-purple-700 truncate">
                      🎙️ {tile.audioRecordedBy || t('Caregiver')}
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
                      className="px-2.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-purple-700" />
                      <span>{t('Play')}</span>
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
                      className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold cursor-pointer"
                    >
                      {t('Edit')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Featured Free Default Voice Card */}
      <div className={`rounded-3xl border-2 p-5 shadow-xs transition-all ${
        (settings.voicePersona || 'system') === 'system'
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
              {t('Default Free Voice (System Native Speech)')}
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
              <span>{playingVoiceId === 'system' ? t('Speaking...') : t('Audition Free Voice')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectVoice(systemVoiceObj)}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs ${
                (settings.voicePersona || 'system') === 'system'
                  ? 'bg-emerald-600 text-white border border-emerald-700'
                  : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border border-emerald-300'
              }`}
            >
              {(settings.voicePersona || 'system') === 'system' ? t('Selected (Default Free)') : t('Use Free Voice')}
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
              { key: 'featured', label: activeLanguage === 'en' ? 'Curated (4 Voices + Free)' : `Voices (${languagePersonas.length})` },
              { key: 'all', label: `All (${languagePersonas.length})` },
              { key: 'free', label: 'Free (Native)' },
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
            const effectiveVoicePersona = settings.voicePersona || 'system';
            const isSelected = effectiveVoicePersona === persona.id;
            const isPlaying = playingVoiceId === persona.id;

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
                            {t('Free Voice')}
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
                    disabled={isPlaying}
                    onClick={() => handleAudition(persona)}
                    className="flex-1 py-1.5 px-2.5 rounded-xl bg-white hover:bg-stone-50 text-slate-800 border border-stone-200 text-xs font-bold transition-all flex items-center justify-center cursor-pointer shadow-2xs disabled:opacity-50"
                  >
                    <span>{isPlaying ? t('Playing...') : t('Audition')}</span>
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
    </div>
  );
};
