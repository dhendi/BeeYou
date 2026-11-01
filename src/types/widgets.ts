import { isTabletDevice } from '../utils/deviceHelper';

export type WidgetSize = 'small' | 'medium' | 'large' | 'tablet_xl';

export function getSupportedWidgetSizesForDevice(): WidgetSize[] {
  return isTabletDevice()
    ? ['small', 'medium', 'large', 'tablet_xl']
    : ['small', 'medium', 'large'];
}

export type WidgetModuleType =
  | 'quick-aac'
  | 'routine-pacer'
  | 'first-then'
  | 'digital-id'
  | 'soundscape'
  | 'calm-meter'
  | 'spoon-budget';

export interface QuickAacTile {
  id: string;
  label: string;
  iconKey: 'help' | 'break' | 'water' | 'snack' | 'bathroom' | 'play' | 'comfort' | 'quiet' | 'yes' | 'no' | 'more' | 'stop';
  color: string;
}

export interface WidgetSlotConfig {
  slotId: string;
  moduleType: WidgetModuleType;
  customTitle?: string;

  // 1. Quick AAC
  aacTiles?: QuickAacTile[];

  // 2. Routine Pacer
  routineTitle?: string;
  routineStepText?: string;
  routineMinutesLeft?: number;
  routineIconKey?: 'toothbrush' | 'backpack' | 'sneakers' | 'wash_hands';

  // 3. First • Then
  firstTask?: { title: string; iconKey: 'toothbrush' | 'sneakers' | 'wash_hands' | 'backpack' };
  thenReward?: { title: string; iconKey: 'bubbles' | 'lego' | 'snack' | 'play' };

  // 4. Digital Safety ID
  emergencyContactName?: string;
  emergencyPhone?: string;
  medicalNote?: string;

  // 5. Soundscape
  soundscapeTrack?: 'rain' | 'ocean' | 'brown-noise' | 'forest';

  // 6. Calm Breath
  breathPaceSeconds?: number;

  // 7. Spoon Budget
  totalSpoons?: number;
  activeSpoons?: number;
}

export interface WidgetConfig {
  id: string;
  name: string;
  size: WidgetSize;
  themeId: string;
  slots: WidgetSlotConfig[];
  createdAt: string;
  updatedAt: string;
}

export interface ModuleMetadata {
  type: WidgetModuleType;
  name: string;
  description: string;
  badge: string;
  iconKey: string;
  allowedSizes: WidgetSize[];
}

export const AVAILABLE_MODULES: Record<WidgetModuleType, ModuleMetadata> = {
  'quick-aac': {
    type: 'quick-aac',
    name: 'Quick AAC Talker',
    description: '1-tap voice speech buttons for urgent communication needs.',
    badge: 'Communication',
    iconKey: 'message',
    allowedSizes: ['small', 'medium', 'large', 'tablet_xl'],
  },
  'routine-pacer': {
    type: 'routine-pacer',
    name: 'Daily Routine Pacer',
    description: 'Active task countdown timer, step title, and 1-tap checkmark.',
    badge: 'Structure',
    iconKey: 'calendar',
    allowedSizes: ['medium', 'large', 'tablet_xl'],
  },
  'first-then': {
    type: 'first-then',
    name: 'First-Then Board',
    description: 'Visual transition board: First task, Then reward activity.',
    badge: 'Visuals',
    iconKey: 'arrow',
    allowedSizes: ['small', 'medium', 'large', 'tablet_xl'],
  },
  'digital-id': {
    type: 'digital-id',
    name: 'Digital Safety ID',
    description: 'Emergency caregiver contact, condition badge, and AAC notice.',
    badge: 'Safety',
    iconKey: 'id-card',
    allowedSizes: ['small', 'medium', 'large', 'tablet_xl'],
  },
  'soundscape': {
    type: 'soundscape',
    name: 'Sensory Soundscape',
    description: 'Instant play/pause for calming rain, ocean, brown noise.',
    badge: 'Sensory',
    iconKey: 'music',
    allowedSizes: ['small', 'medium', 'large', 'tablet_xl'],
  },
  'calm-meter': {
    type: 'calm-meter',
    name: 'Calm & Breathing Meter',
    description: '5-point emotional regulation scale & box-breathing rhythm.',
    badge: 'Regulation',
    iconKey: 'activity',
    allowedSizes: ['small', 'medium', 'large', 'tablet_xl'],
  },
  'spoon-budget': {
    type: 'spoon-budget',
    name: 'Spoon Energy Budget',
    description: 'Visual sensory energy battery showing remaining daily spoons.',
    badge: 'Energy',
    iconKey: 'battery',
    allowedSizes: ['small', 'medium', 'large', 'tablet_xl'],
  },
};

export const DEFAULT_AAC_TILES: QuickAacTile[] = [
  { id: 'help', label: 'Help', iconKey: 'help', color: 'bg-amber-100 text-amber-900 border-amber-300' },
  { id: 'water', label: 'Water', iconKey: 'water', color: 'bg-sky-100 text-sky-900 border-sky-300' },
  { id: 'break', label: 'Break', iconKey: 'break', color: 'bg-purple-100 text-purple-900 border-purple-300' },
  { id: 'bathroom', label: 'Toilet', iconKey: 'bathroom', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
];

export const AAC_TILE_CATALOG: QuickAacTile[] = [
  { id: 'help', label: 'Help', iconKey: 'help', color: 'bg-amber-100 text-amber-900 border-amber-300' },
  { id: 'water', label: 'Water', iconKey: 'water', color: 'bg-sky-100 text-sky-900 border-sky-300' },
  { id: 'break', label: 'Break', iconKey: 'break', color: 'bg-purple-100 text-purple-900 border-purple-300' },
  { id: 'bathroom', label: 'Toilet', iconKey: 'bathroom', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  { id: 'snack', label: 'Snack', iconKey: 'snack', color: 'bg-orange-100 text-orange-900 border-orange-300' },
  { id: 'play', label: 'Play', iconKey: 'play', color: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  { id: 'comfort', label: 'Comfort', iconKey: 'comfort', color: 'bg-pink-100 text-pink-900 border-pink-300' },
  { id: 'quiet', label: 'Quiet', iconKey: 'quiet', color: 'bg-teal-100 text-teal-900 border-teal-300' },
];

export const ROUTINE_PRESETS = [
  { id: 'brush_teeth', title: 'Brush Teeth', step: 'Step 2 of 4', mins: 5, iconKey: 'toothbrush' as const },
  { id: 'get_dressed', title: 'Get Dressed', step: 'Step 1 of 3', mins: 10, iconKey: 'sneakers' as const },
  { id: 'pack_backpack', title: 'Pack Backpack', step: 'Step 3 of 3', mins: 5, iconKey: 'backpack' as const },
  { id: 'wash_hands', title: 'Wash Hands', step: 'Step 1 of 2', mins: 3, iconKey: 'wash_hands' as const },
];

export const FIRST_TASK_OPTIONS = [
  { id: 'brushing', title: 'Brushing', iconKey: 'toothbrush' as const },
  { id: 'shoes', title: 'Shoes', iconKey: 'sneakers' as const },
  { id: 'hands', title: 'Wash Hands', iconKey: 'wash_hands' as const },
  { id: 'backpack', title: 'Backpack', iconKey: 'backpack' as const },
];

export const THEN_REWARD_OPTIONS = [
  { id: 'play', title: 'Play Time', iconKey: 'bubbles' as const },
  { id: 'lego', title: 'Lego Time', iconKey: 'lego' as const },
  { id: 'snack', title: 'Snack', iconKey: 'snack' as const },
  { id: 'free', title: 'Free Time', iconKey: 'play' as const },
];

export const SOUNDSCAPE_TRACKS = [
  { id: 'rain', label: 'Gentle Rain', desc: 'Soft rainfall' },
  { id: 'ocean', label: 'Ocean Waves', desc: 'Rhythmic tides' },
  { id: 'brown-noise', label: 'Brown Noise', desc: 'Deep warm drone' },
  { id: 'forest', label: 'Forest Wind', desc: 'Rustling trees' },
];

export const WIDGET_THEMES = [
  { id: 'theme-classic', name: 'Sunny Classic', bg: 'bg-[#FAF7EE]', border: 'border-stone-300', dot: 'bg-amber-400' },
  { id: 'theme-turtle', name: 'Turtle Calm', bg: 'bg-[#F2F9F5]', border: 'border-emerald-300', dot: 'bg-emerald-500' },
  { id: 'theme-dino', name: 'Friendly Dino', bg: 'bg-[#FAF5EE]', border: 'border-amber-300', dot: 'bg-amber-600' },
  { id: 'theme-frog', name: 'Playful Frog', bg: 'bg-[#F5FAF0]', border: 'border-lime-300', dot: 'bg-lime-500' },
  { id: 'theme-slate', name: 'Midnight Soft', bg: 'bg-slate-900', border: 'border-slate-700', dot: 'bg-indigo-500' },
];

export const DEFAULT_SMALL_WIDGET: WidgetConfig = {
  id: 'preset-small-sos',
  name: 'Emergency AAC & SOS',
  size: 'small',
  themeId: 'theme-classic',
  slots: [
    {
      slotId: 'slot-0',
      moduleType: 'quick-aac',
      aacTiles: [
        { id: 'help', label: 'Help', iconKey: 'help', color: 'bg-amber-100 text-amber-900 border-amber-300' },
        { id: 'break', label: 'Break', iconKey: 'break', color: 'bg-purple-100 text-purple-900 border-purple-300' },
      ],
    },
  ],
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
};

export const DEFAULT_MEDIUM_WIDGET: WidgetConfig = {
  id: 'preset-medium-split',
  name: 'Daily Split Hub',
  size: 'medium',
  themeId: 'theme-classic',
  slots: [
    {
      slotId: 'slot-0',
      moduleType: 'quick-aac',
      aacTiles: DEFAULT_AAC_TILES,
    },
    {
      slotId: 'slot-1',
      moduleType: 'routine-pacer',
      customTitle: 'Morning Routine',
    },
  ],
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
};

export const DEFAULT_LARGE_WIDGET: WidgetConfig = {
  id: 'preset-large-hub',
  name: 'All-In-One Bento Hub',
  size: 'large',
  themeId: 'theme-classic',
  slots: [
    {
      slotId: 'slot-0',
      moduleType: 'quick-aac',
      aacTiles: DEFAULT_AAC_TILES,
    },
    {
      slotId: 'slot-1',
      moduleType: 'routine-pacer',
      customTitle: 'Afternoon Schedule',
    },
    {
      slotId: 'slot-2',
      moduleType: 'soundscape',
      soundscapeTrack: 'rain',
    },
    {
      slotId: 'slot-3',
      moduleType: 'digital-id',
    },
  ],
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
};

export const DEFAULT_TABLET_XL_WIDGET: WidgetConfig = {
  id: 'preset-tablet-xl',
  name: 'Tablet Command Center',
  size: 'tablet_xl',
  themeId: 'theme-classic',
  slots: [
    {
      slotId: 'slot-0',
      moduleType: 'quick-aac',
      aacTiles: DEFAULT_AAC_TILES,
    },
    {
      slotId: 'slot-1',
      moduleType: 'routine-pacer',
    },
    {
      slotId: 'slot-2',
      moduleType: 'first-then',
    },
    {
      slotId: 'slot-3',
      moduleType: 'digital-id',
    },
  ],
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
};
