import { useState } from 'react';
import {
  UserPersona,
  UserAgeGroup,
  UserAccountRole,
  EnabledFeatures,
  AppSettings,
  getDefaultFeaturesForAge,
} from '../types';
import { normalizePersona, personaToAgeGroup } from '../utils/personaHelpers';
import { isVoicePackLoaded } from '../services/aacPreloadService';
import { preloadPiperVoice } from '../services/piperTtsService';
import { prewarmCoreAudioVocabulary } from '../utils/audio/audioPreload';

export interface UseAppAdaptabilityStateParams {
  initialRole?: 'caregiver' | 'child';
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  triggerVoicePreload: (persona?: string, lang?: string, force?: boolean) => Promise<void>;
}

export function useAppAdaptabilityState({
  initialRole,
  settings,
  setSettings,
  triggerVoicePreload,
}: UseAppAdaptabilityStateParams) {
  // Onboarding, Multi-Age Adaptability & Account Role
  const [userPersona, setUserPersonaState] = useState<UserPersona>(() => {
    try {
      const savedPersona = localStorage.getItem('beeyou_user_persona');
      if (savedPersona === 'child' || savedPersona === 'teen' || savedPersona === 'adult') {
        return savedPersona;
      }
      const savedAge = localStorage.getItem('beeyou_user_age_group');
      return normalizePersona(savedAge);
    } catch (e) {}
    return 'child';
  });

  const [userAgeGroup, setUserAgeGroupState] = useState<UserAgeGroup>(() => {
    try {
      const savedPersona = localStorage.getItem('beeyou_user_persona');
      if (savedPersona) return personaToAgeGroup(normalizePersona(savedPersona));
      const saved = localStorage.getItem('beeyou_user_age_group');
      if (saved === 'kid' || saved === 'teen' || saved === 'adult') return saved;
    } catch (e) {}
    return 'kid';
  });

  const [userRole, setUserRoleState] = useState<UserAccountRole>(() => {
    if (initialRole === 'caregiver') return 'caregiver';
    if (initialRole === 'child') return 'child_dependent';
    try {
      if (typeof window !== 'undefined') {
        if (window.location.port === '3001' || window.location.pathname.startsWith('/caregiver')) return 'caregiver';
        const params = new URLSearchParams(window.location.search);
        const role = params.get('role') || params.get('mode');
        if (role === 'caregiver') return 'caregiver';
        if (role === 'child') return 'child_dependent';

        const sess = sessionStorage.getItem('beeyou_user_role');
        if (
          sess === 'child_dependent' ||
          sess === 'teen_dependent' ||
          sess === 'independent_adult' ||
          sess === 'caregiver'
        ) {
          return sess as UserAccountRole;
        }

        if (window.location.port === '3000') return 'child_dependent';
      }
      const saved = localStorage.getItem('beeyou_user_role');
      if (
        saved === 'child_dependent' ||
        saved === 'teen_dependent' ||
        saved === 'independent_adult' ||
        saved === 'caregiver'
      ) {
        return saved;
      }
    } catch (e) {}
    return 'child_dependent';
  });

  const setUserRole = (role: UserAccountRole) => {
    setUserRoleState(role);
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('beeyou_user_role', role);
      }
      localStorage.setItem('beeyou_user_role', role);
    } catch (e) {}
  };

  const [enabledFeatures, setEnabledFeatures] = useState<EnabledFeatures>(() => {
    try {
      const saved = localStorage.getItem('beeyou_enabled_features');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return getDefaultFeaturesForAge('kid');
  });

  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(() => {
    if (initialRole === 'caregiver') return false;
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('role') === 'caregiver' || params.get('mode') === 'caregiver') return false;
        if (window.location.port === '3001' || window.location.pathname.startsWith('/caregiver')) return false;
        const sessionView = sessionStorage.getItem('beeyou_active_device_view');
        if (sessionView === 'caregiver') return false;
      }
      const completed = localStorage.getItem('beeyou_onboarding_completed');
      if (completed === 'true') return false;
      const localView = localStorage.getItem('beeyou_active_device_view');
      if (localView === 'caregiver') return false;
      const famAccount = localStorage.getItem('beeyou_family_account');
      if (famAccount) {
        const parsed = JSON.parse(famAccount);
        if (parsed?.email && !parsed.isDemoAccount) return false;
      }
    } catch (e) {}
    return true;
  });

  const [showPostOnboardingSpotlight, setShowPostOnboardingSpotlight] = useState<boolean>(false);

  const setUserPersona = (persona: UserPersona) => {
    setUserPersonaState(persona);
    const mappedAge = personaToAgeGroup(persona);
    setUserAgeGroupState(mappedAge);
    try {
      localStorage.setItem('beeyou_user_persona', persona);
      localStorage.setItem('beeyou_user_age_group', mappedAge);
    } catch (e) {}
  };

  const setUserAgeGroup = (age: UserAgeGroup) => {
    setUserAgeGroupState(age);
    const mappedPersona = normalizePersona(age);
    setUserPersonaState(mappedPersona);
    try {
      localStorage.setItem('beeyou_user_age_group', age);
      localStorage.setItem('beeyou_user_persona', mappedPersona);
    } catch (e) {}
  };

  const normalizeFeatures = (updates: Partial<EnabledFeatures>, base?: EnabledFeatures): EnabledFeatures => {
    const next = { ...(base || enabledFeatures), ...updates };
    if (updates.aac !== undefined) next.aacCommunication = updates.aac;
    if (updates.aacCommunication !== undefined) next.aac = updates.aacCommunication;
    if (updates.routines !== undefined) next.firstThenSchedules = updates.routines;
    if (updates.firstThenSchedules !== undefined) next.routines = updates.firstThenSchedules;
    if (updates.caregiverMessaging !== undefined) next.emergencyAlertSOS = updates.caregiverMessaging;
    if (updates.emergencyAlertSOS !== undefined) next.caregiverMessaging = updates.emergencyAlertSOS;
    if (updates.sensoryTools !== undefined) next.sensoryBreathingPacer = updates.sensoryTools;
    if (updates.sensoryBreathingPacer !== undefined) next.sensoryTools = updates.sensoryBreathingPacer;
    return next;
  };

  const updateEnabledFeatures = (updates: Partial<EnabledFeatures>) => {
    const wasAacActive =
      enabledFeatures?.aacCommunication !== false &&
      enabledFeatures?.aac !== false &&
      settings.features?.aacCommunication !== false &&
      settings.features?.aac !== false;

    const nextFeatures = normalizeFeatures(updates, enabledFeatures);
    const willAacBeActive =
      nextFeatures?.aacCommunication !== false &&
      nextFeatures?.aac !== false;

    setEnabledFeatures((prev) => {
      const next = normalizeFeatures(updates, prev);
      try {
        localStorage.setItem('beeyou_enabled_features', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
    setSettings((prev) => ({
      ...prev,
      features: normalizeFeatures(updates, prev.features),
    }));

    // When activating AAC from a disabled state, display loading screen until voices are prepared (Plus personas only)
    if (!wasAacActive && willAacBeActive) {
      const p = settings.voicePersona || 'system';
      const l = settings.language || 'en';
      if (p !== 'system') {
        if (!isVoicePackLoaded(p, l)) {
          triggerVoicePreload(p, l, true);
        } else {
          // Voice is already cached: hydrate RAM in background without showing full download modal
          preloadPiperVoice(p, l).catch(() => {});
          prewarmCoreAudioVocabulary(p, l);
        }
      }
    }
  };

  const toggleFeature = (key: keyof EnabledFeatures) => {
    updateEnabledFeatures({ [key]: !enabledFeatures[key] });
  };

  const reopenOnboarding = () => {
    setShowOnboardingModal(true);
  };

  return {
    userPersona,
    setUserPersona,
    userAgeGroup,
    setUserAgeGroup,
    userRole,
    setUserRole,
    enabledFeatures,
    setEnabledFeatures,
    updateEnabledFeatures,
    toggleFeature,
    showOnboardingModal,
    setShowOnboardingModal,
    reopenOnboarding,
    showPostOnboardingSpotlight,
    setShowPostOnboardingSpotlight,
  };
}
