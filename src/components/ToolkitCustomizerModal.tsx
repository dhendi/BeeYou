import React, { useState, useRef } from 'react';
import {
  SlidersHorizontal,
  X,
  ChevronUp,
  ChevronDown,
  Check,
  RotateCcw,
  GripVertical,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';
import {
  FidgetBubblesSticker,
  BreathingCloudSticker,
  CountdownTimerSticker,
  EyeSeeSticker,
  MusicSensorySticker,
  DecisionWheelSticker,
  ArtCraftsSticker,
  TeenHeadphonesSticker,
  TurtleShellHeadphonesSticker,
  TurtlePondFidgetBubblesSticker,
  TurtlePottedFernSticker,
  TurtleSandTimerSticker,
  TurtlePondReedsSticker,
  TurtleWoodenWheelSticker,
  TurtleSpringLagoonPoolSticker,
  PocketTiltSandSticker,
} from './icons/JournalStickers';

export type ToolCardId =
  | 'fidgets'
  | 'calm-paint'
  | 'breathing'
  | 'pie-timer'
  | 'noise-meter'
  | 'fluid-sandbox'
  | 'tilt-sand'
  | 'grounding'
  | 'ambient-sounds'
  | 'decision-wheel';

export interface ToolCardConfig {
  id: ToolCardId;
  enabled: boolean;
}

export const DEFAULT_TOOLKIT_CARDS: ToolCardConfig[] = [
  { id: 'fidgets', enabled: false },
  { id: 'calm-paint', enabled: false },
  { id: 'breathing', enabled: false },
  { id: 'pie-timer', enabled: false },
  { id: 'noise-meter', enabled: false },
  { id: 'fluid-sandbox', enabled: false },
  { id: 'tilt-sand', enabled: false },
  { id: 'grounding', enabled: false },
  { id: 'ambient-sounds', enabled: false },
  { id: 'decision-wheel', enabled: false },
];

export const ALL_TOOLKIT_CARDS_ENABLED: ToolCardConfig[] = [
  { id: 'fidgets', enabled: true },
  { id: 'calm-paint', enabled: true },
  { id: 'breathing', enabled: true },
  { id: 'pie-timer', enabled: true },
  { id: 'noise-meter', enabled: true },
  { id: 'fluid-sandbox', enabled: true },
  { id: 'tilt-sand', enabled: true },
  { id: 'grounding', enabled: true },
  { id: 'ambient-sounds', enabled: true },
  { id: 'decision-wheel', enabled: true },
];

export const EMPTY_TOOLKIT_CARDS: ToolCardConfig[] = [
  { id: 'fidgets', enabled: false },
  { id: 'calm-paint', enabled: false },
  { id: 'breathing', enabled: false },
  { id: 'pie-timer', enabled: false },
  { id: 'noise-meter', enabled: false },
  { id: 'fluid-sandbox', enabled: false },
  { id: 'tilt-sand', enabled: false },
  { id: 'grounding', enabled: false },
  { id: 'ambient-sounds', enabled: false },
  { id: 'decision-wheel', enabled: false },
];

type ToolFilterCategory = 'all' | 'calm' | 'play' | 'focus' | 'sos';

interface ToolkitCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  cardsConfig: ToolCardConfig[];
  onChange: (configs: ToolCardConfig[]) => void;
  onReset: () => void;
}

export const ToolkitCustomizerModal: React.FC<ToolkitCustomizerModalProps> = ({
  isOpen,
  onClose,
  cardsConfig,
  onChange,
  onReset,
}) => {
  const { activeTheme } = useApp();
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';

  const [activeCategory, setActiveCategory] = useState<ToolFilterCategory>('all');

  // Drag-and-drop state & refs declared unconditionally before any early return
  const [draggedToolId, setDraggedToolId] = useState<ToolCardId | null>(null);
  const [dragOverToolId, setDragOverToolId] = useState<ToolCardId | null>(null);
  const touchDragRef = useRef<{
    id: ToolCardId;
    startX: number;
    startY: number;
    currentTargetId: ToolCardId | null;
    isDragging: boolean;
  } | null>(null);
  const isDraggingRef = useRef(false);
  const justDroppedRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleClose = () => {
    try {
      localStorage.setItem('beeyou_tools_setup_completed', 'true');
    } catch {}
    onClose();
  };

  useModalBackHandler(isOpen, handleClose);

  if (!isOpen) return null;

  const toolMetaMap: Record<
    ToolCardId,
    {
      title: string;
      desc: string;
      badge: string;
      category: 'calm' | 'play' | 'focus' | 'sos';
      Sticker: React.FC<{ className?: string }>;
    }
  > = {
    fidgets: {
      title: 'Digital Fidget Toys',
      desc: 'Tactile bubble popping with haptics, sensory sand ripples, and smooth marble rolling.',
      badge: 'Fidget & Play',
      category: 'play',
      Sticker: isTurtleTheme ? TurtlePondFidgetBubblesSticker : FidgetBubblesSticker,
    },
    'calm-paint': {
      title: 'Calm Paint & Doodle',
      desc: 'Sensory fingerpainting, soothing coloring, gentle stamps, and creative doodling.',
      badge: 'Sensory Art',
      category: 'play',
      Sticker: ArtCraftsSticker,
    },
    breathing: {
      title: 'Deep Sensory Breathing',
      desc: 'Visual breathing pacers (box breathing, flower breath, 4-7-8) with gentle audio chimes.',
      badge: 'Breathing Pacer',
      category: 'calm',
      Sticker: isTurtleTheme ? TurtlePottedFernSticker : BreathingCloudSticker,
    },
    'pie-timer': {
      title: 'Visual Countdown Timer',
      desc: 'Tactile circular Time Timer countdown clock to clearly visualize remaining time.',
      badge: 'Visual Clock',
      category: 'focus',
      Sticker: isTurtleTheme ? TurtleSandTimerSticker : CountdownTimerSticker,
    },
    'noise-meter': {
      title: 'Sensory Sound Level Meter',
      desc: 'Real-time room noise meter with sensory overload zones, ear protection prompts, and calm shortcuts.',
      badge: 'Sound & Noise',
      category: 'sos',
      Sticker: isTurtleTheme ? TurtleShellHeadphonesSticker : TeenHeadphonesSticker,
    },
    'fluid-sandbox': {
      title: 'Kinetic Sand & Fluid Stim Sandbox',
      desc: 'Mesmerizing visual stim sandbox with fluid waves, kinetic sand dunes, lava blobs, and cosmic starlight.',
      badge: 'Visual Stim & Play',
      category: 'play',
      Sticker: isTurtleTheme ? TurtleSpringLagoonPoolSticker : FidgetBubblesSticker,
    },
    'tilt-sand': {
      title: 'Pocket Tilt Sand',
      desc: 'Realistic GPU grain sand on glass: tilt your device to slide dunes, drag fingers to plow channels, and shake to scatter.',
      badge: 'Tilt Physics',
      category: 'play',
      Sticker: PocketTiltSandSticker,
    },
    grounding: {
      title: '5-4-3-2-1 Grounding',
      desc: 'Guided countdown exercise to reconnect with surroundings during anxiety or overwhelm.',
      badge: 'Sensory Grounding',
      category: 'calm',
      Sticker: EyeSeeSticker,
    },
    'ambient-sounds': {
      title: 'Soothing Ambient Sounds',
      desc: 'Multi-track ambient soundscape mixer (gentle rain, ocean waves, birds, white noise).',
      badge: 'Soundscapes',
      category: 'calm',
      Sticker: isTurtleTheme ? TurtlePondReedsSticker : MusicSensorySticker,
    },
    'decision-wheel': {
      title: 'Decision Wheel Spinner',
      desc: 'Break choice paralysis and make fun, easy decisions with an animated spinning wheel.',
      badge: 'Choice Spinner',
      category: 'play',
      Sticker: isTurtleTheme ? TurtleWoodenWheelSticker : DecisionWheelSticker,
    },
  };

  const handleToggle = (id: ToolCardId) => {
    const updated = cardsConfig.map((c) =>
      c.id === id ? { ...c, enabled: !c.enabled } : c
    );
    onChange(updated);
    playChime('tap');
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= cardsConfig.length) return;
    const updated = [...cardsConfig];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    onChange(updated);
    playChime('tap');
  };

  const executeToolReorder = (sourceId: ToolCardId, targetId: ToolCardId) => {
    const fromIdx = cardsConfig.findIndex((c) => c.id === sourceId);
    const toIdx = cardsConfig.findIndex((c) => c.id === targetId);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
    const updated = [...cardsConfig];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    onChange(updated);
    playChime('tap');
  };

  const handleDragStart = (e: React.DragEvent, id: ToolCardId) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedToolId(id);
    isDraggingRef.current = true;
  };

  const handleDragOver = (e: React.DragEvent, id: ToolCardId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedToolId && draggedToolId !== id) {
      setDragOverToolId(id);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const related = e.relatedTarget as HTMLElement | null;
    if (related && (e.currentTarget as HTMLElement).contains(related)) {
      return;
    }
    setDragOverToolId(null);
  };

  const handleDrop = (e: React.DragEvent, targetId: ToolCardId) => {
    e.preventDefault();
    const sourceId = (e.dataTransfer.getData('text/plain') as ToolCardId) || draggedToolId;
    if (sourceId && sourceId !== targetId) {
      executeToolReorder(sourceId, targetId);
    }
    setDraggedToolId(null);
    setDragOverToolId(null);
    justDroppedRef.current = true;
    setTimeout(() => {
      justDroppedRef.current = false;
      isDraggingRef.current = false;
    }, 120);
  };

  const handleDragEnd = () => {
    setDraggedToolId(null);
    setDragOverToolId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 120);
  };

  const handleTouchStart = (e: React.TouchEvent, id: ToolCardId) => {
    const touch = e.touches[0];
    touchDragRef.current = {
      id,
      startX: touch.clientX,
      startY: touch.clientY,
      currentTargetId: null,
      isDragging: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchDragRef.current) return;
    const touch = e.touches[0];
    const deltaX = Math.abs(touch.clientX - touchDragRef.current.startX);
    const deltaY = Math.abs(touch.clientY - touchDragRef.current.startY);

    if (!touchDragRef.current.isDragging && (deltaX > 4 || deltaY > 4)) {
      touchDragRef.current.isDragging = true;
      setDraggedToolId(touchDragRef.current.id);
      isDraggingRef.current = true;
      try {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate(20);
        }
      } catch (_) {}
    }

    if (!touchDragRef.current.isDragging) return;

    if (e.cancelable) {
      e.preventDefault();
    }

    if (scrollContainerRef.current) {
      const rect = scrollContainerRef.current.getBoundingClientRect();
      if (touch.clientY < rect.top + 45) {
        scrollContainerRef.current.scrollTop -= 7;
      } else if (touch.clientY > rect.bottom - 45) {
        scrollContainerRef.current.scrollTop += 7;
      }
    }

    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const targetCard = el?.closest('[data-tool-id]') as HTMLElement | null;
    const targetId = (targetCard?.dataset.toolId as ToolCardId) || null;

    if (targetId && targetId !== touchDragRef.current.id) {
      setDragOverToolId(targetId);
      touchDragRef.current.currentTargetId = targetId;
    } else {
      setDragOverToolId(null);
      touchDragRef.current.currentTargetId = null;
    }
  };

  const handleTouchEnd = () => {
    if (!touchDragRef.current) return;
    const { id, currentTargetId, isDragging } = touchDragRef.current;
    if (isDragging && currentTargetId && currentTargetId !== id) {
      executeToolReorder(id, currentTargetId);
      justDroppedRef.current = true;
      setTimeout(() => {
        justDroppedRef.current = false;
        isDraggingRef.current = false;
      }, 120);
    } else {
      setTimeout(() => {
        isDraggingRef.current = false;
      }, 120);
    }
    setDraggedToolId(null);
    setDragOverToolId(null);
    touchDragRef.current = null;
  };

  const handleEnableAll = () => {
    const updated = cardsConfig.map((c) => ({ ...c, enabled: true }));
    onChange(updated);
    playChime('star');
  };

  const handleDisableAll = () => {
    const updated = cardsConfig.map((c) => ({ ...c, enabled: false }));
    onChange(updated);
    playChime('clear');
  };

  const handleMinimal = () => {
    const minimalIds: ToolCardId[] = ['fidgets', 'breathing', 'pie-timer'];
    const updated = cardsConfig.map((c) => ({
      ...c,
      enabled: minimalIds.includes(c.id),
    }));
    onChange(updated);
    playChime('tap');
  };

  const handleSave = () => {
    try {
      localStorage.setItem('beeyou_tools_setup_completed', 'true');
    } catch {}
    onClose();
    playChime('complete');
  };

  const validCardsConfig = cardsConfig.filter((c) => toolMetaMap[c.id]);
  const enabledCount = validCardsConfig.filter((c) => c.enabled).length;

  const filteredCards = activeCategory === 'all'
    ? validCardsConfig
    : validCardsConfig.filter((c) => toolMetaMap[c.id]?.category === activeCategory);

  const categories: { id: ToolFilterCategory; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'calm', label: 'Calm & Reset' },
    { id: 'play', label: 'Sensory Play' },
    { id: 'focus', label: 'Time & Focus' },
    { id: 'sos', label: 'Emotion & SOS' },
  ];

  return (
    <div
      className="fixed inset-0 z-[160] bg-black/40 backdrop-blur-xs flex items-center justify-center px-2.5 sm:px-5 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] animate-in fade-in duration-200"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="toolkit-customizer-title"
    >
      <div
        className="bg-[#FAF7F2] rounded-3xl max-w-xl w-full max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-1.5rem)] flex flex-col shadow-2xl overflow-hidden border-2 border-[#E0D8CB] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-5 py-3 sm:py-4 bg-[#FCF9F2] border-b-2 border-[#E0D8CB] shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="w-9 h-9 sm:w-11 sm:h-11 bg-[#F5EFE6] rounded-2xl border border-[#E0D8CB] shadow-[inset_0_1px_3px_rgba(0,0,0,0.06)] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5 sm:w-6 sm:h-6 text-[#5D5045]" />
            </span>
            <div className="min-w-0">
              <h2 id="toolkit-customizer-title" className="text-base sm:text-xl font-black text-[#2D241E] leading-tight">
                {t('What do you want on your tools?')}
              </h2>
              <p className="text-[11px] sm:text-xs text-[#7A6C60] font-medium leading-snug mt-0.5">
                {t('Choose which tools appear in your toolkit. Turn them ON or OFF anytime.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-compact="true"
            onClick={handleClose}
            className="p-2 rounded-xl bg-[#FCF9F2] hover:bg-white text-[#6B5E52] hover:text-[#2D241E] transition-all cursor-pointer border border-[#E0D8CB] shadow-[0_2px_4px_rgba(0,0,0,0.03)] shrink-0"
            aria-label={t('Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Presets & Counter */}
        <div className="px-3.5 sm:px-5 py-2 sm:py-2.5 bg-[#EFE9DF] border-b border-[#E0D8CB] shadow-[inset_0_2px_4px_rgba(0,0,0,0.04)] flex items-center justify-between flex-wrap gap-2 text-xs shrink-0">
          <span className="font-bold text-[#6B5E52]">
            {t('Showing')}: <strong className="text-[#A76318]">{enabledCount}</strong> {t('of')} {cardsConfig.length} {t('choices ON')}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              data-compact="true"
              onClick={handleDisableAll}
              className="px-2.5 sm:px-3 min-h-[32px] sm:min-h-[36px] rounded-xl bg-[#FCF9F2] border border-[#E0D8CB] hover:bg-white text-[#7A6C60] font-black transition-all cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)]"
              title={t('Turn all tools off for an empty tools view')}
            >
              {t('Turn All OFF')}
            </button>
            <button
              type="button"
              data-compact="true"
              onClick={handleEnableAll}
              className="px-2.5 sm:px-3 min-h-[32px] sm:min-h-[36px] rounded-xl bg-[#FCF9F2] border border-[#E0D8CB] hover:bg-white text-[#5D5045] font-black transition-all cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)]"
            >
              {t('Turn All ON')}
            </button>
            <button
              type="button"
              data-compact="true"
              onClick={handleMinimal}
              className="px-2.5 sm:px-3 min-h-[32px] sm:min-h-[36px] rounded-xl bg-[#FCF9F2] border border-[#E0D8CB] hover:bg-white text-[#5D5045] font-black transition-all cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)]"
              title={t('Fidgets, breathing, and visual timer')}
            >
              {t('Essential')}
            </button>
            <button
              type="button"
              data-compact="true"
              onClick={() => {
                onReset();
                playChime('clear');
              }}
              className="px-2.5 py-1 min-h-[32px] sm:min-h-[36px] rounded-xl bg-[#FCF9F2] border border-[#E0D8CB] hover:bg-white text-[#7A6C60] font-black transition-all cursor-pointer flex items-center gap-1 shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)]"
              title={t('Reset to default')}
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8C7E72]" />
              <span>{t('Reset')}</span>
            </button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-1.5 px-3.5 sm:px-5 py-2.5 border-b border-[#E0D8CB] bg-[#FCF9F2] shrink-0">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              data-compact="true"
              onClick={() => {
                setActiveCategory(cat.id);
                playChime('tap');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer whitespace-nowrap ${
                activeCategory === cat.id
                  ? 'bg-[#F5B865] text-[#4A2F0F] border border-[#E2A44E] shadow-[0_2px_6px_rgba(0,0,0,0.05),inset_0_1px_0.5px_rgba(255,255,255,0.8)]'
                  : 'bg-[#F5EFE6] hover:bg-white text-[#6B5E52] border border-[#E0D8CB]'
              }`}
            >
              {t(cat.label)}
            </button>
          ))}
        </div>

        {/* Reorderable Tools List */}
        <div ref={scrollContainerRef} className="p-3 sm:p-5 overflow-y-auto flex-1 space-y-2.5">
          {filteredCards.map((tool) => {
            const actualIndex = cardsConfig.findIndex((c) => c.id === tool.id);
            const meta = toolMetaMap[tool.id];
            if (!meta) return null;
            const Sticker = meta.Sticker;
            const isCurrentlyDragged = draggedToolId === tool.id;
            const isDragTarget = dragOverToolId === tool.id && draggedToolId !== tool.id;

            return (
              <div
                key={tool.id}
                data-tool-id={tool.id}
                draggable={true}
                onDragStart={(e) => handleDragStart(e, tool.id)}
                onDragOver={(e) => handleDragOver(e, tool.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, tool.id)}
                onDragEnd={handleDragEnd}
                onClick={() => {
                  if (justDroppedRef.current || isDraggingRef.current) return;
                  handleToggle(tool.id);
                }}
                className={`p-3 sm:p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none ${
                  isCurrentlyDragged
                    ? 'opacity-40 scale-[0.98] border-dashed border-amber-500 bg-amber-50/50 shadow-none'
                    : isDragTarget
                    ? 'ring-2 ring-amber-400 border-amber-500 bg-amber-100/70 scale-[1.01] shadow-md z-10'
                    : tool.enabled
                    ? 'bg-[#FCF9F2] border-[#E0D8CB] shadow-[0_3px_8px_rgba(0,0,0,0.04),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)]'
                    : 'bg-[#F5EFE6]/60 border-[#E8DFC2] opacity-75 hover:opacity-90'
                }`}
              >
                {/* Left: Drag Handle, Sticker & Full Readable Info */}
                <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                  <div
                    onTouchStart={(e) => handleTouchStart(e, tool.id)}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="p-1.5 sm:p-2 -ml-1 text-stone-500 hover:text-amber-800 bg-[#F5EFE6] hover:bg-amber-100/80 border border-[#E0D8CB] rounded-xl cursor-grab active:cursor-grabbing touch-none select-none transition-all shrink-0 flex items-center justify-center shadow-2xs active:scale-95"
                    title={t('Drag to reorder')}
                    aria-label={t('Drag to reorder')}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <GripVertical className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>

                  <div
                    className={`w-11 h-11 p-1.5 rounded-2xl shrink-0 flex items-center justify-center border transition-colors ${
                      tool.enabled ? 'bg-amber-100/80 border-amber-300' : 'bg-[#EAE2D5] border-[#D8CEBA]'
                    }`}
                  >
                    <Sticker className="w-8 h-8 object-contain" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-black text-sm sm:text-base text-[#2D241E] leading-snug">
                        {t(meta.title)}
                      </h4>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider border ${
                          tool.enabled
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-stone-200 text-stone-600 border-stone-300'
                        }`}
                      >
                        {tool.enabled ? 'ON' : 'OFF'}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-stone-200/80 text-stone-700">
                        {t(meta.badge)}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A6C60] font-semibold leading-snug mt-0.5">
                      {t(meta.desc)}
                    </p>
                  </div>
                </div>

                {/* Right: Reorder arrows & Prominent Tactile ON / OFF Toggle Switch */}
                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t border-[#E8DFC2]/70 sm:border-t-0 w-full sm:w-auto">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-compact="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMove(actualIndex, 'up');
                      }}
                      disabled={actualIndex === 0}
                      className="px-2 py-1 sm:p-1.5 rounded-xl bg-[#F5EFE6] hover:bg-white text-[#6B5E52] hover:text-[#2D241E] disabled:opacity-25 border border-[#E0D8CB] flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                      title={t('Move up')}
                    >
                      <ChevronUp className="w-4 h-4" />
                      <span className="sm:hidden text-[10px]">{t('Up')}</span>
                    </button>
                    <button
                      type="button"
                      data-compact="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMove(actualIndex, 'down');
                      }}
                      disabled={actualIndex === cardsConfig.length - 1}
                      className="px-2 py-1 sm:p-1.5 rounded-xl bg-[#F5EFE6] hover:bg-white text-[#6B5E52] hover:text-[#2D241E] disabled:opacity-25 border border-[#E0D8CB] flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                      title={t('Move down')}
                    >
                      <ChevronDown className="w-4 h-4" />
                      <span className="sm:hidden text-[10px]">{t('Down')}</span>
                    </button>
                  </div>

                  {/* Prominent ON / OFF Toggle Switch Button */}
                  <button
                    type="button"
                    data-compact="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(tool.id);
                    }}
                    className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl font-black text-xs sm:text-sm cursor-pointer flex items-center gap-2 border-2 transition-all shadow-xs active:scale-95 ${
                      tool.enabled
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-emerald-200/50'
                        : 'bg-stone-200 hover:bg-stone-300 text-stone-700 border-stone-300'
                    }`}
                    aria-label={`${meta.title} is currently ${tool.enabled ? 'ON' : 'OFF'}. Tap to turn ${tool.enabled ? 'OFF' : 'ON'}.`}
                  >
                    <span
                      className={`w-8 h-4.5 rounded-full flex items-center p-0.5 transition-colors ${
                        tool.enabled ? 'bg-emerald-700 justify-end' : 'bg-stone-400 justify-start'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs block" />
                    </span>
                    <span className="tracking-wide uppercase font-black text-xs sm:text-sm min-w-[28px] text-center">
                      {tool.enabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 bg-[#FCF9F2] border-t-2 border-[#E0D8CB] flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-[#7A6C60] font-medium hidden sm:block">
            {enabledCount === 0
              ? t('Tools library will start clean and empty')
              : `${enabledCount} ${t('tool')}${enabledCount === 1 ? '' : 's'} ${t('will appear in your toolkit')}`}
          </p>
          <button
            type="button"
            onClick={handleSave}
            className="w-full sm:w-auto px-7 py-2.5 sm:py-3 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-sm sm:text-base shadow-[0_4px_14px_rgba(245,184,101,0.35),inset_0_1.5px_0.5px_rgba(255,255,255,0.8)] transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
          >
            <span>{t('Save My Tools')}</span>
            <Check className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
};
