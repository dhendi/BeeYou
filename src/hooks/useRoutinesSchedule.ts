import { useState, useEffect, useRef } from 'react';
import { Routine, PlansChangedState, ActiveRoutineTimer, TimerAlertSound, VisualScheduleStep } from '../types';
import { DEFAULT_ROUTINES, DEFAULT_PLANS_CHANGED } from '../data/defaultData';
import { playChime, playTimerAlertSound, startTimerAlertLoop, stopTimerAlertLoop } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { pushFamilyStateUpdate } from '../services/familySync';
import { updateWatchSyncState, subscribeToWatchActions } from '../services/smartwatchSyncService';
import { getLocalDateKey } from '../utils/dateHelper';
import { recordDeletedRoutineId, clearDeletedRoutineId, getDeletedRoutineIds } from '../utils/aacHelpers';
import { canCaregiverEditRoutines } from '../services/caregiverSync';

interface UseRoutinesScheduleProps {
  soundEffects: boolean;
  onRoutineCompleted?: (routine: Routine) => void;
  onStepToggled?: (routine: Routine, step: VisualScheduleStep, willBeCompleted: boolean) => void;
  isPremium?: boolean;
  triggerUpgrade?: (reason?: string) => void;
  activeProfileId?: string;
}

export interface RoutineCompletionRecord {
  id: string;
  routineId: string;
  routineTitle: string;
  dateStr: string;
  timestamp: number;
  childProfileId?: string;
  profileId?: string;
}

export interface RoutineStreakStats {
  completedDaysThisWeek: number;
  currentStreakDays: number;
  totalCompletedThisWeek: number;
  routineCountsThisWeek: Record<string, number>;
}

export { getLocalDateKey } from '../utils/dateHelper';

export function computeRoutineStreakStats(filterChildProfileId?: string): RoutineStreakStats {
  if (typeof window === 'undefined') {
    return { completedDaysThisWeek: 0, currentStreakDays: 0, totalCompletedThisWeek: 0, routineCountsThisWeek: {} };
  }
  try {
    const raw = localStorage.getItem('beeyou_routine_completion_history');
    if (!raw) return { completedDaysThisWeek: 0, currentStreakDays: 0, totalCompletedThisWeek: 0, routineCountsThisWeek: {} };
    const history: RoutineCompletionRecord[] = JSON.parse(raw);
    if (!Array.isArray(history) || history.length === 0) {
      return { completedDaysThisWeek: 0, currentStreakDays: 0, totalCompletedThisWeek: 0, routineCountsThisWeek: {} };
    }

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const scopedHistory = filterChildProfileId
      ? history.filter((h) => (h.childProfileId || h.profileId) === filterChildProfileId)
      : history;
    const recent = scopedHistory.filter((h) => h.timestamp >= sevenDaysAgo);
    const uniqueDaysThisWeek = new Set(recent.map((r) => r.dateStr));
    const routineCountsThisWeek: Record<string, number> = {};
    recent.forEach((r) => {
      routineCountsThisWeek[r.routineId] = (routineCountsThisWeek[r.routineId] || 0) + 1;
    });

    const allUniqueDates = Array.from(new Set(scopedHistory.map((r) => r.dateStr))).sort().reverse();
    const todayStr = getLocalDateKey();
    const yesterdayStr = getLocalDateKey(new Date(Date.now() - 24 * 60 * 60 * 1000));

    let startOffset = 0;
    if (!allUniqueDates.includes(todayStr)) {
      if (allUniqueDates.includes(yesterdayStr)) {
        startOffset = 1;
      } else {
        return {
          completedDaysThisWeek: uniqueDaysThisWeek.size,
          currentStreakDays: 0,
          totalCompletedThisWeek: recent.length,
          routineCountsThisWeek,
        };
      }
    }

    let currentStreakDays = 0;
    for (let i = startOffset; i < 365; i++) {
      const dStr = getLocalDateKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
      if (allUniqueDates.includes(dStr)) {
        currentStreakDays++;
      } else {
        break;
      }
    }

    return {
      completedDaysThisWeek: uniqueDaysThisWeek.size,
      currentStreakDays,
      totalCompletedThisWeek: recent.length,
      routineCountsThisWeek,
    };
  } catch {
    return { completedDaysThisWeek: 0, currentStreakDays: 0, totalCompletedThisWeek: 0, routineCountsThisWeek: {} };
  }
}

export function useRoutinesSchedule({ soundEffects, onRoutineCompleted, onStepToggled, isPremium, triggerUpgrade, activeProfileId }: UseRoutinesScheduleProps) {
  const [showMyDayGuideModal, setShowMyDayGuideModal] = useState<boolean>(false);
  const [showPlansChangedModal, setShowPlansChangedModal] = useState<boolean>(false);
  const [showMorningBrief, setShowMorningBrief] = useState<boolean>(false);
  const [showScheduleSetupModal, setShowScheduleSetupModal] = useState<boolean>(false);
  const [routineStreakStats, setRoutineStreakStats] = useState<RoutineStreakStats>(() => computeRoutineStreakStats(activeProfileId));

  // Hands-free auto-advance timer for sequential routines
  const [autoAdvanceRoutineSteps, setAutoAdvanceRoutineSteps] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_auto_advance_routine_steps') === 'true';
    } catch {
      return false;
    }
  });

  const autoAdvanceRef = useRef(autoAdvanceRoutineSteps);
  autoAdvanceRef.current = autoAdvanceRoutineSteps;

  const isAdvancingStepRef = useRef(false);

  const toggleAutoAdvanceRoutineSteps = () => {
    setAutoAdvanceRoutineSteps((prev) => {
      const next = !prev;
      autoAdvanceRef.current = next;
      try {
        localStorage.setItem('beeyou_auto_advance_routine_steps', String(next));
      } catch {}
      if (soundEffects) playChime('tap');
      return next;
    });
  };

  // Low Spoon / Gentle Energy Mode (Neurodivergent spoon budgeting integration)
  const [isLowSpoonMode, setIsLowSpoonMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_low_spoon_mode') === 'true';
    } catch {
      return false;
    }
  });

  const [lowSpoonViewFilter, setLowSpoonViewFilter] = useState<'essentials_only' | 'dim_optional'>(() => {
    try {
      const saved = localStorage.getItem('beeyou_low_spoon_view_filter');
      return saved === 'dim_optional' ? 'dim_optional' : 'essentials_only';
    } catch {
      return 'essentials_only';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_low_spoon_mode', String(isLowSpoonMode));
    } catch {}
  }, [isLowSpoonMode]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_low_spoon_view_filter', lowSpoonViewFilter);
    } catch {}
  }, [lowSpoonViewFilter]);

  const toggleLowSpoonMode = () => {
    setIsLowSpoonMode((prev) => !prev);
    try {
      playChime('tap');
    } catch {}
  };

  const [routines, setRoutines] = useState<Routine[]>(() => {
    try {
      const isCustomized = localStorage.getItem('beeyou_routines_customized') === 'true';
      if (!isCustomized) {
        return [];
      }
      const saved = localStorage.getItem('beeyou_routines');
      if (saved) {
        let parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // PURGE legacy prototype / demo routine IDs so stale mock data doesn't keep resurrecting
          const DEMO_ROUTINE_IDS = new Set([
            'routine-school-prep',
            'routine-school-kid',
            'routine-school-teen',
            'routine-school-first-half',
            'routine-school-second-half',
            'routine-home-evening',
            'routine-morning',
            'routine-bedtime',
            'routine-selfcare-adult',
            'routine-appointment',
            'routine-school-full',
          ]);
          parsed = parsed.filter(
            (r: Routine) => !DEMO_ROUTINE_IDS.has(r.id)
          );
          if (parsed.length > 0) return parsed;
        }
      }
    } catch {}
    return [];
  });

  const [plansChanged, setPlansChanged] = useState<PlansChangedState>(() => {
    try {
      const saved = localStorage.getItem('beeyou_plans_changed');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_PLANS_CHANGED, ...parsed };
        }
      }
    } catch {}
    return DEFAULT_PLANS_CHANGED;
  });

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_plans_changed', JSON.stringify(plansChanged));
    } catch {}
  }, [plansChanged]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_routines', JSON.stringify(routines));
    } catch {}
  }, [routines]);

  // Persistent Routine Timer State (retains active step & real-world elapsed time across view changes and app restarts)
  const [activeRoutineTimer, setActiveRoutineTimer] = useState<ActiveRoutineTimer | null>(() => {
    try {
      const saved = localStorage.getItem('beeyou_active_routine_timer');
      if (saved) {
        const parsed: ActiveRoutineTimer = JSON.parse(saved);
        if (parsed && parsed.routineId) {
          if (parsed.isRunning) {
            const now = Date.now();
            const remaining = Math.max(0, Math.round((parsed.targetEndTime - now) / 1000));
            if (remaining > 0) {
              return {
                ...parsed,
                secondsLeft: remaining,
                isRunning: true,
                isWaitingForNext: false,
              };
            } else {
              // Timer elapsed while away / app was closed
              return {
                ...parsed,
                secondsLeft: 0,
                isRunning: false,
                isWaitingForNext: true,
              };
            }
          }
          return parsed;
        }
      }
    } catch {}
    return null;
  });

  // Persist routine timer state whenever it changes
  useEffect(() => {
    try {
      if (activeRoutineTimer) {
        localStorage.setItem('beeyou_active_routine_timer', JSON.stringify(activeRoutineTimer));
      } else {
        localStorage.removeItem('beeyou_active_routine_timer');
      }
    } catch {}

    // Universal Smartwatch Sync Engine synchronization
    if (activeRoutineTimer) {
      const routine = routines.find((r) => r.id === activeRoutineTimer.routineId);
      if (routine) {
        const step = routine.steps[activeRoutineTimer.stepIndex] || routine.steps[0];
        updateWatchSyncState({
          activeRoutine: {
            routineId: routine.id,
            routineTitle: routine.title,
            stepIndex: activeRoutineTimer.stepIndex,
            totalSteps: routine.steps.length,
            currentStepId: step?.id,
            currentStepTitle: step?.title || 'Routine Task',
            currentStepEmoji: step?.emoji || '📋',
            durationSeconds: activeRoutineTimer.totalSeconds,
            secondsLeft: activeRoutineTimer.secondsLeft,
            targetEndTime: activeRoutineTimer.targetEndTime,
            isRunning: activeRoutineTimer.isRunning,
            isPaused: !activeRoutineTimer.isRunning,
          },
        }).catch(() => {});
      }
    } else {
      updateWatchSyncState({ activeRoutine: null }).catch(() => {});
    }
  }, [activeRoutineTimer, routines]);

  // Central timer tick countdown using Date.now() timestamp math (immune to browser timer throttling)
  useEffect(() => {
    if (!activeRoutineTimer || !activeRoutineTimer.isRunning) return;

    const interval = setInterval(() => {
      setActiveRoutineTimer((prev) => {
        if (!prev || !prev.isRunning) return prev;
        const now = Date.now();
        const remaining = Math.max(0, Math.round((prev.targetEndTime - now) / 1000));

        if (remaining <= 0) {
          if (autoAdvanceRef.current) {
            setTimeout(() => {
              advanceRoutineTimerStep(true);
            }, 0);
            return {
              ...prev,
              secondsLeft: 0,
              isRunning: false,
              isWaitingForNext: false,
            };
          }
          if (soundEffects) {
            const savedAlert = (typeof window !== 'undefined' ? (localStorage.getItem('beeyou_timer_alert_sound') as TimerAlertSound) : null) || 'gentle_chime';
            startTimerAlertLoop(savedAlert);
          }
          return {
            ...prev,
            secondsLeft: 0,
            isRunning: false,
            isWaitingForNext: true,
          };
        }

        if (remaining !== prev.secondsLeft) {
          return {
            ...prev,
            secondsLeft: remaining,
          };
        }

        return prev;
      });
    }, 500);

    return () => clearInterval(interval);
  }, [activeRoutineTimer?.isRunning, activeRoutineTimer?.targetEndTime, soundEffects]);

  // Immediately re-sync real elapsed time when returning from another tab, app, or sleep
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        setActiveRoutineTimer((prev) => {
          if (!prev || !prev.isRunning) return prev;
          const now = Date.now();
          const remaining = Math.max(0, Math.round((prev.targetEndTime - now) / 1000));
          if (remaining <= 0) {
            if (autoAdvanceRef.current) {
              setTimeout(() => {
                advanceRoutineTimerStep(true);
              }, 0);
              return {
                ...prev,
                secondsLeft: 0,
                isRunning: false,
                isWaitingForNext: false,
              };
            }
            if (soundEffects) {
              const savedAlert = (typeof window !== 'undefined' ? (localStorage.getItem('beeyou_timer_alert_sound') as TimerAlertSound) : null) || 'gentle_chime';
              startTimerAlertLoop(savedAlert);
            }
            return {
              ...prev,
              secondsLeft: 0,
              isRunning: false,
              isWaitingForNext: true,
            };
          }
          return {
            ...prev,
            secondsLeft: remaining,
          };
        });
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
      window.addEventListener('focus', handleVisibilityOrFocus);
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
        window.removeEventListener('focus', handleVisibilityOrFocus);
      }
      stopTimerAlertLoop();
    };
  }, [soundEffects]);

  const toggleRoutineStep = (routineId: string, stepId: string) => {
    triggerHaptic('light');
    if (soundEffects) playChime('tap');
    setRoutines((prev) => {
      const routineIndex = prev.findIndex(
        (r) => r.id === routineId || r.title.toLowerCase() === routineId.toLowerCase()
      );
      if (routineIndex === -1) return prev;

      const targetRoutine = prev[routineIndex];
      let currentSteps = targetRoutine.steps || [];

      if (currentSteps.length === 0) {
        currentSteps = [];
      }

      // Step 1: Exact match on s.id
      let targetIndex = currentSteps.findIndex((s) => s.id === stepId);

      // Step 2: Match on step title
      if (targetIndex === -1) {
        targetIndex = currentSteps.findIndex(
          (s) => s.title.toLowerCase() === stepId.toLowerCase()
        );
      }

      // Step 3: Match on exact numeric index string (e.g. "0", "1", "2")
      if (targetIndex === -1 && /^\d+$/.test(stepId)) {
        const num = parseInt(stepId, 10);
        if (num >= 0 && num < currentSteps.length) {
          targetIndex = num;
        }
      }

      // Step 4: Match trailing -N index (e.g. "step-0", "st-0")
      if (targetIndex === -1) {
        const trailingMatch = stepId.match(/-(\d+)$/);
        if (trailingMatch) {
          const num = parseInt(trailingMatch[1], 10);
          if (num >= 0 && num < currentSteps.length) {
            targetIndex = num;
          }
        }
      }

      if (targetIndex === -1) return prev;

      const targetStep = currentSteps[targetIndex];
      const willBeCompleted = !targetStep.completed;

      const newSteps = currentSteps.map((s, idx) => {
        if (idx === targetIndex) {
          return {
            ...s,
            completed: willBeCompleted,
            skippedForRest: willBeCompleted ? s.skippedForRest : false,
          };
        }
        return s;
      });

      const updatedStep = newSteps[targetIndex];
      const updatedRoutine = { ...targetRoutine, steps: newSteps, updatedAt: Date.now() };
      const nextRoutines = [...prev];
      nextRoutines[routineIndex] = updatedRoutine;

      try {
        localStorage.setItem('beeyou_routines', JSON.stringify(nextRoutines));
      } catch {}

      if (onStepToggled) {
        onStepToggled(updatedRoutine, updatedStep, willBeCompleted);
      }

      const wasAllCompleted = currentSteps.length > 0 && currentSteps.every((s) => s.completed);
      const isNowAllCompleted = newSteps.length > 0 && newSteps.every((s) => s.completed);
      if (isNowAllCompleted && !wasAllCompleted) {
        triggerHaptic('success');
        if (soundEffects) {
          playChime('complete');
        }
        try {
          const todayStr = getLocalDateKey();
          const rawHist = localStorage.getItem('beeyou_routine_completion_history');
          const hist: RoutineCompletionRecord[] = rawHist ? JSON.parse(rawHist) : [];
          const activeProfId = activeProfileId || (typeof localStorage !== 'undefined' ? localStorage.getItem('beeyou_active_profile_id') : undefined) || 'default';
          hist.push({
            id: `comp-${Date.now()}`,
            routineId: updatedRoutine.id,
            routineTitle: updatedRoutine.title,
            dateStr: todayStr,
            timestamp: Date.now(),
            childProfileId: activeProfId,
            profileId: activeProfId,
          });
          const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
          const pruned = hist.filter((h) => h.timestamp > cutoff);
          localStorage.setItem('beeyou_routine_completion_history', JSON.stringify(pruned));
          setRoutineStreakStats(computeRoutineStreakStats(activeProfId));
        } catch {}

        if (onRoutineCompleted) {
          setTimeout(() => {
            onRoutineCompleted(updatedRoutine);
          }, 350);
        }
      } else {
        triggerHaptic('light');
        if (soundEffects) {
          playChime(willBeCompleted ? 'star' : 'tap');
        }
      }

      return nextRoutines;
    });
  };

  // Listen for actions dispatched from the smartwatch (Wear OS, Apple Watch, etc.)
  useEffect(() => {
    return subscribeToWatchActions((action) => {
      if (action.type === 'COMPLETE_ROUTINE_STEP') {
        const rId = action.payload?.routineId || activeRoutineTimer?.routineId;
        const targetRoutine = routines.find((r) => r.id === rId);
        if (targetRoutine && targetRoutine.steps) {
          const stepIdx = action.payload?.stepIndex ?? activeRoutineTimer?.stepIndex ?? 0;
          const targetStep = targetRoutine.steps[stepIdx];
          if (targetStep && !targetStep.completed) {
            toggleRoutineStep(targetRoutine.id, targetStep.id);
          }
        }
      }
    });
  }, [routines, activeRoutineTimer]);

  const skipRoutineStepForRest = (routineId: string, stepId: string) => {
    triggerHaptic('light');
    if (soundEffects) playChime('tap');
    setRoutines((prev) => {
      const routineIndex = prev.findIndex(
        (r) => r.id === routineId || r.title.toLowerCase() === routineId.toLowerCase()
      );
      if (routineIndex === -1) return prev;

      const targetRoutine = prev[routineIndex];
      const currentSteps = targetRoutine.steps || [];
      const targetIndex = currentSteps.findIndex((s) => s.id === stepId);
      if (targetIndex === -1) return prev;

      const targetStep = currentSteps[targetIndex];
      const updatedStep: VisualScheduleStep = {
        ...targetStep,
        completed: true,
        skippedForRest: true,
      };

      const newSteps = currentSteps.map((s, idx) =>
        idx === targetIndex ? updatedStep : s
      );

      const updatedRoutine = { ...targetRoutine, steps: newSteps, updatedAt: Date.now() };
      const nextRoutines = [...prev];
      nextRoutines[routineIndex] = updatedRoutine;

      try {
        localStorage.setItem('beeyou_routines', JSON.stringify(nextRoutines));
      } catch {}

      if (onStepToggled) {
        onStepToggled(updatedRoutine, updatedStep, true);
      }

      return nextRoutines;
    });
  };

  const startRoutineTimer = (routine: Routine, stepIndex?: number) => {
    const targetIdx =
      stepIndex !== undefined
        ? stepIndex
        : Math.max(0, routine.steps.findIndex((s) => !s.completed));
    const step = routine.steps[targetIdx] || routine.steps[0];
    const duration = step ? (step.durationMin || 5) * 60 : 300;
    const now = Date.now();
    stopTimerAlertLoop();

    setActiveRoutineTimer({
      routineId: routine.id,
      stepIndex: targetIdx,
      stepId: step?.id,
      totalSeconds: duration,
      secondsLeft: duration,
      targetEndTime: now + duration * 1000,
      isRunning: true,
      isWaitingForNext: false,
    });
    if (soundEffects) playChime('tap');
  };

  const selectRoutineTimerStep = (routine: Routine, stepIndex: number) => {
    stopTimerAlertLoop();
    const step = routine.steps[stepIndex];
    if (!step) return;
    const duration = (step.durationMin || 5) * 60;
    const now = Date.now();

    setActiveRoutineTimer({
      routineId: routine.id,
      stepIndex,
      stepId: step.id,
      totalSeconds: duration,
      secondsLeft: duration,
      targetEndTime: now + duration * 1000,
      isRunning: true,
      isWaitingForNext: false,
    });
    if (soundEffects) playChime('tap');
  };

  const toggleRoutineTimerPlayPause = () => {
    stopTimerAlertLoop();
    setActiveRoutineTimer((prev) => {
      if (!prev) return null;
      if (prev.isRunning) {
        // Pause
        if (soundEffects) playChime('tap');
        return {
          ...prev,
          isRunning: false,
          pausedSecondsLeft: prev.secondsLeft,
        };
      } else {
        // Resume
        if (soundEffects) playChime('tap');
        const now = Date.now();
        const sec = prev.secondsLeft > 0 ? prev.secondsLeft : prev.totalSeconds;
        return {
          ...prev,
          isRunning: true,
          isWaitingForNext: false,
          secondsLeft: sec,
          targetEndTime: now + sec * 1000,
        };
      }
    });
  };

  const addRoutineTimerGraceTime = (addedSeconds: number = 120) => {
    stopTimerAlertLoop();
    setActiveRoutineTimer((prev) => {
      if (!prev) return null;
      if (soundEffects) playChime('tap');
      const newSec = prev.secondsLeft + addedSeconds;
      const newTotal = Math.max(prev.totalSeconds, newSec);
      const newEnd = prev.isRunning
        ? prev.targetEndTime + addedSeconds * 1000
        : Date.now() + newSec * 1000;
      return {
        ...prev,
        secondsLeft: newSec,
        totalSeconds: newTotal,
        targetEndTime: newEnd,
      };
    });
  };

  const advanceRoutineTimerStep = (markDone: boolean = true) => {
    if (isAdvancingStepRef.current) return;
    isAdvancingStepRef.current = true;
    setTimeout(() => {
      isAdvancingStepRef.current = false;
    }, 400);

    stopTimerAlertLoop();
    if (!activeRoutineTimer) return;
    const routine = routines.find((r) => r.id === activeRoutineTimer.routineId);
    if (!routine) {
      setActiveRoutineTimer(null);
      return;
    }

    const currentStep = routine.steps[activeRoutineTimer.stepIndex];
    if (markDone && currentStep && !currentStep.completed) {
      toggleRoutineStep(routine.id, currentStep.id);
    }

    if (activeRoutineTimer.stepIndex + 1 < routine.steps.length) {
      const nextIdx = activeRoutineTimer.stepIndex + 1;
      const nextStep = routine.steps[nextIdx];
      const nextDuration = (nextStep?.durationMin || 5) * 60;
      setActiveRoutineTimer({
        routineId: routine.id,
        stepIndex: nextIdx,
        stepId: nextStep?.id,
        totalSeconds: nextDuration,
        secondsLeft: nextDuration,
        targetEndTime: Date.now() + nextDuration * 1000,
        isRunning: autoAdvanceRef.current,
        isWaitingForNext: !autoAdvanceRef.current,
      });
    } else {
      // Routine completed!
      setActiveRoutineTimer(null);
    }
  };

  const startRoutineTimerWhenReady = () => {
    stopTimerAlertLoop();
    setActiveRoutineTimer((prev) => {
      if (!prev) return null;
      if (soundEffects) playChime('tap');
      const now = Date.now();
      const sec = prev.secondsLeft > 0 ? prev.secondsLeft : prev.totalSeconds;
      return {
        ...prev,
        isRunning: true,
        isWaitingForNext: false,
        targetEndTime: now + sec * 1000,
      };
    });
  };

  const stopRoutineTimer = () => {
    stopTimerAlertLoop();
    setActiveRoutineTimer(null);
    try {
      localStorage.removeItem('beeyou_active_routine_timer');
    } catch {}
  };

  const resetRoutine = (routineId: string) => {
    if (soundEffects) playChime('clear');
    setRoutines((prev) =>
      prev.map((r) =>
        r.id === routineId
          ? {
              ...r,
              steps: r.steps.map((s) => ({ ...s, completed: false })),
              firstThen: r.firstThen
                ? { ...r.firstThen, completedFirst: false, completedThen: false }
                : undefined,
              updatedAt: Date.now(),
            }
          : r
      )
    );
  };

  const addRoutine = (routine: Omit<Routine, 'id'> & { id?: string }): Routine => {
    if (!canCaregiverEditRoutines()) {
      console.warn('[Security] Caregiver permission denied: cannot add routines.');
      return routines[0] || (routine as Routine);
    }
    if (isPremium === false && routines.length >= 1) {
      if (triggerUpgrade) {
        triggerUpgrade('BeeYou Basic includes 1 free daily active routine. Upgrade to BeeYou Plus to unlock our library of pre-built 1-tap routine packs and unlimited routines!');
      }
      return routines[0];
    }
    const newR: Routine = {
      id: routine.id || `routine-${Date.now()}`,
      assignedDays:
        routine.assignedDays && routine.assignedDays.length > 0
          ? routine.assignedDays
          : [0, 1, 2, 3, 4, 5, 6],
      ...routine,
      updatedAt: routine.updatedAt || Date.now(),
    };
    clearDeletedRoutineId(newR.id);
    setRoutines((prev) => {
      const exists = prev.some((r) => r.id === newR.id);
      const updated = exists ? prev.map((r) => (r.id === newR.id ? newR : r)) : [...prev, newR];
      try {
        localStorage.setItem('beeyou_routines', JSON.stringify(updated));
        localStorage.setItem('beeyou_routines_customized', 'true');
      } catch {}
      pushFamilyStateUpdate({
        routines: updated,
        deletedRoutineIds: Array.from(getDeletedRoutineIds()),
      });
      return updated;
    });
    if (soundEffects) playChime('star');
    return newR;
  };

  const updateRoutine = (routine: Routine) => {
    if (!canCaregiverEditRoutines()) {
      console.warn('[Security] Caregiver permission denied: cannot edit routines.');
      return;
    }
    clearDeletedRoutineId(routine.id);
    const routineWithTimestamp: Routine = {
      ...routine,
      updatedAt: Date.now(),
    };
    setRoutines((prev) => {
      const exists = prev.some((r) => r.id === routineWithTimestamp.id);
      const updated = exists
        ? prev.map((r) => (r.id === routineWithTimestamp.id ? routineWithTimestamp : r))
        : [...prev, routineWithTimestamp];
      try {
        localStorage.setItem('beeyou_routines', JSON.stringify(updated));
        localStorage.setItem('beeyou_routines_customized', 'true');
      } catch {}
      pushFamilyStateUpdate({
        routines: updated,
        deletedRoutineIds: Array.from(getDeletedRoutineIds()),
      });
      return updated;
    });
  };

  const deleteRoutine = (id: string) => {
    if (!canCaregiverEditRoutines()) {
      console.warn('[Security] Caregiver permission denied: cannot delete routines.');
      return;
    }
    recordDeletedRoutineId(id);
    setRoutines((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      try {
        localStorage.setItem('beeyou_routines', JSON.stringify(updated));
        localStorage.setItem('beeyou_routines_customized', 'true');
      } catch {}
      pushFamilyStateUpdate({
        routines: updated,
        deletedRoutineIds: Array.from(getDeletedRoutineIds()),
      });
      return updated;
    });
  };

  const toggleFirstThen = (routineId: string, part: 'first' | 'then') => {
    if (soundEffects) playChime('tap');
    setRoutines((prev) =>
      prev.map((r) => {
        if (r.id !== routineId || !r.firstThen) return r;
        const updated = { ...r.firstThen };
        if (part === 'first') updated.completedFirst = !updated.completedFirst;
        if (part === 'then') updated.completedThen = !updated.completedThen;
        if (updated.completedFirst && updated.completedThen) {
          if (soundEffects) playChime('complete');
        }
        return { ...r, firstThen: updated, updatedAt: Date.now() };
      })
    );
  };

  const applyPlansChangedToRoutine = (data?: Partial<PlansChangedState>) => {
    const target = data ? { ...plansChanged, ...data } : plansChanged;
    if (!target.newSteps || target.newSteps.length === 0) return;

    const newRoutineId = 'routine-plans-changed';
    const updatedPlanRoutine: Routine = {
      id: newRoutineId,
      title: `New Plan: ${target.newPlanTitle || 'Updated Schedule'}`,
      category: 'special',
      emoji: 'star',
      time: target.newSteps[0]?.time || 'Now',
      updatedAt: Date.now(),
      firstThen: {
        first: target.newSteps[0]?.title || 'First step',
        firstEmoji: target.newSteps[0]?.emoji || '/assets/stickers/star_gold.webp',
        then: target.newSteps[1]?.title || 'Next step',
        thenEmoji: target.newSteps[1]?.emoji || '/assets/stickers/star_gold.webp',
        completedFirst: false,
        completedThen: false,
      },
      steps: target.newSteps.map((step, idx) => ({
        id: `pc-step-${idx}-${Date.now()}`,
        title: step.title,
        instruction: `Step ${idx + 1} of our updated plan`,
        durationMin: 15,
        completed: false,
        emoji: step.emoji || '/assets/stickers/star_gold.webp',
        time: step.time,
      })),
    };

    setRoutines((prev) => {
      let nextRoutines = [...prev];

      // If a specific routine was targeted:
      if (target.targetRoutineId) {
        const targetIdx = nextRoutines.findIndex((r) => r.id === target.targetRoutineId);
        if (targetIdx >= 0) {
          const origRoutine = nextRoutines[targetIdx];

          if (target.targetStepId) {
            // Replace a specific step in the routine
            const newSteps = origRoutine.steps.flatMap((st) => {
              if (st.id === target.targetStepId) {
                return target.newSteps.map((ns, i) => ({
                  id: `replacement-${st.id}-${i}-${Date.now()}`,
                  title: ns.title,
                  instruction: `Replacement for ${st.title}`,
                  durationMin: 15,
                  completed: false,
                  emoji: ns.emoji || '/assets/stickers/star_gold.webp',
                  time: ns.time || st.time,
                }));
              }
              return [st];
            });
            nextRoutines[targetIdx] = {
              ...origRoutine,
              title: `${origRoutine.title} (Updated)`,
              steps: newSteps,
              updatedAt: Date.now(),
            };
          } else {
            // Replace the entire routine
            nextRoutines[targetIdx] = {
              ...origRoutine,
              title: `New Plan: ${target.newPlanTitle || origRoutine.title}`,
              time: target.newSteps[0]?.time || origRoutine.time,
              updatedAt: Date.now(),
              steps: target.newSteps.map((step, idx) => ({
                id: `pc-step-${idx}-${Date.now()}`,
                title: step.title,
                instruction: `Step ${idx + 1} of our updated plan`,
                durationMin: 15,
                completed: false,
                emoji: step.emoji || '/assets/stickers/star_gold.webp',
                time: step.time,
              })),
            };
          }
        }
      }

      // Also ensure the prominent "routine-plans-changed" appears in today's active schedule
      const idx = nextRoutines.findIndex((r) => r.id === newRoutineId);
      if (idx >= 0) {
        nextRoutines[idx] = updatedPlanRoutine;
      } else {
        nextRoutines = [updatedPlanRoutine, ...nextRoutines];
      }

      try {
        localStorage.setItem('beeyou_routines', JSON.stringify(nextRoutines));
      } catch {}
      pushFamilyStateUpdate({ routines: nextRoutines });

      return nextRoutines;
    });

    if (soundEffects) playChime('complete');
  };

  const activatePlansChanged = (data: Partial<PlansChangedState>) => {
    const shouldBeActive = data.active !== undefined ? Boolean(data.active) : true;
    const nextState: PlansChangedState = {
      ...plansChanged,
      ...data,
      active: shouldBeActive,
    };
    try {
      localStorage.setItem('beeyou_plans_changed', JSON.stringify(nextState));
    } catch {}
    setPlansChanged(nextState);
    if (shouldBeActive) {
      applyPlansChangedToRoutine(nextState);
      setShowPlansChangedModal(true);
      if (soundEffects) playChime('tap');
    } else {
      setShowPlansChangedModal(false);
    }
  };

  const syncRemotePlansChanged = (data: Partial<PlansChangedState>) => {
    setPlansChanged((prev) => {
      const isNewlyActive = Boolean(data.active) && !prev.active;
      const nextState: PlansChangedState = {
        ...prev,
        ...data,
        active: Boolean(data.active),
      };
      try {
        localStorage.setItem('beeyou_plans_changed', JSON.stringify(nextState));
      } catch {}
      if (isNewlyActive) {
        applyPlansChangedToRoutine(nextState);
        setShowPlansChangedModal(true);
        if (soundEffects) playChime('tap');
      } else if (data.active === false) {
        setShowPlansChangedModal(false);
      }
      return nextState;
    });
  };

  const dismissPlansChanged = () => {
    const nextState: PlansChangedState = { ...plansChanged, active: false };
    try {
      localStorage.setItem('beeyou_plans_changed', JSON.stringify(nextState));
    } catch {}
    setPlansChanged(nextState);
    setShowPlansChangedModal(false);
  };

  const resetRoutines = () => {
    try {
      localStorage.removeItem('beeyou_schedule_setup_completed');
      localStorage.removeItem('beeyou_routines_customized');
      localStorage.setItem('beeyou_routines', JSON.stringify([]));
    } catch {}
    setRoutines([]);
  };

  const getRoutineAdherenceStats = () => {
    let totalSteps = 0;
    let completedSteps = 0;
    let skippedForRestSteps = 0;
    const skippedList: Array<{ routineTitle: string; stepTitle: string; stepEmoji: string }> = [];

    (routines || []).forEach((r) => {
      (r.steps || []).forEach((s) => {
        totalSteps++;
        if (s.completed) {
          completedSteps++;
          if (s.skippedForRest) {
            skippedForRestSteps++;
            skippedList.push({
              routineTitle: r.title,
              stepTitle: s.title,
              stepEmoji: s.emoji,
            });
          }
        }
      });
    });

    const completionRatePercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
    return {
      totalStepsToday: totalSteps,
      completedStepsToday: completedSteps,
      skippedForRestStepsToday: skippedForRestSteps,
      completionRatePercent,
      skippedStepsList: skippedList,
    };
  };

  return {
    routines,
    setRoutines,
    resetRoutines,
    showScheduleSetupModal,
    setShowScheduleSetupModal,
    activeRoutineTimer,
    startRoutineTimer,
    selectRoutineTimerStep,
    toggleRoutineTimerPlayPause,
    advanceRoutineTimerStep,
    addRoutineTimerGraceTime,
    startRoutineTimerWhenReady,
    stopRoutineTimer,
    plansChanged,
    setPlansChanged,
    showMyDayGuideModal,
    setShowMyDayGuideModal,
    showPlansChangedModal,
    setShowPlansChangedModal,
    showMorningBrief,
    setShowMorningBrief,
    toggleRoutineStep,
    skipRoutineStepForRest,
    resetRoutine,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    toggleFirstThen,
    applyPlansChangedToRoutine,
    activatePlansChanged,
    syncRemotePlansChanged,
    dismissPlansChanged,
    isLowSpoonMode,
    setIsLowSpoonMode,
    lowSpoonViewFilter,
    setLowSpoonViewFilter,
    toggleLowSpoonMode,
    autoAdvanceRoutineSteps,
    toggleAutoAdvanceRoutineSteps,
    routineStreakStats,
    getRoutineAdherenceStats,
  };
}
