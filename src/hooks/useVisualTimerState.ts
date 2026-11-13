import { useState, useEffect, useCallback, useRef } from 'react';
import { ActiveVisualTimer, TimerAlertSound } from '../types';
import { playChime, playTimerAlertSound, startTimerAlertLoop, stopTimerAlertLoop } from '../utils/audio';
import { t } from '../services/translator';
import { pushNotificationService } from '../services/pushNotificationService';

const STORAGE_KEY = 'beeyou_active_visual_timer_v1';

interface UseVisualTimerStateProps {
  soundEffects?: boolean;
  announce?: (message: string) => void;
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export function useVisualTimerState({ soundEffects = true, announce }: UseVisualTimerStateProps = {}) {
  const [visualTimerAlertSound, setVisualTimerAlertSoundState] = useState<TimerAlertSound>(() => {
    try {
      const saved = localStorage.getItem('beeyou_timer_alert_sound');
      if (saved) return saved as TimerAlertSound;
    } catch {}
    return 'gentle_chime';
  });

  // Initialize from persistent storage, evaluating wall-clock elapsed time
  const [activeVisualTimer, setActiveVisualTimer] = useState<ActiveVisualTimer | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved) as ActiveVisualTimer;
      if (!parsed || typeof parsed.totalSeconds !== 'number' || typeof parsed.targetEndTime !== 'number') {
        return null;
      }
      const now = Date.now();
      if (parsed.isRunning) {
        const remaining = Math.max(0, Math.ceil((parsed.targetEndTime - now) / 1000));
        if (remaining > 0) {
          return {
            ...parsed,
            secondsLeft: remaining,
          };
        } else {
          // Finished while app was closed / backgrounded
          return {
            ...parsed,
            secondsLeft: 0,
            isRunning: false,
            isFinished: true,
          };
        }
      } else {
        // Paused state
        return parsed;
      }
    } catch {
      return null;
    }
  });

  const lastWarningRef = useRef<number | null>(null);
  const timerRef = useRef<ActiveVisualTimer | null>(activeVisualTimer);
  useEffect(() => {
    timerRef.current = activeVisualTimer;
  }, [activeVisualTimer]);

  // Sync state changes to localStorage
  useEffect(() => {
    try {
      if (activeVisualTimer) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(activeVisualTimer));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Storage unavailable / quota
    }
  }, [activeVisualTimer]);

  // Synchronize state across tabs, storage updates, window focus, and custom sync events
  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;
        const parsed = JSON.parse(saved) as ActiveVisualTimer;
        if (!parsed) return;
        if (parsed.isRunning) {
          const now = Date.now();
          const rem = Math.max(0, Math.ceil((parsed.targetEndTime - now) / 1000));
          if (rem <= 0) {
            setActiveVisualTimer({
              ...parsed,
              secondsLeft: 0,
              isRunning: false,
              isFinished: true,
            });
            if (parsed.chimeEnabled !== false) {
              const soundToPlay = parsed.alertSound || (typeof window !== 'undefined' ? (localStorage.getItem('beeyou_timer_alert_sound') as TimerAlertSound) : null) || 'gentle_chime';
              startTimerAlertLoop(soundToPlay);
            }
          } else {
            setActiveVisualTimer({
              ...parsed,
              secondsLeft: rem,
            });
          }
        } else {
          setActiveVisualTimer(parsed);
        }
      } catch {}
    };

    window.addEventListener('storage', handleSync);
    window.addEventListener('beeyou_sync_visual_timer', handleSync);
    window.addEventListener('visibilitychange', handleSync);
    window.addEventListener('focus', handleSync);

    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('beeyou_sync_visual_timer', handleSync);
      window.removeEventListener('visibilitychange', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, []);

  // Main countdown engine:
  // Runs a single stable Web Worker (or fallback timer) without recreating threads every second.
  // Uses exact wall-clock ceiling math to guarantee constant 1000ms integer seconds without drift, lag, or jitter.
  useEffect(() => {
    if (!activeVisualTimer || !activeVisualTimer.isRunning) return;

    const targetEndTime = activeVisualTimer.targetEndTime;
    let worker: Worker | null = null;
    let fallbackInterval: any = null;
    let exactTimeoutId: any = null;

    const checkTime = () => {
      const current = timerRef.current;
      if (!current || !current.isRunning) return;

      const now = Date.now();
      const remaining = Math.max(0, Math.ceil((targetEndTime - now) / 1000));

      if (remaining <= 0) {
        if (worker) {
          try {
            worker.postMessage('stop');
            worker.terminate();
          } catch {}
          worker = null;
        }
        if (fallbackInterval) {
          clearInterval(fallbackInterval);
          fallbackInterval = null;
        }
        if (exactTimeoutId) {
          clearTimeout(exactTimeoutId);
          exactTimeoutId = null;
        }

        setActiveVisualTimer((prev) =>
          prev
            ? {
                ...prev,
                secondsLeft: 0,
                isRunning: false,
                isFinished: true,
              }
            : null
        );

        if (current.chimeEnabled !== false) {
          const soundToPlay = current.alertSound || (typeof window !== 'undefined' ? (localStorage.getItem('beeyou_timer_alert_sound') as TimerAlertSound) : null) || 'gentle_chime';
          startTimerAlertLoop(soundToPlay);
        }
        if (announce) {
          announce(t('Time is up! Great job.'));
        }

        // Trigger high-priority lock-screen notification + vibration if app is in background or phone locked
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
          pushNotificationService.triggerAlertNotification({
            title: `${current.label || t('Timer')}: ${t('Time is up!')}`,
            body: t('Your timer has finished. Great job! Tap to return.'),
            priority: 'high',
            tag: 'beeyou-timer-finished',
          });
        }
        return;
      }

      // Audio warnings at 60s and 10s
      if (
        (remaining === 60 || remaining === 10) &&
        lastWarningRef.current !== remaining &&
        current.chimeEnabled &&
        soundEffects !== false
      ) {
        lastWarningRef.current = remaining;
        playChime('breathe');
      }

      // Only update state when integer seconds actually transition
      setActiveVisualTimer((prev) => {
        if (!prev || prev.secondsLeft === remaining) return prev;
        return {
          ...prev,
          secondsLeft: remaining,
        };
      });
    };

    // 1. Try starting un-throttled Web Worker (runs on separate OS background thread, unaffected by tab backgrounding)
    try {
      if (typeof window !== 'undefined' && typeof Worker !== 'undefined') {
        const workerBlob = new Blob([`
          let t = null;
          self.onmessage = function(e) {
            if (e.data === 'start') {
              if (t) clearInterval(t);
              t = setInterval(function() {
                self.postMessage('tick');
              }, 200);
            } else if (e.data === 'stop') {
              if (t) clearInterval(t);
              t = null;
            }
          };
        `], { type: 'application/javascript' });
        const workerUrl = URL.createObjectURL(workerBlob);
        worker = new Worker(workerUrl);
        URL.revokeObjectURL(workerUrl);
        worker.onmessage = () => {
          checkTime();
        };
        worker.postMessage('start');
      }
    } catch {
      worker = null;
    }

    // 2. Only use fallback interval if Web Worker was unavailable
    if (!worker) {
      fallbackInterval = setInterval(checkTime, 200);
    }

    // 3. Exact wall-clock timeout safety net: fires the alarm right on time even if background intervals were throttled
    const msUntilEnd = Math.max(0, targetEndTime - Date.now());
    exactTimeoutId = setTimeout(checkTime, msUntilEnd);

    return () => {
      if (worker) {
        try {
          worker.postMessage('stop');
          worker.terminate();
        } catch {}
        worker = null;
      }
      if (fallbackInterval) {
        clearInterval(fallbackInterval);
        fallbackInterval = null;
      }
      if (exactTimeoutId) {
        clearTimeout(exactTimeoutId);
        exactTimeoutId = null;
      }
    };
  }, [
    activeVisualTimer?.isRunning,
    activeVisualTimer?.targetEndTime,
    soundEffects,
    announce,
  ]);

  // Global cleanup when unmounted
  useEffect(() => {
    return () => {
      stopTimerAlertLoop();
    };
  }, []);

  const startVisualTimer = useCallback(
    (totalSeconds: number, source: 'pie' | 'break' = 'pie', label?: string) => {
      stopTimerAlertLoop();
      const validTotal = Math.max(2, Math.min(7200, totalSeconds));
      const now = Date.now();
      lastWarningRef.current = null;

      const savedAlert = typeof window !== 'undefined' ? (localStorage.getItem('beeyou_timer_alert_sound') as TimerAlertSound) : null;
      const newTimer: ActiveVisualTimer = {
        totalSeconds: validTotal,
        secondsLeft: validTotal,
        targetEndTime: now + validTotal * 1000,
        isRunning: true,
        isFinished: false,
        chimeEnabled: activeVisualTimer?.chimeEnabled ?? true,
        alertSound: activeVisualTimer?.alertSound || savedAlert || visualTimerAlertSound || 'gentle_chime',
        source,
        label: label || (source === 'break' ? t('Break Timer') : t('Pie Clock')),
      };

      setActiveVisualTimer(newTimer);
      if (soundEffects !== false) playChime('tap');
      if (announce) {
        announce(`${t('Timer started')}. ${formatTime(validTotal)} ${t('remaining')}.`);
      }
      // Request notification permission if not yet decided so background lock-screen alerts can fire
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        pushNotificationService.requestPermission().catch(() => {});
      }
    },
    [activeVisualTimer?.chimeEnabled, soundEffects, announce]
  );

  const pauseVisualTimer = useCallback(() => {
    stopTimerAlertLoop();
    setActiveVisualTimer((prev) => {
      if (!prev || !prev.isRunning) return prev;
      return {
        ...prev,
        isRunning: false,
      };
    });
    if (soundEffects !== false) playChime('tap');
    if (announce) announce(t('Timer paused.'));
  }, [soundEffects, announce]);

  const resumeVisualTimer = useCallback(() => {
    stopTimerAlertLoop();
    setActiveVisualTimer((prev) => {
      if (!prev || prev.isRunning || prev.secondsLeft <= 0) return prev;
      const now = Date.now();
      return {
        ...prev,
        isRunning: true,
        isFinished: false,
        targetEndTime: now + prev.secondsLeft * 1000,
      };
    });
    if (soundEffects !== false) playChime('tap');
    if (announce) announce(t('Timer resumed.'));
  }, [soundEffects, announce]);

  const resetVisualTimer = useCallback(
    (newTotalSeconds?: number) => {
      stopTimerAlertLoop();
      setActiveVisualTimer((prev) => {
        const total = newTotalSeconds ?? prev?.totalSeconds ?? 300;
        const validTotal = Math.max(2, Math.min(7200, total));
        return {
          totalSeconds: validTotal,
          secondsLeft: validTotal,
          targetEndTime: Date.now() + validTotal * 1000,
          isRunning: false,
          isFinished: false,
          chimeEnabled: prev?.chimeEnabled ?? true,
          source: prev?.source ?? 'pie',
          label: prev?.label,
        };
      });
      if (soundEffects !== false) playChime('tap');
    },
    [soundEffects]
  );

  const adjustVisualTimerMinutes = useCallback((deltaMinutes: number) => {
    stopTimerAlertLoop();
    setActiveVisualTimer((prev) => {
      if (!prev) {
        const initialTotal = Math.max(60, Math.min(3600, 300 + deltaMinutes * 60));
        return {
          totalSeconds: initialTotal,
          secondsLeft: initialTotal,
          targetEndTime: Date.now() + initialTotal * 1000,
          isRunning: false,
          isFinished: false,
          chimeEnabled: true,
          source: 'pie',
        };
      }

      if (prev.isRunning) {
        const nextSeconds = Math.max(10, Math.min(3600, prev.secondsLeft + deltaMinutes * 60));
        const nextTotal = Math.max(prev.totalSeconds, nextSeconds);
        return {
          ...prev,
          totalSeconds: nextTotal,
          secondsLeft: nextSeconds,
          targetEndTime: Date.now() + nextSeconds * 1000,
        };
      } else {
        const nextTotal = Math.max(60, Math.min(3600, prev.totalSeconds + deltaMinutes * 60));
        return {
          ...prev,
          totalSeconds: nextTotal,
          secondsLeft: nextTotal,
          targetEndTime: Date.now() + nextTotal * 1000,
          isFinished: false,
        };
      }
    });
  }, []);

  const setVisualTimerAlertSound = useCallback((sound: TimerAlertSound) => {
    setVisualTimerAlertSoundState(sound);
    setActiveVisualTimer((prev) => (prev ? { ...prev, alertSound: sound } : null));
    try {
      localStorage.setItem('beeyou_timer_alert_sound', sound);
    } catch {}
  }, []);

  const setVisualTimerChime = useCallback((enabled: boolean) => {
    setActiveVisualTimer((prev) => (prev ? { ...prev, chimeEnabled: enabled } : null));
  }, []);

  const clearVisualTimer = useCallback(() => {
    stopTimerAlertLoop();
    setActiveVisualTimer(null);
    if (soundEffects !== false) playChime('tap');
  }, [soundEffects]);

  const stopVisualTimerAlarm = useCallback(() => {
    stopTimerAlertLoop();
    setActiveVisualTimer((prev) =>
      prev
        ? {
            ...prev,
            secondsLeft: prev.totalSeconds,
            isRunning: false,
            isFinished: false,
          }
        : null
    );
    if (soundEffects !== false) playChime('tap');
  }, [soundEffects]);

  return {
    activeVisualTimer,
    visualTimerAlertSound: activeVisualTimer?.alertSound || visualTimerAlertSound,
    startVisualTimer,
    pauseVisualTimer,
    resumeVisualTimer,
    resetVisualTimer,
    adjustVisualTimerMinutes,
    setVisualTimerChime,
    setVisualTimerAlertSound,
    clearVisualTimer,
    stopVisualTimerAlarm,
  };
}
