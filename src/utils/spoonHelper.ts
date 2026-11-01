import { VisualScheduleStep, SpoonBudgetEntry, Routine, SpoonCost } from '../types';
import { getLocalDateKey } from './dateHelper';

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

/**
 * Deducts spoon cost when a routine step is completed.
 * Returns the updated SpoonBudgetEntry, deductedCost, and whether depletion occurred.
 */
export function deductStepSpoons(
  entry: SpoonBudgetEntry | null,
  routine: Routine,
  step: VisualScheduleStep
): { updatedEntry: SpoonBudgetEntry; deductedCost: number; wasDepleted: boolean } {
  const todayStr = getLocalDateKey();
  const baseEntry: SpoonBudgetEntry =
    entry && entry.date === todayStr
      ? { ...entry, activityLog: [...entry.activityLog] }
      : {
          id: `spoon-${Date.now()}`,
          date: todayStr,
          totalSpoons: 10,
          usedSpoons: 0,
          activityLog: [],
        };

  // If the step was skipped for rest, it costs 0 spoons (energy conserved)
  if (step.skippedForRest) {
    const alreadyLogged = baseEntry.activityLog.some((item) => item.stepId === step.id);
    if (!alreadyLogged) {
      baseEntry.activityLog.push({
        label: `${step.title} (Rested)`,
        cost: 0,
        emoji: 'sleep',
        stepId: step.id,
        routineId: routine.id,
        routineTitle: routine.title,
        timestamp: new Date().toISOString(),
      });
    }
    return { updatedEntry: baseEntry, deductedCost: 0, wasDepleted: false };
  }

  // Prevent duplicate deductions for the same step today
  const alreadyLogged = baseEntry.activityLog.some((item) => item.stepId === step.id);
  if (alreadyLogged) {
    return { updatedEntry: baseEntry, deductedCost: 0, wasDepleted: false };
  }

  const cost = Math.min(3, Math.max(1, getStepSpoonCost(step))) as SpoonCost;
  baseEntry.usedSpoons = baseEntry.usedSpoons + cost;
  baseEntry.activityLog.push({
    label: step.title,
    cost,
    emoji: step.emoji || 'spoon',
    stepId: step.id,
    routineId: routine.id,
    routineTitle: routine.title,
    timestamp: new Date().toISOString(),
  });

  return { updatedEntry: baseEntry, deductedCost: cost, wasDepleted: true };
}

/**
 * Refunds spoon cost when a routine step is unchecked (undone).
 */
export function refundStepSpoons(
  entry: SpoonBudgetEntry | null,
  stepId: string
): { updatedEntry: SpoonBudgetEntry | null; refundedCost: number } {
  if (!entry) {
    return { updatedEntry: null, refundedCost: 0 };
  }

  const existingIdx = entry.activityLog.findIndex((item) => item.stepId === stepId);
  if (existingIdx === -1) {
    return { updatedEntry: entry, refundedCost: 0 };
  }

  const item = entry.activityLog[existingIdx];
  const refundedCost = item.cost || 0;
  const newUsed = Math.max(0, entry.usedSpoons - refundedCost);
  const newLog = entry.activityLog.filter((_, idx) => idx !== existingIdx);

  return {
    updatedEntry: {
      ...entry,
      usedSpoons: newUsed,
      activityLog: newLog,
    },
    refundedCost,
  };
}

export interface RechargePreset {
  label: string;
  spoons: 1 | 2 | 3;
  stickerSrc: string;
  category: 'rest' | 'sensory' | 'comfort' | 'hydration';
  description: string;
}

export const RECHARGE_PRESETS: RechargePreset[] = [
  {
    label: 'Quiet Dark Room / Rest',
    spoons: 2,
    stickerSrc: '/assets/stickers/bedtime_sleep.webp',
    category: 'rest',
    description: 'Turn down bright lights, close eyes, and let sensory overload fade.',
  },
  {
    label: 'Headphones & Calming Sounds',
    spoons: 1,
    stickerSrc: '/assets/stickers/teen_headphones.webp',
    category: 'sensory',
    description: 'Block harsh auditory noise with calming music or ambient frequencies.',
  },
  {
    label: 'Weighted Blanket & Deep Pressure',
    spoons: 2,
    stickerSrc: '/assets/stickers/weighted_blanket.webp',
    category: 'comfort',
    description: 'Proprioceptive deep pressure input to reset the nervous system.',
  },
  {
    label: 'Hydration & Calming Tea',
    spoons: 1,
    stickerSrc: '/assets/stickers/calming_herbal_tea.webp',
    category: 'hydration',
    description: 'Drink refreshing cool water or warm tea to rehydrate cells.',
  },
  {
    label: 'Fidgeting & Special Interest Stimming',
    spoons: 1,
    stickerSrc: '/assets/stickers/sensory_squeeze_ball.webp',
    category: 'sensory',
    description: 'Engage in comforting tactile movements and focus on your passion.',
  },
  {
    label: '20-Minute Power Nap',
    spoons: 3,
    stickerSrc: '/assets/stickers/bedtime_sleep.webp',
    category: 'rest',
    description: 'Deep restorative physical reset to restore depleted spoons.',
  },
];

/**
 * Recharges spoons when the user engages in intentional rest or sensory recovery.
 * Decreases usedSpoons (minimum 0) and records a 'recharge' activity in the log.
 */
export function rechargeSpoons(
  entry: SpoonBudgetEntry | null,
  label: string,
  rechargeAmount: number,
  emoji?: string
): { updatedEntry: SpoonBudgetEntry; rechargedSpoons: number } {
  const todayStr = getLocalDateKey();
  const baseEntry: SpoonBudgetEntry =
    entry && entry.date === todayStr
      ? { ...entry, activityLog: [...entry.activityLog] }
      : {
          id: `spoon-${Date.now()}`,
          date: todayStr,
          totalSpoons: 10,
          usedSpoons: 0,
          activityLog: [],
        };

  const amount = Math.min(3, Math.max(1, rechargeAmount)) as SpoonCost;
  let newUsed = Math.max(0, baseEntry.usedSpoons - amount);
  let newTotal = baseEntry.totalSpoons;

  // If user has already replenished all used spoons, allow small bonus cushion up to total + 2
  if (baseEntry.usedSpoons < amount) {
    const surplus = amount - baseEntry.usedSpoons;
    newTotal = Math.min(baseEntry.totalSpoons + 2, baseEntry.totalSpoons + surplus);
  }

  baseEntry.usedSpoons = newUsed;
  baseEntry.totalSpoons = newTotal;
  baseEntry.activityLog.push({
    label: label.includes('(Recharge)') ? label : `${label} (Recharge)`,
    cost: amount,
    emoji: emoji || 'battery',
    type: 'recharge',
    timestamp: new Date().toISOString(),
  });

  return { updatedEntry: baseEntry, rechargedSpoons: amount };
}
