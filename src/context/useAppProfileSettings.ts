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
import { preloadPiperVoice, isPiperVoiceReady } from '../services/piperTtsService';
import { prewarmCoreAudioVocabulary } from '../utils/audio/audioPreload';
import {
  getVoicePersonaById,
  getDefaultVoicePersonaForLanguage,
  getClosestVoicePersona,
} from '../data/voicePersonasData';
import { STORAGE_KEY, SavedChildProfile } from './appContextTypes';
import { playChime } from '../utils/audio';

const SAVED_PROFILES_KEY = 'beeyou_saved_profiles_v1';
const ACTIVE_PROFILE_ID_KEY = 'beeyou_active_profile_id_v1';
export const MAX_FREE_PROFILES = 1;
export const MAX_PLUS_PROFILES = 5;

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

  // Re-sync secure PIN from device storage asynchronously and listen for real-time updates
  useEffect(() => {
    getSecureCaregiverPin().then((secPin) => {
      if (secPin) {
        setSettings((prev) => (prev.pin !== secPin ? { ...prev, pin: secPin } : prev));
      }
    });

    const handleSettingsUpdated = (e: any) => {
      if (e?.detail?.pin) {
        setSettings((prev) => (prev.pin !== e.detail.pin ? { ...prev, pin: e.detail.pin } : prev));
      }
    };
    window.addEventListener('beeyou_settings_updated', handleSettingsUpdated);
    return () => window.removeEventListener('beeyou_settings_updated', handleSettingsUpdated);
  }, []);

  const updateChildProfile = (profile: Partial<ChildProfile>) => {
    setChildProfile((prev) => {
      const updated = { ...prev, ...profile };
      setSavedProfiles((list) =>
        list.map((p) =>
          p.id === activeProfileId
            ? {
                ...p,
                name: updated.name?.trim() || p.name || 'Profile 1',
                avatarEmoji: updated.avatarEmoji || p.avatarEmoji || 'bee',
                profileData: updated,
              }
            : p
        )
      );
      return updated;
    });
  };

  const [savedProfiles, setSavedProfiles] = useState<SavedChildProfile[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_PROFILES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return [
      {
        id: 'profile-1',
        name: childProfile.name?.trim() || 'Primary Profile',
        avatarEmoji: 'bee',
        voicePersona: settings.voicePersona || 'system',
        profileData: childProfile,
      },
    ];
  });

  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_PROFILE_ID_KEY);
      if (savedId) return savedId;
    } catch {}
    return 'profile-1';
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(savedProfiles));
    } catch {}
  }, [savedProfiles]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_PROFILE_ID_KEY, activeProfileId);
    } catch {}
  }, [activeProfileId]);

  const switchChildProfile = (profileId: string) => {
    const target = savedProfiles.find((p) => p.id === profileId);
    if (!target) return;
    setActiveProfileId(target.id);
    setChildProfile(target.profileData);
    if (target.voicePersona && target.voicePersona !== settings.voicePersona) {
      updateSettings({ voicePersona: target.voicePersona });
    }
    if (settings.soundEffects) playChime('tap');
  };

  const addChildProfile = (name: string, avatarEmoji = 'bee'): boolean => {
    const cleanName = name.trim() || `Profile ${savedProfiles.length + 1}`;
    if (!isPremium && savedProfiles.length >= MAX_FREE_PROFILES) {
      triggerUpgrade(
        'BeeYou Basic includes 1 profile. Upgrade to BeeYou Plus to create up to 5 profiles for siblings, classroom students, or Home vs. School setups!'
      );
      return false;
    }
    if (savedProfiles.length >= MAX_PLUS_PROFILES) {
      return false;
    }
    const newProfileObj: ChildProfile = {
      ...INITIAL_CHILD_PROFILE,
      name: cleanName,
    };
    const newEntry: SavedChildProfile = {
      id: `profile-${Date.now()}`,
      name: cleanName,
      avatarEmoji,
      voicePersona: settings.voicePersona || 'system',
      profileData: newProfileObj,
    };
    setSavedProfiles((prev) => [...prev, newEntry]);
    setActiveProfileId(newEntry.id);
    setChildProfile(newProfileObj);
    if (settings.soundEffects) playChime('star');
    return true;
  };

  const deleteChildProfile = (profileId: string) => {
    if (savedProfiles.length <= 1) return;
    const remaining = savedProfiles.filter((p) => p.id !== profileId);
    setSavedProfiles(remaining);
    if (activeProfileId === profileId && remaining.length > 0) {
      setActiveProfileId(remaining[0].id);
      setChildProfile(remaining[0].profileData);
    }
    if (settings.soundEffects) playChime('clear');
  };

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
    const p = persona || settings.voicePersona || 'system';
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

    // If AAC is not enabled, skip voice preloading entirely unless explicitly forced
    if (!aacActive && !force) {
      return;
    }

    // Check if Piper neural voice model is already downloaded in OPFS
    const ready = isVoicePackLoaded(p, l);
    if (!ready) {
      setVoiceLoadingState({
        isOpen: true,
        persona: p,
        language: l,
      });
    } else {
      // Warm up session in memory quietly if already stored on disk
      preloadPiperVoice(p, l).catch(() => {});
    }
  }, [settings.voicePersona, settings.language, settings.features, enabledFeatures]);

  // When voice persona or language changes, check readiness and open loading screen if model is not yet downloaded
  useEffect(() => {
    const p = settings.voicePersona || 'amy';
    if (p && p !== 'system') {
      const l = settings.language || 'en';
      const ready = isVoicePackLoaded(p, l);
      if (!ready) {
        setVoiceLoadingState({
          isOpen: true,
          persona: p,
          language: l,
        });
      } else {
        isPiperVoiceReady(p, l).then((verified) => {
          if (!verified) {
            setVoiceLoadingState({
              isOpen: true,
              persona: p,
              language: l,
            });
          } else {
            preloadPiperVoice(p, l).catch(() => {});
          }
        }).catch(() => {});
      }
    }
  }, [settings.voicePersona, settings.language]);

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    if (newSettings.pin) {
      saveSecureCaregiverPin(newSettings.pin).catch(() => {});
    }

    if (newSettings.language) {
      setLanguage(newSettings.language).catch(() => {});

      // Automatically switch to the closest matching voice for the new language if current persona is for a different language
      if (!newSettings.voicePersona && newSettings.language !== settings.language) {
        const currentVoice = getVoicePersonaById(settings.voicePersona);
        const newNormLang = newSettings.language.toLowerCase().split(/[-_]/)[0];
        const currentVoiceLang = (currentVoice.language || 'en').toLowerCase().split(/[-_]/)[0];

        if (currentVoice.id !== 'system' && currentVoiceLang !== newNormLang) {
          const closestForLang = getClosestVoicePersona(currentVoice.id, newSettings.language);
          newSettings.voicePersona = closestForLang?.id || getDefaultVoicePersonaForLanguage(newSettings.language);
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
        prewarmCoreAudioVocabulary(p, l);
      }
    }
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  return {
    childProfile,
    setChildProfile,
    updateChildProfile,
    savedProfiles,
    setSavedProfiles,
    activeProfileId,
    setActiveProfileId,
    switchChildProfile,
    addChildProfile,
    deleteChildProfile,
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
