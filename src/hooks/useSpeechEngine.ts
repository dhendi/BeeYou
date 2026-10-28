import { useState, useEffect } from 'react';
import { AppSettings } from '../types';
import {
  speakText,
  playChime,
  stopSpeaking as haltSpeaking,
  subscribeToSpeechState,
  subscribeToSpeechPreparing,
  subscribeToVoiceUpdates,
  getOfflineCapableVoices,
  prewarmCoreAudioVocabulary,
} from '../utils/audio';
import { t, setLanguage, getLanguage, translateDynamic } from '../services/translator';
import { getVoicePersonaById, getDefaultVoicePersonaForLanguage } from '../data/voicePersonasData';
import { preloadPiperVoice } from '../services/piperTtsService';
import { applyPronunciationOverrides } from '../utils/pronunciationOverrides';

interface UseSpeechEngineProps {
  settings: AppSettings;
  isPremium?: boolean;
  onLanguageChanged?: () => void;
}

export function useSpeechEngine({ settings, isPremium, onLanguageChanged }: UseSpeechEngineProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPreparingSpeech, setIsPreparingSpeech] = useState(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [offlineVoices, setOfflineVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const unsubSpeech = subscribeToSpeechState((speaking, text) => {
      setIsSpeaking(speaking);
      setSpeakingText(text);
    });

    const unsubPreparing = subscribeToSpeechPreparing((preparing) => {
      setIsPreparingSpeech(preparing);
    });

    const unsubVoices = subscribeToVoiceUpdates(() => {
      setOfflineVoices(getOfflineCapableVoices(settings.language));
    });

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    setOfflineVoices(getOfflineCapableVoices(settings.language));
    setLanguage(settings.language || 'en').then(() => {
      if (onLanguageChanged) onLanguageChanged();
    });

    return () => {
      unsubSpeech();
      unsubPreparing();
      unsubVoices();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [settings.language]);

  useEffect(() => {
    const aacActive = settings.features?.aacCommunication !== false && settings.features?.aac !== false;
    if (!aacActive) return;

    const persona = settings.voicePersona || 'system';
    const effectivePersona = persona === 'system' ? (getDefaultVoicePersonaForLanguage(settings.language || 'en') || 'amy') : persona;
    preloadPiperVoice(effectivePersona, settings.language || 'en').catch(() => {});
    prewarmCoreAudioVocabulary(effectivePersona, settings.language || 'en');
  }, [settings.voicePersona, settings.language, settings.features?.aacCommunication, settings.features?.aac]);

  const speak = async (
    text: string,
    options?: {
      force?: boolean;
      voicePersona?: string;
      previewAudio?: boolean;
      voiceURI?: string;
      sentenceWords?: string[];
      gestureTime?: number;
      lang?: string;
      rate?: number;
      pitch?: number;
    }
  ) => {
    const personaToUse = options?.voicePersona || settings.voicePersona || 'system';
    const personaObj = getVoicePersonaById(personaToUse);
    const personaLang = (personaObj.language && personaObj.language !== 'all') ? personaObj.language : undefined;
    const currentActiveLang = options?.lang || (options?.previewAudio && personaLang
      ? personaLang
      : ((settings.language && settings.language !== 'en') ? settings.language : (getLanguage() || settings.language || 'en')));

    let spoken = text;
    if (!options?.previewAudio) {
      spoken = t(text);
      // Asynchronously pre-fetch dynamic translation for future turns without breaking transient user activation
      if (currentActiveLang && currentActiveLang !== 'en' && spoken === text && text.trim().length > 0) {
        translateDynamic(text).catch(() => {});
      }
    }

    // Apply phonetic pronunciation dictionary overrides
    const pronunciationProcessed = applyPronunciationOverrides(spoken, settings.pronunciationOverrides);

    await speakText(pronunciationProcessed, {
      rate: options?.rate ?? settings.voiceRate,
      pitch: options?.pitch ?? settings.voicePitch,
      voiceURI: options?.voiceURI || (personaToUse === 'system' ? (settings.selectedVoiceURI || undefined) : undefined),
      voicePersona: personaToUse,
      lang: currentActiveLang,
      force: options?.force,
      previewAudio: options?.previewAudio,
      sentenceWords: (currentActiveLang && currentActiveLang !== 'en') ? undefined : options?.sentenceWords,
      gestureTime: options?.gestureTime,
    });
  };

  const announce = async (text: string, options?: { force?: boolean }) => {
    if (!settings.spokenAnnouncements) return;
    await speak(text, options);
  };

  const stopSpeaking = () => {
    haltSpeaking();
  };

  return {
    isSpeaking,
    isPreparingSpeech,
    speakingText,
    isOffline,
    offlineVoices,
    speak,
    announce,
    stopSpeaking,
  };
}
