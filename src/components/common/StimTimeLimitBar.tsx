import React, { useState, useEffect, useRef } from 'react';
import { Clock, Lock, Sparkles, CheckCircle2, Plus } from 'lucide-react';
import { CaregiverLockShield } from '../CaregiverLockShield';
import { playChime, speakText } from '../../utils/audio';
import { t } from '../../services/translator';

const STORAGE_KEY_MINUTES = 'beeyou_stim_time_limit_mins';
export const STIM_TIME_LIMIT_OPTIONS = [0, 2, 5, 10, 15] as const;

export function readSavedStimTimeLimit(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MINUTES);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return [0, 2, 5, 10, 15].includes(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveStimTimeLimit(minutes: number): void {
  try {
    localStorage.setItem(STORAGE_KEY_MINUTES, String(minutes));
  } catch {}
}

export function formatCountdownMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface UseStimTimeLimitOptions {
  isOpen: boolean;
  isActiveSession: boolean;
  onExpire?: () => void;
}

export function useStimTimeLimit({
  isOpen,
  isActiveSession,
  onExpire,
}: UseStimTimeLimitOptions) {
  const [limitMinutes, setLimitMinutes] = useState<number>(() => readSavedStimTimeLimit());
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(() => {
    const saved = readSavedStimTimeLimit();
    return saved > 0 ? saved * 60 : null;
  });
  const [showWrapUpWarning, setShowWrapUpWarning] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  const warnedRef = useRef(false);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  // Reset countdown cleanly whenever modal opens fresh
  useEffect(() => {
    if (!isOpen) {
      warnedRef.current = false;
      expiredRef.current = false;
      setShowWrapUpWarning(false);
      setIsExpired(false);
      return;
    }
    const saved = readSavedStimTimeLimit();
    setLimitMinutes(saved);
    setRemainingSeconds(saved > 0 ? saved * 60 : null);
    warnedRef.current = false;
    expiredRef.current = false;
    setShowWrapUpWarning(false);
    setIsExpired(false);
  }, [isOpen]);

  // Apply new caregiver-selected duration
  const applyTimeLimit = (minutes: number) => {
    setLimitMinutes(minutes);
    saveStimTimeLimit(minutes);
    warnedRef.current = false;
    expiredRef.current = false;
    setShowWrapUpWarning(false);
    setIsExpired(false);
    setRemainingSeconds(minutes > 0 ? minutes * 60 : null);
  };

  // Extend expired session after Caregiver PIN unlock
  const extendTime = (extraMinutes: number) => {
    warnedRef.current = false;
    expiredRef.current = false;
    setShowWrapUpWarning(false);
    setIsExpired(false);
    if (extraMinutes <= 0) {
      setLimitMinutes(0);
      saveStimTimeLimit(0);
      setRemainingSeconds(null);
    } else {
      setRemainingSeconds(extraMinutes * 60);
    }
  };

  // Tick once per second while session is actively running
  useEffect(() => {
    if (!isOpen || !isActiveSession || limitMinutes <= 0 || isExpired) return;

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        const next = Math.max(0, prev - 1);

        if (next <= 30 && next > 0 && !warnedRef.current) {
          warnedRef.current = true;
          setShowWrapUpWarning(true);
          try {
            playChime('breathe');
            speakText('Almost time to wrap up.');
          } catch {}
        }

        if (next === 0 && !expiredRef.current) {
          expiredRef.current = true;
          setShowWrapUpWarning(false);
          setIsExpired(true);
          try {
            playChime('complete');
            speakText('Sensory break finished. Ready for offline play.');
          } catch {}
          onExpireRef.current?.();
        }

        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOpen, isActiveSession, limitMinutes, isExpired]);

  const totalSeconds = limitMinutes > 0 ? Math.max(remainingSeconds || 1, limitMinutes * 60) : 0;
  const progressFraction =
    limitMinutes > 0 && remainingSeconds !== null
      ? Math.max(0, Math.min(1, remainingSeconds / (limitMinutes * 60)))
      : 1;

  return {
    limitMinutes,
    remainingSeconds,
    totalSeconds,
    progressFraction,
    showWrapUpWarning,
    isExpired,
    applyTimeLimit,
    extendTime,
  };
}

interface StimCountdownBadgeProps {
  limitMinutes: number;
  remainingSeconds: number | null;
  progressFraction: number;
  showWrapUpWarning: boolean;
}

/** Calm visual SVG countdown ring pill shown in corner during an active timed sensory session. */
export const StimCountdownBadge: React.FC<StimCountdownBadgeProps> = ({
  limitMinutes,
  remainingSeconds,
  progressFraction,
  showWrapUpWarning,
}) => {
  if (limitMinutes <= 0 || remainingSeconds === null) return null;

  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressFraction);

  return (
    <div className="flex flex-col items-center gap-1.5 pointer-events-none select-none">
      <div
        data-testid="stim-countdown-badge"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-md border text-[11px] font-black tracking-wide shadow-md transition-colors ${
          showWrapUpWarning
            ? 'bg-amber-500/95 border-amber-300 text-amber-950 animate-pulse'
            : 'bg-slate-900/80 border-white/15 text-slate-100'
        }`}
      >
        <svg className="w-4 h-4 -rotate-90 shrink-0" viewBox="0 0 22 22" aria-hidden="true">
          <circle
            cx="11"
            cy="11"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2.5"
          />
          <circle
            cx="11"
            cy="11"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <span className="tabular-nums">{formatCountdownMMSS(remainingSeconds)}</span>
      </div>

      {showWrapUpWarning && (
        <div
          role="status"
          data-testid="stim-wrapup-banner"
          className="px-3.5 py-1 rounded-full bg-amber-100/95 border border-amber-300 text-amber-950 text-xs font-extrabold shadow-lg animate-in fade-in slide-in-from-top-1 whitespace-nowrap"
        >
          {t('Almost time to wrap up')} ({remainingSeconds}s)
        </div>
      )}
    </div>
  );
};

interface CaregiverStimLimitPickerProps {
  limitMinutes: number;
  onSelectLimit: (minutes: number) => void;
  variant?: 'inline-dark' | 'popover-dark';
}

/** Caregiver PIN-locked time limit selector for Visual Stim & Pocket Tilt Sand. */
export const CaregiverStimLimitPicker: React.FC<CaregiverStimLimitPickerProps> = ({
  limitMinutes,
  onSelectLimit,
  variant = 'popover-dark',
}) => {
  const [unlockedOpen, setUnlockedOpen] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>{t('Caregiver Time Limit')}</span>
        </span>
        {!unlockedOpen ? (
          <CaregiverLockShield
            title="Caregiver Time Limit"
            onUnlocked={() => setUnlockedOpen(true)}
            showLockBadge={false}
          >
            <button
              type="button"
              data-testid="stim-limit-unlock-btn"
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>{limitMinutes > 0 ? `${limitMinutes}m` : t('Unlimited')}</span>
            </button>
          </CaregiverLockShield>
        ) : (
          <button
            type="button"
            onClick={() => setUnlockedOpen(false)}
            className="text-[10px] font-bold text-emerald-300 hover:underline cursor-pointer"
          >
            {t('Lock')}
          </button>
        )}
      </div>

      {unlockedOpen && (
        <div
          data-testid="stim-limit-options"
          className={`grid grid-cols-5 gap-1.5 ${
            variant === 'inline-dark' ? 'pt-1' : ''
          }`}
        >
          {STIM_TIME_LIMIT_OPTIONS.map((mins) => {
            const active = limitMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                data-testid={`stim-limit-opt-${mins}`}
                onClick={() => {
                  onSelectLimit(mins);
                  setUnlockedOpen(false);
                  playChime('tap');
                }}
                className={`py-1.5 px-1 rounded-xl text-[11px] font-black cursor-pointer transition-all ${
                  active
                    ? 'bg-amber-400 text-amber-950 shadow-xs'
                    : 'bg-white/10 hover:bg-white/20 text-slate-200'
                }`}
              >
                {mins === 0 ? t('Off') : `${mins}m`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface StimBreakFinishedOverlayProps {
  isExpired: boolean;
  onCloseTool: () => void;
  onExtendTime: (extraMinutes: number) => void;
}

/** Peaceful screen shown when Caregiver Time Limit reaches 0:00. Extending play requires Caregiver PIN. */
export const StimBreakFinishedOverlay: React.FC<StimBreakFinishedOverlayProps> = ({
  isExpired,
  onCloseTool,
  onExtendTime,
}) => {
  const [unlockedExtend, setUnlockedExtend] = useState(false);

  useEffect(() => {
    if (!isExpired) setUnlockedExtend(false);
  }, [isExpired]);

  if (!isExpired) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      data-testid="stim-break-finished-overlay"
      className="fixed inset-0 z-[220] bg-slate-950/92 backdrop-blur-xl flex items-center justify-center p-5 animate-in fade-in duration-300"
    >
      <div className="w-full max-w-sm rounded-[32px] bg-slate-900 border-2 border-emerald-400/50 p-6 text-center space-y-5 shadow-2xl text-slate-100">
        <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mx-auto text-emerald-300">
          <Sparkles className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-black text-white leading-snug">
            {t('Sensory break finished — ready for offline play!')}
          </h3>
          <p className="text-xs font-medium text-slate-300 leading-relaxed">
            {t('Take a calm deep breath. Great job enjoying sensory play together.')}
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            data-testid="stim-break-done-btn"
            onClick={() => {
              playChime('tap');
              onCloseTool();
            }}
            className="w-full py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 transition-all"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            <span>{t('Done — Back to App')}</span>
          </button>

          {!unlockedExtend ? (
            <CaregiverLockShield
              title="Extend Sensory Play Time"
              onUnlocked={() => setUnlockedExtend(true)}
              showLockBadge={false}
              className="w-full"
            >
              <button
                type="button"
                data-testid="stim-break-extend-lock-btn"
                className="w-full py-2.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('Add More Time (Caregiver PIN)')}</span>
              </button>
            </CaregiverLockShield>
          ) : (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {[2, 5, 0].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  data-testid={`stim-extend-opt-${mins}`}
                  onClick={() => {
                    onExtendTime(mins);
                    playChime('tap');
                  }}
                  className="py-2.5 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{mins === 0 ? t('Unlimited') : `${mins}m`}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
