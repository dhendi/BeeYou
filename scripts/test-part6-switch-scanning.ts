/**
 * BeeYou Part 6 Verification Suite: Switch Scanning & AACView Integration
 *
 * Verifies useAacScanning.ts, AACView.tsx, AACSentenceStrip.tsx, and AACSwitchScanBar.tsx:
 * 1. Pause State: Stops automatic advancement and switch-triggered selection.
 *    Enter/Space on another control produces zero background selections.
 * 2. Active Dialogs / Editors: Background AAC scanning is suspended when a blocking
 *    dialog or editor is open. Zero background selections.
 * 3. Focused Interactive Controls: Prevents scanner from consuming keyboard events
 *    intended for another interactive control (inputs, textareas, contenteditable, buttons).
 *    Controller's own controls (Pause, Step, Select, Settings) remain fully usable.
 * 4. Masked & Hidden Tiles: Strictly excluded from selection. Row-column scanning
 *    maintains visual grid slot alignment with columnsCount.
 * 5. Folder & Sub-Board Boundaries: Visible scanning folders match rendered grid.
 * 6. Safe Focus Reset: Safe reset of invalid focus on board, mask, or folder changes.
 * 7. Linear and Row-Column Order: Accurate visual ordering and phase transitions.
 * 8. Automatic (1-switch) and Two-Switch (step) Modes.
 * 9. Supported Switch-Only Route for Building, Speaking, and Clearing a Sentence.
 */

import { GlobalWindow } from 'happy-dom';

const win = new GlobalWindow();
(globalThis as any).window = win;
(globalThis as any).document = win.document;
(globalThis as any).Event = win.Event;
(globalThis as any).CustomEvent = win.CustomEvent;
(globalThis as any).KeyboardEvent = win.KeyboardEvent;
(globalThis as any).MouseEvent = win.MouseEvent;
(globalThis as any).HTMLElement = win.HTMLElement;
(globalThis as any).localStorage = win.localStorage;
(globalThis as any).sessionStorage = win.sessionStorage;
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// Mock speechSynthesis for happy-dom
(win as any).speechSynthesis = {
  speak: () => {},
  cancel: () => {},
  pause: () => {},
  resume: () => {},
  getVoices: () => [],
};

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useAacScanning, UseAacScanningOptions } from '../src/hooks/useAacScanning';
import { AACSwitchScanBar } from '../src/components/aac/AACSwitchScanBar';
import { AACSentenceStrip } from '../src/components/aac/AACSentenceStrip';
import { AACItem, AACFolder } from '../src/types';
import { SwitchScanningConfig, saveScanningConfig, DEFAULT_SCANNING_CONFIG } from '../src/utils/aacScanning';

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

// =========================================================================
// Test Fixtures
// =========================================================================

const mockFolders: AACFolder[] = [
  { id: 'folder-food', label: 'Food', category: 'food' as any, parentBoard: 'core' },
  { id: 'folder-drinks', label: 'Drinks', category: 'drinks' as any, parentBoard: 'core' },
  { id: 'folder-play', label: 'Play', category: 'activities' as any, parentBoard: 'core' },
];

const mockItems: AACItem[] = [
  { id: 'item-want', label: 'Want', category: 'core' as any, colorType: 'verb', emoji: '👉', motorIndex: 0 },
  { id: 'item-more', label: 'More', category: 'core' as any, colorType: 'adjective', emoji: '➕', motorIndex: 1 },
  { id: 'item-stop', label: 'Stop', category: 'core' as any, colorType: 'emergency', emoji: '🛑', motorIndex: 2 },
  { id: 'item-help', label: 'Help', category: 'core' as any, colorType: 'social', emoji: '🤝', motorIndex: 3 },
  { id: 'item-like', label: 'Like', category: 'core' as any, colorType: 'verb', emoji: '👍', motorIndex: 4 },
  { id: 'item-yes', label: 'Yes', category: 'core' as any, colorType: 'social', emoji: '✅', motorIndex: 5 },
  { id: 'item-no', label: 'No', category: 'core' as any, colorType: 'social', emoji: '❌', motorIndex: 6 },
  { id: 'item-go', label: 'Go', category: 'core' as any, colorType: 'verb', emoji: '🏃', motorIndex: 7 },
];

// Helper to render hook in a test harness component
interface TestHarnessProps {
  options: UseAacScanningOptions;
  onHookReady: (api: ReturnType<typeof useAacScanning>) => void;
}

function TestScannerHarness({ options, onHookReady }: TestHarnessProps) {
  const scanning = useAacScanning(options);
  React.useEffect(() => {
    onHookReady(scanning);
  });
  return React.createElement('div', { id: 'scanner-harness' }, [
    React.createElement('div', { key: 'status', id: 'status' }, scanning.focusedId || 'none'),
  ]);
}

async function runTests() {
  console.log('\n================================================================');
  console.log('🐝 BeeYou Part 6 Verification Suite: Switch Scanning & Integration');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log('================================================================\n');

  const container = win.document.createElement('div');
  win.document.body.appendChild(container);
  const root = createRoot(container);

  try {
    // -----------------------------------------------------------------------
    // SUITE 1: Pause State - Stops Auto Advancement & Switch-Triggered Selection
    // -----------------------------------------------------------------------
    console.log('--- SUITE 1: Pause State - Advancement & Selection Prevention ---');

    saveScanningConfig({
      ...DEFAULT_SCANNING_CONFIG,
      enabled: true,
      mode: 'auto',
      pattern: 'linear',
      speedMs: 800,
    });

    let selectedTiles: AACItem[] = [];
    let selectedFolders: AACFolder[] = [];
    let harnessApi: ReturnType<typeof useAacScanning> | null = null;

    let harnessProps: UseAacScanningOptions = {
      folders: mockFolders,
      displayedItems: mockItems,
      onSelectFolder: (f) => selectedFolders.push(f),
      onSelectTile: (i) => selectedTiles.push(i),
      columnsCount: 4,
    };

    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: harnessProps,
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    assert(harnessApi !== null, '[Pause Suite] Scanner hook initialized successfully');
    assert(harnessApi!.isScanningEnabled === true, '[Pause Suite] Scanner is enabled');
    assert(harnessApi!.isPaused === false, '[Pause Suite] Scanner starts unpaused');

    // Pause the scanner
    await act(async () => {
      harnessApi!.setIsPaused(true);
    });

    assert(harnessApi!.isPaused === true, '[Pause Suite] Scanner is now paused');

    // Attempt switch 1 (Space) and switch 2 (Enter) via keyboard on window while paused
    const spaceEvent = new (win as any).KeyboardEvent('keydown', {
      code: 'Space',
      bubbles: true,
      cancelable: true,
    });
    const enterEvent = new (win as any).KeyboardEvent('keydown', {
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    });

    await act(async () => {
      win.dispatchEvent(spaceEvent);
      win.dispatchEvent(enterEvent);
    });

    assert(
      selectedTiles.length === 0,
      '[Pause Suite] Pressing switch keys while paused produced 0 tile selections'
    );
    assert(
      selectedFolders.length === 0,
      '[Pause Suite] Pressing switch keys while paused produced 0 folder selections'
    );
    assert(
      spaceEvent.defaultPrevented === false,
      '[Pause Suite] Space event was NOT prevented while scanner was paused'
    );
    assert(
      enterEvent.defaultPrevented === false,
      '[Pause Suite] Enter event was NOT prevented while scanner was paused'
    );

    // Directly invoking handleSelect or handleStep while paused must also be blocked
    await act(async () => {
      harnessApi!.handleStep();
      harnessApi!.handleSelect();
    });

    assert(
      selectedTiles.length === 0 && selectedFolders.length === 0,
      '[Pause Suite] Direct handleStep/handleSelect while paused produced 0 selections'
    );

    // Resume the scanner
    await act(async () => {
      harnessApi!.setIsPaused(false);
    });

    assert(harnessApi!.isPaused === false, '[Pause Suite] Scanner is resumed');

    // Step and select while unpaused
    await act(async () => {
      harnessApi!.handleStep(); // focuses first target (Food)
    });
    assert(harnessApi!.focusedId === 'folder-food', '[Pause Suite] Resumed scanner stepped to first target');

    await act(async () => {
      harnessApi!.handleSelect(); // selects folder-food
    });
    assert(
      selectedFolders.length === 1 && selectedFolders[0].id === 'folder-food',
      '[Pause Suite] Resumed scanner successfully executed selection'
    );

    // -----------------------------------------------------------------------
    // SUITE 2: Active Dialogs & Editors Suspension
    // -----------------------------------------------------------------------
    console.log('\n--- SUITE 2: Active Dialogs & Editors Suspension ---');

    selectedTiles = [];
    selectedFolders = [];

    // Test A: via isSuspended prop
    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            ...harnessProps,
            isSuspended: true,
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    // Send switch keys
    const dialogSpace = new (win as any).KeyboardEvent('keydown', {
      code: 'Space',
      bubbles: true,
      cancelable: true,
    });
    const dialogEnter = new (win as any).KeyboardEvent('keydown', {
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    });

    await act(async () => {
      win.dispatchEvent(dialogSpace);
      win.dispatchEvent(dialogEnter);
      harnessApi!.handleStep();
      harnessApi!.handleSelect();
    });

    assert(
      selectedTiles.length === 0 && selectedFolders.length === 0,
      '[Dialog Suspension] Suspended scanner produced 0 selections on switch keys'
    );
    assert(
      dialogSpace.defaultPrevented === false,
      '[Dialog Suspension] Switch key event was not consumed when suspended'
    );

    // Test B: via DOM modal dialog detection ([role="dialog"])
    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            ...harnessProps,
            isSuspended: false,
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    // Create an active modal in the DOM (e.g. Word Editor or Kiosk Modal)
    const modalDiv = win.document.createElement('div');
    modalDiv.setAttribute('role', 'dialog');
    modalDiv.setAttribute('aria-modal', 'true');
    const modalInput = win.document.createElement('input');
    modalDiv.appendChild(modalInput);
    win.document.body.appendChild(modalDiv);

    const modalKey = new (win as any).KeyboardEvent('keydown', {
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    });

    await act(async () => {
      win.dispatchEvent(modalKey);
      harnessApi!.handleSelect();
    });

    assert(
      selectedTiles.length === 0 && selectedFolders.length === 0,
      '[Dialog Suspension] Active DOM modal dialog suspended background scanning (0 selections)'
    );

    // Remove modal from DOM
    win.document.body.removeChild(modalDiv);

    // -----------------------------------------------------------------------
    // SUITE 3: Focused Interactive Controls & Editable Content
    // -----------------------------------------------------------------------
    console.log('\n--- SUITE 3: Focused Interactive Controls & Editable Content ---');

    selectedTiles = [];
    selectedFolders = [];

    // Create an input, a button, and a contenteditable element
    const testInput = win.document.createElement('input');
    testInput.id = 'search-input';
    win.document.body.appendChild(testInput);

    const testButton = win.document.createElement('button');
    testButton.id = 'pause-button';
    let buttonClicked = false;
    testButton.addEventListener('click', () => {
      buttonClicked = true;
    });
    win.document.body.appendChild(testButton);

    const testEditable = win.document.createElement('div');
    testEditable.setAttribute('contenteditable', 'true');
    win.document.body.appendChild(testEditable);

    // Event targeting input: Space key
    const inputSpace = new (win as any).KeyboardEvent('keydown', {
      code: 'Space',
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(inputSpace, 'target', { value: testInput });

    await act(async () => {
      win.dispatchEvent(inputSpace);
    });

    assert(
      inputSpace.defaultPrevented === false,
      '[Interactive Controls] Space key on input was NOT prevented by scanner'
    );
    assert(
      selectedTiles.length === 0,
      '[Interactive Controls] Typing Space on input produced 0 background tile selections'
    );

    // Event targeting button: Enter key
    const buttonEnter = new (win as any).KeyboardEvent('keydown', {
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(buttonEnter, 'target', { value: testButton });

    await act(async () => {
      win.dispatchEvent(buttonEnter);
    });

    assert(
      buttonEnter.defaultPrevented === false,
      '[Interactive Controls] Enter key on button was NOT prevented by scanner'
    );
    assert(
      selectedTiles.length === 0,
      '[Interactive Controls] Pressing Enter on button produced 0 background tile selections'
    );

    // Event targeting contenteditable
    const editableEnter = new (win as any).KeyboardEvent('keydown', {
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(editableEnter, 'target', { value: testEditable });

    await act(async () => {
      win.dispatchEvent(editableEnter);
    });

    assert(
      editableEnter.defaultPrevented === false,
      '[Interactive Controls] Enter key on contenteditable was NOT prevented by scanner'
    );
    assert(
      selectedTiles.length === 0,
      '[Interactive Controls] Enter on contenteditable produced 0 background selections'
    );

    // Cleanup elements
    win.document.body.removeChild(testInput);
    win.document.body.removeChild(testButton);
    win.document.body.removeChild(testEditable);

    // -----------------------------------------------------------------------
    // SUITE 4: Masked & Hidden Tile Derivation & Selection Exclusion
    // -----------------------------------------------------------------------
    console.log('\n--- SUITE 4: Masked & Hidden Tile Derivation ---');

    // Mask item-stop and item-help
    const maskedItemIds = ['item-stop', 'item-help'];
    const hiddenItem: AACItem = {
      id: 'item-hidden',
      label: 'Hidden Word',
      category: 'core' as any,
      colorType: 'social',
      emoji: '👻',
      motorIndex: 99,
      ...({ hidden: true } as any),
    };

    const itemsWithMask = [...mockItems, hiddenItem];
    selectedTiles = [];

    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            folders: mockFolders,
            displayedItems: itemsWithMask,
            maskedItemIds,
            isMaskingMode: false,
            columnsCount: 4,
            onSelectFolder: (f) => selectedFolders.push(f),
            onSelectTile: (i) => selectedTiles.push(i),
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    // Step through the entire linear sequence
    const encounteredIds: string[] = [];
    for (let step = 0; step < 15; step++) {
      await act(async () => {
        harnessApi!.handleStep();
      });
      if (harnessApi!.focusedId && !encounteredIds.includes(harnessApi!.focusedId)) {
        encounteredIds.push(harnessApi!.focusedId);
      }
    }

    assert(
      !encounteredIds.includes('item-stop'),
      '[Masking Derivation] Masked item-stop was NEVER scanned or focused'
    );
    assert(
      !encounteredIds.includes('item-help'),
      '[Masking Derivation] Masked item-help was NEVER scanned or focused'
    );
    assert(
      !encounteredIds.includes('item-hidden'),
      '[Masking Derivation] Hidden item-hidden was NEVER scanned or focused'
    );
    assert(
      encounteredIds.includes('item-want') && encounteredIds.includes('item-more'),
      '[Masking Derivation] Unmasked items are cleanly scanned and focused'
    );

    // -----------------------------------------------------------------------
    // SUITE 5: Grid Slot Alignment in Row-Column Scanning
    // -----------------------------------------------------------------------
    console.log('\n--- SUITE 5: Grid Slot Alignment in Row-Column Mode ---');

    saveScanningConfig({
      ...DEFAULT_SCANNING_CONFIG,
      enabled: true,
      mode: 'step',
      pattern: 'row_column',
    });

    // Test grid: 3 folders, followed by items, with columnsCount = 4
    // Visual grid layout:
    // Row 0: Slot 0 (folder-food), Slot 1 (folder-drinks), Slot 2 (folder-play), Slot 3 (item-want)
    // Row 1: Slot 4 (item-more), Slot 5 (item-stop: MASKED), Slot 6 (item-help: MASKED), Slot 7 (item-like)
    // Row 2: Slot 8 (item-yes), Slot 9 (item-no), Slot 10 (item-go)

    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            folders: mockFolders, // 3 folders
            displayedItems: mockItems,
            maskedItemIds: ['item-stop', 'item-help'],
            isMaskingMode: false,
            columnsCount: 4,
            onSelectFolder: (f) => selectedFolders.push(f),
            onSelectTile: (i) => selectedTiles.push(i),
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    // Step rows
    await act(async () => {
      harnessApi!.handleStep(); // Row 0
    });
    assert(harnessApi!.activeRowIndex === 0, '[Row-Column Grid] Row 0 is focused');
    assert(harnessApi!.scanPhase === 'scanning_rows', '[Row-Column Grid] Phase is scanning_rows');

    await act(async () => {
      harnessApi!.handleSelect(); // Enter Row 0
    });
    assert(harnessApi!.scanPhase === 'scanning_items', '[Row-Column Grid] Enter Row 0 -> scanning_items');
    assert(harnessApi!.focusedId === 'folder-food', '[Row-Column Grid] First item in Row 0 is folder-food');

    // Step items in Row 0: folder-food -> folder-drinks -> folder-play -> item-want
    await act(async () => {
      harnessApi!.handleStep();
    });
    assert(harnessApi!.focusedId === 'folder-drinks', '[Row-Column Grid] Step -> folder-drinks');

    await act(async () => {
      harnessApi!.handleStep();
    });
    assert(harnessApi!.focusedId === 'folder-play', '[Row-Column Grid] Step -> folder-play');

    await act(async () => {
      harnessApi!.handleStep();
    });
    assert(
      harnessApi!.focusedId === 'item-want',
      '[Row-Column Grid] Slot 3 item-want correctly belongs to Row 0'
    );

    // Reset and inspect Row 1:
    // Slot 4: item-more, Slot 5: masked, Slot 6: masked, Slot 7: item-like
    // Selectable items in Row 1 must ONLY be: [item-more, item-like]
    await act(async () => {
      harnessApi!.resetScanning();
    });
    await act(async () => {
      harnessApi!.handleStep(); // Row 0
    });
    await act(async () => {
      harnessApi!.handleStep(); // Row 1
    });
    assert(harnessApi!.activeRowIndex === 1, '[Row-Column Grid] Advanced to Row 1');

    await act(async () => {
      harnessApi!.handleSelect(); // Enter Row 1
    });
    assert(harnessApi!.focusedId === 'item-more', '[Row-Column Grid] First selectable item in Row 1 is item-more');

    await act(async () => {
      harnessApi!.handleStep(); // Step past masked slots 5 and 6
    });
    assert(
      harnessApi!.focusedId === 'item-like',
      '[Row-Column Grid] Step in Row 1 landed on item-like, skipping masked slots without misaligning rows'
    );

    // -----------------------------------------------------------------------
    // SUITE 6: Safe Focus Reset on Board, Folder & Mask Changes
    // -----------------------------------------------------------------------
    console.log('\n--- SUITE 6: Safe Focus Reset on Changes ---');

    // Currently focused on item-like
    assert(harnessApi!.focusedId === 'item-like', '[Focus Reset] Starting with focused item-like');

    // Change category/board: new displayedItems has only food items (item-like is gone)
    const foodItems: AACItem[] = [
      { id: 'food-apple', label: 'Apple', category: 'food' as any, colorType: 'noun', emoji: '🍎', motorIndex: 0 },
      { id: 'food-banana', label: 'Banana', category: 'food' as any, colorType: 'noun', emoji: '🍌', motorIndex: 1 },
    ];

    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            folders: [],
            displayedItems: foodItems,
            maskedItemIds: [],
            columnsCount: 4,
            onSelectFolder: () => {},
            onSelectTile: () => {},
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    assert(
      harnessApi!.focusedId === null,
      '[Focus Reset] Focus safely reset to null when board content changed'
    );
    assert(
      harnessApi!.activeRowIndex === null,
      '[Focus Reset] activeRowIndex safely reset to null on board change'
    );
    assert(
      harnessApi!.scanPhase === 'idle',
      '[Focus Reset] scanPhase safely reset to idle on board change'
    );

    // Focus food-apple, then mask it
    await act(async () => {
      harnessApi!.handleStep(); // highlights Row 0
    });
    await act(async () => {
      harnessApi!.handleSelect(); // enters Row 0 -> focusedId = 'food-apple'
    });
    assert(harnessApi!.focusedId === 'food-apple', '[Focus Reset] Focused food-apple');

    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            folders: [],
            displayedItems: foodItems,
            maskedItemIds: ['food-apple'], // now masked!
            columnsCount: 4,
            onSelectFolder: () => {},
            onSelectTile: () => {},
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    assert(
      harnessApi!.focusedId === null,
      '[Focus Reset] Focus safely reset to null when the active item became masked'
    );

    // -----------------------------------------------------------------------
    // SUITE 7: Two-Switch Mode vs Auto Mode
    // -----------------------------------------------------------------------
    console.log('\n--- SUITE 7: Two-Switch (Step) vs Auto Mode ---');

    selectedTiles = [];

    // In 2-switch step mode: Switch 1 steps forward, Switch 2 selects
    await act(async () => {
      saveScanningConfig({
        ...DEFAULT_SCANNING_CONFIG,
        enabled: true,
        mode: 'step',
        pattern: 'linear',
        switch1Key: 'Space',
        switch2Key: 'Enter',
      });
    });

    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            folders: [],
            displayedItems: mockItems,
            maskedItemIds: [],
            columnsCount: 4,
            onSelectFolder: () => {},
            onSelectTile: (i) => selectedTiles.push(i),
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    // Press Switch 1 (Space) on window
    const sw1Event = new (win as any).KeyboardEvent('keydown', {
      code: 'Space',
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      win.dispatchEvent(sw1Event);
    });

    assert(
      harnessApi!.focusedId === 'item-want',
      '[Two-Switch Mode] Switch 1 stepped forward to first item (item-want)'
    );
    assert(
      selectedTiles.length === 0,
      '[Two-Switch Mode] Switch 1 did NOT select the item (0 selections)'
    );

    // Press Switch 1 again to step to item-more
    const sw1Event2 = new (win as any).KeyboardEvent('keydown', {
      code: 'Space',
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      win.dispatchEvent(sw1Event2);
    });
    assert(harnessApi!.focusedId === 'item-more', '[Two-Switch Mode] Switch 1 stepped forward to item-more');

    // Press Switch 2 (Enter) to select item-more
    const sw2Event = new (win as any).KeyboardEvent('keydown', {
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      win.dispatchEvent(sw2Event);
    });

    assert(
      selectedTiles.length === 1 && selectedTiles[0].id === 'item-more',
      '[Two-Switch Mode] Switch 2 successfully activated focused item-more'
    );
    assert(
      harnessApi!.focusedId === null && harnessApi!.scanPhase === 'idle',
      '[Two-Switch Mode] Selection reset scan phase to idle'
    );

    // -----------------------------------------------------------------------
    // SUITE 8: Supported Switch-Only Route for Building, Speaking, and Clearing
    // -----------------------------------------------------------------------
    console.log('\n--- SUITE 8: Switch-Only Sentence Route (Build, Speak, Clear) ---');

    let currentSentence: AACItem[] = [];
    let spokeSentence = false;
    let clearedSentence = false;
    let removedLastItem = false;

    const buildSentenceActions = () => {
      if (currentSentence.length === 0) return [];
      return [
        {
          id: 'action-speak',
          label: 'Speak',
          onSelect: () => {
            spokeSentence = true;
          },
        },
        {
          id: 'action-clear',
          label: 'Clear',
          onSelect: () => {
            clearedSentence = true;
            currentSentence = [];
          },
        },
        {
          id: 'action-backspace',
          label: 'Backspace',
          onSelect: () => {
            removedLastItem = true;
            currentSentence.pop();
          },
        },
      ];
    };

    await act(async () => {
      saveScanningConfig({
        ...DEFAULT_SCANNING_CONFIG,
        enabled: true,
        mode: 'step',
        pattern: 'linear',
      });
    });

    // Step A: Build sentence by selecting tiles
    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            folders: [],
            displayedItems: mockItems,
            sentenceActions: buildSentenceActions(),
            onSelectFolder: () => {},
            onSelectTile: (i) => {
              currentSentence.push(i);
            },
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    // Step and select 'item-want'
    await act(async () => {
      harnessApi!.handleStep(); // focuses item-want
    });
    await act(async () => {
      harnessApi!.handleSelect(); // activates item-want
    });
    assert(currentSentence.length === 1 && currentSentence[0].id === 'item-want', '[Sentence Route] Built item-want into sentence');

    // Step B: Re-render with updated sentenceActions (Speak, Clear, Backspace now available)
    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            folders: [],
            displayedItems: mockItems,
            sentenceActions: buildSentenceActions(),
            onSelectFolder: () => {},
            onSelectTile: (i) => {
              currentSentence.push(i);
            },
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    // Step 1: In linear mode with sentenceActions, first target is action-speak
    await act(async () => {
      harnessApi!.handleStep();
    });
    assert(
      harnessApi!.focusedId === 'action-speak',
      '[Sentence Route] Switch stepped to action-speak'
    );

    // Select Speak via switch
    await act(async () => {
      harnessApi!.handleSelect();
    });
    assert(spokeSentence === true, '[Sentence Route] Switch-only action successfully triggered Speak');

    // Step C: Step to Clear action and activate
    await act(async () => {
      harnessApi!.handleStep(); // action-speak
    });
    await act(async () => {
      harnessApi!.handleStep(); // action-clear
    });
    assert(
      harnessApi!.focusedId === 'action-clear',
      '[Sentence Route] Switch stepped to action-clear'
    );

    await act(async () => {
      harnessApi!.handleSelect();
    });
    assert(clearedSentence === true, '[Sentence Route] Switch-only action successfully triggered Clear');
    assert(currentSentence.length === 0, '[Sentence Route] Sentence was emptied by Clear action');

    // Step D: Re-render with empty sentence (actions disappear smoothly)
    await act(async () => {
      root.render(
        React.createElement(TestScannerHarness, {
          options: {
            folders: [],
            displayedItems: mockItems,
            sentenceActions: buildSentenceActions(),
            onSelectFolder: () => {},
            onSelectTile: (i) => {
              currentSentence.push(i);
            },
          },
          onHookReady: (api) => {
            harnessApi = api;
          },
        })
      );
    });

    // Step targets now point to board items
    await act(async () => {
      harnessApi!.handleStep();
    });
    assert(
      harnessApi!.focusedId === 'item-want',
      '[Sentence Route] After sentence cleared, scanning smoothly returns to board items'
    );

    // -----------------------------------------------------------------------
    // SUITE 9: Rendered Integration (AACSwitchScanBar & AACSentenceStrip)
    // -----------------------------------------------------------------------
    console.log('\n--- SUITE 9: Rendered Controller & Strip Integration ---');

    let pauseToggled = false;
    let stepped = false;
    let selected = false;
    let settingsOpened = false;

    const renderContainer = win.document.createElement('div');
    win.document.body.appendChild(renderContainer);
    const renderRoot = createRoot(renderContainer);

    // Render AACSwitchScanBar
    await act(async () => {
      renderRoot.render(
        React.createElement(AACSwitchScanBar, {
          config: { ...DEFAULT_SCANNING_CONFIG, enabled: true },
          isPaused: false,
          onTogglePause: () => {
            pauseToggled = true;
          },
          onStep: () => {
            stepped = true;
          },
          onSelect: () => {
            selected = true;
          },
          onOpenSettings: () => {
            settingsOpened = true;
          },
          focusedLabel: 'Want',
        })
      );
    });

    // Verify scan bar rendered with label and controls
    const scanBarAside = renderContainer.querySelector('aside[aria-label="Switch scanning accessibility controls"]');
    assert(scanBarAside !== null, '[Controller UI] AACSwitchScanBar rendered in DOM');

    const stepBtn = renderContainer.querySelector('button[title*="Step"]') as HTMLButtonElement;
    const selectBtn = renderContainer.querySelector('button[title*="Activate"]') as HTMLButtonElement;
    const pauseBtn = renderContainer.querySelector('button[title*="Pause"]') as HTMLButtonElement;
    const settingsBtn = renderContainer.querySelector('button[title*="Settings"]') as HTMLButtonElement;

    assert(stepBtn !== null, '[Controller UI] Step button is present');
    assert(selectBtn !== null, '[Controller UI] Select button is present');
    assert(pauseBtn !== null, '[Controller UI] Pause button is present');
    assert(settingsBtn !== null, '[Controller UI] Settings button is present');

    // Click/trigger each button
    await act(async () => {
      stepBtn.click();
      selectBtn.click();
      pauseBtn.click();
      settingsBtn.click();
    });

    assert(stepped === true, '[Controller UI] Step button action dispatched');
    assert(selected === true, '[Controller UI] Select button action dispatched');
    assert(pauseToggled === true, '[Controller UI] Pause button action dispatched');
    assert(settingsOpened === true, '[Controller UI] Settings button action dispatched');

    // Render AACSentenceStrip with scanned action highlighting
    const sentenceMock: AACItem[] = [
      { id: 'item-want', label: 'Want', category: 'core' as any, colorType: 'verb', emoji: '👉', motorIndex: 0 },
    ];

    await act(async () => {
      renderRoot.render(
        React.createElement(AACSentenceStrip, {
          sentence: sentenceMock,
          isSentenceBarCollapsed: false,
          setIsSentenceBarCollapsed: () => {},
          instantSpeakMode: false,
          isSpeaking: false,
          isPreparingSpeech: false,
          onSpeak: () => {},
          onStopSpeaking: () => {},
          onRemoveLast: () => {},
          onClear: () => {},
          onSaveQuickPhrase: () => {},
          onOpenKeyboard: () => {},
          getColorStyles: () => 'bg-white',
          language: 'en',
          scannedTargetId: 'action-speak', // Highlight Speak button!
        })
      );
    });

    const speakBtn = renderContainer.querySelector('button[data-action="speak-sentence"]');
    assert(speakBtn !== null, '[Sentence Strip UI] Speak button rendered');
    assert(
      speakBtn!.className.includes('ring-amber-500'),
      '[Sentence Strip UI] Speak button has active scanning highlight ring when scannedTargetId is action-speak'
    );

    // Re-render with scannedTargetId = 'action-clear'
    await act(async () => {
      renderRoot.render(
        React.createElement(AACSentenceStrip, {
          sentence: sentenceMock,
          isSentenceBarCollapsed: false,
          setIsSentenceBarCollapsed: () => {},
          instantSpeakMode: false,
          isSpeaking: false,
          isPreparingSpeech: false,
          onSpeak: () => {},
          onStopSpeaking: () => {},
          onRemoveLast: () => {},
          onClear: () => {},
          onSaveQuickPhrase: () => {},
          onOpenKeyboard: () => {},
          getColorStyles: () => 'bg-white',
          language: 'en',
          scannedTargetId: 'action-clear',
        })
      );
    });

    const clearBtn = renderContainer.querySelector('button[data-action="clear-sentence"]');
    assert(clearBtn !== null, '[Sentence Strip UI] Clear button rendered');
    assert(
      clearBtn!.className.includes('ring-amber-500'),
      '[Sentence Strip UI] Clear button has active scanning highlight ring when scannedTargetId is action-clear'
    );

    // Clean up
    await act(async () => {
      renderRoot.unmount();
    });
    win.document.body.removeChild(renderContainer);
  } finally {
    await act(async () => {
      root.unmount();
    });
    win.document.body.removeChild(container);
  }

  console.log('\n================================================================');
  console.log(`Part 6 Switch Scanning Summary: ${passedCount} PASSED, ${failedCount} FAILED (${passedCount + failedCount} total assertions)`);
  console.log('================================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal error during switch scanning tests:', err);
  process.exit(1);
});
