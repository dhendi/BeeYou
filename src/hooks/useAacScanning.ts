import { useState, useEffect, useRef, useCallback } from 'react';
import { AACItem, AACFolder } from '../types';
import {
  SwitchScanningConfig,
  loadScanningConfig,
  playAuditoryCue,
} from '../utils/aacScanning';
import { playChime } from '../utils/audio';

export interface ScanActionTarget {
  id: string;
  label: string;
  onSelect: () => void;
}

export interface UseAacScanningOptions {
  folders: AACFolder[];
  displayedItems: AACItem[];
  maskedItemIds?: string[];
  isMaskingMode?: boolean;
  isSuspended?: boolean;
  sentenceActions?: ScanActionTarget[];
  onSelectFolder: (folder: AACFolder) => void;
  onSelectTile: (item: AACItem) => void;
  columnsCount?: number;
}

export interface ScanTarget {
  id: string;
  label: string;
  kind: 'action' | 'folder' | 'item';
  data: any;
  onSelect?: () => void;
}

export function useAacScanning({
  folders,
  displayedItems,
  maskedItemIds = [],
  isMaskingMode = false,
  isSuspended = false,
  sentenceActions = [],
  onSelectFolder,
  onSelectTile,
  columnsCount = 5,
}: UseAacScanningOptions) {
  const [config, setConfig] = useState<SwitchScanningConfig>(loadScanningConfig);
  const [isPaused, setIsPaused] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [activeRowIndex, setActiveRowIndex] = useState<number | null>(null);
  const [scanPhase, setScanPhase] = useState<'idle' | 'scanning_rows' | 'scanning_items'>('idle');

  // Combined selectable targets
  const allTargets = useRef<ScanTarget[]>([]);
  // Targets grouped into rows for row-column scanning
  const rows = useRef<ScanTarget[][]>([]);

  // Listen to configuration updates from preferences modal
  useEffect(() => {
    const handleConfigChange = (e: any) => {
      if (e?.detail) setConfig(e.detail);
    };
    window.addEventListener('beeyou_switch_scanning_changed', handleConfigChange);
    return () => window.removeEventListener('beeyou_switch_scanning_changed', handleConfigChange);
  }, []);

  // Synchronize selectable targets: sentence actions, visible unmasked folders, and visible unmasked items
  useEffect(() => {
    const list: ScanTarget[] = [];
    const r: ScanTarget[][] = [];

    // 1. Sentence Actions (e.g. Speak, Clear, Backspace) when sentence contains items
    const actionTargets: ScanTarget[] = (sentenceActions || []).map((action) => ({
      id: action.id,
      label: action.label,
      kind: 'action' as const,
      data: action,
      onSelect: action.onSelect,
    }));

    if (actionTargets.length > 0) {
      list.push(...actionTargets);
      // In row-column mode, sentence actions form the top action row
      r.push(actionTargets);
    }

    // 2. Visible board content: folders followed by displayed items
    // In AACTileGrid, layout order in the CSS grid is:
    // Slot 0 .. F-1: folders
    // Slot F .. F+M-1: displayed items
    const visibleFolders = (folders || []).filter((f) => !(f as any).hidden);
    const maskedSet = new Set(maskedItemIds || []);
    const colCount = Math.max(columnsCount, 1);

    const totalBoardSlots = visibleFolders.length + displayedItems.length;
    const boardRowsMap = new Map<number, ScanTarget[]>();

    for (let slot = 0; slot < totalBoardSlots; slot++) {
      const gridRow = Math.floor(slot / colCount);

      if (slot < visibleFolders.length) {
        const folder = visibleFolders[slot];
        const target: ScanTarget = {
          id: folder.id,
          label: folder.label,
          kind: 'folder',
          data: folder,
        };
        list.push(target);
        if (!boardRowsMap.has(gridRow)) boardRowsMap.set(gridRow, []);
        boardRowsMap.get(gridRow)!.push(target);
      } else {
        const item = displayedItems[slot - visibleFolders.length];
        const isMasked = maskedSet.has(item.id);
        const isHidden = Boolean((item as any).hidden);

        // Masked tiles (when not in masking mode) and hidden tiles are strictly excluded from selection
        if ((!isMasked || isMaskingMode) && !isHidden) {
          const target: ScanTarget = {
            id: item.id,
            label: item.label,
            kind: 'item',
            data: item,
          };
          list.push(target);
          if (!boardRowsMap.has(gridRow)) boardRowsMap.set(gridRow, []);
          boardRowsMap.get(gridRow)!.push(target);
        }
        // If masked, it occupies grid slot for layout alignment, but is NOT added to selectable targets
      }
    }

    // Append board rows in visual row order (skipping any row that has 0 selectable targets)
    const sortedRowIndices = Array.from(boardRowsMap.keys()).sort((a, b) => a - b);
    for (const rowIdx of sortedRowIndices) {
      const rowTargets = boardRowsMap.get(rowIdx);
      if (rowTargets && rowTargets.length > 0) {
        r.push(rowTargets);
      }
    }

    allTargets.current = list;
    rows.current = r;

    // Reset focus safely if currently focused ID is no longer present or valid
    if (focusedId && !list.some((t) => t.id === focusedId)) {
      setFocusedId(null);
      setActiveRowIndex(null);
      setScanPhase('idle');
    }
    // Also reset activeRowIndex if it is out of range
    if (activeRowIndex !== null && activeRowIndex >= r.length) {
      setActiveRowIndex(null);
      setScanPhase('idle');
    }
  }, [
    folders,
    displayedItems,
    maskedItemIds,
    isMaskingMode,
    sentenceActions,
    columnsCount,
    focusedId,
    activeRowIndex,
  ]);

  // Helper to check if scanning should be blocked / suspended
  const isBlocked = useCallback(() => {
    if (!config.enabled) return true;
    if (isPaused) return true;
    if (isSuspended) return true;
    if (typeof document !== 'undefined') {
      const activeModal = document.querySelector(
        '[role="dialog"], [aria-modal="true"], dialog[open], .modal-open, [data-modal="true"]'
      );
      if (activeModal) return true;
    }
    return false;
  }, [config.enabled, isPaused, isSuspended]);

  // Execute selection of a target
  const activateTarget = useCallback(
    (target: ScanTarget) => {
      playChime('star');
      if (target.kind === 'action') {
        target.onSelect?.();
      } else if (target.kind === 'folder') {
        onSelectFolder(target.data as AACFolder);
      } else {
        onSelectTile(target.data as AACItem);
      }
      // Reset scanning phase back to start of new board
      setScanPhase('idle');
      setFocusedId(null);
      setActiveRowIndex(null);
    },
    [onSelectFolder, onSelectTile]
  );

  // Advance to next target (linear mode)
  const advanceLinear = useCallback(() => {
    const targets = allTargets.current;
    if (targets.length === 0) return;

    let nextIdx = 0;
    if (focusedId) {
      const currIdx = targets.findIndex((t) => t.id === focusedId);
      nextIdx = (currIdx + 1) % targets.length;
    }

    const nextTarget = targets[nextIdx];
    setFocusedId(nextTarget.id);
    setScanPhase('scanning_items');
    if (config.auditoryCueing) {
      playAuditoryCue(nextTarget.label, config.auditoryVolume);
    }
  }, [focusedId, config.auditoryCueing, config.auditoryVolume]);

  // Advance row (row-column mode)
  const advanceRow = useCallback(() => {
    const r = rows.current;
    if (r.length === 0) return;

    let nextRow = 0;
    if (activeRowIndex !== null) {
      nextRow = (activeRowIndex + 1) % r.length;
    }

    setActiveRowIndex(nextRow);
    setScanPhase('scanning_rows');

    // Announce row preview
    const firstInRow = r[nextRow]?.[0]?.label || '';
    if (config.auditoryCueing) {
      playAuditoryCue(`Row ${nextRow + 1}: ${firstInRow}`, config.auditoryVolume);
    }
  }, [activeRowIndex, config.auditoryCueing, config.auditoryVolume]);

  // Advance item within active row
  const advanceItemInRow = useCallback(() => {
    if (activeRowIndex === null) return;
    const currentRowItems = rows.current[activeRowIndex] || [];
    if (currentRowItems.length === 0) return;

    let nextItemIdx = 0;
    if (focusedId) {
      const currIdx = currentRowItems.findIndex((t) => t.id === focusedId);
      nextItemIdx = (currIdx + 1) % currentRowItems.length;
    }

    const nextTarget = currentRowItems[nextItemIdx];
    setFocusedId(nextTarget.id);
    setScanPhase('scanning_items');
    if (config.auditoryCueing) {
      playAuditoryCue(nextTarget.label, config.auditoryVolume);
    }
  }, [activeRowIndex, focusedId, config.auditoryCueing, config.auditoryVolume]);

  // Master Step Action (Moves focus forward)
  const handleStep = useCallback(() => {
    if (isBlocked()) return;
    playChime('tap');

    if (config.pattern === 'linear') {
      advanceLinear();
    } else {
      if (scanPhase === 'scanning_items' && activeRowIndex !== null) {
        advanceItemInRow();
      } else {
        advanceRow();
      }
    }
  }, [isBlocked, config.pattern, scanPhase, activeRowIndex, advanceLinear, advanceRow, advanceItemInRow]);

  // Master Select Action (Selects currently focused item or row)
  const handleSelect = useCallback(() => {
    if (isBlocked()) return;

    // Linear pattern: Activate focused item directly
    if (config.pattern === 'linear') {
      if (focusedId) {
        const target = allTargets.current.find((t) => t.id === focusedId);
        if (target) activateTarget(target);
      } else {
        advanceLinear();
      }
      return;
    }

    // Row-Column pattern:
    if (scanPhase === 'scanning_rows' && activeRowIndex !== null) {
      // Enter row and start scanning items in this row
      const currentRow = rows.current[activeRowIndex];
      if (currentRow && currentRow.length > 0) {
        setScanPhase('scanning_items');
        const firstTarget = currentRow[0];
        setFocusedId(firstTarget.id);
        if (config.auditoryCueing) {
          playAuditoryCue(firstTarget.label, config.auditoryVolume);
        }
        playChime('tap');
      }
    } else if (scanPhase === 'scanning_items' && focusedId) {
      // Activate focused item
      const target = allTargets.current.find((t) => t.id === focusedId);
      if (target) activateTarget(target);
    } else {
      // Start row scanning
      advanceRow();
    }
  }, [
    isBlocked,
    config.pattern,
    scanPhase,
    activeRowIndex,
    focusedId,
    advanceLinear,
    advanceRow,
    activateTarget,
    config.auditoryCueing,
    config.auditoryVolume,
  ]);

  // Auto-Scan Timer Effect
  useEffect(() => {
    if (isBlocked() || config.mode !== 'auto') return;

    const timer = setInterval(() => {
      if (isBlocked()) return;
      if (config.pattern === 'linear') {
        advanceLinear();
      } else {
        if (scanPhase === 'scanning_items') {
          advanceItemInRow();
        } else {
          advanceRow();
        }
      }
    }, Math.max(config.speedMs, 400));

    return () => clearInterval(timer);
  }, [
    isBlocked,
    config.mode,
    config.pattern,
    config.speedMs,
    scanPhase,
    advanceLinear,
    advanceRow,
    advanceItemInRow,
  ]);

  // Global Keyboard / Assistive Switch Listener
  useEffect(() => {
    if (!config.enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // If paused or suspended, do not intercept any switch keys
      if (isBlocked()) return;

      const target =
        e.target && typeof (e.target as any).closest === 'function'
          ? (e.target as HTMLElement)
          : null;

      if (target) {
        // Prevent consuming keyboard events intended for another interactive control,
        // including editable content (inputs, textareas, contenteditable), dialogs,
        // or focused buttons/links/controls.
        const isEditable =
          Boolean(target.isContentEditable) ||
          Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
        if (isEditable) return;

        const isInsideDialog = Boolean(
          target.closest('[role="dialog"], [aria-modal="true"], dialog')
        );
        if (isInsideDialog) return;

        // If focus is on an interactive element (e.g. Pause, Step, Select button on the scan bar,
        // or any button/link elsewhere on the page), let the native button action handle the key event!
        const isInteractiveControl = Boolean(
          target.closest(
            'button, [role="button"], a[href], summary, [role="link"], [role="menuitem"], [role="tab"], [role="switch"], [role="slider"]'
          )
        );
        if (isInteractiveControl) return;
      }

      const code = e.code;

      if (code === config.switch1Key) {
        e.preventDefault();
        e.stopPropagation();
        if (config.mode === 'auto') {
          handleSelect();
        } else {
          // In 2-switch step mode: switch 1 steps forward
          handleStep();
        }
      } else if (code === config.switch2Key) {
        e.preventDefault();
        e.stopPropagation();
        handleSelect();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [
    config.enabled,
    config.mode,
    config.switch1Key,
    config.switch2Key,
    handleSelect,
    handleStep,
    isBlocked,
  ]);

  const resetScanning = useCallback(() => {
    setFocusedId(null);
    setActiveRowIndex(null);
    setScanPhase('idle');
  }, []);

  return {
    isScanningEnabled: config.enabled,
    scanConfig: config,
    isPaused,
    setIsPaused,
    focusedId,
    activeRowIndex,
    scanPhase,
    handleStep,
    handleSelect,
    resetScanning,
  };
}
