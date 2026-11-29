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
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Save,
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
import { useModalBackHandler } from '../services/modalBackHandler';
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
      { id: 'a-5', title: 'Free Creative Play', emoji: 'puzzle', durationMin: 30, instruction: 'Play with favorite special interest toys.' },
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
  { id: 'feather', emoji: 'calm', label: 'Feather Soft', category: 'sensory' },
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

export interface EditableFirstThenCard {
  id: string;
  badge: string;
  title: string;
  emoji: string;
  instruction: string;
  durationMin: string | number;
  rewardBadgeText: string;
}

export interface EditableFirstThenState {
  eyebrow: string;
  title: string;
  subtitle: string;
  footerTip: string;
  firstCard: EditableFirstThenCard;
  thenCard: EditableFirstThenCard;
  nextCard: EditableFirstThenCard;
}

export const FIRST_THEN_PRESETS: {
  id: string;
  label: string;
  badge: string;
  first: Partial<EditableFirstThenCard>;
  then: Partial<EditableFirstThenCard>;
  next?: Partial<EditableFirstThenCard>;
}[] = [
  {
    id: 'homework-gaming',
    label: 'Homework & Screen Time',
    badge: 'Focus & Game',
    first: {
      badge: '1. FIRST',
      title: 'Homework & Study',
      emoji: 'pencil',
      instruction: 'Complete 1 reading page and math worksheet',
      durationMin: 20,
    },
    then: {
      badge: '2. THEN',
      title: 'Tablet & Video Games',
      emoji: 'gamepad',
      instruction: 'Enjoy favorite games or watching shows',
      durationMin: 30,
      rewardBadgeText: 'Reward / Free Play!',
    },
    next: {
      badge: '3. CELEBRATE',
      title: 'Family High-Five',
      emoji: 'celebrate',
      instruction: 'Share your high score with family',
      durationMin: 5,
      rewardBadgeText: 'Great Perseverance!',
    }
  },
  {
    id: 'morning-teeth-cartoon',
    label: 'Morning Routine & Cartoon',
    badge: 'Morning Win',
    first: {
      badge: '1. FIRST',
      title: 'Brush Teeth & Dress',
      emoji: 'toothbrush',
      instruction: 'Brush 2 minutes and put on comfy clothes',
      durationMin: 10,
    },
    then: {
      badge: '2. THEN',
      title: 'Morning Show & Cereal',
      emoji: 'tv',
      instruction: 'Watch favorite morning cartoon episode',
      durationMin: 20,
      rewardBadgeText: 'Fun Morning Break!',
    },
    next: {
      badge: '3. READY',
      title: 'Pack School Bag',
      emoji: 'backpack',
      instruction: 'Grab water bottle and lunchbox',
      durationMin: 5,
      rewardBadgeText: 'Ready for School!',
    }
  },
  {
    id: 'sensory-reset-park',
    label: 'Calm Breathing & Playground',
    badge: 'Sensory Reset',
    first: {
      badge: '1. FIRST',
      title: 'Sensory Calm Reset',
      emoji: 'calm',
      instruction: 'Take 4 slow belly breaths with squishy toy',
      durationMin: 5,
    },
    then: {
      badge: '2. THEN',
      title: 'Trip to the Park',
      emoji: 'tree',
      instruction: 'Swing, slide, and run outside on the grass',
      durationMin: 45,
      rewardBadgeText: 'Outdoor Adventure!',
    },
    next: {
      badge: '3. RECHARGE',
      title: 'Cool Water & Fruit',
      emoji: 'apple',
      instruction: 'Hydrate and enjoy a healthy snack',
      durationMin: 10,
      rewardBadgeText: 'Rest & Refresh!',
    }
  },
  {
    id: 'dinner-veggies-dessert',
    label: 'Dinner Veggies & Dessert',
    badge: 'Mealtime',
    first: {
      badge: '1. FIRST',
      title: 'Eat Dinner & Greens',
      emoji: 'apple',
      instruction: 'Take 4 brave bites of dinner and sip water',
      durationMin: 20,
    },
    then: {
      badge: '2. THEN',
      title: 'Warm Cookie & Milk',
      emoji: 'cookie',
      instruction: 'Enjoy a special sweet treat at the table',
      durationMin: 10,
      rewardBadgeText: 'Delicious Reward!',
    },
    next: {
      badge: '3. CLEAN UP',
      title: 'Dish to Sink',
      emoji: 'soap',
      instruction: 'Carry plate carefully to kitchen counter',
      durationMin: 3,
      rewardBadgeText: 'Super Helper!',
    }
  },
  {
    id: 'bedtime-pyjamas-story',
    label: 'Pyjamas & Bedtime Stories',
    badge: 'Night Sleep',
    first: {
      badge: '1. FIRST',
      title: 'Put on Pyjamas & Tidy',
      emoji: 'shirt',
      instruction: 'Put toys in basket and change into soft pajamas',
      durationMin: 10,
    },
    then: {
      badge: '2. THEN',
      title: 'Two Bedtime Stories',
      emoji: 'book',
      instruction: 'Snuggle up and read 2 favorite storybooks',
      durationMin: 15,
      rewardBadgeText: 'Cozy Storytime!',
    },
    next: {
      badge: '3. SLEEP',
      title: 'Dim Nightlight & Rest',
      emoji: 'moon',
      instruction: 'Turn on calm white noise and sleep soundly',
      durationMin: 480,
      rewardBadgeText: 'Sweet Dreams!',
    }
  },
  {
    id: 'doctor-dentist-sticker',
    label: 'Clinic Visit & Toy / Sticker',
    badge: 'Care Visit',
    first: {
      badge: '1. FIRST',
      title: 'Gentle Clinic Checkup',
      emoji: 'heart',
      instruction: 'Hold caregiver hand and let doctor listen',
      durationMin: 15,
    },
    then: {
      badge: '2. THEN',
      title: 'Prize Box & Ice Pop',
      emoji: 'award',
      instruction: 'Pick a shiny sticker and cool fruit ice pop',
      durationMin: 15,
      rewardBadgeText: 'Super Brave Reward!',
    },
    next: {
      badge: '3. CELEBRATE',
      title: 'Playground Fun',
      emoji: 'celebrate',
      instruction: 'Stop by favorite swing set on way home',
      durationMin: 20,
      rewardBadgeText: 'Celebration Trip!',
    }
  },
];

// ============================================================================
// FULLY-EDITABLE PRINTABLE AAC BOARD TYPES & CLINICAL PRESETS
// ============================================================================
export interface EditableAacTile {
  id: string;
  label: string;
  image?: string;
  emoji?: string;
  colorType: 'subject' | 'verb' | 'adjective' | 'social' | 'emergency' | 'object';
  partOfSpeech?: string;
}

export interface EditableAacState {
  eyebrow: string;
  title: string;
  subtitle: string;
  footerTip: string;
  sentenceStarters: { id: string; label: string; color: string }[];
  tiles: EditableAacTile[];
}

export const AAC_PRESETS: {
  id: string;
  label: string;
  badge: string;
  state: EditableAacState;
}[] = [
  {
    id: 'core-starter',
    label: 'High-Frequency Core Board (Clinical)',
    badge: 'Core 24',
    state: {
      eyebrow: "Primary Profile's Printable AAC Communication Book",
      title: 'Core Communication Board',
      subtitle: 'Point to any symbol below to communicate words and build sentences anywhere.',
      footerTip: 'Tip: Model words by pointing while speaking aloud ("Aided Language Stimulation"). Laminate for daily use!',
      sentenceStarters: [
        { id: 's1', label: 'I want', color: 'border-emerald-400 bg-emerald-50 text-emerald-950' },
        { id: 's2', label: 'I feel', color: 'border-sky-400 bg-sky-50 text-sky-950' },
        { id: 's3', label: 'Help please', color: 'border-rose-400 bg-rose-50 text-rose-950' },
        { id: 's4', label: 'All done', color: 'border-amber-400 bg-amber-50 text-amber-950' },
      ],
      tiles: [
        { id: 't1', label: 'I', emoji: 'child', colorType: 'subject', partOfSpeech: 'PRONOUN' },
        { id: 't2', label: 'You', emoji: 'people', colorType: 'subject', partOfSpeech: 'PRONOUN' },
        { id: 't3', label: 'We', emoji: 'family', colorType: 'subject', partOfSpeech: 'PRONOUN' },
        { id: 't4', label: 'My', emoji: 'book', colorType: 'subject', partOfSpeech: 'PRONOUN' },
        { id: 't5', label: 'Want', emoji: 'star', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't6', label: 'Need', emoji: 'heart', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't7', label: 'Like', emoji: 'star', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't8', label: 'Go', emoji: 'rocket', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't9', label: 'See', emoji: 'eye', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't10', label: 'Feel', emoji: 'heart', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't11', label: 'Eat', emoji: 'apple', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't12', label: 'Drink', emoji: 'juice', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't13', label: 'More', emoji: 'plus', colorType: 'adjective', partOfSpeech: 'MODIFIER' },
        { id: 't14', label: 'Stop', emoji: 'alert', colorType: 'emergency', partOfSpeech: 'DIRECTIVE' },
        { id: 't15', label: 'Help', emoji: 'shield', colorType: 'emergency', partOfSpeech: 'DIRECTIVE' },
        { id: 't16', label: 'Yes', emoji: 'check', colorType: 'social', partOfSpeech: 'SOCIAL' },
        { id: 't17', label: 'No', emoji: 'cross', colorType: 'social', partOfSpeech: 'SOCIAL' },
        { id: 't18', label: 'Bathroom', emoji: 'droplet', colorType: 'object', partOfSpeech: 'NOUN' },
        { id: 't19', label: 'All Done', emoji: 'flag', colorType: 'social', partOfSpeech: 'SOCIAL' },
        { id: 't20', label: 'Play', emoji: 'gamepad', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't21', label: 'Wait', emoji: 'clock', colorType: 'verb', partOfSpeech: 'VERB' },
        { id: 't22', label: 'Quiet', emoji: 'headphones', colorType: 'adjective', partOfSpeech: 'MODIFIER' },
        { id: 't23', label: 'Break', emoji: 'calm', colorType: 'adjective', partOfSpeech: 'MODIFIER' },
        { id: 't24', label: 'Love You', emoji: 'heart', colorType: 'social', partOfSpeech: 'SOCIAL' },
      ],
    },
  },
  {
    id: 'mealtime-eating',
    label: 'Daily Needs & Mealtime (Snacks & Food)',
    badge: 'Meals',
    state: {
      eyebrow: "Child's Visual Mealtime Communication",
      title: 'Food, Drinks & Snack Board',
      subtitle: 'Express hunger, thirst, food preferences, and portion requests at the table.',
      footerTip: 'Tip: Keep at the dining table so the child can request second helpings independently.',
      sentenceStarters: [
        { id: 'ms1', label: 'I am hungry', color: 'border-amber-400 bg-amber-50 text-amber-950' },
        { id: 'ms2', label: 'I am thirsty', color: 'border-sky-400 bg-sky-50 text-sky-950' },
        { id: 'ms3', label: 'More please', color: 'border-emerald-400 bg-emerald-50 text-emerald-950' },
        { id: 'ms4', label: 'All full / done', color: 'border-rose-400 bg-rose-50 text-rose-950' },
      ],
      tiles: [
        { id: 'mt1', label: 'Water', emoji: 'water', colorType: 'object', partOfSpeech: 'DRINK' },
        { id: 'mt2', label: 'Milk', emoji: 'milk', colorType: 'object', partOfSpeech: 'DRINK' },
        { id: 'mt3', label: 'Juice', emoji: 'juice', colorType: 'object', partOfSpeech: 'DRINK' },
        { id: 'mt4', label: 'Warm Food', emoji: 'soup', colorType: 'object', partOfSpeech: 'FOOD' },
        { id: 'mt5', label: 'Fruit', emoji: 'apple', colorType: 'object', partOfSpeech: 'FOOD' },
        { id: 'mt6', label: 'Vegetables', emoji: 'carrot', colorType: 'object', partOfSpeech: 'FOOD' },
        { id: 'mt7', label: 'Snack', emoji: 'cookie', colorType: 'object', partOfSpeech: 'FOOD' },
        { id: 'mt8', label: 'Bread', emoji: 'sandwich', colorType: 'object', partOfSpeech: 'FOOD' },
        { id: 'mt9', label: 'Spoon', emoji: 'utensils', colorType: 'object', partOfSpeech: 'UTENSIL' },
        { id: 'mt10', label: 'Fork', emoji: 'utensils', colorType: 'object', partOfSpeech: 'UTENSIL' },
        { id: 'mt11', label: 'Cup', emoji: 'cup', colorType: 'object', partOfSpeech: 'UTENSIL' },
        { id: 'mt12', label: 'Napkin', emoji: 'towel', colorType: 'object', partOfSpeech: 'UTENSIL' },
        { id: 'mt13', label: 'Yummy', emoji: 'smile', colorType: 'adjective', partOfSpeech: 'TASTE' },
        { id: 'mt14', label: 'Too Hot', emoji: 'fire', colorType: 'adjective', partOfSpeech: 'TEMP' },
        { id: 'mt15', label: 'Too Cold', emoji: 'ice', colorType: 'adjective', partOfSpeech: 'TEMP' },
        { id: 'mt16', label: "Don't Like", emoji: 'cross', colorType: 'social', partOfSpeech: 'PREF' },
        { id: 'mt17', label: 'Open', emoji: 'key', colorType: 'verb', partOfSpeech: 'ACTION' },
        { id: 'mt18', label: 'Cut up', emoji: 'scissors', colorType: 'verb', partOfSpeech: 'ACTION' },
        { id: 'mt19', label: 'Wipe hands', emoji: 'soap', colorType: 'verb', partOfSpeech: 'ACTION' },
        { id: 'mt20', label: 'All done', emoji: 'check', colorType: 'social', partOfSpeech: 'SOCIAL' },
      ],
    },
  },
  {
    id: 'feelings-sensory',
    label: 'Feelings & Sensory Regulation',
    badge: 'Sensory',
    state: {
      eyebrow: 'Sensory & Emotional Self-Advocacy',
      title: 'Feelings & Body Check-In Board',
      subtitle: 'Identify inner physical sensations, emotions, and pick calming regulation tools.',
      footerTip: 'Tip: Validate feelings immediately: "I see you pointed to Overwhelmed, let\'s take a quiet break."',
      sentenceStarters: [
        { id: 'fs1', label: 'I feel...', color: 'border-sky-400 bg-sky-50 text-sky-950' },
        { id: 'fs2', label: 'My body is...', color: 'border-purple-400 bg-purple-50 text-purple-950' },
        { id: 'fs3', label: 'I need a break', color: 'border-amber-400 bg-amber-50 text-amber-950' },
        { id: 'fs4', label: 'Please help me', color: 'border-rose-400 bg-rose-50 text-rose-950' },
      ],
      tiles: [
        { id: 'ft1', label: 'Happy', emoji: 'smile', colorType: 'social', partOfSpeech: 'EMOTION' },
        { id: 'ft2', label: 'Calm', emoji: 'calm', colorType: 'social', partOfSpeech: 'EMOTION' },
        { id: 'ft3', label: 'Sad', emoji: 'cloud-rain', colorType: 'social', partOfSpeech: 'EMOTION' },
        { id: 'ft4', label: 'Mad / Angry', emoji: 'fire', colorType: 'emergency', partOfSpeech: 'EMOTION' },
        { id: 'ft5', label: 'Scared / Worried', emoji: 'alert', colorType: 'social', partOfSpeech: 'EMOTION' },
        { id: 'ft6', label: 'Tired', emoji: 'moon', colorType: 'adjective', partOfSpeech: 'BODY' },
        { id: 'ft7', label: 'Hurt / Pain', emoji: 'heart', colorType: 'emergency', partOfSpeech: 'BODY' },
        { id: 'ft8', label: 'Overwhelmed', emoji: 'zap', colorType: 'emergency', partOfSpeech: 'SENSORY' },
        { id: 'ft9', label: 'Too Loud', emoji: 'volume-x', colorType: 'adjective', partOfSpeech: 'SENSORY' },
        { id: 'ft10', label: 'Too Bright', emoji: 'sun', colorType: 'adjective', partOfSpeech: 'SENSORY' },
        { id: 'ft11', label: 'Headphones', emoji: 'headphones', colorType: 'object', partOfSpeech: 'TOOL' },
        { id: 'ft12', label: 'Deep Breath', emoji: 'wind', colorType: 'verb', partOfSpeech: 'ACTION' },
        { id: 'ft13', label: 'Squishy Toy', emoji: 'heart', colorType: 'object', partOfSpeech: 'TOOL' },
        { id: 'ft14', label: 'Weighted Blanket', emoji: 'heart', colorType: 'object', partOfSpeech: 'TOOL' },
        { id: 'ft15', label: 'Quiet Corner', emoji: 'home', colorType: 'object', partOfSpeech: 'PLACE' },
        { id: 'ft16', label: 'Hug', emoji: 'heart', colorType: 'verb', partOfSpeech: 'ACTION' },
      ],
    },
  },
  {
    id: 'school-classroom',
    label: 'School & Classroom Communication',
    badge: 'Classroom',
    state: {
      eyebrow: 'School Day Independence & Participation',
      title: 'Classroom Visual Communication Board',
      subtitle: 'Ask questions, participate in circle time, and request assistance with schoolwork.',
      footerTip: 'Tip: Laminate and tape directly to student desk or insert in their communication binder.',
      sentenceStarters: [
        { id: 'ss1', label: 'Teacher please', color: 'border-blue-400 bg-blue-50 text-blue-950' },
        { id: 'ss2', label: 'I know the answer', color: 'border-emerald-400 bg-emerald-50 text-emerald-950' },
        { id: 'ss3', label: 'Need help with work', color: 'border-rose-400 bg-rose-50 text-rose-950' },
        { id: 'ss4', label: 'May I go to bathroom', color: 'border-amber-400 bg-amber-50 text-amber-950' },
      ],
      tiles: [
        { id: 'st1', label: 'Teacher', emoji: 'people', colorType: 'subject', partOfSpeech: 'PEOPLE' },
        { id: 'st2', label: 'Friend', emoji: 'child', colorType: 'subject', partOfSpeech: 'PEOPLE' },
        { id: 'st3', label: 'Book', emoji: 'book', colorType: 'object', partOfSpeech: 'SUPPLY' },
        { id: 'st4', label: 'Pencil', emoji: 'pencil', colorType: 'object', partOfSpeech: 'SUPPLY' },
        { id: 'st5', label: 'Scissors', emoji: 'scissors', colorType: 'object', partOfSpeech: 'SUPPLY' },
        { id: 'st6', label: 'Color / Draw', emoji: 'brush', colorType: 'verb', partOfSpeech: 'ACTION' },
        { id: 'st7', label: 'Listen', emoji: 'headphones', colorType: 'verb', partOfSpeech: 'ACTION' },
        { id: 'st8', label: 'Bathroom', emoji: 'droplet', colorType: 'object', partOfSpeech: 'PLACE' },
        { id: 'st9', label: 'Recess', emoji: 'tree', colorType: 'object', partOfSpeech: 'ACTIVITY' },
        { id: 'st10', label: 'Backpack', emoji: 'backpack', colorType: 'object', partOfSpeech: 'SUPPLY' },
        { id: 'st11', label: 'Tablet / Computer', emoji: 'laptop', colorType: 'object', partOfSpeech: 'SUPPLY' },
        { id: 'st12', label: 'Circle Time', emoji: 'users', colorType: 'object', partOfSpeech: 'ACTIVITY' },
        { id: 'st13', label: 'Raise Hand', emoji: 'hand', colorType: 'verb', partOfSpeech: 'ACTION' },
        { id: 'st14', label: 'Finished Work', emoji: 'check', colorType: 'social', partOfSpeech: 'SOCIAL' },
        { id: 'st15', label: 'More Time', emoji: 'clock', colorType: 'adjective', partOfSpeech: 'MODIFIER' },
        { id: 'st16', label: 'Line Up', emoji: 'arrow-right', colorType: 'verb', partOfSpeech: 'ACTION' },
      ],
    },
  },
  {
    id: 'safety-urgent',
    label: 'Health, Safety & Urgent Help',
    badge: 'Urgent',
    state: {
      eyebrow: 'Emergency & Clinical Safety Communication',
      title: 'Urgent Care & Safety Board',
      subtitle: 'Critical safety phrases, body locations, and immediate emergency alerts.',
      footerTip: 'Tip: Hang near entryways or keep in first aid kits for rapid access during emergencies.',
      sentenceStarters: [
        { id: 'us1', label: 'EMERGENCY HELP', color: 'border-rose-500 bg-rose-100 text-rose-950 font-black' },
        { id: 'us2', label: 'I am hurt here', color: 'border-rose-400 bg-rose-50 text-rose-950' },
        { id: 'us3', label: 'Need adult / doctor', color: 'border-amber-400 bg-amber-50 text-amber-950' },
        { id: 'us4', label: 'I am safe now', color: 'border-emerald-400 bg-emerald-50 text-emerald-950' },
      ],
      tiles: [
        { id: 'ut1', label: 'Help!', emoji: 'alert', colorType: 'emergency', partOfSpeech: 'URGENT' },
        { id: 'ut2', label: 'Pain / Hurt', emoji: 'heart', colorType: 'emergency', partOfSpeech: 'URGENT' },
        { id: 'ut3', label: 'Doctor', emoji: 'hospital', colorType: 'subject', partOfSpeech: 'PERSON' },
        { id: 'ut4', label: 'Medicine', emoji: 'pill', colorType: 'object', partOfSpeech: 'CARE' },
        { id: 'ut5', label: 'Bandage', emoji: 'shield', colorType: 'object', partOfSpeech: 'CARE' },
        { id: 'ut6', label: 'Tummy', emoji: 'child', colorType: 'object', partOfSpeech: 'BODY' },
        { id: 'ut7', label: 'Head', emoji: 'child', colorType: 'object', partOfSpeech: 'BODY' },
        { id: 'ut8', label: 'Arm / Leg', emoji: 'child', colorType: 'object', partOfSpeech: 'BODY' },
        { id: 'ut9', label: 'Dizzy / Sick', emoji: 'cloud-rain', colorType: 'emergency', partOfSpeech: 'STATE' },
        { id: 'ut10', label: 'Hot / Fever', emoji: 'fire', colorType: 'emergency', partOfSpeech: 'STATE' },
        { id: 'ut11', label: 'Call Mom', emoji: 'phone', colorType: 'verb', partOfSpeech: 'ACTION' },
        { id: 'ut12', label: 'Call Dad', emoji: 'phone', colorType: 'verb', partOfSpeech: 'ACTION' },
      ],
    },
  },
];

// ============================================================================
// FULLY-EDITABLE DOCTOR / IEP REPORT TYPES & CLINICAL PRESETS
// ============================================================================
export interface EditableIepScorecard {
  id: string;
  label: string;
  value: string;
  subtext: string;
  theme: 'emerald' | 'blue' | 'amber' | 'rose' | 'purple';
}

export interface EditableIepAccommodation {
  id: string;
  text: string;
  category?: string;
  checked: boolean;
}

export interface EditableIepState {
  eyebrowBadge: string;
  windowTag: string;
  title: string;
  subtitle: string;
  childName: string;
  reportDate: string;
  loggedDays: string | number;
  scorecards: EditableIepScorecard[];
  calmCount: string;
  highCount: string;
  overstimCount: string;
  lowCount: string;
  sensoryTriggersText: string;
  copingStrategiesText: string;
  widgetMoodNotes: string;
  accommodations: EditableIepAccommodation[];
  speechGoalText: string;
  executiveFunctionNotes: string;
  caregiverSigner: string;
  caregiverTitle: string;
  clinicianSigner: string;
  clinicianCredentials: string;
}

export const IEP_REPORT_PRESETS: {
  id: string;
  label: string;
  badge: string;
  state: Partial<EditableIepState>;
}[] = [
  {
    id: 'annual-iep',
    label: 'School IEP & Special Ed Annual Review',
    badge: 'School IEP',
    state: {
      eyebrowBadge: 'BEEYOU CLINICAL IEP REVIEW',
      windowTag: 'Annual Academic Evaluation Window',
      title: 'School IEP & Special Education Progress Report',
      subtitle: 'Comprehensive evidence-based developmental profile prepared for IEP meetings, teachers, and school psychologists.',
      sensoryTriggersText: 'Auditory overload from school fire drill alarms, unexpected class schedule switches, fluorescent lighting flicker, open cafeteria noise.',
      copingStrategiesText: 'Noise-canceling ear defenders, visual timer warning before transitions, 5-minute sensory break passes, chewy necklace fidget.',
      widgetMoodNotes: 'Active home-screen self-advocacy check-ins logged daily during homework and morning prep.',
      speechGoalText: 'Expands expressive language utterances from 2-word requests to 4-word spontaneous descriptive sentences using AAC.',
      executiveFunctionNotes: 'Demonstrates 85% routine mastery with visual step pacer checklists; benefits from visual countdowns.',
      caregiverSigner: 'Parent / Primary Caregiver',
      caregiverTitle: 'Legal Guardian',
      clinicianSigner: 'Special Education Case Manager',
      clinicianCredentials: 'M.Ed., BCBA / SpEd Specialist',
    },
  },
  {
    id: 'pediatrician-neuro',
    label: 'Pediatric Clinical & Neurodevelopmental Review',
    badge: 'Pediatric',
    state: {
      eyebrowBadge: 'PEDIATRIC CLINICAL BRIEF',
      windowTag: 'Quarterly Physician Follow-Up',
      title: 'Pediatric Neurodevelopmental Clinical Summary',
      subtitle: 'Physician briefing on sleep patterns, medication efficacy, sensory thresholds, and behavioral health indicators.',
      sensoryTriggersText: 'Sensory tactile defensiveness with tight clothing seams, sleep onset delay without weighted blanket, noise sensitivity in crowded clinics.',
      copingStrategiesText: 'Consistent 8:00 PM sleep wind-down routine, ambient rain white noise, slow paced diaphragmatic breathing with visual guide.',
      widgetMoodNotes: 'Caregiver and child recorded calm regulation over 78% of tracked evenings.',
      speechGoalText: 'Functional verbal and multimodal communication established across core functional needs (eat, drink, pain, stop).',
      executiveFunctionNotes: 'Medication administration tracked with 96% adherence using scheduled reminder check-offs.',
      caregiverSigner: 'Primary Caregiver',
      caregiverTitle: 'Parent Advocate',
      clinicianSigner: 'Attending Pediatrician',
      clinicianCredentials: 'MD, FAAP Neurodevelopmental Pediatrics',
    },
  },
  {
    id: 'slp-aac',
    label: 'Speech-Language Pathology (SLP) & AAC Evaluation',
    badge: 'Speech & AAC',
    state: {
      eyebrowBadge: 'SPEECH & LANGUAGE CLINICAL SUMMARY',
      windowTag: 'SLP Trimester Progress Assessment',
      title: 'Speech-Language & AAC Communicative Autonomy Report',
      subtitle: 'Clinical analysis of mean length of utterance (MLU), vocabulary diversity, communicative intents, and core word acquisition.',
      sensoryTriggersText: 'Fatigue during late afternoon communication sessions; reduced vocal stamina when ambient room noise exceeds 65dB.',
      copingStrategiesText: 'High-contrast visual symbol grid, partner-assisted scanning, core sentence builder strip, immediate auditory chime feedback.',
      widgetMoodNotes: 'Child actively initiates communication using quick chat buttons and custom favorite tiles.',
      speechGoalText: 'Mastered 34 core functional symbols; communicative intents include requesting (45%), comments (25%), and social high-fives (30%).',
      executiveFunctionNotes: 'Independent device navigation across 6 topical folders with minimal caregiver prompting.',
      caregiverSigner: 'Family Communication Partner',
      caregiverTitle: 'Parent',
      clinicianSigner: 'Speech-Language Pathologist',
      clinicianCredentials: 'MS, CCC-SLP Speech Pathologist',
    },
  },
  {
    id: 'ot-sensory',
    label: 'Occupational Therapy (OT) Sensory & Motor Review',
    badge: 'OT & Sensory',
    state: {
      eyebrowBadge: 'OCCUPATIONAL THERAPY PROGRESS SUMMARY',
      windowTag: 'Quarterly Sensory Integration Review',
      title: 'Occupational Therapy Sensory & Motor Regulation Report',
      subtitle: 'Comprehensive sensory diet efficacy report covering vestibular, proprioceptive, and fine motor routine milestones.',
      sensoryTriggersText: 'Tactile aversion to messy food textures, vestibular discomfort during rapid visual transitions, auditory startle to school bell.',
      copingStrategiesText: 'Deep pressure joint compressions, linear swinging prior to sit-down tasks, visual schedule pacer with tactile check-off stamps.',
      widgetMoodNotes: 'Self-regulation score increased by 30% following implementation of sensory spoon budget pacing.',
      speechGoalText: 'Utilizes pointing and physical PECS card exchange to request motor breaks independently.',
      executiveFunctionNotes: 'Completes 4-step morning hygiene routine (brush teeth, wash face, dress) with visual checklist support.',
      caregiverSigner: 'Parent / Caregiver',
      caregiverTitle: 'Sensory Partner',
      clinicianSigner: 'Occupational Therapist',
      clinicianCredentials: 'OTR/L Sensory Integration Certified',
    },
  },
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

  useModalBackHandler(showPrintScheduleModal, () => setShowPrintScheduleModal(false));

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
  const [iconPickerTarget, setIconPickerTarget] = useState<
    | { type: 'header' }
    | { type: 'step'; index: number }
    | { type: 'card'; index: number }
    | { type: 'ft-first' }
    | { type: 'ft-then' }
    | { type: 'ft-next' }
    | { type: 'aac-tile'; index: number }
    | null
  >(null);
  const [iconFilterCategory, setIconFilterCategory] = useState<'all' | 'hygiene' | 'meals' | 'school' | 'sensory' | 'home'>('all');
  const [customEmojiInput, setCustomEmojiInput] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  // First-Then customization state
  const [firstThenLayout, setFirstThenLayout] = useState<'side-by-side' | 'three-step' | 'vertical' | 'token-board'>('side-by-side');
  const [firstThenThemeColor, setFirstThenThemeColor] = useState<ScheduleThemeColor>('emerald');
  const [ftShowDuration, setFtShowDuration] = useState<boolean>(true);
  const [ftShowInstruction, setFtShowInstruction] = useState<boolean>(true);
  const [ftShowRewardBadge, setFtShowRewardBadge] = useState<boolean>(true);
  const [ftShowVelcroDot, setFtShowVelcroDot] = useState<boolean>(true);
  const [ftShowFooterTip, setFtShowFooterTip] = useState<boolean>(true);
  const [ftTokensEarned, setFtTokensEarned] = useState<number>(0);

  // First-Then custom step indices (legacy dropdown sync)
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
      { id: 'step-1', title: 'Morning Routine', emoji: 'sun', durationMin: 15, completed: false },
      { id: 'step-2', title: 'Brush Teeth', emoji: 'brush', durationMin: 3, completed: false },
      { id: 'step-3', title: 'Breakfast', emoji: 'apple', durationMin: 20, completed: false },
      { id: 'step-4', title: 'Get Dressed', emoji: 'shirt', durationMin: 10, completed: false },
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

  // Fully Editable First-Then State
  const [editableFirstThen, setEditableFirstThen] = useState<EditableFirstThenState>(() => {
    const current = routines.find((r) => r.id === (printScheduleConfig.routineId || routines[0]?.id)) || fallbackRoutine;
    const currentSteps = (current?.steps && current.steps.length > 0) ? current.steps : fallbackRoutine.steps;
    const s1 = currentSteps[0] || { title: 'Homework & Study', emoji: 'pencil', instruction: 'Complete reading and worksheet', durationMin: 20 };
    const s2 = currentSteps[1] || { title: 'Tablet & Video Games', emoji: 'gamepad', instruction: 'Enjoy favorite games or watching show', durationMin: 30 };
    const s3 = currentSteps[2] || { title: 'Family High-Five', emoji: 'celebrate', instruction: 'Celebrate completing your steps!', durationMin: 5 };

    return {
      eyebrow: `${childProfile.name ? childProfile.name.toUpperCase() : 'PRIMARY PROFILE'}'S VISUAL PACER`,
      title: 'FIRST → THEN Visual Guide',
      subtitle: 'Complete step 1 first, then enjoy the rewarding step 2!',
      footerTip: 'Tip: Laminate this board and attach Velcro coins to swap First and Then activities daily!',
      firstCard: {
        id: 'ft-first',
        badge: '1. FIRST',
        title: s1.title || 'Homework & Study',
        emoji: s1.emoji || 'pencil',
        instruction: s1.instruction || 'Complete reading and worksheet',
        durationMin: s1.durationMin ?? 20,
        rewardBadgeText: '',
      },
      thenCard: {
        id: 'ft-then',
        badge: '2. THEN',
        title: s2.title || 'Tablet & Video Games',
        emoji: s2.emoji || 'gamepad',
        instruction: s2.instruction || 'Enjoy favorite games or watching show',
        durationMin: s2.durationMin ?? 30,
        rewardBadgeText: 'Reward / Next Activity!',
      },
      nextCard: {
        id: 'ft-next',
        badge: '3. CELEBRATE',
        title: s3.title || 'Family High-Five',
        emoji: s3.emoji || 'celebrate',
        instruction: s3.instruction || 'Celebrate completing your steps!',
        durationMin: s3.durationMin ?? 5,
        rewardBadgeText: 'Super Perseverance!',
      },
    };
  });

  const handleUpdateFirstThenCard = (
    role: 'first' | 'then' | 'next',
    updates: Partial<EditableFirstThenCard>
  ) => {
    setEditableFirstThen((prev) => {
      if (role === 'first') {
        return { ...prev, firstCard: { ...prev.firstCard, ...updates } };
      } else if (role === 'then') {
        return { ...prev, thenCard: { ...prev.thenCard, ...updates } };
      } else {
        return { ...prev, nextCard: { ...prev.nextCard, ...updates } };
      }
    });
  };

  const handleApplyFirstThenPreset = (presetId: string) => {
    playChime('tap');
    const preset = FIRST_THEN_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setEditableFirstThen((prev) => ({
      ...prev,
      firstCard: {
        ...prev.firstCard,
        ...preset.first,
      },
      thenCard: {
        ...prev.thenCard,
        ...preset.then,
      },
      nextCard: {
        ...prev.nextCard,
        ...(preset.next || {}),
      },
    }));
    setSavedFeedback(`Applied "${preset.label}"!`);
  };

  const handleResetFirstThen = () => {
    playChime('tap');
    const current = routines.find((r) => r.id === selectedRoutineId) || fallbackRoutine;
    const currentSteps = (current?.steps && current.steps.length > 0) ? current.steps : fallbackRoutine.steps;
    const s1 = currentSteps[0] || { title: 'Homework & Study', emoji: 'pencil', instruction: 'Complete reading and worksheet', durationMin: 20 };
    const s2 = currentSteps[1] || { title: 'Tablet & Video Games', emoji: 'gamepad', instruction: 'Enjoy favorite games or watching show', durationMin: 30 };
    const s3 = currentSteps[2] || { title: 'Family High-Five', emoji: 'celebrate', instruction: 'Celebrate completing your steps!', durationMin: 5 };

    setEditableFirstThen({
      eyebrow: `${childProfile.name ? childProfile.name.toUpperCase() : 'PRIMARY PROFILE'}'S VISUAL PACER`,
      title: 'FIRST → THEN Visual Guide',
      subtitle: 'Complete step 1 first, then enjoy the rewarding step 2!',
      footerTip: 'Tip: Laminate this board and attach Velcro coins to swap First and Then activities daily!',
      firstCard: {
        id: 'ft-first',
        badge: '1. FIRST',
        title: s1.title || 'Homework & Study',
        emoji: s1.emoji || 'pencil',
        instruction: s1.instruction || '',
        durationMin: s1.durationMin ?? 20,
        rewardBadgeText: '',
      },
      thenCard: {
        id: 'ft-then',
        badge: '2. THEN',
        title: s2.title || 'Tablet & Video Games',
        emoji: s2.emoji || 'gamepad',
        instruction: s2.instruction || '',
        durationMin: s2.durationMin ?? 30,
        rewardBadgeText: 'Reward / Next Activity!',
      },
      nextCard: {
        id: 'ft-next',
        badge: '3. CELEBRATE',
        title: s3.title || 'Family High-Five',
        emoji: s3.emoji || 'celebrate',
        instruction: s3.instruction || '',
        durationMin: s3.durationMin ?? 5,
        rewardBadgeText: 'Super Perseverance!',
      },
    });
    setSavedFeedback(t('Reset FIRST → THEN guide to defaults'));
  };

  const handleSaveFirstThenToRoutines = () => {
    playChime('complete');
    if (!selectedRoutine) return;
    const newSteps = [
      {
        id: `ft-step-1-${Date.now()}`,
        title: editableFirstThen.firstCard.title,
        emoji: editableFirstThen.firstCard.emoji,
        instruction: editableFirstThen.firstCard.instruction,
        durationMin: Number(editableFirstThen.firstCard.durationMin) || 15,
        completed: false,
      },
      {
        id: `ft-step-2-${Date.now() + 1}`,
        title: editableFirstThen.thenCard.title,
        emoji: editableFirstThen.thenCard.emoji,
        instruction: editableFirstThen.thenCard.instruction,
        durationMin: Number(editableFirstThen.thenCard.durationMin) || 20,
        completed: false,
      },
    ];
    if (firstThenLayout === 'three-step') {
      newSteps.push({
        id: `ft-step-3-${Date.now() + 2}`,
        title: editableFirstThen.nextCard.title,
        emoji: editableFirstThen.nextCard.emoji,
        instruction: editableFirstThen.nextCard.instruction,
        durationMin: Number(editableFirstThen.nextCard.durationMin) || 10,
        completed: false,
      });
    }
    const updated = {
      ...selectedRoutine,
      steps: [...(selectedRoutine.steps || []), ...newSteps],
    };
    updateRoutine(updated);
    setSavedFeedback(t('Saved FIRST → THEN steps to routines!'));
  };

  // Auto-dismiss saved feedback notification
  useEffect(() => {
    if (savedFeedback) {
      const timer = setTimeout(() => setSavedFeedback(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [savedFeedback]);

  // ============================================================================
  // FULLY EDITABLE AAC COMMUNICATION BOARD STATE & HANDLERS
  // ============================================================================
  const [aacDensity, setAacDensity] = useState<number>(24);
  const [aacColorTheme, setAacColorTheme] = useState<'fitzgerald' | 'pastel' | 'high-contrast' | 'ink-saver'>('fitzgerald');
  const [aacShowSentenceStrip, setAacShowSentenceStrip] = useState<boolean>(true);
  const [aacShowVelcroDot, setAacShowVelcroDot] = useState<boolean>(true);
  const [aacShowCutGuides, setAacShowCutGuides] = useState<boolean>(false);
  const [aacShowPartBadges, setAacShowPartBadges] = useState<boolean>(true);
  const [aacShowFooterTip, setAacShowFooterTip] = useState<boolean>(true);

  const [editableAac, setEditableAac] = useState<EditableAacState>(() => {
    const initialTiles: EditableAacTile[] = (aacItems && aacItems.length > 0)
      ? aacItems.slice(0, 24).map((item, idx) => ({
          id: item.id || `aac-${idx}`,
          label: item.label,
          image: (item as any).image,
          emoji: (item as any).emoji || 'star',
          colorType: (item.colorType as any) || 'subject',
          partOfSpeech: item.colorType === 'subject' ? 'PRONOUN' : item.colorType === 'verb' ? 'VERB' : item.colorType === 'adjective' ? 'MODIFIER' : item.colorType === 'social' ? 'SOCIAL' : item.colorType === 'emergency' ? 'URGENT' : 'NOUN',
        }))
      : AAC_PRESETS[0].state.tiles;

    return {
      eyebrow: `${childProfile.name ? childProfile.name.toUpperCase() : 'PRIMARY PROFILE'}'S PRINTABLE AAC COMMUNICATION BOOK`,
      title: 'Core Communication Board',
      subtitle: 'Point to any symbol below to communicate words and build sentences anywhere.',
      footerTip: 'Tip: Model words by pointing while speaking aloud ("Aided Language Stimulation"). Laminate for daily use!',
      sentenceStarters: [
        { id: 's1', label: 'I want', color: 'border-emerald-400 bg-emerald-50 text-emerald-950' },
        { id: 's2', label: 'I feel', color: 'border-sky-400 bg-sky-50 text-sky-950' },
        { id: 's3', label: 'Help please', color: 'border-rose-400 bg-rose-50 text-rose-950' },
        { id: 's4', label: 'All done', color: 'border-amber-400 bg-amber-50 text-amber-950' },
      ],
      tiles: initialTiles,
    };
  });

  const handleUpdateAacTile = (index: number, updates: Partial<EditableAacTile>) => {
    setEditableAac((prev) => {
      const nextTiles = [...prev.tiles];
      if (nextTiles[index]) {
        nextTiles[index] = { ...nextTiles[index], ...updates };
      }
      return { ...prev, tiles: nextTiles };
    });
  };

  const handleAddAacTile = () => {
    playChime('tap');
    setEditableAac((prev) => ({
      ...prev,
      tiles: [
        ...prev.tiles,
        {
          id: `custom-aac-${Date.now()}`,
          label: 'New Word',
          emoji: 'star',
          colorType: 'object',
          partOfSpeech: 'NOUN',
        },
      ],
    }));
    setSavedFeedback(t('Added new custom word tile!'));
  };

  const handleRemoveAacTile = (index: number) => {
    playChime('tap');
    setEditableAac((prev) => ({
      ...prev,
      tiles: prev.tiles.filter((_, i) => i !== index),
    }));
  };

  const handleMoveAacTile = (index: number, direction: 'prev' | 'next') => {
    playChime('tap');
    setEditableAac((prev) => {
      const nextTiles = [...prev.tiles];
      const targetIndex = direction === 'prev' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= nextTiles.length) return prev;
      const [moved] = nextTiles.splice(index, 1);
      nextTiles.splice(targetIndex, 0, moved);
      return { ...prev, tiles: nextTiles };
    });
  };

  const handleApplyAacPreset = (presetId: string) => {
    playChime('tap');
    const preset = AAC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setEditableAac(JSON.parse(JSON.stringify(preset.state)));
    setSavedFeedback(`Applied "${preset.label}"!`);
  };

  const handleResetAac = () => {
    playChime('tap');
    handleApplyAacPreset('core-starter');
  };

  // ============================================================================
  // FULLY EDITABLE DOCTOR / IEP REPORT STATE & HANDLERS
  // ============================================================================
  const [iepThemeColor, setIepThemeColor] = useState<ScheduleThemeColor>('sky');
  const [iepShowSignatureLines, setIepShowSignatureLines] = useState<boolean>(true);
  const [iepShowWidgetLogs, setIepShowWidgetLogs] = useState<boolean>(true);
  const [iepShowAccommodations, setIepShowAccommodations] = useState<boolean>(true);

  const [editableIep, setEditableIep] = useState<EditableIepState>(() => {
    return {
      eyebrowBadge: 'BEEYOU PLUS CLINICAL ANALYTICS',
      windowTag: '30-Day Evaluation Window',
      title: 'School IEP & Special Education Progress Report',
      subtitle: 'Confidential clinical summary prepared for physicians, therapists, and educational evaluation teams.',
      childName: childProfile.name || 'Primary Profile',
      reportDate: new Date().toLocaleDateString(dateLocale),
      loggedDays: dailyRecollections?.length || 1,
      scorecards: [
        {
          id: 'sc-1',
          label: 'POSITIVE REGULATION',
          value: '82%',
          subtext: 'Days regulated without meltdowns',
          theme: 'emerald',
        },
        {
          id: 'sc-2',
          label: 'SLEEP RESTFULNESS',
          value: '88%',
          subtext: 'Nights with restful sleep logged',
          theme: 'blue',
        },
        {
          id: 'sc-3',
          label: 'SCHEDULE MASTERY',
          value: '95%',
          subtext: 'Routines completed independently',
          theme: 'amber',
        },
        {
          id: 'sc-4',
          label: 'ACTIVE TREATMENTS',
          value: `${medications.filter((m) => m.active).length || 2}`,
          subtext: 'Scheduled daily care protocols',
          theme: 'rose',
        },
      ],
      calmCount: '18 (60%)',
      highCount: '6 (20%)',
      overstimCount: '4 (13%)',
      lowCount: '2 (7%)',
      sensoryTriggersText: 'Auditory overload from unexpected school fire alarms, fluorescent light flicker, sudden schedule changes without visual timer transition warnings.',
      copingStrategiesText: 'Noise-canceling ear defenders, visual countdown timer warning, slow 4-4-4-4 box breathing with calming cloud toy, 5-minute sensory room reset.',
      widgetMoodNotes: 'Child actively logs feelings and requests calm breaks directly from their mobile home screen widget.',
      accommodations: [
        { id: 'acc-1', text: 'Visual step schedule pacer with customizable countdown timers', checked: true },
        { id: 'acc-2', text: 'Sensory quiet space & de-escalation toolkit access at all times', checked: true },
        { id: 'acc-3', text: 'Continuous AAC speech device availability across all classroom settings', checked: true },
        { id: 'acc-4', text: 'Advance notice & visual transition alerts before routine plan changes', checked: true },
        { id: 'acc-5', text: 'Sensory fidget tools permitted during seated instruction', checked: true },
        { id: 'acc-6', text: 'Preferential seating near natural lighting and away from noisy doors', checked: true },
      ],
      speechGoalText: 'Demonstrates functional communicative intent using multimodal AAC to request breaks, express choices, and interact with peers.',
      executiveFunctionNotes: 'High task persistence observed when steps are broken down into visual First-Then cards with star token reinforcement.',
      caregiverSigner: 'Parent / Primary Caregiver',
      caregiverTitle: 'Legal Guardian',
      clinicianSigner: 'Special Education Case Manager',
      clinicianCredentials: 'M.Ed. / BCBA / SpEd Specialist',
    };
  });

  const handleUpdateIepScorecard = (index: number, updates: Partial<EditableIepScorecard>) => {
    setEditableIep((prev) => {
      const nextCards = [...prev.scorecards];
      if (nextCards[index]) {
        nextCards[index] = { ...nextCards[index], ...updates };
      }
      return { ...prev, scorecards: nextCards };
    });
  };

  const handleUpdateIepAccommodation = (index: number, updates: Partial<EditableIepAccommodation>) => {
    setEditableIep((prev) => {
      const nextAcc = [...prev.accommodations];
      if (nextAcc[index]) {
        nextAcc[index] = { ...nextAcc[index], ...updates };
      }
      return { ...prev, accommodations: nextAcc };
    });
  };

  const handleAddIepAccommodation = () => {
    playChime('tap');
    setEditableIep((prev) => ({
      ...prev,
      accommodations: [
        ...prev.accommodations,
        {
          id: `acc-${Date.now()}`,
          text: 'New classroom accommodation or support strategy',
          checked: true,
        },
      ],
    }));
    setSavedFeedback(t('Added accommodation to report!'));
  };

  const handleRemoveIepAccommodation = (index: number) => {
    playChime('tap');
    setEditableIep((prev) => ({
      ...prev,
      accommodations: prev.accommodations.filter((_, i) => i !== index),
    }));
  };

  const handleApplyIepPreset = (presetId: string) => {
    playChime('tap');
    const preset = IEP_REPORT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setEditableIep((prev) => ({
      ...prev,
      ...preset.state,
    }));
    setSavedFeedback(`Applied "${preset.label}"!`);
  };

  const handleResetIep = () => {
    playChime('tap');
    handleApplyIepPreset('annual-iep');
  };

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
      completed: false,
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
        updateMedication(existing.id, {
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
    } else if (iconPickerTarget.type === 'ft-first') {
      setEditableFirstThen((prev) => ({
        ...prev,
        firstCard: { ...prev.firstCard, emoji: selectedEmoji },
      }));
    } else if (iconPickerTarget.type === 'ft-then') {
      setEditableFirstThen((prev) => ({
        ...prev,
        thenCard: { ...prev.thenCard, emoji: selectedEmoji },
      }));
    } else if (iconPickerTarget.type === 'ft-next') {
      setEditableFirstThen((prev) => ({
        ...prev,
        nextCard: { ...prev.nextCard, emoji: selectedEmoji },
      }));
    } else if (iconPickerTarget.type === 'aac-tile') {
      handleUpdateAacTile(iconPickerTarget.index, { emoji: selectedEmoji, image: undefined });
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
  const activeFirstThenTheme = THEME_COLOR_CONFIG[firstThenThemeColor] || THEME_COLOR_CONFIG.emerald;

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
      <header className="no-print bg-white border-b border-stone-200 shadow-sm p-2.5 sm:p-4 [@media(max-height:500px)]:p-1.5 shrink-0 z-10 flex flex-col gap-2 sm:gap-3 [@media(max-height:500px)]:gap-1">
        <div className="flex items-center justify-between gap-2.5 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 [@media(max-height:500px)]:w-7 [@media(max-height:500px)]:h-7 rounded-xl sm:rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <Printer className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-base md:text-lg font-black text-stone-900 leading-tight truncate">
                {t('Print & Export Visual Schedules')}
              </h2>
              <p className="text-xs text-stone-500 font-medium hidden sm:block [@media(max-height:500px)]:!hidden truncate">
                {t('Physical visual schedules, PECS cards, AAC communication books & IEP reports for home, school, or fridge!')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={handlePrint}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs sm:text-sm flex items-center gap-1 sm:gap-2 shadow-xs cursor-pointer active:scale-95 transition-all shrink-0 min-h-[36px]"
            >
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{t('Print Now')}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadImage}
              className="px-2 sm:px-3.5 py-1.5 sm:py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-black text-xs sm:text-sm flex items-center gap-1 transition-all cursor-pointer active:scale-95 shrink-0 min-h-[36px]"
              title={t('Download as PNG image')}
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-600" />
              <span className="hidden sm:inline">{t('Save PNG')}</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 sm:w-10 sm:h-10 [@media(max-height:500px)]:w-7 [@media(max-height:500px)]:h-7 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center transition-all cursor-pointer shrink-0"
              title={t('Close print preview')}
              aria-label={t('Close')}
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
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

        {/* FIRST-THEN VISUAL PACER SUB-TOOLBAR */}
        {activeMode === 'first-then' && (
          <div className="border-t border-stone-200 bg-stone-50/95 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs font-semibold">
            {/* Left: Quick Fill Presets, Theme Colors & Layout */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Presets Dropdown */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-700 mr-0.5">
                  ⚡ {t('Pairs')}:
                </span>
                <select
                  aria-label={t('First-Then Presets')}
                  onChange={(e) => {
                    if (e.target.value) {
                      handleApplyFirstThenPreset(e.target.value);
                      e.target.value = '';
                    }
                  }}
                  defaultValue=""
                  className="bg-white border border-stone-300 hover:border-amber-400 rounded-xl px-2.5 py-1 text-xs font-bold text-stone-800 shadow-2xs cursor-pointer transition-colors focus:ring-1 focus:ring-amber-400 outline-hidden"
                >
                  <option value="" disabled>
                    {t('⚡ Quick Fill Pairs...')}
                  </option>
                  {FIRST_THEN_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.badge})
                    </option>
                  ))}
                </select>
              </div>

              {/* Theme Color Picker */}
              <div className="flex items-center gap-1.5 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Color')}:
                </span>
                <div className="flex items-center gap-1">
                  {(['emerald', 'sky', 'amber', 'purple', 'rose', 'slate'] as ScheduleThemeColor[]).map((clr) => {
                    const cfg = THEME_COLOR_CONFIG[clr];
                    const isSel = firstThenThemeColor === clr;
                    return (
                      <button
                        key={clr}
                        type="button"
                        onClick={() => { setFirstThenThemeColor(clr); playChime('tap'); }}
                        className={`w-6 h-6 rounded-full ${cfg.dotBg} transition-transform cursor-pointer flex items-center justify-center ${
                          isSel ? 'ring-2 ring-stone-900 ring-offset-2 scale-110 shadow-xs' : 'opacity-70 hover:opacity-100 hover:scale-105'
                        }`}
                        title={cfg.name}
                        aria-label={cfg.name}
                      >
                        {isSel && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Layout Choices (4 Layouts) */}
              <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                  {t('Layout')}:
                </span>
                <div className="flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => { setFirstThenLayout('side-by-side'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      firstThenLayout === 'side-by-side' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Classic 2-card Side by Side')}
                  >
                    {t('Side-by-Side')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFirstThenLayout('three-step'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      firstThenLayout === 'three-step' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('3-Step: First → Then → Next')}
                  >
                    {t('3-Step')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFirstThenLayout('vertical'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      firstThenLayout === 'vertical' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('Vertical Top-to-Bottom Flow')}
                  >
                    {t('Vertical')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFirstThenLayout('token-board'); playChime('tap'); }}
                    className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      firstThenLayout === 'token-board' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-900'
                    }`}
                    title={t('First Task + 5-Star Token Board + Then Reward')}
                  >
                    ★ {t('Token Board')}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Visibility Toggles, Save & Reset */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 mr-0.5">
                {t('Show')}:
              </span>
              <button
                type="button"
                onClick={() => { setFtShowDuration((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  ftShowDuration ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle activity durations')}
              >
                ⏱ {t('Duration')}
              </button>
              <button
                type="button"
                onClick={() => { setFtShowInstruction((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  ftShowInstruction ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle instructions / prompts')}
              >
                📝 {t('Prompts')}
              </button>
              <button
                type="button"
                onClick={() => { setFtShowRewardBadge((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  ftShowRewardBadge ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle reward banner')}
              >
                🏆 {t('Reward')}
              </button>
              <button
                type="button"
                onClick={() => { setFtShowVelcroDot((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  ftShowVelcroDot ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle velcro target dot')}
              >
                ◎ {t('Velcro')}
              </button>
              <button
                type="button"
                onClick={() => { setFtShowFooterTip((v) => !v); playChime('tap'); }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  ftShowFooterTip ? 'bg-white border-stone-300 text-stone-800 shadow-2xs' : 'bg-transparent border-transparent text-stone-400 line-through'
                }`}
                title={t('Toggle lamination tip footer')}
              >
                💡 {t('Tip')}
              </button>

              {/* Save to Routines Button */}
              <button
                type="button"
                onClick={handleSaveFirstThenToRoutines}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all ml-1"
                title={t('Save customized steps to app routines')}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{t('Save to Routines')}</span>
              </button>

              {/* Reset Button */}
              <button
                type="button"
                onClick={handleResetFirstThen}
                className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer transition-colors"
                title={t('Reset to defaults')}
                aria-label={t('Reset')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* AAC BOARD SUB-TOOLBAR (Interactive Quick-Fill Presets, Layouts & Themes) */}
        {activeMode === 'aac' && (
          <div className="border-t border-stone-200 bg-stone-50/95 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs font-semibold">
            {/* Left: Quick Fill Presets, Theme Colors & Layout */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Presets Dropdown */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
                  {t('Presets')}:
                </span>
                <select
                  aria-label={t('Choose AAC vocabulary preset')}
                  onChange={(e) => handleApplyAacPreset(e.target.value)}
                  defaultValue="core-starter"
                  className="bg-white border border-stone-300 rounded-xl px-2.5 py-1 text-xs font-bold text-stone-800 cursor-pointer hover:border-indigo-400 focus:ring-2 focus:ring-indigo-400"
                >
                  {AAC_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      ⚡ {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Board Layout Style */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
                  {t('Layout')}:
                </span>
                <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-stone-200">
                  {[
                    { id: 'grid', label: t('Pointing Board') },
                    { id: 'cards', label: t('Cut-Out Cards') },
                  ].map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setAacLayoutStyle(fmt.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        aacLayoutStyle === fmt.id
                          ? 'bg-indigo-600 text-white shadow-2xs font-black'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid Density / Tile Count */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
                  {t('Grid')}:
                </span>
                <select
                  aria-label={t('Grid tile count')}
                  value={aacDensity}
                  onChange={(e) => setAacDensity(Number(e.target.value))}
                  className="bg-white border border-stone-300 rounded-xl px-2 py-1 text-xs font-bold text-stone-800 cursor-pointer hover:border-indigo-400 focus:ring-2 focus:ring-indigo-400"
                >
                  <option value={4}>4 {t('Cards (Extra Large)')}</option>
                  <option value={8}>8 {t('Cards (Large)')}</option>
                  <option value={12}>12 {t('Cards (Standard)')}</option>
                  <option value={18}>18 {t('Cards (Expanded)')}</option>
                  <option value={24}>24 {t('Cards (Full Core)')}</option>
                </select>
              </div>

              {/* Color Coding Palette */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
                  {t('Theme')}:
                </span>
                <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-stone-200">
                  {[
                    { id: 'fitzgerald', label: 'Fitzgerald Key' },
                    { id: 'pastel', label: 'Pastel' },
                    { id: 'high-contrast', label: 'High Contrast' },
                  ].map((thm) => (
                    <button
                      key={thm.id}
                      type="button"
                      onClick={() => setAacColorTheme(thm.id as any)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                        aacColorTheme === thm.id
                          ? 'bg-indigo-600 text-white shadow-2xs font-black'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {t(thm.label)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Toggles, Add Tile & Reset */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Toggles */}
              <label className="flex items-center gap-1 text-[11px] text-stone-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={aacShowSentenceStrip}
                  onChange={(e) => setAacShowSentenceStrip(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-400"
                />
                <span>{t('Sentence Strip')}</span>
              </label>

              <label className="flex items-center gap-1 text-[11px] text-stone-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={aacShowPartBadges}
                  onChange={(e) => setAacShowPartBadges(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-400"
                />
                <span>{t('Part of Speech')}</span>
              </label>

              <label className="flex items-center gap-1 text-[11px] text-stone-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={aacShowVelcroDot}
                  onChange={(e) => setAacShowVelcroDot(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-400"
                />
                <span>◎ {t('Velcro')}</span>
              </label>

              {/* Add Custom Word Tile */}
              <button
                type="button"
                onClick={handleAddAacTile}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all ml-1"
                title={t('Add custom word tile')}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('Add Word Tile')}</span>
              </button>

              {/* Reset Button */}
              <button
                type="button"
                onClick={handleResetAac}
                className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer transition-colors"
                title={t('Reset to defaults')}
                aria-label={t('Reset')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* DOCTOR / IEP REPORT SUB-TOOLBAR (Interactive Quick-Fill Presets & Formatting) */}
        {activeMode === 'iep-report' && (
          <div className="border-t border-stone-200 bg-stone-50/95 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs font-semibold">
            {/* Left: Quick Fill Clinical Presets, Window & Focus */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Presets Dropdown */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
                  {t('Presets')}:
                </span>
                <select
                  aria-label={t('Choose clinical report template')}
                  onChange={(e) => handleApplyIepPreset(e.target.value)}
                  defaultValue="annual-iep"
                  className="bg-white border border-stone-300 rounded-xl px-2.5 py-1 text-xs font-bold text-stone-800 cursor-pointer hover:border-blue-500 focus:ring-2 focus:ring-blue-400"
                >
                  {IEP_REPORT_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      ⚡ {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 1-Page vs Full Report */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
                  {t('Format')}:
                </span>
                <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => setIepFormat('brief')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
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
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      iepFormat === 'full'
                        ? 'bg-blue-600 text-white shadow-2xs font-black'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {t('Full Report')}
                  </button>
                </div>
              </div>

              {/* Evaluation Window */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
                  {t('Window')}:
                </span>
                <select
                  aria-label={t('Select clinical evaluation window')}
                  value={iepPeriod}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setIepPeriod(val);
                    setEditableIep(prev => ({
                      ...prev,
                      windowTag: val === '30days' ? '30-Day Evaluation Window' : val === '90days' ? '90-Day Quarterly Window' : 'Annual / All-Time Window',
                    }));
                  }}
                  className="bg-white border border-stone-300 rounded-xl px-2 py-1 text-xs font-bold text-stone-800 cursor-pointer hover:border-blue-500 focus:ring-2 focus:ring-blue-400"
                >
                  <option value="30days">{t('30-Day Window')}</option>
                  <option value="90days">{t('90-Day Quarterly')}</option>
                  <option value="all">{t('Annual / All-Time')}</option>
                </select>
              </div>
            </div>

            {/* Right: Accommodations & Signatures Toggles + Reset */}
            <div className="flex items-center gap-2 flex-wrap">
              <label className="flex items-center gap-1 text-[11px] text-stone-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={iepShowAccommodations}
                  onChange={(e) => setIepShowAccommodations(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-400"
                />
                <span>{t('Accommodations')}</span>
              </label>

              <label className="flex items-center gap-1 text-[11px] text-stone-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={iepShowSignatureLines}
                  onChange={(e) => setIepShowSignatureLines(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-400"
                />
                <span>✍ {t('Signatures')}</span>
              </label>

              {/* Add Accommodation */}
              <button
                type="button"
                onClick={handleAddIepAccommodation}
                className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 transition-all ml-1"
                title={t('Add accommodation line')}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('Add Accommodation')}</span>
              </button>

              {/* Reset Button */}
              <button
                type="button"
                onClick={handleResetIep}
                className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer transition-colors"
                title={t('Reset to defaults')}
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
            fontFamily: "'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', system-ui, sans-serif",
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
          {/* 3. FIRST - THEN VISUAL AID BOARD (Fully Editable & Choices) */}
          {/* ============================================================== */}
          {activeMode === 'first-then' && (() => {
            const getCardThemes = () => {
              switch (firstThenThemeColor) {
                case 'sky':
                  return {
                    first: { border: 'border-sky-500', bgGradient: 'from-sky-50 via-white to-sky-50', badgeBg: 'bg-sky-600', badgeText: 'text-white', iconBorder: 'border-sky-200' },
                    then: { border: 'border-amber-500', bgGradient: 'from-amber-50 via-white to-amber-50', badgeBg: 'bg-amber-600', badgeText: 'text-white', iconBorder: 'border-amber-200' },
                    next: { border: 'border-purple-500', bgGradient: 'from-purple-50 via-white to-purple-50', badgeBg: 'bg-purple-600', badgeText: 'text-white', iconBorder: 'border-purple-200' },
                  };
                case 'amber':
                  return {
                    first: { border: 'border-amber-500', bgGradient: 'from-amber-50 via-white to-amber-50', badgeBg: 'bg-amber-600', badgeText: 'text-white', iconBorder: 'border-amber-200' },
                    then: { border: 'border-sky-500', bgGradient: 'from-sky-50 via-white to-sky-50', badgeBg: 'bg-sky-600', badgeText: 'text-white', iconBorder: 'border-sky-200' },
                    next: { border: 'border-emerald-500', bgGradient: 'from-emerald-50 via-white to-emerald-50', badgeBg: 'bg-emerald-600', badgeText: 'text-white', iconBorder: 'border-emerald-200' },
                  };
                case 'purple':
                  return {
                    first: { border: 'border-purple-500', bgGradient: 'from-purple-50 via-white to-purple-50', badgeBg: 'bg-purple-600', badgeText: 'text-white', iconBorder: 'border-purple-200' },
                    then: { border: 'border-pink-500', bgGradient: 'from-pink-50 via-white to-pink-50', badgeBg: 'bg-pink-600', badgeText: 'text-white', iconBorder: 'border-pink-200' },
                    next: { border: 'border-sky-500', bgGradient: 'from-sky-50 via-white to-sky-50', badgeBg: 'bg-sky-600', badgeText: 'text-white', iconBorder: 'border-sky-200' },
                  };
                case 'rose':
                  return {
                    first: { border: 'border-rose-500', bgGradient: 'from-rose-50 via-white to-rose-50', badgeBg: 'bg-rose-600', badgeText: 'text-white', iconBorder: 'border-rose-200' },
                    then: { border: 'border-amber-500', bgGradient: 'from-amber-50 via-white to-amber-50', badgeBg: 'bg-amber-600', badgeText: 'text-white', iconBorder: 'border-amber-200' },
                    next: { border: 'border-purple-500', bgGradient: 'from-purple-50 via-white to-purple-50', badgeBg: 'bg-purple-600', badgeText: 'text-white', iconBorder: 'border-purple-200' },
                  };
                case 'slate':
                  return {
                    first: { border: 'border-stone-800', bgGradient: 'from-stone-50 via-white to-stone-50', badgeBg: 'bg-stone-800', badgeText: 'text-white', iconBorder: 'border-stone-300' },
                    then: { border: 'border-stone-600', bgGradient: 'from-stone-50 via-white to-stone-50', badgeBg: 'bg-stone-600', badgeText: 'text-white', iconBorder: 'border-stone-300' },
                    next: { border: 'border-stone-500', bgGradient: 'from-stone-50 via-white to-stone-50', badgeBg: 'bg-stone-500', badgeText: 'text-white', iconBorder: 'border-stone-300' },
                  };
                case 'emerald':
                default:
                  return {
                    first: { border: 'border-emerald-500', bgGradient: 'from-emerald-50 via-white to-emerald-50', badgeBg: 'bg-emerald-600', badgeText: 'text-white', iconBorder: 'border-emerald-200' },
                    then: { border: 'border-sky-500', bgGradient: 'from-sky-50 via-white to-sky-50', badgeBg: 'bg-sky-600', badgeText: 'text-white', iconBorder: 'border-sky-200' },
                    next: { border: 'border-purple-500', bgGradient: 'from-purple-50 via-white to-purple-50', badgeBg: 'bg-purple-600', badgeText: 'text-white', iconBorder: 'border-purple-200' },
                  };
              }
            };
            const cardThemes = getCardThemes();

            const renderCard = (
              card: EditableFirstThenCard,
              role: 'first' | 'then' | 'next',
              themeClasses: { border: string; bgGradient: string; badgeBg: string; badgeText: string; iconBorder: string }
            ) => {
              return (
                <div
                  key={role}
                  className={`border-4 ${themeClasses.border} rounded-3xl p-5 sm:p-6 bg-gradient-to-b ${themeClasses.bgGradient} text-center flex flex-col items-center justify-between min-h-[340px] shadow-md relative transition-all group/card`}
                >
                  {/* Optional Velcro Dot Target */}
                  {ftShowVelcroDot && (
                    <div
                      className="absolute top-2.5 right-3 flex items-center gap-1 text-[10px] font-bold text-stone-400 no-print select-none"
                      title={t('Cut guide for Velcro dot coin')}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-dashed border-stone-400 inline-block" />
                      <span className="text-[9px]">Velcro</span>
                    </div>
                  )}

                  {/* Card Header Badge (In-Place Editable) */}
                  <div className="w-full flex justify-center">
                    <input
                      type="text"
                      value={card.badge}
                      onChange={(e) => handleUpdateFirstThenCard(role, { badge: e.target.value })}
                      placeholder={role === 'first' ? '1. FIRST' : role === 'then' ? '2. THEN' : '3. NEXT'}
                      className={`px-4 py-1.5 rounded-full ${themeClasses.badgeBg} ${themeClasses.badgeText} font-black text-sm uppercase tracking-wider text-center border-none outline-hidden shadow-xs cursor-text hover:brightness-105 transition-all`}
                      style={{ minWidth: '120px' }}
                    />
                  </div>

                  {/* Mascot / Routine Sticker Icon (Clickable to pick from sticker library) */}
                  <button
                    type="button"
                    onClick={() =>
                      setIconPickerTarget({
                        type: role === 'first' ? 'ft-first' : role === 'then' ? 'ft-then' : 'ft-next',
                      })
                    }
                    className={`relative group/icon w-28 h-28 rounded-3xl bg-white border-2 ${themeClasses.iconBorder} flex items-center justify-center p-3 shadow-md my-3.5 hover:scale-105 active:scale-95 transition-all cursor-pointer`}
                    title={t('Click to change icon or sticker')}
                  >
                    <RoutineStickerIcon
                      emoji={card.emoji || 'star'}
                      title={card.title}
                      size={88}
                      className="w-22 h-22 object-contain"
                    />
                    <div className="no-print absolute inset-0 rounded-3xl bg-black/40 opacity-0 group-hover/icon:opacity-100 flex items-center justify-center text-white text-[11px] font-bold transition-opacity">
                      <Pencil className="w-4 h-4 mr-1" /> {t('Change')}
                    </div>
                  </button>

                  {/* Card Content: Title, Prompt, Duration, Reward */}
                  <div className="w-full space-y-1.5 flex flex-col items-center">
                    {/* Card Title (In-Place Editable) */}
                    <input
                      type="text"
                      value={card.title}
                      onChange={(e) => handleUpdateFirstThenCard(role, { title: e.target.value })}
                      placeholder={t('Activity Title')}
                      className="text-xl sm:text-2xl font-black text-stone-900 leading-tight w-full text-center bg-transparent hover:bg-white/60 focus:bg-white focus:ring-1 focus:ring-amber-400 rounded-lg px-2 py-1 border-none outline-hidden transition-colors"
                    />

                    {/* Card Prompt / Instruction (In-Place Editable) */}
                    {ftShowInstruction && (
                      <textarea
                        rows={2}
                        value={card.instruction}
                        onChange={(e) => handleUpdateFirstThenCard(role, { instruction: e.target.value })}
                        placeholder={t('Optional prompt e.g. "Complete math worksheet"')}
                        className="text-xs text-stone-600 font-semibold w-full text-center bg-transparent hover:bg-white/60 focus:bg-white focus:ring-1 focus:ring-amber-400 rounded px-2 py-1 border-none outline-hidden resize-none transition-colors"
                      />
                    )}

                    {/* Duration Pill (In-Place Editable) */}
                    {ftShowDuration && (
                      <div className="inline-flex items-center gap-1 text-xs font-bold text-stone-700 bg-white/95 border border-stone-200 px-3 py-1 rounded-full shadow-2xs mt-1">
                        <Clock className="w-3 h-3 text-stone-500" />
                        <input
                          type="number"
                          min="1"
                          max="180"
                          value={card.durationMin}
                          onChange={(e) => handleUpdateFirstThenCard(role, { durationMin: e.target.value })}
                          className="w-9 font-black text-center bg-transparent border-none outline-hidden p-0 tabular-nums"
                        />
                        <span>{t('min')}</span>
                      </div>
                    )}

                    {/* Reward Badge (In-Place Editable) */}
                    {ftShowRewardBadge && card.rewardBadgeText !== undefined && (
                      <div className="mt-1.5 w-full flex justify-center">
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-amber-100/90 border border-amber-300 px-3 py-1 rounded-full shadow-2xs">
                          <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <input
                            type="text"
                            value={card.rewardBadgeText}
                            onChange={(e) => handleUpdateFirstThenCard(role, { rewardBadgeText: e.target.value })}
                            placeholder={t('Reward Label')}
                            className="bg-transparent border-none outline-hidden text-amber-900 font-black text-xs text-center p-0"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            };

            return (
              <div className="space-y-6">
                {/* Header (In-Place Direct Editable) */}
                <div className="text-center border-b-2 border-stone-200 pb-3">
                  <input
                    type="text"
                    value={editableFirstThen.eyebrow}
                    onChange={(e) => setEditableFirstThen((prev) => ({ ...prev, eyebrow: e.target.value }))}
                    placeholder={t("PRIMARY PROFILE'S VISUAL PACER")}
                    className={`text-xs font-black uppercase tracking-wider ${activeFirstThenTheme.eyebrow} bg-transparent hover:bg-stone-50 focus:bg-stone-50 focus:ring-1 ${activeFirstThenTheme.ring} rounded px-2 py-0.5 w-full text-center border-none transition-colors outline-hidden`}
                  />
                  <input
                    type="text"
                    value={editableFirstThen.title}
                    onChange={(e) => setEditableFirstThen((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder={t('FIRST → THEN Visual Guide')}
                    className="text-2xl sm:text-3xl font-black text-stone-900 bg-transparent hover:bg-stone-50 focus:bg-stone-50 focus:ring-1 rounded-lg px-2 py-0.5 w-full text-center border-none transition-colors outline-hidden mt-0.5"
                  />
                  <input
                    type="text"
                    value={editableFirstThen.subtitle}
                    onChange={(e) => setEditableFirstThen((prev) => ({ ...prev, subtitle: e.target.value }))}
                    placeholder={t('Complete step 1 first, then enjoy the rewarding step 2!')}
                    className="text-xs text-stone-500 font-medium bg-transparent hover:bg-stone-50 focus:bg-stone-50 focus:ring-1 rounded px-2 py-0.5 w-full text-center border-none transition-colors outline-hidden"
                  />
                </div>

                {/* 1. SIDE-BY-SIDE LAYOUT (Classic 2-card flow) */}
                {firstThenLayout === 'side-by-side' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center relative">
                    {renderCard(editableFirstThen.firstCard, 'first', cardThemes.first)}

                    {/* Connecting Arrow in Center */}
                    <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-white border-3 border-stone-300 shadow-lg items-center justify-center text-stone-700 font-black text-xl">
                      ➔
                    </div>

                    {renderCard(editableFirstThen.thenCard, 'then', cardThemes.then)}
                  </div>
                )}

                {/* 2. THREE-STEP LAYOUT (First → Then → Next) */}
                {firstThenLayout === 'three-step' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center relative">
                    {renderCard(editableFirstThen.firstCard, 'first', cardThemes.first)}
                    {renderCard(editableFirstThen.thenCard, 'then', cardThemes.then)}
                    {renderCard(editableFirstThen.nextCard, 'next', cardThemes.next)}
                  </div>
                )}

                {/* 3. VERTICAL LAYOUT (Top-to-Bottom Flow) */}
                {firstThenLayout === 'vertical' && (
                  <div className="flex flex-col gap-4 items-center max-w-lg mx-auto">
                    <div className="w-full">
                      {renderCard(editableFirstThen.firstCard, 'first', cardThemes.first)}
                    </div>
                    <div className="w-12 h-12 rounded-full bg-white border-3 border-stone-300 shadow-md flex items-center justify-center text-stone-700 font-black text-xl">
                      ⬇
                    </div>
                    <div className="w-full">
                      {renderCard(editableFirstThen.thenCard, 'then', cardThemes.then)}
                    </div>
                  </div>
                )}

                {/* 4. TOKEN BOARD LAYOUT (Task + 5-Star Progress + Reward) */}
                {firstThenLayout === 'token-board' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                      {renderCard(editableFirstThen.firstCard, 'first', cardThemes.first)}
                      {renderCard(editableFirstThen.thenCard, 'then', cardThemes.then)}
                    </div>

                    {/* 5-Star Token Board Bar */}
                    <div className="rounded-3xl border-3 border-dashed border-amber-400 bg-amber-50/80 p-5 text-center shadow-sm">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                          <Star className="w-4 h-4 fill-amber-500 text-amber-600" />
                          {t('5-Star Token Board (Collect all 5 stars to earn reward!)')}
                        </span>
                        <span className="text-xs font-bold text-amber-700">
                          {ftTokensEarned} / 5 {t('Earned')}
                        </span>
                      </div>

                      <div className="flex items-center justify-around gap-2 py-2">
                        {[1, 2, 3, 4, 5].map((slot) => {
                          const isCollected = slot <= ftTokensEarned;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => {
                                setFtTokensEarned((prev) => (prev === slot ? slot - 1 : slot));
                                playChime('star');
                              }}
                              className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex flex-col items-center justify-center gap-0.5 border-3 transition-all cursor-pointer ${
                                isCollected
                                  ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-md scale-105'
                                  : 'bg-white border-dashed border-amber-300 text-amber-300 hover:border-amber-400 hover:bg-amber-50/50'
                              }`}
                              title={t('Click to toggle star token (or cut out laminated stars)')}
                            >
                              <Star
                                className={`w-6 h-6 sm:w-7 sm:h-7 ${
                                  isCollected ? 'fill-amber-950 text-amber-950' : 'fill-none stroke-current'
                                }`}
                              />
                              <span className="text-[9px] font-black uppercase">
                                {isCollected ? t('Earned!') : `★ ${slot}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <p className="text-[11px] font-semibold text-amber-800/80 mt-2">
                        {t('Tip: Cut out 5 Velcro star tokens for child to place as they make progress!')}
                      </p>
                    </div>
                  </div>
                )}

                {/* Encouragement / Lamination Footer (In-Place Editable) */}
                {ftShowFooterTip && (
                  <div className="pt-4 text-center border-t-2 border-stone-200">
                    <input
                      type="text"
                      value={editableFirstThen.footerTip}
                      onChange={(e) => setEditableFirstThen((prev) => ({ ...prev, footerTip: e.target.value }))}
                      placeholder={t('Tip: Laminate this board and attach Velcro coins to swap First and Then activities daily!')}
                      className="text-xs font-bold text-stone-500 bg-transparent hover:bg-stone-50 focus:bg-stone-50 focus:ring-1 rounded px-2 py-1 w-full text-center border-none outline-hidden"
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* ============================================================== */}
          {/* 4. PRINTABLE AAC COMMUNICATION BOARD / BOOK (Fully Editable & Choices) */}
          {/* ============================================================== */}
          {activeMode === 'aac' && (() => {
            const displayedTiles = editableAac.tiles.slice(0, aacDensity);

            const getTileColorStyle = (colorType: string) => {
              if (aacColorTheme === 'high-contrast') {
                return 'border-stone-900 bg-white text-stone-900';
              }
              if (aacColorTheme === 'ink-saver') {
                return 'border-stone-400 bg-stone-50/50 text-stone-900';
              }
              if (aacColorTheme === 'pastel') {
                switch (colorType) {
                  case 'subject': return 'border-amber-300 bg-amber-50/50 text-amber-950';
                  case 'verb': return 'border-emerald-300 bg-emerald-50/50 text-emerald-950';
                  case 'adjective': return 'border-sky-300 bg-sky-50/50 text-sky-950';
                  case 'social': return 'border-pink-300 bg-pink-50/50 text-pink-950';
                  case 'emergency': return 'border-rose-400 bg-rose-50/60 text-rose-950';
                  default: return 'border-orange-300 bg-orange-50/40 text-orange-950';
                }
              }
              // fitzgerald clinical default
              switch (colorType) {
                case 'subject': return 'border-amber-400 bg-amber-50/80 text-amber-950';
                case 'verb': return 'border-emerald-400 bg-emerald-50/80 text-emerald-950';
                case 'adjective': return 'border-sky-400 bg-sky-50/80 text-sky-950';
                case 'social': return 'border-pink-400 bg-pink-50/80 text-pink-950';
                case 'emergency': return 'border-rose-500 bg-rose-50/90 text-rose-950';
                default: return 'border-orange-400 bg-orange-50/70 text-orange-950';
              }
            };

            const getGridCols = () => {
              if (aacLayoutStyle === 'cards') return 'grid-cols-2 sm:grid-cols-3';
              if (aacDensity <= 4) return 'grid-cols-2';
              if (aacDensity <= 8) return 'grid-cols-2 sm:grid-cols-4';
              if (aacDensity <= 12) return 'grid-cols-3 sm:grid-cols-4';
              if (aacDensity <= 18) return 'grid-cols-3 sm:grid-cols-6';
              return 'grid-cols-4 sm:grid-cols-6';
            };

            return (
              <div className="space-y-5">
                {/* Header (Fully Editable Inline) */}
                <div className="flex items-start justify-between border-b-4 border-indigo-500 pb-3 gap-3">
                  <div className="flex-1 min-w-0 pr-2">
                    <input
                      type="text"
                      value={editableAac.eyebrow}
                      onChange={(e) => setEditableAac(prev => ({ ...prev, eyebrow: e.target.value }))}
                      placeholder={t("Primary Profile's Printable AAC Communication Book")}
                      className="text-[11px] font-black uppercase tracking-wider text-indigo-700 block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0"
                    />
                    <input
                      type="text"
                      value={editableAac.title}
                      onChange={(e) => setEditableAac(prev => ({ ...prev, title: e.target.value }))}
                      placeholder={t("Core Communication Board")}
                      className="text-2xl sm:text-3xl font-black text-stone-900 block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0"
                    />
                    <input
                      type="text"
                      value={editableAac.subtitle}
                      onChange={(e) => setEditableAac(prev => ({ ...prev, subtitle: e.target.value }))}
                      placeholder={t("Point to any symbol below to communicate words and build sentences anywhere.")}
                      className="text-xs text-stone-500 font-medium block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-400 rounded px-1 transition-all print:border-none print:p-0 print:m-0"
                    />
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-bold text-stone-400 uppercase tracking-widest">
                      {t('BeeYou AAC Board')}
                    </div>
                    <div className="text-xs font-black text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200 mt-1">
                      {displayedTiles.length} {t('Symbols')}
                    </div>
                  </div>
                </div>

                {/* Quick Point Sentence Starter Strip (Fully Editable) */}
                {aacShowSentenceStrip && (
                  <div className="space-y-1.5 print-avoid-break">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-stone-400">
                        {t('Sentence Starters (Point or Read Aloud)')}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-2.5 sm:p-3 rounded-2xl bg-stone-50 border-2 border-stone-200">
                      {editableAac.sentenceStarters.map((starter, sIdx) => (
                        <div
                          key={starter.id}
                          className={`p-1.5 sm:p-2 rounded-xl border-2 ${starter.color} text-center font-black text-xs sm:text-sm flex items-center justify-center relative group/starter`}
                        >
                          <input
                            type="text"
                            value={starter.label}
                            onChange={(e) => {
                              const next = [...editableAac.sentenceStarters];
                              next[sIdx] = { ...next[sIdx], label: e.target.value };
                              setEditableAac(prev => ({ ...prev, sentenceStarters: next }));
                            }}
                            className="bg-transparent text-center font-black text-inherit w-full border border-transparent hover:border-dashed hover:border-stone-400 focus:border-indigo-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AAC Tiles Grid (Fully Editable In-Place) */}
                <div className={`grid gap-3 ${getGridCols()}`}>
                  {displayedTiles.map((tile, index) => {
                    const colorStyle = getTileColorStyle(tile.colorType);
                    const isCardMode = aacLayoutStyle === 'cards';
                    return (
                      <div
                        key={tile.id || index}
                        className={`rounded-2xl p-2.5 sm:p-3 flex flex-col items-center justify-between text-center print-avoid-break relative group/tile transition-all ${
                          isCardMode
                            ? 'border-2 border-dashed border-stone-500 bg-white min-h-[155px]'
                            : `border-3 ${colorStyle} min-h-[125px]`
                        }`}
                      >
                        {/* Top Bar on Tile: Reorder, Color Cycle & Delete (Hidden on Print) */}
                        <div className="no-print absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover/tile:opacity-100 transition-opacity bg-white/90 rounded-lg px-1 py-0.5 shadow-2xs border border-stone-200 z-10">
                          <button
                            type="button"
                            onClick={() => handleMoveAacTile(index, 'prev')}
                            disabled={index === 0}
                            className="p-0.5 hover:bg-stone-100 rounded text-stone-500 disabled:opacity-20 cursor-pointer"
                            title={t('Move left')}
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveAacTile(index, 'next')}
                            disabled={index === displayedTiles.length - 1}
                            className="p-0.5 hover:bg-stone-100 rounded text-stone-500 disabled:opacity-20 cursor-pointer"
                            title={t('Move right')}
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAacTile(index)}
                            className="p-0.5 hover:bg-rose-100 rounded text-rose-600 cursor-pointer"
                            title={t('Delete tile')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Top Cutting Velcro Dot & Part of Speech Badge */}
                        <div className="w-full flex items-center justify-between mb-1 min-h-[16px]">
                          {aacShowPartBadges ? (
                            <button
                              type="button"
                              onClick={() => {
                                const types: ('subject' | 'verb' | 'adjective' | 'social' | 'emergency' | 'object')[] = ['subject', 'verb', 'adjective', 'social', 'emergency', 'object'];
                                const curIdx = types.indexOf(tile.colorType);
                                const nextType = types[(curIdx + 1) % types.length];
                                handleUpdateAacTile(index, {
                                  colorType: nextType,
                                  partOfSpeech: nextType === 'subject' ? 'PRONOUN' : nextType === 'verb' ? 'VERB' : nextType === 'adjective' ? 'MODIFIER' : nextType === 'social' ? 'SOCIAL' : nextType === 'emergency' ? 'URGENT' : 'NOUN',
                                });
                              }}
                              className="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-md bg-white/70 border border-stone-200 text-stone-600 hover:bg-white cursor-pointer no-print"
                              title={t('Click to cycle grammatical category')}
                            >
                              {tile.partOfSpeech || tile.colorType}
                            </button>
                          ) : <div />}
                          {aacShowPartBadges && (
                            <span className="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-md bg-stone-100 border border-stone-200 text-stone-600 print-only hidden print:inline">
                              {tile.partOfSpeech || tile.colorType}
                            </span>
                          )}

                          {aacShowVelcroDot && (
                            <div
                              className="w-4 h-4 rounded-full border border-dashed border-stone-400 bg-stone-100 flex items-center justify-center text-[7px] text-stone-400 font-bold shrink-0"
                              title={t('Velcro dot attachment guide')}
                            >
                              ◎
                            </div>
                          )}
                        </div>

                        {/* Symbol Icon Button (Click to swap icon) */}
                        <button
                          type="button"
                          onClick={() => setIconPickerTarget({ type: 'aac-tile', index })}
                          className="w-13 h-13 sm:w-16 sm:h-16 rounded-xl bg-white border border-stone-200/90 flex items-center justify-center p-1.5 my-1 hover:scale-105 transition-transform cursor-pointer shadow-2xs relative group/icon"
                          title={t('Click to change symbol icon')}
                        >
                          {tile.image ? (
                            <img src={tile.image} alt={tile.label} className="w-full h-full object-contain" />
                          ) : (
                            <RoutineStickerIcon
                              emoji={tile.emoji || 'star'}
                              title={tile.label}
                              size={44}
                              className="w-10 h-10 sm:w-12 sm:h-12 object-contain"
                            />
                          )}
                          <div className="no-print absolute inset-0 bg-indigo-900/40 rounded-xl opacity-0 group-hover/icon:opacity-100 flex items-center justify-center text-white text-[9px] font-black transition-opacity">
                            {t('Change')}
                          </div>
                        </button>

                        {/* Editable Tile Label */}
                        <input
                          type="text"
                          value={tile.label}
                          onChange={(e) => handleUpdateAacTile(index, { label: e.target.value })}
                          placeholder={t('Word')}
                          className="font-black text-xs sm:text-sm text-stone-900 text-center block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-400 focus:border-indigo-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0 print:m-0 truncate"
                        />
                      </div>
                    );
                  })}

                  {/* Add New Tile Button (Hidden on Print) */}
                  <button
                    type="button"
                    onClick={handleAddAacTile}
                    className="no-print rounded-2xl border-2 border-dashed border-indigo-300 hover:border-indigo-500 hover:bg-indigo-50/50 p-4 flex flex-col items-center justify-center gap-1.5 text-indigo-700 min-h-[125px] cursor-pointer transition-all active:scale-95"
                    title={t('Add custom word tile to board')}
                  >
                    <Plus className="w-6 h-6 stroke-[2.5]" />
                    <span className="text-xs font-black">{t('Add Word Tile')}</span>
                  </button>
                </div>

                {/* Footer Tip & Legend */}
                {aacShowFooterTip && (
                  <div className="pt-3 border-t-2 border-dashed border-stone-300 flex items-center justify-between flex-wrap gap-2 text-[10px] font-bold text-stone-500">
                    <input
                      type="text"
                      value={editableAac.footerTip}
                      onChange={(e) => setEditableAac(prev => ({ ...prev, footerTip: e.target.value }))}
                      className="flex-1 min-w-[280px] bg-transparent border border-transparent hover:border-dashed hover:border-stone-400 focus:border-indigo-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0"
                    />
                    <span>{t('Date')}: {new Date().toLocaleDateString(dateLocale)}</span>
                  </div>
                )}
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
          {/* 7. PRINTABLE DOCTOR / THERAPIST / IEP CLINICAL PROGRESS REPORT (Fully Editable) */}
          {/* ============================================================== */}
          {activeMode === 'iep-report' && (() => {
            return (
              <div className="space-y-5 text-stone-900">
                {/* Clinical Header (Fully Editable) */}
                <div className="flex items-start justify-between border-b-4 border-blue-600 pb-3 gap-4">
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <input
                        type="text"
                        value={editableIep.eyebrowBadge}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, eyebrowBadge: e.target.value }))}
                        className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-300 text-[10px] font-black uppercase tracking-wider bg-transparent focus:bg-white focus:outline-none transition-all"
                      />
                      <input
                        type="text"
                        value={editableIep.windowTag}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, windowTag: e.target.value }))}
                        className="text-xs font-bold text-stone-500 bg-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all"
                      />
                    </div>
                    <input
                      type="text"
                      value={editableIep.title}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, title: e.target.value }))}
                      placeholder={t('Report Title')}
                      className="text-2xl sm:text-3xl font-black text-stone-900 block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0 print:m-0 leading-tight"
                    />
                    <input
                      type="text"
                      value={editableIep.subtitle}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, subtitle: e.target.value }))}
                      placeholder={t('Subtitle')}
                      className="text-xs text-stone-600 font-semibold block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0 print:m-0 mt-0.5"
                    />
                  </div>
                  <div className="text-right text-xs shrink-0 space-y-0.5">
                    <input
                      type="text"
                      value={editableIep.childName}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, childName: e.target.value }))}
                      className="font-black text-stone-900 text-sm text-right bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none"
                    />
                    <div className="text-stone-500 font-bold flex items-center justify-end gap-1">
                      <span>{t('Date')}:</span>
                      <input
                        type="text"
                        value={editableIep.reportDate}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, reportDate: e.target.value }))}
                        className="w-24 text-right bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none"
                      />
                    </div>
                    <div className="text-stone-500 font-bold flex items-center justify-end gap-1">
                      <span>{t('Recorded Days')}:</span>
                      <input
                        type="text"
                        value={editableIep.loggedDays}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, loggedDays: e.target.value }))}
                        className="w-16 text-right bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 4 Scorecard KPI Cards (Fully Editable) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {editableIep.scorecards.map((card, cIdx) => {
                    const themeClasses =
                      card.theme === 'emerald' ? 'bg-emerald-50/50 border-emerald-300 text-emerald-800' :
                      card.theme === 'blue' ? 'bg-blue-50/50 border-blue-300 text-blue-800' :
                      card.theme === 'amber' ? 'bg-amber-50/50 border-amber-300 text-amber-800' :
                      card.theme === 'purple' ? 'bg-purple-50/50 border-purple-300 text-purple-800' :
                      'bg-rose-50/50 border-rose-300 text-rose-800';
                    return (
                      <div
                        key={card.id || cIdx}
                        className={`p-3 rounded-2xl border-2 ${themeClasses} space-y-1 bg-white print-avoid-break`}
                      >
                        <input
                          type="text"
                          value={card.label}
                          onChange={(e) => handleUpdateIepScorecard(cIdx, { label: e.target.value })}
                          className="text-[9.5px] font-black uppercase tracking-wider block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                        />
                        <input
                          type="text"
                          value={card.value}
                          onChange={(e) => handleUpdateIepScorecard(cIdx, { value: e.target.value })}
                          className={`text-2xl font-black block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none ${
                            card.theme === 'emerald' ? 'text-emerald-700' :
                            card.theme === 'blue' ? 'text-blue-700' :
                            card.theme === 'amber' ? 'text-amber-700' :
                            card.theme === 'purple' ? 'text-purple-700' :
                            'text-rose-700'
                          }`}
                        />
                        <input
                          type="text"
                          value={card.subtext}
                          onChange={(e) => handleUpdateIepScorecard(cIdx, { subtext: e.target.value })}
                          className="text-[10px] text-stone-500 font-bold block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Section 1: Sensory & Emotional State Distribution (Fully Editable) */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2.5 bg-white print-avoid-break">
                  <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5 flex items-center justify-between">
                    <span>1. {t('Sensory & Emotional State Distribution')}</span>
                    <span className="text-[10px] font-normal text-stone-400">{t('Based on daily check-ins')}</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Calm & Regulated')}</div>
                      <input
                        type="text"
                        value={editableIep.calmCount}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, calmCount: e.target.value }))}
                        className="text-lg font-black text-emerald-700 w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('High Energy / Seeking')}</div>
                      <input
                        type="text"
                        value={editableIep.highCount}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, highCount: e.target.value }))}
                        className="text-lg font-black text-amber-700 w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Overstimulated / Overload')}</div>
                      <input
                        type="text"
                        value={editableIep.overstimCount}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, overstimCount: e.target.value }))}
                        className="text-lg font-black text-rose-700 w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Low Energy / Fatigued')}</div>
                      <input
                        type="text"
                        value={editableIep.lowCount}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, lowCount: e.target.value }))}
                        className="text-lg font-black text-indigo-700 w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2 & 3: Sensory Triggers & Coping Strategies (Side by Side & Fully Editable) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-avoid-break">
                  <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2 bg-white flex flex-col">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-rose-600" />
                      <span>2. {t('Identified Sensory Triggers')}</span>
                    </h3>
                    <textarea
                      rows={3}
                      value={editableIep.sensoryTriggersText}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, sensoryTriggersText: e.target.value }))}
                      placeholder={t('Type identified sensory triggers, noises, environments, or transitions...')}
                      className="text-xs text-stone-700 font-medium leading-relaxed flex-1 w-full p-2 rounded-xl bg-stone-50/70 border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none transition-all resize-none print:border-none print:p-0 print:bg-transparent"
                    />
                  </div>

                  <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2 bg-white flex flex-col">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                      <span>3. {t('Effective Calming & Coping Strategies')}</span>
                    </h3>
                    <textarea
                      rows={3}
                      value={editableIep.copingStrategiesText}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, copingStrategiesText: e.target.value }))}
                      placeholder={t('Type calming strategies, breathing patterns, sensory tools, or pacing methods...')}
                      className="text-xs text-stone-700 font-medium leading-relaxed flex-1 w-full p-2 rounded-xl bg-stone-50/70 border border-transparent hover:border-dashed hover:border-stone-300 focus:border-emerald-400 focus:bg-white focus:outline-none transition-all resize-none print:border-none print:p-0 print:bg-transparent"
                    />
                  </div>
                </div>

                {/* Section 4: Recommended School IEP & Clinical Accommodations (Interactive Checkbox List + Add/Delete) */}
                {iepShowAccommodations && (
                  <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2.5 bg-white print-avoid-break">
                    <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                      <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-blue-600" />
                        <span>4. {t('Recommended School IEP & Clinical Accommodations')}</span>
                      </h3>
                      <button
                        type="button"
                        onClick={handleAddIepAccommodation}
                        className="no-print text-xs font-black text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{t('Add Accommodation')}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-stone-700">
                      {editableIep.accommodations.map((acc, aIdx) => (
                        <div
                          key={acc.id || aIdx}
                          className="flex items-center gap-2 p-2 rounded-xl bg-stone-50/80 border border-stone-200 group/acc relative"
                        >
                          <button
                            type="button"
                            onClick={() => handleUpdateIepAccommodation(aIdx, { checked: !acc.checked })}
                            className={`w-4 h-4 rounded border-2 flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                              acc.checked
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-stone-400 bg-white'
                            }`}
                          >
                            {acc.checked && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>
                          <input
                            type="text"
                            value={acc.text}
                            onChange={(e) => handleUpdateIepAccommodation(aIdx, { text: e.target.value })}
                            className="flex-1 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveIepAccommodation(aIdx)}
                            className="no-print opacity-0 group-hover/acc:opacity-100 text-rose-500 hover:text-rose-700 p-0.5 rounded cursor-pointer transition-opacity"
                            title={t('Remove')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Section 5: Communicative Autonomy & Executive Function Notes (Full Report or Brief) */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-3 bg-white print-avoid-break">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                      <span>5. {t('Communicative Autonomy & Routine Mastery Goals')}</span>
                    </h3>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] font-black uppercase text-stone-500 tracking-wider block mb-1">
                        {t('Speech-Language & AAC Expressive Milestones')}:
                      </span>
                      <textarea
                        rows={2}
                        value={editableIep.speechGoalText}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, speechGoalText: e.target.value }))}
                        className="text-xs text-stone-700 font-medium leading-relaxed w-full p-2 rounded-xl bg-stone-50/70 border border-transparent hover:border-dashed hover:border-stone-300 focus:border-teal-400 focus:bg-white focus:outline-none transition-all resize-none print:border-none print:p-0 print:bg-transparent"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase text-stone-500 tracking-wider block mb-1">
                        {t('Executive Functioning & Visual Schedule Progress')}:
                      </span>
                      <textarea
                        rows={2}
                        value={editableIep.executiveFunctionNotes}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, executiveFunctionNotes: e.target.value }))}
                        className="text-xs text-stone-700 font-medium leading-relaxed w-full p-2 rounded-xl bg-stone-50/70 border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none transition-all resize-none print:border-none print:p-0 print:bg-transparent"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 6: Multidisciplinary Care Team Sign-Off Lines */}
                {iepShowSignatureLines && (
                  <div className="border-t-2 border-stone-300 pt-3 grid grid-cols-2 gap-6 text-[10px] print-avoid-break">
                    <div className="space-y-2">
                      <div className="text-stone-500 font-semibold">
                        {t('Prepared by Caregiver / Educational Team')}:
                      </div>
                      <div className="border-b border-stone-400 pb-1 flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={editableIep.caregiverSigner}
                          onChange={(e) => setEditableIep(prev => ({ ...prev, caregiverSigner: e.target.value }))}
                          placeholder={t('Signer Name')}
                          className="bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-1 font-bold text-stone-800 flex-1 print:border-none"
                        />
                        <input
                          type="text"
                          value={editableIep.caregiverTitle}
                          onChange={(e) => setEditableIep(prev => ({ ...prev, caregiverTitle: e.target.value }))}
                          placeholder={t('Title / Relation')}
                          className="bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-1 text-stone-500 text-right print:border-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-stone-500 font-semibold">
                        {t('Reviewed by SLP / OT / Clinical Evaluator')}:
                      </div>
                      <div className="border-b border-stone-400 pb-1 flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={editableIep.clinicianSigner}
                          onChange={(e) => setEditableIep(prev => ({ ...prev, clinicianSigner: e.target.value }))}
                          placeholder={t('Clinician Name')}
                          className="bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-1 font-bold text-stone-800 flex-1 print:border-none"
                        />
                        <input
                          type="text"
                          value={editableIep.clinicianCredentials}
                          onChange={(e) => setEditableIep(prev => ({ ...prev, clinicianCredentials: e.target.value }))}
                          placeholder={t('Credentials')}
                          className="bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-1 text-stone-500 text-right print:border-none"
                        />
                      </div>
                    </div>
                  </div>
                )}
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
                  <Smile className="w-4 h-4 text-amber-600" />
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
