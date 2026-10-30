import { VisualScheduleStep, SpoonBudgetEntry } from '../types';

/**
 * Keywords in titles or instructions that automatically identify essential self-care steps
 * when isEssential is not explicitly configured on the step.
 */
const ESSENTIAL_KEYWORDS = [
  'med',
  'medicine',
  'pill',
  'dose',
  'water',
  'hydrate',
  'drink',
  'eat',
  'breakfast',
  'lunch',
  'dinner',
  'meal',
  'snack',
  'teeth',
  'brush teeth',
  'bathroom',
  'restroom',
  'potty',
  'toilet',
  'sleep',
  'rest',
  'bed',
  'stretch',
  'breathe',
];

/**
 * Keywords for high-energy drain activities that default to 2 or 3 spoons.
 */
const HIGH_SPOON_KEYWORDS = [
  'shower',
  'bath',
  'clean',
  'homework',
  'study',
  'chores',
  'errand',
  'shopping',
  'exercise',
  'workout',
  'social',
  'call',
  'school',
  'work',
  'drive',
  'transit',
  'bus',
];

/**
 * Returns true if a step is considered essential self-care during low-energy or burnout days.
 */
export function isStepEssential(step: VisualScheduleStep): boolean {
  if (step.isEssential !== undefined) {
    return step.isEssential;
  }
  const text = `${step.title || ''} ${step.instruction || ''}`.toLowerCase();
  return ESSENTIAL_KEYWORDS.some((kw) => text.includes(kw));
}

/**
 * Returns an estimated spoon cost (1, 2, or 3) for the step.
 */
export function getStepSpoonCost(step: VisualScheduleStep): number {
  if (typeof step.spoonCost === 'number' && step.spoonCost >= 1) {
    return Math.min(3, Math.max(1, step.spoonCost));
  }
  const text = `${step.title || ''} ${step.instruction || ''}`.toLowerCase();
  if (HIGH_SPOON_KEYWORDS.some((kw) => text.includes(kw))) {
    return 3;
  }
  if (step.durationMin && step.durationMin >= 25) {
    return 2;
  }
  return 1;
}

/**
 * Analyzes today's spoon budget entry to determine if the user is in a low energy state.
 */
export function getSpoonStatus(todayEntry?: SpoonBudgetEntry | null) {
  if (!todayEntry) {
    return {
      hasEntry: false,
      remaining: 0,
      total: 0,
      isLow: false,
      percentage: 1,
    };
  }

  const total = todayEntry.totalSpoons || 8;
  const used = todayEntry.usedSpoons || 0;
  const remaining = Math.max(0, total - used);
  const percentage = total > 0 ? remaining / total : 0;
  const isLow = remaining <= 3 || percentage <= 0.35;

  return {
    hasEntry: true,
    remaining,
    total,
    isLow,
    percentage,
  };
}
