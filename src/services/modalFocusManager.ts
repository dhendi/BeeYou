/**
 * Modal Focus Manager & Accessibility Stack
 *
 * Implements W3C WAI-ARIA Modal Dialog (Design Pattern) standards:
 * 1. Automatic initial focus placement when dialogs open.
 * 2. Strict keyboard focus containment (Tab & Shift+Tab cycle within active modal).
 * 3. Focus restoration to the opener element upon modal dismissal (with safe fallback if opener was unmounted).
 * 4. Background content isolation (inert and aria-hidden on background siblings).
 * 5. Stack-based LIFO management for nested dialogs and portals (only topmost receives interaction).
 * 6. Dynamic adaptation when modal contents update asynchronously or change steps/tabs.
 * 7. Integration with Escape key and hardware back handling, honoring dismissal restrictions.
 */

export interface ModalFocusEntry {
  id: string;
  container: HTMLElement;
  opener?: HTMLElement | null;
  initialFocus?: HTMLElement | null | (() => HTMLElement | null);
  onClose?: () => boolean | void;
  preventDismiss?: boolean | (() => boolean);
  priority: number;
  order: number;
  trapFocus?: boolean;
  restoreFocus?: boolean;
  isolateBackground?: boolean;
  restoreIsolation?: () => void;
  observer?: MutationObserver | null;
}

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'area[href]:not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'iframe:not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]:not([tabindex="-1"])',
].join(', ');

export function isElementVisible(el: HTMLElement): boolean {
  if (!el || !el.ownerDocument || !el.ownerDocument.contains(el)) return false;
  
  // Element or ancestor has aria-hidden="true" or inert
  if (el.closest('[aria-hidden="true"], [inert]')) return false;

  if (typeof window !== 'undefined' && window.getComputedStyle) {
    try {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') {
        return false;
      }
    } catch {
      // In minimal test environments, proceed
    }
  }

  return true;
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  if (!container) return [];
  const rawList = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return rawList.filter((el) => {
    if (el.hasAttribute('disabled')) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.getAttribute('tabindex') === '-1') return false;
    return isElementVisible(el);
  });
}

class ModalFocusManager {
  private stack: ModalFocusEntry[] = [];
  private orderCounter = 0;
  private isListening = false;

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleFocusIn = this.handleFocusIn.bind(this);
  }

  private initListeners() {
    if (this.isListening || typeof window === 'undefined') return;
    window.addEventListener('keydown', this.handleKeyDown, true); // Capture phase to intercept before others
    window.addEventListener('focusin', this.handleFocusIn, true);
    this.isListening = true;
  }

  private destroyListeners() {
    if (!this.isListening || typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.handleKeyDown, true);
    window.removeEventListener('focusin', this.handleFocusIn, true);
    this.isListening = false;
  }

  public getTopmostModal(): ModalFocusEntry | null {
    return this.stack.length > 0 ? this.stack[0] : null;
  }

  public getStack(): ModalFocusEntry[] {
    return [...this.stack];
  }

  public registerModal(entry: Omit<ModalFocusEntry, 'order'>): () => void {
    this.initListeners();

    // Prune existing registration with same ID if any
    this.unregisterModal(entry.id, false);

    const order = ++this.orderCounter;
    const modal: ModalFocusEntry = {
      ...entry,
      order,
      trapFocus: entry.trapFocus !== false,
      restoreFocus: entry.restoreFocus !== false,
      isolateBackground: entry.isolateBackground !== false,
    };

    this.stack.push(modal);
    this.sortStack();

    // Apply background isolation for the new topmost modal
    this.updateBackgroundIsolation();

    // Place initial focus
    this.focusTopmost(modal);

    // Setup MutationObserver to preserve focus containment during asynchronous or step/tab updates
    this.setupMutationObserver(modal);

    return () => {
      this.unregisterModal(modal.id);
    };
  }

  public unregisterModal(id: string, restoreFocus = true): void {
    const idx = this.stack.findIndex((m) => m.id === id);
    if (idx === -1) return;

    const [modal] = this.stack.splice(idx, 1);

    // Cleanup observer
    if (modal.observer) {
      modal.observer.disconnect();
      modal.observer = null;
    }

    // Revert background isolation
    if (modal.restoreIsolation) {
      modal.restoreIsolation();
      modal.restoreIsolation = undefined;
    }

    // Restore focus to opener
    if (restoreFocus && modal.restoreFocus) {
      this.restoreOpenerFocus(modal.opener);
    }

    // If there is a remaining modal on the stack, re-activate it
    if (this.stack.length > 0) {
      this.updateBackgroundIsolation();
      this.focusTopmost(this.stack[0]);
    } else {
      this.destroyListeners();
    }
  }

  private sortStack() {
    this.stack.sort((a, b) => b.priority - a.priority || b.order - a.order);
  }

  public focusTopmost(modal = this.getTopmostModal()) {
    if (!modal || !modal.container) return;

    const performFocus = () => {
      // If focus is already inside this modal's container, preserve it
      const currentActive = typeof document !== 'undefined' ? document.activeElement : null;
      if (currentActive && modal.container.contains(currentActive) && currentActive !== modal.container) {
        return;
      }

      // 1. Check explicit initialFocus
      let target: HTMLElement | null = null;
      if (typeof modal.initialFocus === 'function') {
        try {
          target = modal.initialFocus();
        } catch {}
      } else if (modal.initialFocus) {
        target = modal.initialFocus;
      }

      if (target && isElementVisible(target) && typeof target.focus === 'function') {
        target.focus();
        return;
      }

      // 2. Query first focusable element inside modal container
      const focusables = getFocusableElements(modal.container);
      if (focusables.length > 0) {
        focusables[0].focus();
        return;
      }

      // 3. Fallback: focus the modal container itself
      if (!modal.container.hasAttribute('tabindex')) {
        modal.container.setAttribute('tabindex', '-1');
      }
      modal.container.focus();
    };

    // Execute immediately and in next tick/frame to ensure DOM mounting is settled
    performFocus();
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(performFocus);
    } else {
      setTimeout(performFocus, 0);
    }
  }

  private setupMutationObserver(modal: ModalFocusEntry) {
    if (typeof MutationObserver === 'undefined' || !modal.container) return;

    modal.observer = new MutationObserver(() => {
      // If topmost modal is still this modal, ensure focus didn't get lost
      if (this.getTopmostModal()?.id === modal.id) {
        const active = typeof document !== 'undefined' ? document.activeElement : null;
        if (!active || !modal.container.contains(active)) {
          // Focus lost due to unmounted child element (e.g. Tab switch or Step change)
          this.focusTopmost(modal);
        }
      }
    });

    try {
      modal.observer.observe(modal.container, {
        childList: true,
        subtree: true,
      });
    } catch {}
  }

  private updateBackgroundIsolation() {
    const top = this.getTopmostModal();
    if (!top || !top.container || top.isolateBackground === false) return;

    // Revert existing isolation on all modals in stack before reapplying
    for (const m of this.stack) {
      if (m.restoreIsolation) {
        m.restoreIsolation();
        m.restoreIsolation = undefined;
      }
    }

    const modifiedElements: Array<{ el: HTMLElement; prevInert: boolean; prevAriaHidden: string | null }> = [];
    const container = top.container;

    // Mark previous lower-level modals in the stack as inert (UNLESS they are ancestors of the active container)
    for (let i = 1; i < this.stack.length; i++) {
      const lower = this.stack[i];
      if (lower.container && lower.container !== container) {
        // If lower.container is an ancestor of the active container, DO NOT make it inert!
        // Setting an ancestor inert causes the active child dialog to inherit the inert state.
        if (lower.container.contains(container)) {
          continue;
        }
        const prevInert = Boolean((lower.container as any).inert || lower.container.hasAttribute('inert'));
        const prevAriaHidden = lower.container.getAttribute('aria-hidden');
        (lower.container as any).inert = true;
        lower.container.setAttribute('inert', '');
        lower.container.setAttribute('aria-hidden', 'true');
        modifiedElements.push({ el: lower.container, prevInert, prevAriaHidden });
      }
    }

    // Isolate siblings of modal container and siblings of all ancestors up to body
    let current: HTMLElement | null = container;
    while (current && current !== document.body && current.parentElement) {
      const parentElement: HTMLElement = current.parentElement;
      const siblings = Array.from(parentElement.children) as HTMLElement[];
      for (const sib of siblings) {
        if (sib !== current && !sib.contains(container)) {
          if (modifiedElements.some((m) => m.el === sib)) continue;
          const prevInert = Boolean((sib as any).inert || sib.hasAttribute('inert'));
          const prevAriaHidden = sib.getAttribute('aria-hidden');
          (sib as any).inert = true;
          sib.setAttribute('inert', '');
          sib.setAttribute('aria-hidden', 'true');
          modifiedElements.push({ el: sib, prevInert, prevAriaHidden });
        }
      }
      current = parentElement;
    }

    // Ensure no element on the active container's ancestor path has inert or aria-hidden="true"
    let ancestor: HTMLElement | null = container.parentElement;
    while (ancestor && ancestor !== document.body) {
      const hasInert = Boolean((ancestor as any).inert || ancestor.hasAttribute('inert'));
      const ariaHiddenVal = ancestor.getAttribute('aria-hidden');
      if (hasInert || ariaHiddenVal === 'true') {
        (ancestor as any).inert = false;
        ancestor.removeAttribute('inert');
        if (ariaHiddenVal === 'true') {
          ancestor.removeAttribute('aria-hidden');
        }
        if (!modifiedElements.some((m) => m.el === ancestor)) {
          modifiedElements.push({ el: ancestor, prevInert: hasInert, prevAriaHidden: ariaHiddenVal });
        }
      }
      ancestor = ancestor.parentElement;
    }

    top.restoreIsolation = () => {
      for (const { el, prevInert, prevAriaHidden } of modifiedElements) {
        try {
          (el as any).inert = prevInert;
          if (prevInert) {
            el.setAttribute('inert', '');
          } else {
            el.removeAttribute('inert');
          }
          if (prevAriaHidden !== null) {
            el.setAttribute('aria-hidden', prevAriaHidden);
          } else {
            el.removeAttribute('aria-hidden');
          }
        } catch {}
      }
    };
  }

  private restoreOpenerFocus(opener?: HTMLElement | null) {
    if (typeof document === 'undefined') return;

    if (opener && typeof opener.focus === 'function' && document.contains(opener)) {
      try {
        opener.focus();
        return;
      } catch {}
    }

    // Opener was unmounted or removed from DOM; fallback safely
    const fallback =
      document.querySelector<HTMLElement>('main') ||
      document.getElementById('root') ||
      document.body;

    if (fallback && typeof fallback.focus === 'function') {
      try {
        if (!fallback.hasAttribute('tabindex')) {
          fallback.setAttribute('tabindex', '-1');
        }
        fallback.focus();
      } catch {}
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    const top = this.getTopmostModal();
    if (!top || !top.container) return;

    // 1. Tab & Shift+Tab Focus Trapping
    if (e.key === 'Tab' && top.trapFocus) {
      const focusables = getFocusableElements(top.container);
      if (focusables.length === 0) {
        e.preventDefault();
        top.container.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        // Shift + Tab (Backward): wrap to last element when on first
        if (active === first || !top.container.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        // Tab (Forward): wrap to first element when on last
        if (active === last || !top.container.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }

    // 2. Escape Key Handling
    if (e.key === 'Escape') {
      const isPrevented = typeof top.preventDismiss === 'function' ? top.preventDismiss() : Boolean(top.preventDismiss);
      if (isPrevented) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (top.onClose) {
        const result = top.onClose();
        if (result === false) {
          // Dismissal rejected by modal
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
      }
    }
  }

  private handleFocusIn(e: FocusEvent) {
    const top = this.getTopmostModal();
    if (!top || !top.container || !top.trapFocus) return;

    const target = e.target as HTMLElement | null;
    if (target && !top.container.contains(target)) {
      // Focus escaped the topmost modal container -> redirect back inside
      e.preventDefault();
      e.stopPropagation();
      this.focusTopmost(top);
    }
  }
}

export const modalFocusManager = new ModalFocusManager();
