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
  ThermometerSticker,
  MedicationSticker,
  EveningMoonSticker,
  ConnectHeartSticker,
  ReadingBookSticker,
  SpoonSticker,
  TurtleBambooSpoonsSticker,
  ChildPersonaSticker,
  IdCardSticker,
  WritingJournalSticker,
} from './icons/JournalStickers';

export type MeCardId =
  | 'about-me'
  | 'communication-passport'
  | 'feelings'
  | 'medications'
  | 'evening-reflection'
  | 'cycle-tracker'
  | 'mood-journal'
  | 'spoon-budget';

export interface MeCardConfig {
  id: MeCardId;
  enabled: boolean;
}

export const ALL_ME_CARDS_ENABLED: MeCardConfig[] = [
  { id: 'about-me', enabled: true },
  { id: 'communication-passport', enabled: true },
  { id: 'feelings', enabled: true },
  { id: 'medications', enabled: true },
  { id: 'evening-reflection', enabled: true },
  { id: 'cycle-tracker', enabled: true },
  { id: 'mood-journal', enabled: true },
  { id: 'spoon-budget', enabled: true },
];

export const DEFAULT_ME_CARDS: MeCardConfig[] = [
  { id: 'about-me', enabled: false },
  { id: 'communication-passport', enabled: false },
  { id: 'feelings', enabled: false },
  { id: 'medications', enabled: false },
  { id: 'evening-reflection', enabled: false },
  { id: 'cycle-tracker', enabled: false },
  { id: 'mood-journal', enabled: false },
  { id: 'spoon-budget', enabled: false },
];

export const EMPTY_ME_CARDS: MeCardConfig[] = [
  { id: 'about-me', enabled: false },
  { id: 'communication-passport', enabled: false },
  { id: 'feelings', enabled: false },
  { id: 'medications', enabled: false },
  { id: 'evening-reflection', enabled: false },
  { id: 'cycle-tracker', enabled: false },
  { id: 'mood-journal', enabled: false },
  { id: 'spoon-budget', enabled: false },
];

interface MeCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  cardsConfig: MeCardConfig[];
  onChange: (configs: MeCardConfig[]) => void;
  onReset: () => void;
}

export const MeCustomizerModal: React.FC<MeCustomizerModalProps> = ({
  isOpen,
  onClose,
  cardsConfig,
  onChange,
  onReset,
}) => {
  const { activeTheme } = useApp();
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';

  const handleClose = () => {
    try {
      localStorage.setItem('beeyou_me_customized', 'true');
      localStorage.setItem('beeyou_me_setup_completed', 'true');
    } catch {}
    onClose();
  };

  useModalBackHandler(isOpen, handleClose);

  if (!isOpen) return null;

  const cardMetaMap: Record<
    MeCardId,
    { title: string; desc: string; badge: string; Sticker: React.FC<{ className?: string }> }
  > = {
    'about-me': {
      title: 'About Me & Sensory ID',
      desc: 'Emergency contacts, AAC communication notice, medical notes, and wallet card.',
      badge: 'Safety & ID',
      Sticker: IdCardSticker,
    },
    'communication-passport': {
      title: 'Communication Passport',
      desc: '1-page printable summary for teachers & clinicians with sensory triggers & coping items.',
      badge: 'Advocacy Profile',
      Sticker: ReadingBookSticker,
    },
    feelings: {
      title: 'Feelings & Thermometer',
      desc: 'Check in on emotions, sensory energy, and find coping tools on the 5-point scale.',
      badge: 'Regulation',
      Sticker: ThermometerSticker,
    },
    medications: {
      title: 'Medications & Health',
      desc: 'Set dosage reminders, view schedules, and track your supply inventory.',
      badge: 'Health & Doses',
      Sticker: MedicationSticker,
    },
    'evening-reflection': {
      title: 'Evening Reflection & Wins',
      desc: 'Look back on the highlights of your day, sensory wins, and generate therapist summaries.',
      badge: 'Therapy & Daily Review',
      Sticker: EveningMoonSticker,
    },
    'cycle-tracker': {
      title: 'Cycle & Hormonal Rhythm',
      desc: 'Track your hormonal cycle and sensory sensitivity changes.',
      badge: 'Sensory Rhythm',
      Sticker: ConnectHeartSticker,
    },
    'mood-journal': {
      title: 'Mood & Trigger Journal',
      desc: 'Track triggers, reflections, and emotional patterns.',
      badge: 'Reflective Log',
      Sticker: WritingJournalSticker,
    },
    'spoon-budget': {
      title: 'Spoon Theory Stamina Budget',
      desc: 'Track daily physical and social energy spoons to pace yourself and prevent burnout.',
      badge: 'Energy Tracker',
      Sticker: isTurtleTheme ? TurtleBambooSpoonsSticker : SpoonSticker,
    },
  };

  const handleToggle = (id: MeCardId) => {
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

  // Drag-and-drop state & refs
  const [draggedCardId, setDraggedCardId] = useState<MeCardId | null>(null);
  const [dragOverCardId, setDragOverCardId] = useState<MeCardId | null>(null);
  const touchDragRef = useRef<{
    id: MeCardId;
    startX: number;
    startY: number;
    currentTargetId: MeCardId | null;
    isDragging: boolean;
  } | null>(null);
  const isDraggingRef = useRef(false);
  const justDroppedRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const executeCardReorder = (sourceId: MeCardId, targetId: MeCardId) => {
    const fromIdx = cardsConfig.findIndex((c) => c.id === sourceId);
    const toIdx = cardsConfig.findIndex((c) => c.id === targetId);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
    const updated = [...cardsConfig];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    onChange(updated);
    playChime('tap');
  };

  const handleDragStart = (e: React.DragEvent, id: MeCardId) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedCardId(id);
    isDraggingRef.current = true;
  };

  const handleDragOver = (e: React.DragEvent, id: MeCardId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedCardId && draggedCardId !== id) {
      setDragOverCardId(id);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const related = e.relatedTarget as HTMLElement | null;
    if (related && (e.currentTarget as HTMLElement).contains(related)) {
      return;
    }
    setDragOverCardId(null);
  };

  const handleDrop = (e: React.DragEvent, targetId: MeCardId) => {
    e.preventDefault();
    const sourceId = (e.dataTransfer.getData('text/plain') as MeCardId) || draggedCardId;
    if (sourceId && sourceId !== targetId) {
      executeCardReorder(sourceId, targetId);
    }
    setDraggedCardId(null);
    setDragOverCardId(null);
    justDroppedRef.current = true;
    setTimeout(() => {
      justDroppedRef.current = false;
      isDraggingRef.current = false;
    }, 120);
  };

  const handleDragEnd = () => {
    setDraggedCardId(null);
    setDragOverCardId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 120);
  };

  const handleTouchStart = (e: React.TouchEvent, id: MeCardId) => {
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
      setDraggedCardId(touchDragRef.current.id);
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
    const targetCard = el?.closest('[data-card-id]') as HTMLElement | null;
    const targetId = (targetCard?.dataset.cardId as MeCardId) || null;

    if (targetId && targetId !== touchDragRef.current.id) {
      setDragOverCardId(targetId);
      touchDragRef.current.currentTargetId = targetId;
    } else {
      setDragOverCardId(null);
      touchDragRef.current.currentTargetId = null;
    }
  };

  const handleTouchEnd = () => {
    if (!touchDragRef.current) return;
    const { id, currentTargetId, isDragging } = touchDragRef.current;
    if (isDragging && currentTargetId && currentTargetId !== id) {
      executeCardReorder(id, currentTargetId);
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
    touchDragRef.current = null;
    setDraggedCardId(null);
    setDragOverCardId(null);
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
    const minimalIds: MeCardId[] = ['about-me', 'feelings', 'medications', 'spoon-budget'];
    const updated = cardsConfig.map((c) => ({
      ...c,
      enabled: minimalIds.includes(c.id),
    }));
    onChange(updated);
    playChime('tap');
  };

  const handleSave = () => {
    try {
      localStorage.setItem('beeyou_me_customized', 'true');
      localStorage.setItem('beeyou_me_setup_completed', 'true');
    } catch {}
    onClose();
    playChime('complete');
  };

  const enabledCount = cardsConfig.filter((c) => c.enabled).length;

  return (
    <div
      className="fixed inset-0 z-[160] bg-black/40 backdrop-blur-xs flex items-center justify-center px-2.5 sm:px-5 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] animate-in fade-in duration-200"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="me-customizer-title"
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
              <h2 id="me-customizer-title" className="text-base sm:text-xl font-black text-[#2D241E] leading-tight">
                {t('What do you want on your Me & Wellbeing tab?')}
              </h2>
              <p className="text-[11px] sm:text-xs text-[#7A6C60] font-medium leading-snug mt-0.5">
                {t('Choose which cards appear in your Me & Wellbeing section. Turn them ON or OFF anytime.')}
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
              title={t('Turn all cards off for an empty section')}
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
              title={t('About Me ID, feelings, medications, and stamina budget')}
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

        {/* Reorderable Cards List */}
        <div ref={scrollContainerRef} className="p-3 sm:p-5 overflow-y-auto flex-1 space-y-2.5">
          {cardsConfig.map((card, index) => {
            const meta = cardMetaMap[card.id];
            if (!meta) return null;
            const Sticker = meta.Sticker;
            const isCurrentlyDragged = draggedCardId === card.id;
            const isDragTarget = dragOverCardId === card.id && draggedCardId !== card.id;

            return (
              <div
                key={card.id}
                data-card-id={card.id}
                draggable={true}
                onDragStart={(e) => handleDragStart(e, card.id)}
                onDragOver={(e) => handleDragOver(e, card.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, card.id)}
                onDragEnd={handleDragEnd}
                onClick={() => {
                  if (justDroppedRef.current || isDraggingRef.current) return;
                  handleToggle(card.id);
                }}
                className={`p-3 sm:p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none ${
                  isCurrentlyDragged
                    ? 'opacity-40 scale-[0.98] border-dashed border-amber-500 bg-amber-50/50 shadow-none'
                    : isDragTarget
                    ? 'ring-2 ring-amber-400 border-amber-500 bg-amber-100/70 scale-[1.01] shadow-md z-10'
                    : card.enabled
                    ? 'bg-[#FCF9F2] border-[#E0D8CB] shadow-[0_3px_8px_rgba(0,0,0,0.04),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)]'
                    : 'bg-[#F5EFE6]/60 border-[#E8DFC2] opacity-75 hover:opacity-90'
                }`}
              >
                {/* Left: Drag Handle, Sticker & Full Readable Info */}
                <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                  <div
                    onTouchStart={(e) => handleTouchStart(e, card.id)}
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
                      card.enabled ? 'bg-amber-100/80 border-amber-300' : 'bg-[#EAE2D5] border-[#D8CEBA]'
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
                          card.enabled
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-stone-200 text-stone-600 border-stone-300'
                        }`}
                      >
                        {card.enabled ? 'ON' : 'OFF'}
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
                        handleMove(index, 'up');
                      }}
                      disabled={index === 0}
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
                        handleMove(index, 'down');
                      }}
                      disabled={index === cardsConfig.length - 1}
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
                      handleToggle(card.id);
                    }}
                    className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl font-black text-xs sm:text-sm cursor-pointer flex items-center gap-2 border-2 transition-all shadow-xs active:scale-95 ${
                      card.enabled
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-emerald-200/50'
                        : 'bg-stone-200 hover:bg-stone-300 text-stone-700 border-stone-300'
                    }`}
                    aria-label={`${meta.title} is currently ${card.enabled ? 'ON' : 'OFF'}. Tap to turn ${card.enabled ? 'OFF' : 'ON'}.`}
                  >
                    <span
                      className={`w-8 h-4.5 rounded-full flex items-center p-0.5 transition-colors ${
                        card.enabled ? 'bg-emerald-700 justify-end' : 'bg-stone-400 justify-start'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs block" />
                    </span>
                    <span className="tracking-wide uppercase font-black text-xs sm:text-sm min-w-[28px] text-center">
                      {card.enabled ? 'ON' : 'OFF'}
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
              ? t('Me & Wellbeing section will start clean and empty')
              : `${enabledCount} ${t('card')}${enabledCount === 1 ? '' : 's'} ${t('will appear in your Me & Wellbeing section')}`}
          </p>
          <button
            type="button"
            onClick={handleSave}
            className="w-full sm:w-auto px-7 py-2.5 sm:py-3 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-sm sm:text-base shadow-[0_4px_14px_rgba(245,184,101,0.35),inset_0_1.5px_0.5px_rgba(255,255,255,0.8)] transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
          >
            <span>{t('Save My Choices')}</span>
            <Check className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
};
