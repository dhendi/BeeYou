import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ChildProfile,
  AppSettings,
  AppLanguage,
  EnabledFeatures,
  UserPersona,
} from '../types';
import { personaToAgeGroup } from '../utils/personaHelpers';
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
import {
  getVoicePersonaById,
  getDefaultVoicePersonaForLanguage,
  getClosestVoicePersona,
} from '../data/voicePersonasData';
import { STORAGE_KEY, SavedChildProfile } from './appContextTypes';
import { playChime } from '../utils/audio';
import { syncProfilesToCloud, getActiveFamilyCode, fetchFamilyState } from '../services/familySync';
import { fetchAllEncryptedProfileSnapshots, listenToRemoteProfileSnapshots } from '../services/familyCloudProfileService';
import { ref, onValue, Unsubscribe } from 'firebase/database';
import { db } from '../services/firebaseSync';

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
          if (typeof loaded.voiceRate !== 'number' || loaded.voiceRate < 0.5 || loaded.voiceRate > 2.0) {
            loaded.voiceRate = 1.0;
          }
          if (typeof loaded.voicePitch !== 'number' || loaded.voicePitch < 0.5 || loaded.voicePitch > 2.0) {
            loaded.voicePitch = 1.0;
          }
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

  const isCloudReconciledRef = useRef(false);
  const isSyncingFromRemoteRef = useRef(false);

  const updateChildProfile = (profile: Partial<ChildProfile>) => {
    setChildProfile((prev) => {
      const updated = { ...prev, ...profile };
      setSavedProfiles((list) => {
        const nextList = list.map((p) =>
          p.id === activeProfileId
            ? {
                ...p,
                name: updated.name?.trim() || p.name || 'Profile 1',
                avatarEmoji: updated.avatarEmoji || p.avatarEmoji || 'bee',
                profileData: updated,
              }
            : p
        );
        if (isCloudReconciledRef.current && !isSyncingFromRemoteRef.current) {
          syncProfilesToCloud(nextList, activeProfileId).catch(() => {});
        }
        return nextList;
      });
      return updated;
    });
  };

  const [savedProfiles, setSavedProfiles] = useState<SavedChildProfile[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_PROFILES_KEY) || localStorage.getItem('beeyou_saved_profiles');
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
      const savedId = localStorage.getItem(ACTIVE_PROFILE_ID_KEY) || localStorage.getItem('beeyou_active_profile_id');
      if (savedId) return savedId;
    } catch {}
    return 'profile-1';
  });

  const syncRemoteProfiles = useCallback((remoteProfiles: SavedChildProfile[], remoteActiveId?: string) => {
    if (!Array.isArray(remoteProfiles) || remoteProfiles.length === 0) return;
    isSyncingFromRemoteRef.current = true;

    setSavedProfiles((localProfiles) => {
      // Reconcile: merge any local profiles not yet present in remoteProfiles
      const merged = [...remoteProfiles];
      let hasLocalUnsynced = false;
      for (const lp of localProfiles) {
        if (!merged.some((rp) => rp.id === lp.id)) {
          merged.push(lp);
          hasLocalUnsynced = true;
        }
      }

      try {
        localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(merged));
      } catch {}

      // If local had newly created profiles not in remote yet, push merged list back to cloud
      if (hasLocalUnsynced) {
        const code = getActiveFamilyCode();
        if (code) {
          syncProfilesToCloud(merged, remoteActiveId || activeProfileId, code).catch(() => {});
        }
      }

      return merged;
    });

    if (remoteActiveId) {
      setActiveProfileId(remoteActiveId);
      try {
        localStorage.setItem(ACTIVE_PROFILE_ID_KEY, remoteActiveId);
      } catch {}
    }

    setChildProfile((currentChild) => {
      const targetId = remoteActiveId;
      const matched = remoteProfiles.find((p) => p.id === targetId) || remoteProfiles[0];
      if (matched) {
        return matched.profileData;
      }
      return currentChild;
    });

    setTimeout(() => {
      isSyncingFromRemoteRef.current = false;
    }, 400);
  }, [activeProfileId]);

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

  useEffect(() => {
    let unsubs: Array<Unsubscribe | null> = [];
    let isActive = true;

    const setupLiveProfilesListener = (code: string) => {
      unsubs.forEach((u) => { if (u) try { u(); } catch {} });
      unsubs = [];

      if (!code || code.length < 3) return;

      // 1. Initial State Fetch and Cloud Reconciliation (Cloud is source of truth)
      fetchFamilyState(code).then((state) => {
        if (!isActive) return;
        if (state?.savedProfiles && Array.isArray(state.savedProfiles) && state.savedProfiles.length > 0) {
          isCloudReconciledRef.current = true;
          syncRemoteProfiles(state.savedProfiles, state.activeProfileId);
        } else {
          isCloudReconciledRef.current = true;
          // Only seed cloud if cloud is confirmed empty
          if (savedProfiles && savedProfiles.length > 0) {
            syncProfilesToCloud(savedProfiles, activeProfileId, code).catch(() => {});
          }
        }
      }).catch((err) => {
        console.warn('Initial profile sync error:', err);
      });

      // 2. Real-Time Firebase Listener directly on savedProfiles (Instant push on add/edit/delete)
      try {
        const profilesRef = ref(db, `beeyou/families/${code}/savedProfiles`);
        const unsubProfiles = onValue(profilesRef, (snapshot) => {
          if (!isActive) return;
          const remoteVal = snapshot.val();
          if (remoteVal && Array.isArray(remoteVal) && remoteVal.length > 0) {
            isCloudReconciledRef.current = true;
            syncRemoteProfiles(remoteVal);
          }
        });
        unsubs.push(unsubProfiles);
      } catch (err) {
        console.warn('Realtime profiles listener error:', err);
      }

      // 3. Real-Time Firebase Listener directly on activeProfileId
      try {
        const activeIdRef = ref(db, `beeyou/families/${code}/activeProfileId`);
        const unsubActiveId = onValue(activeIdRef, (snapshot) => {
          if (!isActive) return;
          const remoteActiveId = snapshot.val();
          if (typeof remoteActiveId === 'string' && remoteActiveId) {
            setActiveProfileId(remoteActiveId);
            try {
              localStorage.setItem(ACTIVE_PROFILE_ID_KEY, remoteActiveId);
            } catch {}
          }
        });
        unsubs.push(unsubActiveId);
      } catch (err) {
        console.warn('Realtime activeProfileId listener error:', err);
      }

      // 4. Encrypted Full-Profile Cloud Sync (widgets, themes, routines, AAC, health logs)
      fetchAllEncryptedProfileSnapshots(code).catch((err) => {
        console.warn('Encrypted profile snapshots prefetch notice:', err);
      });

      try {
        const unsubEncrypted = listenToRemoteProfileSnapshots(code, (remotePId, remoteSnap, remoteRev) => {
          if (!isActive) return;
          window.dispatchEvent(
            new CustomEvent('beeyou_remote_snapshot_updated', {
              detail: { profileId: remotePId, snapshot: remoteSnap, revision: remoteRev, familyCode: code },
            })
          );
        });
        unsubs.push(unsubEncrypted);
      } catch (err) {
        console.warn('Encrypted snapshot listener error:', err);
      }
    };

    const handleAccountChange = () => {
      const code = getActiveFamilyCode();
      setupLiveProfilesListener(code);
    };

    handleAccountChange();
    window.addEventListener('beeyou_family_account_changed', handleAccountChange);
    window.addEventListener('beeyou_pairing_code_changed', handleAccountChange);

    return () => {
      isActive = false;
      unsubs.forEach((u) => { if (u) try { u(); } catch {} });
      window.removeEventListener('beeyou_family_account_changed', handleAccountChange);
      window.removeEventListener('beeyou_pairing_code_changed', handleAccountChange);
    };
  }, [syncRemoteProfiles]);

  const switchChildProfile = (profileId: string) => {
    const target = savedProfiles.find((p) => p.id === profileId);
    if (!target) return;
    setActiveProfileId(target.id);
    setChildProfile(target.profileData);
    if (target.voicePersona && target.voicePersona !== settings.voicePersona) {
      updateSettings({ voicePersona: target.voicePersona });
    }
    if (settings.soundEffects) playChime('tap');
    syncProfilesToCloud(savedProfiles, target.id).catch(() => {});
  };

  const addChildProfile = (name: string, avatarEmoji = 'bee', persona: UserPersona = 'child'): boolean => {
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
      ageGroup: personaToAgeGroup(persona),
    };
    const newEntry: SavedChildProfile = {
      id: `profile-${Date.now()}`,
      name: cleanName,
      avatarEmoji,
      voicePersona: settings.voicePersona || 'system',
      profileData: newProfileObj,
    };
    const updated = [...savedProfiles, newEntry];
    setSavedProfiles(updated);
    setActiveProfileId(newEntry.id);
    setChildProfile(newProfileObj);
    if (settings.soundEffects) playChime('star');
    syncProfilesToCloud(updated, newEntry.id).catch(() => {});
    return true;
  };

  const deleteChildProfile = (profileId: string) => {
    if (savedProfiles.length <= 1) return;
    const remaining = savedProfiles.filter((p) => p.id !== profileId);
    setSavedProfiles(remaining);
    let nextActive = activeProfileId;
    if (activeProfileId === profileId && remaining.length > 0) {
      nextActive = remaining[0].id;
      setActiveProfileId(nextActive);
      setChildProfile(remaining[0].profileData);
    }
    if (settings.soundEffects) playChime('clear');
    syncProfilesToCloud(remaining, nextActive).catch(() => {});
  };

  const [voiceLoadingState, setVoiceLoadingState] = useState<{
    isOpen: boolean;
    persona: string;
    language: string;
    onReady?: () => void;
  }>({
    isOpen: false,
    persona: 'system',
    language: 'en',
  });

  const triggerVoicePreload = useCallback(async (_persona?: string, _lang?: string, _force = false) => {
    // Piper neural loading has been removed: system speech is zero-download and instant
  }, []);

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
    syncRemoteProfiles,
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
