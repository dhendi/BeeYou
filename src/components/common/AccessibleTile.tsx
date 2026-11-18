import React from 'react';
import { useTouchScrollGuard } from '../../utils/touchScrollGuard';
import { DwellMode } from '../../types/aac';
import { useAacActivation } from '../../utils/aacActivation';

export type AccessibleTileVariant = 'aac' | 'routine' | 'emergency' | 'action' | 'custom';

export interface AccessibleTileProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AccessibleTileVariant;
  label: string;
  speechText?: string;
  completed?: boolean;
  category?: string; // Optional grammatical or domain category (e.g. 'Noun', 'Verb', 'Social')
  children?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  active?: boolean;
  minTouchTarget?: 'standard' | 'tablet' | 'compact';
  ariaLabel?: string;
  dwellMode?: DwellMode;
  dwellDurationMs?: number;
  dwellRestPauseMs?: number;
  onActivate?: () => void;
}

/**
 * AccessibleTile: Semantic, high-contrast, touch-optimized tile primitive
 * satisfying Apple App Store Accessibility Nutrition Label standards (VoiceOver,
 * Dynamic Type, Voice Control, WCAG AA, and Reduced Motion).
 */
export const AccessibleTile = React.forwardRef<HTMLButtonElement, AccessibleTileProps>(
  (
    {
      variant = 'custom',
      label,
      speechText,
      completed,
      category,
      children,
      icon,
      badge,
      active,
      minTouchTarget = 'tablet',
      className = '',
      ariaLabel,
      'aria-label': propAriaLabel,
      disabled,
      onClick,
      dwellMode,
      dwellDurationMs,
      dwellRestPauseMs,
      onActivate,
      ...rest
    },
    ref
  ) => {
    // 1. Enforce explicit Apple VoiceOver & TalkBack aria-label logic
    let computedAriaLabel = propAriaLabel || ariaLabel;
    if (!computedAriaLabel) {
      if (variant === 'aac') {
        const spoken = speechText || label;
        const categorySuffix = category ? ` [${category}]` : '';
        computedAriaLabel = `Speak phrase: ${spoken}${categorySuffix}`;
      } else if (variant === 'routine') {
        computedAriaLabel = `Routine task: ${label}.${completed ? 'Completed' : 'Not completed'}`;
      } else if (variant === 'emergency') {
        computedAriaLabel = `Emergency alert: ${label}`;
      } else {
        computedAriaLabel = label;
      }
    }

    // 2. Minimum touch targets (48x48px on standard, 56x56px on tablet, 36x36px on compact/pro matrix)
    const touchTargetClass =
      minTouchTarget === 'tablet'
        ? 'min-w-[48px] min-h-[48px] sm:min-w-[56px] sm:min-h-[56px]'
        : minTouchTarget === 'compact'
        ? 'min-w-[36px] min-h-[36px]'
        : 'min-w-[48px] min-h-[48px]';

    const scrollGuard = useTouchScrollGuard(onClick);

    const isSelfManaged = Boolean(onActivate);
    const selfActivation = useAacActivation({
      dwellMode,
      dwellDurationMs,
      dwellRestPauseMs,
      isBlocked: disabled,
    });

    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        onClick={(e) => {
          if (isSelfManaged && onActivate) {
            selfActivation.handleClick('tile', onActivate, e);
          } else {
            scrollGuard.onClick(e);
          }
        }}
        onPointerDown={(e) => {
          if (isSelfManaged && onActivate) {
            selfActivation.handlePointerDown('tile', onActivate, e);
          }
          rest.onPointerDown?.(e);
        }}
        onPointerUp={(e) => {
          if (isSelfManaged && onActivate) {
            selfActivation.handlePointerUp('tile', onActivate);
          }
          rest.onPointerUp?.(e);
        }}
        onPointerEnter={(e) => {
          if (isSelfManaged && onActivate) {
            selfActivation.handlePointerEnter('tile', onActivate, e);
          }
          rest.onPointerEnter?.(e);
        }}
        onPointerOver={(e) => {
          if (isSelfManaged && onActivate) {
            selfActivation.handlePointerEnter('tile', onActivate, e);
          }
          rest.onPointerOver?.(e);
        }}
        onPointerLeave={(e) => {
          if (isSelfManaged) {
            selfActivation.handlePointerLeaveOrCancel('tile');
          }
          rest.onPointerLeave?.(e);
        }}
        onPointerOut={(e) => {
          if (isSelfManaged) {
            selfActivation.handlePointerLeaveOrCancel('tile');
          }
          rest.onPointerOut?.(e);
        }}
        onPointerCancel={(e) => {
          if (isSelfManaged) {
            selfActivation.handlePointerLeaveOrCancel('tile');
          }
          rest.onPointerCancel?.(e);
        }}
        onPointerMove={(e) => {
          if (isSelfManaged) {
            selfActivation.handlePointerMove(e, 'tile');
          }
          rest.onPointerMove?.(e);
        }}
        onTouchStart={(e) => {
          if (isSelfManaged && onActivate) {
            selfActivation.handlePointerDown('tile', onActivate, e);
          }
          scrollGuard.onTouchStart(e);
          rest.onTouchStart?.(e);
        }}
        onTouchMove={(e) => {
          if (isSelfManaged) {
            selfActivation.handleTouchMove(e, 'tile');
          }
          scrollGuard.onTouchMove(e);
          rest.onTouchMove?.(e);
        }}
        onTouchEnd={(e) => {
          if (isSelfManaged && onActivate) {
            selfActivation.handlePointerUp('tile', onActivate);
          }
          scrollGuard.onTouchEnd();
          rest.onTouchEnd?.(e);
        }}
        onTouchCancel={(e) => {
          if (isSelfManaged) {
            selfActivation.handlePointerLeaveOrCancel('tile');
          }
          rest.onTouchCancel?.(e);
        }}
        aria-label={computedAriaLabel}
        aria-pressed={variant === 'routine' ? completed : active}
        data-tile="true"
        className={`${touchTargetClass} touch-manipulation relative flex items-center justify-center font-bold text-center select-none cursor-pointer transition-all focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        {...rest}
      >
        {isSelfManaged && selfActivation.activeDwellId && (
          <div className="absolute inset-0 bg-amber-500/20 pointer-events-none z-30 flex items-center justify-center backdrop-blur-[0.5px]">
            <svg className="w-12 h-12 -rotate-90 transform" viewBox="0 0 36 36">
              <path
                className="text-white/40"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-amber-500 transition-all duration-75"
                strokeDasharray={`${selfActivation.dwellProgress}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
          </div>
        )}
        {children ? (
          children
        ) : (
          <div className="flex flex-col items-center justify-center p-2 w-full h-full gap-1">
            {icon && (
              <span aria-hidden="true" className="shrink-0 pointer-events-none">
                {icon}
              </span>
            )}
            <span className="text-xs sm:text-sm font-black truncate max-w-full leading-tight">
              {label}
            </span>
            {category && (
              <span
                aria-hidden="true"
                className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/10 text-slate-700 pointer-events-none"
              >
                {category}
              </span>
            )}
          </div>
        )}
        {badge}
      </button>
    );
  }
);

AccessibleTile.displayName = 'AccessibleTile';
