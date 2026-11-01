import React from 'react';
import {
  BeeYouBackupData,
  ChildProfile,
  AppSettings,
  AACItem,
  QuickPhrase,
  Routine,
  LifeAdventure,
  LifeSkill,
  DailyHabit,
  SocialStory,
  DailyRecollectionEntry,
  MedicationReminder,
  CycleSettings,
  UserAgeGroup,
  EnabledFeatures,
} from '../types';
import { playChime } from '../utils/audio';
import { getLocalDateKey } from '../utils/dateHelper';
import { wipeDeviceStorage } from '../services/authService';

export interface ExportProfileBackupParams {
  childProfile: ChildProfile;
  settings: AppSettings;
  aacItems: AACItem[];
  quickPhrases: QuickPhrase[];
  routines: Routine[];
  adventures: LifeAdventure[];
  skills: LifeSkill[];
  habits: DailyHabit[];
  socialStories: SocialStory[];
  dailyRecollections: DailyRecollectionEntry[];
  medications: MedicationReminder[];
  cycleSettings: CycleSettings;
  userAgeGroup: UserAgeGroup;
  enabledFeatures: EnabledFeatures;
  activeThemeId: string;
  soundEffects?: boolean;
}

export function exportProfileBackup(params: ExportProfileBackupParams): BeeYouBackupData {
  const backup: BeeYouBackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'BeeYou',
    childProfile: params.childProfile,
    settings: params.settings,
    aacItems: params.aacItems,
    quickPhrases: params.quickPhrases,
    routines: params.routines,
    adventures: params.adventures,
    skills: params.skills,
    habits: params.habits,
    socialStories: params.socialStories,
    dailyRecollections: params.dailyRecollections,
    medications: params.medications,
    cycleSettings: params.cycleSettings,
    userAgeGroup: params.userAgeGroup,
    enabledFeatures: params.enabledFeatures,
    activeThemeId: params.activeThemeId || 'classic',
  };

  try {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(backup, null, 2))}`;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', jsonString);
    const safeName = (params.childProfile.name || 'beeyou').toLowerCase().replace(/[^a-z0-9]/g, '-');
    const dateStr = getLocalDateKey(new Date());
    downloadAnchor.setAttribute('download', `beeyou-backup-${safeName}-${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    if (params.soundEffects) playChime('complete');
  } catch (e) {
    console.error('Export download error', e);
  }

  return backup;
}

export interface ImportProfileBackupSetters {
  setChildProfile: React.Dispatch<React.SetStateAction<ChildProfile>>;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  setAacItems: (items: AACItem[]) => void;
  setQuickPhrases: (phrases: QuickPhrase[]) => void;
  setRoutines: (routines: Routine[]) => void;
  setAdventures: (adventures: LifeAdventure[]) => void;
  setSkills: (skills: LifeSkill[]) => void;
  setHabits: (habits: DailyHabit[]) => void;
  setSocialStories: (stories: SocialStory[]) => void;
  setDailyRecollections: React.Dispatch<React.SetStateAction<DailyRecollectionEntry[]>>;
  setMedications: (medications: MedicationReminder[]) => void;
  setCycleSettings: (settings: CycleSettings) => void;
  setUserAgeGroup: (age: UserAgeGroup) => void;
  updateEnabledFeatures: (features: Partial<EnabledFeatures>) => void;
  setTheme: (id: string) => void;
}

export function importProfileBackup(
  importedJson: string | object,
  setters: ImportProfileBackupSetters,
  soundEffects?: boolean
): { success: boolean; message: string } {
  try {
    const data: any = typeof importedJson === 'string' ? JSON.parse(importedJson) : importedJson;
    if (!data || typeof data !== 'object') {
      return { success: false, message: 'Invalid backup file format.' };
    }

    if (data.childProfile) setters.setChildProfile(data.childProfile);
    if (data.settings) setters.setSettings(data.settings);
    if (Array.isArray(data.aacItems) && data.aacItems.length > 0) setters.setAacItems(data.aacItems);
    if (Array.isArray(data.quickPhrases)) setters.setQuickPhrases(data.quickPhrases);
    if (Array.isArray(data.routines) && data.routines.length > 0) setters.setRoutines(data.routines);
    if (Array.isArray(data.adventures)) setters.setAdventures(data.adventures);
    if (Array.isArray(data.skills)) setters.setSkills(data.skills);
    if (Array.isArray(data.habits)) setters.setHabits(data.habits);
    if (Array.isArray(data.socialStories)) setters.setSocialStories(data.socialStories);
    if (Array.isArray(data.dailyRecollections)) setters.setDailyRecollections(data.dailyRecollections);
    if (Array.isArray(data.medications)) setters.setMedications(data.medications);
    if (data.cycleSettings) setters.setCycleSettings(data.cycleSettings);
    if (data.userAgeGroup) setters.setUserAgeGroup(data.userAgeGroup);
    if (data.enabledFeatures) setters.updateEnabledFeatures(data.enabledFeatures);
    if (data.activeThemeId) setters.setTheme(data.activeThemeId);

    if (soundEffects) playChime('complete');
    return {
      success: true,
      message: `Successfully restored profile backup for ${data.childProfile?.name || 'child'}!`,
    };
  } catch (err: any) {
    return { success: false, message: `Failed to restore: ${err.message || 'Unknown error'}` };
  }
}

export async function resetToDefaults(soundEffects?: boolean): Promise<void> {
  try {
    await wipeDeviceStorage();
  } catch {}
  if (soundEffects) playChime('clear');
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}
