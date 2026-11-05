import { Preferences } from '@capacitor/preferences';
import { isNativePlatform } from '../utils/audio/nativeSpeech';

export interface NativeWidgetSyncPayload {
  smartStackEnabled?: boolean;
  aac1?: { label: string; say: string };
  aac2?: { label: string; say: string };
  aac3?: { label: string; say: string };
  aac4?: { label: string; say: string };
  routineTask?: string;
  routineStepIndex?: number;
  routineMins?: number;
}

const DEFAULT_SYNC_PAYLOAD: NativeWidgetSyncPayload = {
  smartStackEnabled: true,
  aac1: { label: 'Yes ✓', say: 'Yes' },
  aac2: { label: 'No ✗', say: 'No' },
  aac3: { label: 'Help !', say: 'I need help' },
  aac4: { label: 'Water 💧', say: 'I want water' },
  routineTask: 'Brush Teeth',
  routineStepIndex: 0,
  routineMins: 3,
};

/**
 * Synchronizes current web-app state (AAC choices, routine steps, Smart Stack state)
 * to Android native SharedPreferences (`CapacitorStorage`) so that native Android
 * AppWidgetProvider widgets update their RemoteViews seamlessly.
 */
export async function syncNativeWidgets(data?: Partial<NativeWidgetSyncPayload>): Promise<void> {
  const merged: NativeWidgetSyncPayload = {
    ...DEFAULT_SYNC_PAYLOAD,
    ...data,
  };

  try {
    const promises: Promise<void>[] = [
      Preferences.set({ key: 'beeyou_native_smart_stack', value: String(merged.smartStackEnabled ?? true) }),
      Preferences.set({ key: 'beeyou_native_aac_1_label', value: merged.aac1?.label || 'Yes ✓' }),
      Preferences.set({ key: 'beeyou_native_aac_1_say', value: merged.aac1?.say || 'Yes' }),
      Preferences.set({ key: 'beeyou_native_aac_2_label', value: merged.aac2?.label || 'No ✗' }),
      Preferences.set({ key: 'beeyou_native_aac_2_say', value: merged.aac2?.say || 'No' }),
      Preferences.set({ key: 'beeyou_native_aac_3_label', value: merged.aac3?.label || 'Help !' }),
      Preferences.set({ key: 'beeyou_native_aac_3_say', value: merged.aac3?.say || 'I need help' }),
      Preferences.set({ key: 'beeyou_native_aac_4_label', value: merged.aac4?.label || 'Water 💧' }),
      Preferences.set({ key: 'beeyou_native_aac_4_say', value: merged.aac4?.say || 'I want water' }),
      Preferences.set({ key: 'beeyou_native_routine_task', value: merged.routineTask || 'Brush Teeth' }),
      Preferences.set({ key: 'beeyou_native_routine_step_index', value: String(merged.routineStepIndex ?? 0) }),
      Preferences.set({ key: 'beeyou_native_routine_mins', value: String(merged.routineMins ?? 3) }),
    ];

    await Promise.all(promises);

    // Save mirror in localStorage for web testing
    if (typeof window !== 'undefined') {
      localStorage.setItem('beeyou_native_smart_stack', String(merged.smartStackEnabled ?? true));
      localStorage.setItem('beeyou_native_routine_task', merged.routineTask || 'Brush Teeth');
    }
  } catch (err) {
    console.warn('Failed to sync data to native widget storage:', err);
  }
}
