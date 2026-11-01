import React, { useState, useEffect } from 'react';
import {
  WidgetConfig,
  WidgetSize,
  WidgetModuleType,
  AVAILABLE_MODULES,
  DEFAULT_AAC_TILES,
} from '../../types/widgets';
import { isTabletDevice } from '../../utils/deviceHelper';
import {
  getActiveWidget,
  saveWidget,
  createBlankWidget,
} from '../../services/widgetService';
import { WidgetCardRenderer } from './WidgetCardRenderer';
import {
  X,
  Check,
  Save,
  Sliders,
  RotateCcw,
} from 'lucide-react';
import { playChime } from '../../utils/audio';
import { useModalBackHandler } from '../../services/modalBackHandler';
import {
  ScheduleCalendarSticker,
  IdCardSticker,
  QuickPhrasesSticker,
  FidgetBubblesSticker,
  FavMusicSticker,
  BreathingCloudSticker,
  SpoonSticker,
  DecisionWheelSticker,
} from '../icons/JournalStickers';

interface WidgetStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WidgetStudioModal: React.FC<WidgetStudioModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [isTablet, setIsTablet] = useState<boolean>(() => isTabletDevice());
  const [selectedSize, setSelectedSize] = useState<WidgetSize>('medium');
  const [currentWidget, setCurrentWidget] = useState<WidgetConfig>(() => getActiveWidget('medium'));
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [showSavedToast, setShowSavedToast] = useState<boolean>(false);

  useModalBackHandler(isOpen, onClose);

  // Monitor device resize/orientation changes
  useEffect(() => {
    const handleResize = () => {
      setIsTablet(isTabletDevice());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // When on a phone, strictly constrain size to phone-supported footprints
  useEffect(() => {
    if (!isTablet && selectedSize === 'tablet_xl') {
      setSelectedSize('medium');
    }
  }, [isTablet, selectedSize]);

  // Sync widget when size changes
  useEffect(() => {
    const loaded = getActiveWidget(selectedSize);
    setCurrentWidget(loaded);
    setActiveSlotIndex(0);
  }, [selectedSize]);

  if (!isOpen) return null;

  const handleSizeChange = (newSize: WidgetSize) => {
    playChime('tap');
    setSelectedSize(newSize);
  };

  const handleSelectModuleForSlot = (moduleType: WidgetModuleType) => {
    playChime('tap');
    const newSlots = [...currentWidget.slots];
    if (activeSlotIndex >= 0 && activeSlotIndex < newSlots.length) {
      newSlots[activeSlotIndex] = {
        ...newSlots[activeSlotIndex],
        moduleType,
        aacTiles: moduleType === 'quick-aac' ? DEFAULT_AAC_TILES : undefined,
      };

      const updated = {
        ...currentWidget,
        slots: newSlots,
        updatedAt: new Date().toISOString(),
      };
      setCurrentWidget(updated);
    }
  };

  const handleReset = () => {
    playChime('tap');
    const fresh = createBlankWidget(selectedSize);
    setCurrentWidget(fresh);
    setActiveSlotIndex(0);
  };

  const handleSave = () => {
    playChime('celebration');
    saveWidget(currentWidget);
    setShowSavedToast(true);
    setTimeout(() => {
      setShowSavedToast(false);
    }, 2200);
  };

  const getModuleIcon = (type: WidgetModuleType) => {
    switch (type) {
      case 'quick-aac':
        return <QuickPhrasesSticker className="w-6 h-6 object-contain" />;
      case 'routine-pacer':
        return <ScheduleCalendarSticker className="w-6 h-6 object-contain" />;
      case 'first-then':
        return <DecisionWheelSticker className="w-6 h-6 object-contain" />;
      case 'digital-id':
        return <IdCardSticker className="w-6 h-6 object-contain" />;
      case 'soundscape':
        return <FavMusicSticker className="w-6 h-6 object-contain" />;
      case 'calm-meter':
        return <BreathingCloudSticker className="w-6 h-6 object-contain" />;
      case 'spoon-budget':
        return <SpoonSticker className="w-6 h-6 object-contain" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="widget-studio-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl lg:max-w-5xl max-h-[94vh] sm:max-h-[90vh] bg-[#FAF7EE] dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#E8E2D2] dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab Handle for Mobile Bottom Sheet */}
        <div className="w-full flex items-center justify-center pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-slate-700" />
        </div>

        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#E8E2D2] dark:border-slate-800 flex items-center justify-between gap-3 bg-[#FAF7EE]/90 dark:bg-slate-900/90 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/30 flex items-center justify-center shrink-0 p-1.5 shadow-2xs">
              <DecisionWheelSticker className="w-7 h-7 object-contain" />
            </div>
            <div className="min-w-0">
              <h2 id="widget-studio-title" className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                Widget Studio & Customizer
              </h2>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                Build multi-module widgets for your phone and tablet home screen
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Reset to Defaults"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {/* Size Selector Segmented Controls */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Choose Widget Footprint
              </label>
              <span className="text-[10px] font-bold text-slate-500 bg-stone-200/70 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-stone-300/60 dark:border-slate-700">
                {isTablet ? 'Tablet Layout' : 'Phone Layout'}
              </span>
            </div>
            <div className={`grid ${isTablet ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-2`}>
              {(isTablet
                ? [
                    { id: 'small', label: 'Small 2×2', desc: 'Single Module' },
                    { id: 'medium', label: 'Medium 4×2', desc: 'Dual Split' },
                    { id: 'large', label: 'Large 4×4', desc: '4-Quadrant Hub' },
                    { id: 'tablet_xl', label: 'Tablet XL', desc: 'Command Bar' },
                  ]
                : [
                    { id: 'small', label: 'Small 2×2', desc: 'Single Module' },
                    { id: 'medium', label: 'Medium 4×2', desc: 'Dual Split' },
                    { id: 'large', label: 'Large 4×4', desc: '4-Quadrant Hub' },
                  ]
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSizeChange(s.id as WidgetSize)}
                  className={`p-2 sm:p-2.5 rounded-2xl border-2 text-center flex flex-col items-center justify-center transition-all cursor-pointer ${
                    selectedSize === s.id
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 ring-2 ring-amber-400/40 shadow-xs'
                      : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-amber-300'
                  }`}
                >
                  <span className="text-xs font-black">{s.label}</span>
                  <span className="text-[10px] text-slate-500 font-bold">{s.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Interactive Preview Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-amber-500" />
                <span>Live Interactive Preview</span>
              </span>
              <span className="text-[11px] text-slate-500 font-semibold">
                Tap a slot below to swap its module
              </span>
            </div>

            <div className="w-full flex items-center justify-center p-3 sm:p-5 rounded-3xl bg-[#F4EFE6] dark:bg-slate-950/60 border border-[#E0D8C5] dark:border-slate-800 overflow-x-auto shadow-inner">
              <WidgetCardRenderer
                widget={currentWidget}
                activeSlotIndex={activeSlotIndex}
                onSlotClick={(idx) => {
                  playChime('tap');
                  setActiveSlotIndex(idx);
                }}
              />
            </div>
          </div>

          {/* Slot Swapper: Module Library Drawer */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Assign Module to Slot {activeSlotIndex + 1}
              </label>
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                Slot {activeSlotIndex + 1} of {currentWidget.slots.length} Active
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {(Object.keys(AVAILABLE_MODULES) as WidgetModuleType[]).map((type) => {
                const meta = AVAILABLE_MODULES[type];
                const isCurrent = currentWidget.slots[activeSlotIndex]?.moduleType === type;

                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleSelectModuleForSlot(type)}
                    className={`p-2.5 rounded-2xl border-2 text-center flex flex-col items-center justify-between transition-all cursor-pointer relative ${
                      isCurrent
                        ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/40 ring-2 ring-amber-400/40 shadow-xs'
                        : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-amber-300'
                    }`}
                  >
                    {isCurrent && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-3" />
                      </div>
                    )}
                    <div className="w-8 h-8 rounded-xl bg-stone-100 dark:bg-slate-700/60 flex items-center justify-center mb-1">
                      {getModuleIcon(type)}
                    </div>
                    <span className="text-xs font-black text-slate-900 dark:text-white leading-tight">
                      {meta.name}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold mt-0.5">
                      {meta.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#E8E2D2] dark:border-slate-800 bg-[#FAF7EE]/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">
            {showSavedToast ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-black">
                <Check className="w-4 h-4 stroke-3" />
                <span>Widget Configuration Saved!</span>
              </span>
            ) : (
              <span>Saves to device home screen & in-app hub</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-stone-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Widget</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
