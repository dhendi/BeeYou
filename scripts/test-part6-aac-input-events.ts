/**
 * BeeYou Part 6 Verification Suite: AAC Input Events & Ergonomic Activation
 *
 * Verifies fixes for:
 * 1. Ordinary Click Bypassing Dwell Duration (Defect 1):
 *    - Ordinary clicks MUST NEVER bypass configured 1,500 ms dwell duration.
 *    - Touch and pointer activation strictly respect the 1,500 ms threshold.
 *    - Incomplete dwell (e.g. lift at 500 ms) cancels safely with 0 activations.
 *    - Movement outside element bounds or exceeding tolerance cancels dwell.
 *    - Rest pause cooldown (400 ms) prevents immediate re-dwells.
 *    - Completed dwell activates exactly once.
 * 2. Touch Release Mode Semantics & Duplicate Click Suppression (Defect 2):
 *    - Pointer release activates on finger lift.
 *    - Synthetic click following pointer release is suppressed (exactly 1 activation).
 *    - Dragging out / cancellation cancels release (0 activations).
 *    - Keyboard activation (Enter / Space) produces exactly 1 activation.
 *    - Assistive technology / screen reader clicks produce exactly 1 activation.
 * 3. Sentence Word Removal Speech Prevention (Defect 3):
 *    - Pressing Enter on Remove button removes word without speaking (ZERO speech).
 *    - Pressing Space on Remove button removes word without speaking (ZERO speech).
 *    - Clicking Remove button removes word without speaking (ZERO speech).
 *    - Activating the word chip itself speaks the word and never removes it.
 * 4. Architectural Consistency:
 *    - Applied identically to both vocabulary tiles and folders.
 *    - Applied to AccessibleTile primitive standalone.
 */

import { GlobalWindow } from 'happy-dom';

const win = new GlobalWindow();
(globalThis as any).window = win;
(globalThis as any).document = win.document;
(globalThis as any).Event = win.Event;
(globalThis as any).CustomEvent = win.CustomEvent;
(globalThis as any).KeyboardEvent = win.KeyboardEvent;
(globalThis as any).MouseEvent = win.MouseEvent;
(globalThis as any).PointerEvent = (win as any).PointerEvent || win.MouseEvent;
(globalThis as any).TouchEvent = (win as any).TouchEvent || win.Event;
(globalThis as any).HTMLElement = win.HTMLElement;
(globalThis as any).localStorage = win.localStorage;
(globalThis as any).sessionStorage = win.sessionStorage;
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// Mock speechSynthesis
(win as any).speechSynthesis = {
  speak: () => {},
  cancel: () => {},
  pause: () => {},
  resume: () => {},
  getVoices: () => [],
};

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AACTileGrid } from '../src/components/aac/AACTileGrid';
import { AACSentenceStrip } from '../src/components/aac/AACSentenceStrip';
import { AccessibleTile } from '../src/components/common/AccessibleTile';
import { AACItem, AACFolder } from '../src/types';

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

// Test fixtures
const testFolders: AACFolder[] = [
  { id: 'folder-food', category: 'food' as any, label: 'Food', colorType: 'noun' },
  { id: 'folder-drinks', category: 'drinks' as any, label: 'Drinks', colorType: 'noun' },
];

const testItems: AACItem[] = [
  { id: 'item-want', label: 'want', category: 'core' as any, colorType: 'verb', emoji: '👉' },
  { id: 'item-more', label: 'more', category: 'core' as any, colorType: 'adjective', emoji: '➕' },
  { id: 'item-apple', label: 'apple', category: 'food' as any, colorType: 'noun', emoji: '🍎' },
];

const defaultGridProps = {
  activeCategory: 'core' as any,
  gridStage: 3 as any,
  searchQuery: '',
  activeSceneData: undefined,
  displayedItems: testItems,
  maskedItemIds: [],
  isMaskingMode: false,
  isEditMode: false,
  buttonSize: 'medium' as any,
  gridColsClass: 'grid-cols-4',
  buttonSizeStyles: {
    tilePadding: 'p-2',
    folderPadding: 'p-2',
    iconSize: 'w-8 h-8',
    fontSize: 'text-sm',
  },
  themeCategory: 'general',
  themeId: 'standard',
  aacStyling: undefined,
  aacButtonColorMode: 'standard' as any,
  folders: testFolders,
  onLongPressStart: () => {},
  onLongPressEnd: () => {},
  onOpenInflections: () => {},
  onToggleFavorite: () => {},
  onEditItem: () => {},
  getColorStyles: () => 'bg-white',
};

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('\n================================================================');
  console.log('🐝 BeeYou Part 6 Verification Suite: AAC Input Events & Ergonomics');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log('================================================================\n');

  const container = win.document.createElement('div');
  win.document.body.appendChild(container);
  const root = createRoot(container);

  // Time control for deterministic dwell and cooldown testing
  let currentTime = 10000;
  const originalNow = performance.now;
  performance.now = () => currentTime;

  try {
    // =========================================================================
    // SUITE 1: Direct Tap Mode (Baseline)
    // =========================================================================
    console.log('--- SUITE 1: Direct Tap Mode ---');
    {
      let tileClickedItem: AACItem | null = null;
      let folderSelectedCat: string | null = null;
      let tileClickCount = 0;
      let folderClickCount = 0;

      await act(async () => {
        root.render(
          React.createElement(AACTileGrid, {
            ...defaultGridProps,
            dwellMode: 'direct',
            onTileClick: (item) => {
              tileClickCount++;
              tileClickedItem = item;
            },
            onSelectCategory: (cat) => {
              folderClickCount++;
              folderSelectedCat = cat;
            },
          })
        );
      });

      // 1.1 Direct click on vocabulary tile
      const tileBtn = container.querySelector('[data-tile-id="item-want"] button') as HTMLButtonElement;
      assert(Boolean(tileBtn), 'Vocabulary tile button rendered');

      await act(async () => {
        tileBtn.click();
      });
      assert(tileClickCount === 1, 'Direct tap activates vocabulary tile exactly once', `count=${tileClickCount}`);
      assert(tileClickedItem?.id === 'item-want', 'Vocabulary item passed correctly');

      // 1.2 Direct click on folder
      const folderBtn = container.querySelector('[data-folder-id="folder-food"] button') as HTMLButtonElement;
      assert(Boolean(folderBtn), 'Folder button rendered');

      await act(async () => {
        folderBtn.click();
      });
      assert(folderClickCount === 1, 'Direct tap activates folder exactly once', `count=${folderClickCount}`);
      assert(folderSelectedCat === 'food', 'Folder category passed correctly');
    }

    // =========================================================================
    // SUITE 2: Dwell Mode - Ordinary Click Bypassing 1,500 ms Duration (Defect 1)
    // =========================================================================
    console.log('\n--- SUITE 2: Defect 1 - Ordinary Click Bypassing 1,500 ms Dwell Duration ---');
    {
      let tileClickCount = 0;
      let folderClickCount = 0;

      await act(async () => {
        root.render(
          React.createElement(AACTileGrid, {
            ...defaultGridProps,
            dwellMode: 'dwell',
            dwellDurationMs: 1500,
            dwellRestPauseMs: 400,
            onTileClick: () => {
              tileClickCount++;
            },
            onSelectCategory: () => {
              folderClickCount++;
            },
          })
        );
      });

      const tileBtn = container.querySelector('[data-tile-id="item-want"] button') as HTMLButtonElement;
      const folderBtn = container.querySelector('[data-folder-id="folder-food"] button') as HTMLButtonElement;

      // 2.1 Ordinary click on vocabulary tile MUST NOT bypass dwell
      await act(async () => {
        tileBtn.click();
      });
      assert(tileClickCount === 0, 'Ordinary click does NOT bypass 1,500 ms dwell on vocabulary tile (0 activations)', `count=${tileClickCount}`);

      // 2.2 Ordinary click on folder button MUST NOT bypass dwell
      await act(async () => {
        folderBtn.click();
      });
      assert(folderClickCount === 0, 'Ordinary click does NOT bypass 1,500 ms dwell on folder button (0 activations)', `count=${folderClickCount}`);

      // 2.3 Multiple rapid ordinary clicks produce zero activations
      await act(async () => {
        tileBtn.click();
        tileBtn.click();
        folderBtn.click();
        folderBtn.click();
      });
      assert(tileClickCount === 0 && folderClickCount === 0, 'Rapid clicks in dwell mode produce zero activations', `tile=${tileClickCount}, folder=${folderClickCount}`);
    }

    // =========================================================================
    // SUITE 3: Dwell Mode - Incomplete Dwell & Dwell Cancellation
    // =========================================================================
    console.log('\n--- SUITE 3: Incomplete Dwell & Movement Cancellation ---');
    {
      let tileClickCount = 0;
      let folderClickCount = 0;

      await act(async () => {
        root.render(
          React.createElement(AACTileGrid, {
            ...defaultGridProps,
            dwellMode: 'dwell',
            dwellDurationMs: 1500,
            dwellRestPauseMs: 400,
            onTileClick: () => {
              tileClickCount++;
            },
            onSelectCategory: () => {
              folderClickCount++;
            },
          })
        );
      });

      const tileBtn = container.querySelector('[data-tile-id="item-want"] button') as HTMLButtonElement;
      const folderBtn = container.querySelector('[data-folder-id="folder-food"] button') as HTMLButtonElement;

      // 3.1 Incomplete dwell: pointer down, release at 500 ms (< 1,500 ms)
      currentTime = 20000;
      await act(async () => {
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });

      // Advance time by 500 ms (elapsed = 500 < 1500)
      currentTime += 500;
      await act(async () => {
        await sleep(40); // let interval tick
      });

      // Pointer lifted before threshold reached
      await act(async () => {
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerup', { bubbles: true }));
      });

      // Advance time past 1500 ms
      currentTime += 2000;
      await act(async () => {
        await sleep(50);
      });
      assert(tileClickCount === 0, 'Incomplete dwell lifted at 500 ms cancels with ZERO activations', `count=${tileClickCount}`);

      // 3.2 Incomplete dwell on folder: pointer leave at 600 ms (< 1,500 ms)
      currentTime = 30000;
      await act(async () => {
        folderBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });
      currentTime += 600;
      await act(async () => {
        await sleep(40);
        folderBtn.dispatchEvent(new (win as any).PointerEvent('pointerout', { bubbles: true }));
        folderBtn.dispatchEvent(new (win as any).PointerEvent('pointerleave', { bubbles: true }));
      });
      currentTime += 2000;
      await act(async () => {
        await sleep(50);
      });
      assert(folderClickCount === 0, 'Incomplete folder dwell with pointerleave cancels with ZERO activations', `count=${folderClickCount}`);

      // 3.3 Movement cancellation: moving pointer/touch outside tolerance (> 24px) cancels dwell
      currentTime = 40000;
      await act(async () => {
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });
      currentTime += 400;
      await act(async () => {
        await sleep(40);
        // Move pointer 50px away (> 24px tolerance)
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointermove', { bubbles: true, clientX: 155, clientY: 100 }));
      });
      currentTime += 2000;
      await act(async () => {
        await sleep(50);
      });
      assert(tileClickCount === 0, 'Movement exceeding 24px tolerance cancels dwell with ZERO activations', `count=${tileClickCount}`);
    }

    // =========================================================================
    // SUITE 4: Dwell Mode - Completed Dwell & Progress Threshold
    // =========================================================================
    console.log('\n--- SUITE 4: Completed Dwell (1,500 ms Threshold) & Rest Pause Cooldown ---');
    {
      let tileClickCount = 0;
      let folderClickCount = 0;

      await act(async () => {
        root.render(
          React.createElement(AACTileGrid, {
            ...defaultGridProps,
            dwellMode: 'dwell',
            dwellDurationMs: 1500,
            dwellRestPauseMs: 400,
            onTileClick: () => {
              tileClickCount++;
            },
            onSelectCategory: () => {
              folderClickCount++;
            },
          })
        );
      });

      const tileBtn = container.querySelector('[data-tile-id="item-want"] button') as HTMLButtonElement;
      const folderBtn = container.querySelector('[data-folder-id="folder-food"] button') as HTMLButtonElement;

      // 4.1 Completed dwell on vocabulary tile
      currentTime = 50000;
      await act(async () => {
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });

      // Advance time through 1,500 ms
      currentTime += 1550;
      await act(async () => {
        await sleep(60); // Allow interval tick to trigger completion
      });

      assert(tileClickCount === 1, 'Completed 1,500 ms dwell activates vocabulary tile exactly once', `count=${tileClickCount}`);

      // 4.2 Rest pause cooldown: immediate re-dwell at 150 ms (< 400 ms cooldown) is ignored
      currentTime += 150;
      await act(async () => {
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });
      currentTime += 1600;
      await act(async () => {
        await sleep(60);
      });
      assert(tileClickCount === 1, 'Re-dwell during 400 ms rest pause is ignored (count remains 1)', `count=${tileClickCount}`);

      // 4.3 Completed dwell on folder button
      currentTime = 60000;
      await act(async () => {
        folderBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });
      currentTime += 1550;
      await act(async () => {
        await sleep(60);
      });
      assert(folderClickCount === 1, 'Completed 1,500 ms dwell activates folder exactly once', `count=${folderClickCount}`);
    }

    // =========================================================================
    // SUITE 5: Touch Release Mode - Pointer Release & Synthetic Click Suppression (Defect 2)
    // =========================================================================
    console.log('\n--- SUITE 5: Defect 2 - Touch Release Mode & Synthetic Click Suppression ---');
    {
      let tileClickCount = 0;
      let folderClickCount = 0;

      await act(async () => {
        root.render(
          React.createElement(AACTileGrid, {
            ...defaultGridProps,
            dwellMode: 'release',
            onTileClick: () => {
              tileClickCount++;
            },
            onSelectCategory: () => {
              folderClickCount++;
            },
          })
        );
      });

      const tileBtn = container.querySelector('[data-tile-id="item-want"] button') as HTMLButtonElement;
      const folderBtn = container.querySelector('[data-folder-id="folder-food"] button') as HTMLButtonElement;

      // 5.1 Vocabulary tile: pointerdown + pointerup
      currentTime = 70000;
      await act(async () => {
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });
      assert(tileClickCount === 0, 'Pointerdown in release mode does not activate prematurely');

      currentTime += 100;
      await act(async () => {
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerup', { bubbles: true }));
      });
      assert(tileClickCount === 1, 'Pointerup in release mode activates vocabulary tile exactly once', `count=${tileClickCount}`);

      // 5.2 Synthetic click dispatched immediately after pointerup (within 50 ms)
      currentTime += 20;
      await act(async () => {
        tileBtn.click();
      });
      assert(tileClickCount === 1, 'Synthetic click following pointerup is suppressed (exactly 1 activation total)', `count=${tileClickCount}`);

      // 5.3 Folder: pointerdown + pointerup + synthetic click
      currentTime = 71000;
      await act(async () => {
        folderBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });
      currentTime += 80;
      await act(async () => {
        folderBtn.dispatchEvent(new (win as any).PointerEvent('pointerup', { bubbles: true }));
      });
      assert(folderClickCount === 1, 'Pointerup on folder in release mode activates exactly once', `count=${folderClickCount}`);

      currentTime += 20;
      await act(async () => {
        folderBtn.click();
      });
      assert(folderClickCount === 1, 'Synthetic click on folder following pointerup is suppressed (exactly 1 activation total)', `count=${folderClickCount}`);

      // 5.4 Release cancellation: pointerdown followed by pointerout/pointerleave does not activate on pointerup
      currentTime = 72000;
      await act(async () => {
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerout', { bubbles: true }));
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerleave', { bubbles: true }));
        tileBtn.dispatchEvent(new (win as any).PointerEvent('pointerup', { bubbles: true }));
      });
      assert(tileClickCount === 1, 'Cancelled pointer gesture produces ZERO activations (count remains 1)', `count=${tileClickCount}`);
    }

    // =========================================================================
    // SUITE 6: Touch Release Mode - Keyboard & Screen Reader Activation (Defect 2)
    // =========================================================================
    console.log('\n--- SUITE 6: Defect 2 - Semantic Keyboard & Assistive Technology Activation in Release Mode ---');
    {
      let tileClickCount = 0;
      let folderClickCount = 0;

      await act(async () => {
        root.render(
          React.createElement(AACTileGrid, {
            ...defaultGridProps,
            dwellMode: 'release',
            onTileClick: () => {
              tileClickCount++;
            },
            onSelectCategory: () => {
              folderClickCount++;
            },
          })
        );
      });

      const tileBtn = container.querySelector('[data-tile-id="item-want"] button') as HTMLButtonElement;
      const folderBtn = container.querySelector('[data-folder-id="folder-food"] button') as HTMLButtonElement;

      // 6.1 Keyboard activation on vocabulary tile (Enter / Space semantic button click)
      currentTime = 80000;
      await act(async () => {
        // Keyboard activation dispatches a native click event with no preceding pointerdown/pointerup
        tileBtn.click();
      });
      assert(tileClickCount === 1, 'Keyboard / semantic click activates vocabulary tile in release mode', `count=${tileClickCount}`);

      // 6.2 Keyboard activation on folder button
      currentTime = 81000;
      await act(async () => {
        folderBtn.click();
      });
      assert(folderClickCount === 1, 'Keyboard / semantic click activates folder in release mode', `count=${folderClickCount}`);

      // 6.3 Screen-reader style click (e.g. TalkBack / VoiceOver double-tap with detail=0)
      currentTime = 82000;
      await act(async () => {
        const srClick = new win.MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 });
        tileBtn.dispatchEvent(srClick);
      });
      assert(tileClickCount === 2, 'Screen reader click activates vocabulary tile in release mode (total=2)', `count=${tileClickCount}`);
    }

    // =========================================================================
    // SUITE 7: Sentence Strip Word Removal Controls & Zero Speech (Defect 3)
    // =========================================================================
    console.log('\n--- SUITE 7: Defect 3 - Sentence Word Removal Never Triggers Speech ---');
    {
      let removedIndices: number[] = [];
      let spokenWords: AACItem[] = [];

      const sentenceItems: AACItem[] = [
        { id: 'item-want', label: 'want', category: 'core' as any, colorType: 'verb' },
        { id: 'item-apple', label: 'apple', category: 'food' as any, colorType: 'noun' },
      ];

      await act(async () => {
        root.render(
          React.createElement(AACSentenceStrip, {
            sentence: sentenceItems,
            isSentenceBarCollapsed: false,
            setIsSentenceBarCollapsed: () => {},
            instantSpeakMode: false,
            isSpeaking: false,
            isPreparingSpeech: false,
            onSpeak: () => {},
            onStopSpeaking: () => {},
            onRemoveLast: () => {},
            onRemoveAtIndex: (idx) => {
              removedIndices.push(idx);
            },
            onSpeakWord: (item) => {
              spokenWords.push(item);
            },
            onClear: () => {},
            onSaveQuickPhrase: () => {},
            onOpenKeyboard: () => {},
            getColorStyles: () => 'bg-white',
            language: 'en',
          })
        );
      });

      const removeBtns = container.querySelectorAll('[data-action="remove-word"]') as NodeListOf<HTMLButtonElement>;
      assert(removeBtns.length === 2, 'Rendered 2 remove buttons for sentence word chips', `count=${removeBtns.length}`);

      // 7.1 Press Enter on Remove Button: MUST remove word and MUST produce ZERO speech
      await act(async () => {
        const enterKeydown = new win.KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true });
        removeBtns[0].dispatchEvent(enterKeydown);
        removeBtns[0].click();
      });
      assert(removedIndices.length === 1 && removedIndices[0] === 0, 'Enter on Remove button called onRemoveAtIndex(0)', `indices=${JSON.stringify(removedIndices)}`);
      assert(spokenWords.length === 0, 'Enter on Remove button produced ZERO speech (onSpeakWord called 0 times)', `speechCount=${spokenWords.length}`);

      // 7.2 Press Space on Remove Button: MUST remove word and MUST produce ZERO speech
      await act(async () => {
        const spaceKeydown = new win.KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true });
        removeBtns[1].dispatchEvent(spaceKeydown);
        removeBtns[1].click();
      });
      assert(removedIndices.length === 2 && removedIndices[1] === 1, 'Space on Remove button called onRemoveAtIndex(1)', `indices=${JSON.stringify(removedIndices)}`);
      assert(spokenWords.length === 0, 'Space on Remove button produced ZERO speech (onSpeakWord called 0 times)', `speechCount=${spokenWords.length}`);

      // 7.3 Click / Tap on Remove Button: MUST remove word and produce ZERO speech
      await act(async () => {
        removeBtns[0].click();
      });
      assert(removedIndices.length === 3, 'Click on Remove button called onRemoveAtIndex', `indices=${JSON.stringify(removedIndices)}`);
      assert(spokenWords.length === 0, 'Click on Remove button produced ZERO speech (onSpeakWord called 0 times)', `speechCount=${spokenWords.length}`);

      // 7.4 Activating the word chip itself: MUST speak word and MUST NOT remove word
      const wordChips = container.querySelectorAll('[role="button"][title*="Tap to speak"]') as NodeListOf<HTMLElement>;
      assert(wordChips.length === 2, 'Found 2 word chips in sentence strip');

      // Enter on word chip
      await act(async () => {
        const enterKeydown = new win.KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true });
        wordChips[0].dispatchEvent(enterKeydown);
      });
      assert(spokenWords.length === 1 && spokenWords[0].id === 'item-want', 'Enter on word chip speaks word aloud', `spoken=${spokenWords.map(w => w.label)}`);
      assert(removedIndices.length === 3, 'Enter on word chip did NOT remove word (removal count unchanged)');

      // Space on word chip
      await act(async () => {
        const spaceKeydown = new win.KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true });
        wordChips[1].dispatchEvent(spaceKeydown);
      });
      assert(spokenWords.length === 2 && spokenWords[1].id === 'item-apple', 'Space on word chip speaks word aloud', `spoken=${spokenWords.map(w => w.label)}`);
      assert(removedIndices.length === 3, 'Space on word chip did NOT remove word (removal count unchanged)');

      // Click on word chip
      await act(async () => {
        wordChips[0].click();
      });
      assert(spokenWords.length === 3, 'Click on word chip speaks word aloud (speechCount=3)', `speechCount=${spokenWords.length}`);
      assert(removedIndices.length === 3, 'Click on word chip did NOT remove word');
    }

    // =========================================================================
    // SUITE 8: AccessibleTile Component Standalone Verification
    // =========================================================================
    console.log('\n--- SUITE 8: AccessibleTile Primitive Standalone Verification ---');
    {
      let activateCount = 0;

      // 8.1 Standalone Dwell Mode: Ordinary click does not bypass 1,500 ms dwell
      await act(async () => {
        root.render(
          React.createElement(AccessibleTile, {
            label: 'Hello',
            dwellMode: 'dwell',
            dwellDurationMs: 1500,
            dwellRestPauseMs: 400,
            onActivate: () => {
              activateCount++;
            },
          })
        );
      });

      const btn = container.querySelector('button') as HTMLButtonElement;
      assert(Boolean(btn), 'AccessibleTile rendered');

      await act(async () => {
        btn.click();
      });
      assert(activateCount === 0, 'AccessibleTile ordinary click does not bypass 1,500 ms dwell (0 activations)', `count=${activateCount}`);

      // 8.2 Standalone Dwell Mode: Complete 1,500 ms dwell
      currentTime = 90000;
      await act(async () => {
        btn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });
      currentTime += 1550;
      await act(async () => {
        await sleep(60);
      });
      assert(activateCount === 1, 'AccessibleTile completed dwell activates exactly once', `count=${activateCount}`);

      // 8.3 Standalone Touch Release Mode: Pointer Release & Synthetic Click Suppression
      let releaseCount = 0;
      await act(async () => {
        root.render(
          React.createElement(AccessibleTile, {
            label: 'Release Me',
            dwellMode: 'release',
            onActivate: () => {
              releaseCount++;
            },
          })
        );
      });

      const releaseBtn = container.querySelector('button') as HTMLButtonElement;

      currentTime = 95000;
      await act(async () => {
        releaseBtn.dispatchEvent(new (win as any).PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
      });
      currentTime += 100;
      await act(async () => {
        releaseBtn.dispatchEvent(new (win as any).PointerEvent('pointerup', { bubbles: true }));
      });
      assert(releaseCount === 1, 'AccessibleTile in release mode activates on pointerup', `count=${releaseCount}`);

      // Synthetic click immediately following pointerup
      currentTime += 20;
      await act(async () => {
        releaseBtn.click();
      });
      assert(releaseCount === 1, 'AccessibleTile suppresses duplicate synthetic click in release mode', `count=${releaseCount}`);

      // Keyboard activation in release mode
      currentTime = 96000;
      await act(async () => {
        releaseBtn.click();
      });
      assert(releaseCount === 2, 'AccessibleTile keyboard click activates in release mode', `count=${releaseCount}`);
    }

    console.log('\n================================================================');
    console.log(`🎉 ALL TESTS PASSED: ${passedCount} passed, ${failedCount} failed`);
    console.log('================================================================\n');

  } finally {
    performance.now = originalNow;
    await act(async () => {
      root.unmount();
    });
    container.remove();
  }

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('\n❌ Unhandled test failure:', err);
  process.exit(1);
});
