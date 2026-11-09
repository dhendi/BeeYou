import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';
import { t, getLanguage } from '../services/translator';
import { 
  X, 
  Printer, 
  Download, 
  CheckSquare, 
  Scissors, 
  ArrowRight, 
  Palette, 
  Star, 
  Clock, 
  Check, 
  Layers,
  Sun,
  Smile,
  MessageSquare,
  Pill,
  Crown,
  FileText,
  TrendingUp,
  ShieldCheck,
  HeartPulse,
  Activity,
  Lightbulb,
  Award,
  Pin,
  CheckCircle2,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Save,
  Sparkles,
  SlidersHorizontal,
  Eye,
  EyeOff,
  Pencil,
  CheckCircle,
  Search,
  Phone
} from 'lucide-react';
import { RoutineStickerIcon, HaircutAdventureSticker } from './icons/JournalStickers';
import { resolveAacImageUrl } from '../services/symbolService';
import { Routine, VisualScheduleStep } from '../types';
import { computeAacCommunicationMetrics, computeAacIepGoals } from '../utils/aacAnalytics';
import { getCaregiverMoodCheckins } from '../services/caregiverDailyLog';
import { Smartphone } from 'lucide-react';

export interface PrintableRoutineTemplate {
  id: string;
  title: string;
  emoji: string;
  time: string;
  category: 'morning' | 'bedtime' | 'school' | 'sensory' | 'health';
  steps: {
    id: string;
    title: string;
    emoji: string;
    durationMin: number;
    instruction?: string;
    sensoryNote?: string;
  }[];
}

export const PRINTABLE_ROUTINE_TEMPLATES: PrintableRoutineTemplate[] = [
  {
    id: 'tpl-morning',
    title: 'Morning Routine',
    emoji: 'sun',
    time: 'Morning • Daily',
    category: 'morning',
    steps: [
      { id: 'm-1', title: 'Wake Up & Stretch', emoji: 'sun', durationMin: 5, instruction: 'Take 3 gentle morning breaths and stretch arms up.' },
      { id: 'm-2', title: 'Use the Bathroom', emoji: 'soap', durationMin: 5, instruction: 'Wash hands with warm water and soap.' },
      { id: 'm-3', title: 'Brush Teeth', emoji: 'toothbrush', durationMin: 3, instruction: 'Brush gently for 2 full minutes.' },
      { id: 'm-4', title: 'Breakfast', emoji: 'pancakes', durationMin: 20, instruction: 'Enjoy healthy breakfast and sip fresh water.' },
      { id: 'm-5', title: 'Get Dressed', emoji: 'shirt', durationMin: 10, instruction: 'Pick soft comfortable sensory-friendly clothes.' },
      { id: 'm-6', title: 'Pack Backpack', emoji: 'backpack', durationMin: 5, instruction: 'Check water bottle, communication device, and snack.' },
    ],
  },
  {
    id: 'tpl-bedtime',
    title: 'Bedtime Calm Flow',
    emoji: 'moon',
    time: 'Evening • 7:30 PM',
    category: 'bedtime',
    steps: [
      { id: 'b-1', title: 'Put on Pyjamas', emoji: 'shirt', durationMin: 5, instruction: 'Change into soft, cozy sleepwear.' },
      { id: 'b-2', title: 'Brush Teeth', emoji: 'toothbrush', durationMin: 3, instruction: 'Brush top, bottom, and tongue gently.' },
      { id: 'b-3', title: 'Quiet Reading or Audio', emoji: 'book', durationMin: 15, instruction: 'Read favorite story or listen to gentle chimes.' },
      { id: 'b-4', title: 'Lights Dim & Deep Breaths', emoji: 'calm', durationMin: 5, instruction: 'Turn on nightlight and take 4 slow turtle breaths.' },
      { id: 'b-5', title: 'Sleep Soundly', emoji: 'bed', durationMin: 480, instruction: 'Rest body and recharge for tomorrow.' },
    ],
  },
  {
    id: 'tpl-afterschool',
    title: 'After School Wind-Down',
    emoji: 'backpack',
    time: 'After School • 3:30 PM',
    category: 'school',
    steps: [
      { id: 'a-1', title: 'Unpack Backpack & Shoes', emoji: 'shoes', durationMin: 5, instruction: 'Hang up jacket and put shoes in their spot.' },
      { id: 'a-2', title: 'Healthy Snack & Water', emoji: 'apple', durationMin: 15, instruction: 'Crunchy or chewy sensory snack and cool water.' },
      { id: 'a-3', title: 'Sensory Decompression Break', emoji: 'headphones', durationMin: 20, instruction: 'Noise canceling headphones, dim lights, or fidget toy.' },
      { id: 'a-4', title: 'Homework or Learning Quest', emoji: 'pencil', durationMin: 25, instruction: 'Work one problem at a time with a gentle visual timer.' },
      { id: 'a-5', title: 'Free Creative Play', emoji: 'sparkles', durationMin: 30, instruction: 'Play with favorite special interest toys.' },
    ],
  },
  {
    id: 'tpl-sensory',
    title: 'Sensory Reset Routine',
    emoji: 'turtle',
    time: 'As Needed • Anytime',
    category: 'sensory',
    steps: [
      { id: 's-1', title: 'Move to Safe Calm Space', emoji: 'blanket', durationMin: 3, instruction: 'Go to calm corner, sensory tent, or quiet room.' },
      { id: 's-2', title: 'Slow Deep Breathing', emoji: 'lungs', durationMin: 4, instruction: 'Inhale like smelling a flower, exhale blowing a candle.' },
      { id: 's-3', title: 'Sensory Tool / Squishy Dino', emoji: 'dino', durationMin: 5, instruction: 'Squeeze, stretch, or tap favorite calming texture.' },
      { id: 's-4', title: 'Drink Cold Water', emoji: 'water', durationMin: 3, instruction: 'Slow sips through a straw to activate oral sensory regulation.' },
      { id: 's-5', title: 'Check In With Feelings', emoji: 'heart', durationMin: 5, instruction: 'Point to how body feels now on emotion scale.' },
    ],
  },
  {
    id: 'tpl-classroom',
    title: 'Classroom & Study Steps',
    emoji: 'book',
    time: 'School Hours',
    category: 'school',
    steps: [
      { id: 'c-1', title: 'Organize Desk Space', emoji: 'pencil', durationMin: 5, instruction: 'Pencil, paper, and communication tools ready.' },
      { id: 'c-2', title: 'Focus Work Block 1', emoji: 'clock', durationMin: 20, instruction: 'Listen to instructions and complete current task.' },
      { id: 'c-3', title: 'Sensory / Movement Break', emoji: 'shoes', durationMin: 5, instruction: 'Chair push-ups, wall stretch, or water break.' },
      { id: 'c-4', title: 'Focus Work Block 2', emoji: 'book', durationMin: 20, instruction: 'Continue project or partner reading.' },
      { id: 'c-5', title: 'Clean Up & Pack Bag', emoji: 'backpack', durationMin: 5, instruction: 'Tuck materials neatly into folder.' },
    ],
  },
  {
    id: 'tpl-hygiene',
    title: 'Hygiene & Self-Care Flow',
    emoji: 'soap',
    time: 'Daily Care',
    category: 'health',
    steps: [
      { id: 'h-1', title: 'Wash Face & Hands', emoji: 'soap', durationMin: 3, instruction: 'Warm water, gentle lather, pat dry.' },
      { id: 'h-2', title: 'Brush & Floss Teeth', emoji: 'toothbrush', durationMin: 4, instruction: 'Gentle circular brushing with favorite toothpaste.' },
      { id: 'h-3', title: 'Comb or Brush Hair', emoji: 'hair', durationMin: 3, instruction: 'Detangle gently from bottom to top.' },
      { id: 'h-4', title: 'Put on Clean Clothes', emoji: 'shirt', durationMin: 5, instruction: 'Fresh socks and comfortable tagless clothing.' },
      { id: 'h-5', title: 'Take Daily Medication', emoji: 'pill', durationMin: 2, instruction: 'Take vitamins or prescribed reminders with water.' },
    ],
  },
];

export interface RoutineIconOption {
  id: string;
  emoji: string;
  label: string;
  category: 'hygiene' | 'meals' | 'school' | 'sensory' | 'home';
}

export const ROUTINE_ICON_OPTIONS: RoutineIconOption[] = [
  // Hygiene
  { id: 'toothbrush', emoji: 'toothbrush', label: 'Toothbrush', category: 'hygiene' },
  { id: 'soap', emoji: 'soap', label: 'Soap & Hands', category: 'hygiene' },
  { id: 'bath', emoji: 'bath', label: 'Bath / Shower', category: 'hygiene' },
  { id: 'hair', emoji: 'hair', label: 'Hairbrush', category: 'hygiene' },
  { id: 'shirt', emoji: 'shirt', label: 'Clothes', category: 'hygiene' },
  { id: 'shoes', emoji: 'shoes', label: 'Shoes', category: 'hygiene' },
  { id: 'pill', emoji: 'pill', label: 'Medication', category: 'hygiene' },

  // Meals & Food
  { id: 'pancakes', emoji: 'pancakes', label: 'Pancakes / Breakfast', category: 'meals' },
  { id: 'apple', emoji: 'apple', label: 'Apple / Snack', category: 'meals' },
  { id: 'food', emoji: 'food', label: 'Meal / Dinner', category: 'meals' },
  { id: 'water', emoji: 'water', label: 'Water Bottle', category: 'meals' },

  // School & Learning
  { id: 'backpack', emoji: 'backpack', label: 'Backpack', category: 'school' },
  { id: 'bus', emoji: 'bus', label: 'School Bus', category: 'school' },
  { id: 'book', emoji: 'book', label: 'Reading Book', category: 'school' },
  { id: 'pencil', emoji: 'pencil', label: 'Pencil / Homework', category: 'school' },
  { id: 'clock', emoji: 'clock', label: 'Clock / Timer', category: 'school' },
  { id: 'computer', emoji: 'computer', label: 'Tablet / Computer', category: 'school' },

  // Sensory & Calm
  { id: 'headphones', emoji: 'headphones', label: 'Headphones', category: 'sensory' },
  { id: 'calm', emoji: 'calm', label: 'Belly Breathing', category: 'sensory' },
  { id: 'blanket', emoji: 'blanket', label: 'Cozy Blanket', category: 'sensory' },
  { id: 'dino', emoji: 'dino', label: 'Squishy Dino', category: 'sensory' },
  { id: 'turtle', emoji: 'turtle', label: 'Wise Turtle', category: 'sensory' },
  { id: 'heart', emoji: 'heart', label: 'Heart Hug', category: 'sensory' },
  { id: 'sparkles', emoji: 'sparkles', label: 'Sparkles', category: 'sensory' },
  { id: 'star', emoji: 'star', label: 'Gold Star', category: 'sensory' },

  // Home & Sleep
  { id: 'sun', emoji: 'sun', label: 'Morning Sun', category: 'home' },
  { id: 'moon', emoji: 'moon', label: 'Night Moon', category: 'home' },
  { id: 'bed', emoji: 'bed', label: 'Bed / Sleep', category: 'home' },
  { id: 'toy', emoji: 'puzzle', label: 'Toys / Play', category: 'home' },
  { id: 'music', emoji: 'music', label: 'Music / Chimes', category: 'home' },
];

export type ScheduleThemeColor = 'amber' | 'emerald' | 'sky' | 'purple' | 'rose' | 'slate';

export const THEME_COLOR_CONFIG: Record<
  ScheduleThemeColor,
  {
    name: string;
    border: string;
    eyebrow: string;
    iconBg: string;
    iconBorder: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    awardIcon: string;
    ring: string;
    dotBg: string;
  }
> = {
  amber: {
    name: 'Honey Amber',
    border: 'border-amber-400',
    eyebrow: 'text-amber-700',
    iconBg: 'bg-amber-100',
    iconBorder: 'border-amber-300',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-700',
    badgeBorder: 'border-amber-200',
    awardIcon: 'text-amber-500',
    ring: 'focus:ring-amber-400',
    dotBg: 'bg-amber-400',
  },
  emerald: {
    name: 'Forest Emerald',
    border: 'border-emerald-500',
    eyebrow: 'text-emerald-700',
    iconBg: 'bg-emerald-100',
    iconBorder: 'border-emerald-300',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    badgeBorder: 'border-emerald-200',
    awardIcon: 'text-emerald-600',
    ring: 'focus:ring-emerald-400',
    dotBg: 'bg-emerald-500',
  },
  sky: {
    name: 'Ocean Sky',
    border: 'border-sky-500',
    eyebrow: 'text-sky-700',
    iconBg: 'bg-sky-100',
    iconBorder: 'border-sky-300',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-700',
    badgeBorder: 'border-sky-200',
    awardIcon: 'text-sky-500',
    ring: 'focus:ring-sky-400',
    dotBg: 'bg-sky-500',
  },
  purple: {
    name: 'Cosmic Lavender',
    border: 'border-purple-500',
    eyebrow: 'text-purple-700',
    iconBg: 'bg-purple-100',
    iconBorder: 'border-purple-300',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-700',
    badgeBorder: 'border-purple-200',
    awardIcon: 'text-purple-500',
    ring: 'focus:ring-purple-400',
    dotBg: 'bg-purple-500',
  },
  rose: {
    name: 'Coral Rose',
    border: 'border-rose-400',
    eyebrow: 'text-rose-700',
    iconBg: 'bg-rose-100',
    iconBorder: 'border-rose-300',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700',
    badgeBorder: 'border-rose-200',
    awardIcon: 'text-rose-500',
    ring: 'focus:ring-rose-400',
    dotBg: 'bg-rose-400',
  },
  slate: {
    name: 'Minimal Slate',
    border: 'border-stone-500',
    eyebrow: 'text-stone-700',
    iconBg: 'bg-stone-100',
    iconBorder: 'border-stone-300',
    badgeBg: 'bg-stone-50',
    badgeText: 'text-stone-700',
    badgeBorder: 'border-stone-200',
    awardIcon: 'text-stone-500',
    ring: 'focus:ring-stone-400',
    dotBg: 'bg-stone-500',
  },
};

export type ChecklistCheckStyle = 'circle' | 'square' | 'star' | 'smiley' | 'timestamp';
export type ScheduleDensity = 'standard' | 'spacious' | 'compact';

export interface EditableVisualStep {
  id: string;
  title: string;
  emoji: string;
  durationMin?: number | '';
  instruction?: string;
  sensoryNote?: string;
}

export interface EditableScheduleState {
  eyebrow: string;
  title: string;
  scheduledTime: string;
  badgeLabel: string;
  routineEmoji: string;
  steps: EditableVisualStep[];
  completionRewardTitle: string;
  completionRewardText: string;
  notesLabel: string;
}

export interface EditableMedItem {
  id: string;
  name: string;
  dosage: string;
  unit: string;
  times: string; // Comma-separated dose times (e.g. "8:00 AM, 8:00 PM")
  instructions: string;
  totalQuantity: string;
}

export interface EditableMedChartState {
  eyebrow: string;
  title: string;
  subtitle: string;
  weekOf: string;
  doctorPharmacy: string;
  allergiesNotes: string;
  emergencyContact: string;
  items: EditableMedItem[];
}

export const COMMON_MED_PRESETS: {
  id: string;
  label: string;
  badge: string;
  items: EditableMedItem[];
}[] = [
  {
    id: 'starter-daily',
    label: 'Standard Daily Support',
    badge: '4 Meds',
    items: [
      {
        id: 'med-multi',
        name: 'Daily Multivitamin & Minerals',
        dosage: '1',
        unit: 'gummy',
        times: '8:00 AM',
        instructions: 'Chew with breakfast and water',
        totalQuantity: '30'
      },
      {
        id: 'med-sleep',
        name: 'Melatonin Gentle Sleep Support',
        dosage: '1',
        unit: 'gummy',
        times: '7:30 PM',
        instructions: 'Take 30 minutes before bedtime with dim lights',
        totalQuantity: '30'
      },
      {
        id: 'med-allergy',
        name: 'Children Allergy Relief',
        dosage: '1',
        unit: 'tablet',
        times: '8:00 AM',
        instructions: 'Take once daily in morning with water',
        totalQuantity: '30'
      },
      {
        id: 'med-hydration',
        name: 'Hydration & Electrolyte Drops',
        dosage: '1',
        unit: 'packet',
        times: '2:00 PM',
        instructions: 'Mix in 8oz cool water after school play',
        totalQuantity: '14'
      }
    ]
  },
  {
    id: 'school-adhd',
    label: 'School Focus & Inhaler',
    badge: '3 Meds',
    items: [
      {
        id: 'med-adhd-am',
        name: 'Morning Focus Support',
        dosage: '1',
        unit: 'capsule',
        times: '8:00 AM',
        instructions: 'Take with protein breakfast at home',
        totalQuantity: '30'
      },
      {
        id: 'med-adhd-mid',
        name: 'Midday School Booster',
        dosage: '1',
        unit: 'tablet',
        times: '12:30 PM',
        instructions: 'Check in with school nurse at lunch',
        totalQuantity: '30'
      },
      {
        id: 'med-inhaler',
        name: 'Rescue Inhaler (Albuterol)',
        dosage: '2',
        unit: 'puff',
        times: 'As Needed',
        instructions: 'Use 15 min before recess/PE or when tight',
        totalQuantity: '200'
      }
    ]
  },
  {
    id: 'recovery-antibiotic',
    label: '7-Day Antibiotic Recovery',
    badge: '3 Meds',
    items: [
      {
        id: 'med-abx',
        name: 'Amoxicillin Oral Suspension',
        dosage: '5',
        unit: 'ml',
        times: '8:00 AM, 2:00 PM, 8:00 PM',
        instructions: 'Shake well; finish full 7-day bottle',
        totalQuantity: '105'
      },
      {
        id: 'med-probiotic',
        name: 'Daily Probiotic Chew',
        dosage: '1',
        unit: 'tablet',
        times: '10:00 AM',
        instructions: 'Take 2 hours after morning antibiotic',
        totalQuantity: '14'
      },
      {
        id: 'med-fluids',
        name: 'Electrolyte Hydration Drink',
        dosage: '1',
        unit: 'cup',
        times: '12:00 PM, 6:00 PM',
        instructions: 'Sip steadily throughout the day',
        totalQuantity: '14'
      }
    ]
  },
  {
    id: 'respiratory-asthma',
    label: 'Asthma & Allergy Plan',
    badge: '3 Meds',
    items: [
      {
        id: 'med-controller',
        name: 'Daily Controller Inhaler (Fluticasone)',
        dosage: '2',
        unit: 'puff',
        times: '8:00 AM, 8:00 PM',
        instructions: 'Use spacer; rinse mouth with water after use',
        totalQuantity: '120'
      },
      {
        id: 'med-rescue',
        name: 'Quick-Relief Albuterol Inhaler',
        dosage: '2',
        unit: 'puff',
        times: 'As Needed',
        instructions: 'Use when coughing, wheezing, or before sports',
        totalQuantity: '200'
      },
      {
        id: 'med-antihistamine',
        name: 'Nighttime Antihistamine',
        dosage: '1',
        unit: 'tablet',
        times: '7:00 PM',
        instructions: 'Take with evening snack',
        totalQuantity: '30'
      }
    ]
  }
];

export const PrintScheduleModal: React.FC = () => {
  const {
    showPrintScheduleModal,
    setShowPrintScheduleModal,
    printScheduleConfig,
    routines,
    aacItems,
    aacFolders,
    medications,
    addMedication,
    updateMedication,
    dailyRecollections,
    moodJournalEntries,
    habits,
    childProfile,
    settings,
    isPremium,
    triggerUpgrade,
    favoriteSentences,
    adventures,
    addRoutine,
    updateRoutine,
  } = useApp();

  // Re-render when language changes
  const [, setLangTick] = useState(0);
  useEffect(() => {
    const handleLangChange = () => setLangTick((n) => n + 1);
    window.addEventListener('beeyou_lang_changed', handleLangChange);
    return () => window.removeEventListener('beeyou_lang_changed', handleLangChange);
  }, []);

  const activeLang = settings?.language || getLanguage() || 'en';
  const dateLocale = activeLang === 'en' ? 'en-US' : (activeLang === 'fr_ca' ? 'fr-CA' : activeLang);

  // Active print mode: 'checklist' | 'cards' | 'first-then' | 'aac' | 'medications' | 'iep-report'
  const [activeMode, setActiveMode] = useState<'checklist' | 'cards' | 'first-then' | 'aac' | 'medications' | 'iep-report'>(
    printScheduleConfig.mode ? printScheduleConfig.mode : 'checklist'
  );

  // IEP Report Filters & Customization
  const [iepPeriod, setIepPeriod] = useState<'30days' | '90days' | 'all'>('30days');
  const [iepFocus, setIepFocus] = useState<'iep' | 'pediatrician' | 'ot' | 'slp'>('iep');
  const [iepFormat, setIepFormat] = useState<'brief' | 'full'>(printScheduleConfig.iepFormat || 'brief');

  // Selected AAC category to print
  const [selectedAacCategory, setSelectedAacCategory] = useState<string>(
    printScheduleConfig.aacCategory || 'core'
  );
  const [aacLayoutStyle, setAacLayoutStyle] = useState<'grid' | 'cards'>('grid');

  useEffect(() => {
    if (printScheduleConfig.mode) {
      setActiveMode(printScheduleConfig.mode);
    }
    if (printScheduleConfig.iepFormat) {
      setIepFormat(printScheduleConfig.iepFormat);
    }
    if (printScheduleConfig.routineId) {
      setSelectedRoutineId(printScheduleConfig.routineId);
    }
    if (printScheduleConfig.aacCategory) {
      setSelectedAacCategory(printScheduleConfig.aacCategory);
    }
  }, [printScheduleConfig]);

  // Selected routine ID to print
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>(() => {
    if (printScheduleConfig.routineId) return printScheduleConfig.routineId;
    return routines[0]?.id || 'routine-morning';
  });

  // Color mode: 'color' vs 'bw' (ink saver)
  const [colorMode, setColorMode] = useState<'color' | 'bw'>('color');

  // PECS card layout & choices
  const [cardDensity, setCardDensity] = useState<'standard' | 'compact' | 'mini'>('standard');
  const [cardBorderStyle, setCardBorderStyle] = useState<'dashed' | 'solid' | 'polaroid'>('dashed');
  const [cardThemeColor, setCardThemeColor] = useState<ScheduleThemeColor>('sky');
  const [cardShowVelcroDot, setCardShowVelcroDot] = useState<boolean>(true);
  const [cardShowDuration, setCardShowDuration] = useState<boolean>(true);
  const [cardShowInstruction, setCardShowInstruction] = useState<boolean>(false);
  const [holderBoardStyle, setHolderBoardStyle] = useState<'todo-done' | 'first-then-next' | 'strip'>('todo-done');
  const [holderBoardTodoLabel, setHolderBoardTodoLabel] = useState<string>('TO DO');
  const [holderBoardDoneLabel, setHolderBoardDoneLabel] = useState<string>('ALL DONE!');
  const [holderBoardNextLabel, setHolderBoardNextLabel] = useState<string>('NEXT');
  const [cuttingInstructionText, setCuttingInstructionText] = useState<string>(
    'Cut along dashed lines. Laminate and add a Velcro dot to the top circle.'
  );

  // Checklist checkmark style & choices
  const [checkStyle, setCheckStyle] = useState<ChecklistCheckStyle>('circle');
  const [themeColor, setThemeColor] = useState<ScheduleThemeColor>('amber');
  const [scheduleDensity, setScheduleDensity] = useState<ScheduleDensity>('standard');
  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [showDurations, setShowDurations] = useState<boolean>(true);
  const [showInstructions, setShowInstructions] = useState<boolean>(true);
  const [showRewardFooter, setShowRewardFooter] = useState<boolean>(true);
  const [showNotesFooter, setShowNotesFooter] = useState<boolean>(true);

  // Icon picker state
  const [iconPickerTarget, setIconPickerTarget] = useState<{ type: 'header' } | { type: 'step'; index: number } | null>(null);
  const [iconFilterCategory, setIconFilterCategory] = useState<'all' | 'hygiene' | 'meals' | 'school' | 'sensory' | 'home'>('all');
  const [customEmojiInput, setCustomEmojiInput] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  // First-Then custom step indices
  const [firstStepIndex, setFirstStepIndex] = useState<number>(0);
  const [thenStepIndex, setThenStepIndex] = useState<number>(1);

  // Include Holding Board in PECS mode
  const [includeHolderBoard, setIncludeHolderBoard] = useState<boolean>(true);

  const fallbackRoutine: Routine = useMemo(() => ({
    id: 'routine-default',
    title: 'Daily Routine',
    category: 'morning',
    emoji: 'sun',
    time: 'Daily',
    steps: [
      { id: 'step-1', title: 'Morning Routine', emoji: 'sun', durationMin: 15 },
      { id: 'step-2', title: 'Brush Teeth', emoji: 'sparkles', durationMin: 3 },
      { id: 'step-3', title: 'Breakfast', emoji: 'apple', durationMin: 20 },
      { id: 'step-4', title: 'Get Dressed', emoji: 'shirt', durationMin: 10 },
    ]
  }), []);

  const selectedRoutine: Routine = routines.find((r) => r.id === selectedRoutineId) || routines[0] || fallbackRoutine;

  // Fully Editable Schedule State
  const childName = childProfile.name?.trim() || t('Child');
  const [editableSchedule, setEditableSchedule] = useState<EditableScheduleState>(() => {
    const current = routines.find((r) => r.id === (printScheduleConfig.routineId || routines[0]?.id)) || fallbackRoutine;
    const currentSteps = (current?.steps && current.steps.length > 0) ? current.steps : fallbackRoutine.steps;
    return {
      eyebrow: `${childProfile.name ? childProfile.name.toUpperCase() : 'PRIMARY PROFILE'}'S VISUAL DAILY SCHEDULE`,
      title: current.title || 'Daily Routine',
      scheduledTime: current.time ? `Scheduled for: ${current.time} • One step at a time!` : 'Scheduled for: Daily • One step at a time!',
      badgeLabel: 'BeeYou Daily Schedule',
      routineEmoji: current.emoji || 'sun',
      steps: currentSteps.map((st, i) => ({
        id: st.id || `step-${i}-${Date.now()}`,
        title: st.title,
        emoji: st.emoji || 'star',
        durationMin: st.durationMin ?? '',
        instruction: st.instruction || '',
        sensoryNote: st.sensoryNote || '',
      })),
      completionRewardTitle: 'When all steps are completed:',
      completionRewardText: 'Great perseverance! Celebrate with your caregiver or take a calm sensory break.',
      notesLabel: 'Parent / Teacher Notes: ______________________',
    };
  });

  // Keep editable schedule in sync when selected routine or child name changes
  useEffect(() => {
    const current = routines.find((r) => r.id === selectedRoutineId) || fallbackRoutine;
    const currentSteps = (current?.steps && current.steps.length > 0) ? current.steps : fallbackRoutine.steps;
    setEditableSchedule((prev) => ({
      ...prev,
      eyebrow: `${childProfile.name ? childProfile.name.toUpperCase() : 'PRIMARY PROFILE'}'S VISUAL DAILY SCHEDULE`,
      title: current.title || 'Daily Routine',
      scheduledTime: current.time ? `Scheduled for: ${current.time} • One step at a time!` : 'Scheduled for: Daily • One step at a time!',
      routineEmoji: current.emoji || 'sun',
      steps: currentSteps.map((st, i) => ({
        id: st.id || `step-${i}-${Date.now()}`,
        title: st.title,
        emoji: st.emoji || 'star',
        durationMin: st.durationMin ?? '',
        instruction: st.instruction || '',
        sensoryNote: st.sensoryNote || '',
      })),
    }));
  }, [selectedRoutineId, childProfile.name]);

  // Auto-dismiss saved feedback notification
  useEffect(() => {
    if (savedFeedback) {
      const timer = setTimeout(() => setSavedFeedback(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [savedFeedback]);

  const handleApplyTemplate = (tpl: PrintableRoutineTemplate) => {
    playChime('tap');
    setEditableSchedule((prev) => ({
      ...prev,
      title: tpl.title,
      routineEmoji: tpl.emoji,
      scheduledTime: `Scheduled for: ${tpl.time} • One step at a time!`,
      steps: tpl.steps.map((st, i) => ({
        id: `${st.id}-${Date.now()}-${i}`,
        title: st.title,
        emoji: st.emoji,
        durationMin: st.durationMin,
        instruction: st.instruction || '',
        sensoryNote: st.sensoryNote || '',
      })),
    }));
    setSavedFeedback(`Applied "${tpl.title}" template!`);
  };

  const handleAddStep = () => {
    playChime('tap');
    setEditableSchedule((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          id: `step-${Date.now()}-${prev.steps.length + 1}`,
          title: `Step ${prev.steps.length + 1}`,
          emoji: 'star',
          durationMin: 10,
          instruction: '',
          sensoryNote: '',
        },
      ],
    }));
  };

  const handleDeleteStep = (index: number) => {
    playChime('tap');
    setEditableSchedule((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index),
    }));
  };

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    playChime('tap');
    setEditableSchedule((prev) => {
      const newSteps = [...prev.steps];
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= newSteps.length) return prev;
      const temp = newSteps[index];
      newSteps[index] = newSteps[targetIdx];
      newSteps[targetIdx] = temp;
      return { ...prev, steps: newSteps };
    });
  };

  const handleUpdateStep = (index: number, updates: Partial<EditableVisualStep>) => {
    setEditableSchedule((prev) => {
      const newSteps = [...prev.steps];
      newSteps[index] = { ...newSteps[index], ...updates };
      return { ...prev, steps: newSteps };
    });
  };

  const handleResetToOriginal = () => {
    playChime('tap');
    const current = routines.find((r) => r.id === selectedRoutineId) || fallbackRoutine;
    const currentSteps = (current?.steps && current.steps.length > 0) ? current.steps : fallbackRoutine.steps;
    setEditableSchedule({
      eyebrow: `${childProfile.name ? childProfile.name.toUpperCase() : 'PRIMARY PROFILE'}'S VISUAL DAILY SCHEDULE`,
      title: current.title || 'Daily Routine',
      scheduledTime: current.time ? `Scheduled for: ${current.time} • One step at a time!` : 'Scheduled for: Daily • One step at a time!',
      badgeLabel: 'BeeYou Daily Schedule',
      routineEmoji: current.emoji || 'sun',
      steps: currentSteps.map((st, i) => ({
        id: st.id || `step-${i}-${Date.now()}`,
        title: st.title,
        emoji: st.emoji || 'star',
        durationMin: st.durationMin ?? '',
        instruction: st.instruction || '',
        sensoryNote: st.sensoryNote || '',
      })),
      completionRewardTitle: 'When all steps are completed:',
      completionRewardText: 'Great perseverance! Celebrate with your caregiver or take a calm sensory break.',
      notesLabel: 'Parent / Teacher Notes: ______________________',
    });
    setSavedFeedback(t('Reset schedule to original defaults'));
  };

  const handleSaveToAppRoutines = () => {
    const convertedSteps: VisualScheduleStep[] = editableSchedule.steps.map((st, i) => ({
      id: st.id || `step-${i}`,
      title: st.title.trim() || `Step ${i + 1}`,
      emoji: st.emoji || 'star',
      durationMin: typeof st.durationMin === 'number' ? st.durationMin : (parseInt(String(st.durationMin)) || 5),
      instruction: st.instruction?.trim() || undefined,
      sensoryNote: st.sensoryNote?.trim() || undefined,
    }));

    const existing = routines.find((r) => r.id === selectedRoutineId);
    if (existing) {
      updateRoutine({
        ...existing,
        title: editableSchedule.title.trim() || existing.title,
        emoji: editableSchedule.routineEmoji || existing.emoji,
        steps: convertedSteps,
      });
      playChime('complete');
      setSavedFeedback(t('Updated routine in your app!'));
    } else {
      const created = addRoutine({
        title: editableSchedule.title.trim() || 'Visual Daily Routine',
        category: 'morning',
        emoji: editableSchedule.routineEmoji || 'sun',
        time: 'Daily',
        steps: convertedSteps,
      });
      setSelectedRoutineId(created.id);
      playChime('complete');
      setSavedFeedback(t('Created new routine in your app!'));
    }
  };

  // Medication Chart state & customization choices
  const [medThemeColor, setMedThemeColor] = useState<ScheduleThemeColor>('rose');
  const [medGridFormat, setMedGridFormat] = useState<'weekly' | 'timeofday' | 'log'>('weekly');
  const [medShowInstructions, setMedShowInstructions] = useState<boolean>(true);
  const [medShowSupply, setMedShowSupply] = useState<boolean>(true);
  const [medShowDoctor, setMedShowDoctor] = useState<boolean>(true);
  const [medShowAllergies, setMedShowAllergies] = useState<boolean>(true);
  const [medShowEmergency, setMedShowEmergency] = useState<boolean>(true);

  const [editableMedChart, setEditableMedChart] = useState<EditableMedChartState>(() => {
    const initialItems: EditableMedItem[] = (medications && medications.length > 0)
      ? medications.map((m) => ({
          id: m.id || `med-${Date.now()}-${Math.random()}`,
          name: m.name || '',
          dosage: String(m.dosage ?? '1'),
          unit: m.unit || 'tablet',
          times: (m.times && m.times.length > 0) ? m.times.join(', ') : '8:00 AM',
          instructions: m.instructions || '',
          totalQuantity: String(m.totalQuantity ?? '30'),
        }))
      : COMMON_MED_PRESETS[0].items;

    return {
      eyebrow: `${childProfile.name ? childProfile.name.toUpperCase() : 'PRIMARY PROFILE'}'S HEALTH & CARE LOG`,
      title: 'Weekly Medication & Dose Check-Off Chart',
      subtitle: 'Post on the refrigerator or share with school nurses, babysitters, and family caregivers.',
      weekOf: '____ / ____ / 202__',
      doctorPharmacy: 'Dr. Smith (Pediatrics) • 555-0192',
      allergiesNotes: 'No known drug allergies (NKDA) • Take with water',
      emergencyContact: 'Mom / Dad: 555-0123',
      items: initialItems,
    };
  });

  useEffect(() => {
    if (childProfile.name) {
      setEditableMedChart((prev) => ({
        ...prev,
        eyebrow: `${childProfile.name.toUpperCase()}'S HEALTH & CARE LOG`,
      }));
    }
  }, [childProfile.name]);

  const handleApplyMedPreset = (presetId: string) => {
    playChime('tap');
    if (presetId === 'blank') {
      setEditableMedChart((prev) => ({
        ...prev,
        items: [
          {
            id: `med-${Date.now()}-1`,
            name: '',
            dosage: '1',
            unit: 'tablet',
            times: '8:00 AM',
            instructions: '',
            totalQuantity: '30',
          },
          {
            id: `med-${Date.now()}-2`,
            name: '',
            dosage: '1',
            unit: 'tablet',
            times: '8:00 PM',
            instructions: '',
            totalQuantity: '30',
          },
        ],
      }));
      setSavedFeedback(t('Applied blank template'));
      return;
    }
    const preset = COMMON_MED_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setEditableMedChart((prev) => ({
      ...prev,
      items: preset.items.map((it, idx) => ({
        ...it,
        id: `med-${preset.id}-${idx}-${Date.now()}`,
      })),
    }));
    setSavedFeedback(`Applied "${preset.label}"!`);
  };

  const handleAddMedItem = () => {
    playChime('tap');
    setEditableMedChart((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `med-${Date.now()}-${prev.items.length + 1}`,
          name: `Medication ${prev.items.length + 1}`,
          dosage: '1',
          unit: 'tablet',
          times: '8:00 AM',
          instructions: '',
          totalQuantity: '30',
        },
      ],
    }));
  };

  const handleDeleteMedItem = (index: number) => {
    playChime('tap');
    setEditableMedChart((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleMoveMedItem = (index: number, direction: 'up' | 'down') => {
    playChime('tap');
    setEditableMedChart((prev) => {
      const newItems = [...prev.items];
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= newItems.length) return prev;
      const temp = newItems[index];
      newItems[index] = newItems[targetIdx];
      newItems[targetIdx] = temp;
      return { ...prev, items: newItems };
    });
  };

  const handleUpdateMedItem = (index: number, updates: Partial<EditableMedItem>) => {
    setEditableMedChart((prev) => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], ...updates };
      return { ...prev, items: newItems };
    });
  };

  const handleSaveMedChartToApp = () => {
    editableMedChart.items.forEach((item) => {
      if (!item.name.trim()) return;
      const parsedTimes = item.times.split(',').map((s) => s.trim()).filter(Boolean);
      const existing = (medications || []).find((m) => m.id === item.id || m.name.toLowerCase() === item.name.toLowerCase().trim());
      if (existing) {
        updateMedication({
          ...existing,
          name: item.name.trim(),
          dosage: parseFloat(item.dosage) || existing.dosage || 1,
          unit: item.unit || existing.unit || 'tablet',
          times: parsedTimes.length > 0 ? parsedTimes : existing.times,
          instructions: item.instructions.trim() || existing.instructions,
          totalQuantity: parseInt(item.totalQuantity) || existing.totalQuantity || 30,
        });
      } else {
        addMedication({
          name: item.name.trim(),
          dosage: parseFloat(item.dosage) || 1,
          unit: item.unit || 'tablet',
          frequency: 'daily',
          times: parsedTimes.length > 0 ? parsedTimes : ['08:00'],
          instructions: item.instructions.trim() || undefined,
          totalQuantity: parseInt(item.totalQuantity) || 30,
          refillThreshold: 5,
          active: true,
        });
      }
    });
    playChime('complete');
    setSavedFeedback(t('Saved medications to your app!'));
  };

  const handleResetMedChart = () => {
    playChime('tap');
    const initialItems: EditableMedItem[] = (medications && medications.length > 0)
      ? medications.map((m) => ({
          id: m.id || `med-${Date.now()}-${Math.random()}`,
          name: m.name || '',
          dosage: String(m.dosage ?? '1'),
          unit: m.unit || 'tablet',
          times: (m.times && m.times.length > 0) ? m.times.join(', ') : '8:00 AM',
          instructions: m.instructions || '',
          totalQuantity: String(m.totalQuantity ?? '30'),
        }))
      : COMMON_MED_PRESETS[0].items;

    setEditableMedChart({
      eyebrow: `${childProfile.name ? childProfile.name.toUpperCase() : 'PRIMARY PROFILE'}'S HEALTH & CARE LOG`,
      title: 'Weekly Medication & Dose Check-Off Chart',
      subtitle: 'Post on the refrigerator or share with school nurses, babysitters, and family caregivers.',
      weekOf: '____ / ____ / 202__',
      doctorPharmacy: 'Dr. Smith (Pediatrics) • 555-0192',
      allergiesNotes: 'No known drug allergies (NKDA) • Take with water',
      emergencyContact: 'Mom / Dad: 555-0123',
      items: initialItems,
    });
    setSavedFeedback(t('Reset medication chart to defaults'));
  };

  const handleSelectIcon = (selectedEmoji: string) => {
    playChime('tap');
    if (!iconPickerTarget) return;
    if (iconPickerTarget.type === 'header') {
      setEditableSchedule((prev) => ({ ...prev, routineEmoji: selectedEmoji }));
    } else {
      handleUpdateStep(iconPickerTarget.index, { emoji: selectedEmoji });
    }
    setIconPickerTarget(null);
  };

  const renderCheckStyleBox = (style: ChecklistCheckStyle) => {
    switch (style) {
      case 'square':
        return (
          <div className="w-8 h-8 rounded-xl border-3 border-stone-400 bg-white flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5 text-stone-300 stroke-[3]" />
          </div>
        );
      case 'star':
        return (
          <div className="w-8 h-8 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/60 flex items-center justify-center shrink-0">
            <Star className="w-4 h-4 text-amber-400 fill-amber-100" />
          </div>
        );
      case 'smiley':
        return (
          <div className="w-8 h-8 rounded-full border-2 border-dashed border-amber-400 bg-amber-50/50 flex items-center justify-center shrink-0">
            <Smile className="w-4.5 h-4.5 text-amber-500" />
          </div>
        );
      case 'timestamp':
        return (
          <div className="px-2.5 py-1 rounded-xl border-2 border-stone-300 bg-stone-50 flex items-center gap-1 text-[11px] font-mono text-stone-400 shrink-0">
            <Clock className="w-3 h-3 text-stone-400" />
            <span>__:__</span>
          </div>
        );
      case 'circle':
      default:
        return (
          <div className="w-8 h-8 rounded-full border-3 border-stone-400 bg-white flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5 text-stone-300 stroke-[3]" />
          </div>
        );
    }
  };

  const activeThemeConfig = THEME_COLOR_CONFIG[themeColor] || THEME_COLOR_CONFIG.amber;
  const activeMedTheme = THEME_COLOR_CONFIG[medThemeColor] || THEME_COLOR_CONFIG.rose;
  const activeCardTheme = THEME_COLOR_CONFIG[cardThemeColor] || THEME_COLOR_CONFIG.sky;

  const densitySpacingClass = 
    scheduleDensity === 'compact' ? 'space-y-4' : 
    scheduleDensity === 'spacious' ? 'space-y-8' : 
    'space-y-6';

  const densityPaddingClass = 
    scheduleDensity === 'compact' ? 'py-2' : 
    scheduleDensity === 'spacious' ? 'py-5' : 
    'py-3.5';

  const densityIconSize = 
    scheduleDensity === 'compact' ? 32 : 
    scheduleDensity === 'spacious' ? 46 : 
    38;

  const densityIconClass = 
    scheduleDensity === 'compact' ? 'w-8 h-8' : 
    scheduleDensity === 'spacious' ? 'w-12 h-12' : 
    'w-9 h-9';

  const densityIconContainerClass = 
    scheduleDensity === 'compact' ? 'w-10 h-10' : 
    scheduleDensity === 'spacious' ? 'w-14 h-14' : 
    'w-12 h-12';

  const densityTitleClass = 
    scheduleDensity === 'compact' ? 'text-sm sm:text-base' : 
    scheduleDensity === 'spacious' ? 'text-lg sm:text-xl font-black' : 
    'text-base sm:text-lg font-black';

  const filteredIcons = ROUTINE_ICON_OPTIONS.filter((ic) => {
    if (iconFilterCategory === 'all') return true;
    return ic.category === iconFilterCategory;
  });

  const routineSteps = (editableSchedule.steps && editableSchedule.steps.length > 0)
    ? editableSchedule.steps
    : (selectedRoutine?.steps && selectedRoutine.steps.length > 0)
    ? selectedRoutine.steps
    : fallbackRoutine.steps;

  const printableRef = useRef<HTMLDivElement>(null);

  if (!showPrintScheduleModal) return null;

  const handleClose = () => {
    setShowPrintScheduleModal(false);
    playChime('tap');
  };

  const handlePrint = () => {
    if (!isPremium) {
      triggerUpgrade('Printing & exporting visual schedules, AAC communication books, PECS cards, and medication charts is a BeeYou Plus feature! Start your 15-day free trial.');
      return;
    }
    playChime('star');
    // Ensure all images and layouts are committed before opening print dialog
    setTimeout(() => {
      window.print();
    }, 60);
  };

  // Instant PNG download using HTML SVG foreignObject rasterization
  const handleDownloadImage = async () => {
    if (!isPremium) {
      triggerUpgrade('Exporting printable communication boards, visual schedules, and medication charts is a BeeYou Plus feature! Start your 15-day free trial.');
      return;
    }
    if (!printableRef.current) return;
    playChime('complete');

    try {
      const el = printableRef.current;
      const width = el.offsetWidth || 800;
      const height = el.offsetHeight || 1100;

      const clone = el.cloneNode(true) as HTMLElement;
      clone.style.width = `${width}px`;
      clone.style.height = `${height}px`;

      const wrapper = document.createElement('div');
      wrapper.appendChild(clone);

      const html = wrapper.innerHTML;
      const svgString = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
          <foreignObject width="100%" height="100%">
            <div xmlns="http://www.w3.org/1999/xhtml" style="background:#ffffff; width:${width}px; height:${height}px;">
              ${html}
            </div>
          </foreignObject>
        </svg>
      `;

      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const URL = window.URL || window.webkitURL || window;
      const blobURL = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width * 2; // high res
        canvas.height = height * 2;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(2, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0);
          const pngUrl = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          const titleSlug = (selectedRoutine?.title || 'schedule').toLowerCase().replace(/\s+/g, '-');
          downloadLink.download = `beeyou-${activeMode}-${titleSlug}.png`;
          downloadLink.href = pngUrl;
          downloadLink.click();
        }
        URL.revokeObjectURL(blobURL);
      };
      img.onerror = () => {
        // Fallback to window.print if foreignObject cross-origin restricts canvas
        window.print();
        URL.revokeObjectURL(blobURL);
      };
      img.src = blobURL;
    } catch {
      window.print();
    }
  };

  return (
    <div 
      id="beeyou-print-modal-backdrop"
      className="print-schedule-root fixed inset-0 z-[200] bg-slate-900/70 backdrop-blur-md flex flex-col justify-between overflow-hidden animate-in fade-in duration-200 print:static print:inset-auto print:bg-transparent print:p-0 print:m-0 print:h-auto print:overflow-visible print:block print:border-none print:shadow-none"
    >
      {/* TOP CONTROLS & SETTINGS TOOLBAR (Hidden during physical print) */}
      <header className="no-print bg-white border-b border-stone-200 shadow-sm p-3 sm:p-4 shrink-0 z-10 flex flex-col gap-2.5 sm:gap-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <Printer className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base md:text-lg font-black text-stone-900 leading-tight truncate">
                {t('Print & Export Visual Schedules')}
              </h2>
              <p className="text-xs text-stone-500 font-medium hidden sm:block truncate">
                {t('Physical visual schedules, PECS cards, AAC communication books & IEP reports for home, school, or fridge!')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 shadow-xs cursor-pointer active:scale-95 transition-all shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>{t('Print Now')}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadImage}
              className="px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0"
              title={t('Download as PNG image')}
            >
              <Download className="w-4 h-4 text-stone-600" />
              <span className="hidden sm:inline">{t('Save PNG')}</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center transition-all cursor-pointer shrink-0"
              title={t('Close print preview')}
              aria-label={t('Close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-mode Tabs & Customization Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2 border-t border-stone-100">
          {/* Format Switcher */}
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl overflow-x-auto max-w-full shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveMode('checklist');
                playChime('tap');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeMode === 'checklist'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5 text-amber-500" />
              <span>{t('Checklist Strip')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMode('cards');
                playChime('tap');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeMode === 'cards'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <Scissors className="w-3.5 h-3.5 text-sky-500" />
              <span>{t('PECS Flashcards')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMode('first-then');
                playChime('tap');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeMode === 'first-then'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <ArrowRight className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t('First - Then Board')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMode('aac');
                playChime('tap');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeMode === 'aac'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-indigo-500" />
              <span>{t('AAC Board / Book')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMode('medications');
                playChime('tap');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeMode === 'medications'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <Pill className="w-3.5 h-3.5 text-rose-500" />
              <span>{t('Medication Chart')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade(t('Doctor, Therapist & IEP Progress Reports with 30-Day and 90-Day trends are exclusive to BeeYou Plus!'));
                  return;
                }
                setActiveMode('iep-report');
                playChime('tap');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeMode === 'iep-report'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>{t('Doctor / IEP Report')}</span>
              {!isPremium && <Crown className="w-3 h-3 text-amber-500 ml-0.5" />}
            </button>
          </div>

          {/* Contextual Options */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* IEP Period, Focus, and 1-Page Format Selector */}
            {activeMode === 'iep-report' && (
              <>
                <div className="flex items-center rounded-xl bg-stone-100 p-0.5 border border-stone-300">
                  <button
                    type="button"
                    onClick={() => setIepFormat('brief')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      iepFormat === 'brief'
                        ? 'bg-blue-600 text-white shadow-2xs font-black'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {t('1-Page Brief')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIepFormat('full')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      iepFormat === 'full'
                        ? 'bg-blue-600 text-white shadow-2xs font-black'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {t('Full Report')}
                  </button>
                </div>

                <select
                  aria-label={t('Select clinical evaluation period')}
                  value={iepPeriod}
                  onChange={(e) => setIepPeriod(e.target.value as any)}
                  className="bg-stone-100 border border-stone-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer focus:ring-2 focus:ring-amber-400 max-w-[190px] truncate"
                >
                  <option value="30days">{t('30-Day Trends (Past Month)')}</option>
                  <option value="90days">{t('90-Day Trends (Quarterly IEP)')}</option>
                  <option value="all">{t('All-Time Clinical History')}</option>
                </select>

                <select
                  aria-label={t('Select report focus or recipient')}
                  value={iepFocus}
                  onChange={(e) => setIepFocus(e.target.value as any)}
                  className="bg-stone-100 border border-stone-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer focus:ring-2 focus:ring-amber-400 max-w-[210px] truncate"
                >
                  <option value="iep">{t('School IEP & Special Ed Team')}</option>
                  <option value="pediatrician">{t('Pediatrician / Clinical Review')}</option>
                  <option value="ot">{t('Occupational Therapist (OT)')}</option>
                  <option value="slp">{t('Speech-Language Pathologist (SLP)')}</option>
                </select>
              </>
            )}

            {/* Routine selector (for checklist, cards, first-then) */}
            {(activeMode === 'checklist' || activeMode === 'cards' || activeMode === 'first-then') && (
              <select
                aria-label={t('Select routine to print')}
                value={selectedRoutineId}
                onChange={(e) => setSelectedRoutineId(e.target.value)}
                className="bg-stone-100 border border-stone-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer focus:ring-2 focus:ring-amber-400 max-w-[200px] truncate"
              >
                {routines.map((r) => (
                  <option key={r.id} value={r.id}>
                    {t(r.title)} ({r.steps.length} {t('steps')})
                  </option>
                ))}
              </select>
            )}

            {/* AAC Category & Layout Selector */}
            {activeMode === 'aac' && (
              <>
                <select
                  aria-label={t('Select AAC board category to print')}
                  value={selectedAacCategory}
                  onChange={(e) => setSelectedAacCategory(e.target.value)}
                  className="bg-stone-100 border border-stone-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer focus:ring-2 focus:ring-amber-400 max-w-[200px] truncate"
                >
                  <option value="core">{t('Core Words Board')}</option>
                  <option value="all">{t('All Vocabulary Tiles')}</option>
                  <option value="favorites">{t('Favorite Tiles')}</option>
                  {(aacFolders || []).map((f) => (
                    <option key={f.id} value={f.category}>
                      {t(f.label)}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-xl border border-stone-200 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAacLayoutStyle('grid')}
                    className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      aacLayoutStyle === 'grid' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
                    }`}
                  >
                    {t('Pointing Board')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAacLayoutStyle('cards')}
                    className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      aacLayoutStyle === 'cards' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
                    }`}
                  >
                    {t('Cut-Out Cards')}
                  </button>
                </div>
              </>
            )}

            {/* Color Mode Toggle (Color vs Ink-Saver Grayscale) */}
            <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-xl border border-stone-200 shrink-0">
              <button
                type="button"
                onClick={() => setColorMode('color')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  colorMode === 'color' ? 'bg-white text-amber-900 shadow-2xs' : 'text-stone-500'
                }`}
                title={t('Full color palette')}
              >
                <Palette className="w-3.5 h-3.5 inline mr-1" />{t('Color')}
              </button>
              <button
                type="button"
                onClick={() => setColorMode('bw')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  colorMode === 'bw' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
                }`}
                title={t('Ink-saver black and white for cheap printing')}
              >
                <FileText className="w-3.5 h-3.5 inline mr-1" />{t('Ink-Saver B&W')}
              </button>
            </div>
          </div>
        </div>

        {/* CHECKLIST FULLY-EDITABLE & CHOICES SUB-TOOLBAR (Interactive bar) */}
        {activeMode === 'checklist' && (
          <div className="pt-2.5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2.5">
            {/* Left: Routine Presets & Quick Fill Templates */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                {t('Template')}:
              </span>
              <select
                aria-label={t('Select routine template')}
                onChange={(e) => {
                  const tpl = PRINTABLE_ROUTINE_TEMPLATES.find((tpl) => tpl.id === e.target.value);
                  if (tpl) handleApplyTemplate(tpl);
                }}
                defaultValue=""
                className="bg-amber-50 border border-amber-300 rounded-xl px-2.5 py-1 text-xs font-bold text-amber-950 cursor-pointer focus:ring-2 focus:ring-amber-400"
              >
                <option value="" disabled>{t('⚡ Quick Fill Template...')}</option>
                {PRINTABLE_ROUTINE_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.title} ({tpl.steps.length} {t('steps')})
                  </option>
                ))}
              </select>

              {/* Theme Color Picker */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Color')}:
                </span>
                {(['amber', 'emerald', 'sky', 'purple', 'rose', 'slate'] as ScheduleThemeColor[]).map((clr) => {
                  const cfg = THEME_COLOR_CONFIG[clr];
                  const isSel = themeColor === clr;
                  return (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => {
                        setThemeColor(clr);
                        playChime('tap');
                      }}
                      title={cfg.name}
                      aria-label={cfg.name}
                      className={`w-6 h-6 rounded-full ${cfg.dotBg} transition-transform cursor-pointer flex items-center justify-center ${
                        isSel ? 'ring-2 ring-stone-900 ring-offset-1 scale-110 shadow-xs' : 'opacity-70 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      {isSel && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </button>
                  );
                })}
              </div>

              {/* Checkbox Style Picker */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Box')}:
                </span>
                <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => { setCheckStyle('circle'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      checkStyle === 'circle' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Circle Checkbox')}
                  >
                    ◯ {t('Circle')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCheckStyle('square'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      checkStyle === 'square' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Square Checkbox')}
                  >
                    ▢ {t('Square')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCheckStyle('star'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      checkStyle === 'star' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Reward Star')}
                  >
                    ⭐ {t('Star')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCheckStyle('smiley'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      checkStyle === 'smiley' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Sensory Smiley')}
                  >
                    😊 {t('Smiley')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCheckStyle('timestamp'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      checkStyle === 'timestamp' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Time Completed Line')}
                  >
                    ⏱️ {t('Time')}
                  </button>
                </div>
              </div>

              {/* Density Picker */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Size')}:
                </span>
                <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => { setScheduleDensity('compact'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      scheduleDensity === 'compact' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {t('Compact')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setScheduleDensity('standard'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      scheduleDensity === 'standard' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {t('Standard')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setScheduleDensity('spacious'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      scheduleDensity === 'spacious' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {t('Spacious')}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Visibility Toggles & Save / Reset Actions */}
            <div className="flex items-center gap-1.5 flex-wrap ml-auto">
              {/* Element Visibility Toggles */}
              <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                <button
                  type="button"
                  onClick={() => setShowNumbers(!showNumbers)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                    showNumbers ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-400 line-through'
                  }`}
                  title={t('Toggle step numbers')}
                >
                  # {t('Numbers')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDurations(!showDurations)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                    showDurations ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-400 line-through'
                  }`}
                  title={t('Toggle step duration times')}
                >
                  ⏱️ {t('Times')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowInstructions(!showInstructions)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                    showInstructions ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-400 line-through'
                  }`}
                  title={t('Toggle step instructions & sensory tips')}
                >
                  💡 {t('Tips')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRewardFooter(!showRewardFooter)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                    showRewardFooter ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-400 line-through'
                  }`}
                  title={t('Toggle completion reward')}
                >
                  🏆 {t('Reward')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotesFooter(!showNotesFooter)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                    showNotesFooter ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-400 line-through'
                  }`}
                  title={t('Toggle parent/teacher notes line')}
                >
                  ✍️ {t('Notes')}
                </button>
              </div>

              {/* Add Step Button */}
              <button
                type="button"
                onClick={handleAddStep}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all"
                title={t('Add another visual step to the sheet')}
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>{t('Add Step')}</span>
              </button>

              {/* Save to App Routines Button */}
              <button
                type="button"
                onClick={handleSaveToAppRoutines}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all"
                title={t('Save this customized schedule back into your app routines')}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{t('Save to Routines')}</span>
              </button>

              {/* Reset to Original Routine */}
              <button
                type="button"
                onClick={handleResetToOriginal}
                className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer transition-colors"
                title={t('Reset to routine default')}
                aria-label={t('Reset')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* MEDICATION CHART FULLY-EDITABLE & CHOICES SUB-TOOLBAR */}
        {activeMode === 'medications' && (
          <div className="pt-2.5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2.5">
            {/* Left: Quick Fill Presets, Theme Colors, Layout Format */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                {t('Presets')}:
              </span>
              <select
                aria-label={t('Select medication preset')}
                onChange={(e) => {
                  if (e.target.value) {
                    handleApplyMedPreset(e.target.value);
                    e.target.value = '';
                  }
                }}
                defaultValue=""
                className="bg-rose-50 border border-rose-300 rounded-xl px-2.5 py-1 text-xs font-bold text-rose-950 cursor-pointer focus:ring-2 focus:ring-rose-400"
              >
                <option value="" disabled>{t('⚡ Quick Fill Presets...')}</option>
                {COMMON_MED_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.badge})
                  </option>
                ))}
                <option value="blank">📝 {t('Blank Template (2 blank rows)')}</option>
              </select>

              {/* Theme Color Picker */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Color')}:
                </span>
                {(['rose', 'amber', 'emerald', 'sky', 'purple', 'slate'] as ScheduleThemeColor[]).map((clr) => {
                  const cfg = THEME_COLOR_CONFIG[clr];
                  const isSel = medThemeColor === clr;
                  return (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => {
                        setMedThemeColor(clr);
                        playChime('tap');
                      }}
                      title={cfg.name}
                      aria-label={cfg.name}
                      className={`w-6 h-6 rounded-full ${cfg.dotBg} transition-transform cursor-pointer flex items-center justify-center ${
                        isSel ? 'ring-2 ring-stone-900 ring-offset-1 scale-110 shadow-xs' : 'opacity-70 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      {isSel && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </button>
                  );
                })}
              </div>

              {/* Layout / Format Selector */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Format')}:
                </span>
                <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => { setMedGridFormat('weekly'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      medGridFormat === 'weekly' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('7-Day Check-Off')}
                  >
                    📅 {t('7-Day Week')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMedGridFormat('timeofday'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      medGridFormat === 'timeofday' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Morning, Noon, Evening, Bedtime')}
                  >
                    ☀️ {t('Time of Day')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMedGridFormat('log'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      medGridFormat === 'log' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('As-Needed PRN Dose Log Table')}
                  >
                    📋 {t('PRN Log')}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Visibility Toggles & Save / Reset Actions */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                {t('Show')}:
              </span>
              <button
                type="button"
                onClick={() => { setMedShowInstructions((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  medShowInstructions ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle instructions')}
              >
                {t('Instructions')}
              </button>
              <button
                type="button"
                onClick={() => { setMedShowSupply((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  medShowSupply ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle supply count')}
              >
                {t('Supply')}
              </button>
              <button
                type="button"
                onClick={() => { setMedShowDoctor((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  medShowDoctor ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle doctor note line')}
              >
                {t('Doctor')}
              </button>
              <button
                type="button"
                onClick={() => { setMedShowAllergies((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  medShowAllergies ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle allergies note line')}
              >
                {t('Allergies')}
              </button>
              <button
                type="button"
                onClick={() => { setMedShowEmergency((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  medShowEmergency ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle emergency contact line')}
              >
                {t('Emergency')}
              </button>

              {/* Add Medication Row Button */}
              <button
                type="button"
                onClick={handleAddMedItem}
                className="px-2.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all"
                title={t('Add another medication to chart')}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('Add Med')}</span>
              </button>

              {/* Save to App Medications Button */}
              <button
                type="button"
                onClick={handleSaveMedChartToApp}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all"
                title={t('Save this customized medication chart back into your app reminders')}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{t('Save to App Meds')}</span>
              </button>

              {/* Reset to Defaults */}
              <button
                type="button"
                onClick={handleResetMedChart}
                className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer transition-colors"
                title={t('Reset to default medications')}
                aria-label={t('Reset')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* PECS FLASHCARDS FULLY-EDITABLE & CHOICES SUB-TOOLBAR */}
        {activeMode === 'cards' && (
          <div className="pt-2.5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2.5">
            {/* Left: Quick Fill Templates, Card Theme Colors, Card Size, Border Style */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                {t('Template')}:
              </span>
              <select
                aria-label={t('Select flashcards template')}
                onChange={(e) => {
                  const tpl = PRINTABLE_ROUTINE_TEMPLATES.find((tpl) => tpl.id === e.target.value);
                  if (tpl) handleApplyTemplate(tpl);
                  e.target.value = '';
                }}
                defaultValue=""
                className="bg-sky-50 border border-sky-300 rounded-xl px-2.5 py-1 text-xs font-bold text-sky-950 cursor-pointer focus:ring-2 focus:ring-sky-400"
              >
                <option value="" disabled>{t('⚡ Quick Fill Cards...')}</option>
                {PRINTABLE_ROUTINE_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.title} ({tpl.steps.length} {t('cards')})
                  </option>
                ))}
              </select>

              {/* Theme Color Picker */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Color')}:
                </span>
                {(['sky', 'amber', 'emerald', 'purple', 'rose', 'slate'] as ScheduleThemeColor[]).map((clr) => {
                  const cfg = THEME_COLOR_CONFIG[clr];
                  const isSel = cardThemeColor === clr;
                  return (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => {
                        setCardThemeColor(clr);
                        playChime('tap');
                      }}
                      title={cfg.name}
                      aria-label={cfg.name}
                      className={`w-6 h-6 rounded-full ${cfg.dotBg} transition-transform cursor-pointer flex items-center justify-center ${
                        isSel ? 'ring-2 ring-stone-900 ring-offset-1 scale-110 shadow-xs' : 'opacity-70 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      {isSel && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </button>
                  );
                })}
              </div>

              {/* Size / Density Picker */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Size')}:
                </span>
                <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => { setCardDensity('standard'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      cardDensity === 'standard' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('6 Large Cards per page')}
                  >
                    {t('Large (6)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCardDensity('compact'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      cardDensity === 'compact' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('8 Pocket Cards per page')}
                  >
                    {t('Medium (8)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCardDensity('mini'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      cardDensity === 'mini' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('12 Mini Cards for PECS binders')}
                  >
                    {t('Mini (12)')}
                  </button>
                </div>
              </div>

              {/* Border Cut Style */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Cut')}:
                </span>
                <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => { setCardBorderStyle('dashed'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      cardBorderStyle === 'dashed' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Dashed cut lines')}
                  >
                    ✂ {t('Dashed')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCardBorderStyle('solid'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      cardBorderStyle === 'solid' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Solid round card border')}
                  >
                    ▢ {t('Solid')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCardBorderStyle('polaroid'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      cardBorderStyle === 'polaroid' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Polaroid photo style')}
                  >
                    🖼 {t('Polaroid')}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Visibility Toggles, Add Card & Save/Reset */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                {t('Show')}:
              </span>
              <button
                type="button"
                onClick={() => { setCardShowVelcroDot((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  cardShowVelcroDot ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle velcro target dot')}
              >
                ◎ {t('Velcro')}
              </button>
              <button
                type="button"
                onClick={() => { setCardShowDuration((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  cardShowDuration ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle duration badge')}
              >
                ⏱️ {t('Duration')}
              </button>
              <button
                type="button"
                onClick={() => { setCardShowInstruction((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  cardShowInstruction ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle step prompt')}
              >
                📝 {t('Prompt')}
              </button>
              <button
                type="button"
                onClick={() => { setIncludeHolderBoard((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  includeHolderBoard ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle holder board')}
              >
                📋 {t('Holder Board')}
              </button>

              {/* Holder Board Format Selector (when holder board is enabled) */}
              {includeHolderBoard && (
                <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => { setHolderBoardStyle('todo-done'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                      holderBoardStyle === 'todo-done' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('2-Box: TO DO / ALL DONE')}
                  >
                    2-Box
                  </button>
                  <button
                    type="button"
                    onClick={() => { setHolderBoardStyle('first-then-next'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                      holderBoardStyle === 'first-then-next' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('3-Box: FIRST / THEN / NEXT')}
                  >
                    3-Box
                  </button>
                  <button
                    type="button"
                    onClick={() => { setHolderBoardStyle('strip'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                      holderBoardStyle === 'strip' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('5-Slot Schedule Strip')}
                  >
                    Strip
                  </button>
                </div>
              )}

              {/* Add Card Button */}
              <button
                type="button"
                onClick={handleAddStep}
                className="px-2.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all"
                title={t('Add another card')}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('Add Card')}</span>
              </button>

              {/* Save to Routines Button */}
              <button
                type="button"
                onClick={handleSaveToAppRoutines}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all"
                title={t('Save customized cards back to app routines')}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{t('Save to Routines')}</span>
              </button>

              {/* Reset to Original Routine */}
              <button
                type="button"
                onClick={handleResetToOriginal}
                className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer transition-colors"
                title={t('Reset to routine default')}
                aria-label={t('Reset')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* PRINTABLE PREVIEW CANVAS (The exact sheet that gets printed) */}
      <main className="print-modal-main flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 bg-stone-900/50 print:p-0 print:m-0 print:bg-transparent print:overflow-visible print:block print:h-auto print:static">
        <div
          ref={printableRef}
          id="beeyou-printable-document"
          className={`printable-document w-full max-w-[850px] min-h-[1050px] mx-auto my-2 sm:my-6 bg-white text-stone-900 p-6 sm:p-10 pb-12 sm:pb-14 shadow-2xl rounded-2xl border border-stone-300 relative transition-all print:m-0 print:p-0 print:max-w-none print:min-h-0 print:border-none print:shadow-none print:rounded-none print:static ${
            colorMode === 'bw' ? 'grayscale contrast-125' : ''
          }`}
          style={{
            fontFamily: "'Figtree', 'Lexend', system-ui, sans-serif",
          }}
        >
          {/* ============================================================== */}
          {/* 1. CHECKLIST STRIP FORMAT (Fully Editable with Live Choices) */}
          {/* ============================================================== */}
          {activeMode === 'checklist' && (
            <div className={densitySpacingClass}>
              {/* Header */}
              <div className={`flex items-center justify-between border-b-4 ${activeThemeConfig.border} pb-4`}>
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* Routine Sticker Icon Button (Click to pick icon) */}
                  <button
                    type="button"
                    onClick={() => setIconPickerTarget({ type: 'header' })}
                    className={`relative group/hdr ${activeThemeConfig.iconBg} border-2 ${activeThemeConfig.iconBorder} w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-all shadow-xs`}
                    title={t('Click to change schedule mascot icon')}
                    aria-label={t('Click to change schedule mascot icon')}
                  >
                    <RoutineStickerIcon
                      emoji={editableSchedule.routineEmoji || 'star'}
                      title={editableSchedule.title || 'Daily Routine'}
                      size={44}
                      className="w-11 h-11 object-contain"
                    />
                    <div className="no-print absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-stone-900 text-white flex items-center justify-center opacity-0 group-hover/hdr:opacity-100 transition-opacity shadow-xs">
                      <Pencil className="w-2.5 h-2.5" />
                    </div>
                  </button>

                  <div className="min-w-0 flex-1">
                    {/* Eyebrow Label */}
                    <input
                      type="text"
                      value={editableSchedule.eyebrow}
                      onChange={(e) => setEditableSchedule((prev) => ({ ...prev, eyebrow: e.target.value }))}
                      placeholder={t("PRIMARY PROFILE'S VISUAL DAILY SCHEDULE")}
                      className={`text-[11px] font-black uppercase tracking-wider ${activeThemeConfig.eyebrow} block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0`}
                      aria-label="Schedule eyebrow header"
                    />

                    {/* Main Title */}
                    <input
                      type="text"
                      value={editableSchedule.title}
                      onChange={(e) => setEditableSchedule((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder={t('Daily Routine')}
                      className="text-2xl sm:text-3xl font-black text-stone-900 block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0"
                      aria-label="Schedule routine title"
                    />

                    {/* Scheduled For / Subtitle */}
                    <input
                      type="text"
                      value={editableSchedule.scheduledTime}
                      onChange={(e) => setEditableSchedule((prev) => ({ ...prev, scheduledTime: e.target.value }))}
                      placeholder={t('Scheduled for: Daily • One step at a time!')}
                      className="text-xs text-stone-500 font-medium block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0"
                      aria-label="Schedule timing subtitle"
                    />
                  </div>
                </div>

                <div className="text-right shrink-0 ml-3">
                  <input
                    type="text"
                    value={editableSchedule.badgeLabel}
                    onChange={(e) => setEditableSchedule((prev) => ({ ...prev, badgeLabel: e.target.value }))}
                    placeholder={t('BeeYou Daily Schedule')}
                    className="text-[11px] font-bold text-stone-400 uppercase tracking-widest text-right block bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0"
                    aria-label="Schedule top right label"
                  />
                  <div className={`text-xs font-black ${activeThemeConfig.badgeText} ${activeThemeConfig.badgeBg} px-2.5 py-1 rounded-lg border ${activeThemeConfig.badgeBorder} mt-1 inline-block`}>
                    {editableSchedule.steps.length} {t('Steps Total')}
                  </div>
                </div>
              </div>

              {/* Checklist Items */}
              <div className="divide-y-2 divide-stone-100">
                {editableSchedule.steps.map((step, idx) => (
                  <div
                    key={step.id || idx}
                    className={`group/step ${densityPaddingClass} flex items-center justify-between gap-3 sm:gap-4 print-avoid-break transition-colors hover:bg-stone-50/70 rounded-xl px-1 sm:px-2`}
                  >
                    <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                      {/* Step Number Circle */}
                      {showNumbers && (
                        <span className="w-7 h-7 rounded-full bg-stone-100 border-2 border-stone-300 font-black text-xs text-stone-700 flex items-center justify-center shrink-0 select-none">
                          {idx + 1}
                        </span>
                      )}

                      {/* Icon Button (Click to change icon) */}
                      <button
                        type="button"
                        onClick={() => setIconPickerTarget({ type: 'step', index: idx })}
                        className={`relative group/icon ${densityIconContainerClass} rounded-xl ${activeThemeConfig.iconBg}/70 border ${activeThemeConfig.iconBorder}/80 flex items-center justify-center shrink-0 p-1 cursor-pointer hover:scale-105 transition-transform`}
                        title={t('Click to change step icon')}
                        aria-label={t('Click to change step icon')}
                      >
                        <RoutineStickerIcon
                          emoji={step.emoji || 'star'}
                          title={step.title}
                          size={densityIconSize}
                          className={`${densityIconClass} object-contain`}
                        />
                        <div className="no-print absolute -top-1 -right-1 w-4 h-4 rounded-full bg-stone-900 text-white flex items-center justify-center opacity-0 group-hover/icon:opacity-100 transition-opacity shadow-xs">
                          <Pencil className="w-2 h-2" />
                        </div>
                      </button>

                      {/* Title & Description */}
                      <div className="min-w-0 flex-1">
                        <input
                          type="text"
                          value={step.title}
                          onChange={(e) => handleUpdateStep(idx, { title: e.target.value })}
                          className={`${densityTitleClass} text-stone-900 leading-tight block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0`}
                          placeholder={t('Step title...')}
                          aria-label={`Step ${idx + 1} title`}
                        />

                        {showInstructions && (
                          <>
                            {step.instruction !== undefined && step.instruction !== '' ? (
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <input
                                  type="text"
                                  value={step.instruction}
                                  onChange={(e) => handleUpdateStep(idx, { instruction: e.target.value })}
                                  className="text-xs text-stone-500 font-medium leading-snug block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0"
                                  placeholder={t('Gentle instruction or prompt...')}
                                  aria-label={`Step ${idx + 1} instruction`}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStep(idx, { instruction: '' })}
                                  className="no-print text-stone-300 hover:text-rose-500 opacity-0 group-hover/step:opacity-100 transition-opacity p-0.5 cursor-pointer"
                                  title={t('Remove instruction')}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : null}

                            {step.sensoryNote !== undefined && step.sensoryNote !== '' ? (
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <div className={`text-[11px] ${activeThemeConfig.eyebrow} font-semibold flex items-center gap-1 flex-1 min-w-0`}>
                                  <Lightbulb className={`w-3 h-3 inline shrink-0 ${activeThemeConfig.awardIcon}`} />
                                  <span className="shrink-0">{t('Sensory tip')}:</span>
                                  <input
                                    type="text"
                                    value={step.sensoryNote}
                                    onChange={(e) => handleUpdateStep(idx, { sensoryNote: e.target.value })}
                                    className="text-[11px] font-semibold text-stone-700 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all w-full print:border-none print:p-0 print:m-0"
                                    placeholder={t('Sensory calming tip...')}
                                    aria-label={`Step ${idx + 1} sensory tip`}
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStep(idx, { sensoryNote: '' })}
                                  className="no-print text-stone-300 hover:text-rose-500 opacity-0 group-hover/step:opacity-100 transition-opacity p-0.5 cursor-pointer"
                                  title={t('Remove sensory tip')}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : null}

                            {/* Quick Add Prompt / Sensory Tip pills on hover (hidden on print) */}
                            <div className="no-print flex items-center gap-2 mt-1 opacity-0 group-hover/step:opacity-100 transition-opacity">
                              {(!step.instruction || step.instruction === '') && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStep(idx, { instruction: 'Gentle step instruction' })}
                                  className="text-[10px] font-bold text-amber-600 hover:text-amber-700 hover:underline cursor-pointer"
                                >
                                  + {t('Add prompt')}
                                </button>
                              )}
                              {(!step.sensoryNote || step.sensoryNote === '') && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStep(idx, { sensoryNote: 'Take deep breaths if needed' })}
                                  className="text-[10px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
                                >
                                  + {t('Add sensory tip')}
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Right side: Duration + Physical Checkbox Box + Reorder/Delete Toolbar */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      {showDurations && (
                        <div className="flex items-center gap-1 text-xs font-bold text-stone-400">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <input
                            type="text"
                            value={step.durationMin !== '' && step.durationMin !== undefined ? step.durationMin : ''}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, '');
                              handleUpdateStep(idx, { durationMin: val === '' ? '' : parseInt(val) });
                            }}
                            className="w-8 text-center text-xs font-bold text-stone-600 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-0.5 print:border-none print:w-auto"
                            placeholder="5"
                            aria-label={`Step ${idx + 1} duration in minutes`}
                          />
                          <span>{t('m')}</span>
                        </div>
                      )}

                      {/* Selected Checkbox Box */}
                      {renderCheckStyleBox(checkStyle)}

                      {/* Reorder and Delete Controls (hidden on physical print) */}
                      <div className="no-print flex items-center gap-0.5 opacity-0 group-hover/step:opacity-100 transition-opacity bg-stone-100 p-0.5 rounded-lg border border-stone-200">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveStep(idx, 'up')}
                          className="w-6 h-6 rounded flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
                          title={t('Move step up')}
                          aria-label={t('Move step up')}
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === editableSchedule.steps.length - 1}
                          onClick={() => handleMoveStep(idx, 'down')}
                          className="w-6 h-6 rounded flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
                          title={t('Move step down')}
                          aria-label={t('Move step down')}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStep(idx)}
                          className="w-6 h-6 rounded flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                          title={t('Delete step')}
                          aria-label={t('Delete step')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* + Add Step Button (hidden on physical print) */}
              <div className="no-print pt-2">
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="w-full py-2.5 rounded-xl border-2 border-dashed border-amber-300 hover:border-amber-500 bg-amber-50/40 hover:bg-amber-50 text-amber-900 font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 shadow-2xs"
                >
                  <Plus className="w-4 h-4 text-amber-600 stroke-[2.5]" />
                  <span>{t('+ Add Another Visual Step')}</span>
                </button>
              </div>

              {/* Completion Reward & Footer */}
              <div className="mt-6 pt-4 border-t-2 border-dashed border-stone-300 flex items-center justify-between flex-wrap gap-3">
                {showRewardFooter && (
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Award className={`w-6 h-6 ${activeThemeConfig.awardIcon} shrink-0`} />
                    <div className="min-w-0 flex-1">
                      <input
                        type="text"
                        value={editableSchedule.completionRewardTitle}
                        onChange={(e) => setEditableSchedule((prev) => ({ ...prev, completionRewardTitle: e.target.value }))}
                        className="text-xs font-black text-stone-900 block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0"
                        aria-label="Completion reward title"
                      />
                      <input
                        type="text"
                        value={editableSchedule.completionRewardText}
                        onChange={(e) => setEditableSchedule((prev) => ({ ...prev, completionRewardText: e.target.value }))}
                        className="text-[11px] text-stone-500 font-medium block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0"
                        aria-label="Completion reward text"
                      />
                    </div>
                  </div>
                )}

                {showNotesFooter && (
                  <div className="flex items-center gap-2 text-xs font-bold text-stone-400 ml-auto">
                    <input
                      type="text"
                      value={editableSchedule.notesLabel}
                      onChange={(e) => setEditableSchedule((prev) => ({ ...prev, notesLabel: e.target.value }))}
                      className="text-xs font-bold text-stone-400 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all w-72 text-right print:border-none print:p-0"
                      aria-label="Parent or teacher notes line"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. PECS FLASHCARDS FORMAT (Cut along dashed lines, Fully Editable) */}
          {/* ============================================================== */}
          {activeMode === 'cards' && (
            <div className="space-y-6">
              {/* Cutting Instructions Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-stone-200 pb-2.5 gap-2">
                <div className="flex items-center gap-2 text-stone-600 text-xs font-bold flex-1 min-w-0">
                  <Scissors className="w-4 h-4 text-stone-400 shrink-0" />
                  <input
                    type="text"
                    value={cuttingInstructionText}
                    onChange={(e) => setCuttingInstructionText(e.target.value)}
                    placeholder={t("Cut along dashed lines. Laminate and add a Velcro dot to the top circle.")}
                    className="text-xs font-bold text-stone-600 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 flex-1 min-w-[200px] print:border-none print:p-0"
                  />
                </div>
                <div className="flex items-center gap-1 shrink-0 text-right">
                  <input
                    type="text"
                    value={editableSchedule.title}
                    onChange={(e) => setEditableSchedule(prev => ({ ...prev, title: e.target.value }))}
                    className="text-[10px] font-black uppercase tracking-wider text-stone-600 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none rounded px-1 text-left sm:text-right w-36 print:border-none print:p-0"
                    placeholder="Routine"
                  />
                  <span className="text-[10px] font-black uppercase tracking-wider text-stone-400">
                    • {routineSteps.length} {t('Cards')}
                  </span>
                </div>
              </div>

              {/* Grid of PECS Cards */}
              <div
                className={`grid ${
                  cardDensity === 'mini'
                    ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5'
                    : cardDensity === 'compact'
                    ? 'grid-cols-2 sm:grid-cols-4 gap-3'
                    : 'grid-cols-2 sm:grid-cols-3 gap-4'
                }`}
              >
                {routineSteps.map((step, idx) => {
                  const cardBorderClasses =
                    cardBorderStyle === 'solid'
                      ? `border-2 border-solid ${activeCardTheme.border} rounded-2xl bg-white shadow-2xs`
                      : cardBorderStyle === 'polaroid'
                      ? 'border border-stone-300 rounded-xl bg-white shadow-xs border-b-8 border-b-stone-200'
                      : 'border-2 border-dashed border-stone-400 rounded-3xl bg-white shadow-2xs';

                  return (
                    <div
                      key={step.id || idx}
                      className={`${cardBorderClasses} p-3 sm:p-4 flex flex-col items-center justify-between text-center min-h-[175px] relative group/card print-avoid-break transition-all`}
                    >
                      {/* Floating Card Controls (Hidden in Physical Print) */}
                      <div className="no-print absolute top-2 right-2 flex items-center gap-0.5 opacity-30 group-hover/card:opacity-100 transition-opacity z-10 bg-white/90 rounded-lg p-0.5 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => handleMoveStep(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-stone-100 text-stone-500 disabled:opacity-20 cursor-pointer"
                          title={t('Move card earlier')}
                          aria-label={t('Move card earlier')}
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveStep(idx, 'down')}
                          disabled={idx === routineSteps.length - 1}
                          className="p-1 rounded hover:bg-stone-100 text-stone-500 disabled:opacity-20 cursor-pointer"
                          title={t('Move card later')}
                          aria-label={t('Move card later')}
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStep(idx)}
                          className="p-1 rounded hover:bg-rose-50 text-stone-400 hover:text-rose-600 cursor-pointer"
                          title={t('Delete card')}
                          aria-label={t('Delete card')}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Velcro Dot Target Marker */}
                      {cardShowVelcroDot && (
                        <div
                          className="w-4 h-4 rounded-full border border-stone-300 bg-stone-100 flex items-center justify-center text-[7px] text-stone-400 font-bold mb-1 shrink-0"
                          title={t('Velcro dot target')}
                        >
                          ◎
                        </div>
                      )}

                      {/* Step Mascot / Sticker Icon (Click to open icon picker) */}
                      <button
                        type="button"
                        onClick={() => setIconPickerTarget({ type: 'step', index: idx })}
                        className={`relative group/icon ${
                          cardDensity === 'mini' ? 'w-12 h-12' : cardDensity === 'compact' ? 'w-14 h-14' : 'w-16 h-16'
                        } rounded-2xl bg-gradient-to-tr from-amber-50 to-yellow-50 border border-stone-200 flex items-center justify-center p-2 shadow-xs my-1 cursor-pointer hover:scale-105 transition-all`}
                        title={t('Click to change sticker icon')}
                        aria-label={t('Click to change sticker icon')}
                      >
                        <RoutineStickerIcon
                          emoji={step.emoji || 'star'}
                          title={step.title}
                          size={cardDensity === 'mini' ? 36 : cardDensity === 'compact' ? 44 : 52}
                          className={`${
                            cardDensity === 'mini' ? 'w-9 h-9' : cardDensity === 'compact' ? 'w-11 h-11' : 'w-13 h-13'
                          } object-contain drop-shadow-2xs`}
                        />
                        <div className="no-print absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-stone-900 text-white flex items-center justify-center opacity-0 group-hover/icon:opacity-100 transition-opacity shadow-xs">
                          <Pencil className="w-2 h-2" />
                        </div>
                      </button>

                      {/* Step Title & Details */}
                      <div className="w-full mt-1">
                        <input
                          type="text"
                          value={step.title}
                          onChange={(e) => handleUpdateStep(idx, { title: e.target.value })}
                          placeholder={t("Step title...")}
                          className={`font-black ${
                            cardDensity === 'mini' ? 'text-xs' : 'text-xs sm:text-sm'
                          } text-stone-900 block leading-tight text-center w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400 rounded px-1 transition-all print:border-none print:p-0`}
                        />

                        {cardShowDuration && (
                          <div className="flex items-center justify-center gap-1 mt-0.5 text-[10px] font-bold text-stone-400">
                            <Clock className="w-3 h-3 inline text-stone-400" />
                            <input
                              type="text"
                              value={step.durationMin ?? ''}
                              onChange={(e) => handleUpdateStep(idx, { durationMin: parseInt(e.target.value) || '' })}
                              placeholder="5"
                              className="w-6 text-center font-bold text-stone-500 bg-transparent border-b border-stone-200 focus:border-amber-400 focus:outline-none print:border-none"
                            />
                            <span>{t('min')}</span>
                          </div>
                        )}

                        {cardShowInstruction && (
                          <input
                            type="text"
                            value={step.instruction || ''}
                            onChange={(e) => handleUpdateStep(idx, { instruction: e.target.value })}
                            placeholder={t("Gentle prompt...")}
                            className="text-[10px] text-stone-500 font-medium block leading-snug text-center w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none rounded px-0.5 mt-1 transition-all print:border-none print:p-0"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Another Card Button on Sheet (Hidden in Print) */}
              <div className="no-print pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="px-4 py-2 rounded-xl border-2 border-dashed border-stone-300 hover:border-sky-400 hover:bg-sky-50/50 text-stone-600 hover:text-sky-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('+ Add Another Card to Sheet')}</span>
                </button>
              </div>

              {/* Optional Schedule Holder Board Strip */}
              {includeHolderBoard && (
                <div className="mt-8 pt-6 border-t-3 border-stone-300 print-avoid-break">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-black text-stone-500 mb-2 uppercase tracking-wider gap-1">
                    <span className="flex items-center gap-1.5">
                      <HaircutAdventureSticker className="w-4 h-4 object-contain inline-block shrink-0" />
                      <span>{t('Cut-Out Daily Schedule Holder Board (Attach Velcro strip below)')}</span>
                    </span>
                    <span>{t('BeeYou PECS Board')}</span>
                  </div>

                  {/* Holder Board Style 1: 2-Box (TO DO / ALL DONE!) */}
                  {holderBoardStyle === 'todo-done' && (
                    <div className="border-3 border-stone-800 rounded-3xl p-4 bg-stone-50 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Left: TO DO */}
                      <div className="bg-amber-100/70 border-2 border-dashed border-amber-400 rounded-2xl p-4 text-center min-h-[110px] flex flex-col justify-between">
                        <div className="flex items-center justify-center gap-1.5 text-sm font-black text-amber-950 uppercase tracking-wider">
                          <Pin className="w-3.5 h-3.5 inline text-amber-700" />
                          <input
                            type="text"
                            value={holderBoardTodoLabel}
                            onChange={(e) => setHolderBoardTodoLabel(e.target.value)}
                            placeholder="TO DO"
                            className="text-center font-black text-amber-950 uppercase bg-transparent border-b border-amber-300 focus:border-amber-500 focus:outline-none w-28 print:border-none"
                          />
                        </div>
                        <div className="flex items-center justify-center gap-3 mt-2 flex-wrap">
                          {[1, 2, 3, 4].map((dot) => (
                            <div
                              key={dot}
                              className="w-8 h-8 rounded-full border-2 border-dashed border-amber-500 bg-white flex items-center justify-center text-[9px] text-amber-600 font-bold"
                            >
                              {t('Velcro')}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Right: ALL DONE! */}
                      <div className="bg-emerald-100/70 border-2 border-dashed border-emerald-400 rounded-2xl p-4 text-center min-h-[110px] flex flex-col justify-between">
                        <div className="flex items-center justify-center gap-1.5 text-sm font-black text-emerald-950 uppercase tracking-wider">
                          <CheckCircle2 className="w-3.5 h-3.5 inline text-emerald-600" />
                          <input
                            type="text"
                            value={holderBoardDoneLabel}
                            onChange={(e) => setHolderBoardDoneLabel(e.target.value)}
                            placeholder="ALL DONE!"
                            className="text-center font-black text-emerald-950 uppercase bg-transparent border-b border-emerald-300 focus:border-emerald-500 focus:outline-none w-28 print:border-none"
                          />
                        </div>
                        <div className="flex items-center justify-center gap-3 mt-2 flex-wrap">
                          {[1, 2, 3, 4].map((dot) => (
                            <div
                              key={dot}
                              className="w-8 h-8 rounded-full border-2 border-dashed border-emerald-500 bg-white flex items-center justify-center text-[9px] text-emerald-600 font-bold"
                            >
                              {t('Velcro')}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Holder Board Style 2: 3-Box (1. FIRST / 2. THEN / 3. NEXT) */}
                  {holderBoardStyle === 'first-then-next' && (
                    <div className="border-3 border-stone-800 rounded-3xl p-4 bg-stone-50 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-amber-100/70 border-2 border-dashed border-amber-400 rounded-2xl p-3 text-center min-h-[105px] flex flex-col justify-between">
                        <span className="text-xs font-black text-amber-950 uppercase tracking-wider">
                          1. {t('FIRST')}
                        </span>
                        <div className="flex items-center justify-center my-2">
                          <div className="w-9 h-9 rounded-full border-2 border-dashed border-amber-500 bg-white flex items-center justify-center text-[9px] text-amber-600 font-bold">
                            {t('Velcro')}
                          </div>
                        </div>
                      </div>
                      <div className="bg-sky-100/70 border-2 border-dashed border-sky-400 rounded-2xl p-3 text-center min-h-[105px] flex flex-col justify-between">
                        <span className="text-xs font-black text-sky-950 uppercase tracking-wider">
                          2. {t('THEN')}
                        </span>
                        <div className="flex items-center justify-center my-2">
                          <div className="w-9 h-9 rounded-full border-2 border-dashed border-sky-500 bg-white flex items-center justify-center text-[9px] text-sky-600 font-bold">
                            {t('Velcro')}
                          </div>
                        </div>
                      </div>
                      <div className="bg-emerald-100/70 border-2 border-dashed border-emerald-400 rounded-2xl p-3 text-center min-h-[105px] flex flex-col justify-between">
                        <span className="text-xs font-black text-emerald-950 uppercase tracking-wider">
                          3. {t('NEXT')}
                        </span>
                        <div className="flex items-center justify-center my-2">
                          <div className="w-9 h-9 rounded-full border-2 border-dashed border-emerald-500 bg-white flex items-center justify-center text-[9px] text-emerald-600 font-bold">
                            {t('Velcro')}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Holder Board Style 3: 5-Slot Sequential Strip */}
                  {holderBoardStyle === 'strip' && (
                    <div className="border-3 border-stone-800 rounded-2xl p-3 bg-stone-50">
                      <div className="grid grid-cols-5 gap-2">
                        {[1, 2, 3, 4, 5].map((slot) => (
                          <div
                            key={slot}
                            className="bg-white border-2 border-dashed border-stone-400 rounded-xl p-2.5 flex flex-col items-center justify-between min-h-[90px]"
                          >
                            <span className="text-[10px] font-black text-stone-500">
                              {t('Step')} {slot}
                            </span>
                            <div className="w-8 h-8 rounded-full border-2 border-dashed border-stone-400 bg-stone-50 flex items-center justify-center text-[8px] text-stone-500 font-bold my-1">
                              {t('Velcro')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 3. FIRST - THEN VISUAL AID BOARD */}
          {/* ============================================================== */}
          {activeMode === 'first-then' && (
            <div className="space-y-6">
              {/* Header */}
              <div className="text-center border-b-2 border-stone-200 pb-3">
                <span className="text-xs font-black uppercase tracking-wider text-amber-600 block">
                  {t("{childName}'s Visual Pacer").replace('{childName}', childName)}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-stone-900">
                  {t('FIRST → THEN Visual Guide')}
                </h2>
                <p className="text-xs text-stone-500 font-medium">
                  {t('Complete step 1 first, then enjoy the rewarding step 2!')}
                </p>
              </div>

              {/* Selector Bar in Preview (Hidden during print) */}
              <div className="no-print bg-stone-50 p-3 rounded-2xl border border-stone-200 flex items-center justify-between gap-4 text-xs font-bold">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-700">1. {t('First Activity:')}</span>
                  <select
                    aria-label={t('Select first activity')}
                    value={firstStepIndex}
                    onChange={(e) => setFirstStepIndex(Number(e.target.value))}
                    className="bg-white border border-stone-300 rounded-lg px-2 py-1 text-xs"
                  >
                    {routineSteps.map((s, i) => (
                      <option key={i} value={i}>
                        {t(s.title)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sky-700">2. {t('Then Activity:')}</span>
                  <select
                    aria-label={t('Select then activity')}
                    value={thenStepIndex}
                    onChange={(e) => setThenStepIndex(Number(e.target.value))}
                    className="bg-white border border-stone-300 rounded-lg px-2 py-1 text-xs"
                  >
                    {routineSteps.map((s, i) => (
                      <option key={i} value={i}>
                        {t(s.title)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Large Printable First-Then Card Pair */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                {/* FIRST Card */}
                {(() => {
                  const step1 = routineSteps[firstStepIndex] || routineSteps[0] || { id: 's1', title: 'First Activity', emoji: 'star' };
                  return (
                    <div className="border-4 border-emerald-500 rounded-3xl p-6 bg-gradient-to-b from-emerald-50 via-white to-emerald-50 text-center flex flex-col items-center justify-between min-h-[300px] shadow-md">
                      <span className="px-5 py-1.5 rounded-full bg-emerald-600 text-white font-black text-base uppercase tracking-wider shadow-xs">
                        {t('1. FIRST')}
                      </span>

                      <div className="w-28 h-28 rounded-3xl bg-white border-2 border-emerald-200 flex items-center justify-center p-3 shadow-md my-4">
                        <RoutineStickerIcon
                          emoji={step1.emoji || 'star'}
                          title={step1.title}
                          size={88}
                          className="w-22 h-22 object-contain"
                        />
                      </div>

                      <div>
                        <h3 className="text-xl sm:text-2xl font-black text-stone-900 leading-tight">
                          {t(step1.title)}
                        </h3>
                        {step1.instruction && (
                          <p className="text-xs text-stone-600 font-semibold mt-1">
                            {t(step1.instruction)}
                          </p>
                        )}
                        {step1.durationMin && (
                          <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full inline-block mt-2">
                            <Clock className="w-3 h-3 inline mr-1" />{step1.durationMin} {t('Minutes')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* THEN Card */}
                {(() => {
                  const step2 = routineSteps[thenStepIndex] || routineSteps[1] || routineSteps[0] || { id: 's2', title: 'Then Activity', emoji: 'award' };
                  return (
                    <div className="border-4 border-sky-500 rounded-3xl p-6 bg-gradient-to-b from-sky-50 via-white to-sky-50 text-center flex flex-col items-center justify-between min-h-[300px] shadow-md">
                      <span className="px-5 py-1.5 rounded-full bg-sky-600 text-white font-black text-base uppercase tracking-wider shadow-xs">
                        {t('2. THEN')}
                      </span>

                      <div className="w-28 h-28 rounded-3xl bg-white border-2 border-sky-200 flex items-center justify-center p-3 shadow-md my-4">
                        <RoutineStickerIcon
                          emoji={step2.emoji || 'star'}
                          title={step2.title}
                          size={88}
                          className="w-22 h-22 object-contain"
                        />
                      </div>

                      <div>
                        <h3 className="text-xl sm:text-2xl font-black text-stone-900 leading-tight">
                          {t(step2.title)}
                        </h3>
                        {step2.instruction && (
                          <p className="text-xs text-stone-600 font-semibold mt-1">
                            {t(step2.instruction)}
                          </p>
                        )}
                        <span className="text-xs font-bold text-sky-800 bg-sky-100 px-3 py-1 rounded-full inline-block mt-2">
                          <Award className="w-3.5 h-3.5 inline mr-1 text-amber-500" />{t('Reward / Next Activity!')}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Encouragement Footer */}
              <div className="pt-4 text-center border-t-2 border-stone-200">
                <p className="text-xs font-bold text-stone-500">
                  {t('Tip: Laminate this board and attach Velcro coins to swap First and Then activities daily!')}
                </p>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. PRINTABLE AAC COMMUNICATION BOARD / BOOK */}
          {/* ============================================================== */}
          {activeMode === 'aac' && (() => {
            const filteredAac = (aacItems || []).filter((item) => {
              if (selectedAacCategory === 'all') return true;
              if (selectedAacCategory === 'favorites') return Boolean(item.isFavorite);
              return item.category === selectedAacCategory;
            }).slice(0, aacLayoutStyle === 'cards' ? 12 : 24);

            const categoryTitle =
              selectedAacCategory === 'core'
                ? t('Core Communication Board')
                : selectedAacCategory === 'all'
                ? t('Complete Vocabulary Sheet')
                : selectedAacCategory === 'favorites'
                ? t('Favorite Words Board')
                : t((aacFolders || []).find((f) => f.category === selectedAacCategory)?.label || selectedAacCategory);

            const getFitzgeraldBorder = (colorType?: string) => {
              switch (colorType) {
                case 'subject': return 'border-amber-400 bg-amber-50/70';
                case 'verb': return 'border-emerald-400 bg-emerald-50/70';
                case 'adjective': return 'border-sky-400 bg-sky-50/70';
                case 'social': return 'border-pink-400 bg-pink-50/70';
                case 'emergency': return 'border-rose-500 bg-rose-50/80';
                default: return 'border-orange-300 bg-orange-50/50';
              }
            };

            return (
              <div className="space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between border-b-4 border-indigo-500 pb-3">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-indigo-700 block">
                      {t("{childName}'s Printable AAC Communication Book").replace('{childName}', childName)}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
                      {categoryTitle}
                    </h1>
                    <p className="text-xs text-stone-500 font-medium">
                      {aacLayoutStyle === 'cards'
                        ? t('Cut along dashed lines, laminate, and attach Velcro dots for physical PECS binders.')
                        : t('Point to any symbol below to communicate words and build sentences anywhere.')}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold text-stone-400 uppercase tracking-widest">
                      {t('BeeYou AAC Board')}
                    </div>
                    <div className="text-xs font-black text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200 mt-1">
                      {filteredAac.length} {t('Symbols')}
                    </div>
                  </div>
                </div>

                {/* Quick Point Sentence Starter Strip */}
                <div className="grid grid-cols-4 gap-2.5 p-3 rounded-2xl bg-stone-50 border-2 border-stone-300 print-avoid-break">
                  {[
                    { label: t('I want'), color: 'border-emerald-400 bg-emerald-50 text-emerald-950' },
                    { label: t('I feel'), color: 'border-sky-400 bg-sky-50 text-sky-950' },
                    { label: t('Help please'), color: 'border-rose-400 bg-rose-50 text-rose-950' },
                    { label: t('All done'), color: 'border-amber-400 bg-amber-50 text-amber-950' },
                  ].map((starter, i) => (
                    <div
                      key={i}
                      className={`p-2 rounded-xl border-2 ${starter.color} text-center font-black text-xs sm:text-sm`}
                    >
                      {starter.label}
                    </div>
                  ))}
                </div>

                {/* AAC Tiles Grid */}
                <div
                  className={`grid gap-3 ${
                    aacLayoutStyle === 'cards'
                      ? 'grid-cols-2 sm:grid-cols-3'
                      : 'grid-cols-3 sm:grid-cols-4'
                  }`}
                >
                  {filteredAac.map((item) => {
                    const imgUrl = resolveAacImageUrl(item);
                    const colorStyle = getFitzgeraldBorder(item.colorType);
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl p-3 flex flex-col items-center justify-between text-center print-avoid-break ${
                          aacLayoutStyle === 'cards'
                            ? 'border-2 border-dashed border-stone-500 bg-white min-h-[155px]'
                            : `border-3 ${colorStyle} min-h-[130px]`
                        }`}
                      >
                        {aacLayoutStyle === 'cards' && (
                          <div className="w-3.5 h-3.5 rounded-full border border-stone-300 bg-stone-100 flex items-center justify-center text-[7px] text-stone-400 font-bold mb-1">
                            +
                          </div>
                        )}
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white border border-stone-200/80 flex items-center justify-center p-1.5 my-1">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={t(item.label)}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <RoutineStickerIcon
                              emoji={item.emoji || 'message'}
                              title={item.label}
                              size={44}
                              className="w-11 h-11 object-contain"
                            />
                          )}
                        </div>
                        <span className="font-black text-xs sm:text-sm text-stone-900 leading-tight block w-full truncate mt-1">
                          {t(item.label)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Fitzgerald Color Key Footer */}
                <div className="pt-3 border-t-2 border-dashed border-stone-300 flex items-center justify-between flex-wrap gap-2 text-[10px] font-bold text-stone-500">
                  <span>{t('Fitzgerald Key: Yellow = People • Green = Actions • Orange = Things • Blue = Feelings • Pink = Social')}</span>
                  <span>{t('Date')}: {new Date().toLocaleDateString(dateLocale)}</span>
                </div>
              </div>
            );
          })()}

          {/* ============================================================== */}
          {/* 6. PRINTABLE MEDICATION REMINDER & 7-DAY DOSE CHART (Fully Editable) */}
          {/* ============================================================== */}
          {activeMode === 'medications' && (
            <div className="space-y-6">
              {/* Header */}
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-4 ${activeMedTheme.border} pb-4`}>
                <div className="flex-1 min-w-0 sm:pr-4">
                  <input
                    type="text"
                    value={editableMedChart.eyebrow}
                    onChange={(e) => setEditableMedChart(prev => ({ ...prev, eyebrow: e.target.value }))}
                    placeholder={t("Child's Health & Care Log")}
                    className={`text-[11px] font-black uppercase tracking-wider ${activeMedTheme.eyebrow} block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0`}
                  />
                  <input
                    type="text"
                    value={editableMedChart.title}
                    onChange={(e) => setEditableMedChart(prev => ({ ...prev, title: e.target.value }))}
                    placeholder={t("Weekly Medication & Dose Check-Off Chart")}
                    className="text-xl sm:text-2xl md:text-3xl font-black text-stone-900 block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0"
                  />
                  <input
                    type="text"
                    value={editableMedChart.subtitle}
                    onChange={(e) => setEditableMedChart(prev => ({ ...prev, subtitle: e.target.value }))}
                    placeholder={t("Post on the refrigerator or share with school nurses, babysitters, and family caregivers.")}
                    className="text-xs text-stone-500 font-medium block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0"
                  />
                </div>
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start shrink-0">
                  <div className="text-[11px] font-bold text-stone-400 uppercase tracking-widest">
                    {t('Week Of')}
                  </div>
                  <input
                    type="text"
                    value={editableMedChart.weekOf}
                    onChange={(e) => setEditableMedChart(prev => ({ ...prev, weekOf: e.target.value }))}
                    placeholder="____ / ____ / 202__"
                    className={`text-xs font-black ${activeMedTheme.eyebrow} ${activeMedTheme.badgeBg} border ${activeMedTheme.badgeBorder} px-3 py-1 rounded-lg text-center mt-0 sm:mt-1 bg-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose-400 transition-all print:border-stone-200`}
                  />
                </div>
              </div>

              {/* Medications List */}
              {editableMedChart.items.length === 0 ? (
                <div className="p-8 rounded-2xl border-2 border-dashed border-stone-300 text-center text-stone-500 font-bold text-sm space-y-3">
                  <p>{t('No medications added yet.')}</p>
                  <button
                    type="button"
                    onClick={handleAddMedItem}
                    className="no-print px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-black hover:bg-stone-800 transition-all cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('Add First Medication')}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {editableMedChart.items.map((med, index) => (
                    <div
                      key={med.id || index}
                      className="rounded-2xl border-2 border-stone-300 p-4 bg-white space-y-3 print-avoid-break relative group/item"
                    >
                      {/* Top Bar of Card: Reorder & Delete Controls, Name, Dose/Unit, Time, Supply */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3 border-b border-stone-200 pb-2.5">
                        <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap sm:flex-nowrap">
                          {/* Reorder & Delete controls (Hidden in Print) */}
                          <div className="no-print flex items-center gap-0.5 shrink-0 opacity-40 group-hover/item:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => handleMoveMedItem(index, 'up')}
                              disabled={index === 0}
                              className="p-1 rounded hover:bg-stone-100 text-stone-500 disabled:opacity-20 cursor-pointer"
                              title={t('Move medication up')}
                              aria-label={t('Move medication up')}
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveMedItem(index, 'down')}
                              disabled={index === editableMedChart.items.length - 1}
                              className="p-1 rounded hover:bg-stone-100 text-stone-500 disabled:opacity-20 cursor-pointer"
                              title={t('Move medication down')}
                              aria-label={t('Move medication down')}
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMedItem(index)}
                              className="p-1 rounded hover:bg-rose-50 text-stone-400 hover:text-rose-600 cursor-pointer"
                              title={t('Delete medication')}
                              aria-label={t('Delete medication')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Medication Name */}
                          <input
                            type="text"
                            value={med.name}
                            onChange={(e) => handleUpdateMedItem(index, { name: e.target.value })}
                            placeholder={t("e.g. Daily Multivitamin")}
                            className="text-base sm:text-lg font-black text-stone-900 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose-400 rounded px-1 transition-all flex-1 min-w-[140px] print:border-none print:p-0"
                          />

                          {/* Dosage & Unit Badge */}
                          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${activeMedTheme.badgeBg} border ${activeMedTheme.badgeBorder} text-xs font-black shrink-0`}>
                            <input
                              type="text"
                              value={med.dosage}
                              onChange={(e) => handleUpdateMedItem(index, { dosage: e.target.value })}
                              className="w-7 text-center bg-transparent border-b border-stone-300 focus:border-rose-400 focus:outline-none print:border-none font-black"
                              placeholder="1"
                              title={t('Dosage amount')}
                            />
                            <input
                              type="text"
                              value={med.unit}
                              onChange={(e) => handleUpdateMedItem(index, { unit: e.target.value })}
                              className="w-16 text-center bg-transparent border-b border-stone-300 focus:border-rose-400 focus:outline-none print:border-none font-bold"
                              placeholder="tablet"
                              title={t('Unit (e.g. tablet, gummy, puff, ml)')}
                            />
                          </div>
                        </div>

                        {/* Schedule Times & Supply count */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start text-xs font-bold text-stone-500 shrink-0 gap-2 sm:gap-0.5">
                          <div className="flex items-center sm:justify-end gap-1">
                            <span className="text-stone-400">{t('Schedule')}:</span>
                            <input
                              type="text"
                              value={med.times}
                              onChange={(e) => handleUpdateMedItem(index, { times: e.target.value })}
                              placeholder="8:00 AM"
                              title={t('Scheduled times (comma-separated, e.g. 8:00 AM, 8:00 PM)')}
                              className="font-bold text-stone-800 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none rounded px-1 text-left sm:text-right w-28 sm:w-36 print:border-none print:p-0"
                            />
                          </div>
                          {medShowSupply && (
                            <div className="flex items-center sm:justify-end gap-1">
                              <span className="text-stone-400">{t('Supply Left')}:</span>
                              <input
                                type="text"
                                value={med.totalQuantity}
                                onChange={(e) => handleUpdateMedItem(index, { totalQuantity: e.target.value })}
                                placeholder="30"
                                title={t('Total supply in stock')}
                                className="font-bold text-stone-700 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none rounded px-1 text-left sm:text-right w-10 sm:w-12 print:border-none print:p-0"
                              />
                              <span>{med.unit}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Instructions Row (if medShowInstructions) */}
                      {medShowInstructions && (
                        <div className="flex items-center gap-1.5 text-xs text-stone-600 font-semibold">
                          <span className="text-stone-400 shrink-0">{t('Instructions')}:</span>
                          <input
                            type="text"
                            value={med.instructions}
                            onChange={(e) => handleUpdateMedItem(index, { instructions: e.target.value })}
                            placeholder={t("e.g. Take with breakfast and a glass of water")}
                            className="w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose-400 rounded px-1 transition-all print:border-none print:p-0"
                          />
                        </div>
                      )}

                      {/* Grid Format 1: 7-Day Week Check-off (Mon-Sun) */}
                      {medGridFormat === 'weekly' && (
                        <div className="space-y-2 pt-1">
                          {(med.times ? med.times.split(',').map(s => s.trim()).filter(Boolean) : ['Daily']).map((doseTime, tIdx) => (
                            <div key={tIdx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 text-xs">
                              <span className="font-black text-stone-700 w-full sm:w-24 shrink-0 truncate">
                                {doseTime}
                              </span>
                              <div className="grid grid-cols-7 gap-1 sm:gap-1.5 flex-1 w-full">
                                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                                  <div
                                    key={day}
                                    className="border-2 border-stone-200 rounded-xl p-1 sm:p-1.5 flex flex-col items-center justify-center gap-0.5 sm:gap-1 bg-stone-50/50 print:bg-transparent print:border-stone-400"
                                  >
                                    <span className="text-[8px] sm:text-[9px] font-black uppercase text-stone-500">{t(day)}</span>
                                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-md border-2 border-stone-400 bg-white" />
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Grid Format 2: Time of Day (Morning, Noon, Evening, Bedtime) */}
                      {medGridFormat === 'timeofday' && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                          {[
                            { key: 'morning', label: t('Morning (AM)'), icon: '☀️' },
                            { key: 'midday', label: t('Midday (Noon)'), icon: '🌤️' },
                            { key: 'evening', label: t('Evening (PM)'), icon: '🌅' },
                            { key: 'bedtime', label: t('Bedtime (Night)'), icon: '🌙' },
                          ].map((tod) => (
                            <div
                              key={tod.key}
                              className="border-2 border-stone-200 rounded-xl p-2 bg-stone-50/50 flex flex-col items-center gap-1.5 print:bg-transparent print:border-stone-400"
                            >
                              <span className="text-[10px] font-black uppercase tracking-wider text-stone-600 flex items-center gap-1">
                                <span>{tod.icon}</span> {tod.label}
                              </span>
                              <div className="grid grid-cols-7 gap-1 w-full mt-1">
                                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, dIdx) => (
                                  <div key={dIdx} className="flex flex-col items-center gap-0.5">
                                    <span className="text-[8px] font-bold text-stone-400">{d}</span>
                                    <div className="w-4 h-4 rounded-sm border border-stone-400 bg-white" />
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Grid Format 3: PRN / As-Needed Log Table */}
                      {medGridFormat === 'log' && (
                        <div className="overflow-x-auto pt-1">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-stone-200 text-[10px] font-black uppercase text-stone-400">
                                <th className="py-1 px-1.5">{t('Date')}</th>
                                <th className="py-1 px-1.5">{t('Time Given')}</th>
                                <th className="py-1 px-1.5">{t('Dose Given')}</th>
                                <th className="py-1 px-1.5">{t('Given By')}</th>
                                <th className="py-1 px-1.5">{t('Reason / Symptoms')}</th>
                                <th className="py-1 px-1.5 text-right">{t('Initials')}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[1, 2, 3].map((r) => (
                                <tr key={r} className="border-b border-stone-200/60 h-7 text-stone-300">
                                  <td className="py-1 px-1.5 font-mono text-[11px] text-stone-500">___/___</td>
                                  <td className="py-1 px-1.5 font-mono text-[11px] text-stone-500">__:__ AM/PM</td>
                                  <td className="py-1 px-1.5 text-stone-700 font-bold">{med.dosage} {med.unit}</td>
                                  <td className="py-1 px-1.5 text-stone-300">_________________</td>
                                  <td className="py-1 px-1.5 text-stone-300">_________________</td>
                                  <td className="py-1 px-1.5 text-right font-mono text-stone-300">_____</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Add Medication Button on Sheet (Hidden in Print) */}
                  <div className="no-print pt-2 flex justify-center">
                    <button
                      type="button"
                      onClick={handleAddMedItem}
                      className="px-4 py-2 rounded-xl border-2 border-dashed border-stone-300 hover:border-rose-400 hover:bg-rose-50/50 text-stone-600 hover:text-rose-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t('+ Add Another Medication to Chart')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Emergency & Doctor Contact Notes Footer */}
              {(medShowDoctor || medShowAllergies || medShowEmergency) && (
                <div className="mt-6 pt-4 border-t-2 border-dashed border-stone-300 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold text-stone-600">
                  {medShowDoctor && (
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-stone-400 block mb-0.5">
                        {t('Prescribing Doctor / Pharmacy')}
                      </label>
                      <input
                        type="text"
                        value={editableMedChart.doctorPharmacy}
                        onChange={(e) => setEditableMedChart(prev => ({ ...prev, doctorPharmacy: e.target.value }))}
                        placeholder={t("e.g. Dr. Smith • 555-0192")}
                        className="w-full text-xs font-bold text-stone-700 bg-transparent border-b border-stone-300 hover:border-dashed hover:border-stone-400 focus:border-rose-400 focus:bg-white focus:outline-none rounded-none px-1 py-0.5 transition-all print:border-b print:border-stone-400"
                      />
                    </div>
                  )}
                  {medShowAllergies && (
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-stone-400 block mb-0.5">
                        {t('Allergies / Special Notes')}
                      </label>
                      <input
                        type="text"
                        value={editableMedChart.allergiesNotes}
                        onChange={(e) => setEditableMedChart(prev => ({ ...prev, allergiesNotes: e.target.value }))}
                        placeholder={t("e.g. No known drug allergies (NKDA)")}
                        className="w-full text-xs font-bold text-stone-700 bg-transparent border-b border-stone-300 hover:border-dashed hover:border-stone-400 focus:border-rose-400 focus:bg-white focus:outline-none rounded-none px-1 py-0.5 transition-all print:border-b print:border-stone-400"
                      />
                    </div>
                  )}
                  {medShowEmergency && (
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-stone-400 block mb-0.5">
                        {t('Emergency Contact')}
                      </label>
                      <input
                        type="text"
                        value={editableMedChart.emergencyContact}
                        onChange={(e) => setEditableMedChart(prev => ({ ...prev, emergencyContact: e.target.value }))}
                        placeholder={t("e.g. Mom / Dad: 555-0123")}
                        className="w-full text-xs font-bold text-stone-700 bg-transparent border-b border-stone-300 hover:border-dashed hover:border-stone-400 focus:border-rose-400 focus:bg-white focus:outline-none rounded-none px-1 py-0.5 transition-all print:border-b print:border-stone-400"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 7. PRINTABLE DOCTOR / THERAPIST / IEP CLINICAL PROGRESS REPORT */}
          {/* ============================================================== */}
          {activeMode === 'iep-report' && (() => {
            const sorted = [...(dailyRecollections || [])].sort((a, b) => b.timestamp - a.timestamp);
            const reportList = iepPeriod === '30days' 
              ? sorted.slice(0, 30) 
              : iepPeriod === '90days' 
                ? sorted.slice(0, 90) 
                : sorted;
            const totalReportDays = reportList.length || 1;
            const greatOrGood = reportList.filter(e => e.overallDay === 'great' || e.overallDay === 'good').length;
            const posRatio = Math.round((greatOrGood / totalReportDays) * 100);
            const wellSleep = reportList.filter(e => e.sleepQuality === 'slept_well').length;
            const sleepRatio = Math.round((wellSleep / totalReportDays) * 100);

            // Energy breakdown
            const calmDays = reportList.filter(e => e.energyLevel === 'calm').length;
            const highDays = reportList.filter(e => e.energyLevel === 'high').length;
            const overstimDays = reportList.filter(e => e.energyLevel === 'overstimulated').length;
            const lowDays = reportList.filter(e => e.energyLevel === 'low').length;

            // Real-time widget mood logs
            const widgetMoodCheckins = getCaregiverMoodCheckins();

            // Challenges counts
            const challengeMap: Record<string, number> = {};
            reportList.forEach(e => {
              if (e.mainChallenge && e.mainChallenge !== 'none') {
                challengeMap[e.mainChallenge] = (challengeMap[e.mainChallenge] || 0) + 1;
              }
            });

            // Wins counts
            const winMap: Record<string, number> = {};
            reportList.forEach(e => {
              if (e.bestWin) {
                winMap[e.bestWin] = (winMap[e.bestWin] || 0) + 1;
              }
            });

            const completedRoutines = routines.filter(r => r.steps.length > 0 && r.steps.every(s => s.completed)).length;

            const focusTitle = 
              iepFocus === 'iep' ? 'School IEP & Special Education Progress Report' :
              iepFocus === 'pediatrician' ? 'Pediatric Clinical & Neurodevelopmental Review' :
              iepFocus === 'ot' ? 'Occupational Therapy Sensory & Motor Review' :
              'Speech-Language Pathology & AAC Progress Review';

            const aacReportMetrics = computeAacCommunicationMetrics(favoriteSentences || []);
            const aacReportGoals = computeAacIepGoals(aacReportMetrics);

            if (iepFormat === 'brief') {
              return (
                <div className="space-y-4 print-one-page text-stone-900">
                  {/* Clinical 1-Page Header */}
                  <div className="flex items-start justify-between border-b-2 border-blue-600 pb-2.5 gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-300 text-[9.5px] font-black uppercase tracking-wider">
                          {t('Clinical Caregiver Brief')}
                        </span>
                        <span className="text-xs font-bold text-stone-500">
                          {t('Confidential Evaluation Summary')} • {iepPeriod === '30days' ? t('30-Day Window') : iepPeriod === '90days' ? t('90-Day Quarterly') : t('All-Time Window')}
                        </span>
                      </div>
                      <h1 className="text-xl sm:text-2xl font-black text-stone-900 mt-1 leading-tight">
                        {t(focusTitle)}
                      </h1>
                    </div>
                    <div className="text-right text-xs shrink-0">
                      <div className="font-black text-stone-900 text-sm">{childProfile.name || 'Child'}</div>
                      <div className="text-stone-500 font-bold">{t('Date')}: {new Date().toLocaleDateString(dateLocale)}</div>
                      <div className="text-stone-500 font-bold">{t('Logged Days')}: {totalReportDays}</div>
                    </div>
                  </div>

                  {/* Executive KPI Scorecards */}
                  <div className="grid grid-cols-4 gap-2">
                    <div className="p-2.5 rounded-xl border border-emerald-300 bg-emerald-50/50">
                      <span className="text-[9px] font-black uppercase tracking-wider text-emerald-800 block">{t('Positive Regulation')}</span>
                      <div className="text-xl font-black text-emerald-700 leading-tight mt-0.5">{posRatio}%</div>
                      <span className="text-[9.5px] text-stone-500 font-medium">{greatOrGood} of {totalReportDays} days</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-teal-300 bg-teal-50/50">
                      <span className="text-[9px] font-black uppercase tracking-wider text-teal-800 block">{t('Speech MLU')}</span>
                      <div className="text-xl font-black text-teal-700 leading-tight mt-0.5">{aacReportMetrics.meanLengthOfUtterance}</div>
                      <span className="text-[9.5px] text-stone-500 font-medium">{aacReportMetrics.totalUtterancesSpoken} {t('utterances')}</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-amber-300 bg-amber-50/50">
                      <span className="text-[9px] font-black uppercase tracking-wider text-amber-800 block">{t('Routine Mastery')}</span>
                      <div className="text-xl font-black text-amber-700 leading-tight mt-0.5">
                        {routines.length > 0 ? Math.round((completedRoutines / routines.length) * 100) : 100}%
                      </div>
                      <span className="text-[9.5px] text-stone-500 font-medium">{completedRoutines} of {routines.length || 1} {t('routines')}</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-blue-300 bg-blue-50/50">
                      <span className="text-[9px] font-black uppercase tracking-wider text-blue-800 block">{t('Sleep Restfulness')}</span>
                      <div className="text-xl font-black text-blue-700 leading-tight mt-0.5">{sleepRatio}%</div>
                      <span className="text-[9.5px] text-stone-500 font-medium">{wellSleep} of {totalReportDays} nights</span>
                    </div>
                  </div>

                  {/* 4-Quadrant Clinical Matrix */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {/* Quad 1: AAC & Speech Milestones */}
                    <div className="rounded-xl border border-stone-300 p-2.5 space-y-2 bg-white">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                        <h3 className="text-[11px] font-black uppercase tracking-wider text-teal-900 flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
                          <span>1. {t('AAC & Expressive Communication')}</span>
                        </h3>
                        <span className="text-[9px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.2 rounded border border-teal-200">
                          {aacReportMetrics.distinctWordsCount} {t('Words')} • {aacReportMetrics.vocabularyDiversityPercent}% {t('TTR')}
                        </span>
                      </div>

                      {/* Communicative Intent Distribution */}
                      <div className="grid grid-cols-5 gap-1 text-[9.5px] text-center">
                        <div className="p-1 rounded bg-teal-50 border border-teal-200">
                          <div className="text-stone-500">{t('Req')}</div>
                          <div className="font-black text-teal-900">{aacReportMetrics.intentBreakdown.requestsPercent}%</div>
                        </div>
                        <div className="p-1 rounded bg-blue-50 border border-blue-200">
                          <div className="text-stone-500">{t('Ques')}</div>
                          <div className="font-black text-blue-900">{aacReportMetrics.intentBreakdown.questionsPercent}%</div>
                        </div>
                        <div className="p-1 rounded bg-purple-50 border border-purple-200">
                          <div className="text-stone-500">{t('Social')}</div>
                          <div className="font-black text-purple-900">{aacReportMetrics.intentBreakdown.socialPercent}%</div>
                        </div>
                        <div className="p-1 rounded bg-amber-50 border border-amber-200">
                          <div className="text-stone-500">{t('Desc')}</div>
                          <div className="font-black text-amber-900">{aacReportMetrics.intentBreakdown.commentsPercent}%</div>
                        </div>
                        <div className="p-1 rounded bg-rose-50 border border-rose-200">
                          <div className="text-stone-500">{t('No')}</div>
                          <div className="font-black text-rose-900">{aacReportMetrics.intentBreakdown.refusalsPercent}%</div>
                        </div>
                      </div>

                      {/* Top Core Functional Expressions */}
                      <div className="text-[10px]">
                        <span className="font-black text-stone-700">{t('Top Expressions')}: </span>
                        <span className="font-medium text-stone-800">
                          {aacReportMetrics.topPhrases.length > 0 
                            ? aacReportMetrics.topPhrases.slice(0, 4).map(p => `"${p.text}"`).join(', ')
                            : t('Building baseline vocabulary')}
                        </span>
                      </div>

                      {/* Speech IEP Benchmarks */}
                      <div className="space-y-1">
                        <div className="text-[9.5px] font-black uppercase text-stone-500 tracking-wider">
                          {t('Speech IEP Goal Progression')}:
                        </div>
                        {aacReportGoals.slice(0, 3).map((goal) => (
                          <div key={goal.id} className="flex items-center justify-between text-[10px] p-1 rounded bg-stone-50 border border-stone-200">
                            <span className="font-bold text-stone-800 truncate pr-1">{t(goal.title)}</span>
                            <span className={`px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase shrink-0 ${
                              goal.status === 'mastered' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : 'bg-amber-100 text-amber-900 border border-amber-300'
                            }`}>
                              {goal.currentValue}/{goal.targetValue} {goal.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Quad 2: Executive Functioning & Routines */}
                    <div className="rounded-xl border border-stone-300 p-2.5 space-y-2 bg-white">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                        <h3 className="text-[11px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-700" />
                          <span>2. {t('Executive Functioning & Routines')}</span>
                        </h3>
                        <span className="text-[9px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                          {routines.reduce((acc, r) => acc + (r.steps?.length || 0), 0)} {t('Total Steps')}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {routines.slice(0, 3).map((routine) => {
                          const total = routine.steps?.length || 1;
                          const done = routine.steps?.filter(s => s.completed).length || 0;
                          const pct = Math.round((done / total) * 100);
                          return (
                            <div key={routine.id} className="p-1 rounded bg-stone-50 border border-stone-200 flex items-center justify-between text-[10px]">
                              <span className="font-bold text-stone-800 truncate">{t(routine.title)}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono font-black text-amber-900">{done}/{total}</span>
                                <span className="text-[9px] px-1 rounded bg-amber-100 text-amber-950 font-bold">{pct}%</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Spoon Energy Budget Context */}
                      <div className="p-1.5 rounded-lg bg-amber-50/70 border border-amber-200 text-[10px] space-y-0.5">
                        <div className="font-black text-amber-950 flex items-center justify-between">
                          <span>{t('Neurodivergent Spoon Budget')}:</span>
                          <span className="font-bold text-amber-800">{t('Gentle Pacing Active')}</span>
                        </div>
                        <p className="text-[9.5px] text-stone-600">
                          {t('Low-energy days filtered non-essential steps to conserve executive stamina and prevent transitions overwhelm.')}
                        </p>
                      </div>
                    </div>

                    {/* Quad 3: Sensory & Emotional Patterns */}
                    <div className="rounded-xl border border-stone-300 p-2.5 space-y-2 bg-white">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                        <h3 className="text-[11px] font-black uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-rose-700" />
                          <span>3. {t('Sensory & Emotional Patterns')}</span>
                        </h3>
                        <span className="text-[9px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                          {Object.keys(challengeMap).length} {t('Triggers')}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1 text-[9px] text-center">
                        <div className="p-1 rounded bg-emerald-50 border border-emerald-200">
                          <div className="text-stone-500">{t('Calm')}</div>
                          <div className="font-black text-emerald-800">{calmDays}d</div>
                        </div>
                        <div className="p-1 rounded bg-amber-50 border border-amber-200">
                          <div className="text-stone-500">{t('High')}</div>
                          <div className="font-black text-amber-800">{highDays}d</div>
                        </div>
                        <div className="p-1 rounded bg-rose-50 border border-rose-200">
                          <div className="text-stone-500">{t('Overstim')}</div>
                          <div className="font-black text-rose-800">{overstimDays}d</div>
                        </div>
                        <div className="p-1 rounded bg-indigo-50 border border-indigo-200">
                          <div className="text-stone-500">{t('Low')}</div>
                          <div className="font-black text-indigo-800">{lowDays}d</div>
                        </div>
                      </div>

                      <div className="space-y-1 text-[10px]">
                        <div className="flex items-start gap-1">
                          <span className="font-black text-stone-700 shrink-0">{t('Primary Triggers')}:</span>
                          <span className="text-stone-700 truncate">
                            {Object.keys(challengeMap).length > 0 
                              ? Object.keys(challengeMap).slice(0, 3).map(k => k.replace(/_/g, ' ')).join(', ') 
                              : t('None persistent')}
                          </span>
                        </div>
                        <div className="flex items-start gap-1">
                          <span className="font-black text-stone-700 shrink-0">{t('Effective Coping')}:</span>
                          <span className="text-emerald-800 font-semibold truncate">
                            {Object.keys(winMap).length > 0 
                              ? Object.keys(winMap).slice(0, 3).map(k => k.replace(/_/g, ' ')).join(', ') 
                              : t('Visual pacing & ambient soundscapes')}
                          </span>
                        </div>

                        {/* Real-time Widget Mood Log Snippet */}
                        <div className="pt-1 border-t border-stone-200">
                          <div className="text-[9.5px] font-black uppercase text-amber-800 tracking-wider flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Smartphone className="w-3 h-3 text-amber-700" />
                              <span>{t('Widget Mood Check-Ins')}:</span>
                            </span>
                            <span className="text-[8.5px] font-bold text-stone-500 font-mono">
                              {widgetMoodCheckins.length} {t('logged')}
                            </span>
                          </div>
                          <div className="text-[9px] text-stone-700 font-medium truncate mt-0.5">
                            {widgetMoodCheckins.length > 0 
                              ? widgetMoodCheckins.slice(0, 2).map(w => w.formattedText).join(' • ')
                              : t('Regular daily self-regulation tracked on home screen')}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Quad 4: Accommodations, Medical & Sign-Off */}
                    <div className="rounded-xl border border-stone-300 p-2.5 space-y-2 bg-white">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                        <h3 className="text-[11px] font-black uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-blue-700" />
                          <span>4. {t('IEP Accommodations & Review')}</span>
                        </h3>
                        <span className="text-[9px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                          {medications.filter(m => m.active).length} {t('Active Meds')}
                        </span>
                      </div>

                      <div className="space-y-1 text-[9.5px]">
                        <div className="flex items-center gap-1.5 p-1 rounded bg-stone-50 border border-stone-200">
                          <Check className="w-3 h-3 text-blue-600 shrink-0 stroke-[3]" />
                          <span className="truncate">{t('Visual step schedule pacer with customizable countdowns')}</span>
                        </div>
                        <div className="flex items-center gap-1.5 p-1 rounded bg-stone-50 border border-stone-200">
                          <Check className="w-3 h-3 text-blue-600 shrink-0 stroke-[3]" />
                          <span className="truncate">{t('Sensory quiet space & de-escalation toolkit access')}</span>
                        </div>
                        <div className="flex items-center gap-1.5 p-1 rounded bg-stone-50 border border-stone-200">
                          <Check className="w-3 h-3 text-blue-600 shrink-0 stroke-[3]" />
                          <span className="truncate">{t('Continuous AAC speech device access in all settings')}</span>
                        </div>
                      </div>

                      {medications.filter(m => m.active).length > 0 && (
                        <div className="text-[9px] text-stone-500 pt-0.5 truncate">
                          <span className="font-bold text-stone-700">{t('Medications')}: </span>
                          {medications.filter(m => m.active).map(m => m.name).join(', ')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Signature Section */}
                  <div className="border-t-2 border-stone-200 pt-2 grid grid-cols-2 gap-6 text-[10px]">
                    <div>
                      <div className="text-stone-500 font-semibold mb-3">
                        {t('Prepared by Caregiver / Educational Team')}:
                      </div>
                      <div className="border-b border-stone-400 pb-0.5 flex justify-between text-stone-600">
                        <span>{t('Caregiver Signature')}</span>
                        <span>{t('Date')}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-stone-500 font-semibold mb-3">
                        {t('Reviewed by SLP / OT / Clinical Evaluator')}:
                      </div>
                      <div className="border-b border-stone-400 pb-0.5 flex justify-between text-stone-600">
                        <span>{t('Clinician Signature')}</span>
                        <span>{t('Credentials')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div className="space-y-6">
                {/* Clinical Header */}
                <div className="flex items-start justify-between border-b-4 border-blue-600 pb-4 gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-300 text-[10px] font-black uppercase tracking-wider">
                        {t('BeeYou Plus Clinical Analytics')}
                      </span>
                      <span className="text-xs font-bold text-stone-500">
                        {iepPeriod === '30days' ? t('30-Day Evaluation Window') : iepPeriod === '90days' ? t('90-Day Quarterly Window') : t('All-Time Evaluation Window')}
                      </span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
                      {t(focusTitle)}
                    </h1>
                    <p className="text-xs text-stone-600 font-semibold mt-0.5">
                      {t('Confidential clinical summary prepared for physicians, therapists, and educational evaluation teams.')}
                    </p>
                  </div>
                  <div className="text-right text-xs shrink-0">
                    <div className="font-black text-stone-900 text-sm">{childProfile.name || 'Child'}</div>
                    <div className="text-stone-500 font-bold">{t('Date')}: {new Date().toLocaleDateString(dateLocale)}</div>
                    <div className="text-stone-500 font-bold">{t('Recorded Days')}: {totalReportDays}</div>
                  </div>
                </div>

                {/* Executive Scorecards Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl border-2 border-stone-200 bg-emerald-50/40">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">{t('Positive Regulation')}</span>
                    <div className="text-2xl font-black text-emerald-700 mt-0.5">{posRatio}%</div>
                    <span className="text-[10px] text-stone-500 font-bold">{greatOrGood} of {totalReportDays} days regulated</span>
                  </div>

                  <div className="p-3.5 rounded-2xl border-2 border-stone-200 bg-blue-50/40">
                    <span className="text-[10px] font-black uppercase tracking-wider text-blue-800 block">{t('Sleep Restfulness')}</span>
                    <div className="text-2xl font-black text-blue-700 mt-0.5">{sleepRatio}%</div>
                    <span className="text-[10px] text-stone-500 font-bold">{wellSleep} restful nights logged</span>
                  </div>

                  <div className="p-3.5 rounded-2xl border-2 border-stone-200 bg-amber-50/40">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">{t('Schedule Mastery')}</span>
                    <div className="text-2xl font-black text-amber-700 mt-0.5">
                      {routines.length > 0 ? Math.round((completedRoutines / routines.length) * 100) : 100}%
                    </div>
                    <span className="text-[10px] text-stone-500 font-bold">{completedRoutines} of {routines.length || 1} routines done</span>
                  </div>

                  <div className="p-3.5 rounded-2xl border-2 border-stone-200 bg-rose-50/40">
                    <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 block">{t('Prescriptions')}</span>
                    <div className="text-2xl font-black text-rose-700 mt-0.5">{medications.filter(m => m.active).length}</div>
                    <span className="text-[10px] text-stone-500 font-bold">{t('Active medical treatments')}</span>
                  </div>
                </div>

                {/* Section 1: Emotional & Sensory Regulation Distribution */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-3 bg-white print-avoid-break">
                  <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5 flex items-center justify-between">
                    <span>1. {t('Sensory & Emotional State Distribution')}</span>
                    <span className="text-[10px] font-normal text-stone-400">{t('Based on daily check-ins')}</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Calm & Regulated')}</div>
                      <div className="text-lg font-black text-emerald-700">{calmDays} <span className="text-xs font-normal text-stone-500">({Math.round((calmDays / totalReportDays) * 100)}%)</span></div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('High Energy / Seeking')}</div>
                      <div className="text-lg font-black text-amber-700">{highDays} <span className="text-xs font-normal text-stone-500">({Math.round((highDays / totalReportDays) * 100)}%)</span></div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Overstimulated / Overload')}</div>
                      <div className="text-lg font-black text-rose-700">{overstimDays} <span className="text-xs font-normal text-stone-500">({Math.round((overstimDays / totalReportDays) * 100)}%)</span></div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Low Energy / Fatigued')}</div>
                      <div className="text-lg font-black text-indigo-700">{lowDays} <span className="text-xs font-normal text-stone-500">({Math.round((lowDays / totalReportDays) * 100)}%)</span></div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Identified Sensory Triggers & Behavioral Patterns */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-avoid-break">
                  <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2 bg-white">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5">
                      2. {t('Identified Sensory Triggers')}
                    </h3>
                    {Object.keys(challengeMap).length === 0 ? (
                      <p className="text-xs text-stone-500 italic py-2">{t('No persistent triggers logged during this period.')}</p>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        {Object.entries(challengeMap).slice(0, 5).map(([trigger, count]) => (
                          <div key={trigger} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-stone-50">
                            <span className="font-bold text-stone-800 capitalize">{trigger.replace(/_/g, ' ')}</span>
                            <span className="font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">{count} {t('times')}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2 bg-white">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5">
                      3. {t('Effective Calming & Coping Strategies')}
                    </h3>
                    {Object.keys(winMap).length === 0 ? (
                      <p className="text-xs text-stone-500 italic py-2">{t('Consistent progress recorded across visual schedules.')}</p>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        {Object.entries(winMap).slice(0, 5).map(([win, count]) => (
                          <div key={win} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-stone-50">
                            <span className="font-bold text-stone-800 capitalize">{win.replace(/_/g, ' ')}</span>
                            <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">{count} {t('times')}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3b: Real-Time Widget Mood Check-Ins (Daily Clinical File Logs) */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-3 bg-white print-avoid-break">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-amber-600" />
                      <span>3b. {t('Real-Time Widget Mood Check-Ins (Daily Clinical File Logs)')}</span>
                    </h3>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {t('In-Situ Self-Advocacy')}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600">
                    {t('Captured directly from the child’s mobile home screen widget, recording real-time emotional state check-ins throughout their daily routine:')}
                  </p>
                  {widgetMoodCheckins.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {widgetMoodCheckins.slice(0, 8).map((log) => (
                        <div key={log.id} className="p-2.5 rounded-xl border border-stone-200 bg-stone-50/70 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                            <div>
                              <span className="font-bold text-stone-900">{log.formattedText}</span>
                              <span className="text-[10px] text-stone-500 block">{log.date} at {log.time}</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-white border border-stone-200 text-stone-700">
                            {log.mood}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-stone-500 italic py-2">
                      {t('No home screen widget mood check-ins logged yet.')}
                    </p>
                  )}
                </div>

                {/* Section 4: Recommended IEP Accommodations Checklist */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-3 bg-white print-avoid-break">
                  <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5">
                    4. {t('Recommended School IEP & Clinical Accommodations')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-stone-700">
                    <label className="flex items-center gap-2 p-2 rounded-lg bg-stone-50/70 border border-stone-200">
                      <div className="w-4 h-4 rounded border-2 border-blue-600 flex items-center justify-center text-blue-600"><Check className="w-3 h-3 stroke-[3]" /></div>
                      <span>{t('Visual step schedule pacer with customizable countdowns')}</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded-lg bg-stone-50/70 border border-stone-200">
                      <div className="w-4 h-4 rounded border-2 border-blue-600 flex items-center justify-center text-blue-600"><Check className="w-3 h-3 stroke-[3]" /></div>
                      <span>{t('Sensory quiet space & de-escalation toolkit access')}</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded-lg bg-stone-50/70 border border-stone-200">
                      <div className="w-4 h-4 rounded border-2 border-blue-600 flex items-center justify-center text-blue-600"><Check className="w-3 h-3 stroke-[3]" /></div>
                      <span>{t('AAC Speech device availability across classroom settings')}</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded-lg bg-stone-50/70 border border-stone-200">
                      <div className="w-4 h-4 rounded border-2 border-blue-600 flex items-center justify-center text-blue-600"><Check className="w-3 h-3 stroke-[3]" /></div>
                      <span>{t('Advance notice & visual transition alerts before plan changes')}</span>
                    </label>
                  </div>
                </div>

                {/* Section 5: Communicative Autonomy & AAC Language Growth (SLP Metrics) */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-3 bg-white print-avoid-break">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700">
                      5. {t('Communicative Autonomy & AAC Language Growth (SLP Metrics)')}
                    </h3>
                    <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      {t('Speech-Language Pathology Evaluation')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Mean Length of Utterance (MLU)')}</div>
                      <div className="text-lg font-black text-teal-700">
                        {aacReportMetrics.meanLengthOfUtterance} <span className="text-[10px] font-normal text-stone-500">words/phrase</span>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Total Utterances Spoken')}</div>
                      <div className="text-lg font-black text-indigo-700">
                        {aacReportMetrics.totalUtterancesSpoken}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Active Vocabulary')}</div>
                      <div className="text-lg font-black text-amber-700">
                        {aacReportMetrics.distinctWordsCount} <span className="text-[10px] font-normal text-stone-500">distinct words</span>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Vocabulary Diversity')}</div>
                      <div className="text-lg font-black text-purple-700">
                        {aacReportMetrics.vocabularyDiversityPercent}% <span className="text-[10px] font-normal text-stone-500">TTR</span>
                      </div>
                    </div>
                  </div>

                  {/* Communicative Intent Distribution */}
                  <div className="pt-1">
                    <div className="text-[11px] font-black uppercase text-stone-600 tracking-wider mb-1.5">
                      {t('Communicative Function Distribution (Intent Diversity)')}:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px]">
                      <div className="p-2 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-between">
                        <span className="font-bold text-teal-900">{t('Requests')}</span>
                        <span className="font-black text-teal-700">{aacReportMetrics.intentBreakdown.requestsPercent}%</span>
                      </div>
                      <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-between">
                        <span className="font-bold text-blue-900">{t('Questions')}</span>
                        <span className="font-black text-blue-700">{aacReportMetrics.intentBreakdown.questionsPercent}%</span>
                      </div>
                      <div className="p-2 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-between">
                        <span className="font-bold text-purple-900">{t('Social')}</span>
                        <span className="font-black text-purple-700">{aacReportMetrics.intentBreakdown.socialPercent}%</span>
                      </div>
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between">
                        <span className="font-bold text-amber-900">{t('Comments')}</span>
                        <span className="font-black text-amber-700">{aacReportMetrics.intentBreakdown.commentsPercent}%</span>
                      </div>
                      <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between col-span-2 sm:col-span-1">
                        <span className="font-bold text-rose-900">{t('Refusals')}</span>
                        <span className="font-black text-rose-700">{aacReportMetrics.intentBreakdown.refusalsPercent}%</span>
                      </div>
                    </div>
                  </div>

                  {/* High Frequency Phrases */}
                  {aacReportMetrics.topPhrases.length > 0 && (
                    <div className="pt-1 text-xs">
                      <span className="font-bold text-stone-600">{t('Representative High-Frequency Expressions')}: </span>
                      <span className="font-medium text-stone-800">
                        {aacReportMetrics.topPhrases.map(p => `"${p.text}" (${p.count}×)`).join(', ')}
                      </span>
                    </div>
                  )}

                  {/* IEP Goals Benchmarks Summary */}
                  <div className="pt-2 border-t border-stone-100">
                    <div className="text-[11px] font-black uppercase text-stone-600 tracking-wider mb-1.5 flex items-center justify-between">
                      <span>{t('Speech-Language IEP Annual Goal Criteria & Mastery')}:</span>
                      <span className="text-[9.5px] font-bold text-stone-400">{t('IDEA Part B Clinical Format')}</span>
                    </div>
                    <div className="space-y-1.5">
                      {aacReportGoals.map((goal) => (
                        <div key={goal.id} className="p-2 rounded-lg bg-stone-50 border border-stone-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-stone-900">{t(goal.title)}: </span>
                            <span className="text-stone-600">{t(goal.clinicalObjective)}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                            <span className="font-bold text-stone-700">
                              {goal.currentValue} / {goal.targetValue} {goal.unit}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                              goal.status === 'mastered'
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : goal.status === 'emerging'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-stone-200 text-stone-700 border border-stone-300'
                            }`}>
                              {goal.status === 'mastered' ? t('Mastered') : goal.status === 'emerging' ? t('Emerging') : t('Developing')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section 6: Community Outings & Life Adventures (OT / CBI Metric) */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-3 bg-white print-avoid-break">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700">
                      6. {t('Community Independence & Life Adventures (OT / CBI Metric)')}
                    </h3>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                      {t('Community-Based Instruction (CBI)')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Outings Practiced')}</div>
                      <div className="text-lg font-black text-purple-700">
                        {(adventures || []).filter(a => (a.completedCount || 0) > 0 || (a.steps && a.steps.some(s => s.completed))).length} / {(adventures || []).length}
                      </div>
                      <span className="text-[10px] text-stone-500 font-bold">{t('life scenarios')}</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Total Outings Completed')}</div>
                      <div className="text-lg font-black text-emerald-700">
                        {(adventures || []).reduce((sum, a) => sum + (a.completedCount || 0), 0)}
                      </div>
                      <span className="text-[10px] text-stone-500 font-bold">{t('successful visits')}</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Step Independence')}</div>
                      <div className="text-lg font-black text-blue-700">
                        {(() => {
                          const allSteps = (adventures || []).flatMap(a => a.steps || []);
                          const doneSteps = allSteps.filter(s => s.completed).length;
                          return allSteps.length > 0 ? `${Math.round((doneSteps / allSteps.length) * 100)}%` : '100%';
                        })()}
                      </div>
                      <span className="text-[10px] text-stone-500 font-bold">{t('steps navigated independently')}</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Sensory Adaptations')}</div>
                      <div className="text-lg font-black text-amber-700">
                        {(adventures || []).filter(a => a.sensoryGuide || a.sensoryPreview).length}
                      </div>
                      <span className="text-[10px] text-stone-500 font-bold">{t('environmental preps')}</span>
                    </div>
                  </div>

                  {/* Outing Scenarios Detail Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1 text-xs">
                    {(adventures || []).slice(0, 6).map((adv) => {
                      const isMastered = (adv.completedCount || 0) > 0;
                      return (
                        <div key={adv.id} className="p-2 rounded-lg bg-stone-50 border border-stone-200 flex items-center justify-between">
                          <span className="font-bold text-stone-800 truncate">{t(adv.title)}</span>
                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                            isMastered ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
                          }`}>
                            {isMastered ? `${adv.completedCount}× done` : t('Practicing')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Section 7: Sensory Coping Toolkit & De-Escalation Utilization */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-3 bg-white print-avoid-break">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700">
                      7. {t('Sensory Coping Toolkit & De-Escalation Utilization (OT Review)')}
                    </h3>
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      {t('Self-Regulation Strategies')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <span className="font-bold text-stone-700 block">{t('Deep Pressure Lap Pad')}</span>
                      <span className="text-[10px] text-stone-500 block">{t('Proprioceptive calming')}</span>
                      <span className="text-xs font-black text-emerald-700 mt-1 block">{t('High Efficacy')}</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <span className="font-bold text-stone-700 block">{t('Sensory Retreat Pod')}</span>
                      <span className="text-[10px] text-stone-500 block">{t('Sensory reduction')}</span>
                      <span className="text-xs font-black text-emerald-700 mt-1 block">{t('De-escalation')}</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <span className="font-bold text-stone-700 block">{t('Silicone Chewelry')}</span>
                      <span className="text-[10px] text-stone-500 block">{t('Oral-motor regulation')}</span>
                      <span className="text-xs font-black text-emerald-700 mt-1 block">{t('Anxiety relief')}</span>
                    </div>

                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <span className="font-bold text-stone-700 block">{t('Visual Breath Pacer')}</span>
                      <span className="text-[10px] text-stone-500 block">{t('Parasympathetic reset')}</span>
                      <span className="text-xs font-black text-emerald-700 mt-1 block">{t('Transition support')}</span>
                    </div>
                  </div>
                </div>

                {/* Section 8: Clinician, Therapist & Caregiver Attestation & Signatures */}
                <div className="rounded-2xl border-2 border-dashed border-stone-300 p-4 space-y-4 text-xs bg-stone-50/50 print-avoid-break">
                  <div className="font-bold text-stone-700">
                    {t('Clinician, Therapist & Evaluation Team Notes & Attestations:')}
                  </div>
                  <div className="h-10 border-b border-stone-300" />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 font-bold text-stone-700">
                    <div>
                      <span>{t('Speech-Language Pathologist:')}</span>
                      <div className="mt-3 border-b border-stone-400" />
                    </div>
                    <div>
                      <span>{t('Occupational Therapist / Educator:')}</span>
                      <div className="mt-3 border-b border-stone-400" />
                    </div>
                    <div>
                      <span>{t('Parent / Legal Guardian:')}</span>
                      <div className="mt-3 border-b border-stone-400" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Subtle Watermark Logo on Lower Right */}
          <div 
            aria-hidden="true" 
            className="absolute bottom-3 right-4 sm:bottom-4 sm:right-6 flex items-center gap-1.5 opacity-30 select-none pointer-events-none print:opacity-35"
          >
            <img 
              src="/logo.png" 
              alt="BeeYou" 
              className="h-6 sm:h-7.5 w-auto object-contain" 
            />
          </div>
        </div>
      </main>

      {/* Toast Notification (hidden on physical print) */}
      {savedFeedback && (
        <div className="no-print fixed bottom-6 left-1/2 -translate-x-1/2 z-[250] px-4 py-2.5 rounded-2xl bg-stone-900/95 text-white text-xs font-bold shadow-xl border border-white/10 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{savedFeedback}</span>
        </div>
      )}

      {/* Routine Icon Picker Modal (hidden on physical print) */}
      {iconPickerTarget && (
        <div
          className="no-print fixed inset-0 z-[260] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setIconPickerTarget(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-lg p-5 flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-stone-900">
                    {iconPickerTarget.type === 'header' ? t('Choose Mascot Header Icon') : t('Choose Step Icon')}
                  </h3>
                  <p className="text-[11px] text-stone-500 font-medium">
                    {t('Select an illustrated routine sticker or enter any custom emoji')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIconPickerTarget(null)}
                className="w-8 h-8 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center cursor-pointer transition-colors"
                aria-label={t('Close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category filter pills */}
            <div className="flex items-center gap-1 overflow-x-auto py-2.5 scrollbar-none">
              {(['all', 'hygiene', 'meals', 'school', 'sensory', 'home'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setIconFilterCategory(cat);
                    playChime('tap');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
                    iconFilterCategory === cat
                      ? 'bg-amber-500 text-white shadow-2xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {t(cat === 'all' ? 'All Icons' : cat)}
                </button>
              ))}
            </div>

            {/* Grid of icons */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5 overflow-y-auto p-1 flex-1 max-h-[320px] scrollbar-thin">
              {filteredIcons.map((ic) => (
                <button
                  key={ic.id}
                  type="button"
                  onClick={() => handleSelectIcon(ic.emoji)}
                  className="p-2 rounded-2xl border border-stone-200 hover:border-amber-400 bg-stone-50/60 hover:bg-amber-50/60 flex flex-col items-center justify-center gap-1 group cursor-pointer transition-all active:scale-95"
                  title={ic.label}
                  aria-label={ic.label}
                >
                  <div className="w-10 h-10 flex items-center justify-center">
                    <RoutineStickerIcon
                      emoji={ic.emoji}
                      title={ic.label}
                      size={36}
                      className="w-9 h-9 object-contain group-hover:scale-110 transition-transform"
                    />
                  </div>
                  <span className="text-[9.5px] font-bold text-stone-600 group-hover:text-amber-950 truncate max-w-full block">
                    {ic.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Custom Emoji Input */}
            <div className="pt-3 border-t border-stone-100 mt-2 flex items-center gap-2">
              <input
                type="text"
                value={customEmojiInput}
                onChange={(e) => setCustomEmojiInput(e.target.value)}
                placeholder={t('Or type any custom emoji (e.g. 🎒, 🥪, 🐶)')}
                className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs text-stone-800 outline-none focus:ring-2 focus:ring-amber-400 bg-stone-50"
              />
              <button
                type="button"
                disabled={!customEmojiInput.trim()}
                onClick={() => {
                  if (customEmojiInput.trim()) {
                    handleSelectIcon(customEmojiInput.trim());
                    setCustomEmojiInput('');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-black text-xs cursor-pointer shadow-xs active:scale-95 transition-all"
              >
                {t('Apply')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
