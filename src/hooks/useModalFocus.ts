import { useEffect, useLayoutEffect, useRef } from 'react';
import { modalFocusManager } from '../services/modalFocusManager';
import { useModalBackHandler } from '../services/modalBackHandler';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface UseModalFocusOptions {
  isOpen: boolean;
  onClose?: () => boolean | void;
  containerRef?: React.RefObject<HTMLElement | null>;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  openerRef?: React.RefObject<HTMLElement | null> | HTMLElement | null;
  preventDismiss?: boolean;
  priority?: number;
  modalId?: string;
  trapFocus?: boolean;
  restoreFocus?: boolean;
  isolateBackground?: boolean;
}

export function useModalFocus({
  isOpen,
  onClose,
  containerRef,
  initialFocusRef,
  openerRef,
  preventDismiss = false,
  priority = 10,
  modalId,
  trapFocus = true,
  restoreFocus = true,
  isolateBackground = true,
}: UseModalFocusOptions) {
  const internalRef = useRef<HTMLElement | null>(null);
  const effectiveRef = containerRef || internalRef;
  const savedOpenerRef = useRef<HTMLElement | null>(null);
  const idRef = useRef<string>(modalId || `modal-${Math.random().toString(36).substring(2, 9)}`);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const preventDismissRef = useRef(preventDismiss);
  preventDismissRef.current = preventDismiss;

  // 1. Capture the opener element when isOpen transitions from false to true
  useIsomorphicLayoutEffect(() => {
    if (isOpen) {
      if (openerRef) {
        if ('current' in openerRef) {
          savedOpenerRef.current = openerRef.current;
        } else {
          savedOpenerRef.current = openerRef;
        }
      } else if (typeof document !== 'undefined') {
        const active = document.activeElement as HTMLElement | null;
        if (!savedOpenerRef.current || (active && active !== document.body)) {
          savedOpenerRef.current = active;
        }
      }
    }
  }, [isOpen, openerRef]);

  // 2. Register modal container with ModalFocusManager for focus placement & trap
  useIsomorphicLayoutEffect(() => {
    if (!isOpen) return;

    const container = effectiveRef.current;
    if (!container) return;

    const unregister = modalFocusManager.registerModal({
      id: idRef.current,
      container,
      opener: savedOpenerRef.current,
      initialFocus: initialFocusRef ? () => initialFocusRef.current : undefined,
      onClose: () => onCloseRef.current?.(),
      preventDismiss: () => preventDismissRef.current,
      priority,
      trapFocus,
      restoreFocus,
      isolateBackground,
    });

    return () => {
      unregister();
      savedOpenerRef.current = null;
    };
  }, [
    isOpen,
    priority,
    trapFocus,
    restoreFocus,
    isolateBackground,
  ]);

  // 3. Coordinate with mobile hardware back handler
  useModalBackHandler(isOpen && !preventDismiss, () => {
    if (onCloseRef.current) {
      const res = onCloseRef.current();
      if (res === false) return false;
    }
  }, priority);

  return {
    modalRef: effectiveRef,
  };
}
