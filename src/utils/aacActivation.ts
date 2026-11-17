import { useState, useRef, useCallback, useEffect } from 'react';
import { DwellMode } from '../types/aac';

export interface UseAacActivationOptions {
  dwellMode?: DwellMode;
  dwellDurationMs?: number;
  dwellRestPauseMs?: number;
  movementTolerancePx?: number;
  isBlocked?: boolean;
}

export function useAacActivation({
  dwellMode = 'direct',
  dwellDurationMs = 1000,
  dwellRestPauseMs = 400,
  movementTolerancePx = 24,
  isBlocked = false,
}: UseAacActivationOptions = {}) {
  const [activeDwellId, setActiveDwellId] = useState<string | null>(null);
  const [dwellProgress, setDwellProgress] = useState<number>(0);
  const [dwellCooldownId, setDwellCooldownId] = useState<string | null>(null);

  const activeDwellIdRef = useRef<string | null>(null);
  const dwellCooldownIdRef = useRef<string | null>(null);
  const dwellTimerRef = useRef<any>(null);
  const pointerDownTargetIdRef = useRef<string | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastPointerReleaseTimeRef = useRef<number>(0);
  const lastReleaseTargetIdRef = useRef<string | null>(null);
  const lastCancelledReleaseTimeRef = useRef<number>(0);
  const cooldownTimerRef = useRef<any>(null);

  // Sync refs
  useEffect(() => {
    activeDwellIdRef.current = activeDwellId;
  }, [activeDwellId]);

  useEffect(() => {
    dwellCooldownIdRef.current = dwellCooldownId;
  }, [dwellCooldownId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (dwellTimerRef.current) {
        clearInterval(dwellTimerRef.current);
        dwellTimerRef.current = null;
      }
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = null;
      }
    };
  }, []);

  // Cancel active dwell
  const handleCancelDwell = useCallback(
    (targetId?: string) => {
      if (dwellMode !== 'dwell') return;
      if (targetId && activeDwellIdRef.current && activeDwellIdRef.current !== targetId) return;

      if (dwellTimerRef.current) {
        clearInterval(dwellTimerRef.current);
        dwellTimerRef.current = null;
      }
      activeDwellIdRef.current = null;
      setActiveDwellId(null);
      setDwellProgress(0);
      startPosRef.current = null;
    },
    [dwellMode]
  );

  // Start dwell timer
  const handleStartDwell = useCallback(
    (targetId: string, onActivate: () => void, coords?: { x: number; y: number }) => {
      if (dwellMode !== 'dwell') return;
      if (dwellCooldownIdRef.current === targetId) return;
      if (isBlocked) return;
      if (activeDwellIdRef.current === targetId && dwellTimerRef.current) return;

      if (dwellTimerRef.current) {
        clearInterval(dwellTimerRef.current);
        dwellTimerRef.current = null;
      }

      if (coords) {
        startPosRef.current = coords;
      }

      activeDwellIdRef.current = targetId;
      setActiveDwellId(targetId);
      setDwellProgress(0);
      const duration = Math.max(dwellDurationMs || 1000, 50);
      const start = performance.now();

      dwellTimerRef.current = setInterval(() => {
        const elapsed = performance.now() - start;
        const progress = Math.min(100, Math.round((elapsed / duration) * 100));
        setDwellProgress(progress);

        if (progress >= 100) {
          clearInterval(dwellTimerRef.current);
          dwellTimerRef.current = null;
          activeDwellIdRef.current = null;
          setActiveDwellId(null);
          setDwellProgress(0);
          startPosRef.current = null;

          // Initiate rest pause cooldown
          dwellCooldownIdRef.current = targetId;
          setDwellCooldownId(targetId);
          if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
          cooldownTimerRef.current = setTimeout(() => {
            if (dwellCooldownIdRef.current === targetId) {
              dwellCooldownIdRef.current = null;
            }
            setDwellCooldownId((curr) => (curr === targetId ? null : curr));
          }, Math.max(dwellRestPauseMs || 400, 50));

          onActivate();
        }
      }, 20);
    },
    [dwellMode, isBlocked, dwellDurationMs, dwellRestPauseMs]
  );

  // Pointer Down / Touch Start
  const handlePointerDown = useCallback(
    (targetId: string, onActivate: () => void, e?: React.PointerEvent | React.TouchEvent) => {
      if (isBlocked) return;

      let coords: { x: number; y: number } | undefined;
      if (e) {
        if ('clientX' in e && typeof e.clientX === 'number') {
          coords = { x: e.clientX, y: e.clientY };
        } else if ('touches' in e && e.touches && e.touches[0]) {
          coords = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
      }
      if (coords) {
        startPosRef.current = coords;
      }

      if (dwellMode === 'release') {
        pointerDownTargetIdRef.current = targetId;
      } else if (dwellMode === 'dwell') {
        handleStartDwell(targetId, onActivate, coords);
      }
    },
    [dwellMode, isBlocked, handleStartDwell]
  );

  // Pointer Up / Touch End
  const handlePointerUp = useCallback(
    (targetId: string, onActivate: () => void) => {
      if (isBlocked) return;

      if (dwellMode === 'release') {
        if (pointerDownTargetIdRef.current === targetId) {
          pointerDownTargetIdRef.current = null;
          startPosRef.current = null;
          lastPointerReleaseTimeRef.current = performance.now();
          lastReleaseTargetIdRef.current = targetId;
          onActivate();
        }
      } else if (dwellMode === 'dwell') {
        // Pointer lifted before dwell threshold was reached -> incomplete dwell cancelled
        handleCancelDwell(targetId);
      }
    },
    [dwellMode, isBlocked, handleCancelDwell]
  );

  // Pointer Enter (Desktop hover / eye gaze)
  const handlePointerEnter = useCallback(
    (targetId: string, onActivate: () => void, e?: React.PointerEvent) => {
      if (dwellMode === 'dwell') {
        const coords = e ? { x: e.clientX, y: e.clientY } : undefined;
        handleStartDwell(targetId, onActivate, coords);
      }
    },
    [dwellMode, handleStartDwell]
  );

  // Pointer Leave / Cancel
  const handlePointerLeaveOrCancel = useCallback(
    (targetId: string) => {
      if (dwellMode === 'release') {
        if (pointerDownTargetIdRef.current === targetId) {
          pointerDownTargetIdRef.current = null;
          startPosRef.current = null;
          lastCancelledReleaseTimeRef.current = performance.now();
        }
      } else if (dwellMode === 'dwell') {
        handleCancelDwell(targetId);
      }
    },
    [dwellMode, handleCancelDwell]
  );

  // Movement handler (cancels if moved outside element or exceeds movement tolerance)
  const checkMovementCancel = useCallback(
    (targetId: string, currentX: number, currentY: number, element?: HTMLElement | null) => {
      // 1. Check distance from starting point if known
      if (startPosRef.current) {
        const dx = Math.abs(currentX - startPosRef.current.x);
        const dy = Math.abs(currentY - startPosRef.current.y);
        if (dx > movementTolerancePx || dy > movementTolerancePx) {
          handlePointerLeaveOrCancel(targetId);
          return true;
        }
      }

      // 2. Check bounding box of target element
      if (element && typeof element.getBoundingClientRect === 'function') {
        const rect = element.getBoundingClientRect();
        const isOutside =
          currentX < rect.left ||
          currentX > rect.right ||
          currentY < rect.top ||
          currentY > rect.bottom;

        if (isOutside) {
          handlePointerLeaveOrCancel(targetId);
          return true;
        }
      }
      return false;
    },
    [movementTolerancePx, handlePointerLeaveOrCancel]
  );

  // Touch Move
  const handleTouchMove = useCallback(
    (e: React.TouchEvent, targetId: string) => {
      if (e.touches && e.touches[0]) {
        const touch = e.touches[0];
        checkMovementCancel(targetId, touch.clientX, touch.clientY, e.currentTarget as HTMLElement);
      }
    },
    [checkMovementCancel]
  );

  // Pointer Move
  const handlePointerMove = useCallback(
    (e: React.PointerEvent, targetId: string) => {
      checkMovementCancel(targetId, e.clientX, e.clientY, e.currentTarget as HTMLElement);
    },
    [checkMovementCancel]
  );

  // Click Handler
  const handleClick = useCallback(
    (targetId: string, onActivate: () => void, e?: React.MouseEvent) => {
      if (isBlocked) return;

      // 1. Dwell Mode: Ordinary click events MUST NEVER bypass the dwell threshold
      if (dwellMode === 'dwell') {
        if (e) {
          e.preventDefault?.();
          e.stopPropagation?.();
        }
        return;
      }

      // 2. Touch Release Mode:
      if (dwellMode === 'release') {
        const now = performance.now();

        // Suppress synthetic click right after pointerup
        const wasJustReleased =
          now - lastPointerReleaseTimeRef.current < 400 &&
          lastReleaseTargetIdRef.current === targetId;

        if (wasJustReleased) {
          if (e) {
            e.preventDefault?.();
            e.stopPropagation?.();
          }
          return;
        }

        // Suppress synthetic click right after cancelled drag
        const wasJustCancelled = now - lastCancelledReleaseTimeRef.current < 400;
        if (wasJustCancelled) {
          if (e) {
            e.preventDefault?.();
            e.stopPropagation?.();
          }
          return;
        }

        // Semantic activation for keyboard (Enter/Space) and screen readers (no preceding pointerdown/pointerup)
        onActivate();
        return;
      }

      // 3. Direct Mode: Standard click activation
      onActivate();
    },
    [dwellMode, isBlocked]
  );

  return {
    activeDwellId,
    dwellProgress,
    dwellCooldownId,
    handleStartDwell,
    handleCancelDwell,
    handlePointerDown,
    handlePointerUp,
    handlePointerEnter,
    handlePointerLeaveOrCancel,
    handleTouchMove,
    handlePointerMove,
    handleClick,
  };
}
