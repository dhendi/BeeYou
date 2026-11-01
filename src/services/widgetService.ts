import {
  WidgetConfig,
  WidgetSize,
  DEFAULT_SMALL_WIDGET,
  DEFAULT_MEDIUM_WIDGET,
  DEFAULT_LARGE_WIDGET,
  DEFAULT_TABLET_XL_WIDGET,
  DEFAULT_AAC_TILES,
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
