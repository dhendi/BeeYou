import {
  ChildProfile,
  AppSettings,
  AACItem,
  AACFolder,
  QuickPhrase,
  FavoriteSentence,
  Routine,
  PlansChangedState,
  MedicationReminder,
  MedicationDoseLog,
  DailyRecollectionEntry,
  MoodJournalEntry,
  CycleSettings,
  CycleDailyLog,
  UserAgeGroup,
  EnabledFeatures,
  LifeAdventure,
  LifeSkill,
  DailyHabit,
  SocialStory,
  getDefaultFeaturesForAge,
  DashboardWidgetConfig,
} from '../types';
import {
  INITIAL_CHILD_PROFILE,
  INITIAL_APP_SETTINGS,
  DEFAULT_AAC_ITEMS,
  DEFAULT_AAC_FOLDERS,
  DEFAULT_QUICK_PHRASES,
  DEFAULT_PLANS_CHANGED,
  INITIAL_CYCLE_SETTINGS,
} from '../data/defaultData';
import { DEFAULT_DASHBOARD_WIDGETS } from '../data/navigation';
import { getStoredFamilyAccount } from '../services/authService';
import { pushEncryptedProfileSnapshot } from '../services/familyCloudProfileService';
import { ref, set } from 'firebase/database';
import { db } from '../services/firebaseSync';

export interface ProfileSnapshot {
  id: string;
  name: string;
  avatarEmoji?: string;
  updatedAt: string;
  childProfile: ChildProfile;
  settings: AppSettings;
  aacItems: AACItem[];
  aacFolders: AACFolder[];
  quickPhrases: QuickPhrase[];
  favoriteSentences: FavoriteSentence[];
  routines: Routine[];
  plansChanged: PlansChangedState;
  medications: MedicationReminder[];
  medicationLogs: MedicationDoseLog[];
  dailyRecollections: DailyRecollectionEntry[];
  moodJournalEntries: MoodJournalEntry[];
  currentMood: string | null;
  emotionHistory: any[];
  cycleSettings: CycleSettings;
  cycleLogs: CycleDailyLog[];
  userAgeGroup: UserAgeGroup;
  enabledFeatures: EnabledFeatures;
  activeThemeId: string;
  earnedStickers: any[];
  adventures: LifeAdventure[];
  skills: LifeSkill[];
  habits: DailyHabit[];
  socialStories: SocialStory[];
  dashboardWidgets?: DashboardWidgetConfig[];
  onboardingCompleted?: boolean;
  guidesSeen?: string[];
}

export function getProfileSnapshot(profileId: string): ProfileSnapshot | null {
  try {
    const raw = localStorage.getItem(`beeyou_profile_snapshot_${profileId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.onboardingCompleted === undefined) {
          parsed.onboardingCompleted = true;
        }
        return parsed as ProfileSnapshot;
      }
    }
  } catch (e) {
    console.error(`Failed to load profile snapshot for ${profileId}:`, e);
  }
  return null;
}

import {
  isProfileCloudWriteAllowed,
  setProfileLocalDirty,
  isProfileLocalDirty,
} from '../services/profileReconciliationGate';

export const unresolvedRestorationProfiles = new Set<string>();

export function markProfileRestorationUnresolved(profileId: string): void {
  unresolvedRestorationProfiles.add(profileId);
  try {
    localStorage.setItem(`beeyou_profile_restoration_unresolved_${profileId}`, 'true');
    localStorage.setItem(`beeyou_profile_reconciliation_state_${profileId}`, 'pending');
  } catch {}
}

export function clearProfileRestorationUnresolved(profileId: string): void {
  unresolvedRestorationProfiles.delete(profileId);
  try {
    localStorage.removeItem(`beeyou_profile_restoration_unresolved_${profileId}`);
    localStorage.removeItem(`beeyou_profile_reconciliation_state_${profileId}`);
  } catch {}
}

export function isProfileRestorationUnresolved(profileId: string): boolean {
  if (unresolvedRestorationProfiles.has(profileId)) return true;
  try {
    if (localStorage.getItem(`beeyou_profile_restoration_unresolved_${profileId}`) === 'true') {
      return true;
    }
    const gateState = localStorage.getItem(`beeyou_profile_reconciliation_state_${profileId}`);
    if (gateState === 'pending' || gateState === 'failed' || gateState === 'conflict') {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function saveProfileSnapshot(profileId: string, snapshot: ProfileSnapshot, syncCloud = true): void {
  try {
    localStorage.setItem(`beeyou_profile_snapshot_${profileId}`, JSON.stringify(snapshot));
    
    // Auto-persist customized flags if widgets exist and are enabled
    if (Array.isArray(snapshot.dashboardWidgets) && snapshot.dashboardWidgets.some((w) => w.enabled)) {
      try {
        localStorage.setItem('beeyou_dashboard_customized', 'true');
        localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      } catch {}
    }

    if (syncCloud) {
      setProfileLocalDirty(profileId, true);
    } else {
      // Do not clear an existing dirty flag if local edits were uncommitted
      if (!isProfileLocalDirty(profileId)) {
        setProfileLocalDirty(profileId, false);
      }
    }

    // Encrypted cloud synchronization (strictly blocked while cloud restoration is unresolved to prevent blank overwrites)
    if (syncCloud && !isProfileRestorationUnresolved(profileId)) {
      const fam = getStoredFamilyAccount();
      if (fam?.familyCode && isProfileCloudWriteAllowed(fam.familyCode, profileId)) {
        pushEncryptedProfileSnapshot(fam.familyCode, profileId, snapshot).catch(() => {});
      }
    }
  } catch (e) {
    console.error(`Failed to save profile snapshot for ${profileId}:`, e);
  }
}

export function deleteProfileSnapshot(profileId: string): void {
  try {
    localStorage.removeItem(`beeyou_profile_snapshot_${profileId}`);
    const fam = getStoredFamilyAccount();
    if (fam?.familyCode) {
      const code = fam.familyCode.trim().toUpperCase();
      const nodeRef = ref(db, `beeyou/families/${code}/encryptedProfileSnapshots/${profileId}`);
      set(nodeRef, null).catch(() => {});
    }
  } catch (e) {}
}

export function createDefaultProfileSnapshot(
  profileId: string,
  name: string,
  avatarEmoji = 'bee'
): ProfileSnapshot {
  const freshChildProfile: ChildProfile = {
    ...INITIAL_CHILD_PROFILE,
    name: name.trim(),
    interests: [],
    favoriteFoods: [],
    favoriteActivities: [],
    comfortItems: [],
  };

  return {
    id: profileId,
    name: name.trim(),
    avatarEmoji,
    updatedAt: new Date().toISOString(),
    childProfile: freshChildProfile,
    settings: {
      ...INITIAL_APP_SETTINGS,
      voicePersona: 'system',
    },
    aacItems: JSON.parse(JSON.stringify(DEFAULT_AAC_ITEMS)),
    aacFolders: JSON.parse(JSON.stringify(DEFAULT_AAC_FOLDERS)),
    quickPhrases: JSON.parse(JSON.stringify(DEFAULT_QUICK_PHRASES)),
    favoriteSentences: [],
    routines: [],
    plansChanged: { ...DEFAULT_PLANS_CHANGED, active: false },
    medications: [],
    medicationLogs: [],
    dailyRecollections: [],
    moodJournalEntries: [],
    currentMood: 'happy',
    emotionHistory: [],
    cycleSettings: { ...INITIAL_CYCLE_SETTINGS },
    cycleLogs: [],
    userAgeGroup: 'kid',
    enabledFeatures: getDefaultFeaturesForAge('kid'),
    activeThemeId: 'theme-classic',
    earnedStickers: [],
    adventures: [],
    skills: [],
    habits: [],
    socialStories: [],
    dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS.map((w) => ({ ...w, enabled: false })),
    onboardingCompleted: false,
    guidesSeen: [],
  };
}

export function applySnapshotToLocalStorage(snapshot: ProfileSnapshot): void {
  try {
    if (snapshot.childProfile) {
      localStorage.setItem('beeyou_child_profile', JSON.stringify(snapshot.childProfile));
    }
    if (snapshot.settings) {
      localStorage.setItem('beeyou_settings', JSON.stringify(snapshot.settings));
    }
    if (Array.isArray(snapshot.aacItems)) {
      localStorage.setItem('beeyou_aac_items', JSON.stringify(snapshot.aacItems));
    }
    if (Array.isArray(snapshot.aacFolders)) {
      localStorage.setItem('beeyou_aac_folders', JSON.stringify(snapshot.aacFolders));
    }
    if (Array.isArray(snapshot.quickPhrases) && snapshot.id) {
      localStorage.setItem(`beeyou_quick_phrases_profile_${snapshot.id}`, JSON.stringify(snapshot.quickPhrases));
    }
    if (Array.isArray(snapshot.favoriteSentences)) {
      localStorage.setItem('beeyou_favorite_sentences', JSON.stringify(snapshot.favoriteSentences));
    }
    if (Array.isArray(snapshot.routines)) {
      localStorage.setItem('beeyou_routines', JSON.stringify(snapshot.routines));
    }
    if (snapshot.plansChanged) {
      localStorage.setItem('beeyou_plans_changed', JSON.stringify(snapshot.plansChanged));
    }
    if (Array.isArray(snapshot.medications)) {
      localStorage.setItem('beeyou_medications', JSON.stringify(snapshot.medications));
    }
    if (Array.isArray(snapshot.medicationLogs)) {
      localStorage.setItem('beeyou_medication_logs', JSON.stringify(snapshot.medicationLogs));
    }
    if (Array.isArray(snapshot.dailyRecollections)) {
      localStorage.setItem('beeyou_daily_recollections', JSON.stringify(snapshot.dailyRecollections));
    }
    if (Array.isArray(snapshot.moodJournalEntries)) {
      localStorage.setItem('beeyou_mood_journal', JSON.stringify(snapshot.moodJournalEntries));
    }
    if (snapshot.currentMood) {
      localStorage.setItem('beeyou_current_mood', snapshot.currentMood);
    }
    if (snapshot.cycleSettings) {
      localStorage.setItem('beeyou_cycle_settings', JSON.stringify(snapshot.cycleSettings));
    }
    if (Array.isArray(snapshot.cycleLogs)) {
      localStorage.setItem('beeyou_cycle_logs', JSON.stringify(snapshot.cycleLogs));
    }
    if (snapshot.userAgeGroup) {
      localStorage.setItem('beeyou_user_age_group', snapshot.userAgeGroup);
    }
    if (snapshot.enabledFeatures) {
      localStorage.setItem('beeyou_enabled_features', JSON.stringify(snapshot.enabledFeatures));
    }
    if (snapshot.activeThemeId) {
      const themeId = snapshot.activeThemeId === 'classic' ? 'theme-classic' : (snapshot.activeThemeId.startsWith('theme-') ? snapshot.activeThemeId : `theme-${snapshot.activeThemeId}`);
      localStorage.setItem('beeyou_active_theme_id', themeId);
    }
    if (Array.isArray(snapshot.earnedStickers)) {
      localStorage.setItem('beeyou_earned_routine_stickers', JSON.stringify(snapshot.earnedStickers));
    }
    if (Array.isArray(snapshot.adventures)) {
      localStorage.setItem('beeyou_adventures', JSON.stringify(snapshot.adventures));
    }
    if (Array.isArray(snapshot.skills)) {
      localStorage.setItem('beeyou_skills', JSON.stringify(snapshot.skills));
    }
    if (Array.isArray(snapshot.habits)) {
      localStorage.setItem('beeyou_habits', JSON.stringify(snapshot.habits));
    }
    if (Array.isArray(snapshot.socialStories)) {
      localStorage.setItem('beeyou_social_stories', JSON.stringify(snapshot.socialStories));
    }
    if (Array.isArray(snapshot.dashboardWidgets)) {
      localStorage.setItem('beeyou_dashboard_widgets_v3', JSON.stringify(snapshot.dashboardWidgets));
      if (snapshot.dashboardWidgets.some((w) => w.enabled)) {
        localStorage.setItem('beeyou_dashboard_customized', 'true');
        localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      } else {
        localStorage.removeItem('beeyou_dashboard_customized');
        localStorage.removeItem('beeyou_dashboard_setup_completed');
      }
    }
    if (snapshot.onboardingCompleted !== undefined) {
      localStorage.setItem('beeyou_onboarding_completed', snapshot.onboardingCompleted ? 'true' : 'false');
    }
    if (Array.isArray(snapshot.guidesSeen)) {
      localStorage.setItem('beeyou_guides_seen', JSON.stringify(snapshot.guidesSeen));
      snapshot.guidesSeen.forEach((g) => {
        localStorage.setItem(`beeyou_guide_seen_${g}`, 'true');
        localStorage.setItem(`beeyou_guide_seen_${g}_${snapshot.id}`, 'true');
      });
    }
    localStorage.setItem('beeyou_active_profile_id_v1', snapshot.id);
  } catch (e) {
    console.error('Failed to sync snapshot to localStorage:', e);
  }
}
