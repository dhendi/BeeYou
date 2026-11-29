import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import {
  AppContextType,
  ChildViewType,
  STORAGE_KEY,
  SavedChildProfile,
} from './appContextTypes';
import { useAppNavigationModals } from './useAppNavigationModals';
import { useAppProfileSettings } from './useAppProfileSettings';
import { useAppAdaptabilityState } from './useAppAdaptabilityState';
import {
  exportProfileBackup,
  importProfileBackup,
  resetToDefaults,
} from './appBackupRestore';
import {
  ProfileSnapshot,
  getProfileSnapshot,
  saveProfileSnapshot,
  deleteProfileSnapshot,
  createDefaultProfileSnapshot,
  applySnapshotToLocalStorage,
  markProfileRestorationUnresolved,
  clearProfileRestorationUnresolved,
  isProfileRestorationUnresolved,
} from './profileSnapshotManager';
import {
  beginProfileReconciliation,
  completeProfileReconciliation,
  failProfileReconciliation,
  setProfileConflict,
  isProfileCloudWriteAllowed,
  getProfileReconciliationState,
  invalidateProfileReconciliation,
  setProfileLocalDirty,
  isProfileLocalDirty,
  getLastAcknowledgedRevision,
  setLastAcknowledgedRevision,
} from '../services/profileReconciliationGate';
import { playChime } from '../utils/audio';
import { UserPersona } from '../types';
import { personaToAgeGroup } from '../utils/personaHelpers';
import { syncProfilesToCloud } from '../services/familySync';
import {
  fetchEncryptedProfileSnapshot,
  fetchProfileSnapshotWithStatus,
  ProfileRetrievalResult,
} from '../services/familyCloudProfileService';
import { getStoredFamilyAccount } from '../services/authService';

import { setHapticsEnabled } from '../services/haptics';
import { indexOfflineData } from '../utils/offlineStorage';
import { syncChildStatusToCaregiver } from '../services/caregiverSync';

// Domain Hooks
import { useSpeechEngine } from '../hooks/useSpeechEngine';
import { useSubscriptionState } from '../hooks/useSubscriptionState';
import { useGamificationState } from '../hooks/useGamificationState';
import { useRoutinesSchedule } from '../hooks/useRoutinesSchedule';
import { useAacCommunication } from '../hooks/useAacCommunication';
import { useSensoryToolsState } from '../hooks/useSensoryToolsState';
import { useVisualTimerState } from '../hooks/useVisualTimerState';
import { useCustomToolsState } from '../hooks/useCustomToolsState';
import { useMedicationState } from '../hooks/useMedicationState';
import { useMoodJournalState } from '../hooks/useMoodJournalState';
import { useCycleTrackerState } from '../hooks/useCycleTrackerState';
import { useRecollectionsState } from '../hooks/useRecollectionsState';
import { useThemeState } from '../hooks/useThemeState';
import { useFamilyCloudSync } from '../hooks/useFamilyCloudSync';
import { reconcileAacItems, reconcileRoutines } from '../utils/aacHelpers';

// Re-export types for seamless backward compatibility
export type { ChildViewType, AppContextType };

export const AppContext = createContext<AppContextType | undefined>(undefined);

// Automatically migrate any cached /assets/stickers/*.png paths in localStorage to .webp
if (typeof window !== 'undefined') {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && raw.includes('/assets/stickers/') && raw.includes('.png')) {
      const migrated = raw.replace(/(\/assets\/stickers\/[a-zA-Z0-9_\-\/]+)\.png/g, '$1.webp');
      if (migrated !== raw) {
        localStorage.setItem(STORAGE_KEY, migrated);
      }
    }
  } catch {}
}

export const AppProvider: React.FC<{ children: ReactNode; initialRole?: 'caregiver' | 'child' }> = ({
  children,
  initialRole,
}) => {
  // 1. Navigation & Modal View States
  const nav = useAppNavigationModals(initialRole);

  // 2. Subscription Hook
  const subscriptionState = useSubscriptionState();

  // Apple Kids Category & COPPA Compliant Safe Upgrade Trigger:
  // If in Caregiver Mode, open paywall directly.
  // If in Child Mode, prompt Parental Gate adult verification challenge first!
  const handleSafeTriggerUpgrade = useCallback(
    (reason?: string) => {
      if (nav.isParentMode || initialRole === 'caregiver') {
        subscriptionState.triggerUpgrade(reason);
      } else {
        subscriptionState.triggerUpgrade(reason);
        subscriptionState.setShowPaywallModal(false);
        subscriptionState.setShowParentalGateForPaywall(true);
      }
    },
    [nav.isParentMode, initialRole, subscriptionState]
  );

  // 3. Profile & Settings Hook
  const profileSettings = useAppProfileSettings({
    isPremium: subscriptionState.isPremium,
    triggerUpgrade: handleSafeTriggerUpgrade,
  });

  // 4. Adaptability & Onboarding State Hook
  const adaptability = useAppAdaptabilityState({
    initialRole,
    settings: profileSettings.settings,
    setSettings: profileSettings.setSettings,
    triggerVoicePreload: profileSettings.triggerVoicePreload,
  });

  // 5. Speech Engine Hook
  const speechEngine = useSpeechEngine({
    settings: profileSettings.settings,
    isPremium: subscriptionState.isPremium,
  });

  // 6. Gamification Hook
  const gamification = useGamificationState({
    childName: profileSettings.childProfile.name,
    isPremium: subscriptionState.isPremium,
    soundEffects: profileSettings.settings.soundEffects,
    triggerUpgrade: handleSafeTriggerUpgrade,
    speak: speechEngine.speak,
  });

  // 7. Sensory & Regulation Tools Hook (initialized before routinesSchedule for adaptive spoon sync)
  const sensoryTools = useSensoryToolsState({
    childName: profileSettings.childProfile.name,
    soundEffects: profileSettings.settings.soundEffects,
    activeProfileId: profileSettings.activeProfileId,
  });

  // 8. Routines & Schedule Hook
  const routinesSchedule = useRoutinesSchedule({
    soundEffects: profileSettings.settings.soundEffects,
    isPremium: subscriptionState.isPremium,
    activeProfileId: profileSettings.activeProfileId,
    triggerUpgrade: handleSafeTriggerUpgrade,
    onRoutineCompleted: (routine) => {
      gamification.awardRoutineSticker(routine);
    },
    onStepToggled: (routine, step, willBeCompleted) => {
      sensoryTools.recordStepSpoonTransition(routine, step, willBeCompleted);
    },
  });

  // 9. AAC Communication Hook
  const aacComm = useAacCommunication({
    language: profileSettings.settings.language,
    soundEffects: profileSettings.settings.soundEffects,
    autoSpeakSentence: profileSettings.settings.autoSpeakSentence,
    childName: profileSettings.childProfile.name,
    profileId: profileSettings.activeProfileId,
    currentMood: gamification.currentMood,
    speak: speechEngine.speak,
  });

  // 9b. Persistent Visual & Break Timers Hook
  const visualTimer = useVisualTimerState({
    soundEffects: profileSettings.settings.soundEffects,
    announce: speechEngine.announce,
  });

  // 10. Custom Dashboard Tools & Help Alerts Hook
  const customTools = useCustomToolsState({
    userAgeGroup: adaptability.userAgeGroup,
    soundEffects: profileSettings.settings.soundEffects,
  });

  // 11. Medication Reminders Hook
  const medication = useMedicationState({
    isPremium: subscriptionState.isPremium,
    soundEffects: profileSettings.settings.soundEffects,
    triggerUpgrade: handleSafeTriggerUpgrade,
    awardStars: gamification.awardStars,
    announce: speechEngine.announce,
  });

  // 12. Mood Journal Hook
  const moodJournal = useMoodJournalState({
    soundEffects: profileSettings.settings.soundEffects,
    announce: speechEngine.announce,
  });

  // 13. Cycle Tracker Hook
  const cycleTracker = useCycleTrackerState({
    soundEffects: profileSettings.settings.soundEffects,
    announce: speechEngine.announce,
  });

  // 14. Daily Recollections Hook
  const recollections = useRecollectionsState({
    soundEffects: profileSettings.settings.soundEffects,
    childName: profileSettings.childProfile.name,
    recordEmotion: gamification.recordEmotion,
    awardStars: gamification.awardStars,
    speak: speechEngine.speak,
  });

  // 15. Themes Hook
  const themeState = useThemeState({
    isPremium: subscriptionState.isPremium,
    stars: gamification.earnedStickers.length,
    soundEffects: profileSettings.settings.soundEffects,
    spokenAnnouncements: !!profileSettings.settings.spokenAnnouncements,
    triggerUpgrade: handleSafeTriggerUpgrade,
    deductStars: (amount: number) => gamification.awardStars(-amount),
    speak: speechEngine.speak,
  });

  // 16. Family Cloud Sync Hook
  const familyCloudSync = useFamilyCloudSync({
    userRole: adaptability.userRole,
    isParentMode: nav.isParentMode,
    childName: profileSettings.childProfile.name,
    currentMood: gamification.currentMood,
    childView: nav.childView,
    stars: gamification.earnedStickers.length,
    habitsCompletedToday: gamification.habits.filter((h) => h.completedToday).length,
    totalHabits: gamification.habits.length,
    routines: routinesSchedule.routines,
    adventures: gamification.adventures,
    socialStories: gamification.socialStories,
    aacItems: aacComm.aacItems,
    plansChanged: routinesSchedule.plansChanged,
    savedProfiles: profileSettings.savedProfiles,
    activeProfileId: profileSettings.activeProfileId,
    onRemoteRoutinesSync: (remoteRoutines) => routinesSchedule.setRoutines((prev) => reconcileRoutines(prev, remoteRoutines)),
    onRemoteAdventuresSync: (remoteAdventures) => gamification.setAdventures(remoteAdventures),
    onRemoteSocialStoriesSync: (remoteStories) => gamification.setSocialStories(remoteStories),
    onRemoteAacSync: (remoteAac) => aacComm.setAacItems((prev) => reconcileAacItems(prev, remoteAac)),
    onRemotePlansChangedSync: (plans) => routinesSchedule.syncRemotePlansChanged(plans),
    onRemoteSavedProfilesSync: profileSettings.syncRemoteProfiles,
    speak: speechEngine.speak,
  });

  // Keep haptics enabled status in sync with user settings
  useEffect(() => {
    setHapticsEnabled(profileSettings.settings.hapticsEnabled ?? false);
  }, [profileSettings.settings.hapticsEnabled]);

  // Root Storage Persistence Effect
  useEffect(() => {
    try {
      // Data Minimization: strip PIN and credentials before saving to unencrypted localStorage
      const { pin: _pin, ...safeSettings } = profileSettings.settings;
      const safeChildProfile = { ...profileSettings.childProfile, pin: undefined };

      const stateToSave = {
        aacItems: aacComm.aacItems,
        quickPhrases: aacComm.quickPhrases,
        routines: routinesSchedule.routines,
        plansChanged: routinesSchedule.plansChanged,
        adventures: gamification.adventures,
        skills: gamification.skills,
        habits: gamification.habits,
        socialStories: gamification.socialStories,
        emotionHistory: gamification.emotionHistory,
        currentMood: gamification.currentMood,
        childProfile: safeChildProfile,
        settings: safeSettings,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));

      indexOfflineData({
        aacItems: aacComm.aacItems,
        routines: routinesSchedule.routines,
        socialStories: gamification.socialStories,
        skills: gamification.skills,
        habits: gamification.habits,
        childName: profileSettings.childProfile.name,
      });

      const activeRt = routinesSchedule.routines?.[0];
      const compSteps = activeRt?.steps?.filter((s) => s.completed).length || 0;
      const totSteps = activeRt?.steps.length || 0;
      const nextStep = activeRt?.steps.find((s) => !s.completed);
      const todaySp = sensoryTools.getTodaySpoonEntry();

      syncChildStatusToCaregiver({
        childName: profileSettings.childProfile.name,
        childProfileId: profileSettings.activeProfileId,
        profileId: profileSettings.activeProfileId,
        currentMood: gamification.currentMood,
        habitsCompletedToday: gamification.habits.filter((h) => h.completedToday).length,
        totalHabits: gamification.habits.length,
        routineProgress: activeRt ? {
          routineTitle: activeRt.title,
          completedSteps: compSteps,
          totalSteps: totSteps,
          currentStepTitle: nextStep?.title || 'Completed',
        } : null,
        spoonsRemaining: todaySp ? Math.max(0, todaySp.totalSpoons - todaySp.usedSpoons) : undefined,
        totalSpoons: todaySp?.totalSpoons,
        currentActivity: `In ${
          nav.childView === 'my-day'
            ? 'Visual Schedule'
            : nav.childView === 'aac'
            ? 'AAC Speech Board'
            : nav.childView === 'skills'
            ? 'Life Skills'
            : nav.childView === 'adventures'
            ? 'Life Adventures'
            : nav.childView === 'feelings'
            ? 'Feelings Check-in'
            : 'BeeYou'
        }`,
        stars: gamification.earnedStickers.length,
        isOffline: speechEngine.isOffline,
      });
    } catch (e) {
      console.error('Failed to save state to localStorage:', e);
    }
  }, [
    aacComm.aacItems,
    aacComm.quickPhrases,
    routinesSchedule.routines,
    routinesSchedule.plansChanged,
    gamification.adventures,
    gamification.skills,
    gamification.habits,
    gamification.socialStories,
    gamification.emotionHistory,
    gamification.currentMood,
    gamification.earnedStickers.length,
    profileSettings.childProfile,
    profileSettings.settings,
    nav.childView,
    speechEngine.isOffline,
  ]);

  // Profile Backup & Restore Callbacks
  const handleExportProfileBackup = useCallback(() => {
    if (!subscriptionState.isPremium) {
      subscriptionState.triggerUpgrade('Full Profile & AAC Backup (.json) is exclusive to BeeYou Plus! Upgrade to safeguard and export all custom voice tiles, routines, and child profiles.');
      return null as any;
    }
    return exportProfileBackup({
      childProfile: profileSettings.childProfile,
      settings: profileSettings.settings,
      aacItems: aacComm.aacItems,
      quickPhrases: aacComm.quickPhrases,
      routines: routinesSchedule.routines,
      adventures: gamification.adventures,
      skills: gamification.skills,
      habits: gamification.habits,
      socialStories: gamification.socialStories,
      dailyRecollections: recollections.dailyRecollections,
      medications: medication.medications,
      cycleSettings: cycleTracker.cycleSettings,
      userAgeGroup: adaptability.userAgeGroup,
      enabledFeatures: adaptability.enabledFeatures,
      activeThemeId: themeState.activeTheme?.id || 'classic',
      soundEffects: profileSettings.settings.soundEffects,
    });
  }, [
    subscriptionState.isPremium,
    subscriptionState.triggerUpgrade,
    profileSettings.childProfile,
    profileSettings.settings,
    aacComm.aacItems,
    aacComm.quickPhrases,
    routinesSchedule.routines,
    gamification.adventures,
    gamification.skills,
    gamification.habits,
    gamification.socialStories,
    recollections.dailyRecollections,
    medication.medications,
    cycleTracker.cycleSettings,
    adaptability.userAgeGroup,
    adaptability.enabledFeatures,
    themeState.activeTheme?.id,
  ]);

  const handleImportProfileBackup = useCallback((importedJson: string | object) => {
    if (!subscriptionState.isPremium) {
      subscriptionState.triggerUpgrade('Restoring Profile & AAC backups is exclusive to BeeYou Plus! Upgrade to restore your child\'s custom tiles, schedules, and settings.');
      return { success: false, message: 'BeeYou Plus required.' };
    }
    return importProfileBackup(
      importedJson,
      {
        setChildProfile: profileSettings.setChildProfile,
        setSettings: profileSettings.setSettings,
        setAacItems: aacComm.setAacItems,
        setQuickPhrases: aacComm.setQuickPhrases,
        setRoutines: routinesSchedule.setRoutines,
        setAdventures: gamification.setAdventures,
        setSkills: gamification.setSkills,
        setHabits: gamification.setHabits,
        setSocialStories: gamification.setSocialStories,
        setDailyRecollections: recollections.setDailyRecollections,
        setMedications: medication.setMedications,
        setCycleSettings: cycleTracker.setCycleSettings,
        setUserAgeGroup: adaptability.setUserAgeGroup,
        updateEnabledFeatures: adaptability.updateEnabledFeatures,
        setTheme: themeState.setTheme,
      },
      profileSettings.settings.soundEffects
    );
  }, [
    subscriptionState.isPremium,
    subscriptionState.triggerUpgrade,
    profileSettings.setChildProfile,
    profileSettings.setSettings,
    profileSettings.settings.soundEffects,
    aacComm.setAacItems,
    aacComm.setQuickPhrases,
    routinesSchedule.setRoutines,
    gamification.setAdventures,
    gamification.setSkills,
    gamification.setHabits,
    gamification.setSocialStories,
    recollections.setDailyRecollections,
    medication.setMedications,
    cycleTracker.setCycleSettings,
    adaptability.setUserAgeGroup,
    adaptability.updateEnabledFeatures,
    themeState.setTheme,
  ]);

  const handleResetToDefaults = useCallback(() => {
    return resetToDefaults(profileSettings.settings.soundEffects);
  }, [profileSettings.settings.soundEffects]);

  // Multi-Profile Isolation & Snapshot Coordination
  const isSwitchingProfileRef = useRef(false);

  const [guidesSeen, setGuidesSeen] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('beeyou_guides_seen');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const isGuideSeen = useCallback(
    (tabType: string) => {
      if (guidesSeen.includes(tabType)) return true;
      try {
        if (localStorage.getItem(`beeyou_guide_seen_${tabType}`) === 'true') return true;
        if (
          profileSettings.activeProfileId &&
          localStorage.getItem(`beeyou_guide_seen_${tabType}_${profileSettings.activeProfileId}`) === 'true'
        ) {
          return true;
        }
      } catch {}
      return false;
    },
    [guidesSeen, profileSettings.activeProfileId]
  );

  const markGuideSeen = useCallback(
    (tabType: string) => {
      setGuidesSeen((prev: string[]) => {
        if (prev.includes(tabType)) return prev;
        const next = [...prev, tabType];
        try {
          localStorage.setItem('beeyou_guides_seen', JSON.stringify(next));
          localStorage.setItem(`beeyou_guide_seen_${tabType}`, 'true');
          if (profileSettings.activeProfileId) {
            localStorage.setItem(`beeyou_guide_seen_${tabType}_${profileSettings.activeProfileId}`, 'true');
            const snap = getProfileSnapshot(profileSettings.activeProfileId);
            if (snap) {
              snap.guidesSeen = next;
              saveProfileSnapshot(profileSettings.activeProfileId, snap, true);
            }
          }
        } catch {}
        return next;
      });
    },
    [profileSettings.activeProfileId]
  );

  const takeCurrentSnapshot = useCallback(
    (profileId: string): ProfileSnapshot => {
      const targetProf = profileSettings.savedProfiles.find((p) => p.id === profileId);
      return {
        id: profileId,
        name: profileSettings.childProfile.name || targetProf?.name || 'Child',
        avatarEmoji: targetProf?.avatarEmoji || 'bee',
        updatedAt: new Date().toISOString(),
        childProfile: profileSettings.childProfile,
        settings: profileSettings.settings,
        aacItems: aacComm.aacItems,
        aacFolders: aacComm.aacFolders,
        quickPhrases: aacComm.quickPhrases,
        favoriteSentences: aacComm.favoriteSentences,
        routines: routinesSchedule.routines,
        plansChanged: routinesSchedule.plansChanged,
        medications: medication.medications,
        medicationLogs: medication.medicationLogs,
        dailyRecollections: recollections.dailyRecollections,
        moodJournalEntries: moodJournal.moodJournalEntries,
        currentMood: gamification.currentMood,
        emotionHistory: gamification.emotionHistory,
        cycleSettings: cycleTracker.cycleSettings,
        cycleLogs: cycleTracker.cycleLogs,
        userAgeGroup: adaptability.userAgeGroup,
        enabledFeatures: adaptability.enabledFeatures,
        activeThemeId: themeState.activeTheme?.id || 'theme-classic',
        earnedStickers: gamification.earnedStickers,
        adventures: gamification.adventures,
        skills: gamification.skills,
        habits: gamification.habits,
        socialStories: gamification.socialStories,
        dashboardWidgets: customTools.dashboardWidgets,
        onboardingCompleted: localStorage.getItem('beeyou_onboarding_completed') === 'true',
        guidesSeen,
      };
    },
    [
      profileSettings.childProfile,
      profileSettings.savedProfiles,
      profileSettings.settings,
      aacComm.aacItems,
      aacComm.aacFolders,
      aacComm.quickPhrases,
      aacComm.favoriteSentences,
      routinesSchedule.routines,
      routinesSchedule.plansChanged,
      medication.medications,
      medication.medicationLogs,
      recollections.dailyRecollections,
      moodJournal.moodJournalEntries,
      gamification.currentMood,
      gamification.emotionHistory,
      cycleTracker.cycleSettings,
      cycleTracker.cycleLogs,
      adaptability.userAgeGroup,
      adaptability.enabledFeatures,
      themeState.activeTheme?.id,
      gamification.earnedStickers,
      gamification.adventures,
      gamification.skills,
      gamification.habits,
      gamification.socialStories,
      customTools.dashboardWidgets,
      guidesSeen,
    ]
  );

  const applySnapshot = useCallback(
    (snap: ProfileSnapshot) => {
      if (snap.childProfile) profileSettings.setChildProfile(snap.childProfile);
      if (snap.settings) profileSettings.setSettings(snap.settings);
      if (Array.isArray(snap.aacItems)) aacComm.setAacItems(snap.aacItems);
      if (Array.isArray(snap.aacFolders)) aacComm.setAacFolders(snap.aacFolders);
      if (Array.isArray(snap.quickPhrases)) aacComm.setQuickPhrases(snap.quickPhrases);
      if (Array.isArray(snap.favoriteSentences)) aacComm.setFavoriteSentences(snap.favoriteSentences);
      if (Array.isArray(snap.routines)) routinesSchedule.setRoutines(snap.routines);
      if (snap.plansChanged) routinesSchedule.setPlansChanged(snap.plansChanged);
      if (Array.isArray(snap.medications)) medication.setMedications(snap.medications);
      if (Array.isArray(snap.medicationLogs)) medication.setMedicationLogs(snap.medicationLogs);
      if (Array.isArray(snap.dailyRecollections)) recollections.setDailyRecollections(snap.dailyRecollections);
      if (Array.isArray(snap.moodJournalEntries)) moodJournal.setMoodJournalEntries(snap.moodJournalEntries);
      if (snap.currentMood) gamification.setCurrentMood(snap.currentMood as any);
      if (Array.isArray(snap.emotionHistory)) gamification.setEmotionHistory(snap.emotionHistory);
      if (snap.cycleSettings) cycleTracker.setCycleSettings(snap.cycleSettings);
      if (Array.isArray(snap.cycleLogs)) cycleTracker.setCycleLogs(snap.cycleLogs);
      if (snap.userAgeGroup) adaptability.setUserAgeGroup(snap.userAgeGroup);
      if (snap.enabledFeatures) adaptability.updateEnabledFeatures(snap.enabledFeatures);
      if (snap.activeThemeId) themeState.setTheme(snap.activeThemeId);
      if (Array.isArray(snap.earnedStickers)) gamification.setEarnedStickers(snap.earnedStickers);
      if (Array.isArray(snap.adventures)) gamification.setAdventures(snap.adventures);
      if (Array.isArray(snap.skills)) gamification.setSkills(snap.skills);
      if (Array.isArray(snap.habits)) gamification.setHabits(snap.habits);
      if (Array.isArray(snap.socialStories)) gamification.setSocialStories(snap.socialStories);
      if (Array.isArray(snap.guidesSeen)) setGuidesSeen(snap.guidesSeen);
      if (Array.isArray(snap.dashboardWidgets)) {
        customTools.setDashboardWidgets(snap.dashboardWidgets);
        if (snap.dashboardWidgets.some((w) => w.enabled)) {
          try {
            localStorage.setItem('beeyou_dashboard_customized', 'true');
            localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
          } catch {}
        } else {
          try {
            localStorage.removeItem('beeyou_dashboard_customized');
            localStorage.removeItem('beeyou_dashboard_setup_completed');
          } catch {}
        }
      }

      // Mirror to primary localStorage keys
      applySnapshotToLocalStorage(snap);
    },
    [
      profileSettings.setChildProfile,
      profileSettings.setSettings,
      aacComm.setAacItems,
      aacComm.setAacFolders,
      aacComm.setQuickPhrases,
      aacComm.setFavoriteSentences,
      routinesSchedule.setRoutines,
      routinesSchedule.setPlansChanged,
      medication.setMedications,
      medication.setMedicationLogs,
      recollections.setDailyRecollections,
      moodJournal.setMoodJournalEntries,
      gamification.setCurrentMood,
      gamification.setEmotionHistory,
      cycleTracker.setCycleSettings,
      cycleTracker.setCycleLogs,
      adaptability.setUserAgeGroup,
      adaptability.updateEnabledFeatures,
      themeState.setTheme,
      gamification.setEarnedStickers,
      gamification.setAdventures,
      gamification.setSkills,
      gamification.setHabits,
      gamification.setSocialStories,
      customTools.setDashboardWidgets,
    ]
  );

  const startupRequestIdRef = useRef<number>(0);
  const profileSwitchRequestIdRef = useRef<number>(0);
  const activeReconciliationGenerationRef = useRef<number>(0);
  const activeProfileRef = useRef<string>(profileSettings.activeProfileId);
  activeProfileRef.current = profileSettings.activeProfileId;
  const initialStartupDoneRef = useRef<string>('');
  const isApplyingRemoteSnapshotRef = useRef<boolean>(false);

  const reconcileCloudSnapshotResponse = useCallback(
    ({
      familyCode,
      profileId,
      reqGen,
      result,
      existingLocal,
      targetName,
      targetEmoji,
    }: {
      familyCode: string;
      profileId: string;
      reqGen: number;
      result: ProfileRetrievalResult;
      existingLocal: ProfileSnapshot | null;
      targetName?: string;
      targetEmoji?: string;
    }) => {
      // 1. Confirm original family is still active
      const fam = getStoredFamilyAccount();
      const currentFamily = fam?.familyCode ? fam.familyCode.trim().toUpperCase() : '';
      if (!currentFamily || currentFamily !== familyCode.trim().toUpperCase()) {
        return;
      }

      // 2. Confirm original profile is still selected
      if (activeProfileRef.current !== profileId) {
        return;
      }

      // 3. Confirm current reconciliation gate generation matches reqGen
      const currentGate = getProfileReconciliationState(familyCode, profileId);
      if (currentGate.generation !== reqGen) {
        return;
      }

      // 4. Validate incoming snapshot profile ID if present
      if (result.snapshot) {
        const incomingId = result.snapshot.id || (result.snapshot as any).profileId;
        if (incomingId && incomingId !== profileId) {
          return;
        }
      }

      // 5. Handle retrieval or decryption failure
      if (result.status === 'failed') {
        failProfileReconciliation(familyCode, profileId, reqGen);
        console.warn(`[AppContext] Cloud profile restoration failed for ${profileId}: ${result.error}. Preserving remote data.`);
        return;
      }

      // 6. Handle confirmed missing cloud record
      if (result.status === 'confirmed_missing') {
        const lastAck = getLastAcknowledgedRevision(profileId);
        if (lastAck > 0) {
          // Cloud record confirmed missing but prior acknowledged revision exists:
          // Do not silently reset revision to zero or recreate an empty record; preserve local and flag inconsistency.
          setProfileConflict(familyCode, profileId, 0, reqGen);
          console.warn(`[AppContext] Inconsistency: Cloud record for ${profileId} confirmed missing, but prior acknowledged revision was ${lastAck}. Preserving local.`);
          return;
        }

        // Genuinely new child with no cloud history (lastAck === 0)
        clearProfileRestorationUnresolved(profileId);
        completeProfileReconciliation(familyCode, profileId, 0, reqGen);
        const latestLocal = getProfileSnapshot(profileId) || existingLocal;
        if (latestLocal) {
          saveProfileSnapshot(profileId, latestLocal, true);
        } else {
          const freshSnap = createDefaultProfileSnapshot(
            profileId,
            targetName || profileSettings.childProfile.name || 'Child',
            targetEmoji || profileSettings.childProfile.avatarEmoji || 'bee'
          );
          saveProfileSnapshot(profileId, freshSnap, false);
          applySnapshot(freshSnap);
        }
        return;
      }

      // 7. Handle successfully loaded cloud snapshot
      if (result.status === 'loaded' && result.snapshot) {
        clearProfileRestorationUnresolved(profileId);

        // Validate remote revision as a positive safe integer
        const isRemoteRevValid =
          typeof result.revision === 'number' &&
          Number.isSafeInteger(result.revision) &&
          result.revision > 0;

        if (!isRemoteRevValid) {
          // Remote revision invalid or missing: preserve local, block automatic replacement, mark conflict
          try {
            localStorage.setItem(`beeyou_profile_conflict_${profileId}`, JSON.stringify(result.snapshot));
          } catch {}
          setProfileConflict(familyCode, profileId, 1, reqGen);
          console.warn(`[AppContext] Invalid revision (${result.revision}) for ${profileId}. Preserving local.`);
          return;
        }

        const remoteRev: number = result.revision as number;
        const isDirty = isProfileLocalDirty(profileId);

        // If no genuine local snapshot existed prior to this request:
        if (!existingLocal) {
          if (!isDirty) {
            // Fresh device / cloud-only restoration: apply and persist authoritative cloud snapshot
            isApplyingRemoteSnapshotRef.current = true;
            applySnapshot(result.snapshot);
            saveProfileSnapshot(profileId, result.snapshot, false);
            setProfileLocalDirty(profileId, false);
            completeProfileReconciliation(familyCode, profileId, remoteRev, reqGen);
            setLastAcknowledgedRevision(profileId, remoteRev);
            return;
          } else {
            // User made genuine local edits during loading: preserve local edits and record conflict copy
            try {
              localStorage.setItem(`beeyou_profile_conflict_${profileId}`, JSON.stringify(result.snapshot));
            } catch {}
            setProfileConflict(familyCode, profileId, remoteRev, reqGen);
            console.warn(`[AppContext] Conflict for cloud-only profile ${profileId}: remote revision (${remoteRev}), but local edits occurred during loading. Preserving both.`);
            return;
          }
        }

        // Genuine local snapshot existed prior to request: reconcile with existing local state
        const latestLocal = getProfileSnapshot(profileId) || existingLocal;
        const lastAck = getLastAcknowledgedRevision(profileId);

        // Check if there is a trustworthy acknowledged revision for this existing local snapshot
        if (lastAck <= 0) {
          // No trustworthy acknowledged revision for an existing local snapshot:
          // Treat ordering as ambiguous; preserve both versions instead of guessing.
          try {
            localStorage.setItem(`beeyou_profile_conflict_${profileId}`, JSON.stringify(result.snapshot));
          } catch {}
          setProfileConflict(familyCode, profileId, remoteRev, reqGen);
          console.warn(`[AppContext] Ambiguous cloud data for ${profileId}: local snapshot exists but no trustworthy acknowledged revision (lastAck=${lastAck}). Preserving local and saving conflict copy.`);
          return;
        }

        // Compare remote revision against last acknowledged revision
        if (remoteRev < lastAck) {
          // Remote revision lower than acknowledged: Preserve local. Do not decrease acknowledged revision or permit cloud overwrite.
          // Keep cloud writes blocked because cloud data is stale.
          failProfileReconciliation(familyCode, profileId, reqGen);
          console.warn(`[AppContext] Stale cloud snapshot (${remoteRev} < ${lastAck}) rejected for ${profileId}. Preserving local.`);
          return;
        }

        if (remoteRev === lastAck) {
          if (!isDirty) {
            // Remote revision equal, local clean: Keep local; acknowledge reconciliation without unnecessarily replacing the snapshot.
            completeProfileReconciliation(familyCode, profileId, remoteRev, reqGen);
            setLastAcknowledgedRevision(profileId, remoteRev);
          } else {
            // Remote revision equal, local dirty: Preserve local edits; allow the existing revision-checked transaction to upload them.
            completeProfileReconciliation(familyCode, profileId, remoteRev, reqGen);
            saveProfileSnapshot(profileId, latestLocal, true);
          }
          return;
        }

        // remoteRev > lastAck
        if (!isDirty) {
          // Remote revision greater, local clean: Safely apply newer cloud snapshot and advance acknowledged revision.
          isApplyingRemoteSnapshotRef.current = true;
          applySnapshot(result.snapshot);
          saveProfileSnapshot(profileId, result.snapshot, false);
          setProfileLocalDirty(profileId, false);
          completeProfileReconciliation(familyCode, profileId, remoteRev, reqGen);
          setLastAcknowledgedRevision(profileId, remoteRev);
        } else {
          // Remote revision greater, local dirty: Preserve both versions, mark conflict, block cloud writes.
          try {
            localStorage.setItem(`beeyou_profile_conflict_${profileId}`, JSON.stringify(result.snapshot));
          } catch {}
          setProfileConflict(familyCode, profileId, remoteRev, reqGen);
          console.warn(`[AppContext] Conflict for ${profileId}: remote revision (${remoteRev}) > lastAck (${lastAck}), but local has uncommitted changes. Preserving both.`);
        }
      }
    },
    [applySnapshot, profileSettings.childProfile.name, profileSettings.childProfile.avatarEmoji, profileSettings.savedProfiles]
  );

  // Initialize active profile snapshot on initial mount (checking cloud first if local is absent)
  useEffect(() => {
    const activeId = profileSettings.activeProfileId;
    if (!activeId) return;
    activeProfileRef.current = activeId;
    const fam = getStoredFamilyAccount();
    const familyCode = fam?.familyCode || '';

    const sessionKey = `${familyCode}:${activeId}`;
    if (initialStartupDoneRef.current === sessionKey || isSwitchingProfileRef.current) {
      return;
    }
    initialStartupDoneRef.current = sessionKey;

    const existing = getProfileSnapshot(activeId);

    if (!existing) {
      if (familyCode) {
        const reqGen = beginProfileReconciliation(familyCode, activeId);
        startupRequestIdRef.current = reqGen;
        activeReconciliationGenerationRef.current = reqGen;
        markProfileRestorationUnresolved(activeId);
        fetchProfileSnapshotWithStatus(familyCode, activeId)
          .then((result) => {
            if (activeProfileRef.current !== activeId || startupRequestIdRef.current !== reqGen) {
              return;
            }
            const target = profileSettings.savedProfiles.find((p) => p.id === activeId);
            const targetName = target?.name || profileSettings.childProfile.name || 'Child';
            const targetEmoji = target?.avatarEmoji || profileSettings.childProfile.avatarEmoji || 'bee';
            reconcileCloudSnapshotResponse({
              familyCode,
              profileId: activeId,
              reqGen,
              result,
              existingLocal: null,
              targetName,
              targetEmoji,
            });
          })
          .catch((err) => {
            if (activeProfileRef.current !== activeId || startupRequestIdRef.current !== reqGen) {
              return;
            }
            failProfileReconciliation(familyCode, activeId, reqGen);
            console.warn(`[AppContext] Unexpected error in startup profile restoration for ${activeId}:`, err);
          });
      } else {
        const target = profileSettings.savedProfiles.find((p) => p.id === activeId);
        const targetName = target?.name || profileSettings.childProfile.name || 'Child';
        const targetEmoji = target?.avatarEmoji || profileSettings.childProfile.avatarEmoji || 'bee';
        const snap = createDefaultProfileSnapshot(activeId, targetName, targetEmoji);
        saveProfileSnapshot(activeId, snap, false);
      }
    } else {
      // Local snapshot exists: reconcile with cloud
      if (familyCode) {
        const reqGen = beginProfileReconciliation(familyCode, activeId);
        startupRequestIdRef.current = reqGen;
        activeReconciliationGenerationRef.current = reqGen;
        fetchProfileSnapshotWithStatus(familyCode, activeId)
          .then((result) => {
            if (activeProfileRef.current !== activeId || startupRequestIdRef.current !== reqGen) {
              return;
            }
            const target = profileSettings.savedProfiles.find((p) => p.id === activeId);
            const targetName = target?.name || profileSettings.childProfile.name || 'Child';
            const targetEmoji = target?.avatarEmoji || profileSettings.childProfile.avatarEmoji || 'bee';
            reconcileCloudSnapshotResponse({
              familyCode,
              profileId: activeId,
              reqGen,
              result,
              existingLocal: existing,
              targetName,
              targetEmoji,
            });
          })
          .catch((err) => {
            if (activeProfileRef.current !== activeId || startupRequestIdRef.current !== reqGen) {
              return;
            }
            failProfileReconciliation(familyCode, activeId, reqGen);
            console.warn(`[AppContext] Unexpected error in startup profile restoration for ${activeId}:`, err);
          });
      }
    }
  }, [profileSettings.activeProfileId, applySnapshot, reconcileCloudSnapshotResponse]);

  // Real-time synchronization of remote snapshot changes (e.g. from caregiver phone to child tablet)
  useEffect(() => {
    const handleRemoteSnapshotUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{
        profileId: string;
        snapshot: ProfileSnapshot;
        revision?: number;
        familyCode?: string;
        generation?: number;
      }>;
      if (!customEvent.detail) return;
      const { profileId, snapshot, revision, familyCode: eventFamilyCode, generation: eventGen } = customEvent.detail;

      // 1. Verify the event belongs to the currently authenticated family
      const fam = getStoredFamilyAccount();
      const currentFamily = fam?.familyCode ? fam.familyCode.trim().toUpperCase() : '';
      if (!currentFamily) return;
      if (eventFamilyCode && eventFamilyCode.trim().toUpperCase() !== currentFamily) {
        return;
      }

      // 2. Verify the event belongs to the currently active child profile
      const activeId = profileSettings.activeProfileId;
      if (!activeId || profileId !== activeId || activeProfileRef.current !== profileId) {
        return;
      }

      // 3. Verify no profile switch is in progress
      if (isSwitchingProfileRef.current) {
        return;
      }

      // 4. Verify the current reconciliation generation is valid
      const gateEntry = getProfileReconciliationState(currentFamily, profileId);
      if (eventGen !== undefined) {
        if (eventGen !== gateEntry.generation) return;
        if (activeReconciliationGenerationRef.current > 0 && eventGen !== activeReconciliationGenerationRef.current) return;
      }

      // 5. Verify the reconciliation gate is ready
      if (gateEntry.state !== 'ready' || isProfileRestorationUnresolved(profileId)) {
        return;
      }

      // 6. Verify the remote revision is a valid positive integer
      if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision <= 0) {
        return;
      }
      const remoteRev = revision;

      // 7. Compare the remote revision with the last acknowledged cloud revision
      const lastAck = getLastAcknowledgedRevision(profileId);
      if (remoteRev < lastAck) {
        // Remote revision lower than acknowledged revision: Ignore stale event
        return;
      }
      if (remoteRev === lastAck) {
        // Remote revision equal to acknowledged revision: Ignore duplicate event
        return;
      }

      // 8. Check for uncommitted local changes
      const isDirty = isProfileLocalDirty(profileId);
      if (isDirty) {
        // Remote revision greater, local data dirty: Preserve local data, save remote conflict copy, mark conflict
        try {
          localStorage.setItem(`beeyou_profile_conflict_${profileId}`, JSON.stringify(snapshot));
        } catch {}
        setProfileConflict(currentFamily, profileId, remoteRev, gateEntry.generation);
        console.warn(`[AppContext] Conflict detected for ${profileId} from real-time event. Remote revision: ${remoteRev}, last ack: ${lastAck}`);
        return;
      }

      // Remote revision greater, local data clean: Apply safely and update acknowledged revision
      isApplyingRemoteSnapshotRef.current = true;
      applySnapshot(snapshot);
      saveProfileSnapshot(profileId, snapshot, false);
      setProfileLocalDirty(profileId, false);
      completeProfileReconciliation(currentFamily, profileId, remoteRev, gateEntry.generation);
      setLastAcknowledgedRevision(profileId, remoteRev);
    };

    window.addEventListener('beeyou_remote_snapshot_updated', handleRemoteSnapshotUpdate);
    return () => {
      window.removeEventListener('beeyou_remote_snapshot_updated', handleRemoteSnapshotUpdate);
    };
  }, [profileSettings.activeProfileId, applySnapshot]);

  // Continuously sync active profile state to its dedicated snapshot
  useEffect(() => {
    if (isSwitchingProfileRef.current) return;
    if (isApplyingRemoteSnapshotRef.current) {
      isApplyingRemoteSnapshotRef.current = false;
      return;
    }
    const activeId = profileSettings.activeProfileId;
    if (!activeId) return;
    const fam = getStoredFamilyAccount();
    if (isProfileRestorationUnresolved(activeId)) return;
    if (fam?.familyCode && !isProfileCloudWriteAllowed(fam.familyCode, activeId)) return;
    const snap = takeCurrentSnapshot(activeId);
    saveProfileSnapshot(activeId, snap);
  }, [profileSettings.activeProfileId, takeCurrentSnapshot]);

  const handleSwitchChildProfile = useCallback(
    (profileId: string) => {
      const fam = getStoredFamilyAccount();
      const familyCode = fam?.familyCode || '';
      const gateState = familyCode ? getProfileReconciliationState(familyCode, profileId).state : 'ready';
      const isFailedOrUnresolved = gateState === 'failed' || isProfileRestorationUnresolved(profileId);

      if (profileId === profileSettings.activeProfileId && !isFailedOrUnresolved) {
        return;
      }
      isSwitchingProfileRef.current = true;
      activeProfileRef.current = profileId;
      const reqGen = familyCode ? beginProfileReconciliation(familyCode, profileId) : ++profileSwitchRequestIdRef.current;
      profileSwitchRequestIdRef.current = reqGen;
      activeReconciliationGenerationRef.current = reqGen;
      if (familyCode) {
        initialStartupDoneRef.current = `${familyCode}:${profileId}`;
      }

      // 1. Snapshot current profile state before switching (only if not an unresolved restoration placeholder)
      if (
        profileSettings.activeProfileId &&
        !isProfileRestorationUnresolved(profileSettings.activeProfileId)
      ) {
        const currentSnap = takeCurrentSnapshot(profileSettings.activeProfileId);
        saveProfileSnapshot(profileSettings.activeProfileId, currentSnap);
      }

      // 2. Find target profile entry
      const target = profileSettings.savedProfiles.find((p) => p.id === profileId);
      const targetName = target?.name || 'Child';
      const targetEmoji = target?.avatarEmoji || 'bee';

      // 3. Load or create target snapshot (checking cloud first before creating default)
      let targetSnap = getProfileSnapshot(profileId);

      if (!targetSnap) {
        if (familyCode) {
          markProfileRestorationUnresolved(profileId);
          fetchProfileSnapshotWithStatus(familyCode, profileId)
            .then((result) => {
              if (activeProfileRef.current !== profileId || profileSwitchRequestIdRef.current !== reqGen) {
                return;
              }
              reconcileCloudSnapshotResponse({
                familyCode,
                profileId,
                reqGen,
                result,
                existingLocal: null,
                targetName,
                targetEmoji,
              });
            })
            .catch((err) => {
              if (activeProfileRef.current !== profileId || profileSwitchRequestIdRef.current !== reqGen) {
                return;
              }
              failProfileReconciliation(familyCode, profileId, reqGen);
              console.warn(`[AppContext] Cloud profile restoration failed for ${profileId}:`, err);
            });
        }
        // In-memory provisional snapshot for UI loading display only; NEVER save placeholder to localStorage
        targetSnap = createDefaultProfileSnapshot(profileId, targetName, targetEmoji);
      } else {
        // If local snapshot exists, verify in background whether remote has newer changes
        if (familyCode) {
          fetchProfileSnapshotWithStatus(familyCode, profileId)
            .then((result) => {
              if (activeProfileRef.current !== profileId || profileSwitchRequestIdRef.current !== reqGen) {
                return;
              }
              reconcileCloudSnapshotResponse({
                familyCode,
                profileId,
                reqGen,
                result,
                existingLocal: targetSnap,
                targetName,
                targetEmoji,
              });
            })
            .catch((err) => {
              if (activeProfileRef.current !== profileId || profileSwitchRequestIdRef.current !== reqGen) {
                return;
              }
              failProfileReconciliation(familyCode, profileId, reqGen);
              console.warn(`[AppContext] Cloud profile restoration failed for ${profileId}:`, err);
            });
        }
      }

      // 4. Update active profile ID
      profileSettings.setActiveProfileId(profileId);

      // 5. Apply target profile's snapshot to all states and localStorage
      applySnapshot(targetSnap);

      // Sync active profile switch to Firebase Cloud
      syncProfilesToCloud(profileSettings.savedProfiles, profileId).catch((err) => {
        console.warn('Failed to sync active profile switch to cloud:', err);
      });

      // 6. Check target profile's onboarding status
      if (targetSnap.onboardingCompleted === false) {
        try {
          sessionStorage.removeItem('beeyou_onboarding_current_step');
          sessionStorage.removeItem('beeyou_onboarding_name');
          sessionStorage.removeItem('beeyou_onboarding_persona');
          sessionStorage.removeItem('beeyou_onboarding_pairing');
          localStorage.setItem('beeyou_onboarding_completed', 'false');
        } catch {}
        adaptability.setShowOnboardingModal(true);
        if (nav.isParentMode) {
          nav.setIsParentMode(false);
        }
        nav.setChildView('home');
      } else {
        try {
          localStorage.setItem('beeyou_onboarding_completed', 'true');
        } catch {}
        adaptability.setShowOnboardingModal(false);
      }

      if (profileSettings.settings.soundEffects) {
        playChime('tap');
      }

      isSwitchingProfileRef.current = false;
    },
    [
      profileSettings.activeProfileId,
      profileSettings.savedProfiles,
      profileSettings.setActiveProfileId,
      profileSettings.settings.soundEffects,
      takeCurrentSnapshot,
      applySnapshot,
      adaptability.setShowOnboardingModal,
      nav.isParentMode,
      nav.setIsParentMode,
      nav.setChildView,
      reconcileCloudSnapshotResponse,
    ]
  );

  const handleAddChildProfile = useCallback(
    (name: string, avatarEmoji = 'bee', persona: UserPersona = 'child'): boolean => {
      const cleanName = name.trim() || `Profile ${profileSettings.savedProfiles.length + 1}`;
      if (!subscriptionState.isPremium && profileSettings.savedProfiles.length >= 1) {
        subscriptionState.triggerUpgrade(
          'BeeYou Basic includes 1 profile. Upgrade to BeeYou Plus to create up to 5 profiles for siblings, classroom students, or Home vs. School setups!'
        );
        return false;
      }
      if (profileSettings.savedProfiles.length >= 5) {
        return false;
      }

      isSwitchingProfileRef.current = true;

      // 1. Snapshot current profile before creating new one
      if (profileSettings.activeProfileId) {
        const currentSnap = takeCurrentSnapshot(profileSettings.activeProfileId);
        saveProfileSnapshot(profileSettings.activeProfileId, currentSnap);
      }

      // 2. Create clean default snapshot for new profile with onboardingCompleted: true
      const newId = `profile-${Date.now()}`;
      const newSnap = createDefaultProfileSnapshot(newId, cleanName, avatarEmoji);
      newSnap.onboardingCompleted = true;
      if (newSnap.childProfile) {
        newSnap.childProfile.onboardingCompleted = true;
      }
      if (persona) {
        newSnap.userAgeGroup = personaToAgeGroup(persona);
      }
      const fam = getStoredFamilyAccount();
      if (fam?.familyCode) {
        completeProfileReconciliation(fam.familyCode, newId, 1);
      }
      clearProfileRestorationUnresolved(newId);
      saveProfileSnapshot(newId, newSnap);

      // 3. Add to saved profiles list
      const newEntry: SavedChildProfile = {
        id: newId,
        name: cleanName,
        avatarEmoji,
        voicePersona: 'system',
        profileData: newSnap.childProfile,
      };
      const updatedProfiles = [...profileSettings.savedProfiles, newEntry];
      profileSettings.setSavedProfiles(updatedProfiles);

      // 4. Switch to new profile immediately
      applySnapshot(newSnap);
      profileSettings.setActiveProfileId(newId);

      // 5. Instantly synchronize new profile to Firebase Cloud RTDB
      syncProfilesToCloud(updatedProfiles, newId).catch((err) => {
        console.warn('Failed to sync new profile to cloud:', err);
      });

      if (profileSettings.settings.soundEffects) {
        playChime('star');
      }

      isSwitchingProfileRef.current = false;

      return true;
    },
    [
      subscriptionState.isPremium,
      subscriptionState.triggerUpgrade,
      profileSettings.savedProfiles,
      profileSettings.activeProfileId,
      profileSettings.setSavedProfiles,
      profileSettings.setActiveProfileId,
      profileSettings.settings.soundEffects,
      takeCurrentSnapshot,
      applySnapshot,
    ]
  );

  const handleDeleteChildProfile = useCallback(
    (profileId: string) => {
      if (profileSettings.savedProfiles.length <= 1) return;

      deleteProfileSnapshot(profileId);
      const fam = getStoredFamilyAccount();
      if (fam?.familyCode) {
        invalidateProfileReconciliation(fam.familyCode, profileId);
      }

      const remaining = profileSettings.savedProfiles.filter((p) => p.id !== profileId);
      profileSettings.setSavedProfiles(remaining);

      // If active profile was deleted, switch to first remaining profile
      let nextActiveId = profileSettings.activeProfileId;
      if (profileSettings.activeProfileId === profileId && remaining.length > 0) {
        isSwitchingProfileRef.current = true;
        const nextProfile = remaining[0];
        nextActiveId = nextProfile.id;
        let targetSnap = getProfileSnapshot(nextProfile.id);
        if (!targetSnap) {
          targetSnap = createDefaultProfileSnapshot(nextProfile.id, nextProfile.name, nextProfile.avatarEmoji);
          saveProfileSnapshot(nextProfile.id, targetSnap);
        }
        applySnapshot(targetSnap);
        profileSettings.setActiveProfileId(nextActiveId);
        isSwitchingProfileRef.current = false;
      }

      // Sync remaining profiles and active ID to Firebase Cloud RTDB
      syncProfilesToCloud(remaining, nextActiveId).catch((err) => {
        console.warn('Failed to sync deleted profile to cloud:', err);
      });

      if (profileSettings.settings.soundEffects) {
        playChime('clear');
      }
    },
    [
      profileSettings.savedProfiles,
      profileSettings.activeProfileId,
      profileSettings.setSavedProfiles,
      profileSettings.setActiveProfileId,
      profileSettings.settings.soundEffects,
      applySnapshot,
    ]
  );

  const contextValue: AppContextType = {
    // Navigation & Views
    childView: nav.childView,
    setChildView: nav.setChildView,
    activeAdventureId: nav.activeAdventureId,
    setActiveAdventureId: nav.setActiveAdventureId,
    activeSkillId: nav.activeSkillId,
    setActiveSkillId: nav.setActiveSkillId,
    activeStoryId: nav.activeStoryId,
    setActiveStoryId: nav.setActiveStoryId,
    isParentMode: nav.isParentMode,
    setIsParentMode: nav.setIsParentMode,
    showPinModal: nav.showPinModal,
    setShowPinModal: nav.setShowPinModal,
    showWhosUsingModal: nav.showWhosUsingModal,
    setShowWhosUsingModal: nav.setShowWhosUsingModal,
    showQuickPhrasesDrawer: nav.showQuickPhrasesDrawer,
    setShowQuickPhrasesDrawer: nav.setShowQuickPhrasesDrawer,
    showCopingToolkit: nav.showCopingToolkit,
    setShowCopingToolkit: nav.setShowCopingToolkit,
    copingToolkitTab: nav.copingToolkitTab,
    setCopingToolkitTab: nav.setCopingToolkitTab,
    openCopingToolkit: nav.openCopingToolkit,
    showPlansChangedModal: nav.showPlansChangedModal,
    setShowPlansChangedModal: nav.setShowPlansChangedModal,
    showMorningBrief: nav.showMorningBrief,
    setShowMorningBrief: nav.setShowMorningBrief,
    showCaregiverModal: nav.showCaregiverModal,
    setShowCaregiverModal: nav.setShowCaregiverModal,
    showCaregiverAlertModal: nav.showCaregiverAlertModal,
    setShowCaregiverAlertModal: nav.setShowCaregiverAlertModal,
    showFamilyAuthModal: nav.showFamilyAuthModal,
    setShowFamilyAuthModal: nav.setShowFamilyAuthModal,
    authInitialTab: nav.authInitialTab,
    openFamilyAuthModal: nav.openFamilyAuthModal,
    showAboutMeModal: nav.showAboutMeModal,
    setShowAboutMeModal: nav.setShowAboutMeModal,
    incomingCaregiverMessage: familyCloudSync.incomingCaregiverMessage,
    dismissIncomingCaregiverMessage: familyCloudSync.dismissIncomingCaregiverMessage,
    activeContextTopic: nav.activeContextTopic,
    setActiveContextTopic: nav.setActiveContextTopic,

    // Real-time Caregiver Connection & Cross-Device Sync
    connectionStatus: familyCloudSync.connectionStatus,
    isCaregiverConnected: familyCloudSync.isCaregiverConnected,

    // TTS & Offline Engine
    isSpeaking: speechEngine.isSpeaking,
    isPreparingSpeech: speechEngine.isPreparingSpeech,
    speakingText: speechEngine.speakingText,
    isOffline: speechEngine.isOffline,
    stopSpeaking: speechEngine.stopSpeaking,
    offlineVoices: speechEngine.offlineVoices,

    // AAC & Voice
    aacItems: aacComm.aacItems,
    setAacItems: aacComm.setAacItems,
    aacFolders: aacComm.aacFolders,
    setAacFolders: aacComm.setAacFolders,
    addAacFolder: aacComm.addAacFolder,
    updateAacFolder: aacComm.updateAacFolder,
    deleteAacFolder: aacComm.deleteAacFolder,
    sentence: aacComm.sentence,
    setSentence: aacComm.setSentence,
    quickPhrases: aacComm.quickPhrases,
    favoriteSentences: aacComm.favoriteSentences,
    showAacGuideModal: aacComm.showAacGuideModal,
    setShowAacGuideModal: aacComm.setShowAacGuideModal,
    showMyDayGuideModal: routinesSchedule.showMyDayGuideModal,
    setShowMyDayGuideModal: routinesSchedule.setShowMyDayGuideModal,
    speak: speechEngine.speak,
    announce: speechEngine.announce,
    addToSentence: aacComm.addToSentence,
    speakSentence: aacComm.speakSentence,
    clearSentence: aacComm.clearSentence,
    removeLastFromSentence: aacComm.removeLastFromSentence,
    removeSentenceItemAtIndex: aacComm.removeSentenceItemAtIndex,
    saveSentenceAsQuickPhrase: aacComm.saveSentenceAsQuickPhrase,
    addFavoriteSentence: aacComm.addFavoriteSentence,
    deleteFavoriteSentence: aacComm.deleteFavoriteSentence,
    togglePinFavoriteSentence: aacComm.togglePinFavoriteSentence,
    recordSentenceSpoken: aacComm.recordSentenceSpoken,
    addAacItem: aacComm.addAacItem,
    updateAacItem: aacComm.updateAacItem,
    toggleAacFavorite: aacComm.toggleAacFavorite,
    importAacPack: aacComm.importAacPack,
    upgradeAllAacToClinicalSymbols: aacComm.upgradeAllAacToClinicalSymbols,
    deleteAacItem: aacComm.deleteAacItem,
    addQuickPhrase: aacComm.addQuickPhrase,
    updateQuickPhrase: aacComm.updateQuickPhrase,
    deleteQuickPhrase: aacComm.deleteQuickPhrase,

    // Routines & My Day
    routines: routinesSchedule.routines,
    setRoutines: routinesSchedule.setRoutines,
    resetRoutines: routinesSchedule.resetRoutines,
    showScheduleSetupModal: routinesSchedule.showScheduleSetupModal,
    setShowScheduleSetupModal: routinesSchedule.setShowScheduleSetupModal,
    isLowSpoonMode: routinesSchedule.isLowSpoonMode,
    setIsLowSpoonMode: routinesSchedule.setIsLowSpoonMode,
    lowSpoonViewFilter: routinesSchedule.lowSpoonViewFilter,
    setLowSpoonViewFilter: routinesSchedule.setLowSpoonViewFilter,
    toggleLowSpoonMode: routinesSchedule.toggleLowSpoonMode,
    activeRoutineTimer: routinesSchedule.activeRoutineTimer,
    startRoutineTimer: routinesSchedule.startRoutineTimer,
    selectRoutineTimerStep: routinesSchedule.selectRoutineTimerStep,
    toggleRoutineTimerPlayPause: routinesSchedule.toggleRoutineTimerPlayPause,
    advanceRoutineTimerStep: routinesSchedule.advanceRoutineTimerStep,
    addRoutineTimerGraceTime: routinesSchedule.addRoutineTimerGraceTime,
    startRoutineTimerWhenReady: routinesSchedule.startRoutineTimerWhenReady,
    stopRoutineTimer: routinesSchedule.stopRoutineTimer,
    toggleRoutineStep: routinesSchedule.toggleRoutineStep,
    skipRoutineStepForRest: routinesSchedule.skipRoutineStepForRest,
    resetRoutine: routinesSchedule.resetRoutine,
    addRoutine: routinesSchedule.addRoutine,
    updateRoutine: routinesSchedule.updateRoutine,
    deleteRoutine: routinesSchedule.deleteRoutine,
    toggleFirstThen: routinesSchedule.toggleFirstThen,
    autoAdvanceRoutineSteps: routinesSchedule.autoAdvanceRoutineSteps,
    toggleAutoAdvanceRoutineSteps: routinesSchedule.toggleAutoAdvanceRoutineSteps,
    routineStreakStats: routinesSchedule.routineStreakStats,
    getRoutineAdherenceStats: routinesSchedule.getRoutineAdherenceStats,

    // Plans Changed
    plansChanged: routinesSchedule.plansChanged,
    activatePlansChanged: routinesSchedule.activatePlansChanged,
    applyPlansChangedToRoutine: routinesSchedule.applyPlansChangedToRoutine,
    dismissPlansChanged: routinesSchedule.dismissPlansChanged,

    // Adventures
    adventures: gamification.adventures,
    addAdventure: gamification.addAdventure,
    updateAdventure: gamification.updateAdventure,
    deleteAdventure: gamification.deleteAdventure,
    completeAdventure: gamification.completeAdventure,
    toggleAdventureStep: gamification.toggleAdventureStep,
    resetAdventureSteps: gamification.resetAdventureSteps,

    // Skills
    skills: gamification.skills,
    toggleSkillStep: gamification.toggleSkillStep,
    completeSkill: gamification.completeSkill,
    resetSkill: gamification.resetSkill,
    addSkill: gamification.addSkill,
    updateSkill: gamification.updateSkill,

    // Daily Habits
    habits: gamification.habits,
    toggleHabit: gamification.toggleHabit,
    incrementHabitCount: gamification.incrementHabitCount,
    addHabit: gamification.addHabit,
    deleteHabit: gamification.deleteHabit,

    // Emotions
    emotionHistory: gamification.emotionHistory,
    currentMood: gamification.currentMood,
    recordEmotion: gamification.recordEmotion,

    // Social Stories
    socialStories: gamification.socialStories,
    addSocialStory: gamification.addSocialStory,
    updateSocialStory: gamification.updateSocialStory,
    deleteSocialStory: gamification.deleteSocialStory,

    awardStars: gamification.awardStars,

    // Profile & Settings
    childProfile: profileSettings.childProfile,
    updateChildProfile: profileSettings.updateChildProfile,
    savedProfiles: profileSettings.savedProfiles,
    activeProfileId: profileSettings.activeProfileId,
    switchChildProfile: handleSwitchChildProfile,
    addChildProfile: handleAddChildProfile,
    deleteChildProfile: handleDeleteChildProfile,
    syncRemoteProfiles: profileSettings.syncRemoteProfiles,
    settings: profileSettings.settings,
    updateSettings: profileSettings.updateSettings,
    triggerVoicePreload: profileSettings.triggerVoicePreload,
    voiceLoadingState: profileSettings.voiceLoadingState,
    setVoiceLoadingState: profileSettings.setVoiceLoadingState,
    currentLanguage: profileSettings.currentLanguage,

    // Digital Routine Stickers & Rewards
    earnedStickers: gamification.earnedStickers,
    newlyAwardedSticker: gamification.newlyAwardedSticker,
    awardRoutineSticker: gamification.awardRoutineSticker,
    awardSocialStorySticker: gamification.awardSocialStorySticker,
    dismissStickerCelebration: gamification.dismissStickerCelebration,

    // Daily Mood & Recollection
    dailyRecollections: recollections.dailyRecollections,
    setDailyRecollections: recollections.setDailyRecollections,
    showRecollectionModal: recollections.showRecollectionModal,
    setShowRecollectionModal: recollections.setShowRecollectionModal,
    addDailyRecollection: recollections.addDailyRecollection,
    updateDailyRecollection: recollections.updateDailyRecollection,
    deleteDailyRecollection: recollections.deleteDailyRecollection,
    clearAllDailyRecollections: recollections.clearAllDailyRecollections,

    // Themes & Customization
    themes: themeState.themes,
    activeThemeId: themeState.activeThemeId,
    activeTheme: themeState.activeTheme,
    setTheme: themeState.setTheme,
    buyTheme: themeState.buyTheme,
    createCustomTheme: themeState.createCustomTheme,
    updateCustomTheme: themeState.updateCustomTheme,
    updateTheme: themeState.updateTheme,
    resetThemeToPreset: themeState.resetThemeToPreset,
    deleteCustomTheme: themeState.deleteCustomTheme,
    showThemeModal: themeState.showThemeModal,
    setShowThemeModal: themeState.setShowThemeModal,
    editingThemeId: themeState.editingThemeId,
    setEditingThemeId: themeState.setEditingThemeId,

    // Onboarding & Multi-Age Adaptability & Role
    userPersona: adaptability.userPersona,
    setUserPersona: adaptability.setUserPersona,
    userAgeGroup: adaptability.userAgeGroup,
    setUserAgeGroup: adaptability.setUserAgeGroup,
    userRole: adaptability.userRole,
    setUserRole: adaptability.setUserRole,
    emergencyContact: familyCloudSync.emergencyContact,
    setEmergencyContact: familyCloudSync.setEmergencyContact,
    caregiverPermissions: familyCloudSync.caregiverPermissions,
    updateCaregiverPermissions: familyCloudSync.updateCaregiverPermissions,
    linkedDeviceCode: familyCloudSync.linkedDeviceCode,
    setLinkedDeviceCode: familyCloudSync.setLinkedDeviceCode,
    enabledFeatures: adaptability.enabledFeatures,
    updateEnabledFeatures: adaptability.updateEnabledFeatures,
    toggleFeature: adaptability.toggleFeature,
    showOnboardingModal: adaptability.showOnboardingModal,
    setShowOnboardingModal: adaptability.setShowOnboardingModal,
    reopenOnboarding: adaptability.reopenOnboarding,
    showPostOnboardingSpotlight: adaptability.showPostOnboardingSpotlight,
    setShowPostOnboardingSpotlight: adaptability.setShowPostOnboardingSpotlight,

    // Medication Reminders & Health Supply
    medications: medication.medications,
    medicationLogs: medication.medicationLogs,
    showMedicationModal: medication.showMedicationModal,
    setShowMedicationModal: medication.setShowMedicationModal,
    addMedication: medication.addMedication,
    updateMedication: medication.updateMedication,
    deleteMedication: medication.deleteMedication,
    takeMedicationDose: medication.takeMedicationDose,
    undoMedicationDose: medication.undoMedicationDose,
    restockMedication: medication.restockMedication,

    // Mood Journal
    moodJournalEntries: moodJournal.moodJournalEntries,
    addMoodJournalEntry: moodJournal.addMoodJournalEntry,
    updateMoodJournalEntry: moodJournal.updateMoodJournalEntry,
    deleteMoodJournalEntry: moodJournal.deleteMoodJournalEntry,
    showMoodJournalModal: moodJournal.showMoodJournalModal,
    setShowMoodJournalModal: moodJournal.setShowMoodJournalModal,

    // Cycle Tracker
    cycleSettings: cycleTracker.cycleSettings,
    updateCycleSettings: cycleTracker.updateCycleSettings,
    cycleLogs: cycleTracker.cycleLogs,
    logCycleDay: cycleTracker.logCycleDay,
    deleteCycleLog: cycleTracker.deleteCycleLog,
    showCycleTrackerModal: cycleTracker.showCycleTrackerModal,
    setShowCycleTrackerModal: cycleTracker.setShowCycleTrackerModal,
    getCyclePhaseInfo: cycleTracker.getCyclePhaseInfo,

    // Subscription & Membership Tiering
    subscription: subscriptionState.subscription,
    isPremium: subscriptionState.isPremium,
    isRestoring: subscriptionState.isRestoring,
    isPurchasing: subscriptionState.isPurchasing,
    startFreeTrial: subscriptionState.startFreeTrial,
    activateSubscription: subscriptionState.activateSubscription,
    cancelSubscription: subscriptionState.cancelSubscription,
    restorePurchases: subscriptionState.restorePurchases,
    purchaseSubscription: subscriptionState.purchaseSubscription,
    setSubscriptionTier: subscriptionState.setSubscriptionTier,
    setBillingCycle: subscriptionState.setBillingCycle,
    showPaywallModal: subscriptionState.showPaywallModal,
    setShowPaywallModal: subscriptionState.setShowPaywallModal,
    showParentalGateForPaywall: subscriptionState.showParentalGateForPaywall,
    setShowParentalGateForPaywall: subscriptionState.setShowParentalGateForPaywall,
    paywallTriggerReason: subscriptionState.paywallTriggerReason,
    triggerUpgrade: handleSafeTriggerUpgrade,
    getTrialDaysRemaining: subscriptionState.getTrialDaysRemaining,

    // Emergency Sensory Red Button & Safe Mode
    emergencyMode: sensoryTools.emergencyMode,
    setEmergencyMode: sensoryTools.setEmergencyMode,
    showEmergencyModal: sensoryTools.showEmergencyModal,
    setShowEmergencyModal: sensoryTools.setShowEmergencyModal,
    activateEmergencyMode: sensoryTools.activateEmergencyMode,
    deactivateEmergencyMode: sensoryTools.deactivateEmergencyMode,
    isSafeModeActive: sensoryTools.isSafeModeActive,
    activateSafeMode: sensoryTools.activateSafeMode,
    deactivateSafeMode: sensoryTools.deactivateSafeMode,

    // Incredible 5-Point Scale
    fivePointSettings: sensoryTools.fivePointSettings,
    updateFivePointSettings: sensoryTools.updateFivePointSettings,
    updateFivePointLevel: sensoryTools.updateFivePointLevel,
    showFivePointModal: sensoryTools.showFivePointModal,
    setShowFivePointModal: sensoryTools.setShowFivePointModal,

    // Decision Wheel
    decisionWheelConfig: sensoryTools.decisionWheelConfig,
    updateDecisionWheelConfig: sensoryTools.updateDecisionWheelConfig,
    showDecisionWheelModal: sensoryTools.showDecisionWheelModal,
    setShowDecisionWheelModal: sensoryTools.setShowDecisionWheelModal,

    // Communication Passport
    communicationPassport: sensoryTools.communicationPassport,
    updateCommunicationPassport: sensoryTools.updateCommunicationPassport,
    showPassportModal: sensoryTools.showPassportModal,
    setShowPassportModal: sensoryTools.setShowPassportModal,

    // Spoon Theory Budget
    spoonEntries: sensoryTools.spoonEntries,
    addSpoonEntry: sensoryTools.addSpoonEntry,
    updateSpoonEntry: sensoryTools.updateSpoonEntry,
    getTodaySpoonEntry: sensoryTools.getTodaySpoonEntry,
    showSpoonModal: sensoryTools.showSpoonModal,
    setShowSpoonModal: sensoryTools.setShowSpoonModal,
    adaptiveSpoonDepletion: sensoryTools.adaptiveSpoonDepletion,
    setAdaptiveSpoonDepletion: sensoryTools.setAdaptiveSpoonDepletion,
    lastSpoonToast: sensoryTools.lastSpoonToast,
    dismissSpoonToast: sensoryTools.dismissSpoonToast,
    rechargeTodaySpoons: sensoryTools.rechargeTodaySpoons,

    // Visual Pie Clock, Fidget & Calm Paint
    showPieTimerModal: sensoryTools.showPieTimerModal,
    setShowPieTimerModal: sensoryTools.setShowPieTimerModal,
    showFidgetModal: sensoryTools.showFidgetModal,
    setShowFidgetModal: sensoryTools.setShowFidgetModal,
    showCalmPaintModal: sensoryTools.showCalmPaintModal,
    setShowCalmPaintModal: sensoryTools.setShowCalmPaintModal,
    showFluidSandboxModal: sensoryTools.showFluidSandboxModal,
    setShowFluidSandboxModal: sensoryTools.setShowFluidSandboxModal,
    showTiltSandModal: sensoryTools.showTiltSandModal,
    setShowTiltSandModal: sensoryTools.setShowTiltSandModal,
    showWidgetStudioModal: sensoryTools.showWidgetStudioModal,
    setShowWidgetStudioModal: sensoryTools.setShowWidgetStudioModal,

    // Persistent Visual & Break Countdown Timers
    activeVisualTimer: visualTimer.activeVisualTimer,
    startVisualTimer: visualTimer.startVisualTimer,
    pauseVisualTimer: visualTimer.pauseVisualTimer,
    resumeVisualTimer: visualTimer.resumeVisualTimer,
    resetVisualTimer: visualTimer.resetVisualTimer,
    adjustVisualTimerMinutes: visualTimer.adjustVisualTimerMinutes,
    setVisualTimerChime: visualTimer.setVisualTimerChime,
    visualTimerAlertSound: visualTimer.visualTimerAlertSound,
    setVisualTimerAlertSound: visualTimer.setVisualTimerAlertSound,
    clearVisualTimer: visualTimer.clearVisualTimer,
    stopVisualTimerAlarm: visualTimer.stopVisualTimerAlarm,

    // AAC Context Scene & Keyboard
    aacActiveScene: aacComm.aacActiveScene,
    setAacActiveScene: aacComm.setAacActiveScene,
    showAacKeyboardModal: aacComm.showAacKeyboardModal,
    setShowAacKeyboardModal: aacComm.setShowAacKeyboardModal,

    // Accessibility
    showAccessibilityModal: sensoryTools.showAccessibilityModal,
    setShowAccessibilityModal: sensoryTools.setShowAccessibilityModal,

    // Customizable Dashboard
    dashboardWidgets: customTools.dashboardWidgets,
    setDashboardWidgets: customTools.setDashboardWidgets,
    toggleDashboardWidget: customTools.toggleDashboardWidget,
    reorderDashboardWidgets: customTools.reorderDashboardWidgets,
    resetDashboardWidgets: customTools.resetDashboardWidgets,
    showDashboardCustomizer: customTools.showDashboardCustomizer,
    setShowDashboardCustomizer: customTools.setShowDashboardCustomizer,

    // First-Time Guide Walkthroughs
    isGuideSeen,
    markGuideSeen,

    // Help Alerts & Caregiver Responses
    helpAlertPresets: customTools.helpAlertPresets,
    addHelpAlertPreset: customTools.addHelpAlertPreset,
    updateHelpAlertPreset: customTools.updateHelpAlertPreset,
    deleteHelpAlertPreset: customTools.deleteHelpAlertPreset,
    resetHelpAlertPresets: customTools.resetHelpAlertPresets,
    caregiverResponses: customTools.caregiverResponses,
    addCaregiverResponse: customTools.addCaregiverResponse,
    updateCaregiverResponse: customTools.updateCaregiverResponse,
    deleteCaregiverResponse: customTools.deleteCaregiverResponse,
    resetCaregiverResponses: customTools.resetCaregiverResponses,
    showEditAlertsModal: customTools.showEditAlertsModal,
    setShowEditAlertsModal: customTools.setShowEditAlertsModal,

    // Calm Down Tools & Breathing Pacer
    calmStrategies: customTools.calmStrategies,
    addCalmStrategy: customTools.addCalmStrategy,
    updateCalmStrategy: customTools.updateCalmStrategy,
    deleteCalmStrategy: customTools.deleteCalmStrategy,
    resetCalmStrategies: customTools.resetCalmStrategies,
    breathingConfig: customTools.breathingConfig,
    updateBreathingConfig: customTools.updateBreathingConfig,
    resetBreathingConfig: customTools.resetBreathingConfig,
    showEditCalmModal: customTools.showEditCalmModal,
    setShowEditCalmModal: customTools.setShowEditCalmModal,

    // Printable Schedules
    showPrintScheduleModal: nav.showPrintScheduleModal,
    setShowPrintScheduleModal: nav.setShowPrintScheduleModal,
    printScheduleConfig: nav.printScheduleConfig,
    openPrintSchedule: nav.openPrintSchedule,

    // Backup & Restore
    exportProfileBackup: handleExportProfileBackup,
    importProfileBackup: handleImportProfileBackup,

    // Utilities
    resetToDefaults: handleResetToDefaults,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
