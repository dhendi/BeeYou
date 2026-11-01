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
  return [
    { ...DEFAULT_MEDIUM_WIDGET },
    { ...DEFAULT_SMALL_WIDGET },
    { ...DEFAULT_LARGE_WIDGET },
    { ...DEFAULT_TABLET_XL_WIDGET },
  ];
}

export function loadSavedWidgets(): WidgetConfig[] {
  if (typeof window === 'undefined') return getInitialWidgets();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to load widgets from storage, using defaults:', err);
  }
  const defaults = getInitialWidgets();
  saveAllWidgets(defaults);
  return defaults;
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

  switch (size) {
    case 'small':
      return DEFAULT_SMALL_WIDGET;
    case 'large':
      return DEFAULT_LARGE_WIDGET;
    case 'tablet_xl':
      return DEFAULT_TABLET_XL_WIDGET;
    case 'medium':
    default:
      return DEFAULT_MEDIUM_WIDGET;
  }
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
        soundscapeTrack: 'rain',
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
  const morning = CURATED_PRESETS.find((p) => p.id === 'preset-morning-ready');
  return {
    id: 'preset-morning-ready',
    name: morning?.name || 'Morning Routine',
    size: 'medium',
    themeId: morning?.themeId || 'theme-classic',
    slots: morning?.slots || [],
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: new Date().toISOString(),
  };
}

export function getSchoolPresetWidget(): WidgetConfig {
  const school = CURATED_PRESETS.find((p) => p.id === 'preset-focus-transition');
  return {
    id: 'preset-focus-transition',
    name: school?.name || 'School & Focus',
    size: 'medium',
    themeId: school?.themeId || 'theme-dino',
    slots: school?.slots || [],
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: new Date().toISOString(),
  };
}

export function getBedtimePresetWidget(): WidgetConfig {
  const bedtime = CURATED_PRESETS.find((p) => p.id === 'preset-bedtime-calm');
  return {
    id: 'preset-bedtime-calm',
    name: bedtime?.name || 'Bedtime Calm',
    size: 'medium',
    themeId: bedtime?.themeId || 'theme-turtle',
    slots: bedtime?.slots || [],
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
      description: 'Morning Steps + Breakfast AAC requests',
      widget: getMorningPresetWidget(),
    };
  }

  // 2. School & Focus: 9:00 AM (540m) to 3:29 PM (929m)
  if (totalMins >= 540 && totalMins < 930) {
    return {
      profileId: 'school',
      name: 'School & Focus',
      timeRange: '9:00 AM – 3:30 PM',
      description: 'Visual Pie Timer + First • Then Board',
      widget: getSchoolPresetWidget(),
    };
  }

  // 3. Bedtime Calm: 7:00 PM (1140m) to 8:59 PM (1259m)
  if (totalMins >= 1140 && totalMins < 1260) {
    return {
      profileId: 'bedtime',
      name: 'Bedtime Calm',
      timeRange: '7:00 PM – 9:00 PM',
      description: 'Calm Breathing Pacer + Soothing Rain Soundscape',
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

