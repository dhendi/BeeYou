import { DailyRecollectionEntry, DailyHabit, LifeAdventure, Routine } from '../types';
import { getLocalDateKey } from './dateHelper';

export interface DailyHeatmapCell {
  dateStr: string; // YYYY-MM-DD
  dateObj: Date;
  dayLabel: string; // Mon, Tue, etc.
  dayNumber: number; // 1-31
  formattedDate: string; // e.g. "Oct 29, 2026"
  recollection?: DailyRecollectionEntry;
  routineCompletionRate: number; // 0-100
  habitsDoneCount: number;
  totalHabits: number;
  adventuresDoneCount: number;
  adventuresList: string[];
  aacUtteranceCount: number;
  regulationStatus: 'great' | 'good' | 'okay' | 'difficult' | 'very_hard' | 'unlogged';
  energyLevel?: 'calm' | 'high' | 'overstimulated' | 'low';
  isToday: boolean;
  hasActivity: boolean;
}

export interface HeatmapStreakMetrics {
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  adherencePercentage: number;
  positiveRegulationRatio: number;
}

/**
 * Generates an array of daily heatmap cells for the past N days.
 */
export function generateDailyHeatmap(
  daysCount: number,
  recollections: DailyRecollectionEntry[] = [],
  routines: Routine[] = [],
  habits: DailyHabit[] = [],
  adventures: LifeAdventure[] = [],
  favoriteSentences: Array<{ id: string; text: string; count?: number; timestamp?: number }> = []
): DailyHeatmapCell[] {
  const cells: DailyHeatmapCell[] = [];
  const now = new Date();
  const todayStr = getLocalDateKey(now);

  // Index recollections by date string
  const recMap = new Map<string, DailyRecollectionEntry>();
  recollections.forEach((r) => {
    if (r.date) {
      recMap.set(r.date, r);
    }
  });

  // Today routine completion rate
  const todayDoneRoutines = routines.filter((r) => r.steps.length > 0 && r.steps.every((s) => s.completed)).length;
  const todayRoutineRate = routines.length > 0 ? Math.round((todayDoneRoutines / routines.length) * 100) : 0;

  // Today habits completed
  const todayDoneHabits = habits.filter((h) => h.completedToday).length;

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = getLocalDateKey(d);
    const isToday = dateStr === todayStr;

    const rec = recMap.get(dateStr);

    // Approximate adventures on this day (or today if active)
    let advDoneCount = 0;
    const advList: string[] = [];
    adventures.forEach((adv) => {
      const allStepsDone = adv.steps.length > 0 && adv.steps.every((s) => s.completed);
      if (allStepsDone && isToday) {
        advDoneCount++;
        advList.push(adv.title);
      }
    });

    // Approximate AAC count on this day
    const dayStart = new Date(d).setHours(0, 0, 0, 0);
    const dayEnd = new Date(d).setHours(23, 59, 59, 999);
    let aacCount = 0;
    favoriteSentences.forEach((fav) => {
      if (fav.timestamp && fav.timestamp >= dayStart && fav.timestamp <= dayEnd) {
        aacCount += fav.count || 1;
      }
    });

    let regulationStatus: DailyHeatmapCell['regulationStatus'] = 'unlogged';
    let energyLevel: DailyHeatmapCell['energyLevel'] = undefined;

    if (rec) {
      regulationStatus = rec.overallDay;
      energyLevel = rec.energyLevel;
    } else if (isToday) {
      if (todayRoutineRate >= 75 || todayDoneHabits > 0) {
        regulationStatus = 'good';
      }
    }

    const cellRoutineRate = isToday ? todayRoutineRate : rec ? (rec.overallDay === 'great' ? 100 : rec.overallDay === 'good' ? 80 : 50) : 0;
    const cellHabitsDone = isToday ? todayDoneHabits : rec ? (rec.overallDay === 'great' ? habits.length : Math.max(1, Math.round(habits.length * 0.7))) : 0;

    const hasActivity = !!rec || (isToday && (todayDoneHabits > 0 || todayDoneRoutines > 0 || aacCount > 0));

    cells.push({
      dateStr,
      dateObj: d,
      dayLabel: d.toLocaleDateString(undefined, { weekday: 'short' }),
      dayNumber: d.getDate(),
      formattedDate: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
      recollection: rec,
      routineCompletionRate: cellRoutineRate,
      habitsDoneCount: cellHabitsDone,
      totalHabits: habits.length || 4,
      adventuresDoneCount: advDoneCount,
      adventuresList: advList,
      aacUtteranceCount: aacCount,
      regulationStatus,
      energyLevel,
      isToday,
      hasActivity,
    });
  }

  return cells;
}

/**
 * Calculates current streak, longest streak, and active adherence metrics.
 */
export function calculateStreakMetrics(cells: DailyHeatmapCell[]): HeatmapStreakMetrics {
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  let totalActive = 0;
  let positiveRegulationCount = 0;

  // Process chronologically from past to present
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (c.hasActivity) {
      totalActive++;
      tempStreak++;
      if (tempStreak > longestStreak) longestStreak = tempStreak;
      if (c.regulationStatus === 'great' || c.regulationStatus === 'good') {
        positiveRegulationCount++;
      }
    } else {
      tempStreak = 0;
    }
  }

  // Calculate current streak working backwards from today
  for (let i = cells.length - 1; i >= 0; i--) {
    const c = cells[i];
    if (c.hasActivity) {
      currentStreak++;
    } else if (c.isToday) {
      // If today isn't checked off yet, don't break yesterday's streak immediately
      continue;
    } else {
      break;
    }
  }

  const adherencePercentage = cells.length > 0 ? Math.round((totalActive / cells.length) * 100) : 0;
  const positiveRegulationRatio = totalActive > 0 ? Math.round((positiveRegulationCount / totalActive) * 100) : 100;

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    totalActiveDays: totalActive,
    adherencePercentage,
    positiveRegulationRatio,
  };
}
