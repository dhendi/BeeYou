import React from 'react';
import {
  AACItem,
  AACFolder,
  QuickPhrase,
  FavoriteSentence,
  Routine,
  ActiveRoutineTimer,
  ActiveVisualTimer,
  TimerAlertSound,
  LifeAdventure,
  LifeSkill,
  DailyHabit,
  SocialStory,
  ChildProfile,
  AppSettings,
  AppLanguage,
  PlansChangedState,
  EmotionRecord,
  EmotionType,
  CaregiverMessage,
  EarnedRoutineSticker,
  AppTheme,
  UserPersona,
  UserAgeGroup,
  EnabledFeatures,
  MedicationReminder,
  MedicationDoseLog,
  MoodJournalEntry,
  DailyRecollectionEntry,
  CycleSettings,
  CycleDailyLog,
  CyclePhase,
  SubscriptionInfo,
  SubscriptionTier,
  BillingCycle,
  EmergencySensorySettings,
  FivePointScaleSettings,
  FivePointLevelConfig,
  DecisionWheelConfig,
  CommunicationPassport,
  SpoonBudgetEntry,
  SpoonToast,
  DashboardWidgetConfig,
  DashboardWidgetId,
  BeeYouBackupData,
  UserAccountRole,
  CaregiverPermissions,
  EmergencySupportContact,
  HelpAlertPreset,
  CaregiverResponsePreset,
  CalmCopingStrategy,
  BreathingPacerConfig,
} from '../types';
import { ConnectionStatusInfo } from '../services/caregiverSync';

export const STORAGE_KEY = 'beeyou_app_state_v1';

export type ChildViewType =
  | 'home'
  | 'aac'
  | 'me'
  | 'my-routine'
  | 'tools'
  | 'my-day'
  | 'adventures'
  | 'skills'
  | 'feelings'
  | 'rewards';

export interface AppContextType {
  // Navigation & Views
  childView: ChildViewType;
  setChildView: (view: ChildViewType) => void;
  activeAdventureId: string | null;
  setActiveAdventureId: (id: string | null) => void;
  activeSkillId: string | null;
  setActiveSkillId: (id: string | null) => void;
  activeStoryId: string | null;
  setActiveStoryId: (id: string | null) => void;
  isParentMode: boolean;
  setIsParentMode: (val: boolean) => void;
  showPinModal: boolean;
  setShowPinModal: (val: boolean) => void;
  showWhosUsingModal: boolean;
  setShowWhosUsingModal: (val: boolean) => void;
  showQuickPhrasesDrawer: boolean;
  setShowQuickPhrasesDrawer: (val: boolean) => void;
  showCopingToolkit: boolean;
  setShowCopingToolkit: (val: boolean) => void;
  copingToolkitTab: 'breathing' | 'strategies' | 'timer' | 'grounding' | 'sound';
  setCopingToolkitTab: (tab: 'breathing' | 'strategies' | 'timer' | 'grounding' | 'sound') => void;
  openCopingToolkit: (tab?: 'breathing' | 'strategies' | 'timer' | 'grounding' | 'sound') => void;
  showPlansChangedModal: boolean;
  setShowPlansChangedModal: (val: boolean) => void;
  showMorningBrief: boolean;
  setShowMorningBrief: (val: boolean) => void;
  showCaregiverModal: boolean;
  setShowCaregiverModal: (val: boolean) => void;
  showCaregiverAlertModal: boolean;
  setShowCaregiverAlertModal: (val: boolean) => void;
  showFamilyAuthModal: boolean;
  setShowFamilyAuthModal: (val: boolean) => void;
  /** Tab the auth modal should open on (defaults to 'login'). */
  authInitialTab: 'login' | 'register' | 'forgot_password';
  /** Open the auth modal on a specific tab, e.g. registration from a trial CTA. */
  openFamilyAuthModal: (tab?: 'login' | 'register' | 'forgot_password') => void;
  showAboutMeModal: boolean;
  setShowAboutMeModal: (val: boolean) => void;
  incomingCaregiverMessage: CaregiverMessage | null;
  dismissIncomingCaregiverMessage: () => void;
  activeContextTopic: string | null;
  setActiveContextTopic: (topic: string | null) => void;

  // Real-time Caregiver Connection & Cross-Device Sync
  connectionStatus: ConnectionStatusInfo;
  isCaregiverConnected: boolean;

  // TTS & Offline Engine
  isSpeaking: boolean;
  isPreparingSpeech: boolean;
  speakingText: string | null;
  isOffline: boolean;
  stopSpeaking: () => void;
  offlineVoices: SpeechSynthesisVoice[];

  // AAC & Voice
  aacItems: AACItem[];
  setAacItems: React.Dispatch<React.SetStateAction<AACItem[]>>;
  aacFolders: AACFolder[];
  setAacFolders: React.Dispatch<React.SetStateAction<AACFolder[]>>;
  addAacFolder: (folderData: Omit<AACFolder, 'id'> & { id?: string }) => AACFolder;
  updateAacFolder: (folder: AACFolder) => void;
  deleteAacFolder: (id: string) => void;
  sentence: AACItem[];
  setSentence: React.Dispatch<React.SetStateAction<AACItem[]>>;
  quickPhrases: QuickPhrase[];
  favoriteSentences: FavoriteSentence[];
  showAacGuideModal: boolean;
  setShowAacGuideModal: (val: boolean) => void;
  showMyDayGuideModal: boolean;
  setShowMyDayGuideModal: (val: boolean) => void;
  speak: (text: string, options?: { force?: boolean; voicePersona?: string; previewAudio?: boolean; voiceURI?: string; gestureTime?: number; lang?: string; rate?: number; pitch?: number }) => Promise<void>;
  announce: (text: string, options?: { force?: boolean }) => Promise<void>;
  addToSentence: (item: AACItem, options?: { gestureTime?: number; skipAutoSpeak?: boolean }) => void;
  speakSentence: (gestureTime?: number) => Promise<void>;
  clearSentence: () => void;
  removeLastFromSentence: () => void;
  removeSentenceItemAtIndex: (index: number) => void;
  saveSentenceAsQuickPhrase: () => void;
  addFavoriteSentence: (fav: Omit<FavoriteSentence, 'id' | 'usageCount'> & { usageCount?: number }) => void;
  deleteFavoriteSentence: (id: string) => void;
  togglePinFavoriteSentence: (id: string) => void;
  recordSentenceSpoken: (text: string, emoji?: string) => void;
  addAacItem: (item: Omit<AACItem, 'id' | 'motorIndex'> & { id?: string; isFavorite?: boolean }) => void;
  updateAacItem: (item: AACItem) => void;
  toggleAacFavorite: (id: string) => void;
  importAacPack: (items: Array<Omit<AACItem, 'id' | 'motorIndex'>>) => void;
  upgradeAllAacToClinicalSymbols: () => void;
  deleteAacItem: (id: string) => void;
  addQuickPhrase: (phrase: Omit<QuickPhrase, 'id'>) => void;
  updateQuickPhrase: (phrase: QuickPhrase) => void;
  deleteQuickPhrase: (id: string) => void;

  // Routines & My Day
  routines: Routine[];
  setRoutines: React.Dispatch<React.SetStateAction<Routine[]>>;
  resetRoutines: () => void;
  showScheduleSetupModal: boolean;
  setShowScheduleSetupModal: (val: boolean) => void;
  isLowSpoonMode: boolean;
  setIsLowSpoonMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  lowSpoonViewFilter: 'essentials_only' | 'dim_optional';
  setLowSpoonViewFilter: (val: 'essentials_only' | 'dim_optional') => void;
  toggleLowSpoonMode: () => void;
  activeRoutineTimer: ActiveRoutineTimer | null;
  startRoutineTimer: (routine: Routine, stepIndex?: number) => void;
  selectRoutineTimerStep: (routine: Routine, stepIndex: number) => void;
  toggleRoutineTimerPlayPause: () => void;
  advanceRoutineTimerStep: (markDone?: boolean) => void;
  addRoutineTimerGraceTime: (seconds?: number) => void;
  startRoutineTimerWhenReady: () => void;
  stopRoutineTimer: () => void;
  toggleRoutineStep: (routineId: string, stepId: string) => void;
  skipRoutineStepForRest: (routineId: string, stepId: string) => void;
  resetRoutine: (routineId: string) => void;
  addRoutine: (routine: Omit<Routine, 'id'> & { id?: string }) => Routine;
  updateRoutine: (routine: Routine) => void;
  deleteRoutine: (id: string) => void;
  toggleFirstThen: (routineId: string, part: 'first' | 'then') => void;
  autoAdvanceRoutineSteps: boolean;
  toggleAutoAdvanceRoutineSteps: () => void;
  routineStreakStats: {
    completedDaysThisWeek: number;
    currentStreakDays: number;
    totalCompletedThisWeek: number;
    routineCountsThisWeek: Record<string, number>;
  };
  getRoutineAdherenceStats: () => {
    totalStepsToday: number;
    completedStepsToday: number;
    skippedForRestStepsToday: number;
    completionRatePercent: number;
    skippedStepsList: Array<{ routineTitle: string; stepTitle: string; stepEmoji: string }>;
  };

  // Plans Changed
  plansChanged: PlansChangedState;
  activatePlansChanged: (data: Partial<PlansChangedState>) => void;
  applyPlansChangedToRoutine: (data?: Partial<PlansChangedState>) => void;
  dismissPlansChanged: () => void;

  // Adventures
  adventures: LifeAdventure[];
  addAdventure: (adventure: Omit<LifeAdventure, 'id'>) => void;
  updateAdventure: (adventure: LifeAdventure) => void;
  deleteAdventure: (id: string) => void;
  completeAdventure: (id: string) => void;
  toggleAdventureStep: (adventureId: string, stepOrder: number) => void;
  resetAdventureSteps: (adventureId: string) => void;

  // Skills
  skills: LifeSkill[];
  toggleSkillStep: (skillId: string, stepId: number) => void;
  completeSkill: (skillId: string) => void;
  resetSkill: (skillId: string) => void;
  addSkill: (skill: Omit<LifeSkill, 'id'>) => void;
  updateSkill: (skill: LifeSkill) => void;

  // Daily Habits
  habits: DailyHabit[];
  toggleHabit: (habitId: string) => void;
  incrementHabitCount: (habitId: string) => void;
  addHabit: (habit: Omit<DailyHabit, 'id' | 'completedToday' | 'streakDays'>) => void;
  deleteHabit: (id: string) => void;

  // Emotions
  emotionHistory: EmotionRecord[];
  currentMood: EmotionType | null;
  recordEmotion: (emotion: EmotionType, reason?: string, need?: string) => void;

  // Social Stories
  socialStories: SocialStory[];
  addSocialStory: (story: Omit<SocialStory, 'id'>) => void;
  updateSocialStory: (story: SocialStory) => void;
  deleteSocialStory: (id: string) => void;

  awardStars: (amount: number) => void;

  // Profile & Settings
  childProfile: ChildProfile;
  updateChildProfile: (profile: Partial<ChildProfile>) => void;
  savedProfiles: SavedChildProfile[];
  activeProfileId: string;
  switchChildProfile: (profileId: string) => void;
  addChildProfile: (name: string, avatarEmoji?: string, persona?: UserPersona) => boolean;
  deleteChildProfile: (profileId: string) => void;
  syncRemoteProfiles?: (remoteProfiles: SavedChildProfile[], remoteActiveId?: string) => void;
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => void;
  triggerVoicePreload: (persona?: string, lang?: string, force?: boolean) => Promise<void>;
  voiceLoadingState: {
    isOpen: boolean;
    persona: string;
    language: string;
    onReady?: () => void;
  };
  setVoiceLoadingState: React.Dispatch<React.SetStateAction<{
    isOpen: boolean;
    persona: string;
    language: string;
    onReady?: () => void;
  }>>;
  currentLanguage: AppLanguage;

  // Digital Routine Stickers & Rewards
  earnedStickers: EarnedRoutineSticker[];
  newlyAwardedSticker: EarnedRoutineSticker | null;
  awardRoutineSticker: (routine: Routine) => EarnedRoutineSticker;
  awardSocialStorySticker?: (story: SocialStory) => EarnedRoutineSticker;
  dismissStickerCelebration: () => void;

  // Daily Mood & Recollection
  dailyRecollections: DailyRecollectionEntry[];
  setDailyRecollections: React.Dispatch<React.SetStateAction<DailyRecollectionEntry[]>>;
  showRecollectionModal: boolean;
  setShowRecollectionModal: (val: boolean) => void;
  addDailyRecollection: (entry: Omit<DailyRecollectionEntry, 'id' | 'timestamp'>) => void;
  updateDailyRecollection: (id: string, updates: Partial<DailyRecollectionEntry>) => void;
  deleteDailyRecollection: (id: string) => void;
  clearAllDailyRecollections: () => void;

  // Themes & Customization
  themes: AppTheme[];
  activeThemeId: string;
  activeTheme: AppTheme;
  setTheme: (id: string) => void;
  buyTheme: (themeId: string) => boolean;
  createCustomTheme: (theme: Omit<AppTheme, 'id' | 'isCustom' | 'isUnlocked'>) => AppTheme;
  updateCustomTheme: (id: string, updates: Partial<AppTheme>) => void;
  updateTheme: (id: string, updates: Partial<AppTheme>) => void;
  resetThemeToPreset: (id: string) => void;
  deleteCustomTheme: (id: string) => void;
  showThemeModal: boolean;
  setShowThemeModal: (val: boolean) => void;
  editingThemeId: string | null;
  setEditingThemeId: (id: string | null) => void;

  // Onboarding & Multi-Age Adaptability & Role
  userPersona: UserPersona;
  setUserPersona: (persona: UserPersona) => void;
  userAgeGroup: UserAgeGroup;
  setUserAgeGroup: (age: UserAgeGroup) => void;
  userRole: UserAccountRole;
  setUserRole: (role: UserAccountRole) => void;
  emergencyContact: EmergencySupportContact | null;
  setEmergencyContact: (contact: EmergencySupportContact | null) => void;
  caregiverPermissions: CaregiverPermissions;
  updateCaregiverPermissions: (updates: Partial<CaregiverPermissions>) => void;
  linkedDeviceCode: string;
  setLinkedDeviceCode: (code: string) => void;
  enabledFeatures: EnabledFeatures;
  updateEnabledFeatures: (features: Partial<EnabledFeatures>) => void;
  toggleFeature: (key: keyof EnabledFeatures) => void;
  showOnboardingModal: boolean;
  setShowOnboardingModal: (val: boolean) => void;
  reopenOnboarding: () => void;
  showPostOnboardingSpotlight: boolean;
  setShowPostOnboardingSpotlight: (val: boolean) => void;

  // Medication Reminders & Health Supply
  medications: MedicationReminder[];
  medicationLogs: MedicationDoseLog[];
  showMedicationModal: boolean;
  setShowMedicationModal: (val: boolean) => void;
  addMedication: (med: Omit<MedicationReminder, 'id' | 'takenTimesToday'>) => void;
  updateMedication: (id: string, updates: Partial<MedicationReminder>) => void;
  deleteMedication: (id: string) => void;
  takeMedicationDose: (medId: string, time?: string) => void;
  undoMedicationDose: (medId: string, time?: string) => void;
  restockMedication: (medId: string, addedCount: number) => void;

  // Mood Journal
  moodJournalEntries: MoodJournalEntry[];
  addMoodJournalEntry: (entry: Omit<MoodJournalEntry, 'id' | 'timestamp'>) => void;
  updateMoodJournalEntry: (id: string, updates: Partial<MoodJournalEntry>) => void;
  deleteMoodJournalEntry: (id: string) => void;
  showMoodJournalModal: boolean;
  setShowMoodJournalModal: (val: boolean) => void;

  // Cycle Tracker
  cycleSettings: CycleSettings;
  updateCycleSettings: (settings: Partial<CycleSettings>) => void;
  cycleLogs: CycleDailyLog[];
  logCycleDay: (log: Omit<CycleDailyLog, 'id'>) => void;
  deleteCycleLog: (id: string) => void;
  showCycleTrackerModal: boolean;
  setShowCycleTrackerModal: (val: boolean) => void;
  getCyclePhaseInfo: () => {
    currentCycleDay: number;
    currentPhase: CyclePhase;
    phaseName: string;
    phaseLabel: string;
    phaseDescription: string;
    sensoryInsight: string;
    daysUntilNextPeriod: number;
    nextPeriodDate: string;
    isPeriodToday: boolean;
  };

  // Subscription & Membership Tiering
  subscription: SubscriptionInfo;
  isPremium: boolean;
  isRestoring: boolean;
  isPurchasing: boolean;
  startFreeTrial: (
    cycle?: BillingCycle,
    simulateScenario?: 'success' | 'payment_declined' | 'user_cancelled' | 'network_interrupted' | 'parental_approval_pending'
  ) => Promise<{ success: boolean; subscription: SubscriptionInfo; error?: string; errorCode?: string }>;
  activateSubscription: (
    cycle?: BillingCycle,
    simulateScenario?: 'success' | 'payment_declined' | 'user_cancelled' | 'network_interrupted' | 'parental_approval_pending'
  ) => Promise<{ success: boolean; subscription: SubscriptionInfo; error?: string; errorCode?: string }>;
  cancelSubscription: () => void;
  restorePurchases: () => Promise<{ success: boolean; restored: boolean; message: string }>;
  purchaseSubscription: (
    cycle: BillingCycle,
    simulateScenario?: 'success' | 'payment_declined' | 'user_cancelled' | 'network_interrupted' | 'parental_approval_pending'
  ) => Promise<{ success: boolean; subscription: SubscriptionInfo; error?: string; errorCode?: string }>;
  setSubscriptionTier: (tier: SubscriptionTier) => void;
  setBillingCycle: (cycle: BillingCycle) => void;
  showPaywallModal: boolean;
  setShowPaywallModal: (val: boolean) => void;
  showParentalGateForPaywall: boolean;
  setShowParentalGateForPaywall: (val: boolean) => void;
  paywallTriggerReason: string;
  triggerUpgrade: (reason?: string) => void;
  getTrialDaysRemaining: () => number;

  // Emergency Sensory Red Button & Safe Mode
  emergencyMode: EmergencySensorySettings;
  setEmergencyMode: (val: Partial<EmergencySensorySettings>) => void;
  showEmergencyModal: boolean;
  setShowEmergencyModal: (val: boolean) => void;
  activateEmergencyMode: () => void;
  deactivateEmergencyMode: () => void;
  isSafeModeActive: boolean;
  activateSafeMode: () => void;
  deactivateSafeMode: () => void;

  // Incredible 5-Point Scale
  fivePointSettings: FivePointScaleSettings;
  updateFivePointSettings: (updates: Partial<FivePointScaleSettings>) => void;
  updateFivePointLevel: (level: number, updates: Partial<FivePointLevelConfig>) => void;
  showFivePointModal: boolean;
  setShowFivePointModal: (val: boolean) => void;

  // Decision Wheel
  decisionWheelConfig: DecisionWheelConfig;
  updateDecisionWheelConfig: (config: Partial<DecisionWheelConfig>) => void;
  showDecisionWheelModal: boolean;
  setShowDecisionWheelModal: (val: boolean) => void;

  // Communication Passport
  communicationPassport: CommunicationPassport;
  updateCommunicationPassport: (updates: Partial<CommunicationPassport>) => void;
  showPassportModal: boolean;
  setShowPassportModal: (val: boolean) => void;

  // Spoon Theory Budget
  spoonEntries: SpoonBudgetEntry[];
  addSpoonEntry: (entry: Omit<SpoonBudgetEntry, 'id'>) => void;
  updateSpoonEntry: (id: string, updates: Partial<SpoonBudgetEntry>) => void;
  getTodaySpoonEntry: (filterChildProfileId?: string) => SpoonBudgetEntry | null;
  showSpoonModal: boolean;
  setShowSpoonModal: (val: boolean) => void;
  adaptiveSpoonDepletion: boolean;
  setAdaptiveSpoonDepletion: (val: boolean | ((prev: boolean) => boolean)) => void;
  lastSpoonToast: SpoonToast | null;
  dismissSpoonToast: () => void;
  rechargeTodaySpoons: (label: string, amount: number, emoji?: string) => void;

  // Visual Pie Clock, Fidget, Calm Paint & Fluid Sandbox
  showPieTimerModal: boolean;
  setShowPieTimerModal: (val: boolean) => void;
  showFidgetModal: boolean;
  setShowFidgetModal: (val: boolean) => void;
  showCalmPaintModal: boolean;
  setShowCalmPaintModal: (val: boolean) => void;
  showFluidSandboxModal: boolean;
  setShowFluidSandboxModal: (val: boolean) => void;
  showTiltSandModal: boolean;
  setShowTiltSandModal: (val: boolean) => void;
  showWidgetStudioModal: boolean;
  setShowWidgetStudioModal: (val: boolean) => void;

  // Persistent Visual & Break Countdown Timers
  activeVisualTimer: ActiveVisualTimer | null;
  startVisualTimer: (totalSeconds: number, source?: 'pie' | 'break', label?: string) => void;
  pauseVisualTimer: () => void;
  resumeVisualTimer: () => void;
  resetVisualTimer: (newTotalSeconds?: number) => void;
  adjustVisualTimerMinutes: (deltaMinutes: number) => void;
  setVisualTimerChime: (enabled: boolean) => void;
  visualTimerAlertSound: TimerAlertSound;
  setVisualTimerAlertSound: (sound: TimerAlertSound) => void;
  clearVisualTimer: () => void;
  stopVisualTimerAlarm: () => void;

  // AAC Context Scene & Keyboard
  aacActiveScene: string | null;
  setAacActiveScene: (scene: string | null) => void;
  showAacKeyboardModal: boolean;
  setShowAacKeyboardModal: (val: boolean) => void;

  // Accessibility
  showAccessibilityModal: boolean;
  setShowAccessibilityModal: (val: boolean) => void;

  // Customizable Dashboard
  dashboardWidgets: DashboardWidgetConfig[];
  setDashboardWidgets: (widgets: DashboardWidgetConfig[]) => void;
  toggleDashboardWidget: (id: DashboardWidgetId) => void;
  reorderDashboardWidgets: (fromIndex: number, toIndex: number) => void;
  resetDashboardWidgets: () => void;
  showDashboardCustomizer: boolean;
  setShowDashboardCustomizer: (val: boolean) => void;

  // First-Time Guide Walkthroughs
  isGuideSeen: (tabType: string) => boolean;
  markGuideSeen: (tabType: string) => void;

  // Help Alerts & Caregiver Responses
  helpAlertPresets: HelpAlertPreset[];
  addHelpAlertPreset: (preset: Omit<HelpAlertPreset, 'id'>) => void;
  updateHelpAlertPreset: (id: string, updates: Partial<HelpAlertPreset>) => void;
  deleteHelpAlertPreset: (id: string) => void;
  resetHelpAlertPresets: () => void;
  caregiverResponses: CaregiverResponsePreset[];
  addCaregiverResponse: (response: Omit<CaregiverResponsePreset, 'id'>) => void;
  updateCaregiverResponse: (id: string, updates: Partial<CaregiverResponsePreset>) => void;
  deleteCaregiverResponse: (id: string) => void;
  resetCaregiverResponses: () => void;
  showEditAlertsModal: boolean;
  setShowEditAlertsModal: (val: boolean) => void;

  // Calm Down Tools & Breathing Pacer
  calmStrategies: CalmCopingStrategy[];
  addCalmStrategy: (strategy: Omit<CalmCopingStrategy, 'id'>) => void;
  updateCalmStrategy: (id: string, updates: Partial<CalmCopingStrategy>) => void;
  deleteCalmStrategy: (id: string) => void;
  resetCalmStrategies: () => void;
  breathingConfig: BreathingPacerConfig;
  updateBreathingConfig: (config: Partial<BreathingPacerConfig>) => void;
  resetBreathingConfig: () => void;
  showEditCalmModal: boolean;
  setShowEditCalmModal: (val: boolean) => void;

  // Printable Schedules
  showPrintScheduleModal: boolean;
  setShowPrintScheduleModal: (val: boolean) => void;
  printScheduleConfig: {
    mode: 'checklist' | 'cards' | 'first-then' | 'aac' | 'medications' | 'iep-report';
    routineId?: string;
    pageIndex?: number;
    aacCategory?: string;
    iepFormat?: 'brief' | 'full';
  };
  openPrintSchedule: (config?: Partial<{
    mode: 'checklist' | 'cards' | 'first-then' | 'aac' | 'medications' | 'iep-report';
    routineId?: string;
    pageIndex?: number;
    aacCategory?: string;
    iepFormat?: 'brief' | 'full';
  }>) => void;

  // Backup & Restore
  exportProfileBackup: () => BeeYouBackupData;
  importProfileBackup: (importedJson: string | object) => { success: boolean; message: string };

  // Utilities
  resetToDefaults: () => void;
}

export interface SavedChildProfile {
  id: string;
  name: string;
  avatarEmoji: string;
  voicePersona?: string;
  profileData: ChildProfile;
}
