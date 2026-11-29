import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Users, 
  QrCode, 
  Star, 
  Check, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft, 
  Copy, 
  Sliders, 
  Battery, 
  MessageSquare, 
  Calendar, 
  Palette, 
  X, 
  Heart,
  Smile,
  ShieldCheck,
  Smartphone,
  Globe,
  Crown,
  Headphones,
  Briefcase,
  LogIn
} from 'lucide-react';
import { RoutineStickerIcon } from './icons/JournalStickers';
import { useApp } from '../context/AppContext';
import { getAccessibilityClasses } from '../utils/a11yPreferences';
import { UserPersona, EnabledFeatures, getDefaultFeaturesForAge } from '../types';
import { getPersonaLabel, getPersonaTokens, personaToAgeGroup } from '../utils/personaHelpers';
import { QRCodeView } from './QRCodeView';
import { getPairingCode, setPairingCode } from '../services/caregiverSync';
import { generateSecureFamilyCode } from '../services/auth/authTokens';
import { syncProfilesToCloud } from '../services/familySync';
import { getStoredFamilyAccount, auth } from '../services/authService';
import { playChime } from '../utils/audio';
import { LanguageDropdown } from './LanguageDropdown';
import { t } from '../services/translator';
import {
  LanguageGlobeSticker,
  ChildPersonaSticker,
  TeenHeadphonesSticker,
  AdultBriefcaseSticker,
  CaregiverPhoneSticker,
  ScheduleCalendarSticker,
  QuickPhrasesSticker,
  FidgetBubblesSticker,
  ConnectHeartSticker,
} from './icons/JournalStickers';
import { getProfileSnapshot, saveProfileSnapshot } from '../context/profileSnapshotManager';
import { PROFILE_MASCOTS, getProfileMascotIcon } from '../data/mascotOptions';
import { useModalBackHandler } from '../services/modalBackHandler';
import { useModalFocus } from '../hooks/useModalFocus';

interface AdaptiveOnboardingFlowProps {
  isOpen: boolean;
  onClose: () => void;
  canDismiss?: boolean;
}

export type PairingMode = 'standalone' | 'caregiver_hub';

export const AdaptiveOnboardingFlow: React.FC<AdaptiveOnboardingFlowProps> = ({
  isOpen,
  onClose,
  canDismiss = false,
}) => {
  const {
    userPersona,
    setUserPersona,
    childProfile,
    updateChildProfile,
    enabledFeatures,
    updateEnabledFeatures,
    activeThemeId,
    setTheme,
    linkedDeviceCode,
    setLinkedDeviceCode,
    settings,
    updateSettings,
    setSubscriptionTier,
    setShowFamilyAuthModal,
    setShowOnboardingModal,
    isPremium,
    activeProfileId,
    savedProfiles,
  } = useApp();

  const a11yClasses = getAccessibilityClasses(settings);

  const [selectedEmoji, setSelectedEmoji] = useState<string>(() => {
    const activeProf = savedProfiles?.find((p) => p.id === activeProfileId);
    return activeProf?.avatarEmoji || (childProfile as any).avatarEmoji || 'bee';
  });

  const ONBOARDING_STEP_KEY = 'beeyou_onboarding_current_step';
  const ONBOARDING_NAME_KEY = 'beeyou_onboarding_name';
  const ONBOARDING_PERSONA_KEY = 'beeyou_onboarding_persona';
  const ONBOARDING_PAIRING_KEY = 'beeyou_onboarding_pairing';

  const storedFamilyAccount = getStoredFamilyAccount();
  const isLoggedIn = Boolean(auth?.currentUser?.email || storedFamilyAccount?.email || storedFamilyAccount?.familyCode);

  const isProfileSetupMode = Boolean(
    sessionStorage.getItem('beeyou_onboarding_mode') === 'new_profile' ||
    (savedProfiles && savedProfiles.length > 1) ||
    isLoggedIn
  );

  const showLoginOption = !isLoggedIn && !isProfileSetupMode;
  const totalSteps = 2;

  const [step, setStepState] = useState<number>(() => {
    try {
      const saved = sessionStorage.getItem(ONBOARDING_STEP_KEY);
      if (saved) {
        const num = parseInt(saved, 10);
        if (!Number.isNaN(num)) return Math.max(1, Math.min(num, totalSteps));
      }
    } catch {}
    return 1;
  });

  const setStep = (valOrFn: number | ((prev: number) => number)) => {
    setStepState((prev) => {
      const next = typeof valOrFn === 'function' ? valOrFn(prev) : valOrFn;
      const clamped = Math.max(1, Math.min(next, totalSteps));
      try {
        sessionStorage.setItem(ONBOARDING_STEP_KEY, String(clamped));
      } catch {}
      return clamped;
    });
  };

  const [selectedPersona, setSelectedPersonaState] = useState<UserPersona>(() => {
    try {
      const saved = sessionStorage.getItem(ONBOARDING_PERSONA_KEY) as UserPersona;
      if (saved === 'child' || saved === 'teen' || saved === 'adult') return saved;
    } catch {}
    return userPersona || 'child';
  });

  const setSelectedPersona = (persona: UserPersona) => {
    setSelectedPersonaState(persona);
    try {
      sessionStorage.setItem(ONBOARDING_PERSONA_KEY, persona);
    } catch {}
  };

  const [pairingMode] = useState<PairingMode>(() => {
    try {
      const saved = sessionStorage.getItem(ONBOARDING_PAIRING_KEY) as PairingMode;
      if (saved === 'caregiver_hub' || saved === 'standalone') return saved;
    } catch {}
    return 'standalone';
  });

  // Real-time re-render listener when language is changed
  const [, setForceUpdate] = useState(0);
  useEffect(() => {
    const handleLangChange = () => setForceUpdate((v) => v + 1);
    window.addEventListener('beeyou_lang_changed', handleLangChange);
    return () => window.removeEventListener('beeyou_lang_changed', handleLangChange);
  }, []);

  // Step 2 Form State (Child / User Name)
  const [name, setNameState] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem(ONBOARDING_NAME_KEY);
      if (saved !== null && saved !== undefined && saved !== '') return saved;
    } catch {}
    if (childProfile.name) return childProfile.name;
    return '';
  });

  const setName = (newName: string) => {
    setNameState(newName);
    try {
      sessionStorage.setItem(ONBOARDING_NAME_KEY, newName);
    } catch {}
  };

  // Only reset if transitioning from closed (false) to open (true)
  const prevIsOpenRef = useRef(isOpen);
  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      const saved = sessionStorage.getItem(ONBOARDING_STEP_KEY);
      const initialStep = saved ? parseInt(saved, 10) : 1;
      setStep(Math.min(initialStep, totalSteps));

      const savedPersona = sessionStorage.getItem(ONBOARDING_PERSONA_KEY) as UserPersona;
      if (savedPersona === 'child' || savedPersona === 'teen' || savedPersona === 'adult') {
        setSelectedPersona(savedPersona);
      } else {
        setSelectedPersona(userPersona || 'child');
      }

      const activeProf = savedProfiles?.find((p) => p.id === activeProfileId);
      setSelectedEmoji(activeProf?.avatarEmoji || (childProfile as any).avatarEmoji || 'bee');

      const savedName = sessionStorage.getItem(ONBOARDING_NAME_KEY);
      if (savedName) {
        setName(savedName);
      } else if (childProfile.name) {
        setName(childProfile.name);
      } else {
        setName('');
      }

      setFeaturesState({
        ...getDefaultFeaturesForAge(personaToAgeGroup(userPersona || 'child')),
        ...enabledFeatures,
        emergencyAlertSOS: enabledFeatures?.emergencyAlertSOS === true,
      });
      const tokens = getPersonaTokens(userPersona || 'child');
      setSelectedThemeId(tokens.suggestedThemeId);
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, userPersona, childProfile.name, activeProfileId, savedProfiles, enabledFeatures, totalSteps]);

  // Step 3 Modular Toolkit Customization State
  const [featuresState, setFeaturesState] = useState<EnabledFeatures>(() => ({
    ...getDefaultFeaturesForAge(personaToAgeGroup(userPersona || 'child')),
    ...enabledFeatures,
    emergencyAlertSOS: enabledFeatures?.emergencyAlertSOS === true,
  }));

  const [needsAac, setNeedsAac] = useState<boolean>(() => {
    return enabledFeatures?.aacCommunication !== false && enabledFeatures?.aac !== false;
  });

  const handleToggleNeedsAac = (needed: boolean) => {
    playChime('tap');
    setNeedsAac(needed);
    setFeaturesState((prev) => ({
      ...prev,
      aacCommunication: needed,
      aac: needed,
    }));
  };

  // Step 4 Theme Selection State
  const [selectedThemeId, setSelectedThemeId] = useState<string>(() => {
    const tokens = getPersonaTokens(userPersona || 'child');
    return activeThemeId || tokens.suggestedThemeId;
  });

  const [currentPairingCode, setCurrentPairingCode] = useState<string>(() => {
    const existing = linkedDeviceCode || getPairingCode();
    if (existing) return existing;
    const fresh = generateSecureFamilyCode();
    try {
      setPairingCode(fresh);
    } catch {}
    return fresh;
  });

  useEffect(() => {
    if (isOpen) {
      let code = linkedDeviceCode || getPairingCode();
      if (!code) {
        code = currentPairingCode || generateSecureFamilyCode();
        try {
          setPairingCode(code);
        } catch {}
      }
      setCurrentPairingCode(code);
      if (userPersona) setSelectedPersona(userPersona);
    }
  }, [isOpen, linkedDeviceCode, userPersona]);

  // Adjust defaults when persona changes in Step 1
  const handlePersonaSelect = (persona: UserPersona) => {
    setSelectedPersona(persona);
    playChime('tap');
    const tokens = getPersonaTokens(persona);
    setSelectedThemeId(tokens.suggestedThemeId);
    
    // Default features tailored to persona
    const defaultFeats = getDefaultFeaturesForAge(personaToAgeGroup(persona));
    setFeaturesState((prev) => ({
      ...defaultFeats,
      ...prev,
      spoonBudget: persona === 'adult' || persona === 'teen' ? true : prev.spoonBudget,
      emergencyAlertSOS: prev.emergencyAlertSOS === true,
      aacCommunication: prev.aacCommunication !== undefined ? prev.aacCommunication : true,
      aac: prev.aac !== undefined ? prev.aac : true,
      firstThenSchedules: true,
    }));
  };

  const handleNext = () => {
    playChime('tap');
    if (step < totalSteps) {
      setStep((s) => s + 1);
    } else {
      handleComplete(false);
    }
  };

  const handleBack = () => {
    playChime('tap');
    if (step > 1) {
      setStep((s) => s - 1);
    }
  };

  const modalRef = React.useRef<HTMLDivElement>(null);
  useModalFocus({
    isOpen,
    onClose: () => {
      if (step > 1) {
        handleBack();
        return false;
      }
      if (canDismiss) {
        onClose();
        return true;
      }
      return false;
    },
    containerRef: modalRef,
    preventDismiss: !canDismiss && step === 1,
    modalId: 'adaptive-onboarding-flow',
  });

  useModalBackHandler(isOpen && step > 1, handleBack, 50);
  useModalBackHandler(isOpen && step === 1 && canDismiss, onClose, 40);

  const finalizeOnboarding = (withTrial = false) => {
    if (!isPremium && !withTrial) {
      setSubscriptionTier('basic');
    }

    updateSettings({
      voicePersona: 'system',
      features: {
        ...(settings?.features || {}),
        aacCommunication: needsAac,
        aac: needsAac,
      } as any,
    });

    const finalName = name.trim() || childProfile.name || 'Primary Profile';
    const mappedAge = personaToAgeGroup(selectedPersona);

    // 1. Commit persona & profile to state
    setUserPersona(selectedPersona);
    updateChildProfile({
      name: finalName,
      pronouns: '',
      ageGroup: mappedAge,
      avatarEmoji: selectedEmoji,
      onboardingCompleted: true,
    });

    // 2. Commit modular features
    const finalFeatures: EnabledFeatures = {
      ...featuresState,
      aacCommunication: needsAac,
      aac: needsAac,
    };
    updateEnabledFeatures(finalFeatures);
    try {
      localStorage.setItem('beeyou_aac_enabled', String(needsAac));
    } catch {}

    // 3. Set active theme (Basic only gets default theme)
    const tokens = getPersonaTokens(selectedPersona);
    const themeToSet = selectedThemeId || tokens.suggestedThemeId;
    setTheme(isPremium || withTrial ? themeToSet : 'theme-classic');

    // 4. Set pairing code
    if (currentPairingCode) {
      setLinkedDeviceCode(currentPairingCode);
    }

    // 5. Mark onboarding as complete in localStorage and clear session keys
    try {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_user_persona', selectedPersona);
      localStorage.setItem('beeyou_pairing_mode', pairingMode);
      sessionStorage.removeItem(ONBOARDING_STEP_KEY);
      sessionStorage.removeItem(ONBOARDING_NAME_KEY);
      sessionStorage.removeItem(ONBOARDING_PERSONA_KEY);
      sessionStorage.removeItem(ONBOARDING_PAIRING_KEY);
      sessionStorage.removeItem('beeyou_onboarding_mode');
    } catch {}

    // 6. Persist to active profile snapshot immediately
    if (activeProfileId) {
      const snap = getProfileSnapshot(activeProfileId);
      if (snap) {
        snap.name = finalName;
        snap.avatarEmoji = selectedEmoji;
        snap.onboardingCompleted = true;
        snap.childProfile.name = finalName;
        snap.childProfile.avatarEmoji = selectedEmoji;
        snap.childProfile.onboardingCompleted = true;
        snap.userAgeGroup = mappedAge;
        snap.enabledFeatures = featuresState;
        snap.activeThemeId = isPremium || withTrial ? themeToSet : 'theme-classic';
        saveProfileSnapshot(activeProfileId, snap);
      }
      if (savedProfiles && savedProfiles.length > 0) {
        syncProfilesToCloud(savedProfiles, activeProfileId).catch(() => {});
      }
    }

    playChime('complete');
    onClose();
  };

  const handleComplete = (_withTrial = false) => {
    playChime('star');
    finalizeOnboarding(false);
  };

  const handleDismiss = () => {
    try {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      sessionStorage.removeItem(ONBOARDING_STEP_KEY);
      sessionStorage.removeItem(ONBOARDING_NAME_KEY);
      sessionStorage.removeItem(ONBOARDING_PERSONA_KEY);
      sessionStorage.removeItem(ONBOARDING_PAIRING_KEY);
      sessionStorage.removeItem('beeyou_onboarding_mode');
    } catch {}
    onClose();
  };

  const handleOpenLogin = () => {
    try {
      playChime('tap');
    } catch {}
    try {
      sessionStorage.removeItem(ONBOARDING_STEP_KEY);
      sessionStorage.removeItem(ONBOARDING_NAME_KEY);
      sessionStorage.removeItem(ONBOARDING_PERSONA_KEY);
      sessionStorage.removeItem(ONBOARDING_PAIRING_KEY);
      sessionStorage.removeItem('beeyou_onboarding_mode');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
      localStorage.setItem('beeyou_guide_seen_schedule', 'true');
      localStorage.setItem('beeyou_guide_seen_tools', 'true');
      localStorage.setItem('beeyou_guide_seen_me', 'true');
    } catch {}

    if (setShowOnboardingModal) {
      setShowOnboardingModal(false);
    }
    if (onClose) {
      onClose();
    }
    if (setShowFamilyAuthModal) {
      setShowFamilyAuthModal(true);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('beeyou_open_login'));
    }
  };

  if (!isOpen) return null;

  const currentTokens = getPersonaTokens(selectedPersona);
  const nameLabel = getPersonaLabel(selectedPersona, 'nameLabel');
  const namePlaceholder = getPersonaLabel(selectedPersona, 'namePlaceholder');

  return (
    <div 
      ref={modalRef}
      data-high-contrast={settings?.highContrast ? 'true' : 'false'}
      data-dyslexia={settings?.dyslexiaFont ? 'true' : 'false'}
      data-text-size={settings?.textSize || 'standard'}
      data-reduce-motion={settings?.reduceMotion ? 'true' : 'false'}
      data-large-targets={settings?.largeButtonMode ? 'true' : 'false'}
      className={`fixed inset-0 z-[8000] bg-[#FAF7EE] dark:bg-slate-950 flex flex-col overflow-y-auto overflow-x-hidden ${a11yClasses} animate-in fade-in duration-200`}
      role="dialog"
      aria-modal="true"
      aria-label="Adaptive Setup Onboarding"
    >
      <div 
        className="w-full min-h-full flex flex-col max-w-3xl mx-auto"
      >
        {/* Top Header & Step Indicator */}
        <div className="sticky top-0 z-20 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] sm:pt-[calc(env(safe-area-inset-top,0px)+1rem)] px-4 sm:px-8 pb-3 sm:pb-4 border-b border-[#E8E2D2] dark:border-slate-800/80 bg-[#FAF7EE]/95 dark:bg-slate-950/95 backdrop-blur-md shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 break-words leading-snug">
                {isProfileSetupMode ? (
                  <>
                    {t('Step')} {step} {t('of')} {totalSteps} <span className="opacity-40 mx-1">·</span>{' '}
                    {step === 1 ? t('Role & Profile Details') : t('Theme & Personalization')}
                  </>
                ) : (
                  <>
                    {t('Step')} {step} {t('of')} {totalSteps} <span className="opacity-40 mx-1">·</span>{' '}
                    {step === 1 ? t('Welcome to BeeYou') : t('Role & Profile')}
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canDismiss && isProfileSetupMode && (
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition cursor-pointer"
                  aria-label="Dismiss setup"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-[#E8E2D2] dark:bg-slate-800 h-2 rounded-full mt-3 overflow-hidden">
            <div 
              className="bg-amber-500 h-full transition-all duration-300 rounded-full"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 p-4 sm:p-6 sm:p-8 space-y-5 sm:space-y-6">
          {/* ════════════════ STEP 1: WELCOME TO BEEYOU (INITIAL GUEST ONBOARDING ONLY) ════════════════ */}
          {!isProfileSetupMode && step === 1 && (
            <div className="space-y-6 text-center py-2 sm:py-4 animate-in fade-in">
              <div className="mx-auto w-fit px-6 py-2">
                <img src="/logo.png" alt="BeeYou" className="h-20 sm:h-28 w-auto object-contain" draggable={false} />
              </div>

              <div className="space-y-2 max-w-lg mx-auto">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  {t('Welcome to BeeYou')}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                  {t('BeeYou is an all-in-one supportive space for neurodivergent minds, bringing together visual routines, AAC picture communication, gentle sensory regulation, and flexible tools tailored to you.')}
                </p>
              </div>

              {/* 4 Feature Highlights with NEW Sticker Icons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 max-w-xl mx-auto text-center">
                {/* Visual Routines */}
                <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 flex flex-col items-center justify-between text-center">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mb-1 mx-auto">
                    <ScheduleCalendarSticker className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <div className="w-full text-center">
                    <h4 className="font-black text-xs text-slate-900 dark:text-white mt-1 text-center">{t('Visual Routines')}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight text-center">{t('Step-by-step clarity')}</p>
                  </div>
                </div>

                {/* Mulberry AAC */}
                <div className="p-3 rounded-2xl bg-sky-50/80 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 flex flex-col items-center justify-between text-center">
                  <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-900/40 flex items-center justify-center mb-1 mx-auto">
                    <QuickPhrasesSticker className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <div className="w-full text-center">
                    <h4 className="font-black text-xs text-slate-900 dark:text-white mt-1 text-center">{t('Mulberry AAC')}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight text-center">{t('Picture talker & TTS')}</p>
                  </div>
                </div>

                {/* Sensory Tools */}
                <div className="p-3 rounded-2xl bg-emerald-50/80 dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 flex flex-col items-center justify-between text-center">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center mb-1 mx-auto">
                    <FidgetBubblesSticker className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <div className="w-full text-center">
                    <h4 className="font-black text-xs text-slate-900 dark:text-white mt-1 text-center">{t('Sensory Tools')}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight text-center">{t('Fidgets & pacers')}</p>
                  </div>
                </div>

                {/* Caregiver Link */}
                <div className="p-3 rounded-2xl bg-purple-50/80 dark:bg-slate-800 border border-purple-200 dark:border-slate-700 flex flex-col items-center justify-between text-center">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center mb-1 mx-auto">
                    <CaregiverPhoneSticker className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <div className="w-full text-center">
                    <h4 className="font-black text-xs text-slate-900 dark:text-white mt-1 text-center">{t('Caregiver Link')}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight text-center">{t('Easy 2-way pairing')}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ════════════════ ROLE & PERSONA (STEP 1 IN PROFILE SETUP, STEP 2 IN GUEST ONBOARDING) ════════════════ */}
          {((isProfileSetupMode && step === 1) || (!isProfileSetupMode && step === 2)) && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  {isProfileSetupMode ? t('Set Up New Profile') : t('Who will be using BeeYou?')}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
                  {isProfileSetupMode
                    ? t('Customize role, name, mascot, and communication preferences for this family member.')
                    : t('We adapt colors, language, and sensory tools to fit your needs and preferences.')}
                </p>
              </div>

              {/* Language Selection Card */}
              <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/80 dark:bg-slate-800/80 border-2 border-amber-300 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-amber-200/80 dark:bg-amber-900/40 flex items-center justify-center shrink-0">
                    <LanguageGlobeSticker className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white break-words">
                      {t('Preferred Language / Idioma')}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-tight break-words">
                      {t('AAC tiles, spoken speech, and interactive tours will be in this language.')}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 flex items-center justify-center sm:justify-end w-full sm:w-auto">
                  <LanguageDropdown align="left" />
                </div>
              </div>

              {/* Age Bracket / Persona Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {/* Child Option */}
                <button
                  type="button"
                  onClick={() => handlePersonaSelect('child')}
                  className={`p-4 sm:p-5 rounded-3xl border-2 text-center flex flex-col items-center justify-between transition-all cursor-pointer relative ${
                    selectedPersona === 'child'
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 ring-2 ring-amber-400/40 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40'
                  }`}
                >
                  {selectedPersona === 'child' && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs">
                      <Check className="w-3.5 h-3.5 stroke-3" />
                    </div>
                  )}
                  <div className="w-full flex flex-col items-center text-center">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center mb-2 mx-auto">
                      <ChildPersonaSticker className="w-9 h-9 sm:w-10 sm:h-10" />
                    </div>
                    <h3 className="font-black text-base text-slate-900 dark:text-white mt-1 text-center">
                      {t('Child (Ages 3–11)')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed text-center">
                      {t('Simple, friendly wording with visual routines, picture AAC board, sensory tools, and caregiver PIN lock.')}
                    </p>
                  </div>
                </button>

                {/* Teen Option */}
                <button
                  type="button"
                  onClick={() => handlePersonaSelect('teen')}
                  className={`p-4 sm:p-5 rounded-3xl border-2 text-center flex flex-col items-center justify-between transition-all cursor-pointer relative ${
                    selectedPersona === 'teen'
                      ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30 ring-2 ring-violet-400/40 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40'
                  }`}
                >
                  {selectedPersona === 'teen' && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-violet-500 text-white flex items-center justify-center shadow-xs">
                      <Check className="w-3.5 h-3.5 stroke-3" />
                    </div>
                  )}
                  <div className="w-full flex flex-col items-center text-center">
                    <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-950/40 flex items-center justify-center mb-2 mx-auto">
                      <TeenHeadphonesSticker className="w-9 h-9 sm:w-10 sm:h-10" />
                    </div>
                    <h3 className="font-black text-base text-slate-900 dark:text-white mt-1 text-center">
                      {t('Teen (Ages 12–17)')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed text-center">
                      {t('Teen-friendly wording for school and daily routines, quick sensory resets, AAC support, and check-ins.')}
                    </p>
                  </div>
                </button>

                {/* Adult Option */}
                <button
                  type="button"
                  onClick={() => handlePersonaSelect('adult')}
                  className={`p-4 sm:p-5 rounded-3xl border-2 text-center flex flex-col items-center justify-between transition-all cursor-pointer relative ${
                    selectedPersona === 'adult'
                      ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/30 ring-2 ring-teal-400/40 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40'
                  }`}
                >
                  {selectedPersona === 'adult' && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-teal-500 text-white flex items-center justify-center shadow-xs">
                      <Check className="w-3.5 h-3.5 stroke-3" />
                    </div>
                  )}
                  <div className="w-full flex flex-col items-center text-center">
                    <div className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-950/40 flex items-center justify-center mb-2 mx-auto">
                      <AdultBriefcaseSticker className="w-9 h-9 sm:w-10 sm:h-10" />
                    </div>
                    <h3 className="font-black text-base text-slate-900 dark:text-white mt-1 text-center">
                      {t('Adult (Ages 18+)')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed text-center">
                      {t('Self-guided setup with no PIN locks, daily schedules, Spoon Theory energy budget, medications, and passport.')}
                    </p>
                  </div>
                </button>
              </div>

              {/* Persona-Aware Dynamic Name Field */}
              <div className="pt-1 space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t(nameLabel)}
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t(namePlaceholder)}
                    className="w-full pl-11 pr-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/20 transition shadow-xs"
                  />
                </div>
              </div>

              {/* Profile Mascot Selection */}
              <div className="pt-1 space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 text-center sm:text-left">
                  {t('Profile Mascot')}
                </label>
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  {PROFILE_MASCOTS.map((m) => {
                    const isSelected = selectedEmoji === m.id || selectedEmoji === m.emoji || selectedEmoji === m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          playChime('tap');
                          setSelectedEmoji(m.id);
                        }}
                        aria-label={m.name}
                        title={m.name}
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center p-1.5 cursor-pointer transition-all active:scale-95 ${
                          isSelected
                            ? 'bg-amber-300 dark:bg-amber-500/40 ring-3 ring-amber-500 scale-110 shadow-sm border-2 border-amber-400'
                            : 'bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 hover:border-amber-300'
                        }`}
                      >
                        <img
                          src={m.icon}
                          alt={m.name}
                          className="w-full h-full object-contain pointer-events-none drop-shadow-2xs select-none"
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget as HTMLElement).style.display = 'none';
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AAC Communication Choice Card */}
              <div className="p-4 sm:p-5 rounded-3xl bg-amber-50/70 dark:bg-slate-800/70 border-2 border-amber-300 dark:border-slate-700 shadow-xs space-y-3">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <QuickPhrasesSticker className="w-5 h-5 shrink-0" />
                    <span className="min-w-0 flex-1 break-words leading-snug">{t('Do you need an AAC Communication Talker?')}</span>
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
                    {t('Picture boards and tap-to-talk speech buttons for non-verbal or minimally verbal communication.')}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* YES OPTION */}
                  <button
                    type="button"
                    onClick={() => handleToggleNeedsAac(true)}
                    className={`p-3.5 rounded-2xl border-2 text-left flex items-start gap-3 transition-all cursor-pointer relative ${
                      needsAac
                        ? 'border-amber-500 bg-white dark:bg-amber-950/40 ring-2 ring-amber-400/40 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/40 hover:border-amber-300'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      needsAac ? 'bg-amber-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                    }`}>
                      <Check className="w-4 h-4 stroke-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                        {t('Yes, include AAC')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-tight mt-0.5">
                        {t('Picture boards, speech buttons, and instant voice output.')}
                      </div>
                    </div>
                  </button>

                  {/* NO OPTION */}
                  <button
                    type="button"
                    onClick={() => handleToggleNeedsAac(false)}
                    className={`p-3.5 rounded-2xl border-2 text-left flex items-start gap-3 transition-all cursor-pointer relative ${
                      !needsAac
                        ? 'border-amber-500 bg-white dark:bg-amber-950/40 ring-2 ring-amber-400/40 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/40 hover:border-amber-300'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      !needsAac ? 'bg-amber-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                    }`}>
                      <Check className="w-4 h-4 stroke-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                        {t('No, I speak without AAC')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-tight mt-0.5">
                        {t('Removes AAC talker. Visual schedules & sensory tools only.')}
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ════════════════ THEME & PROFILE COMPLETE (STEP 2 IN PROFILE SETUP) ════════════════ */}
          {isProfileSetupMode && step === 2 && (
            <div className="space-y-4 sm:space-y-5 animate-in fade-in max-w-xl mx-auto w-full">
              <div className="text-center space-y-1.5">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-amber-400/30 flex items-center justify-center p-2">
                    <img
                      src={getProfileMascotIcon(selectedEmoji)}
                      alt=""
                      className="w-8 h-8 object-contain drop-shadow-2xs select-none pointer-events-none"
                    />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    {name ? `${name} ${t('is Ready!')}` : t('Profile Ready!')}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium max-w-md mx-auto leading-relaxed">
                  {isProfileSetupMode
                    ? t('Pick a sensory theme below to personalize this profile.')
                    : t('BeeYou Plus is active! Pick a sensory theme below to personalize this profile.')}
                </p>
              </div>

              {/* Theme Picker Grid */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t('Choose a Sensory Theme')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-0.5 pr-1">
                  {[
                    { id: 'theme-classic', name: 'Honey Bee', icon: '/assets/stickers/bee_mascot.webp', bg: 'bg-yellow-500/20 border-yellow-400' },
                    { id: 'theme-turtle', name: 'Wise Turtle', icon: '/assets/stickers/turtle_mascot.webp', bg: 'bg-emerald-500/20 border-emerald-400' },
                    { id: 'theme-dino', name: 'Dino Kingdom', icon: '/assets/stickers/dino_rex.webp', bg: 'bg-amber-500/20 border-amber-400' },
                    { id: 'theme-space', name: 'Space Explorer', icon: '/assets/stickers/space_mascot.webp', bg: 'bg-indigo-500/20 border-indigo-400' },
                    { id: 'theme-frog', name: 'Ribbit Pond', icon: '/assets/stickers/frog_mascot.webp', bg: 'bg-lime-500/20 border-lime-400' },
                    { id: 'theme-fantasy', name: 'Magic Fairytale', icon: '/assets/stickers/fairytale_mascot.webp', bg: 'bg-pink-500/20 border-pink-400' },
                    { id: 'theme-ocean', name: 'Ocean Splash', icon: '/assets/stickers/ocean_mascot.webp', bg: 'bg-cyan-500/20 border-cyan-400' },
                    { id: 'theme-trains', name: 'Steam Express', icon: '/assets/stickers/train_mascot.webp', bg: 'bg-blue-500/20 border-blue-400' },
                    { id: 'theme-racing', name: 'Turbo Speedway', icon: '/assets/stickers/racing_mascot.webp', bg: 'bg-zinc-500/20 border-zinc-400' },
                  ].map((thm) => (
                    <button
                      key={thm.id}
                      type="button"
                      onClick={() => {
                        playChime('tap');
                        setSelectedThemeId(thm.id);
                      }}
                      className={`p-2.5 sm:p-3 rounded-2xl border-2 flex items-center gap-2.5 text-left transition cursor-pointer ${
                        selectedThemeId === thm.id
                          ? `${thm.bg} ring-2 ring-amber-500 scale-[1.02] shadow-xs`
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={thm.icon}
                        alt={thm.name}
                        className="w-8 h-8 object-contain shrink-0 drop-shadow-2xs select-none pointer-events-none"
                        loading="eager"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-900 dark:text-white block truncate">
                          {t(thm.name)}
                        </span>
                        <span className="text-[10px] text-slate-500 font-bold block">
                          {selectedThemeId === thm.id ? t('Selected') : t('Tap to pick')}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Profile Highlights summary */}
              <div className="py-2.5 px-4 rounded-xl bg-amber-50/80 dark:bg-slate-800/60 border border-amber-200 dark:border-slate-700 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-bold text-slate-700 dark:text-slate-300 text-center">
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 stroke-[2.5]" />
                  <span>{t('Personalized Routines')}</span>
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 stroke-[2.5]" />
                  <span>{t('Isolated AAC Board')}</span>
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 stroke-[2.5]" />
                  <span>{t('All Voices Unlocked')}</span>
                </span>
              </div>
            </div>
          )}

        </div>

        {/* Footer Navigation Buttons */}
        <div className="mt-auto px-4 sm:px-8 pt-3 sm:pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] border-t border-[#E8E2D2] dark:border-slate-800/80 bg-[#FAF7EE]/95 dark:bg-slate-950/95 backdrop-blur-md flex flex-col gap-2.5 shrink-0 max-w-full">
          <div className="flex flex-col-reverse sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-4 w-full">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition active:scale-95 shrink-0 whitespace-normal break-words text-center leading-snug"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>{t('Back')}</span>
              </button>
            ) : isProfileSetupMode && canDismiss ? (
              <button
                type="button"
                onClick={handleDismiss}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95 shrink-0 whitespace-normal break-words text-center leading-snug"
              >
                <X className="w-4 h-4 shrink-0" />
                <span>{t('Cancel')}</span>
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            {step < totalSteps ? (
              <button
                type="button"
                onClick={handleNext}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer transition active:scale-95 whitespace-normal break-words text-center leading-snug sm:ml-auto"
              >
                <span>{!isProfileSetupMode && step === 1 ? t('Get Started') : t('Continue')}</span>
                <ArrowRight className="w-4 h-4 stroke-3 shrink-0" />
              </button>
            ) : isProfileSetupMode ? (
              <button
                type="button"
                onClick={() => handleComplete(false)}
                className="w-full sm:w-auto sm:ml-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer transition active:scale-95 whitespace-normal break-words text-center leading-snug"
              >
                <span>{t('Save Profile & Open App')}</span>
                <ArrowRight className="w-4 h-4 stroke-3 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleComplete(false)}
                className="w-full sm:w-auto sm:ml-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer transition active:scale-95 whitespace-normal break-words text-center leading-snug"
              >
                <span>{t('Complete Setup & Open App')}</span>
                <ArrowRight className="w-4 h-4 stroke-3 shrink-0" />
              </button>
            )}
          </div>

          {/* Login shortcut (only for first-time guest onboarding) */}
          {showLoginOption && (
            <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 pt-0.5 pb-0.5 flex-wrap">
              <span>{t('Already have an account?')}</span>
              <button
                type="button"
                onClick={handleOpenLogin}
                className="min-h-[44px] px-2 py-1 font-black text-amber-700 dark:text-amber-400 hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <span>{t('Log in here')}</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
