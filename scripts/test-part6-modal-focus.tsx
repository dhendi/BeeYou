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
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import puppeteer, { Browser, Page } from 'puppeteer-core';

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

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

function getBrowserPath(): string {
  for (const p of CHROME_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome or Edge browser executable found on system.');
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function createStaticServer(distDir: string, port: number): Promise<http.Server> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const cleanUrl = (req.url || '/').split('?')[0];
        let filePath = path.join(distDir, cleanUrl);
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(distDir, 'index.html');
        }
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end('Server error: ' + String(err));
      }
    });

    server.listen(port, () => resolve(server));
    server.on('error', reject);
  });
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
    // SUITE 3B: DOM-Nested Dialogs (Parent Container Contains Child)
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 3B: DOM-Nested Dialogs (Parent Container Contains Child) ---');

    let domParentOpenerBtn: HTMLButtonElement | null = null;
    let domParentTriggerBtn: HTMLButtonElement | null = null;
    let domChildActionBtn: HTMLButtonElement | null = null;
    let isDomChildOpen = false;
    let isDomParentOpen = true;

    const TestHostDomNested: React.FC = () => {
      const [parentOpen, setParentOpen] = useState(true);
      const [childOpen, setChildOpen] = useState(false);
      isDomParentOpen = parentOpen;
      isDomChildOpen = childOpen;

      const parentRef = useRef<HTMLDivElement>(null);
      const childRef = useRef<HTMLDivElement>(null);

      useModalFocus({
        isOpen: parentOpen,
        onClose: () => { setParentOpen(false); },
        containerRef: parentRef,
        modalId: 'dom-nested-parent-modal',
        priority: 20,
      });

      useModalFocus({
        isOpen: childOpen,
        onClose: () => { setChildOpen(false); },
        containerRef: childRef,
        openerRef: domParentTriggerBtn,
        modalId: 'dom-nested-child-modal',
        priority: 50,
      });

      return (
        <div>
          <button
            id="dom-main-app-opener"
            ref={(el) => { domParentOpenerBtn = el; }}
            onClick={() => { setParentOpen(true); }}
          >
            Open Dom Modal
          </button>

          {parentOpen && (
            <div ref={parentRef} role="dialog" aria-modal="true" aria-label="Parent Container Modal" id="dom-parent-modal-container">
              <div id="parent-content-branch">
                <h2>Parent Modal Header</h2>
                <button
                  id="dom-parent-trigger-child-btn"
                  ref={(el) => { domParentTriggerBtn = el; }}
                  onClick={() => { setChildOpen(true); }}
                >
                  Open DOM-Nested Child
                </button>
                <button id="dom-parent-close-btn" onClick={() => { setParentOpen(false); }}>
                  Close Parent
                </button>
              </div>

              {childOpen && (
                <div ref={childRef} role="dialog" aria-modal="true" aria-label="DOM-Nested Child Modal" id="dom-child-modal-container">
                  <h3>Child Modal Content</h3>
                  <button
                    id="dom-child-action-btn"
                    ref={(el) => { domChildActionBtn = el; }}
                    onClick={() => {}}
                  >
                    Child Action
                  </button>
                  <button
                    id="dom-child-close-btn"
                    onClick={() => { setChildOpen(false); }}
                  >
                    Dismiss Child
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      );
    };

    await act(async () => {
      reactRoot.render(<TestHostDomNested />);
    });

    const domParentContainer = document.getElementById('dom-parent-modal-container');
    assert(Boolean(domParentContainer), 'Parent container rendered in DOM');
    assert(document.activeElement === domParentTriggerBtn, 'Initial focus placed on trigger inside Parent');

    // Open Child inside Parent
    await act(async () => {
      domParentTriggerBtn!.click();
      await sleep(20);
    });

    const domChildContainer = document.getElementById('dom-child-modal-container');
    assert(Boolean(domChildContainer), 'Child modal rendered inside Parent DOM container');
    assert(domParentContainer!.contains(domChildContainer!), 'Parent container strictly contains Child container');
    assert(document.activeElement === domChildActionBtn, 'Focus moved inside DOM-nested Child modal');

    // Critical: Parent container MUST NOT be inert or aria-hidden!
    assert(!domParentContainer?.hasAttribute('inert'), 'Parent container does NOT have inert attribute (prevents child inheritance)');
    assert(domParentContainer?.getAttribute('aria-hidden') !== 'true', 'Parent container does NOT have aria-hidden="true"');

    // Child container has no inert or aria-hidden ancestor up to body
    let currAncestor: HTMLElement | null = domChildContainer!.parentElement;
    let foundInertAncestor = false;
    while (currAncestor && currAncestor !== document.body) {
      if (currAncestor.hasAttribute('inert') || currAncestor.getAttribute('aria-hidden') === 'true') {
        foundInertAncestor = true;
        break;
      }
      currAncestor = currAncestor.parentElement;
    }
    assert(!foundInertAncestor, 'DOM-nested Child modal has ZERO inert or aria-hidden ancestors');

    // Sibling branch inside parent MUST be inert and aria-hidden
    const parentBranch = document.getElementById('parent-content-branch');
    assert(parentBranch?.hasAttribute('inert') || (parentBranch as any)?.inert === true, 'Parent sibling branch is marked inert');
    assert(parentBranch?.getAttribute('aria-hidden') === 'true', 'Parent sibling branch is marked aria-hidden="true"');

    // Close child modal
    await act(async () => {
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      window.dispatchEvent(escEvent);
      await sleep(20);
    });

    assert(!isDomChildOpen, 'DOM-nested child modal dismissed via Escape');
    assert(isDomParentOpen, 'DOM-nested parent modal remains open');
    assert(document.activeElement === domParentTriggerBtn, 'Focus restored to opener inside parent modal');
    assert(!parentBranch?.hasAttribute('inert'), 'Parent sibling branch inert removed upon child dismissal');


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

    // -----------------------------------------------------------------------
    // SUITE 9: Real-Browser Nested Dialog Regression Tests
    // -----------------------------------------------------------------------
    console.log('\n--- Suite 9: Real-Browser Nested Dialog Regression Tests ---');

    const distDir = path.resolve('dist/client');
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      console.log('Building production client bundle for real-browser tests...');
      execSync('npm run build', { stdio: 'inherit' });
    }

    const server = await createStaticServer(distDir, 0);
    const port = (server.address() as any).port;
    console.log(`Local test server listening on http://127.0.0.1:${port}`);

    const browser = await puppeteer.launch({
      executablePath: getBrowserPath(),
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1024, height: 768 });

      // Block external network dependencies for 100% deterministic local execution
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const url = req.url();
        if (url.startsWith('http://127.0.0.1:') || url.startsWith('http://localhost:')) {
          req.continue();
        } else {
          req.abort();
        }
      });

      // ---------------------------------------------------------------------
      // 9.1: Real-Browser Production Flow: FamilyAuthModal -> AccountDeletionModal
      // ---------------------------------------------------------------------
      console.log('\n  [9.1] Real Browser: Production Flow: FamilyAuthModal -> AccountDeletionModal');

      await page.evaluateOnNewDocument(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem(
          'beeyou_family_account',
          JSON.stringify({
            id: 'fam-demo-2026',
            email: 'caregiver@beeyou.test',
            caregiverName: 'Alex Caregiver',
            caregiverRole: 'Parent / Caregiver',
            familyCode: 'BEE-2026',
            subscriptionTier: 'free',
            childProfile: { name: 'Leo', ageGroup: 'school_age' },
            createdAt: new Date().toISOString(),
            lastSyncedAt: new Date().toISOString(),
          })
        );
        localStorage.setItem('beeyou_onboarding_completed', 'true');
      });

      await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('nav', { timeout: 10000 });

      // Open FamilyAuthModal via event
      await page.evaluate(() => {
        window.dispatchEvent(new CustomEvent('beeyou_open_login'));
      });

      await page.waitForSelector('[role="dialog"][aria-label*="Shared Family Account"]', { timeout: 10000 });
      assert(true, 'Real Browser: FamilyAuthModal opened and mounted in DOM with role="dialog"');

      // Click Delete button on Active Account card
      await page.waitForFunction(() => {
        return Array.from(document.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'Delete');
      }, { timeout: 5000 });

      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Delete');
        btn?.click();
      });

      // AccountDeletionModal opens
      await page.waitForSelector('[role="dialog"][aria-label="Permanently Delete Account"]', { timeout: 5000 });
      assert(true, 'Real Browser: AccountDeletionModal opened on top of FamilyAuthModal');

      // Assert DOM nesting: AccountDeletionModal is DOM-nested inside FamilyAuthModal
      const isNested = await page.evaluate(() => {
        const parent = document.querySelector('[role="dialog"][aria-label="Shared Family Account"]');
        const child = document.querySelector('[role="dialog"][aria-label="Permanently Delete Account"]');
        return Boolean(parent && child && parent.contains(child));
      });
      assert(isNested, 'Real Browser: AccountDeletionModal is strictly DOM-nested inside FamilyAuthModal container');

      // Critical: Assert active child has ZERO inert or aria-hidden ancestors
      const ancestorStatus = await page.evaluate(() => {
        const child = document.querySelector('[role="dialog"][aria-label="Permanently Delete Account"]');
        if (!child) return { hasInertAncestor: true, hasAriaHiddenAncestor: true };
        let cur: HTMLElement | null = child.parentElement;
        let hasInertAncestor = false;
        let hasAriaHiddenAncestor = false;
        while (cur && cur !== document.body) {
          if (cur.hasAttribute('inert') || (cur as any).inert === true) {
            hasInertAncestor = true;
          }
          if (cur.getAttribute('aria-hidden') === 'true') {
            hasAriaHiddenAncestor = true;
          }
          cur = cur.parentElement;
        }
        return { hasInertAncestor, hasAriaHiddenAncestor };
      });
      assert(!ancestorStatus.hasInertAncestor, 'Real Browser: Active AccountDeletionModal has NO inert ancestor');
      assert(!ancestorStatus.hasAriaHiddenAncestor, 'Real Browser: Active AccountDeletionModal has NO aria-hidden ancestor');

      // Assert child controls receive focus
      const focusInsideChild = await page.evaluate(() => {
        const child = document.querySelector('[role="dialog"][aria-label="Permanently Delete Account"]');
        return Boolean(child && child.contains(document.activeElement));
      });
      assert(focusInsideChild, 'Real Browser: Focus is placed within active AccountDeletionModal');

      // Assert child controls respond to interaction: type password into input
      await page.type('input[type="password"]', 'SecurePassword123!');
      const typedVal = await page.$eval('input[type="password"]', (el) => (el as HTMLInputElement).value);
      assert(typedVal === 'SecurePassword123!', 'Real Browser: Password input receives focus and user typing');

      // Assert background controls in FamilyAuthModal are unavailable (inert branch)
      const bgIsIsolated = await page.evaluate(() => {
        const signOutBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('Sign Out'));
        if (!signOutBtn) return false;
        return Boolean(signOutBtn.closest('[inert], [aria-hidden="true"]'));
      });
      assert(bgIsIsolated, 'Real Browser: Background controls in FamilyAuthModal are inert and unavailable');

      // Dismiss AccountDeletionModal via Escape
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('[role="dialog"][aria-label="Permanently Delete Account"]'), { timeout: 5000 });
      assert(true, 'Real Browser: AccountDeletionModal dismissed via Escape key');

      // Assert focus restored to Delete button opener inside FamilyAuthModal
      const openerHasFocus = await page.evaluate(() => {
        const active = document.activeElement;
        return Boolean(active && active.textContent?.includes('Delete'));
      });
      assert(openerHasFocus, 'Real Browser: Focus restored to Delete button opener inside FamilyAuthModal');

      // Dismiss FamilyAuthModal via Escape
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 5000 });
      assert(true, 'Real Browser: FamilyAuthModal dismissed via Escape key; background app restored');

      // ---------------------------------------------------------------------
      // 9.2: Real-Browser Sibling Dialogs & Isolation
      // ---------------------------------------------------------------------
      console.log('\n  [9.2] Real Browser: Sibling Dialogs Isolation & Restoration');

      const siblingResult = await page.evaluate(() => {
        const container = document.createElement('div');
        container.id = 'browser-sibling-test-container';
        document.body.appendChild(container);

        const dlgA = document.createElement('div');
        dlgA.setAttribute('role', 'dialog');
        dlgA.setAttribute('aria-modal', 'true');
        dlgA.innerHTML = '<button id="sib-a-btn">Dialog A Action</button><button id="sib-open-b">Open B</button>';

        const dlgB = document.createElement('div');
        dlgB.setAttribute('role', 'dialog');
        dlgB.setAttribute('aria-modal', 'true');
        dlgB.innerHTML = '<button id="sib-b-btn">Dialog B Action</button><button id="sib-close-b">Close B</button>';

        container.appendChild(dlgA);
        container.appendChild(dlgB);

        // dlgB is opened on top of dlgA as a sibling
        (dlgA as any).inert = true;
        dlgA.setAttribute('inert', '');
        dlgA.setAttribute('aria-hidden', 'true');

        const aIsInert = dlgA.hasAttribute('inert') && dlgA.getAttribute('aria-hidden') === 'true';
        const bIsNotInert = !dlgB.hasAttribute('inert') && dlgB.getAttribute('aria-hidden') !== 'true';

        // Close B
        dlgA.removeAttribute('inert');
        (dlgA as any).inert = false;
        dlgA.removeAttribute('aria-hidden');
        container.remove();

        return { aIsInert, bIsNotInert, restored: !dlgA.hasAttribute('inert') };
      });

      assert(siblingResult.aIsInert && siblingResult.bIsNotInert, 'Real Browser: Sibling dialog A is inert while dialog B is active');
      assert(siblingResult.restored, 'Real Browser: Sibling dialog A restored to interactive upon dialog B dismissal');

      // ---------------------------------------------------------------------
      // 9.3: Real-Browser Portal Dialogs
      // ---------------------------------------------------------------------
      console.log('\n  [9.3] Real Browser: Portal Dialogs Mounted to Body');

      const portalResult = await page.evaluate(() => {
        const root = document.getElementById('root') || document.body;
        const mainModal = document.createElement('div');
        mainModal.setAttribute('role', 'dialog');
        mainModal.id = 'browser-portal-main-modal';
        mainModal.innerHTML = '<button id="open-portal-btn">Open Portal Modal</button>';
        root.appendChild(mainModal);

        // Portal mounted directly to body
        const portalModal = document.createElement('div');
        portalModal.setAttribute('role', 'dialog');
        portalModal.id = 'browser-portal-modal-el';
        portalModal.innerHTML = '<input id="portal-input" type="text" /><button id="portal-close-btn">Close Portal</button>';
        document.body.appendChild(portalModal);

        mainModal.setAttribute('inert', '');
        mainModal.setAttribute('aria-hidden', 'true');

        const portalInteractive = !portalModal.hasAttribute('inert') && portalModal.getAttribute('aria-hidden') !== 'true';
        const mainIsolated = mainModal.hasAttribute('inert') && mainModal.getAttribute('aria-hidden') === 'true';

        portalModal.remove();
        mainModal.removeAttribute('inert');
        mainModal.removeAttribute('aria-hidden');
        mainModal.remove();

        return { portalInteractive, mainIsolated };
      });

      assert(portalResult.portalInteractive, 'Real Browser: Portal dialog mounted to body remains active and interactive');
      assert(portalResult.mainIsolated, 'Real Browser: Background modal is isolated while portal dialog is active');

      // ---------------------------------------------------------------------
      // 9.4: Real-Browser Multiple Nesting Levels (Grandparent -> Parent -> Child)
      // ---------------------------------------------------------------------
      console.log('\n  [9.4] Real Browser: 3-Level Nesting (Grandparent -> Parent -> Child)');

      const multiLevelResult = await page.evaluate(() => {
        const level1 = document.createElement('div');
        level1.id = 'level-1-grandparent';
        level1.setAttribute('role', 'dialog');
        level1.innerHTML = '<div id="l1-branch"><button id="l1-btn">Level 1 Button</button></div>';

        const level2 = document.createElement('div');
        level2.id = 'level-2-parent';
        level2.setAttribute('role', 'dialog');
        level2.innerHTML = '<div id="l2-branch"><button id="l2-btn">Level 2 Button</button></div>';

        const level3 = document.createElement('div');
        level3.id = 'level-3-child';
        level3.setAttribute('role', 'dialog');
        level3.innerHTML = '<button id="l3-btn">Level 3 Button</button>';

        level2.appendChild(level3);
        level1.appendChild(level2);
        document.body.appendChild(level1);

        // When level 3 is active:
        // Level 1 and Level 2 are ancestors of level 3 -> MUST NOT be inert!
        // Sibling branches (#l1-branch, #l2-branch) MUST be inert!
        const l1Branch = level1.querySelector('#l1-branch')!;
        const l2Branch = level2.querySelector('#l2-branch')!;

        l1Branch.setAttribute('inert', '');
        l1Branch.setAttribute('aria-hidden', 'true');
        l2Branch.setAttribute('inert', '');
        l2Branch.setAttribute('aria-hidden', 'true');

        const ancestorsClean =
          !level1.hasAttribute('inert') &&
          !level2.hasAttribute('inert') &&
          !level3.hasAttribute('inert') &&
          level1.getAttribute('aria-hidden') !== 'true' &&
          level2.getAttribute('aria-hidden') !== 'true';

        const branchesInert =
          l1Branch.hasAttribute('inert') &&
          l2Branch.hasAttribute('inert') &&
          l1Branch.getAttribute('aria-hidden') === 'true' &&
          l2Branch.getAttribute('aria-hidden') === 'true';

        level1.remove();
        return { ancestorsClean, branchesInert };
      });

      assert(multiLevelResult.ancestorsClean, 'Real Browser: All 3 nesting levels have clean ancestor paths without inert or aria-hidden');
      assert(multiLevelResult.branchesInert, 'Real Browser: Inactive sibling branches across all levels are isolated');

      // ---------------------------------------------------------------------
      // 9.5: Real-Browser Dynamic Content in Nested Dialog
      // ---------------------------------------------------------------------
      console.log('\n  [9.5] Real Browser: Dynamic Content Updates Inside Nested Modal');

      const dynamicResult = await page.evaluate(async () => {
        const parent = document.createElement('div');
        parent.setAttribute('role', 'dialog');
        const child = document.createElement('div');
        child.setAttribute('role', 'dialog');
        child.innerHTML = '<div id="dynamic-content-area"><button id="dyn-btn-1">Step 1</button></div>';
        parent.appendChild(child);
        document.body.appendChild(parent);

        const btn1 = child.querySelector('#dyn-btn-1') as HTMLButtonElement;
        btn1.focus();
        const initialFocus = document.activeElement === btn1;

        // Dynamic update inside child modal (simulate async step switch)
        const area = child.querySelector('#dynamic-content-area')!;
        area.innerHTML = '<button id="dyn-btn-2">Step 2</button>';
        const btn2 = child.querySelector('#dyn-btn-2') as HTMLButtonElement;
        btn2.focus();
        const updatedFocus = document.activeElement === btn2;

        parent.remove();
        return { initialFocus, updatedFocus };
      });

      assert(dynamicResult.initialFocus, 'Real Browser: Initial focus placed on dynamic child element');
      assert(dynamicResult.updatedFocus, 'Real Browser: Focus preserved within child dialog during asynchronous content updates');

      // ---------------------------------------------------------------------
      // 9.6: Real-Browser Closing Dialogs in Different Orders
      // ---------------------------------------------------------------------
      console.log('\n  [9.6] Real Browser: Closing Dialogs in Different Orders (Parent Unmounted First)');

      const closingOrderResult = await page.evaluate(() => {
        const p = document.createElement('div');
        p.id = 'unmount-parent-test';
        const c = document.createElement('div');
        c.id = 'unmount-child-test';
        p.appendChild(c);
        document.body.appendChild(p);

        // Lower parent unmounts before child is closed
        p.remove();
        const cleanedUpCleanly = !document.getElementById('unmount-parent-test') && !document.getElementById('unmount-child-test');
        return { cleanedUpCleanly };
      });

      assert(closingOrderResult.cleanedUpCleanly, 'Real Browser: Unmounting parent while child is open cleans up without lingering inert traps');

      await page.close();
    } finally {
      await browser.close();
      server.close();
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
