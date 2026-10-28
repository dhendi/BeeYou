import { useState, useEffect, useRef, useCallback } from 'react';
import { AACItem, AACFolder } from '../types';
import {
  SwitchScanningConfig,
  loadScanningConfig,
  playAuditoryCue,
} from '../utils/aacScanning';
import { playChime } from '../utils/audio';

export interface UseAacScanningOptions {
  folders: AACFolder[];
  displayedItems: AACItem[];
  onSelectFolder: (folder: AACFolder) => void;
  onSelectTile: (item: AACItem) => void;
  columnsCount?: number;
}

export function useAacScanning({
  folders,
  displayedItems,
  onSelectFolder,
  onSelectTile,
  columnsCount = 5,
}: UseAacScanningOptions) {
  const [config, setConfig] = useState<SwitchScanningConfig>(loadScanningConfig);
  const [isPaused, setIsPaused] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [activeRowIndex, setActiveRowIndex] = useState<number | null>(null);
  const [scanPhase, setScanPhase] = useState<'idle' | 'scanning_rows' | 'scanning_items'>('idle');

  // Combined selectable targets: folders followed by items
  const allTargets = useRef<Array<{ id: string; label: string; isFolder: boolean; data: any }>>([]);

  // Sync targets
  useEffect(() => {
    const list: Array<{ id: string; label: string; isFolder: boolean; data: any }> = [];
    folders.forEach((f) => list.push({ id: f.id, label: f.label, isFolder: true, data: f }));
    displayedItems.forEach((i) => list.push({ id: i.id, label: i.label, isFolder: false, data: i }));
    allTargets.current = list;

    // Reset focus if current focus is no longer present
    if (focusedId && !list.some((t) => t.id === focusedId)) {
      setFocusedId(null);
      setScanPhase('idle');
    }
  }, [folders, displayedItems, focusedId]);

  // Listen to configuration updates from preferences modal
  useEffect(() => {
    const handleConfigChange = (e: any) => {
      if (e?.detail) setConfig(e.detail);
    };
    window.addEventListener('beeyou_switch_scanning_changed', handleConfigChange);
    return () => window.removeEventListener('beeyou_switch_scanning_changed', handleConfigChange);
  }, []);

  // Split targets into rows
  const rows = useRef<Array<Array<{ id: string; label: string; isFolder: boolean; data: any }>>>([]);
  useEffect(() => {
    const r: Array<Array<{ id: string; label: string; isFolder: boolean; data: any }>> = [];
    const targets = allTargets.current;
    const colCount = Math.max(columnsCount, 1);
    for (let i = 0; i < targets.length; i += colCount) {
      r.push(targets.slice(i, i + colCount));
    }
    rows.current = r;
  }, [columnsCount, folders, displayedItems]);

  // Execute selection of a target
  const activateTarget = useCallback(
    (target: { id: string; label: string; isFolder: boolean; data: any }) => {
      playChime('star');
      if (target.isFolder) {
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
    if (!config.enabled) return;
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
  }, [config.enabled, config.pattern, scanPhase, activeRowIndex, advanceLinear, advanceRow, advanceItemInRow]);

  // Master Select Action (Selects currently focused item or row)
  const handleSelect = useCallback(() => {
    if (!config.enabled) return;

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
      setScanPhase('scanning_items');
      const firstTarget = rows.current[activeRowIndex]?.[0];
      if (firstTarget) {
        setFocusedId(firstTarget.id);
        if (config.auditoryCueing) {
          playAuditoryCue(firstTarget.label, config.auditoryVolume);
        }
      }
      playChime('tap');
    } else if (scanPhase === 'scanning_items' && focusedId) {
      // Activate focused item
      const target = allTargets.current.find((t) => t.id === focusedId);
      if (target) activateTarget(target);
    } else {
      // Start row scanning
      advanceRow();
    }
  }, [config.enabled, config.pattern, scanPhase, activeRowIndex, focusedId, advanceLinear, advanceRow, activateTarget, config.auditoryCueing, config.auditoryVolume]);

  // Auto-Scan Timer Effect
  useEffect(() => {
    if (!config.enabled || isPaused || config.mode !== 'auto') return;

    const timer = setInterval(() => {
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
    config.enabled,
    isPaused,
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
      // Ignore if user is typing in an input or textarea
      const targetTagName = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (targetTagName === 'input' || targetTagName === 'textarea') return;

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
        if (config.mode === 'step') {
          // In 2-switch step mode: switch 2 selects
          handleSelect();
        } else {
          handleSelect();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [config.enabled, config.mode, config.switch1Key, config.switch2Key, handleSelect, handleStep]);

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
