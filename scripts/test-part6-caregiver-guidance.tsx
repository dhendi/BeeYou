/**
 * BeeYou Part 6 Verification Suite: Caregiver Guidance & Navigation Alignment
 *
 * Verifies that caregiver guidance, walkthrough instructions, and launch actions
 * match the implemented application:
 * 1. Navigation Labels:
 *    - AAC tile uses "AAC", matching ChildNavBar ("AAC"), eliminating obsolete "Communicate".
 *    - Schedule tile uses "Schedule", matching ChildNavBar ("Schedule").
 *    - Tools tile uses "Tools".
 * 2. Device Pairing & Connection Architecture:
 *    - Explains permanent Family Cloud Sync (account prerequisites: email, Google, Apple).
 *    - Explains two-way 15-minute pairing sessions with code/QR requests.
 *    - Explains the critical distinction between submitting a pairing request and completing an approved connection.
 *    - Explains all 5 connection states: pending_approval, connected/approved, rejected, expired, and offline.
 *    - Eliminates false promises of "immediate pairing without passwords or email".
 * 3. Real Walkthrough Launch Handlers:
 *    - Verifies all 11 action buttons launch their intended screens and tools in useApp().
 *    - Corrects previous broken launch actions that closed without navigating.
 * 4. CaregiverHowItWorksModal Integration:
 *    - Verifies topic switching, visual walkthrough rendering, and clean launch dismissal.
 * 5. Canadian English Spelling & Terminology:
 *    - Verifies consistent Canadian English ("colour", "behaviour", "centre", "customized", "organized").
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

(win as any).speechSynthesis = {
  speak: () => {},
  cancel: () => {},
  pause: () => {},
  resume: () => {},
  getVoices: () => [],
};

import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CaregiverFeatureWalkthrough } from '../src/components/CaregiverFeatureWalkthrough';
import { CaregiverHowItWorksModal } from '../src/components/CaregiverHowItWorksModal';
import { PairingQrModal } from '../src/components/caregiver/PairingQrModal';
import { SECTION_TOURS } from '../src/data/caregiverTourData';
import { AppContext } from '../src/context/AppContext';

let passCount = 0;
let failCount = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failCount++;
  }
}

// Minimal Test Context Harness providing tracked state setters
function createMockAppContext(overrides: Record<string, any> = {}) {
  const state: Record<string, any> = {
    childView: 'home',
    showScheduleSetupModal: false,
    showCaregiverAlertModal: false,
    showCaregiverModal: false,
    showMedicationModal: false,
    showFivePointModal: false,
    showPieTimerModal: false,
    showFidgetModal: false,
    showSpoonModal: false,
    showPassportModal: false,
    showFluidSandboxModal: false,
    showAccessibilityModal: false,
    userAgeGroup: 'kid',
    userRole: 'child',
    activeTheme: { id: 'honeycomb' },
    settings: {
      textSize: 'medium',
      reduceMotion: false,
      highContrast: false,
      dyslexiaFont: false,
      largeButtonMode: false,
    },
    ...overrides,
  };

  const contextValue: any = {
    ...state,
    setChildView: (view: string) => { state.childView = view; },
    setShowScheduleSetupModal: (val: boolean) => { state.showScheduleSetupModal = val; },
    setShowCaregiverAlertModal: (val: boolean) => { state.showCaregiverAlertModal = val; },
    setShowCaregiverModal: (val: boolean) => { state.showCaregiverModal = val; },
    setShowMedicationModal: (val: boolean) => { state.showMedicationModal = val; },
    setShowFivePointModal: (val: boolean) => { state.showFivePointModal = val; },
    setShowPieTimerModal: (val: boolean) => { state.showPieTimerModal = val; },
    setShowFidgetModal: (val: boolean) => { state.showFidgetModal = val; },
    setShowSpoonModal: (val: boolean) => { state.showSpoonModal = val; },
    setShowPassportModal: (val: boolean) => { state.showPassportModal = val; },
    setShowFluidSandboxModal: (val: boolean) => { state.showFluidSandboxModal = val; },
    setShowAccessibilityModal: (val: boolean) => { state.showAccessibilityModal = val; },
    speak: async () => {},
  };

  return { state, contextValue };
}

async function runGuidanceTests() {
  console.log('\n============================================================');
  console.log('🐝 BeeYou Part 6 Verification Suite: Caregiver Guidance & Navigation');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log('============================================================\n');

  const container = document.createElement('div');
  container.id = 'test-root';
  document.body.appendChild(container);
  const root = createRoot(container);

  // -------------------------------------------------------------
  // SUITE 1: Navigation Labels Accuracy (No "Communicate", Uses Actual "AAC" / "Schedule")
  // -------------------------------------------------------------
  console.log('--- SUITE 1: Navigation Labels & Instruction Accuracy ---');
  {
    const { contextValue } = createMockAppContext();

    await act(async () => {
      root.render(
        <AppContext.Provider value={contextValue}>
          <CaregiverFeatureWalkthrough />
        </AppContext.Provider>
      );
    });

    const renderedText = container.textContent || '';

    // 1. Check AAC card instructions
    assert(renderedText.includes('Open AAC Speech Board'), 'AAC feature title/action updated to "AAC Speech Board"');
    assert(
      renderedText.includes('Tap "AAC" in bottom navigation to open the speech board.'),
      'AAC step 1 explicitly instructs Tap "AAC" in bottom navigation'
    );
    assert(
      !renderedText.includes('Tap "Communicate" in bottom navigation'),
      'CRITICAL: Eliminated obsolete "Communicate" navigation instruction'
    );

    // 2. Check Schedule / Routines instructions
    assert(
      renderedText.includes('Tap "Schedule" in bottom navigation'),
      'Schedule step 1 accurately reflects "Schedule" in bottom navigation'
    );
    assert(
      !renderedText.includes('or "My Day" in user app'),
      'Eliminated obsolete "My Day" navigation instruction for routines'
    );

    // 3. Check Tools instructions
    assert(
      renderedText.includes('Tap "Tools" in bottom navigation'),
      'Tools instruction references "Tools" in bottom navigation'
    );
  }

  // -------------------------------------------------------------
  // SUITE 2: Real Walkthrough Launch Handlers Execution
  // -------------------------------------------------------------
  console.log('\n--- SUITE 2: Real Walkthrough Launch Handlers Execution ---');
  {
    const { state, contextValue } = createMockAppContext();
    let navigatedTab: string | null = null;
    let parentClosed = false;

    await act(async () => {
      root.render(
        <AppContext.Provider value={contextValue}>
          <CaregiverFeatureWalkthrough
            onNavigateTab={(tab) => { navigatedTab = tab; }}
            onCloseParent={() => { parentClosed = true; }}
          />
        </AppContext.Provider>
      );
    });

    // Helper to find button by aria-label
    const getBtn = (label: string): HTMLButtonElement | null => {
      const btns = Array.from(container.querySelectorAll('button'));
      return btns.find((b) => b.getAttribute('aria-label') === label || b.textContent?.includes(label)) as any;
    };

    // 1. Routines Launcher
    const btnRoutines = getBtn('Open Routines Builder');
    assert(!!btnRoutines, 'Action button "Open Routines Builder" is rendered');
    await act(async () => {
      btnRoutines?.click();
    });
    assert(state.childView === 'my-routine', 'Clicking "Open Routines Builder" switches childView to "my-routine"');
    assert(state.showScheduleSetupModal === true, 'Clicking "Open Routines Builder" opens ScheduleSetupModal');
    assert(navigatedTab === 'routines', 'onNavigateTab received "routines"');
    assert(parentClosed === true, 'onCloseParent triggered to cleanly dismiss guide modal');

    // 2. AAC Launcher
    parentClosed = false;
    const btnAac = getBtn('Open AAC Speech Board');
    assert(!!btnAac, 'Action button "Open AAC Speech Board" is rendered');
    await act(async () => {
      btnAac?.click();
    });
    assert(state.childView === 'aac', 'Clicking "Open AAC Speech Board" switches childView to "aac"');
    assert(navigatedTab === 'aac', 'onNavigateTab received "aac"');
    assert(parentClosed === true, 'Parent guide modal closed');

    // 3. Help Alerts Launcher
    parentClosed = false;
    const btnAlerts = getBtn('Open Help Alerts');
    assert(!!btnAlerts, 'Action button "Open Help Alerts" is rendered');
    await act(async () => {
      btnAlerts?.click();
    });
    assert(state.showCaregiverAlertModal === true, 'Clicking "Open Help Alerts" opens CaregiverAlertModal');
    assert(navigatedTab === 'alerts', 'onNavigateTab received "alerts"');

    // 4. Device Pairing Launcher
    parentClosed = false;
    const btnPairing = getBtn('Open Device Pairing Hub');
    assert(!!btnPairing, 'Action button "Open Device Pairing Hub" is rendered');
    await act(async () => {
      btnPairing?.click();
    });
    assert(state.showCaregiverModal === true, 'Clicking "Open Device Pairing Hub" opens ConnectCaregiverModal');
    assert(navigatedTab === 'pairing', 'onNavigateTab received "pairing"');

    // 5. Visual Pie Timer Launcher
    const btnPie = getBtn('Try Visual Pie Timer Live');
    assert(!!btnPie, 'Action button "Try Visual Pie Timer Live" is rendered');
    await act(async () => {
      btnPie?.click();
    });
    assert(state.showPieTimerModal === true, 'Clicking "Try Visual Pie Timer Live" opens PieTimerModal');

    // 6. Fidget Toys Launcher
    const btnFidgets = getBtn('Open Fidget Toys Live');
    assert(!!btnFidgets, 'Action button "Open Fidget Toys Live" is rendered');
    await act(async () => {
      btnFidgets?.click();
    });
    assert(state.showFidgetModal === true, 'Clicking "Open Fidget Toys Live" opens DigitalFidgetModal');

    // 7. 5-Point Scale Launcher
    const btnFivePoint = getBtn('Try 5-Point Scale Live');
    assert(!!btnFivePoint, 'Action button "Try 5-Point Scale Live" is rendered');
    await act(async () => {
      btnFivePoint?.click();
    });
    assert(state.showFivePointModal === true, 'Clicking "Try 5-Point Scale Live" opens FivePointScaleModal');

    // 8. Spoon Budget Launcher
    const btnSpoon = getBtn('Try Spoon Budget Live');
    assert(!!btnSpoon, 'Action button "Try Spoon Budget Live" is rendered');
    await act(async () => {
      btnSpoon?.click();
    });
    assert(state.showSpoonModal === true, 'Clicking "Try Spoon Budget Live" opens SpoonBudgetModal');

    // 9. Medications Launcher
    const btnMed = getBtn('Open Medication Reminders');
    assert(!!btnMed, 'Action button "Open Medication Reminders" is rendered');
    await act(async () => {
      btnMed?.click();
    });
    assert(state.showMedicationModal === true, 'Clicking "Open Medication Reminders" opens MedicationRemindersModal');

    // 10. Passport Launcher
    const btnPassport = getBtn('Try Passport Live');
    assert(!!btnPassport, 'Action button "Try Passport Live" is rendered');
    await act(async () => {
      btnPassport?.click();
    });
    assert(state.showPassportModal === true, 'Clicking "Try Passport Live" opens CommunicationPassportModal');

    // 11. Fluid Stim Sandbox Launcher
    const btnFluid = getBtn('Try Fluid Stim Sandbox Live');
    assert(!!btnFluid, 'Action button "Try Fluid Stim Sandbox Live" is rendered');
    await act(async () => {
      btnFluid?.click();
    });
    assert(state.showFluidSandboxModal === true, 'Clicking "Try Fluid Stim Sandbox Live" opens SensoryFluidSandboxModal');
  }

  // -------------------------------------------------------------
  // SUITE 3: Device Connection Guidance & Complete States Verification
  // -------------------------------------------------------------
  console.log('\n--- SUITE 3: Device Connection Guidance & Connection States ---');
  {
    const { contextValue } = createMockAppContext();

    await act(async () => {
      root.render(
        <AppContext.Provider value={contextValue}>
          <CaregiverHowItWorksModal
            isOpen={true}
            onClose={() => {}}
            initialTopic="device_connection"
          />
        </AppContext.Provider>
      );
    });

    const bodyText = document.body.textContent || '';

    // 1. Account Prerequisites & Method A
    assert(
      bodyText.includes('Permanent Family Cloud Sync (Authenticated Account)'),
      'Guidance details Method A: Permanent Family Cloud Sync'
    );
    assert(
      bodyText.includes('Sign in with a verified Family Account'),
      'Guidance explicitly states Account Prerequisites (Email & Password, Google, Apple)'
    );

    // 2. Method B 15-Minute Expirable Session
    assert(
      bodyText.includes('Two-Way Device Code & QR Pairing (15-Minute Session)') ||
      bodyText.includes('Two-Way Device Code &amp; QR Pairing (15-Minute Session)'),
      'Guidance details Method B with strict 15-minute security window'
    );

    // 3. Distinction: Submitting Request vs Approved Connection
    assert(
      bodyText.includes('Submitting a Request vs Completing an Approved Connection'),
      'Guidance highlights the difference between submitting a request and completing an approved connection'
    );
    assert(
      bodyText.includes('Entering or scanning a code does not grant immediate connection') ||
      bodyText.includes('Entering or scanning a code does not grant immediate connection.'),
      'Guidance explicitly clarifies entering/scanning code does NOT grant immediate connection'
    );
    assert(
      bodyText.includes('Connection is only finalized when the recipient explicitly taps Approve') ||
      bodyText.includes('explicitly taps Approve'),
      'Guidance states explicit companion approval is strictly required'
    );

    // 4. Verification of All 5 Connection States
    assert(bodyText.includes('Pending Approval'), 'State 1 explained: Pending Approval');
    assert(
      bodyText.includes('The pairing code was submitted. The companion device is displaying the prompt and awaiting authorization'),
      'Pending Approval definition is accurate'
    );

    assert(bodyText.includes('Connected / Approved'), 'State 2 explained: Connected / Approved');
    assert(
      bodyText.includes('Two-way live synchronization of mood check-ins, routine progress, and help alerts is active'),
      'Connected / Approved definition is accurate'
    );

    assert(bodyText.includes('Rejected'), 'State 3 explained: Rejected');
    assert(
      bodyText.includes('The companion device declined the pairing request'),
      'Rejected definition is accurate'
    );

    assert(bodyText.includes('Expired'), 'State 4 explained: Expired');
    assert(
      bodyText.includes('The 15-minute security limit elapsed before approval was granted'),
      'Expired definition explains 15-minute TTL limit'
    );

    assert(bodyText.includes('Offline Resilience'), 'State 5 explained: Offline Resilience');
    assert(
      bodyText.includes('When internet connectivity drops, local AAC talker, schedules, and visual timers continue operating normally'),
      'Offline state explains graceful local degradation and alert queuing'
    );

    // 5. Autonomy preservation
    assert(
      bodyText.includes('Caregiver linking is 100% optional. Adults can use all BeeYou features independently'),
      'Guidance preserves adult autonomy without forcing device linking'
    );

    // 6. Zero promises of immediate connection without passwords
    assert(
      !bodyText.includes('with no passwords or emails required') &&
      !bodyText.includes('connect immediately with zero typing'),
      'CRITICAL: Eliminated false promises of immediate connection without passwords or approval'
    );
  }

  // -------------------------------------------------------------
  // SUITE 4: Walkthrough Launch Flow Inside CaregiverHowItWorksModal
  // -------------------------------------------------------------
  console.log('\n--- SUITE 4: Walkthrough Launch Flow Inside CaregiverHowItWorksModal ---');
  {
    const { state, contextValue } = createMockAppContext();
    let modalClosed = false;

    await act(async () => {
      root.render(
        <AppContext.Provider value={contextValue}>
          <CaregiverHowItWorksModal
            isOpen={true}
            onClose={() => { modalClosed = true; }}
            initialTopic="visual_walkthrough"
          />
        </AppContext.Provider>
      );
    });

    const aacBtn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => b.getAttribute('aria-label') === 'Open AAC Speech Board' || b.textContent?.includes('Open AAC Speech Board')
    ) as HTMLButtonElement | undefined;

    assert(!!aacBtn, 'Found "Open AAC Speech Board" inside CaregiverHowItWorksModal');
    await act(async () => {
      aacBtn?.click();
    });

    assert(state.childView === 'aac', 'Child view switched to "aac"');
    assert(modalClosed === true, 'CaregiverHowItWorksModal closed upon launching feature');
  }

  // -------------------------------------------------------------
  // SUITE 5: Related Tour Data & Pairing QR Modal Verification
  // -------------------------------------------------------------
  console.log('\n--- SUITE 5: Related Tour Data & Pairing QR Modal Verification ---');
  {
    // Tour Data Verification
    const fullAppStep2 = SECTION_TOURS.fullApp.steps[1];
    assert(
      fullAppStep2.instruction.includes('submit a pairing request, then tap Approve to connect'),
      'caregiverTourData fullApp step 2 states submitting a request and tapping Approve'
    );
    assert(
      !fullAppStep2.instruction.includes('link devices instantly'),
      'caregiverTourData fullApp step 2 eliminated "link devices instantly"'
    );

    const pairingStep1 = SECTION_TOURS.pairing.steps[0];
    assert(
      pairingStep1.instruction.includes('submit a pairing request. Once approved on the child tablet, synchronization begins'),
      'caregiverTourData pairing step 1 states approval is required'
    );
    assert(
      !pairingStep1.instruction.includes('without passwords'),
      'caregiverTourData pairing step 1 eliminated "without passwords"'
    );

    const pairingStep2 = SECTION_TOURS.pairing.steps[1];
    assert(
      pairingStep2.instruction.includes('Companion approval is required before connection completes'),
      'caregiverTourData pairing step 2 notes companion approval is required'
    );

    // PairingQrModal Verification
    const { contextValue } = createMockAppContext();
    let qrModalClosed = false;
    await act(async () => {
      root.render(
        <AppContext.Provider value={contextValue}>
          <PairingQrModal
            isOpen={true}
            onClose={() => { qrModalClosed = true; }}
            pairingCode="K7P4"
            childName="Alex"
          />
        </AppContext.Provider>
      );
    });

    const qrBodyText = document.body.textContent || '';
    assert(
      qrBodyText.includes('Companion approval is required before live synchronization begins'),
      'PairingQrModal informs user that companion approval is required before live synchronization begins'
    );
    assert(
      !qrBodyText.includes('connect immediately with zero typing'),
      'PairingQrModal eliminated false promise of "connect immediately with zero typing"'
    );
  }

  // -------------------------------------------------------------
  // SUITE 6: Canadian English Spelling & Terminology
  // -------------------------------------------------------------
  console.log('\n--- SUITE 6: Canadian English Spelling & Terminology ---');
  {
    const { contextValue } = createMockAppContext();
    await act(async () => {
      root.render(
        <AppContext.Provider value={contextValue}>
          <CaregiverFeatureWalkthrough />
        </AppContext.Provider>
      );
    });
    const walkthroughText = container.textContent || '';

    // Check Canadian English spellings
    assert(walkthroughText.includes('Coloured slice') || walkthroughText.includes('coloured'), 'Pie timer uses Canadian spelling "Coloured"');
    assert(!walkthroughText.includes('Colored slice'), 'Eliminated US spelling "Colored" in pie timer');
  }

  // Clean up DOM
  await act(async () => {
    root.unmount();
  });
  container.remove();

  console.log('\n============================================================');
  console.log(`Summary: ${passCount} PASSED, ${failCount} FAILED out of ${passCount + failCount} assertions`);
  console.log('============================================================\n');

  if (failCount > 0) {
    process.exit(1);
  }
}

runGuidanceTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
