import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  X, 
  ChevronUp, 
  ChevronDown, 
  Check, 
  RotateCcw, 
  SlidersHorizontal,
  Eye,
  EyeOff,
  Smartphone,
  ArrowRight,
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { DashboardWidgetId, EnabledFeatures } from '../types';
import { isWidgetAvailable, MINIMAL_WIDGETS, WIDGET_FEATURE_GATE } from '../data/navigation';
import { DEFAULT_SPOTLIGHT_ADVENTURE } from '../data/defaultData';
import {
  RoutineStickerIcon,
  ScheduleCalendarSticker,
  FidgetBubblesSticker,
  SpoonSticker,
  IdCardSticker,
} from './icons/JournalStickers';

export const DashboardCustomizerModal: React.FC = () => {
  const {
    showDashboardCustomizer,
    setShowDashboardCustomizer,
    setShowWidgetStudioModal,
    dashboardWidgets,
    toggleDashboardWidget,
    reorderDashboardWidgets,
    resetDashboardWidgets,
    setDashboardWidgets,
    enabledFeatures,
    updateEnabledFeatures,
    routines,
    addRoutine,
    adventures,
    addAdventure,
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<'all' | 'core' | 'sensory' | 'wellness' | 'support'>('all');

  if (!showDashboardCustomizer) return null;

  const handleToggle = (id: DashboardWidgetId) => {
    toggleDashboardWidget(id);
    const gate = WIDGET_FEATURE_GATE[id];
    if (gate && updateEnabledFeatures) {
      const widget = dashboardWidgets.find((w) => w.id === id);
      if (widget && !widget.enabled) {
        updateEnabledFeatures({ [gate]: true });
      }
    }

    // If enabling Visual Schedule & Routine and user has no routines yet,
    // automatically seed a starter morning routine so the dashboard is immediately ready!
    if (id === 'routine_schedule') {
      const widget = dashboardWidgets.find((w) => w.id === id);
      const willBeEnabled = widget ? !widget.enabled : true;
      if (willBeEnabled && (!routines || routines.length === 0) && addRoutine) {
        addRoutine({
          title: 'Morning Routine',
          category: 'morning',
          emoji: '🌅',
          time: '7:00 AM – 8:30 AM',
          assignedDays: [0, 1, 2, 3, 4, 5, 6],
          firstThen: {
            first: 'Brush Teeth',
            firstEmoji: 'toothbrush',
            then: 'Play Time',
            thenEmoji: 'bubbles',
            completedFirst: false,
            completedThen: false,
          },
          steps: [
            {
              id: `step-${Date.now()}-1`,
              title: 'Brush Teeth',
              instruction: 'Brush teeth for 2 minutes with gentle circles.',
              durationMin: 2,
              completed: false,
              emoji: 'toothbrush',
            },
            {
              id: `step-${Date.now()}-2`,
              title: 'Wash Face & Hands',
              instruction: 'Warm water and soft towel.',
              durationMin: 2,
              completed: false,
              emoji: 'wash_hands',
            },
            {
              id: `step-${Date.now()}-3`,
              title: 'Get Dressed',
              instruction: 'Put on comfortable clothes and socks.',
              durationMin: 5,
              completed: false,
              emoji: 'sneakers',
            },
            {
              id: `step-${Date.now()}-4`,
              title: 'Eat Breakfast',
              instruction: 'Fuel up with your favorite morning food.',
              durationMin: 15,
              completed: false,
              emoji: 'toast',
            },
          ],
        });
      }
    }

    // If enabling Today's Adventure Spotlight and user has no adventures yet,
    // automatically seed the starter adventure so it's immediately ready!
    if (id === 'adventure_spotlight') {
      const widget = dashboardWidgets.find((w) => w.id === id);
      const willBeEnabled = widget ? !widget.enabled : true;
      if (willBeEnabled && (!adventures || adventures.length === 0) && addAdventure) {
        addAdventure(DEFAULT_SPOTLIGHT_ADVENTURE);
      }
    }

    playChime('tap');
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= dashboardWidgets.length) return;
    reorderDashboardWidgets(index, targetIndex);
    playChime('tap');
  };

  const visibleWidgets = dashboardWidgets.filter((w) => w.id !== 'mascot_companion');
  const hiddenByFeatures = 0;

  const handleEnableAll = () => {
    setDashboardWidgets(dashboardWidgets.map((w) => ({ ...w, enabled: true })));
    if (updateEnabledFeatures) {
      const featureUpdates: Partial<EnabledFeatures> = {};
      dashboardWidgets.forEach((w) => {
        const gate = WIDGET_FEATURE_GATE[w.id];
        if (gate) featureUpdates[gate] = true;
      });
      updateEnabledFeatures(featureUpdates);
    }
    if ((!adventures || adventures.length === 0) && addAdventure) {
      addAdventure(DEFAULT_SPOTLIGHT_ADVENTURE);
    }
    if ((!routines || routines.length === 0) && addRoutine) {
      addRoutine({
        title: 'Morning Routine',
        category: 'morning',
        emoji: '🌅',
        time: '7:00 AM – 8:30 AM',
        assignedDays: [0, 1, 2, 3, 4, 5, 6],
        firstThen: {
          first: 'Brush Teeth',
          firstEmoji: 'toothbrush',
          then: 'Play Time',
          thenEmoji: 'bubbles',
          completedFirst: false,
          completedThen: false,
        },
        steps: [
          {
            id: `step-${Date.now()}-1`,
            title: 'Brush Teeth',
            instruction: 'Brush teeth for 2 minutes with gentle circles.',
            durationMin: 2,
            completed: false,
            emoji: 'toothbrush',
          },
          {
            id: `step-${Date.now()}-2`,
            title: 'Wash Face & Hands',
            instruction: 'Warm water and soft towel.',
            durationMin: 2,
            completed: false,
            emoji: 'wash_hands',
          },
          {
            id: `step-${Date.now()}-3`,
            title: 'Get Dressed',
            instruction: 'Put on comfortable clothes and socks.',
            durationMin: 5,
            completed: false,
            emoji: 'sneakers',
          },
          {
            id: `step-${Date.now()}-4`,
            title: 'Eat Breakfast',
            instruction: 'Fuel up with your favorite morning food.',
            durationMin: 15,
            completed: false,
            emoji: 'toast',
          },
        ],
      });
    }
    playChime('star');
  };

  const handleDisableAll = () => {
    setDashboardWidgets(dashboardWidgets.map((w) => ({ ...w, enabled: false })));
    playChime('clear');
  };

  const handleMinimalMode = () => {
    setDashboardWidgets(
      dashboardWidgets.map((w) => ({
        ...w,
        enabled: MINIMAL_WIDGETS.includes(w.id),
      }))
    );
    playChime('tap');
  };

  const handleClose = () => {
    try {
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    } catch {}
    setShowDashboardCustomizer(false);
  };

  const filteredWidgets = activeCategory === 'all'
    ? visibleWidgets
    : visibleWidgets.filter((w) => w.category === activeCategory);

  return (
    <div
      className="fixed inset-0 z-[160] bg-black/40 backdrop-blur-xs flex items-center justify-center px-2.5 sm:px-5 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="bg-[#FAF7F2] rounded-3xl max-w-xl w-full max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-1.5rem)] flex flex-col shadow-2xl overflow-hidden border-2 border-[#E0D8CB]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-5 py-3 sm:py-4 bg-[#FCF9F2] border-b-2 border-[#E0D8CB] shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="w-9 h-9 sm:w-11 sm:h-11 bg-[#F5EFE6] rounded-2xl border border-[#E0D8CB] shadow-[inset_0_1px_3px_rgba(0,0,0,0.06)] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5 sm:w-6 sm:h-6 text-[#5D5045]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-black text-[#2D241E] leading-tight">
                What do you want on your home dashboard?
              </h2>
              <p className="text-[11px] sm:text-xs text-[#7A6C60] font-medium leading-snug mt-0.5">
                Choose which tools appear on your home screen. Turn them ON or OFF anytime.
              </p>
            </div>
          </div>
          <button
            type="button"
            data-compact="true"
            onClick={handleClose}
            className="p-2 rounded-xl bg-[#FCF9F2] hover:bg-white text-[#6B5E52] hover:text-[#2D241E] transition-all cursor-pointer border border-[#E0D8CB] shadow-[0_2px_4px_rgba(0,0,0,0.03)] shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick presets and active count bar */}
        <div className="px-3.5 sm:px-5 py-2 sm:py-2.5 bg-[#EFE9DF] border-b border-[#E0D8CB] shadow-[inset_0_2px_4px_rgba(0,0,0,0.04)] flex items-center justify-between flex-wrap gap-2 text-xs shrink-0">
          <span className="font-bold text-[#6B5E52]">
            Showing: <strong className="text-[#A76318]">{visibleWidgets.filter((w) => w.enabled).length}</strong> of {visibleWidgets.length} choices ON
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              data-compact="true"
              onClick={handleDisableAll}
              className="px-2.5 sm:px-3 min-h-[32px] sm:min-h-[36px] rounded-xl bg-[#FCF9F2] border border-[#E0D8CB] hover:bg-white text-[#7A6C60] font-black transition-all cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)]"
              title="Turn all widgets off for an empty dashboard"
            >
              Turn All OFF
            </button>
            <button
              type="button"
              data-compact="true"
              onClick={handleEnableAll}
              className="px-2.5 sm:px-3 min-h-[32px] sm:min-h-[36px] rounded-xl bg-[#FCF9F2] border border-[#E0D8CB] hover:bg-white text-[#5D5045] font-black transition-all cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)]"
            >
              Turn All ON
            </button>
            <button
              type="button"
              data-compact="true"
              onClick={handleMinimalMode}
              className="px-2.5 sm:px-3 min-h-[32px] sm:min-h-[36px] rounded-xl bg-[#FCF9F2] border border-[#E0D8CB] hover:bg-white text-[#5D5045] font-black transition-all cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)]"
              title="Just routine schedule and quick AAC communication"
            >
              Minimal
            </button>
            <button
              type="button"
              data-compact="true"
              onClick={() => {
                resetDashboardWidgets();
                playChime('clear');
              }}
              className="px-2.5 py-1 min-h-[32px] sm:min-h-[36px] rounded-xl bg-[#FCF9F2] border border-[#E0D8CB] hover:bg-white text-[#7A6C60] font-black transition-all cursor-pointer flex items-center gap-1 shadow-[0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0.5px_rgba(255,255,255,0.9)]"
              title="Reset dashboard to empty starting state"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8C7E72]" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-1.5 px-3 sm:px-5 py-2 sm:py-2.5 border-b border-[#E0D8CB] bg-[#FCF9F2] shrink-0">
          {[
            { id: 'all' as const, label: 'All', Icon: null },
            { id: 'core' as const, label: 'Core & Schedule', Icon: ScheduleCalendarSticker },
            { id: 'sensory' as const, label: 'Sensory', Icon: FidgetBubblesSticker },
            { id: 'wellness' as const, label: 'Health & Energy', Icon: SpoonSticker },
            { id: 'support' as const, label: 'Support', Icon: IdCardSticker },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              data-compact="true"
              onClick={() => {
                setActiveCategory(cat.id);
                playChime('tap');
              }}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-[11px] sm:text-xs flex items-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                activeCategory === cat.id
                  ? 'bg-[#F5B865] text-[#4A2F0F] border border-[#E2A44E] shadow-[0_2px_6px_rgba(0,0,0,0.05),inset_0_1px_0.5px_rgba(255,255,255,0.8)]'
                  : 'bg-[#F5EFE6] hover:bg-white text-[#6B5E52] border border-[#E0D8CB]'
              }`}
            >
              {cat.Icon ? <cat.Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain inline-block shrink-0" /> : null}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Daily Welcome Greeting Always-On Indicator Banner */}
        <div className="px-3 sm:px-5 pt-2.5 pb-0.5 shrink-0">
          <div className="bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 rounded-2xl p-2.5 flex items-center gap-2.5 shadow-2xs">
            <span className="w-7 h-7 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Check className="w-4 h-4 stroke-[3]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-emerald-950 dark:text-emerald-100 leading-tight">
                Daily Welcome Greeting is Always ON
              </div>
              <div className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium leading-snug">
                Your mascot companion greeting and name banner are always active at the top of your dashboard.
              </div>
            </div>
          </div>
        </div>

        {/* Device Widgets Banner Link */}
        <div className="px-3 sm:px-5 pt-2.5 pb-0.5 shrink-0">
          <div className="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-2xl p-2.5 flex items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
              <span className="text-xs font-bold text-amber-950 dark:text-amber-100 truncate">
                Design 1-tap widgets for your phone or tablet home screen
              </span>
            </div>
            <button
              type="button"
              data-compact="true"
              onClick={() => {
                setShowDashboardCustomizer(false);
                setShowWidgetStudioModal(true);
                playChime('tap');
              }}
              className="text-xs font-black text-amber-800 dark:text-amber-200 hover:text-amber-950 dark:hover:text-amber-100 px-2.5 py-1 rounded-xl bg-amber-200/70 hover:bg-amber-200 border border-amber-300 dark:border-amber-600 shrink-0 flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            >
              <span>Widget Studio</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </div>
        <div className="p-3 sm:p-5 overflow-y-auto flex-1 space-y-2.5">
          {hiddenByFeatures > 0 && (
            <p className="text-xs text-[#7A6C60] bg-[#F5EFE6] border border-[#E0D8CB] rounded-2xl p-3 font-semibold">
              {hiddenByFeatures} widget{hiddenByFeatures === 1 ? ' is' : 's are'} hidden because that part of BeeYou is turned off.
              You can turn it back on in More &gt; Accessibility &amp; features.
            </p>
          )}
          {filteredWidgets.map((widget) => {
            const actualIndex = dashboardWidgets.findIndex((w) => w.id === widget.id);
            return (
              <div
                key={widget.id}
                data-widget-id={widget.id}
                onClick={() => handleToggle(widget.id)}
                className={`p-3 sm:p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none ${
                  widget.enabled
                    ? 'bg-[#FCF9F2] border-[#E0D8CB] shadow-[0_3px_8px_rgba(0,0,0,0.04),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)]'
                    : 'bg-[#F5EFE6]/60 border-[#E8DFC2] opacity-75 hover:opacity-90'
                }`}
              >
                {/* Left: Sticker & Full Readable Title/Description */}
                <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                  <div className={`w-11 h-11 p-1.5 rounded-2xl shrink-0 flex items-center justify-center border transition-colors ${
                    widget.enabled ? 'bg-amber-100/80 border-amber-300' : 'bg-[#EAE2D5] border-[#D8CEBA]'
                  }`}>
                    <RoutineStickerIcon emoji={widget.emoji} title={widget.title} className="w-8 h-8 object-contain drop-shadow-2xs" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-black text-sm sm:text-base text-[#2D241E] leading-snug">
                        {widget.title}
                      </h4>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider border ${
                        widget.enabled
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-stone-200 text-stone-600 border-stone-300'
                      }`}>
                        {widget.enabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A6C60] font-semibold leading-snug mt-0.5">
                      {widget.description}
                    </p>
                  </div>
                </div>

                {/* Right: Reorder arrows & Prominent ON / OFF Toggle Switch */}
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
                      title="Move up on dashboard"
                    >
                      <ChevronUp className="w-4 h-4" />
                      <span className="sm:hidden text-[10px]">Up</span>
                    </button>
                    <button
                      type="button"
                      data-compact="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMove(actualIndex, 'down');
                      }}
                      disabled={actualIndex === dashboardWidgets.length - 1}
                      className="px-2 py-1 sm:p-1.5 rounded-xl bg-[#F5EFE6] hover:bg-white text-[#6B5E52] hover:text-[#2D241E] disabled:opacity-25 border border-[#E0D8CB] flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                      title="Move down on dashboard"
                    >
                      <ChevronDown className="w-4 h-4" />
                      <span className="sm:hidden text-[10px]">Down</span>
                    </button>
                  </div>

                  {/* Prominent ON / OFF Toggle Switch Button */}
                  <button
                    type="button"
                    data-compact="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(widget.id);
                    }}
                    className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl font-black text-xs sm:text-sm cursor-pointer flex items-center gap-2 border-2 transition-all shadow-xs active:scale-95 ${
                      widget.enabled
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-emerald-200/50'
                        : 'bg-stone-200 hover:bg-stone-300 text-stone-700 border-stone-300'
                    }`}
                    aria-label={`${widget.title} is currently ${widget.enabled ? 'ON' : 'OFF'}. Tap to turn ${widget.enabled ? 'OFF' : 'ON'}.`}
                  >
                    <span className={`w-8 h-4.5 rounded-full flex items-center p-0.5 transition-colors ${
                      widget.enabled ? 'bg-emerald-700 justify-end' : 'bg-stone-400 justify-start'
                    }`}>
                      <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs block" />
                    </span>
                    <span className="tracking-wide uppercase font-black text-xs sm:text-sm min-w-[28px] text-center">
                      {widget.enabled ? 'ON' : 'OFF'}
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
            {visibleWidgets.filter((w) => w.enabled).length === 0
              ? 'Dashboard will start clean and empty'
              : `${visibleWidgets.filter((w) => w.enabled).length} tool${visibleWidgets.filter((w) => w.enabled).length === 1 ? '' : 's'} will show on your home screen`}
          </p>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
              } catch {}
              setShowDashboardCustomizer(false);
              playChime('complete');
            }}
            className="w-full sm:w-auto px-7 py-2.5 sm:py-3 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-sm sm:text-base shadow-[0_4px_14px_rgba(245,184,101,0.35),inset_0_1.5px_0.5px_rgba(255,255,255,0.8)] transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
          >
            <span>Save My Dashboard</span>
            <Check className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
};
