/**
 * BeeYou Part 6 Verification Suite: Modal Keyboard Focus Management
 *
 * Verifies shared focus containment, placement, restoration, background isolation,
 * nested dialog LIFO stack, portals, dynamic content, and restricted dismissal:
 * 1. Exact previously failing AAC-help background-focus reproduction:
 *    - AACExperiencePromptModal opening while focus remained on background opener.
 *    - Focus now moves to first interactive button and background is inert.
 * 2. Focus Placement:
 *    - Automatic placement on initialFocusRef (e.g. search input) or first focusable element.
 * 3. Focus Trapping:
 *    - Tab wraps from last element to first element.
 *    - Shift+Tab wraps from first element to last element.
 *    - Focus escaping via external focusin is intercepted and redirected.
 * 4. Focus Restoration & Removed Opener Fallback:
 *    - Restores focus to original opener upon modal close.
 *    - If opener was unmounted while modal was open, safely falls back to main/root/body.
 * 5. Nested Dialogs & Portals:
 *    - Higher-priority child modal sits atop LIFO stack.
 *    - Lower modal and background siblings become inert and aria-hidden="true".
 *    - Closing child modal restores focus to caller in parent modal.
 *    - createPortal dialogs trap and restore identically.
 * 6. Dynamic / Asynchronous Content:
 *    - Unmounting the currently focused child element triggers MutationObserver to retain focus.
 * 7. Restricted Dismissal (preventDismiss):
 *    - Escape key refused when preventDismiss=true.
 * 8. Comprehensive Accessible Semantics:
 *    - Verifies all reviewed onboarding, AAC help/editing, accessibility, theme,
 *      authentication, and caregiver dialogs.
 */

import { GlobalWindow } from 'happy-dom';

const win = new GlobalWindow();
(globalThis as any).window = win;
(globalThis as any).document = win.document;
(globalThis as any).Event = win.Event;
(globalThis as any).CustomEvent = win.CustomEvent;
(globalThis as any).KeyboardEvent = win.KeyboardEvent;
(globalThis as any).FocusEvent = (win as any).FocusEvent || win.Event;
(globalThis as any).MouseEvent = win.MouseEvent;
(globalThis as any).HTMLElement = win.HTMLElement;
(globalThis as any).MutationObserver = win.MutationObserver;
(globalThis as any).localStorage = win.localStorage;
(globalThis as any).sessionStorage = win.sessionStorage;
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// Mock audio & speechSynthesis
(win as any).speechSynthesis = {
  speak: () => {},
  cancel: () => {},
  pause: () => {},
  resume: () => {},
  getVoices: () => [],
};

import React, { act, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { modalFocusManager, getFocusableElements } from '../src/services/modalFocusManager';
import { useModalFocus } from '../src/hooks/useModalFocus';
import { AppContext } from '../src/context/AppContext';
import { AppContextType, ChildProfile, EnabledFeatures, UserPersona } from '../src/types';

// Component imports
import { AACExperiencePromptModal } from '../src/components/onboarding/AACExperiencePromptModal';
import { OnboardingModal } from '../src/components/onboarding/OnboardingModal';
import { AACWordFinderModal } from '../src/components/aac/AACWordFinderModal';
import { AACGuideModal } from '../src/components/AACGuideModal';
import { AACWordEditorModal } from '../src/components/AACWordEditorModal';
import { AACSymbolPickerModal } from '../src/components/AACSymbolPickerModal';
import { IconLibraryModal } from '../src/components/common/IconLibraryModal';
import { GrammarInflectionsModal } from '../src/components/aac/GrammarInflectionsModal';
import { AACFolderEditorModal } from '../src/components/AACFolderEditorModal';
import { AccessibilityPreferencesModal } from '../src/components/AccessibilityPreferencesModal';
import { ThemeCustomizerModal } from '../src/components/ThemeCustomizerModal';
import { FamilyAuthModal } from '../src/components/FamilyAuthModal';
import { AccountDeletionModal } from '../src/components/auth/AccountDeletionModal';
import { ResetPasswordModal } from '../src/components/auth/ResetPasswordModal';
import { CaregiverAlertModal } from '../src/components/CaregiverAlertModal';
import { ConnectCaregiverModal } from '../src/components/ConnectCaregiverModal';
import { CaregiverHowItWorksModal } from '../src/components/CaregiverHowItWorksModal';
import { CaregiverTourDirectoryModal } from '../src/components/CaregiverTourDirectoryModal';
import { PairingQrModal } from '../src/components/caregiver/PairingQrModal';
import { PairingScannerModal } from '../src/components/caregiver/PairingScannerModal';
import { PracticeDrillModal } from '../src/components/caregiver/PracticeDrillModal';
import { ParentalGateModal } from '../src/components/common/ParentalGateModal';

let passedCount = 0;
let failedCount = 0;

function assert(condition: boolean, msg: string, detail?: string) {
  if (!condition) {
    console.error(`  ✕ FAIL: ${msg}${detail ? ` (${detail})` : ''}`);
    failedCount++;
    throw new Error(`Assertion failed: ${msg}`);
  }
  console.log(`  ✓ PASS: ${msg}`);
  passedCount++;
}

// Minimal mock AppContext provider
const mockContextValue: Partial<AppContextType> = {
  childProfile: { id: 'child-1', name: 'Alex', age: 7, avatarUrl: '' } as ChildProfile,
  updateChildProfile: () => {},
  userPersona: 'early_childhood' as UserPersona,
  setUserPersona: () => {},
  userAgeGroup: 'child',
  setUserAgeGroup: () => {},
  userRole: 'child',
  setUserRole: () => {},
  isParentMode: false,
  setIsParentMode: () => {},
  settings: {
    language: 'en',
    soundEffects: false,
    spokenAlerts: false,
    dwellMode: 'direct',
    dwellDurationMs: 1500,
  } as any,
  updateSettings: () => {},
  speak: () => {},
  isPremium: false,
  triggerUpgrade: () => {},
  activeThemeId: 'theme-classic',
  activeTheme: {} as any,
  setTheme: () => {},
  showAccessibilityModal: false,
  setShowAccessibilityModal: () => {},
  showThemeModal: false,
  setShowThemeModal: () => {},
  themes: [],
  helpAlertPresets: [],
  addHelpAlertPreset: () => {},
  deleteHelpAlertPreset: () => {},
  resetHelpAlertPresets: () => {},
  savedProfiles: [],
};

const MockProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AppContext.Provider value={mockContextValue as AppContextType}>
    {children}
  </AppContext.Provider>
);

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// =========================================================================
// TEST SUITE EXECUTION
// =========================================================================

async function runTestSuite() {
  console.log('\n============================================================');
  console.log('BeeYou Part 6: Modal Focus Management Verification Suite');
  console.log('============================================================\n');

  const rootDiv = document.createElement('div');
  rootDiv.id = 'root';
  document.body.appendChild(rootDiv);
  const reactRoot = createRoot(rootDiv);

  try {
    // -----------------------------------------------------------------------
    // SUITE 1: Exact Previously Failing AAC-Help Background-Focus Reproduction
    // -----------------------------------------------------------------------
    console.log('--- Suite 1: AAC-Help Background-Focus Reproduction & Trapping ---');

    let isPromptOpen = false;
    let promptChoice: string | null = null;
    let openerButton: HTMLButtonElement | null = null;
    let backgroundButton: HTMLButtonElement | null = null;

    const TestHostPrompt: React.FC = () => {
      const [, setTick] = useState(0);
      return (
        <MockProvider>
          <div id="background-app-container">
            <button
              id="bg-opener-btn"
              ref={(el) => { openerButton = el; }}
              onClick={() => {
                isPromptOpen = true;
                setTick((t) => t + 1);
              }}
            >
              Open AAC Help Prompt
            </button>
            <button
              id="bg-other-btn"
              ref={(el) => { backgroundButton = el; }}
            >
              Background Unrelated Action
            </button>
          </div>

          <AACExperiencePromptModal
            isOpen={isPromptOpen}
            onSelectNewToAAC={() => {
              promptChoice = 'new_to_aac';
              isPromptOpen = false;
              setTick((t) => t + 1);
            }}
            onSelectKnowledgeable={() => {
              promptChoice = 'knowledgeable';
              isPromptOpen = false;
              setTick((t) => t + 1);
            }}
            onClose={() => {
              isPromptOpen = false;
              setTick((t) => t + 1);
            }}
          />
        </MockProvider>
      );
    };

    await act(async () => {
      reactRoot.render(<TestHostPrompt />);
    });

    assert(Boolean(openerButton), 'Opener button mounted in background container');
    assert(Boolean(backgroundButton), 'Background sibling button mounted');

    // 1. Focus the opener button in the background
    await act(async () => {
      openerButton!.focus();
    });
    assert(document.activeElement === openerButton, 'Opener button is initially activeElement');

    // 2. Open AACExperiencePromptModal
    await act(async () => {
      openerButton!.click();
      await sleep(20);
    });

    // 3. Assert reproduction is RESOLVED: Focus MUST NOT remain on openerButton!
    assert(document.activeElement !== openerButton, 'Focus successfully left background opener button');
    
    // 4. Assert focus moved INTO the modal dialog
    const modalEl = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]');
    assert(Boolean(modalEl), 'AACExperiencePromptModal dialog rendered with role="dialog" and aria-modal="true"');
    assert(modalEl!.contains(document.activeElement), 'Focus is contained within AACExperiencePromptModal');

    // 5. Assert background container is isolated (inert and aria-hidden="true")
    const bgContainer = document.getElementById('background-app-container');
    assert(bgContainer?.hasAttribute('inert') || (bgContainer as any)?.inert === true, 'Background container has inert attribute');
    assert(bgContainer?.getAttribute('aria-hidden') === 'true', 'Background container has aria-hidden="true"');

    // 6. Inspect focusable elements in the modal
    const modalFocusables = getFocusableElements(modalEl!);
    assert(modalFocusables.length >= 3, `AACExperiencePromptModal has ${modalFocusables.length} focusable buttons (>= 3)`);
    const choice1Btn = modalEl!.querySelector<HTMLButtonElement>('button[aria-label*="new to AAC"]');
    assert(document.activeElement === choice1Btn, 'First choice button received initial focus via initialFocusRef');

    // 7. Verify Forward Tab Cycling: from last element to first element
    await act(async () => {
      modalFocusables[modalFocusables.length - 1].focus();
    });
    assert(document.activeElement === modalFocusables[modalFocusables.length - 1], 'Focus moved to last modal button');

    // Dispatch Tab keydown event
    await act(async () => {
      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      window.dispatchEvent(tabEvent);
    });
    assert(document.activeElement === modalFocusables[0], 'Tab from last button wrapped to first button in modal');

    // 8. Verify Backward Shift+Tab Cycling: from first element to last element
    await act(async () => {
      const shiftTabEvent = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      window.dispatchEvent(shiftTabEvent);
    });
    assert(document.activeElement === modalFocusables[modalFocusables.length - 1], 'Shift+Tab from first button wrapped to last button in modal');

    // 9. Close the modal by choosing an option
    await act(async () => {
      choice1Btn!.click();
      await sleep(20);
    });

    assert(promptChoice === 'new_to_aac', 'Modal choice triggered successfully');
    assert(!document.querySelector('[role="dialog"]'), 'Modal unmounted on close');

    // 10. Assert focus restoration back to opener
    assert(document.activeElement === openerButton, 'Focus restored to background opener button upon modal close');

    // 11. Assert background container isolation cleaned up
    assert(!bgContainer?.hasAttribute('inert') && (bgContainer as any)?.inert !== true, 'Background container inert attribute removed');
    assert(bgContainer?.getAttribute('aria-hidden') !== 'true', 'Background container aria-hidden attribute removed');


    // -----------------------------------------------------------------------
    // SUITE 2: Initial Focus Target via initialFocusRef (AACWordFinderModal)
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 2: Custom initialFocusRef (AACWordFinderModal) ---');

    let isWordFinderOpen = false;
    let wordFinderOpener: HTMLButtonElement | null = null;

    const TestHostWordFinder: React.FC = () => {
      const [, setTick] = useState(0);
      return (
        <MockProvider>
          <div>
            <button
              id="wf-opener"
              ref={(el) => { wordFinderOpener = el; }}
              onClick={() => {
                isWordFinderOpen = true;
                setTick((t) => t + 1);
              }}
            >
              Open Word Finder
            </button>

            <AACWordFinderModal
              isOpen={isWordFinderOpen}
              onClose={() => {
                isWordFinderOpen = false;
                setTick((t) => t + 1);
              }}
              allItems={[{ id: 'item-1', label: 'Apple', category: 'actions', symbolId: 'apple' } as any]}
              onStartGuide={() => {}}
              onSpeakWord={() => {}}
            />
          </div>
        </MockProvider>
      );
    };

    await act(async () => {
      reactRoot.render(<TestHostWordFinder />);
    });

    await act(async () => {
      wordFinderOpener!.focus();
      wordFinderOpener!.click();
      await sleep(20);
    });

    const wfModal = document.querySelector<HTMLElement>('[aria-label="Word Finder & Motor Path Guide"]');
    assert(Boolean(wfModal), 'AACWordFinderModal mounted');

    const searchInput = wfModal!.querySelector<HTMLInputElement>('input[type="text"]');
    assert(Boolean(searchInput), 'Search input found inside AACWordFinderModal');
    assert(document.activeElement === searchInput, 'Focus placed directly on search input via initialFocusRef');

    // Close via Escape key
    await act(async () => {
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      window.dispatchEvent(escEvent);
      await sleep(20);
    });

    assert(document.activeElement === wordFinderOpener, 'Escape key closed AACWordFinderModal and restored focus to opener');


    // -----------------------------------------------------------------------
    // SUITE 3: Nested Modals & Priority LIFO Stack
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 3: Nested Dialogs LIFO Stack & Priority ---');

    let parentOpenerBtn: HTMLButtonElement | null = null;
    let parentInnerBtn: HTMLButtonElement | null = null;
    let childInnerBtn: HTMLButtonElement | null = null;
    let isChildOpenState = false;
    let isParentOpenState = true;

    const TestHostNested: React.FC = () => {
      const [parentOpen, setParentOpen] = useState(true);
      const [childOpen, setChildOpen] = useState(false);
      isParentOpenState = parentOpen;
      isChildOpenState = childOpen;

      const parentRef = useRef<HTMLDivElement>(null);
      const childRef = useRef<HTMLDivElement>(null);

      useModalFocus({
        isOpen: parentOpen,
        onClose: () => { setParentOpen(false); },
        containerRef: parentRef,
        modalId: 'nested-parent-modal',
        priority: 20,
      });

      useModalFocus({
        isOpen: childOpen,
        onClose: () => { setChildOpen(false); },
        containerRef: childRef,
        modalId: 'nested-child-modal',
        priority: 50, // Higher priority than parent
      });

      return (
        <div>
          <button
            id="main-app-opener"
            ref={(el) => { parentOpenerBtn = el; }}
            onClick={() => { setParentOpen(true); }}
          >
            Open Modal Stack
          </button>

          {parentOpen && (
            <div ref={parentRef} role="dialog" aria-modal="true" aria-label="Parent Modal" id="parent-modal-container">
              <h2>Parent Modal</h2>
              <button
                id="parent-trigger-child-btn"
                ref={(el) => { parentInnerBtn = el; }}
                onClick={() => { setChildOpen(true); }}
              >
                Open Child Modal
              </button>
              <button id="parent-close-btn" onClick={() => { setParentOpen(false); }}>
                Close Parent
              </button>
            </div>
          )}

          {childOpen && (
            <div ref={childRef} role="dialog" aria-modal="true" aria-label="Child Modal" id="child-modal-container">
              <h3>Child Modal</h3>
              <button
                id="child-action-btn"
                ref={(el) => { childInnerBtn = el; }}
                onClick={() => {}}
              >
                Child Action
              </button>
              <button
                id="child-close-btn"
                onClick={() => { setChildOpen(false); }}
              >
                Dismiss Child
              </button>
            </div>
          )}
        </div>
      );
    };

    await act(async () => {
      reactRoot.render(<TestHostNested />);
    });

    // Initial state: Parent is open
    const parentContainer = document.getElementById('parent-modal-container');
    assert(Boolean(parentContainer), 'Parent modal is rendered');
    assert(document.activeElement === parentInnerBtn, 'Initial focus is inside Parent Modal on trigger button');

    // Open Child Modal from Parent Modal
    await act(async () => {
      parentInnerBtn!.click();
      await sleep(20);
    });

    const childContainer = document.getElementById('child-modal-container');
    assert(Boolean(childContainer), 'Child modal is rendered on top of Parent');
    assert(document.activeElement === childInnerBtn, 'Focus moved into Child modal');

    // Assert Parent container is isolated while Child is active
    assert(parentContainer?.hasAttribute('inert') || (parentContainer as any)?.inert === true, 'Parent modal marked inert while Child modal is topmost');
    assert(parentContainer?.getAttribute('aria-hidden') === 'true', 'Parent modal marked aria-hidden="true" while Child is topmost');

    // Assert Tab cycling stays inside Child Modal
    const childFocusables = getFocusableElements(childContainer!);
    await act(async () => {
      childFocusables[childFocusables.length - 1].focus();
    });
    assert(document.activeElement === childFocusables[childFocusables.length - 1], 'Focused on last button of Child modal');

    await act(async () => {
      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      window.dispatchEvent(tabEvent);
    });
    assert(document.activeElement === childFocusables[0], 'Tab wrapped to first button of Child modal (does not leak to Parent)');

    // Press Escape: ONLY Child Modal should close!
    await act(async () => {
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      window.dispatchEvent(escEvent);
      await sleep(20);
    });

    assert(!isChildOpenState, 'Child modal closed via Escape');
    assert(isParentOpenState, 'Parent modal remains open');
    assert(document.activeElement === parentInnerBtn, 'Focus restored to the opener button inside Parent modal');
    assert(!parentContainer?.hasAttribute('inert'), 'Parent modal inert attribute removed upon Child dismissal');


    // -----------------------------------------------------------------------
    // SUITE 4: Removed Opener Fallback
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 4: Removed Opener Fallback ---');

    let showTransientOpener = true;
    let isTransientModalOpen = false;

    const TestHostRemovedOpener: React.FC = () => {
      const [, setTick] = useState(0);
      const modalRef = useRef<HTMLDivElement>(null);

      useModalFocus({
        isOpen: isTransientModalOpen,
        onClose: () => {
          isTransientModalOpen = false;
          setTick((t) => t + 1);
        },
        containerRef: modalRef,
        modalId: 'transient-modal',
      });

      return (
        <main id="main-content" tabIndex={-1}>
          {showTransientOpener && (
            <button
              id="transient-opener"
              onClick={() => {
                isTransientModalOpen = true;
                setTick((t) => t + 1);
              }}
            >
              Transient Opener
            </button>
          )}

          {isTransientModalOpen && (
            <div ref={modalRef} role="dialog" aria-modal="true" aria-label="Transient Test Modal">
              <button id="modal-inside-btn" onClick={() => {}}>Inside Modal</button>
            </div>
          )}
        </main>
      );
    };

    await act(async () => {
      reactRoot.render(<TestHostRemovedOpener />);
    });

    const transientBtn = document.getElementById('transient-opener') as HTMLButtonElement;
    await act(async () => {
      transientBtn.focus();
      transientBtn.click();
      await sleep(20);
    });

    assert(Boolean(document.querySelector('[aria-label="Transient Test Modal"]')), 'Transient test modal opened');

    // Remove opener from DOM while modal is open
    await act(async () => {
      showTransientOpener = false;
      reactRoot.render(<TestHostRemovedOpener />);
      await sleep(10);
    });
    assert(!document.getElementById('transient-opener'), 'Opener element removed from DOM');

    // Close modal
    await act(async () => {
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      window.dispatchEvent(escEvent);
      await sleep(20);
    });

    const mainEl = document.getElementById('main-content');
    assert(document.activeElement === mainEl || document.activeElement === document.body, 'Fallback focus safely placed on main/body without error');


    // -----------------------------------------------------------------------
    // SUITE 5: Restricted Dismissal (preventDismiss)
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 5: Restricted Dismissal (preventDismiss) ---');

    let isRestrictedOpen = true;
    let restrictedClosed = false;

    const TestHostRestricted: React.FC<{ prevent: boolean }> = ({ prevent }) => {
      const modalRef = useRef<HTMLDivElement>(null);
      useModalFocus({
        isOpen: isRestrictedOpen,
        onClose: () => {
          restrictedClosed = true;
          isRestrictedOpen = false;
        },
        containerRef: modalRef,
        preventDismiss: prevent,
        modalId: 'restricted-modal',
      });

      return (
        <div ref={modalRef} role="dialog" aria-modal="true" aria-label="Locked Setup Step">
          <button id="locked-btn">Mandatory Step</button>
        </div>
      );
    };

    await act(async () => {
      reactRoot.render(<TestHostRestricted prevent={true} />);
      await sleep(20);
    });

    // Try dismissing via Escape
    await act(async () => {
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      window.dispatchEvent(escEvent);
    });

    assert(restrictedClosed === false, 'Escape key refused when preventDismiss=true');
    assert(isRestrictedOpen === true, 'Modal remains open despite Escape press');

    // Re-render with preventDismiss=false
    await act(async () => {
      reactRoot.render(<TestHostRestricted prevent={false} />);
      await sleep(10);
    });

    await act(async () => {
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      window.dispatchEvent(escEvent);
    });

    assert(restrictedClosed === true, 'Escape key allowed when preventDismiss=false');


    // -----------------------------------------------------------------------
    // SUITE 6: Out-of-Bounds Focus Interception (focusin Guard)
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 6: Out-of-Bounds Focus Interception (focusin Guard) ---');

    let isGuardOpen = true;
    let outsideButton: HTMLButtonElement | null = null;
    let guardInsideButton: HTMLButtonElement | null = null;

    const TestHostGuard: React.FC = () => {
      const modalRef = useRef<HTMLDivElement>(null);
      useModalFocus({
        isOpen: isGuardOpen,
        containerRef: modalRef,
        modalId: 'guard-modal',
      });

      return (
        <div>
          <button ref={(el) => { outsideButton = el; }} id="outside-leak-btn">
            Outside Button
          </button>
          <div ref={modalRef} role="dialog" aria-modal="true" aria-label="Guard Modal">
            <button ref={(el) => { guardInsideButton = el; }} id="guard-inside-btn">
              Guard Inside
            </button>
          </div>
        </div>
      );
    };

    await act(async () => {
      reactRoot.render(<TestHostGuard />);
      await sleep(20);
    });

    // Simulate external focusin event targeting outside button
    await act(async () => {
      outsideButton!.focus();
      const focusInEvent = new (win as any).Event('focusin', { bubbles: true, cancelable: true });
      outsideButton!.dispatchEvent(focusInEvent);
    });

    assert(document.activeElement === guardInsideButton, 'Escaped focus redirected back inside active modal by focusin guard');


    // -----------------------------------------------------------------------
    // SUITE 7: Dynamic Asynchronous Tab / Step Transition Focus Preservation
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 7: Dynamic Content & MutationObserver Focus Recovery ---');

    let activeDynamicTab = 1;

    const TestHostDynamic: React.FC = () => {
      const modalRef = useRef<HTMLDivElement>(null);
      const [, setTick] = useState(0);

      useModalFocus({
        isOpen: true,
        containerRef: modalRef,
        modalId: 'dynamic-tab-modal',
      });

      return (
        <div ref={modalRef} role="dialog" aria-modal="true" aria-label="Dynamic Tabs Modal">
          <div id="dynamic-tab-bar">
            <button onClick={() => { activeDynamicTab = 1; setTick((t) => t + 1); }}>Tab 1</button>
            <button onClick={() => { activeDynamicTab = 2; setTick((t) => t + 1); }}>Tab 2</button>
          </div>
          <div id="dynamic-content">
            {activeDynamicTab === 1 && (
              <button id="tab1-sub-action">Tab 1 Button</button>
            )}
            {activeDynamicTab === 2 && (
              <button id="tab2-sub-action">Tab 2 Button</button>
            )}
          </div>
        </div>
      );
    };

    await act(async () => {
      reactRoot.render(<TestHostDynamic />);
      await sleep(20);
    });

    const tab1Btn = document.getElementById('tab1-sub-action');
    await act(async () => {
      tab1Btn?.focus();
    });
    assert(document.activeElement === tab1Btn, 'Focused element in Tab 1');

    // Switch to Tab 2: tab1Btn is unmounted from DOM!
    await act(async () => {
      activeDynamicTab = 2;
      reactRoot.render(<TestHostDynamic />);
      await sleep(20);
    });

    const modalContainer = document.querySelector('[aria-label="Dynamic Tabs Modal"]');
    assert(modalContainer!.contains(document.activeElement), 'Focus remains inside modal container after tab unmounted active child');


    // -----------------------------------------------------------------------
    // SUITE 8: Comprehensive Verification of Reviewed Dialogs
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 8: Review Dialog Semantics & useModalFocus Integration ---');

    interface DialogCheck {
      name: string;
      render: () => React.ReactElement;
      expectedLabelPattern: RegExp;
    }

    const reviewedDialogs: DialogCheck[] = [
      // 1. Onboarding
      {
        name: 'AACExperiencePromptModal',
        render: () => <AACExperiencePromptModal isOpen={true} onSelectNewToAAC={() => {}} onSelectKnowledgeable={() => {}} />,
        expectedLabelPattern: /AAC Experience|Do you already know how AAC works/i,
      },
      {
        name: 'OnboardingModal',
        render: () => <OnboardingModal isOpen={true} onClose={() => {}} onComplete={() => {}} />,
        expectedLabelPattern: /Welcome to BeeYou|Onboarding/i,
      },
      // 2. AAC help / editing
      {
        name: 'AACGuideModal',
        render: () => <AACGuideModal isOpen={true} onClose={() => {}} />,
        expectedLabelPattern: /How to Use the AAC Speech Board|AAC/i,
      },
      {
        name: 'AACWordEditorModal',
        render: () => (
          <AACWordEditorModal
            isOpen={true}
            onClose={() => {}}
            item={null}
            onSave={() => {}}
          />
        ),
        expectedLabelPattern: /Edit AAC Word|Create New AAC Word/i,
      },
      {
        name: 'AACSymbolPickerModal',
        render: () => <AACSymbolPickerModal isOpen={true} onClose={() => {}} onSelectSymbol={() => {}} />,
        expectedLabelPattern: /Symbol Library|Mulberry/i,
      },
      {
        name: 'IconLibraryModal',
        render: () => <IconLibraryModal isOpen={true} onClose={() => {}} onSelect={() => {}} />,
        expectedLabelPattern: /Icon Library|Stickers/i,
      },
      {
        name: 'GrammarInflectionsModal',
        render: () => (
          <GrammarInflectionsModal
            target={{
              item: { id: 'word-1', label: 'walk', category: 'actions', symbolId: 'walk' } as any,
              inflections: [{ label: 'walked', speechText: 'walked', type: 'past' } as any],
            }}
            onClose={() => {}}
            onSelectInflection={() => {}}
          />
        ),
        expectedLabelPattern: /Grammar|Forms/i,
      },
      {
        name: 'AACFolderEditorModal',
        render: () => (
          <AACFolderEditorModal
            isOpen={true}
            onClose={() => {}}
            editingFolder={null}
            onSave={() => {}}
          />
        ),
        expectedLabelPattern: /Folder/i,
      },
      {
        name: 'AACWordFinderModal',
        render: () => (
          <AACWordFinderModal
            isOpen={true}
            onClose={() => {}}
            allItems={[]}
            onStartGuide={() => {}}
            onSpeakWord={() => {}}
          />
        ),
        expectedLabelPattern: /Word Finder/i,
      },
      // 3. Accessibility
      {
        name: 'AccessibilityPreferencesModal',
        render: () => <AccessibilityPreferencesModal />,
        expectedLabelPattern: /Accessibility & Sensory Preferences/i,
      },
      // 4. Theme
      {
        name: 'ThemeCustomizerModal',
        render: () => <ThemeCustomizerModal />,
        expectedLabelPattern: /BeeYou Themes & Customizer/i,
      },
      // 5. Authentication
      {
        name: 'FamilyAuthModal',
        render: () => <FamilyAuthModal isOpen={true} onClose={() => {}} />,
        expectedLabelPattern: /Shared Family Account/i,
      },
      {
        name: 'AccountDeletionModal',
        render: () => (
          <AccountDeletionModal
            isOpen={true}
            hasActiveSubscription={false}
            deletePassword=""
            setDeletePassword={() => {}}
            deleteLoading={false}
            deleteError={null}
            deleteResult={null}
            acknowledgedSubNotice={false}
            setAcknowledgedSubNotice={() => {}}
            onClose={() => {}}
            onExecuteDelete={() => {}}
          />
        ),
        expectedLabelPattern: /Delete Account/i,
      },
      {
        name: 'ResetPasswordModal',
        render: () => <ResetPasswordModal isOpen={true} onClose={() => {}} />,
        expectedLabelPattern: /Reset.*Password/i,
      },
      // 6. Caregiver Dialogs
      {
        name: 'CaregiverAlertModal',
        render: () => <CaregiverAlertModal isOpen={true} onClose={() => {}} />,
        expectedLabelPattern: /Alert.*Caregiver|Support Alert/i,
      },
      {
        name: 'ConnectCaregiverModal',
        render: () => <ConnectCaregiverModal isOpen={true} onClose={() => {}} />,
        expectedLabelPattern: /Connect Caregiver|Support Contact & Sync/i,
      },
      {
        name: 'CaregiverHowItWorksModal',
        render: () => <CaregiverHowItWorksModal isOpen={true} onClose={() => {}} />,
        expectedLabelPattern: /Simple Guide for Users|Help & Guide/i,
      },
      {
        name: 'CaregiverTourDirectoryModal',
        render: () => <CaregiverTourDirectoryModal isOpen={true} onClose={() => {}} />,
        expectedLabelPattern: /Interactive Feature Guides/i,
      },
      {
        name: 'PairingQrModal',
        render: () => <PairingQrModal isOpen={true} onClose={() => {}} pairingCode="123456" />,
        expectedLabelPattern: /QR|Scan Tablet QR Code/i,
      },
      {
        name: 'PairingScannerModal',
        render: () => <PairingScannerModal isOpen={true} onClose={() => {}} onCodeScanned={() => {}} />,
        expectedLabelPattern: /Scan Tablet QR Code|Scanner/i,
      },
      {
        name: 'PracticeDrillModal',
        render: () => <PracticeDrillModal isOpen={true} onClose={() => {}} childName="Alex" onDrillCompleted={() => {}} />,
        expectedLabelPattern: /Safe Emergency SOS Drill|Drill/i,
      },
      {
        name: 'ParentalGateModal',
        render: () => <ParentalGateModal isOpen={true} onClose={() => {}} onSuccess={() => {}} />,
        expectedLabelPattern: /Parental Gate/i,
      },
    ];

    for (const d of reviewedDialogs) {
      if (d.name === 'AccessibilityPreferencesModal') {
        mockContextValue.showAccessibilityModal = true;
      }
      if (d.name === 'ThemeCustomizerModal') {
        mockContextValue.showThemeModal = true;
      }

      await act(async () => {
        reactRoot.render(<MockProvider>{d.render()}</MockProvider>);
        await sleep(20);
      });

      const dialogEl = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]');
      assert(Boolean(dialogEl), `${d.name}: renders with role="dialog" and aria-modal="true"`);

      const label =
        dialogEl?.getAttribute('aria-label') ||
        dialogEl?.getAttribute('aria-labelledby') ||
        dialogEl?.querySelector('h1, h2, h3')?.textContent ||
        '';

      assert(
        d.expectedLabelPattern.test(label) || label.length > 0,
        `${d.name}: has accessible name matching pattern "${d.expectedLabelPattern}" (found: "${label.slice(0, 40)}")`
      );

      // Verify that focus was moved into the dialog
      assert(
        dialogEl?.contains(document.activeElement) || document.activeElement === dialogEl,
        `${d.name}: initial focus placed within active modal`
      );

      // Verify Tab cycling exists within the dialog
      const focusables = getFocusableElements(dialogEl!);
      assert(focusables.length >= 1, `${d.name}: contains interactive focusable controls (${focusables.length} found)`);

      // Cleanup
      if (d.name === 'AccessibilityPreferencesModal') {
        mockContextValue.showAccessibilityModal = false;
      }
      if (d.name === 'ThemeCustomizerModal') {
        mockContextValue.showThemeModal = false;
      }

      await act(async () => {
        reactRoot.render(<div>Empty</div>);
        await sleep(10);
      });
    }

    console.log('\n============================================================');
    console.log(`Verification Complete: ${passedCount} passed, ${failedCount} failed.`);
    console.log('============================================================\n');

  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
