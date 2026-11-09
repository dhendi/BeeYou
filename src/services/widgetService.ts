import {
  WidgetConfig,
  WidgetSize,
  DEFAULT_SMALL_WIDGET,
  DEFAULT_MEDIUM_WIDGET,
  DEFAULT_LARGE_WIDGET,
  DEFAULT_TABLET_XL_WIDGET,
  DEFAULT_AAC_TILES,
  CURATED_PRESETS,
} from '../types/widgets';

const STORAGE_KEY = 'beeyou_saved_widgets_v2';
const ACTIVE_WIDGET_KEY_PREFIX = 'beeyou_active_widget_';

export function getInitialWidgets(): WidgetConfig[] {
  return [];
}

export function loadSavedWidgets(): WidgetConfig[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const DEMO_WIDGET_IDS = new Set(['preset-small-sos', 'preset-medium-split', 'preset-large-quad', 'preset-xl-command']);
        const clean = parsed.filter((w: WidgetConfig) => !DEMO_WIDGET_IDS.has(w.id));
        if (clean.length > 0) return clean;
      }
    }
  } catch (err) {
    console.warn('Failed to load widgets from storage:', err);
  }
  return [];
}

export function saveAllWidgets(widgets: WidgetConfig[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets));
    window.dispatchEvent(new CustomEvent('beeyou_widgets_updated', { detail: widgets }));
  } catch (err) {
    console.error('Failed to save widgets:', err);
  }
}

export function saveWidget(widget: WidgetConfig): void {
  const all = loadSavedWidgets();
  const index = all.findIndex((w) => w.id === widget.id);
  const updatedWidget = {
    ...widget,
    updatedAt: new Date().toISOString(),
  };

  if (index >= 0) {
    all[index] = updatedWidget;
  } else {
    all.push(updatedWidget);
  }

  saveAllWidgets(all);
  setActiveWidgetId(widget.size, widget.id);
}

export function getActiveWidget(size: WidgetSize = 'medium'): WidgetConfig {
  const all = loadSavedWidgets();
  const activeId = getActiveWidgetId(size);

  if (activeId) {
    const found = all.find((w) => w.id === activeId && w.size === size);
    if (found) return found;
  }

  const matchingSize = all.find((w) => w.size === size);
  if (matchingSize) return matchingSize;

  return {
    id: `widget-${size}-blank`,
    name: `Custom ${size.toUpperCase()} Widget`,
    size,
    themeId: 'theme-classic',
    slots: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function getActiveWidgetId(size: WidgetSize): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(`${ACTIVE_WIDGET_KEY_PREFIX}${size}`);
  } catch {
    return null;
  }
}

export function setActiveWidgetId(size: WidgetSize, id: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${ACTIVE_WIDGET_KEY_PREFIX}${size}`, id);
  } catch {}
}

export function createBlankWidget(size: WidgetSize, themeId: string = 'theme-classic'): WidgetConfig {
  const now = new Date().toISOString();
  const id = `widget-${size}-${Date.now()}`;

  let slotsCount = 1;
  if (size === 'medium') slotsCount = 2;
  else if (size === 'large') slotsCount = 4;
  else if (size === 'tablet_xl') slotsCount = 4;

  const slots = Array.from({ length: slotsCount }, (_, i) => {
    if (i === 0) {
      return {
        slotId: `slot-${i}`,
        moduleType: 'quick-aac' as const,
        aacTiles: DEFAULT_AAC_TILES,
      };
    }
    if (i === 1) {
      return {
        slotId: `slot-${i}`,
        moduleType: 'routine-pacer' as const,
      };
    }
    if (i === 2) {
      return {
        slotId: `slot-${i}`,
        moduleType: 'soundscape' as const,
        soundscapeTrack: 'rain' as const,
      };
    }
    return {
      slotId: `slot-${i}`,
      moduleType: 'digital-id' as const,
    };
  });

  return {
    id,
    name: `Custom ${size.toUpperCase()} Widget`,
    size,
    themeId,
    slots,
    createdAt: now,
    updatedAt: now,
  };
}

export interface WidgetProfile {
  id: string;
  name: string;
  description: string;
  size: WidgetSize;
  widgetId: string;
}

const PROFILES_KEY = 'beeyou_widget_profiles_v2';
const ACTIVE_PROFILE_KEY = 'beeyou_active_widget_profile_id';

export const DEFAULT_PROFILES: WidgetProfile[] = [
  { id: 'profile-morning', name: 'Morning Routine', description: 'Steps & breakfast requests', size: 'medium', widgetId: 'preset-medium-split' },
  { id: 'profile-school', name: 'School & Focus', description: 'Visual timer & tasks', size: 'medium', widgetId: 'preset-medium-split' },
  { id: 'profile-bedtime', name: 'Bedtime Calm', description: 'Sensory calming & resting', size: 'medium', widgetId: 'preset-medium-split' },
];

export function loadWidgetProfiles(): WidgetProfile[] {
  if (typeof window === 'undefined') return DEFAULT_PROFILES;
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_PROFILES;
}

export function saveWidgetProfiles(profiles: WidgetProfile[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {}
}

export function getActiveProfileId(): string {
  if (typeof window === 'undefined') return 'profile-morning';
  try {
    return localStorage.getItem(ACTIVE_PROFILE_KEY) || 'profile-morning';
  } catch {
    return 'profile-morning';
  }
}

export function setActiveProfileId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ACTIVE_PROFILE_KEY, id);
  } catch {}
}

export interface TimeOfDayProfileInfo {
  profileId: 'morning' | 'school' | 'bedtime' | 'default';
  name: string;
  timeRange: string;
  description: string;
  widget: WidgetConfig;
}

export const AUTO_SCHEDULE_KEY = 'beeyou_widget_auto_schedule_v1';

export function isAutoScheduleEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = localStorage.getItem(AUTO_SCHEDULE_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setAutoScheduleEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(AUTO_SCHEDULE_KEY, String(enabled));
    window.dispatchEvent(new CustomEvent('beeyou_widget_auto_schedule_changed', { detail: { enabled } }));
  } catch {}
}

export function getMorningPresetWidget(): WidgetConfig {
  return {
    id: 'preset-morning-smart-stack',
    name: 'Morning Smart Stack',
    size: 'large',
    themeId: 'theme-classic',
    slots: [
      {
        slotId: 'slot-0',
        moduleType: 'routine-pacer',
        customTitle: 'Morning Routine',
        routineTitle: 'Brush Teeth',
        routineStepText: 'Step 1 of 4',
        routineMinutesLeft: 3,
        routineIconKey: 'toothbrush',
      },
      {
        slotId: 'slot-1',
        moduleType: 'quick-aac',
        customTitle: 'Breakfast AAC',
        aacTiles: [
          { id: 'water', label: 'Water', iconKey: 'water', color: 'bg-sky-100 text-sky-900 border-sky-300', category: 'needs' },
          { id: 'toast', label: 'Toast', iconKey: 'toast', color: 'bg-amber-100 text-amber-900 border-amber-300', category: 'food' },
          { id: 'snack', label: 'Cereal', iconKey: 'snack', color: 'bg-orange-100 text-orange-900 border-orange-300', category: 'food' },
          { id: 'help', label: 'Help', iconKey: 'help', color: 'bg-rose-100 text-rose-900 border-rose-300', category: 'needs' },
        ],
      },
      {
        slotId: 'slot-2',
        moduleType: 'pie-timer',
        customTitle: 'Visual Timer',
        pieTimerMinutes: 10,
        pieTimerSecondsLeft: 600,
        pieTimerRunning: true,
      },
    ],
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: new Date().toISOString(),
  };
}

export function getSchoolPresetWidget(): WidgetConfig {
  return {
    id: 'preset-school-smart-stack',
    name: 'School & Focus Smart Stack',
    size: 'large',
    themeId: 'theme-turtle',
    slots: [
      {
        slotId: 'slot-0',
        moduleType: 'calm-meter',
        customTitle: 'Visual Breathing Pacer',
        breathPaceSeconds: 4,
      },
      {
        slotId: 'slot-1',
        moduleType: 'soundscape',
        customTitle: 'Sensory Soundscapes',
        soundscapeTrack: 'rain',
      },
      {
        slotId: 'slot-2',
        moduleType: 'quick-aac',
        customTitle: 'Break Request AAC',
        aacTiles: [
          { id: 'break', label: 'Break', iconKey: 'break', color: 'bg-purple-100 text-purple-900 border-purple-300', category: 'needs' },
          { id: 'quiet', label: 'Quiet', iconKey: 'quiet', color: 'bg-teal-100 text-teal-900 border-teal-300', category: 'needs' },
          { id: 'stop', label: 'Stop', iconKey: 'stop', color: 'bg-rose-100 text-rose-900 border-rose-300', category: 'needs' },
          { id: 'help', label: 'Need Space', iconKey: 'help', color: 'bg-amber-100 text-amber-900 border-amber-300', category: 'needs' },
        ],
      },
    ],
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: new Date().toISOString(),
  };
}

export function getBedtimePresetWidget(): WidgetConfig {
  return {
    id: 'preset-bedtime-smart-stack',
    name: 'Bedtime Calm Smart Stack',
    size: 'large',
    themeId: 'theme-slate',
    slots: [
      {
        slotId: 'slot-0',
        moduleType: 'routine-pacer',
        customTitle: 'Bedtime Checklist',
        routineTitle: 'Pajamas & Brush Teeth',
        routineStepText: 'Step 1 of 3',
        routineMinutesLeft: 10,
        routineIconKey: 'toothbrush',
      },
      {
        slotId: 'slot-1',
        moduleType: 'soundscape',
        customTitle: 'Calm Night Ambient Noise',
        soundscapeTrack: 'brown-noise',
      },
      {
        slotId: 'slot-2',
        moduleType: 'mood-checkin',
        customTitle: 'Mood Thermometer Check-In',
        moodSelected: 'calm',
      },
    ],
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: new Date().toISOString(),
  };
}

export function getTimeOfDayProfile(testHour?: number, testMinute?: number): TimeOfDayProfileInfo {
  const now = new Date();
  const hour = testHour !== undefined ? testHour : now.getHours();
  const minute = testMinute !== undefined ? testMinute : now.getMinutes();
  const totalMins = hour * 60 + minute;

  // 1. Morning Routine: 7:00 AM (420m) to 8:59 AM (539m)
  if (totalMins >= 420 && totalMins < 540) {
    return {
      profileId: 'morning',
      name: 'Morning Routine',
      timeRange: '7:00 AM – 9:00 AM',
      description: 'Morning Routine + Breakfast AAC + Visual Timer',
      widget: getMorningPresetWidget(),
    };
  }

  // 2. School & Focus: 9:00 AM (540m) to 2:59 PM (899m)
  if (totalMins >= 540 && totalMins < 900) {
    return {
      profileId: 'school',
      name: 'School & Focus',
      timeRange: '9:00 AM – 3:00 PM',
      description: 'Visual Breathing Pacer + Sensory Soundscapes + Break Request AAC',
      widget: getSchoolPresetWidget(),
    };
  }

  // 3. Evening & Bedtime Calm: 7:00 PM (1140m) to 8:59 PM (1259m)
  if (totalMins >= 1140 && totalMins < 1260) {
    return {
      profileId: 'bedtime',
      name: 'Evening & Bedtime',
      timeRange: '7:00 PM – 9:00 PM',
      description: 'Bedtime Checklist + Calm Night Ambient Noise + Mood Thermometer Check-In',
      widget: getBedtimePresetWidget(),
    };
  }

  // 4. General / Default Hours
  return {
    profileId: 'default',
    name: 'General Day',
    timeRange: 'General Hours',
    description: 'Active customized widget layout',
    widget: getActiveWidget('medium'),
  };
}

