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
      className="fixed inset-0 z-[160] bg-black/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="bg-[#FAF7F2] rounded-3xl max-w-2xl w-full h-[95dvh] sm:h-auto sm:max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden border-2 border-[#E0D8CB]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Clean Header */}
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 bg-[#FCF9F2] border-b border-[#E0D8CB] shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <span className="w-8 h-8 sm:w-9 sm:h-9 bg-[#F5EFE6] rounded-xl border border-[#E0D8CB] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[#5D5045]" />
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm sm:text-base font-black text-[#2D241E] leading-tight">
                Dashboard Tools
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-black bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                {visibleWidgets.filter((w) => w.enabled).length} of {visibleWidgets.length} Active
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl bg-[#FCF9F2] hover:bg-white text-[#6B5E52] hover:text-[#2D241E] transition cursor-pointer border border-[#E0D8CB] shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Filter & Presets Toolbar (Single Cohesive Strip) */}
        <div className="flex items-center gap-1.5 px-3 sm:px-5 py-1.5 sm:py-2 border-b border-[#E0D8CB] bg-[#FCF9F2] overflow-x-auto no-scrollbar shrink-0">
          {/* Quick Presets */}
          <div className="flex items-center gap-1 shrink-0 pr-2 border-r border-[#E0D8CB]">
            <button
              type="button"
              onClick={handleEnableAll}
              className="px-2 py-1 rounded-lg bg-[#F5EFE6] hover:bg-white text-[#5D5045] font-black text-[10px] sm:text-[11px] border border-[#E0D8CB] transition cursor-pointer active:scale-95 whitespace-nowrap"
              title="Turn all tools on"
            >
              All ON
            </button>
            <button
              type="button"
              onClick={handleDisableAll}
              className="px-2 py-1 rounded-lg bg-[#F5EFE6] hover:bg-white text-[#7A6C60] font-black text-[10px] sm:text-[11px] border border-[#E0D8CB] transition cursor-pointer active:scale-95 whitespace-nowrap"
              title="Turn all tools off"
            >
              All OFF
            </button>
            <button
              type="button"
              onClick={() => {
                resetDashboardWidgets();
                playChime('clear');
              }}
              className="px-2 py-1 rounded-lg bg-[#F5EFE6] hover:bg-white text-[#7A6C60] font-black text-[10px] sm:text-[11px] border border-[#E0D8CB] transition cursor-pointer flex items-center gap-1 active:scale-95 whitespace-nowrap"
              title="Reset to default"
            >
              <RotateCcw className="w-3 h-3 text-[#8C7E72]" />
              <span>Reset</span>
            </button>
          </div>

          {/* Category Pills (Clean Typography, Zero Emojis) */}
          {[
            { id: 'all' as const, label: 'All Tools' },
            { id: 'core' as const, label: 'Core & Schedule' },
            { id: 'sensory' as const, label: 'Sensory' },
            { id: 'wellness' as const, label: 'Health & Energy' },
            { id: 'support' as const, label: 'Support' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeCategory === cat.id
                  ? 'bg-[#F5B865] text-[#4A2F0F] border border-[#E2A44E] shadow-2xs'
                  : 'bg-[#F5EFE6] hover:bg-white text-[#6B5E52] border border-[#E0D8CB]'
              }`}
            >
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Expanded Choices List (Maximized Vertical Space) */}
        <div className="p-2.5 sm:p-4 overflow-y-auto flex-1 space-y-2">
          {/* Informational Welcome Banner - Scrolls inside list instead of stealing fixed space */}
          <div className="bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 rounded-xl p-2.5 flex items-center gap-2 shadow-2xs">
            <span className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-emerald-950 dark:text-emerald-100 leading-tight">
                Daily Welcome Greeting is Always Active
              </div>
              <div className="text-[10px] sm:text-[11px] text-emerald-800 dark:text-emerald-300 font-medium truncate">
                Mascot companion and greeting banner stay at the top of your dashboard.
              </div>
            </div>
          </div>

          {filteredWidgets.map((widget) => {
            const actualIndex = dashboardWidgets.findIndex((w) => w.id === widget.id);
            return (
              <div
                key={widget.id}
                data-widget-id={widget.id}
                onClick={() => handleToggle(widget.id)}
                className={`p-2.5 sm:p-3 rounded-2xl border-2 transition-all flex items-center justify-between gap-2.5 sm:gap-3 cursor-pointer select-none active:scale-[0.99] ${
                  widget.enabled
                    ? 'bg-white border-amber-300 dark:border-amber-600 shadow-xs'
                    : 'bg-[#F5EFE6]/70 border-[#E8DFC2] hover:bg-white/80 opacity-80 hover:opacity-100'
                }`}
              >
                {/* Left: Sticker Icon */}
                <div className={`w-10 h-10 p-1 rounded-xl shrink-0 flex items-center justify-center border transition-colors ${
                  widget.enabled ? 'bg-amber-100/90 border-amber-300' : 'bg-[#EAE2D5] border-[#D8CEBA]'
                }`}>
                  <RoutineStickerIcon emoji={widget.emoji} title={widget.title} className="w-7 h-7 object-contain drop-shadow-2xs" />
                </div>

                {/* Center: Title & Description */}
                <div className="min-w-0 flex-1">
                  <h4 className="font-black text-xs sm:text-sm text-[#2D241E] leading-snug line-clamp-1 sm:line-clamp-2">
                    {widget.title}
                  </h4>
                  <p className="text-[11px] sm:text-xs text-[#7A6C60] font-medium line-clamp-1 mt-0.5">
                    {widget.description}
                  </p>
                </div>

                {/* Right: Reorder Controls & Prominent Toggle */}
                <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleMove(actualIndex, 'up')}
                      disabled={actualIndex === 0}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F5EFE6] hover:bg-white text-[#6B5E52] hover:text-[#2D241E] disabled:opacity-25 border border-[#E0D8CB] flex items-center justify-center cursor-pointer transition active:scale-95"
                      title="Move up"
                      aria-label="Move up"
                    >
                      <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(actualIndex, 'down')}
                      disabled={actualIndex === dashboardWidgets.length - 1}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F5EFE6] hover:bg-white text-[#6B5E52] hover:text-[#2D241E] disabled:opacity-25 border border-[#E0D8CB] flex items-center justify-center cursor-pointer transition active:scale-95"
                      title="Move down"
                      aria-label="Move down"
                    >
                      <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  </div>

                  {/* Toggle Pill */}
                  <button
                    type="button"
                    onClick={() => handleToggle(widget.id)}
                    className={`h-8 px-2.5 sm:px-3 rounded-xl font-black text-xs flex items-center gap-1.5 border transition-all cursor-pointer shadow-2xs active:scale-95 ${
                      widget.enabled
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600'
                        : 'bg-stone-200 hover:bg-stone-300 text-stone-700 border-stone-300'
                    }`}
                    aria-label={`${widget.title} is currently ${widget.enabled ? 'ON' : 'OFF'}. Tap to toggle.`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                      widget.enabled ? 'bg-white text-emerald-600' : 'bg-stone-400 text-white'
                    }`}>
                      {widget.enabled ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                    </span>
                    <span className="uppercase text-[11px] sm:text-xs min-w-[24px] text-center">
                      {widget.enabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* Widget Studio Link at Bottom of List */}
          <div className="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xs mt-2">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
              <span className="text-xs font-bold text-amber-950 dark:text-amber-100 truncate">
                Design 1-tap widgets for phone or tablet home screen
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowDashboardCustomizer(false);
                setShowWidgetStudioModal(true);
                playChime('tap');
              }}
              className="text-xs font-black text-amber-900 dark:text-amber-100 px-2.5 py-1 rounded-xl bg-amber-200/80 hover:bg-amber-200 border border-amber-300 dark:border-amber-600 shrink-0 flex items-center gap-1 cursor-pointer transition active:scale-95"
            >
              <span>Widget Studio</span>
              <ArrowRight className="w-3 h-3 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Compact Pinned Footer */}
        <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 bg-[#FCF9F2] border-t border-[#E0D8CB] flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-[#7A6C60] font-medium truncate">
            {visibleWidgets.filter((w) => w.enabled).length === 0
              ? 'Dashboard starts clean & empty'
              : `${visibleWidgets.filter((w) => w.enabled).length} tools active on dashboard`}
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
            className="px-5 sm:px-6 py-2 rounded-xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border border-[#E2A44E] font-black text-xs sm:text-sm shadow-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0"
          >
            <span>Save Dashboard</span>
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
};
