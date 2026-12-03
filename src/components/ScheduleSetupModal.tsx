import React, { useState } from 'react';
import { 
  X, 
  Check, 
  RotateCcw, 
  Calendar, 
  BookOpen, 
  Plus, 
  Clock, 
  SlidersHorizontal, 
  ArrowRight, 
  ArrowLeft, 
  Trash2, 
  ChevronUp, 
  ChevronDown, 
  Wrench, 
  ListPlus, 
  Compass,
  Palette
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { Routine, VisualScheduleStep } from '../types';
import { RoutineStickerIcon, BeeMascotSticker, ScheduleCalendarSticker } from './icons/JournalStickers';
import { IconLibraryModal } from './common/IconLibraryModal';
import { useModalBackHandler } from '../services/modalBackHandler';
import { t } from '../services/translator';

export interface ScheduleSetupOption {
  id: string;
  title: string;
  category: 'morning' | 'school' | 'after-school' | 'evening' | 'bedtime' | 'special';
  emoji: string;
  time: string;
  assignedDays: number[];
  daysLabel: string;
  description: string;
  stepsCount: number;
  routineData: Routine;
}

// Built-in starter routines for the choices screen using premade sticker icons
export const STARTER_SCHEDULE_ROUTINES: ScheduleSetupOption[] = [
  {
    id: 'routine-morning',
    title: 'My Morning Routine',
    category: 'morning',
    emoji: '/assets/stickers/morning_sunrise.webp',
    time: '7:30 AM',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    daysLabel: 'Daily',
    description: 'Gentle wake-up, bathroom, clothes, brush teeth, breakfast & backpack',
    stepsCount: 7,
    routineData: {
      id: 'routine-morning',
      title: 'My Morning Routine',
      category: 'morning',
      emoji: '/assets/stickers/morning_sunrise.webp',
      time: '7:30 AM',
      assignedDays: [0, 1, 2, 3, 4, 5, 6],
      firstThen: {
        first: 'Brush teeth',
        firstEmoji: 'tooth',
        then: 'Tablet time (15 min)',
        thenEmoji: 'tablet',
        completedFirst: false,
        completedThen: false,
      },
      steps: [
        { id: 'm-1', title: 'Wake up gently', instruction: 'Stretch and take 3 calm breaths', durationMin: 5, completed: false, emoji: 'clock' },
        { id: 'm-2', title: 'Bathroom', instruction: 'Use toilet and wash hands with soap', durationMin: 5, completed: false, emoji: 'toilet' },
        { id: 'm-3', title: 'Get dressed', instruction: 'Put on comfortable clothes and socks', durationMin: 5, completed: false, emoji: 'clothes' },
        { id: 'm-4', title: 'Brush teeth', instruction: 'Brush front, back, and tongue for 2 minutes', durationMin: 2, completed: false, emoji: 'tooth', sensoryNote: 'Use mild berry toothpaste' },
        { id: 'm-5', title: 'Eat breakfast', instruction: 'Enjoy pancakes, fruit, and milk', durationMin: 15, completed: false, emoji: 'pancake' },
        { id: 'm-6', title: 'Pack backpack', instruction: 'Put in water bottle, notebook, and comfort item', durationMin: 5, completed: false, emoji: 'backpack' },
        { id: 'm-7', title: 'Ready for the day', instruction: 'Shoes on and give high-five!', durationMin: 3, completed: false, emoji: 'shoes' },
      ],
    },
  },
  {
    id: 'routine-school-prep',
    title: 'Getting Ready for School',
    category: 'morning',
    emoji: '/assets/stickers/backpack_school.webp',
    time: '7:00 AM – 8:00 AM',
    assignedDays: [1, 2, 3, 4, 5],
    daysLabel: 'Mon – Fri',
    description: 'Shower, school clothes, breakfast, backpack check & ride to school',
    stepsCount: 7,
    routineData: {
      id: 'routine-school-prep',
      title: 'Getting Ready for School',
      category: 'morning',
      emoji: '/assets/stickers/backpack_school.webp',
      time: '7:00 AM – 8:00 AM',
      assignedDays: [1, 2, 3, 4, 5],
      firstThen: {
        first: 'Put on clothes & brush teeth',
        firstEmoji: 'tooth',
        then: 'Grab backpack & head to school',
        thenEmoji: 'bus',
        completedFirst: false,
        completedThen: false,
      },
      steps: [
        { id: 'prep-1', title: 'Wake up & stretch', instruction: 'Gentle wake-up, open blinds, stretch arms and legs in bed', durationMin: 5, completed: false, emoji: 'clock' },
        { id: 'prep-2', title: 'Take shower & wash face', instruction: 'Warm soothing water, wash face, towel dry', durationMin: 15, completed: false, emoji: 'shower' },
        { id: 'prep-3', title: 'Get dressed for school', instruction: 'Put on comfortable school clothes and socks', durationMin: 10, completed: false, emoji: 'clothes' },
        { id: 'prep-4', title: 'Have breakfast & drink water', instruction: 'Healthy breakfast to fuel your brain', durationMin: 15, completed: false, emoji: 'pancake' },
        { id: 'prep-5', title: 'Brush teeth', instruction: 'Brush front, back, and tongue for 2 minutes, rinse clean', durationMin: 2, completed: false, emoji: 'tooth' },
        { id: 'prep-6', title: 'Pack backpack', instruction: 'Double-check folders, lunchbox, and water bottle', durationMin: 5, completed: false, emoji: 'backpack' },
        { id: 'prep-7', title: 'Go to school', instruction: 'Safe ride on bus or car with calm playlist', durationMin: 15, completed: false, emoji: 'bus' },
      ],
    },
  },
  {
    id: 'routine-school-kid',
    title: 'School Day Schedule',
    category: 'school',
    emoji: '/assets/stickers/school_building.webp',
    time: '8:30 AM – 2:30 PM',
    assignedDays: [1, 2, 3, 4, 5],
    daysLabel: 'Mon – Fri',
    description: 'Cubby arrival, morning circle, reading centers, snack & recess, math, lunch',
    stepsCount: 7,
    routineData: {
      id: 'routine-school-kid',
      title: 'School Day Schedule',
      category: 'school',
      emoji: '/assets/stickers/school_building.webp',
      time: '8:30 AM – 2:30 PM',
      assignedDays: [1, 2, 3, 4, 5],
      firstThen: {
        first: 'Morning circle & learning blocks',
        firstEmoji: 'books',
        then: 'Recess & brain break outside',
        thenEmoji: 'playground',
        completedFirst: false,
        completedThen: false,
      },
      steps: [
        { id: 'sk-1', title: 'Arrive at school & cubby', instruction: 'Hang jacket in cubby, unpack folders, sit at desk', durationMin: 10, completed: false, emoji: 'school' },
        { id: 'sk-2', title: 'Morning circle & greeting', instruction: 'Check morning calendar and daily visual schedule', durationMin: 15, completed: false, emoji: 'circle' },
        { id: 'sk-3', title: 'Learning center 1 (Reading)', instruction: 'Reading, spelling, and listening centers', durationMin: 45, completed: false, emoji: 'books' },
        { id: 'sk-4', title: 'Snack & playground recess', instruction: 'Crunchy snack, fresh air, swing or walk with friend', durationMin: 30, completed: false, emoji: 'playground' },
        { id: 'sk-5', title: 'Learning center 2 (Math)', instruction: 'Counting cubes, puzzles, and interactive math tasks', durationMin: 45, completed: false, emoji: 'math' },
        { id: 'sk-6', title: 'Lunch & quiet time', instruction: 'Nourishing lunch, drink water, quiet rest timer', durationMin: 40, completed: false, emoji: 'sandwich' },
        { id: 'sk-7', title: 'Pack backpack & dismissal', instruction: 'Pack homework folder, jacket on, wait for ride', durationMin: 15, completed: false, emoji: 'bus' },
      ],
    },
  },
  {
    id: 'routine-home-evening',
    title: 'Home to Bedtime',
    category: 'after-school',
    emoji: '/assets/stickers/home_house.webp',
    time: '3:30 PM – 8:30 PM',
    assignedDays: [1, 2, 3, 4, 5],
    daysLabel: 'Mon – Fri',
    description: 'Shoes off, snack & decompress, homework sprint, family dinner, free play',
    stepsCount: 7,
    routineData: {
      id: 'routine-home-evening',
      title: 'Home to Bedtime',
      category: 'after-school',
      emoji: '/assets/stickers/home_house.webp',
      time: '3:30 PM – 8:30 PM',
      assignedDays: [1, 2, 3, 4, 5],
      firstThen: {
        first: 'Finish homework sprint',
        firstEmoji: 'notes',
        then: 'Family dinner & free play',
        thenEmoji: 'soup',
        completedFirst: false,
        completedThen: false,
      },
      steps: [
        { id: 'he-1', title: 'Shoes off & wash hands', instruction: 'Warm water and foamy bubbles', durationMin: 5, completed: false, emoji: 'soap' },
        { id: 'he-2', title: 'Afternoon snack & decompress', instruction: 'Crunchy snack, drink water, 20 min calm rest', durationMin: 25, completed: false, emoji: 'apple' },
        { id: 'he-3', title: 'Homework & study block', instruction: 'Complete school assignments with focus timer', durationMin: 30, completed: false, emoji: 'notes' },
        { id: 'he-4', title: 'Family dinner & unwind', instruction: 'Nourishing dinner, favorite conversation, and relax', durationMin: 45, completed: false, emoji: 'soup' },
        { id: 'he-5', title: 'Free play & special interests', instruction: 'LEGO, drawing, favorite hobby or calm play', durationMin: 30, completed: false, emoji: 'toy' },
        { id: 'he-6', title: 'Night hygiene & pajamas', instruction: 'Brush teeth, wash face, cozy pajamas on', durationMin: 15, completed: false, emoji: 'tooth' },
        { id: 'he-7', title: 'Bedtime story & lights out', instruction: 'Read favorite book, turn on soft light, restful sleep', durationMin: 20, completed: false, emoji: 'moon' },
      ],
    },
  },
  {
    id: 'routine-bedtime',
    title: 'Bedtime Routine',
    category: 'bedtime',
    emoji: '/assets/stickers/evening_moon.webp',
    time: '8:00 PM',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    daysLabel: 'Daily',
    description: 'Warm bath, cozy pajamas, brush teeth, bedtime story, lights out & rest',
    stepsCount: 6,
    routineData: {
      id: 'routine-bedtime',
      title: 'Bedtime Routine',
      category: 'bedtime',
      emoji: '/assets/stickers/evening_moon.webp',
      time: '8:00 PM',
      assignedDays: [0, 1, 2, 3, 4, 5, 6],
      firstThen: {
        first: 'Brush teeth & pajamas',
        firstEmoji: 'tooth',
        then: 'Bedtime story with soft lamp',
        thenEmoji: 'book',
        completedFirst: false,
        completedThen: false,
      },
      steps: [
        { id: 'b-1', title: 'Wind down & toys away', instruction: 'Put toys in basket, switch to dim warm lamps', durationMin: 10, completed: false, emoji: 'toy' },
        { id: 'b-2', title: 'Warm bath or wash', instruction: 'Warm soothing water with calming bubbles', durationMin: 15, completed: false, emoji: 'shower' },
        { id: 'b-3', title: 'Cozy pajamas on', instruction: 'Soft, tag-free favorite pajamas and clean socks', durationMin: 5, completed: false, emoji: 'clothes' },
        { id: 'b-4', title: 'Brush teeth', instruction: 'Brush front, back, and tongue for 2 minutes', durationMin: 2, completed: false, emoji: 'tooth' },
        { id: 'b-5', title: 'Bedtime story & snuggle', instruction: 'Read favorite book with soft soothing voice', durationMin: 15, completed: false, emoji: 'book' },
        { id: 'b-6', title: 'Lights out & sweet dreams', instruction: 'White noise on, hug comfort item, peaceful sleep', durationMin: 5, completed: false, emoji: 'moon' },
      ],
    },
  },
  {
    id: 'routine-hygiene',
    title: 'Daily Hygiene & Clean Up',
    category: 'morning',
    emoji: '/assets/stickers/toothbrush.webp',
    time: 'Anytime',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    daysLabel: 'Daily',
    description: 'Wash face with warm water, brush teeth 2 min, comb hair, clean hands',
    stepsCount: 4,
    routineData: {
      id: 'routine-hygiene',
      title: 'Daily Hygiene & Clean Up',
      category: 'morning',
      emoji: '/assets/stickers/toothbrush.webp',
      time: 'Anytime',
      assignedDays: [0, 1, 2, 3, 4, 5, 6],
      steps: [
        { id: 'hyg-1', title: 'Wash face with warm water', instruction: 'Gentle warm water, soft cloth, pat face dry', durationMin: 3, completed: false, emoji: '/assets/stickers/soap_wash_hands.webp' },
        { id: 'hyg-2', title: 'Brush teeth for 2 minutes', instruction: 'Brush front, back, chewing surfaces, rinse clean', durationMin: 2, completed: false, emoji: '/assets/stickers/toothbrush.webp' },
        { id: 'hyg-3', title: 'Brush or comb hair', instruction: 'Gentle strokes, check hair in mirror with a smile', durationMin: 3, completed: false, emoji: '/assets/stickers/turtle_grooming_comb_mirror.webp' },
        { id: 'hyg-4', title: 'Clean hands & fresh start', instruction: 'Apply soothing lotion or sunscreen if heading outside', durationMin: 2, completed: false, emoji: '/assets/stickers/soap_wash_hands.webp' },
      ],
    },
  },
  {
    id: 'routine-meals',
    title: 'Meal & Nourishment Time',
    category: 'school',
    emoji: '/assets/stickers/pancakes_breakfast.webp',
    time: '12:00 PM',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    daysLabel: 'Daily',
    description: 'Wash hands with soap, sit calmly, enjoy meal & water, clear plate',
    stepsCount: 4,
    routineData: {
      id: 'routine-meals',
      title: 'Meal & Nourishment Time',
      category: 'school',
      emoji: '/assets/stickers/pancakes_breakfast.webp',
      time: '12:00 PM',
      assignedDays: [0, 1, 2, 3, 4, 5, 6],
      steps: [
        { id: 'meal-1', title: 'Wash hands with warm water & soap', instruction: 'Rub bubbles front and back, rinse and dry hands', durationMin: 2, completed: false, emoji: '/assets/stickers/soap_wash_hands.webp' },
        { id: 'meal-2', title: 'Sit at table & take 2 calm breaths', instruction: 'Sit comfortably, smell the food, breathe calmly', durationMin: 2, completed: false, emoji: '/assets/stickers/dining_table_booth.webp' },
        { id: 'meal-3', title: 'Enjoy nourishing meal & drink water', instruction: 'Eat at your own comfortable pace, sip cool water', durationMin: 20, completed: false, emoji: '/assets/stickers/fav_sandwich.webp' },
        { id: 'meal-4', title: 'Clear plate & wipe spot', instruction: 'Take dish to sink, wipe table with damp cloth', durationMin: 3, completed: false, emoji: '/assets/stickers/task_done.webp' },
      ],
    },
  },
];

// Hand-picked premade visual stickers for 1-tap routine styling
export const PREMADE_ROUTINE_ICONS = [
  { value: '/assets/stickers/morning_sunrise.webp', label: 'Morning Sun' },
  { value: '/assets/stickers/backpack_school.webp', label: 'School Backpack' },
  { value: '/assets/stickers/school_building.webp', label: 'School Building' },
  { value: '/assets/stickers/home_house.webp', label: 'Home & Family' },
  { value: '/assets/stickers/evening_moon.webp', label: 'Bedtime Moon' },
  { value: '/assets/stickers/toothbrush.webp', label: 'Toothbrush' },
  { value: '/assets/stickers/hair_comb_brush.webp', label: 'Comb & Brush' },
  { value: '/assets/stickers/lotion_sunscreen.webp', label: 'Lotion & Cream' },
  { value: '/assets/stickers/soap_wash_hands.webp', label: 'Wash Hands' },
  { value: '/assets/stickers/bath_time.webp', label: 'Bath Time' },
  { value: '/assets/stickers/clean_smile_teeth.webp', label: 'Clean Smile' },
  { value: '/assets/stickers/cozy_underwear.webp', label: 'Underwear' },
  { value: '/assets/stickers/pair_of_socks.webp', label: 'Socks' },
  { value: '/assets/stickers/casual_shirt.webp', label: 'Shirt & Top' },
  { value: '/assets/stickers/clothes_dressed.webp', label: 'Get Dressed' },
  { value: '/assets/stickers/sneaker_shoes.webp', label: 'Shoes & Sneakers' },
  { value: '/assets/stickers/morning_toast.webp', label: 'Morning Toast' },
  { value: '/assets/stickers/pancakes_breakfast.webp', label: 'Breakfast' },
  { value: '/assets/stickers/dinner_bowl.webp', label: 'Dinner / Meal' },
  { value: '/assets/stickers/fav_sandwich.webp', label: 'Sandwich / Lunch' },
  { value: '/assets/stickers/eating_spoon.webp', label: 'Eating Spoon' },
  { value: '/assets/stickers/sweet_strawberries.webp', label: 'Fresh Berries' },
  { value: '/assets/stickers/apple_snack.webp', label: 'Healthy Snack' },
  { value: '/assets/stickers/cheese_snack.webp', label: 'Cheese Snack' },
  { value: '/assets/stickers/crisp_garden_salad.webp', label: 'Garden Salad' },
  { value: '/assets/stickers/drink_water.webp', label: 'Drink Water' },
  { value: '/assets/stickers/calming_herbal_tea.webp', label: 'Herbal Tea' },
  { value: '/assets/stickers/sponge_cleaning_cloth.webp', label: 'Cleaning Sponge' },
  { value: '/assets/stickers/broom_dustpan.webp', label: 'Broom & Dustpan' },
  { value: '/assets/stickers/passport_book.webp', label: 'Story Book' },
  { value: '/assets/stickers/homework_study.webp', label: 'Homework & Study' },
  { value: '/assets/stickers/art_crafts.webp', label: 'Art & Crafts' },
  { value: '/assets/stickers/teddy_bear.webp', label: 'Playtime & Toys' },
  { value: '/assets/stickers/climbing_play.webp', label: 'Climbing Play' },
  { value: '/assets/stickers/sensory_sunglasses.webp', label: 'Sunglasses' },
  { value: '/assets/stickers/calm_worry_pebble.webp', label: 'Worry Pebble' },
  { value: '/assets/stickers/fidget_bubbles.webp', label: 'Fidget & Sensory' },
  { value: '/assets/stickers/breathing_cloud.webp', label: 'Calm Breathing' },
  { value: '/assets/stickers/pet_care.webp', label: 'Pet Care' },
  { value: '/assets/stickers/alarm_clock.webp', label: 'Alarm Clock' },
  { value: '/assets/stickers/star_gold.webp', label: 'Gold Star' },
];

// 1-Tap suggestions by category for Wizard Step 2 using premade stickers
const STEP_SUGGESTIONS: Record<string, Array<{ icon: string; title: string; durationMin?: number }>> = {
  morning: [
    { icon: '/assets/stickers/toothbrush.webp', title: 'Brush teeth', durationMin: 2 },
    { icon: '/assets/stickers/hair_comb_brush.webp', title: 'Comb hair & grooming', durationMin: 2 },
    { icon: '/assets/stickers/casual_shirt.webp', title: 'Get dressed', durationMin: 3 },
    { icon: '/assets/stickers/lotion_sunscreen.webp', title: 'Face cream or sunscreen', durationMin: 2 },
    { icon: '/assets/stickers/morning_toast.webp', title: 'Eat healthy breakfast', durationMin: 15 },
    { icon: '/assets/stickers/backpack_school.webp', title: 'Pack backpack', durationMin: 3 },
    { icon: '/assets/stickers/drink_water.webp', title: 'Drink glass of water' },
  ],
  school: [
    { icon: '/assets/stickers/backpack_school.webp', title: 'Unpack backpack and cubby', durationMin: 3 },
    { icon: '/assets/stickers/circle_carpet.webp', title: 'Morning circle and greeting', durationMin: 10 },
    { icon: '/assets/stickers/passport_book.webp', title: 'Reading centers', durationMin: 20 },
    { icon: '/assets/stickers/fav_sandwich.webp', title: 'Lunch and quiet recess', durationMin: 25 },
    { icon: '/assets/stickers/art_crafts.webp', title: 'Art or free choice activity', durationMin: 15 },
    { icon: '/assets/stickers/school_bus.webp', title: 'Pack backpack for dismissal', durationMin: 5 },
  ],
  'after-school': [
    { icon: '/assets/stickers/sneaker_shoes.webp', title: 'Put shoes and coat away', durationMin: 2 },
    { icon: '/assets/stickers/sweet_strawberries.webp', title: 'Afternoon snack and drink', durationMin: 10 },
    { icon: '/assets/stickers/breathing_cloud.webp', title: '15 min quiet decompression', durationMin: 15 },
    { icon: '/assets/stickers/homework_study.webp', title: 'Homework sprint', durationMin: 20 },
    { icon: '/assets/stickers/climbing_play.webp', title: 'Free playtime or hobby', durationMin: 30 },
  ],
  bedtime: [
    { icon: '/assets/stickers/bath_time.webp', title: 'Warm bath or shower', durationMin: 15 },
    { icon: '/assets/stickers/pajamas_shorts.webp', title: 'Put on cozy pajamas', durationMin: 3 },
    { icon: '/assets/stickers/toothbrush.webp', title: 'Brush teeth 2 minutes', durationMin: 2 },
    { icon: '/assets/stickers/clean_smile_teeth.webp', title: 'Smile & teeth check', durationMin: 1 },
    { icon: '/assets/stickers/lotion_sunscreen.webp', title: 'Bedtime lotion or soothing cream', durationMin: 2 },
    { icon: '/assets/stickers/calming_herbal_tea.webp', title: 'Warm calming tea or milk', durationMin: 5 },
    { icon: '/assets/stickers/passport_book.webp', title: 'Bedtime story or audio', durationMin: 10 },
    { icon: '/assets/stickers/evening_moon.webp', title: 'Lights out and restful sleep' },
  ],
  default: [
    { icon: '/assets/stickers/toothbrush.webp', title: 'Brush teeth', durationMin: 2 },
    { icon: '/assets/stickers/soap_wash_hands.webp', title: 'Wash hands with soap', durationMin: 2 },
    { icon: '/assets/stickers/hair_comb_brush.webp', title: 'Comb hair & grooming', durationMin: 2 },
    { icon: '/assets/stickers/broom_dustpan.webp', title: 'Tidy space / sweep dustpan', durationMin: 3 },
    { icon: '/assets/stickers/sponge_cleaning_cloth.webp', title: 'Wipe desk or table', durationMin: 3 },
    { icon: '/assets/stickers/drink_water.webp', title: 'Drink fresh water' },
    { icon: '/assets/stickers/breathing_cloud.webp', title: '2 min sensory breathing', durationMin: 2 },
    { icon: '/assets/stickers/fav_sandwich.webp', title: 'Snack or nourishment', durationMin: 15 },
    { icon: '/assets/stickers/sneaker_shoes.webp', title: 'Put on shoes', durationMin: 2 },
  ],
};

interface ScheduleSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoutines: Routine[];
  onSave: (selectedRoutines: Routine[]) => void;
  onOpenCustomizer?: () => void;
  onOpenTemplatesLibrary?: () => void;
}

export const ScheduleSetupModal: React.FC<ScheduleSetupModalProps> = ({
  isOpen,
  onClose,
  currentRoutines,
  onSave,
  onOpenCustomizer,
  onOpenTemplatesLibrary,
}) => {
  useModalBackHandler(isOpen, onClose);
  // Navigation View: 'choice' (Choice Screen) | 'wizard' (3-Step Guided Wizard) | 'starters' (Starter Routines Picker)
  const [viewMode, setViewMode] = useState<'choice' | 'wizard' | 'starters'>('choice');

  // Wizard Step: 1 = Name/Icon, 2 = Steps, 3 = Time/Days
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  // Wizard Form State
  const [wizardTitle, setWizardTitle] = useState('My Morning Routine');
  const [wizardEmoji, setWizardEmoji] = useState('/assets/stickers/morning_sunrise.webp');
  const [wizardCategory, setWizardCategory] = useState<Routine['category']>('morning');
  const [wizardSteps, setWizardSteps] = useState<VisualScheduleStep[]>([
    { id: 'step-1', title: 'Wash face and hands', emoji: '/assets/stickers/soap_wash_hands.webp', durationMin: 2, completed: false },
    { id: 'step-2', title: 'Brush teeth 2 minutes', emoji: '/assets/stickers/toothbrush.webp', durationMin: 2, completed: false },
    { id: 'step-3', title: 'Put on cozy clothes', emoji: '/assets/stickers/clothes_dressed.webp', durationMin: 3, completed: false },
  ]);
  const [wizardTime, setWizardTime] = useState('7:30 AM');
  const [wizardDays, setWizardDays] = useState<number[]>([1, 2, 3, 4, 5]); // Mon - Fri default

  // Custom step adder inputs
  const [customStepText, setCustomStepText] = useState('');
  const [customStepDuration, setCustomStepDuration] = useState<number>(2);
  const [customStepIcon, setCustomStepIcon] = useState('/assets/stickers/task_done.webp');

  // Full Icon Library Modal State
  const [showIconLibrary, setShowIconLibrary] = useState(false);
  const [iconPickerTarget, setIconPickerTarget] = useState<'routine' | 'customStep' | null>(null);

  // Starter Routines State (for 'starters' view)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    if (currentRoutines && currentRoutines.length > 0) {
      return new Set(currentRoutines.map((r) => r.id));
    }
    return new Set<string>();
  });

  if (!isOpen) return null;

  const handleClose = () => {
    try {
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    } catch {}
    onClose();
  };

  // --- WIZARD HANDLERS ---
  const handleSelectStarterPreset = (
    presetTitle: string,
    presetIcon: string,
    presetCat: Routine['category'],
    defaultTime: string
  ) => {
    setWizardTitle(presetTitle);
    setWizardEmoji(presetIcon);
    setWizardCategory(presetCat);
    setWizardTime(defaultTime);

    // Seed appropriate starter steps for this routine type using premade stickers
    const suggestions = STEP_SUGGESTIONS[presetCat] || STEP_SUGGESTIONS.default;
    setWizardSteps(
      suggestions.slice(0, 3).map((s, idx) => ({
        id: `wiz-step-${Date.now()}-${idx}`,
        title: s.title,
        emoji: s.icon,
        durationMin: s.durationMin,
        completed: false,
      }))
    );
    playChime('tap');
  };

  const handleAddSuggestedStep = (s: { icon: string; title: string; durationMin?: number }) => {
    const newStep: VisualScheduleStep = {
      id: `wiz-step-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: s.title,
      emoji: s.icon,
      durationMin: s.durationMin,
      completed: false,
    };
    setWizardSteps((prev) => [...prev, newStep]);
    playChime('tap');
  };

  const handleAddCustomStep = () => {
    if (!customStepText.trim()) return;
    const newStep: VisualScheduleStep = {
      id: `wiz-step-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: customStepText.trim(),
      emoji: customStepIcon || '/assets/stickers/task_done.webp',
      durationMin: customStepDuration > 0 ? customStepDuration : undefined,
      completed: false,
    };
    setWizardSteps((prev) => [...prev, newStep]);
    setCustomStepText('');
    playChime('tap');
  };

  const handleRemoveStep = (stepId: string) => {
    setWizardSteps((prev) => prev.filter((st) => st.id !== stepId));
    playChime('clear');
  };

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= wizardSteps.length) return;
    const next = [...wizardSteps];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setWizardSteps(next);
    playChime('tap');
  };

  const toggleDay = (dayIndex: number) => {
    setWizardDays((prev) => {
      if (prev.includes(dayIndex)) {
        if (prev.length === 1) return prev; // keep at least 1 day
        return prev.filter((d) => d !== dayIndex);
      } else {
        return [...prev, dayIndex].sort();
      }
    });
    playChime('tap');
  };

  const handleSaveWizard = () => {
    try {
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    } catch {}

    const newRoutine: Routine = {
      id: `routine-custom-${Date.now()}`,
      title: wizardTitle.trim() || 'My Custom Routine',
      category: wizardCategory,
      emoji: wizardEmoji,
      time: wizardTime,
      assignedDays: wizardDays,
      steps: wizardSteps.length > 0 ? wizardSteps : [
        { id: `step-def-${Date.now()}`, title: 'Complete first activity', emoji: wizardEmoji, completed: false }
      ],
    };

    onSave([newRoutine]);
    playChime('complete');
    onClose();
  };

  // --- STARTER ROUTINES HANDLERS ---
  const toggleStarterRoutine = (routineId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(routineId)) {
        next.delete(routineId);
        playChime('clear');
      } else {
        next.add(routineId);
        playChime('tap');
      }
      return next;
    });
  };

  const handleSaveStarters = () => {
    try {
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    } catch {}

    const selectedRoutines = STARTER_SCHEDULE_ROUTINES
      .filter((option) => selectedIds.has(option.id))
      .map((option) => option.routineData);

    onSave(selectedRoutines);
    playChime('complete');
    onClose();
  };

  const activeSuggestions = STEP_SUGGESTIONS[wizardCategory] || STEP_SUGGESTIONS.default;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-setup-title"
    >
      <div 
        className="w-full max-w-xl max-h-[92vh] flex flex-col rounded-3xl bg-[#FAF6EE] dark:bg-slate-900 border-2 border-stone-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 pb-3 border-b border-stone-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {viewMode !== 'choice' && (
              <button
                type="button"
                onClick={() => {
                  if (viewMode === 'wizard' && wizardStep > 1) {
                    setWizardStep((prev) => (prev - 1) as any);
                  } else {
                    setViewMode('choice');
                  }
                  playChime('tap');
                }}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center text-stone-600 dark:text-stone-300 transition-colors cursor-pointer shrink-0"
                aria-label={t('Go back')}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            <div className="w-9 h-9 rounded-2xl bg-amber-100 dark:bg-amber-950 flex items-center justify-center text-amber-900 dark:text-amber-200 border border-amber-300/80 shadow-xs shrink-0">
              <Calendar className="w-5 h-5 text-amber-800 dark:text-amber-300" />
            </div>

            <div className="min-w-0">
              <h2 id="schedule-setup-title" className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-100 truncate">
                {viewMode === 'choice' && t('What do you want on your schedule?')}
                {viewMode === 'wizard' && t('Create Your Routine (Guided Wizard)')}
                {viewMode === 'starters' && t('Pick From Starter Routines')}
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 truncate">
                {viewMode === 'choice' && t('Choose how you want to set up your schedule today.')}
                {viewMode === 'wizard' && `${t('Step')} ${wizardStep} ${t('of')} 3: ${wizardStep === 1 ? t('Name & Icon') : wizardStep === 2 ? t('Steps & Timers') : t('Reminder Time & Days')}`}
                {viewMode === 'starters' && t('Turn pre-made morning, school, and bedtime routines on or off.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 transition-colors cursor-pointer shrink-0"
            aria-label={t('Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* TOP PROGRESS BAR (Wizard Mode) */}
        {viewMode === 'wizard' && (
          <div className="px-4 sm:px-5 pt-2.5 pb-1 bg-white/70 dark:bg-slate-800/40 border-b border-stone-200/60 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((stepIdx) => {
                const isCurrent = wizardStep === stepIdx;
                const isDone = wizardStep > stepIdx;
                return (
                  <div
                    key={stepIdx}
                    className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                      isDone
                        ? 'bg-amber-500'
                        : isCurrent
                        ? 'bg-amber-400 ring-2 ring-amber-300/60'
                        : 'bg-stone-200 dark:bg-slate-700'
                    }`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[11px] font-black text-stone-500 dark:text-stone-400 pt-1">
              <span className={wizardStep === 1 ? 'text-amber-800 dark:text-amber-300' : ''}>1. {t('Name')}</span>
              <span className={wizardStep === 2 ? 'text-amber-800 dark:text-amber-300' : ''}>2. {t('Steps')}</span>
              <span className={wizardStep === 3 ? 'text-amber-800 dark:text-amber-300' : ''}>3. {t('Schedule')}</span>
            </div>
          </div>
        )}

        {/* VIEW 1: CHOICE SCREEN */}
        {viewMode === 'choice' && (
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 animate-in fade-in duration-200">
            {/* Friendly Welcome & Header */}
            <div className="text-center space-y-1 py-1">
              <div className="inline-block p-2 rounded-2xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300/80 mb-1">
                <BeeMascotSticker className="w-10 h-10 object-contain drop-shadow-xs" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-100">
                {t('How would you like to start?')}
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
                {t('Every routine is unique. We can guide you to build your own, or you can pick from ready-made choices.')}
              </p>
            </div>

            {/* Two Big Interactive Option Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              {/* Option A: Build My Custom Routine (Wizard) */}
              <button
                type="button"
                onClick={() => {
                  setViewMode('wizard');
                  setWizardStep(1);
                  playChime('tap');
                }}
                className="group p-4 rounded-3xl bg-white dark:bg-slate-800 border-2 border-amber-400 hover:border-amber-500 dark:border-amber-500/80 shadow-md hover:shadow-lg transition-all text-left flex flex-col justify-between gap-3 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/90 flex items-center justify-center text-amber-900 border border-amber-300">
                      <Wrench className="w-6 h-6 text-amber-800 dark:text-amber-300" />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider font-black px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border border-amber-300">
                      {t('Recommended')}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100 group-hover:text-amber-800 dark:group-hover:text-amber-400 transition-colors">
                      {t('Build My Custom Routine')}
                    </h4>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed mt-1">
                      {t('A 3-step interactive wizard that guides you to create a routine tailored to your real day.')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-amber-200/60 dark:border-slate-700 text-xs font-black text-amber-900 dark:text-amber-400">
                  <span>{t('Start Guided Wizard')}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

              {/* Option B: Pick From Starter Routines */}
              <button
                type="button"
                onClick={() => {
                  setViewMode('starters');
                  playChime('tap');
                }}
                className="group p-4 rounded-3xl bg-white dark:bg-slate-800 border-2 border-emerald-400 hover:border-emerald-500 dark:border-emerald-500/80 shadow-md hover:shadow-lg transition-all text-left flex flex-col justify-between gap-3 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/90 flex items-center justify-center text-emerald-900 border border-emerald-300">
                      <ListPlus className="w-6 h-6 text-emerald-800 dark:text-emerald-300" />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 border border-emerald-300">
                      {t('Pre-made')}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100 group-hover:text-emerald-800 dark:group-hover:text-emerald-400 transition-colors">
                      {t('Pick From Starter Routines')}
                    </h4>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed mt-1">
                      {t('Select from ready-made morning, school, bedtime, hygiene, and meal routines with ON / OFF toggles.')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-emerald-200/60 dark:border-slate-700 text-xs font-black text-emerald-800 dark:text-emerald-400">
                  <span>{t('Browse Choices')}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            </div>

            {/* Quiet option: Start clean and empty */}
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem('beeyou_schedule_setup_completed', 'true');
                  } catch {}
                  onSave([]);
                  playChime('tap');
                  onClose();
                }}
                className="text-xs font-bold text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:underline cursor-pointer"
              >
                {t('I want to start with a blank schedule for now')}
              </button>
            </div>
          </div>
        )}

        {/* VIEW 2: INTERACTIVE GUIDED WIZARD */}
        {viewMode === 'wizard' && (
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
            
            {/* WIZARD STEP 1: Name & Icon */}
            {wizardStep === 1 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100">
                    {t('What routine are you creating?')}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    {t('Pick a common starter or type your own routine title.')}
                  </p>
                </div>

                {/* 1-Tap Routine Type Chips */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { title: 'My Morning Routine', icon: '/assets/stickers/morning_sunrise.webp', cat: 'morning' as const, time: '7:30 AM' },
                    { title: 'Getting Ready for School', icon: '/assets/stickers/backpack_school.webp', cat: 'school' as const, time: '7:00 AM' },
                    { title: 'School Day Schedule', icon: '/assets/stickers/school_building.webp', cat: 'school' as const, time: '8:30 AM' },
                    { title: 'Home & After School', icon: '/assets/stickers/home_house.webp', cat: 'after-school' as const, time: '3:30 PM' },
                    { title: 'Bedtime Wind Down', icon: '/assets/stickers/evening_moon.webp', cat: 'bedtime' as const, time: '8:00 PM' },
                    { title: 'Hygiene & Clean Up', icon: '/assets/stickers/toothbrush.webp', cat: 'morning' as const, time: '8:00 AM' },
                    { title: 'Meal & Nourishment', icon: '/assets/stickers/pancakes_breakfast.webp', cat: 'school' as const, time: '12:00 PM' },
                  ].map((preset) => {
                    const isSelected = wizardTitle === preset.title;
                    return (
                      <button
                        key={preset.title}
                        type="button"
                        onClick={() => handleSelectStarterPreset(preset.title, preset.icon, preset.cat, preset.time)}
                        className={`w-full min-w-0 min-h-[44px] px-2.5 sm:px-3 py-2 rounded-2xl text-[11px] sm:text-xs font-black leading-tight text-left flex items-center gap-2 border-2 transition-all cursor-pointer touch-manipulation ${
                          isSelected
                            ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-slate-700 hover:border-amber-300'
                        }`}
                      >
                        <RoutineStickerIcon emoji={preset.icon} title={preset.title} className="w-5 h-5 object-contain shrink-0" />
                        <span className="min-w-0 [overflow-wrap:normal]">{preset.title}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Title Input & Premade Icon Row */}
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 space-y-3">
                  <label className="block text-xs font-black text-stone-800 dark:text-stone-200">
                    {t('Routine Title & Icon')}
                  </label>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIconPickerTarget('routine');
                        setShowIconLibrary(true);
                        playChime('tap');
                      }}
                      title={t('Tap to choose icon from library')}
                      className="w-12 h-12 p-1.5 bg-amber-100 dark:bg-amber-950 hover:bg-amber-200 dark:hover:bg-amber-900 rounded-xl border-2 border-amber-300 flex items-center justify-center shrink-0 cursor-pointer shadow-2xs transition-all active:scale-95"
                    >
                      <RoutineStickerIcon emoji={wizardEmoji} title={wizardTitle} className="w-8 h-8 object-contain" />
                    </button>
                    <input
                      type="text"
                      value={wizardTitle}
                      onChange={(e) => setWizardTitle(e.target.value)}
                      placeholder={t('e.g. Morning Adventure, Soccer Practice...')}
                      className="flex-1 px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-900 border border-stone-300 dark:border-slate-700 font-bold text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  {/* Premade Stickers Strip */}
                  <div className="pt-1 border-t border-stone-100 dark:border-slate-700/60">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
                        {t('Choose Premade Icon:')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setIconPickerTarget('routine');
                          setShowIconLibrary(true);
                          playChime('tap');
                        }}
                        className="px-2 py-1 rounded-xl bg-amber-100/80 dark:bg-amber-950 hover:bg-amber-200 text-amber-950 dark:text-amber-300 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-all border border-amber-300"
                      >
                        <Palette className="w-3.5 h-3.5" />
                        <span>{t('More Icons')}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap max-h-36 overflow-y-auto p-1 rounded-xl bg-stone-50 dark:bg-slate-900/50 border border-stone-200 dark:border-slate-700">
                      {PREMADE_ROUTINE_ICONS.map((item) => {
                        const isChosen = wizardEmoji === item.value;
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => {
                              setWizardEmoji(item.value);
                              playChime('tap');
                            }}
                            title={item.label}
                            className={`w-9 h-9 p-1 rounded-xl flex items-center justify-center transition-all cursor-pointer border ${
                              isChosen
                                ? 'bg-amber-300 dark:bg-amber-800 border-amber-500 ring-2 ring-amber-400 scale-105 shadow-xs'
                                : 'bg-white dark:bg-slate-800 border-stone-200 dark:border-slate-700 hover:bg-stone-100 hover:border-amber-300'
                            }`}
                          >
                            <RoutineStickerIcon emoji={item.value} title={item.label} className="w-6 h-6 object-contain" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* WIZARD STEP 2: Add Steps & Timers */}
            {wizardStep === 2 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 p-1.5 rounded-xl bg-amber-100 dark:bg-amber-950 border border-amber-300 flex items-center justify-center shrink-0">
                    <RoutineStickerIcon emoji={wizardEmoji} title={wizardTitle} className="w-7 h-7 object-contain" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100">
                      {t('Add Steps for')} {wizardTitle}
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      {t('Routines are easiest when broken down into small, bite-sized visual steps.')}
                    </p>
                  </div>
                </div>

                {/* 1-Tap Suggested Steps */}
                <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-slate-800/60 border border-amber-200 dark:border-slate-700 space-y-2">
                  <span className="text-xs font-black text-amber-900 dark:text-amber-300 block">
                    {t('1-Tap Step Suggestions:')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSuggestions.map((s) => (
                      <button
                        key={s.title}
                        type="button"
                        onClick={() => handleAddSuggestedStep(s)}
                        className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-amber-100 border border-amber-300 text-stone-800 dark:text-stone-200 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-2xs active:scale-95"
                      >
                        <Plus className="w-3 h-3 text-amber-700 stroke-[3] shrink-0" />
                        <RoutineStickerIcon emoji={s.icon} title={s.title} className="w-4 h-4 object-contain shrink-0" />
                        <span>{s.title}</span>
                        {s.durationMin && (
                          <span className="text-[10px] text-stone-400 font-semibold shrink-0">({s.durationMin}m)</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Step Adder */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIconPickerTarget('customStep');
                      setShowIconLibrary(true);
                      playChime('tap');
                    }}
                    className="w-10 h-10 p-1 rounded-xl bg-white dark:bg-slate-800 border border-stone-300 dark:border-slate-700 hover:border-amber-400 flex items-center justify-center shrink-0 cursor-pointer shadow-2xs"
                    title={t('Choose icon for custom step')}
                  >
                    <RoutineStickerIcon emoji={customStepIcon} title="Step icon" className="w-6 h-6 object-contain" />
                  </button>

                  <input
                    type="text"
                    value={customStepText}
                    onChange={(e) => setCustomStepText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomStep();
                      }
                    }}
                    placeholder={t('Type custom step (e.g. Feed puppy)...')}
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-stone-300 dark:border-slate-700 font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <select
                    value={customStepDuration}
                    onChange={(e) => setCustomStepDuration(Number(e.target.value))}
                    className="px-2 py-2 rounded-xl bg-white dark:bg-slate-800 border border-stone-300 dark:border-slate-700 font-bold text-xs text-stone-700 dark:text-stone-300"
                  >
                    <option value={2}>2 min</option>
                    <option value={3}>3 min</option>
                    <option value={5}>5 min</option>
                    <option value={10}>10 min</option>
                    <option value={15}>15 min</option>
                    <option value={0}>No timer</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCustomStep}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs cursor-pointer shadow-2xs transition-all active:scale-95 shrink-0"
                  >
                    {t('Add')}
                  </button>
                </div>

                {/* Current Steps Added List */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-600 dark:text-stone-400">
                    <span>{t('Routine Steps')} ({wizardSteps.length}):</span>
                    {wizardSteps.length === 0 && (
                      <span className="text-amber-700 font-black">{t('Add at least 1 step')}</span>
                    )}
                  </div>

                  {wizardSteps.length === 0 ? (
                    <div className="p-4 rounded-2xl border-2 border-dashed border-stone-300 dark:border-slate-700 text-center text-xs text-stone-500 font-medium">
                      {t('No steps added yet. Tap a suggestion above or type your own!')}
                    </div>
                  ) : (
                    wizardSteps.map((step, idx) => (
                      <div
                        key={step.id}
                        className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 flex items-center justify-between gap-2 shadow-2xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 text-[10px] font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="w-7 h-7 p-0.5 rounded-lg bg-stone-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                            <RoutineStickerIcon emoji={step.emoji} title={step.title} className="w-5 h-5 object-contain" />
                          </div>
                          <span className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                            {step.title}
                          </span>
                          {step.durationMin ? (
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-stone-100 dark:bg-slate-700 text-stone-600 dark:text-stone-300 shrink-0 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              <span>{step.durationMin}m</span>
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveStep(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 rounded-lg text-stone-500 hover:text-stone-900 disabled:opacity-20 cursor-pointer"
                            title={t('Move up')}
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveStep(idx, 'down')}
                            disabled={idx === wizardSteps.length - 1}
                            className="p-1 rounded-lg text-stone-500 hover:text-stone-900 disabled:opacity-20 cursor-pointer"
                            title={t('Move down')}
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveStep(step.id)}
                            className="p-1 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                            title={t('Delete step')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* WIZARD STEP 3: Time & Days */}
            {wizardStep === 3 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100">
                    {t('When should this routine happen?')}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    {t('Set the reminder time and choose which days it appears on your schedule.')}
                  </p>
                </div>

                {/* Reminder Time Picker */}
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      <span>{t('Reminder Time')}</span>
                    </label>
                    <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900">
                      {wizardTime}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {['7:00 AM', '7:30 AM', '8:00 AM', '8:30 AM', '12:00 PM', '3:30 PM', '6:00 PM', '8:00 PM'].map((tVal) => (
                      <button
                        key={tVal}
                        type="button"
                        onClick={() => {
                          setWizardTime(tVal);
                          playChime('tap');
                        }}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          wizardTime === tVal
                            ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-xs'
                            : 'bg-stone-50 dark:bg-slate-700 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-slate-600 hover:border-amber-300'
                        }`}
                      >
                        {tVal}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Assigned Days Picker */}
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-700" />
                      <span>{t('Assigned Days')}</span>
                    </label>
                    <div className="flex items-center gap-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() => {
                          setWizardDays([0, 1, 2, 3, 4, 5, 6]);
                          playChime('tap');
                        }}
                        className="px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 font-bold text-stone-600 cursor-pointer"
                      >
                        {t('Daily')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWizardDays([1, 2, 3, 4, 5]);
                          playChime('tap');
                        }}
                        className="px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 font-bold text-stone-600 cursor-pointer"
                      >
                        {t('Mon–Fri')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWizardDays([0, 6]);
                          playChime('tap');
                        }}
                        className="px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 font-bold text-stone-600 cursor-pointer"
                      >
                        {t('Weekends')}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    {[
                      { index: 0, label: t('Sun') },
                      { index: 1, label: t('Mon') },
                      { index: 2, label: t('Tue') },
                      { index: 3, label: t('Wed') },
                      { index: 4, label: t('Thu') },
                      { index: 5, label: t('Fri') },
                      { index: 6, label: t('Sat') },
                    ].map((d) => {
                      const isSelected = wizardDays.includes(d.index);
                      return (
                        <button
                          key={d.index}
                          type="button"
                          onClick={() => toggleDay(d.index)}
                          className={`flex-1 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer border ${
                            isSelected
                              ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                              : 'bg-stone-100 dark:bg-slate-700 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-slate-600'
                          }`}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Final Routine Preview Summary Card */}
                <div className="p-3.5 rounded-2xl bg-[#FFFDF7] dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-700 shadow-xs flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 p-1.5 rounded-2xl bg-amber-100 dark:bg-amber-950 flex items-center justify-center border border-amber-300 shrink-0">
                      <RoutineStickerIcon emoji={wizardEmoji} title={wizardTitle} className="w-9 h-9 object-contain" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm sm:text-base text-stone-900 dark:text-stone-100">
                        {wizardTitle}
                      </h4>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                        {wizardSteps.length} {t('steps')} • {wizardTime} • {wizardDays.length === 7 ? t('Daily') : `${wizardDays.length} ${t('days/week')}`}
                      </p>
                    </div>
                  </div>
                  <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: STARTER ROUTINES WITH ON/OFF SWITCHES */}
        {viewMode === 'starters' && (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Quick Presets Bar */}
            <div className="px-4 sm:px-5 py-2 bg-[#EFE9DF] dark:bg-slate-800/60 border-b border-[#E0D8CB] dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs shrink-0">
              <span className="font-bold text-[#6B5E52] dark:text-stone-300">
                {t('Showing')}: <strong className="text-amber-800 dark:text-amber-400">{selectedIds.size}</strong> of {STARTER_SCHEDULE_ROUTINES.length} choices ON
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  data-compact="true"
                  onClick={() => {
                    setSelectedIds(new Set());
                    playChime('clear');
                  }}
                  className="px-2.5 sm:px-3 min-h-[30px] rounded-xl bg-[#FCF9F2] dark:bg-slate-800 border border-[#E0D8CB] dark:border-slate-700 hover:bg-white text-[#7A6C60] dark:text-stone-300 font-black transition-all cursor-pointer shadow-2xs"
                >
                  {t('Turn All OFF')}
                </button>
                <button
                  type="button"
                  data-compact="true"
                  onClick={() => {
                    setSelectedIds(new Set(['routine-morning', 'routine-school-kid', 'routine-bedtime']));
                    playChime('tap');
                  }}
                  className="px-2.5 sm:px-3 min-h-[30px] rounded-xl bg-[#FCF9F2] dark:bg-slate-800 border border-[#E0D8CB] dark:border-slate-700 hover:bg-white text-[#7A6C60] dark:text-stone-300 font-black transition-all cursor-pointer shadow-2xs"
                >
                  {t('Recommended')}
                </button>
                <button
                  type="button"
                  data-compact="true"
                  onClick={() => {
                    setSelectedIds(new Set(STARTER_SCHEDULE_ROUTINES.map((r) => r.id)));
                    playChime('star');
                  }}
                  className="px-2.5 sm:px-3 min-h-[30px] rounded-xl bg-[#FCF9F2] dark:bg-slate-800 border border-[#E0D8CB] dark:border-slate-700 hover:bg-white text-[#7A6C60] dark:text-stone-300 font-black transition-all cursor-pointer shadow-2xs"
                >
                  {t('Turn All ON')}
                </button>
              </div>
            </div>

            {/* List of Starter Routine Choices */}
            <div className="p-3 sm:p-5 overflow-y-auto flex-1 space-y-2.5">
              {STARTER_SCHEDULE_ROUTINES.map((option) => {
                const isEnabled = selectedIds.has(option.id);
                return (
                  <div
                    key={option.id}
                    onClick={() => toggleStarterRoutine(option.id)}
                    className={`p-3 sm:p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none ${
                      isEnabled
                        ? 'bg-[#FCF9F2] dark:bg-slate-800/90 border-[#E0D8CB] dark:border-slate-700 shadow-[0_3px_8px_rgba(0,0,0,0.04),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)]'
                        : 'bg-[#F5EFE6]/60 dark:bg-slate-900/40 border-[#E8DFC2] dark:border-slate-800 opacity-75 hover:opacity-90'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                      <div
                        className={`w-11 h-11 p-1.5 rounded-2xl shrink-0 flex items-center justify-center border transition-colors ${
                          isEnabled
                            ? 'bg-amber-100/90 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700'
                            : 'bg-[#EAE2D5] dark:bg-slate-800 border-[#D8CEBA] dark:border-slate-700'
                        }`}
                      >
                        <RoutineStickerIcon emoji={option.emoji} title={option.title} className="w-8 h-8 object-contain drop-shadow-2xs" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-black text-sm sm:text-base text-[#2D241E] dark:text-stone-100 leading-snug">
                            {t(option.title)}
                          </h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            {option.time} • {option.daysLabel}
                          </span>
                          <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400">
                            {option.stepsCount} {t('steps')}
                          </span>
                        </div>
                        <p className="text-xs text-[#7A6C60] dark:text-stone-400 font-semibold leading-snug mt-0.5">
                          {t(option.description)}
                        </p>
                      </div>
                    </div>

                    {/* Tactile ON / OFF Toggle Switch */}
                    <div className="flex items-center justify-end shrink-0 pt-2 sm:pt-0 border-t border-[#E8DFC2]/70 dark:border-slate-800 sm:border-t-0">
                      <button
                        type="button"
                        data-compact="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStarterRoutine(option.id);
                        }}
                        className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl font-black text-xs sm:text-sm cursor-pointer flex items-center gap-2 border-2 transition-all shadow-xs active:scale-95 ${
                          isEnabled
                            ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-emerald-200/50'
                            : 'bg-stone-200 dark:bg-slate-700 hover:bg-stone-300 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-slate-600'
                        }`}
                        aria-label={`${option.title} is currently ${isEnabled ? 'ON' : 'OFF'}. Tap to turn ${isEnabled ? 'OFF' : 'ON'}.`}
                      >
                        <span
                          className={`w-8 h-4.5 rounded-full flex items-center p-0.5 transition-colors ${
                            isEnabled ? 'bg-emerald-700 justify-end' : 'bg-stone-400 dark:bg-slate-800 justify-start'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs block" />
                        </span>
                        <span className="tracking-wide uppercase font-black text-xs sm:text-sm min-w-[28px] text-center">
                          {isEnabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MODAL FOOTER */}
        <div className="p-3 sm:p-4 bg-stone-50 dark:bg-slate-900 border-t border-stone-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          {viewMode === 'choice' && (
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
                {t('You can always add or edit routines later.')}
              </span>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl text-xs font-black text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t('Close')}
              </button>
            </div>
          )}

          {viewMode === 'wizard' && (
            <div className="flex items-center justify-between w-full gap-2">
              <button
                type="button"
                onClick={() => {
                  if (wizardStep === 1) setViewMode('choice');
                  else setWizardStep((prev) => (prev - 1) as any);
                  playChime('tap');
                }}
                className="px-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-bold text-xs sm:text-sm transition-all cursor-pointer border border-stone-200 dark:border-slate-700 active:scale-95"
              >
                {wizardStep === 1 ? t('Cancel') : t('‹ Back')}
              </button>

              {wizardStep < 3 ? (
                <button
                  type="button"
                  onClick={() => {
                    setWizardStep((prev) => (prev + 1) as any);
                    playChime('tap');
                  }}
                  className="px-6 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                >
                  <span>{wizardStep === 1 ? t('Next: Add Steps') : t('Next: Time & Days')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveWizard}
                  className="px-6 py-2.5 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center gap-2 active:scale-95"
                >
                  <span>{t('Add Routine to Schedule')}</span>
                  <Check className="w-4 h-4 stroke-[3]" />
                </button>
              )}
            </div>
          )}

          {viewMode === 'starters' && (
            <div className="flex items-center justify-between w-full gap-2">
              <button
                type="button"
                onClick={() => {
                  setViewMode('choice');
                  playChime('tap');
                }}
                className="px-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-bold text-xs sm:text-sm transition-all cursor-pointer border border-stone-200 dark:border-slate-700 active:scale-95"
              >
                {t('‹ Back to Choices')}
              </button>
              <button
                type="button"
                onClick={handleSaveStarters}
                className="px-6 py-2.5 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center gap-2 active:scale-95"
              >
                <span>{t('Save My Schedule')}</span>
                <Check className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Full Icon Library Modal for picking any icon */}
      <IconLibraryModal
        isOpen={showIconLibrary}
        onClose={() => {
          setShowIconLibrary(false);
          setIconPickerTarget(null);
        }}
        initialTab="all"
        selectedEmoji={iconPickerTarget === 'routine' ? wizardEmoji : customStepIcon}
        onSelectIcon={(chosenIcon) => {
          if (iconPickerTarget === 'routine') {
            setWizardEmoji(chosenIcon);
          } else if (iconPickerTarget === 'customStep') {
            setCustomStepIcon(chosenIcon);
          }
          setShowIconLibrary(false);
          setIconPickerTarget(null);
          playChime('tap');
        }}
      />
    </div>
  );
};
