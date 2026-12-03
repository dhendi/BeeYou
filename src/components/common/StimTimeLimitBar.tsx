import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Lock, CheckCircle2, Plus, X } from 'lucide-react';
import { CaregiverLockShield } from '../CaregiverLockShield';
import { playChime, speakText } from '../../utils/audio';
import { t } from '../../services/translator';

const STORAGE_KEY_MINUTES = 'beeyou_stim_time_limit_mins';
const STORAGE_KEY_SECONDS = 'beeyou_stim_time_limit_sec';

export function readSavedStimTimeLimitSec(): number {
  return 0; // Default is always unlimited unless caregiver starts a timer
}

export function saveStimTimeLimitSec(seconds: number): void {
  try {
    if (seconds <= 0) {
      localStorage.removeItem(STORAGE_KEY_SECONDS);
      localStorage.removeItem(STORAGE_KEY_MINUTES);
    }
  } catch {}
}

export function readSavedStimTimeLimit(): number {
  return 0;
}

export function saveStimTimeLimit(_minutes: number): void {
  // Session-only limits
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
  // Always default to 0 / null (unlimited by default)
  const [totalDurationSeconds, setTotalDurationSeconds] = useState<number>(0);
  const [limitMinutes, setLimitMinutes] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [showWrapUpWarning, setShowWrapUpWarning] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  const warnedRef = useRef(false);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  // Whenever a tool modal opens or closes, always default to UNLIMITED.
  // The timer only runs when the caregiver explicitly sets one during that session.
  useEffect(() => {
    warnedRef.current = false;
    expiredRef.current = false;
    setShowWrapUpWarning(false);
    setIsExpired(false);
    if (!isOpen) {
      setTotalDurationSeconds(0);
      setLimitMinutes(0);
      setRemainingSeconds(null);
    }
  }, [isOpen]);

  // Apply new caregiver-selected duration in seconds
  const applyTimeLimit = (seconds: number) => {
    const sec = Math.max(0, Math.floor(seconds));
    setTotalDurationSeconds(sec);
    setLimitMinutes(Math.ceil(sec / 60));
    saveStimTimeLimitSec(sec);
    warnedRef.current = false;
    expiredRef.current = false;
    setShowWrapUpWarning(false);
    setIsExpired(false);
    setRemainingSeconds(sec > 0 ? sec : null);
  };

  // Extend expired session after Caregiver PIN unlock
  const extendTime = (extraSeconds: number) => {
    warnedRef.current = false;
    expiredRef.current = false;
    setShowWrapUpWarning(false);
    setIsExpired(false);
    if (extraSeconds <= 0) {
      setTotalDurationSeconds(0);
      setLimitMinutes(0);
      saveStimTimeLimitSec(0);
      setRemainingSeconds(null);
    } else {
      setTotalDurationSeconds(extraSeconds);
      setLimitMinutes(Math.ceil(extraSeconds / 60));
      setRemainingSeconds(extraSeconds);
    }
  };

  // Tick once per second while session is actively running
  useEffect(() => {
    if (!isOpen || !isActiveSession || remainingSeconds === null || remainingSeconds <= 0 || isExpired) return;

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
  }, [isOpen, isActiveSession, remainingSeconds, isExpired]);

  const totalSeconds = totalDurationSeconds > 0 ? totalDurationSeconds : 0;
  const progressFraction =
    totalDurationSeconds > 0 && remainingSeconds !== null
      ? Math.max(0, Math.min(1, remainingSeconds / totalDurationSeconds))
      : 1;

  return {
    limitMinutes,
    limitSeconds: totalDurationSeconds,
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
  if ((limitMinutes <= 0 && (remainingSeconds === null || remainingSeconds <= 0)) || remainingSeconds === null) return null;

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

interface DrumWheelColumnProps {
  items: { value: number; label: string }[];
  selectedValue: number;
  onSelect: (value: number) => void;
  ariaLabel: string;
}

const ITEM_HEIGHT = 40; // px
const PADDING_Y = ITEM_HEIGHT * 2; // 80px (2 items above center, 2 below)

export const DrumWheelColumn: React.FC<DrumWheelColumnProps> = ({
  items,
  selectedValue,
  onSelect,
  ariaLabel,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isUserScrollingRef = useRef(false);
  const suppressSyncScrollRef = useRef(false);
  const scrollDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Sync scroll on mount / external change instantaneously without fighting smooth animation
  useEffect(() => {
    if (!isUserScrollingRef.current && scrollRef.current) {
      const idx = items.findIndex((i) => i.value === selectedValue);
      if (idx >= 0) {
        const targetTop = idx * ITEM_HEIGHT;
        if (Math.abs(scrollRef.current.scrollTop - targetTop) > 1) {
          suppressSyncScrollRef.current = true;
          scrollRef.current.scrollTo({ top: targetTop, behavior: 'auto' });
          requestAnimationFrame(() => {
            suppressSyncScrollRef.current = false;
          });
        }
      }
    }
  }, [selectedValue, items]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (suppressSyncScrollRef.current) return;
    isUserScrollingRef.current = true;
    if (scrollDebounceRef.current) clearTimeout(scrollDebounceRef.current);

    const scrollTop = e.currentTarget.scrollTop;
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(scrollTop / ITEM_HEIGHT)));
    if (items[idx] && items[idx].value !== selectedValue) {
      onSelect(items[idx].value);
    }

    scrollDebounceRef.current = setTimeout(() => {
      isUserScrollingRef.current = false;
      if (scrollRef.current) {
        suppressSyncScrollRef.current = true;
        scrollRef.current.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
        setTimeout(() => {
          suppressSyncScrollRef.current = false;
        }, 160);
      }
    }, 120);
  };

  const selectedIdx = items.findIndex((i) => i.value === selectedValue);

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      role="listbox"
      aria-label={ariaLabel}
      className="relative w-24 sm:w-28 h-[200px] overflow-y-auto snap-y snap-mandatory scrollbar-none select-none text-center"
      style={{
        paddingTop: `${PADDING_Y}px`,
        paddingBottom: `${PADDING_Y}px`,
      }}
    >
      {items.map((item, idx) => {
        const isSelected = item.value === selectedValue;
        const dist = Math.abs(idx - (selectedIdx >= 0 ? selectedIdx : 0));

        let styleClass = 'text-slate-500/20 text-sm scale-75';
        if (dist === 0) {
          styleClass = 'text-amber-400 font-extrabold text-3xl scale-110 tracking-tight drop-shadow-[0_0_8px_rgba(245,158,11,0.35)]';
        } else if (dist === 1) {
          styleClass = 'text-slate-300/70 font-semibold text-lg scale-95';
        } else if (dist === 2) {
          styleClass = 'text-slate-400/40 font-medium text-base scale-85';
        }

        return (
          <div
            key={item.value}
            role="option"
            aria-selected={isSelected}
            onClick={() => {
              scrollRef.current?.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
              onSelect(item.value);
            }}
            className={`h-[40px] flex items-center justify-center snap-center cursor-pointer transition-all duration-150 tabular-nums ${styleClass}`}
          >
            {item.label}
          </div>
        );
      })}
    </div>
  );
};

export interface CaregiverStimWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSeconds: number | null;
  onApplySeconds: (seconds: number) => void;
}

/**
 * Mobile/watchOS-style drum-roll wheel scroll timer picker matching exact user design:
 * Minutes (left) : Seconds (right) with central capsule highlight bar and amber text.
 */
export const CaregiverStimWheelModal: React.FC<CaregiverStimWheelModalProps> = ({
  isOpen,
  onClose,
  currentSeconds,
  onApplySeconds,
}) => {
  const initialMins = currentSeconds && currentSeconds > 0 ? Math.floor(currentSeconds / 60) : 7;
  const initialSecs = currentSeconds && currentSeconds > 0 ? currentSeconds % 60 : 45;

  const [minutes, setMinutes] = useState<number>(initialMins);
  const [seconds, setSeconds] = useState<number>(initialSecs);

  useEffect(() => {
    if (isOpen) {
      const m = currentSeconds && currentSeconds > 0 ? Math.floor(currentSeconds / 60) : 7;
      const s = currentSeconds && currentSeconds > 0 ? currentSeconds % 60 : 45;
      setMinutes(m);
      setSeconds(s);
    }
  }, [isOpen, currentSeconds]);

  if (!isOpen) return null;

  const minuteItems = Array.from({ length: 61 }, (_, i) => ({
    value: i,
    label: String(i),
  }));

  const secondItems = Array.from({ length: 60 }, (_, i) => ({
    value: i,
    label: String(i).padStart(2, '0'),
  }));

  const totalSelectedSeconds = minutes * 60 + seconds;
  const hasActiveTimer = currentSeconds !== null && currentSeconds > 0;

  const handleStart = () => {
    playChime('complete');
    onApplySeconds(totalSelectedSeconds);
    onClose();
  };

  const handleTurnOff = () => {
    playChime('tap');
    onApplySeconds(0);
    onClose();
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Caregiver Playtime Timer')}
      data-testid="caregiver-stim-wheel-modal"
      className="fixed inset-0 z-[300] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[340px] rounded-3xl bg-slate-900 border border-slate-700/80 p-4 sm:p-5 shadow-2xl text-slate-100 space-y-3 my-auto max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white leading-tight">
                {t('Caregiver Playtime Timer')}
              </h3>
              <p className="text-[11px] font-medium text-slate-400">
                {t('Scroll to pick minutes & seconds')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close timer')}
            className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* The Exact Drum Wheel Scroll Picker */}
        <div className="relative bg-slate-950/90 rounded-2xl border border-slate-800/80 pt-2.5 pb-1.5 px-3 shadow-inner overflow-hidden">
          {/* Column Header Row */}
          <div className="relative z-20 flex items-center justify-center mb-0.5">
            <span className="w-24 sm:w-28 text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {t('Min')}
            </span>
            <span className="px-2 font-extrabold text-2xl opacity-0 select-none leading-none" aria-hidden="true">
              :
            </span>
            <span className="w-24 sm:w-28 text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {t('Sec')}
            </span>
          </div>

          {/* Synchronized 200px Wheel Area */}
          <div className="relative h-[200px] flex items-center justify-center">
            {/* Central Highlight Capsule Bar (aligned 1:1 with PADDING_Y=80px & ITEM_HEIGHT=40px) */}
            <div
              data-testid="wheel-highlight-capsule"
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[40px] rounded-xl bg-white/[0.08] border border-white/10 pointer-events-none z-0"
            />

            {/* Top Vignette Gradient */}
            <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-950 via-slate-950/80 to-transparent pointer-events-none z-10" />

            {/* Bottom Vignette Gradient */}
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent pointer-events-none z-10" />

            {/* Minutes Column */}
            <div className="relative z-20 flex items-center justify-center">
              <DrumWheelColumn
                items={minuteItems}
                selectedValue={minutes}
                onSelect={setMinutes}
                ariaLabel={t('Minutes')}
              />
            </div>

            {/* Colon Separator */}
            <div className="relative z-20 flex items-center justify-center px-2 h-[40px]">
              <span
                data-testid="wheel-colon"
                className="text-amber-400 font-extrabold text-2xl select-none leading-none -translate-y-0.5 drop-shadow-[0_0_8px_rgba(245,158,11,0.35)]"
              >
                :
              </span>
            </div>

            {/* Seconds Column */}
            <div className="relative z-20 flex items-center justify-center">
              <DrumWheelColumn
                items={secondItems}
                selectedValue={seconds}
                onSelect={setSeconds}
                ariaLabel={t('Seconds')}
              />
            </div>
          </div>
        </div>

        {/* Selected Summary Pill */}
        <div className="text-center">
          <span className="text-xs font-mono font-bold text-amber-300">
            {minutes}m {String(seconds).padStart(2, '0')}s
          </span>
        </div>

        {/* Action Buttons */}
        <div className="space-y-1.5 pt-0.5">
          <button
            type="button"
            data-testid="wheel-start-timer-btn"
            disabled={totalSelectedSeconds <= 0}
            onClick={handleStart}
            className={`w-full py-2.5 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 cursor-pointer ${
              totalSelectedSeconds > 0
                ? 'bg-amber-400 hover:bg-amber-300 text-amber-950 shadow-amber-400/20'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>
              {t('Start')} {minutes}:{String(seconds).padStart(2, '0')} {t('Timer')}
            </span>
          </button>

          {hasActiveTimer && (
            <button
              type="button"
              data-testid="wheel-turn-off-timer-btn"
              onClick={handleTurnOff}
              className="w-full py-2 px-4 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <span>{t('Turn Off Timer')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-1.5 text-center text-xs font-bold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            {t('Cancel')}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export interface CaregiverStimLimitPickerProps {
  limitMinutes?: number;
  currentSeconds?: number | null;
  onSelectLimit: (totalSeconds: number) => void;
  variant?: 'inline-dark' | 'popover-dark';
}

/** Legacy wrapper that renders the CaregiverStimWheelModal directly. */
export const CaregiverStimLimitPicker: React.FC<CaregiverStimLimitPickerProps> = ({
  limitMinutes = 0,
  currentSeconds,
  onSelectLimit,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const sec = currentSeconds ?? (limitMinutes > 0 ? limitMinutes * 60 : 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-black bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200 cursor-pointer"
      >
        <Clock className="w-3.5 h-3.5 text-amber-400" />
        <span>{sec > 0 ? formatCountdownMMSS(sec) : t('Timer: Off')}</span>
      </button>

      <CaregiverStimWheelModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentSeconds={sec}
        onApplySeconds={onSelectLimit}
      />
    </>
  );
};

interface StimBreakFinishedOverlayProps {
  isExpired: boolean;
  onCloseTool: () => void;
  onExtendTime: (extraSeconds: number) => void;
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
          <CheckCircle2 className="w-8 h-8" />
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
              {[120, 300, 600].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  data-testid={`stim-extend-opt-${sec}`}
                  onClick={() => {
                    onExtendTime(sec);
                    playChime('tap');
                  }}
                  className="py-2.5 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{`${Math.round(sec / 60)}m`}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
