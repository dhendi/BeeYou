import { useState, useEffect } from 'react';
import {
  EmergencySensorySettings,
  FivePointScaleSettings,
  FivePointLevelConfig,
  DecisionWheelConfig,
  DecisionWheelOption,
  CommunicationPassport,
  SpoonBudgetEntry,
  SpoonToast,
  Routine,
  VisualScheduleStep,
} from '../types';
import { playChime, stopSoundscape, stopSpeaking } from '../utils/audio';
import { sendEmergencySafeModeEvent } from '../services/caregiverSync';
import { resolveActiveProfileId } from '../services/profileAttribution';
import { deductStepSpoons, refundStepSpoons, rechargeSpoons } from '../utils/spoonHelper';
import { getLocalDateKey } from '../utils/dateHelper';

interface UseSensoryToolsStateProps {
  childName: string;
  soundEffects: boolean;
  activeProfileId?: string;
}

const DEFAULT_FIVE_POINT_LEVELS: FivePointLevelConfig[] = [
  {
    level: 1,
    label: 'Calm & Happy',
    emoji: '1',
    color: 'bg-green-400',
    textColor: 'text-green-900',
    bodyFeelings: 'Body feels relaxed. Breathing is slow and easy. Muscles are loose.',
    actions: [{ label: 'Keep going!', emoji: '' }, { label: 'Share something nice', emoji: '' }],
  },
  {
    level: 2,
    label: 'Okay / A Little Wiggly',
    emoji: '2',
    color: 'bg-lime-400',
    textColor: 'text-lime-900',
    bodyFeelings: 'A tiny bit excited or distracted. Body is mostly comfortable.',
    actions: [{ label: 'Take 2 deep breaths', emoji: '' }, { label: 'Wiggle your fingers', emoji: '' }],
  },
  {
    level: 3,
    label: 'Medium / Uneasy',
    emoji: '3',
    color: 'bg-yellow-400',
    textColor: 'text-yellow-900',
    bodyFeelings: 'Heart might beat faster. Feeling tense, anxious, or frustrated.',
    actions: [{ label: 'Try box breathing', emoji: '' }, { label: 'Squeeze a fidget', emoji: '' }],
  },
  {
    level: 4,
    label: 'Very Upset',
    emoji: '4',
    color: 'bg-orange-400',
    textColor: 'text-orange-900',
    bodyFeelings: 'Lots of tension. Might want to yell or run away. Hard to think clearly.',
    actions: [{ label: 'Go to quiet space', emoji: '' }, { label: 'Use Coping Toolkit', emoji: '' }],
  },
  {
    level: 5,
    label: 'Completely Overwhelmed',
    emoji: '5',
    color: 'bg-red-500',
    textColor: 'text-red-100',
    bodyFeelings: "Out of control. Very hard to listen or stop. Body may feel like it's going to explode.",
    actions: [{ label: 'Press Emergency Button', emoji: '' }, { label: 'Ask for help now', emoji: '' }],
  },
];

const DEFAULT_WHEEL_OPTIONS: DecisionWheelOption[] = [
  { id: 'opt-1', label: 'Watch Movie', emoji: '', color: '#6366f1' },
  { id: 'opt-2', label: 'Play Outside', emoji: '', color: '#10b981' },
  { id: 'opt-3', label: 'Draw & Paint', emoji: '', color: '#f59e0b' },
  { id: 'opt-4', label: 'Read a Book', emoji: '', color: '#3b82f6' },
  { id: 'opt-5', label: 'Build Legos', emoji: '', color: '#ec4899' },
  { id: 'opt-6', label: 'Listen Music', emoji: '', color: '#8b5cf6' },
];

export function useSensoryToolsState({ childName, soundEffects, activeProfileId }: UseSensoryToolsStateProps) {
  // 1. Emergency Sensory Mode
  const [emergencyMode, setEmergencyModeState] = useState<EmergencySensorySettings>(() => {
    try {
      const saved = localStorage.getItem('beeyou_emergency_mode');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.preferredSoundscapeVolume === 'number' && parsed.preferredSoundscapeVolume < 0.25) {
          parsed.preferredSoundscapeVolume = 0.65;
        }
        return parsed;
      }
    } catch (e) {}
    return {
      isActive: false,
      preferredSoundscape: 'stream',
      preferredSoundscapeVolume: 0.65,
      pingCaregiverOnActivate: true,
    };
  });
  const [showEmergencyModal, setShowEmergencyModal] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_emergency_mode', JSON.stringify(emergencyMode));
    } catch (e) {}
  }, [emergencyMode]);

  const setEmergencyMode = (val: Partial<EmergencySensorySettings>) => {
    setEmergencyModeState((prev) => ({ ...prev, ...val }));
  };

  // Sensory Safe Mode
  const [isSafeModeActive, setIsSafeModeActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_safe_mode_active') === 'true';
    } catch {
      return false;
    }
  });

  const activateSafeMode = () => {
    stopSoundscape();
    stopSpeaking();
    const timestamp = new Date().toISOString();
    setIsSafeModeActive(true);
    setShowEmergencyModal(true);
    setEmergencyModeState((prev) => ({ ...prev, isActive: true, activatedAt: timestamp }));
    try {
      localStorage.setItem('beeyou_safe_mode_active', 'true');
    } catch {}

    const resolvedProfId = resolveActiveProfileId(activeProfileId) || undefined;
    sendEmergencySafeModeEvent({
      childName: childName || 'Child',
      childProfileId: resolvedProfId,
      activatedAt: timestamp,
      reason: 'Sensory Safe Mode Activated (Overload Shield)',
    }).catch((err) => {
      console.warn('Failed to send silent safe mode event:', err);
    });
  };

  const deactivateSafeMode = () => {
    setIsSafeModeActive(false);
    setShowEmergencyModal(false);
    setEmergencyModeState((prev) => ({ ...prev, isActive: false }));
    try {
      localStorage.removeItem('beeyou_safe_mode_active');
    } catch {}
  };

  const activateEmergencyMode = () => {
    stopSoundscape();
    stopSpeaking();
    const timestamp = new Date().toISOString();
    setEmergencyModeState((prev) => ({ ...prev, isActive: true, activatedAt: timestamp }));
    setShowEmergencyModal(true);
    setIsSafeModeActive(true);
    try {
      localStorage.setItem('beeyou_safe_mode_active', 'true');
    } catch {}
    const resolvedProfId = resolveActiveProfileId(activeProfileId) || undefined;
    sendEmergencySafeModeEvent({
      childName: childName || 'Child',
      childProfileId: resolvedProfId,
      activatedAt: timestamp,
      reason: 'Sensory Emergency Mode Activated',
    }).catch((err) => {
      console.warn('Failed to send silent emergency mode event:', err);
    });
  };

  const deactivateEmergencyMode = () => {
    setEmergencyModeState((prev) => ({ ...prev, isActive: false }));
    setShowEmergencyModal(false);
    setIsSafeModeActive(false);
    try {
      localStorage.removeItem('beeyou_safe_mode_active');
    } catch {}
  };

  // 2. 5-Point Scale
  const [fivePointSettings, setFivePointSettings] = useState<FivePointScaleSettings>(() => {
    try {
      const saved = localStorage.getItem('beeyou_five_point');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.levels)) {
          parsed.levels = parsed.levels.map((l: FivePointLevelConfig, idx: number) => {
            const def = DEFAULT_FIVE_POINT_LEVELS[idx] || DEFAULT_FIVE_POINT_LEVELS[0];
            const isCorrupted = !l.emoji || l.emoji.includes('\u00f0') || l.emoji.includes('dY');
            const cleanEmoji = isCorrupted ? def.emoji : l.emoji;
            const cleanActions = (l.actions || def.actions).map((act, aIdx) => {
              const defAct = def.actions[aIdx] || { label: act.label, emoji: '' };
              const actCorrupted = !act.emoji || act.emoji.includes('\u00f0') || act.emoji.includes('dY');
              return {
                label: act.label || defAct.label,
                emoji: actCorrupted ? defAct.emoji : act.emoji,
              };
            });
            return {
              ...l,
              emoji: cleanEmoji,
              actions: cleanActions,
            };
          });
          return parsed;
        }
      }
    } catch (e) {}
    return { levels: DEFAULT_FIVE_POINT_LEVELS, showOnChildHome: true };
  });
  const [showFivePointModal, setShowFivePointModal] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_five_point', JSON.stringify(fivePointSettings));
    } catch (e) {}
  }, [fivePointSettings]);

  const updateFivePointSettings = (updates: Partial<FivePointScaleSettings>) => {
    setFivePointSettings((prev) => ({ ...prev, ...updates }));
  };

  const updateFivePointLevel = (level: number, updates: Partial<FivePointLevelConfig>) => {
    setFivePointSettings((prev) => ({
      ...prev,
      levels: prev.levels.map((l) => (l.level === level ? { ...l, ...updates } : l)),
    }));
  };

  // 3. Decision Wheel
  const [decisionWheelConfig, setDecisionWheelConfig] = useState<DecisionWheelConfig>(() => {
    try {
      const saved = localStorage.getItem('beeyou_decision_wheel');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.options)) {
          parsed.options = parsed.options.map((opt: DecisionWheelOption) => ({
            ...opt,
            emoji: '',
          }));
          return parsed;
        }
      }
    } catch (e) {}
    return { options: DEFAULT_WHEEL_OPTIONS };
  });
  const [showDecisionWheelModal, setShowDecisionWheelModal] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_decision_wheel', JSON.stringify(decisionWheelConfig));
    } catch (e) {}
  }, [decisionWheelConfig]);

  const updateDecisionWheelConfig = (config: Partial<DecisionWheelConfig>) => {
    setDecisionWheelConfig((prev) => ({ ...prev, ...config }));
  };

  // 4. Communication Passport
  const [communicationPassport, setCommunicationPassport] = useState<CommunicationPassport>(() => {
    try {
      const saved = localStorage.getItem('beeyou_passport');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      communicationStyle: 'I use AAC to communicate. Please be patient and give me time to respond.',
      sensoryTriggers: ['loud noises', 'bright lights', 'unexpected changes'],
      whatHelps: ['quiet space', 'visual schedule', 'fidget toy', 'warning before transitions'],
      specialInterests: [],
      comfortItems: [],
      emergencyNote: '',
    };
  });
  const [showPassportModal, setShowPassportModal] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_passport', JSON.stringify(communicationPassport));
    } catch (e) {}
  }, [communicationPassport]);

  const updateCommunicationPassport = (updates: Partial<CommunicationPassport>) => {
    setCommunicationPassport((prev) => ({ ...prev, ...updates }));
  };

  // 5. Spoon Theory Budget
  const [spoonEntries, setSpoonEntries] = useState<SpoonBudgetEntry[]>(() => {
    try {
      const saved = localStorage.getItem('beeyou_spoon_entries');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });
  const [showSpoonModal, setShowSpoonModal] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_spoon_entries', JSON.stringify(spoonEntries));
    } catch (e) {}
  }, [spoonEntries]);

  const addSpoonEntry = (entry: Omit<SpoonBudgetEntry, 'id'>) => {
    const activeProfId = entry.childProfileId || resolveActiveProfileId(activeProfileId) || undefined;
    setSpoonEntries((prev) => [
      {
        ...entry,
        childProfileId: activeProfId,
        profileId: activeProfId,
        id: `spoon-${Date.now()}`,
      },
      ...prev.slice(0, 29),
    ]);
  };

  const updateSpoonEntry = (id: string, updates: Partial<SpoonBudgetEntry>) => {
    setSpoonEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
  };

  const getTodaySpoonEntry = (filterChildProfileId?: string): SpoonBudgetEntry | null => {
    const todayStr = getLocalDateKey();
    const activeProfId = filterChildProfileId || resolveActiveProfileId(activeProfileId);
    return spoonEntries.find((e) => e.date === todayStr && (!activeProfId || (e.childProfileId || e.profileId) === activeProfId)) || null;
  };

  // Adaptive Spoon Depletion (auto-sync with routines)
  const [adaptiveSpoonDepletion, setAdaptiveSpoonDepletion] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('beeyou_adaptive_spoon_depletion');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_adaptive_spoon_depletion', String(adaptiveSpoonDepletion));
    } catch {}
  }, [adaptiveSpoonDepletion]);

  const [lastSpoonToast, setLastSpoonToast] = useState<SpoonToast | null>(null);

  useEffect(() => {
    if (!lastSpoonToast) return;
    const timer = setTimeout(() => {
      setLastSpoonToast(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [lastSpoonToast]);

  const dismissSpoonToast = () => setLastSpoonToast(null);

  const recordStepSpoonTransition = (
    routine: Routine,
    step: VisualScheduleStep,
    willBeCompleted: boolean
  ) => {
    if (!adaptiveSpoonDepletion) return;

    const current = getTodaySpoonEntry();
    if (willBeCompleted) {
      const { updatedEntry, deductedCost, wasDepleted } = deductStepSpoons(current, routine, step);
      if (wasDepleted) {
        setSpoonEntries((prev) => {
          const idx = prev.findIndex((e) => e.id === updatedEntry.id);
          if (idx !== -1) {
            const next = [...prev];
            next[idx] = updatedEntry;
            return next;
          }
          return [updatedEntry, ...prev.slice(0, 29)];
        });

        const remaining = Math.max(0, updatedEntry.totalSpoons - updatedEntry.usedSpoons);
        if (remaining <= 3) {
          setLastSpoonToast({
            message: `-${deductedCost} Spoon${deductedCost > 1 ? 's' : ''} (${remaining} left) • Take it easy!`,
            type: 'warning',
            cost: deductedCost,
            timestamp: Date.now(),
          });
        } else {
          setLastSpoonToast({
            message: `-${deductedCost} Spoon${deductedCost > 1 ? 's' : ''} (${remaining} remaining)`,
            type: 'depleted',
            cost: deductedCost,
            timestamp: Date.now(),
          });
        }
      } else if (step.skippedForRest) {
        setLastSpoonToast({
          message: 'Energy conserved! 0 spoons used',
          type: 'conserved',
          cost: 0,
          timestamp: Date.now(),
        });
      }
    } else {
      // Unchecking step -> refund spoons!
      if (!current) return;
      const { updatedEntry, refundedCost } = refundStepSpoons(current, step.id);
      if (updatedEntry && refundedCost > 0) {
        setSpoonEntries((prev) =>
          prev.map((e) => (e.id === updatedEntry.id ? updatedEntry : e))
        );
        const remaining = Math.max(0, updatedEntry.totalSpoons - updatedEntry.usedSpoons);
        setLastSpoonToast({
          message: `+${refundedCost} Spoon${refundedCost > 1 ? 's' : ''} refunded (${remaining} left)`,
          type: 'refunded',
          cost: refundedCost,
          timestamp: Date.now(),
        });
      }
    }
  };

  const rechargeTodaySpoons = (label: string, amount: number, emoji?: string) => {
    const current = getTodaySpoonEntry();
    const { updatedEntry, rechargedSpoons } = rechargeSpoons(current, label, amount, emoji);

    setSpoonEntries((prev) => {
      const idx = prev.findIndex((e) => e.id === updatedEntry.id);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = updatedEntry;
        return next;
      }
      return [updatedEntry, ...prev.slice(0, 29)];
    });

    const remaining = Math.max(0, updatedEntry.totalSpoons - updatedEntry.usedSpoons);
    playChime('star');

    setLastSpoonToast({
      message: `+${rechargedSpoons} Spoon${rechargedSpoons > 1 ? 's' : ''} recharged! (${remaining} stamina)`,
      type: 'recharged',
      cost: rechargedSpoons,
      timestamp: Date.now(),
    });
  };

  // 6. Generic Tool Modal States
  const [showPieTimerModal, setShowPieTimerModal] = useState<boolean>(false);
  const [showFidgetModal, setShowFidgetModal] = useState<boolean>(false);
  const [showCalmPaintModal, setShowCalmPaintModal] = useState<boolean>(false);
  const [showAccessibilityModal, setShowAccessibilityModal] = useState<boolean>(false);
  const [showFluidSandboxModal, setShowFluidSandboxModal] = useState<boolean>(false);
  const [showTiltSandModal, setShowTiltSandModal] = useState<boolean>(false);
  const [showWidgetStudioModal, setShowWidgetStudioModal] = useState<boolean>(false);

  useEffect(() => {
    const handleOpenFidget = () => setShowFidgetModal(true);
    const handleOpenCalmPaint = () => setShowCalmPaintModal(true);
    window.addEventListener('beeyou_open_fidget_modal', handleOpenFidget);
    window.addEventListener('beeyou_open_calm_paint', handleOpenCalmPaint);
    return () => {
      window.removeEventListener('beeyou_open_fidget_modal', handleOpenFidget);
      window.removeEventListener('beeyou_open_calm_paint', handleOpenCalmPaint);
    };
  }, []);

  return {
    emergencyMode,
    setEmergencyMode,
    showEmergencyModal,
    setShowEmergencyModal,
    activateEmergencyMode,
    deactivateEmergencyMode,
    isSafeModeActive,
    activateSafeMode,
    deactivateSafeMode,

    fivePointSettings,
    updateFivePointSettings,
    updateFivePointLevel,
    showFivePointModal,
    setShowFivePointModal,

    decisionWheelConfig,
    updateDecisionWheelConfig,
    showDecisionWheelModal,
    setShowDecisionWheelModal,

    communicationPassport,
    updateCommunicationPassport,
    showPassportModal,
    setShowPassportModal,

    spoonEntries,
    addSpoonEntry,
    updateSpoonEntry,
    getTodaySpoonEntry,
    showSpoonModal,
    setShowSpoonModal,
    adaptiveSpoonDepletion,
    setAdaptiveSpoonDepletion,
    lastSpoonToast,
    dismissSpoonToast,
    recordStepSpoonTransition,
    rechargeTodaySpoons,

    showPieTimerModal,
    setShowPieTimerModal,
    showFidgetModal,
    setShowFidgetModal,
    showCalmPaintModal,
    setShowCalmPaintModal,
    showAccessibilityModal,
    setShowAccessibilityModal,
    showFluidSandboxModal,
    setShowFluidSandboxModal,
    showTiltSandModal,
    setShowTiltSandModal,
    showWidgetStudioModal,
    setShowWidgetStudioModal,
  };
}
