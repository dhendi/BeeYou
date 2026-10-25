import { useState, useEffect, useCallback } from 'react';
import {
  ChildProfile,
  AppSettings,
  AppLanguage,
  EnabledFeatures,
} from '../types';
import {
  INITIAL_CHILD_PROFILE,
  INITIAL_APP_SETTINGS,
} from '../data/defaultData';
import {
  getSyncSecureCaregiverPin,
  getSecureCaregiverPin,
  saveSecureCaregiverPin,
} from '../services/authService';
import { setLanguage, subscribeToLanguage } from '../services/translator';
import { isVoicePackLoaded } from '../services/aacPreloadService';
import { preloadPiperVoice } from '../services/piperTtsService';
import {
  getVoicePersonaById,
  getDefaultVoicePersonaForLanguage,
} from '../data/voicePersonasData';
import { isDeviceEntitledToPremiumVoices } from '../utils/audio/voiceCatalog';
import { STORAGE_KEY } from './appContextTypes';

export interface UseAppProfileSettingsParams {
  isPremium: boolean;
  triggerUpgrade: (reason?: string) => void;
  enabledFeatures?: EnabledFeatures;
}

export function useAppProfileSettings({
  isPremium,
  triggerUpgrade,
  enabledFeatures,
}: UseAppProfileSettingsParams) {
  // Root Profile & Settings
  const [childProfile, setChildProfile] = useState<ChildProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.childProfile) {
          // Clean legacy mock demo user data if present
          if (parsed.childProfile.name === 'Leo') {
            parsed.childProfile.name = '';
          }
          if (parsed.childProfile.aboutMe?.emergencyContacts?.some((c: any) => c.name?.includes('Sarah'))) {
            parsed.childProfile.aboutMe.emergencyContacts = [];
            parsed.childProfile.aboutMe.allergiesOrMedical = [];
            parsed.childProfile.aboutMe.bloodType = '';
            parsed.childProfile.aboutMe.speechSummary = '';
          }
          return parsed.childProfile;
        }
      }
    } catch (e) {}
    return INITIAL_CHILD_PROFILE;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const secPin = getSyncSecureCaregiverPin();
    const storedLang = typeof window !== 'undefined' ? (localStorage.getItem('beeyou_lang') as AppLanguage) : null;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.settings) {
          const loaded = { ...INITIAL_APP_SETTINGS, ...parsed.settings };
          if (secPin) loaded.pin = secPin;
          if (!loaded.voiceRate || loaded.voiceRate <= 0.85) loaded.voiceRate = 1.0;
          if (storedLang && storedLang !== loaded.language) {
            loaded.language = storedLang;
          }
          return loaded;
        }
      }
    } catch (e) {}
    return {
      ...INITIAL_APP_SETTINGS,
      language: storedLang || INITIAL_APP_SETTINGS.language,
      pin: secPin || INITIAL_APP_SETTINGS.pin,
    };
  });

  // Synchronize accessibility attributes onto root html tag for universal rem scaling & styling
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-text-size', settings.textSize || 'standard');
      document.documentElement.setAttribute('data-dyslexia', settings.dyslexiaFont ? 'true' : 'false');
      document.documentElement.setAttribute('data-high-contrast', settings.highContrast ? 'true' : 'false');
    }
  }, [settings.textSize, settings.dyslexiaFont, settings.highContrast]);

  // Active synchronized language state
  const [currentLanguage, setCurrentLanguage] = useState<AppLanguage>(() => {
    const stored = typeof window !== 'undefined' ? (localStorage.getItem('beeyou_lang') as AppLanguage) : null;
    return stored || settings.language || 'en';
  });

  useEffect(() => {
    return subscribeToLanguage((lang) => {
      const validLang = (lang as AppLanguage) || 'en';
      setCurrentLanguage(validLang);
      setSettings((prev) => (prev.language === validLang ? prev : { ...prev, language: validLang }));
    });
  }, []);

  // Re-sync secure PIN from device storage asynchronously
  useEffect(() => {
    getSecureCaregiverPin().then((secPin) => {
      if (secPin) {
        setSettings((prev) => (prev.pin !== secPin ? { ...prev, pin: secPin } : prev));
      }
    });
  }, []);

  const updateChildProfile = (profile: Partial<ChildProfile>) => {
    setChildProfile((prev) => ({ ...prev, ...profile }));
  };

  // Basic tier safeguard: Ensure basic users are strictly set to the default free voice ('system')
  useEffect(() => {
    if (!isPremium && settings.voicePersona && settings.voicePersona !== 'system') {
      setSettings((prev) => ({ ...prev, voicePersona: 'system' }));
    }
  }, [isPremium, settings.voicePersona]);

  const [voiceLoadingState, setVoiceLoadingState] = useState<{
    isOpen: boolean;
    persona: string;
    language: string;
  }>({
    isOpen: false,
    persona: 'system',
    language: 'en',
  });

  const triggerVoicePreload = useCallback(async (persona?: string, lang?: string, force = false) => {
    const isEntitled = Boolean(isPremium || isDeviceEntitledToPremiumVoices());
    const targetPersona = !isEntitled ? 'system' : (persona || settings.voicePersona || 'system');
    const p = targetPersona;
    const l = lang || settings.language || 'en';

    // The default system voice uses native built-in speech engine: NEVER open loading modal or download
    if (p === 'system') {
      return;
    }

    const aacActive =
      enabledFeatures?.aacCommunication !== false &&
      enabledFeatures?.aac !== false &&
      settings.features?.aacCommunication !== false &&
      settings.features?.aac !== false;

    // CRITICAL: If AAC is not enabled, skip voice preloading entirely unless explicitly forced
    if (!aacActive && !force) {
      return;
    }

    setVoiceLoadingState({
      isOpen: true,
      persona: p,
      language: l,
    });
  }, [settings.voicePersona, settings.language, settings.features, enabledFeatures, isPremium]);

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    if (newSettings.pin) {
      saveSecureCaregiverPin(newSettings.pin).catch(() => {});
    }

    // Basic tier restriction: Only the default system voice is available to use for basic users
    if (!isPremium && newSettings.voicePersona && newSettings.voicePersona !== 'system') {
      newSettings.voicePersona = 'system';
      triggerUpgrade('Piper on-device neural voices are a BeeYou Plus feature! Start your 15-day free trial.');
    }

    // Basic tier restriction: Only the primary default installed device voice is available for basic users
    if (!isPremium && newSettings.selectedVoiceURI) {
      newSettings.selectedVoiceURI = '';
      triggerUpgrade('Selecting alternate device voices is a BeeYou Plus feature! Start your 15-day free trial.');
    }

    if (newSettings.language) {
      setLanguage(newSettings.language).catch(() => {});

      // Automatically switch to dedicated default voice for new language if persona is not explicitly specified
      if (!newSettings.voicePersona && newSettings.language !== settings.language) {
        const currentVoice = getVoicePersonaById(settings.voicePersona);
        const newNormLang = newSettings.language.toLowerCase().split(/[-_]/)[0];
        const currentVoiceLang = (currentVoice.language || 'en').toLowerCase().split(/[-_]/)[0];

        // If the current persona is not dedicated to the new language, auto-switch to new language default for premium users
        if (isPremium && currentVoice.id !== 'system' && currentVoiceLang !== newNormLang) {
          newSettings.voicePersona = getDefaultVoicePersonaForLanguage(newSettings.language);
        }
      }
    }

    const wasAacActive =
      enabledFeatures?.aacCommunication !== false &&
      enabledFeatures?.aac !== false &&
      settings.features?.aacCommunication !== false &&
      settings.features?.aac !== false;

    const willAacBeActive = newSettings.features
      ? (newSettings.features.aacCommunication !== false && newSettings.features.aac !== false)
      : wasAacActive;

    const isActivatingAac = !wasAacActive && willAacBeActive;

    if (newSettings.voicePersona || newSettings.language || isActivatingAac) {
      const p = newSettings.voicePersona || settings.voicePersona || 'system';
      const l = newSettings.language || settings.language || 'en';
      if (willAacBeActive && p !== 'system') {
        if (!isVoicePackLoaded(p, l) || isActivatingAac || (newSettings.voicePersona && newSettings.voicePersona !== settings.voicePersona)) {
          triggerVoicePreload(p, l, true);
        } else {
          // Warm up target voice in memory eagerly upon selection
          preloadPiperVoice(p, l).catch(() => {});
        }
      }
    }
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  return {
    childProfile,
    setChildProfile,
    updateChildProfile,
    settings,
    setSettings,
    updateSettings,
    currentLanguage,
    setCurrentLanguage,
    voiceLoadingState,
    setVoiceLoadingState,
    triggerVoicePreload,
  };
}
