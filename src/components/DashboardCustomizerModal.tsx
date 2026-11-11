import React, { useState, useMemo, useRef } from 'react';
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
  Search,
  Layers,
  Sliders,
  GripVertical,
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { DashboardWidgetId, EnabledFeatures } from '../types';
import { isWidgetAvailable, MINIMAL_WIDGETS, WIDGET_FEATURE_GATE } from '../data/navigation';
import { DEFAULT_SPOTLIGHT_ADVENTURE } from '../data/defaultData';
import {
  RoutineStickerIcon,
} from './icons/JournalStickers';

interface DashboardPreset {
  id: string;
  name: string;
  badge: string;
  badgeClass: string;
  desc: string;
  widgetIds: DashboardWidgetId[];
  featureGates?: Partial<EnabledFeatures>;
}

const CURATED_PRESETS: DashboardPreset[] = [
  {
    id: 'sensory_calm',
    name: 'Sensory Calm',
    badge: 'Sensory & Focus',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800',
    desc: 'Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.',
    widgetIds: ['soundscape', 'fidget_toys', 'five_point_scale', 'mood_journal'],
    featureGates: { sensoryBreathingPacer: true, moodJournal: true },
  },
  {
    id: 'school_routine',
    name: 'School & Routine',
    badge: 'Daily Structure',
    badgeClass: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800',
    desc: 'Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.',
    widgetIds: ['routine_schedule', 'pie_timer', 'adventure_spotlight', 'quick_aac'],
    featureGates: { firstThenSchedules: true, visualCountdownTimer: true, socialStories: true, aacCommunication: true },
  },
  {
    id: 'communication_first',
    name: 'Communication First',
    badge: 'Non-Verbal & AAC',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
    desc: 'Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.',
    widgetIds: ['quick_aac', 'caregiver_communication', 'communication_passport', 'mood_journal'],
    featureGates: { aacCommunication: true, moodJournal: true, emergencyAlertSOS: true },
  },
  {
    id: 'focus_energy',
    name: 'Focus & Energy',
    badge: 'Executive Function',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
    desc: 'Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.',
    widgetIds: ['spoon_budget', 'decision_wheel', 'routine_schedule', 'pie_timer'],
    featureGates: { firstThenSchedules: true, visualCountdownTimer: true, sensoryBreathingPacer: true },
  },
  {
    id: 'minimal_3',
    name: 'Essential 3',
    badge: 'Low Stimulation',
    badgeClass: 'bg-stone-200 text-stone-800 border-stone-300 dark:bg-stone-800 dark:text-stone-200 dark:border-stone-700',
    desc: 'Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.',
    widgetIds: ['routine_schedule', 'soundscape', 'mood_journal'],
    featureGates: { firstThenSchedules: true, sensoryBreathingPacer: true, moodJournal: true },
  },
];

const CATEGORY_META: Record<string, { label: string; badgeClass: string }> = {
  core: {
    label: 'Core',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  },
  sensory: {
    label: 'Sensory',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
  },
  wellness: {
    label: 'Health',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  support: {
    label: 'Support',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
};

const WIDGET_SEARCH_KEYWORDS: Record<DashboardWidgetId, string[]> = {
  routine_schedule: ['routine', 'schedule', 'calendar', 'morning', 'bedtime', 'first then', 'tasks', 'checklist', 'plan'],
  quick_aac: ['aac', 'talk', 'speak', 'speech', 'phrases', 'words', 'voice', 'nonverbal', 'communication'],
  five_point_scale: ['scale', 'thermometer', 'emotions', 'feelings', 'calm', 'meltdown', 'anger', 'regulation', 'sensory'],
  spoon_budget: ['spoon', 'energy', 'stamina', 'tired', 'fatigue', 'battery', 'capacity', 'burnout', 'pacing'],
  pie_timer: ['timer', 'clock', 'countdown', 'time', 'pie', 'visual timer', 'time timer', 'seconds', 'minutes'],
  decision_wheel: ['wheel', 'spin', 'choice', 'decision', 'paralysis', 'pick', 'random', 'help me decide'],
  fidget_toys: ['fidget', 'bubble', 'pop', 'sand', 'ripples', 'marble', 'haptics', 'sensory', 'tactile', 'stim'],
  medication_tracker: ['medication', 'meds', 'pills', 'reminders', 'dose', 'health', 'prescriptions'],
  mood_journal: ['mood', 'journal', 'feelings', 'diary', 'emotions', 'reflection', 'triggers', 'body log'],
  communication_passport: ['passport', 'doctor', 'dentist', 'teacher', 'school', 'summary', 'print', 'support', 'emergency'],
  adventure_spotlight: ['adventure', 'social story', 'trip', 'practice', 'preparation', 'outing', 'skills'],
  soundscape: ['soundscape', 'sound', 'noise', 'audio', 'rain', 'waves', 'ocean', 'stream', 'brown noise', 'calm', 'sleep', 'relax'],
  mascot_companion: ['mascot', 'greeting', 'companion', 'welcome'],
  caregiver_communication: ['caregiver', 'support', 'hub', 'help', 'sos', 'chat', 'message', 'alert', 'contact', 'family', 'call'],
  device_widgets: ['device', 'widgets', 'studio', 'home screen', 'customize', 'layout', 'tiles', 'edit device', 'phone', 'tablet'],
};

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
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'customize' | 'preview'>('customize');
  const [showPresetsTray, setShowPresetsTray] = useState(false);

  // Drag-and-drop state & refs
  const [draggedWidgetId, setDraggedWidgetId] = useState<DashboardWidgetId | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState<DashboardWidgetId | null>(null);
  const touchDragRef = useRef<{
    id: DashboardWidgetId;
    startX: number;
    startY: number;
    currentTargetId: DashboardWidgetId | null;
    isDragging: boolean;
  } | null>(null);
  const isDraggingRef = useRef(false);
  const justDroppedRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  if (!showDashboardCustomizer) return null;

  const executeWidgetReorder = (sourceId: DashboardWidgetId, targetId: DashboardWidgetId) => {
    if (sourceId === targetId) return;
    const fromIndex = dashboardWidgets.findIndex((w) => w.id === sourceId);
    const toIndex = dashboardWidgets.findIndex((w) => w.id === targetId);
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

    reorderDashboardWidgets(fromIndex, toIndex);
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(25);
      }
    } catch (_) {}
    playChime('tap');
  };

  const handleDragStart = (e: React.DragEvent, id: DashboardWidgetId) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedWidgetId(id);
    isDraggingRef.current = true;
  };

  const handleDragOver = (e: React.DragEvent, id: DashboardWidgetId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedWidgetId && draggedWidgetId !== id) {
      setDragOverWidgetId(id);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const related = e.relatedTarget as HTMLElement | null;
    if (related && (e.currentTarget as HTMLElement).contains(related)) {
      return;
    }
    setDragOverWidgetId(null);
  };

  const handleDrop = (e: React.DragEvent, targetId: DashboardWidgetId) => {
    e.preventDefault();
    const sourceId = (e.dataTransfer.getData('text/plain') as DashboardWidgetId) || draggedWidgetId;
    if (sourceId && sourceId !== targetId) {
      executeWidgetReorder(sourceId, targetId);
    }
    setDraggedWidgetId(null);
    setDragOverWidgetId(null);
    justDroppedRef.current = true;
    setTimeout(() => {
      justDroppedRef.current = false;
      isDraggingRef.current = false;
    }, 120);
  };

  const handleDragEnd = () => {
    setDraggedWidgetId(null);
    setDragOverWidgetId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 120);
  };

  const handleTouchStart = (e: React.TouchEvent, id: DashboardWidgetId) => {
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
      setDraggedWidgetId(touchDragRef.current.id);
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
    const targetCard = el?.closest('[data-widget-id]') as HTMLElement | null;
    const targetId = (targetCard?.dataset.widgetId as DashboardWidgetId) || null;

    if (targetId && targetId !== touchDragRef.current.id) {
      setDragOverWidgetId(targetId);
      touchDragRef.current.currentTargetId = targetId;
    } else {
      setDragOverWidgetId(null);
      touchDragRef.current.currentTargetId = null;
    }
  };

  const handleTouchEnd = () => {
    if (!touchDragRef.current) return;
    const { id, currentTargetId, isDragging } = touchDragRef.current;
    if (isDragging && currentTargetId && currentTargetId !== id) {
      executeWidgetReorder(id, currentTargetId);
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
    setDraggedWidgetId(null);
    setDragOverWidgetId(null);
    touchDragRef.current = null;
  };

  const handleToggle = (id: DashboardWidgetId) => {
    toggleDashboardWidget(id);
    const gate = WIDGET_FEATURE_GATE[id];
    if (gate && updateEnabledFeatures) {
      const widget = dashboardWidgets.find((w) => w.id === id);
      if (widget && !widget.enabled) {
        updateEnabledFeatures({ [gate]: true });
      }
    }

    // Seed starter routine if user enables routine and has none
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

    // Seed starter adventure if user enables adventure spotlight and has none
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
  const enabledWidgets = visibleWidgets.filter((w) => w.enabled);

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

  const handleApplyPreset = (preset: DashboardPreset) => {
    setDashboardWidgets(
      dashboardWidgets.map((w) => ({
        ...w,
        enabled: preset.widgetIds.includes(w.id),
      }))
    );

    if (preset.featureGates && updateEnabledFeatures) {
      updateEnabledFeatures(preset.featureGates);
    }

    if (preset.widgetIds.includes('adventure_spotlight') && (!adventures || adventures.length === 0) && addAdventure) {
      addAdventure(DEFAULT_SPOTLIGHT_ADVENTURE);
    }

    if (preset.widgetIds.includes('routine_schedule') && (!routines || routines.length === 0) && addRoutine) {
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
    setShowPresetsTray(false);
  };

  const handleClose = () => {
    try {
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    } catch {}
    setShowDashboardCustomizer(false);
  };

  // Filter widgets by active category and search query
  const filteredWidgets = useMemo(() => {
    let list = visibleWidgets;
    if (activeCategory !== 'all') {
      list = list.filter((w) => w.category === activeCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((w) => {
        const titleMatch = w.title.toLowerCase().includes(q);
        const descMatch = w.description.toLowerCase().includes(q);
        const catMatch = w.category.toLowerCase().includes(q);
        const keywords = WIDGET_SEARCH_KEYWORDS[w.id] || [];
        const keywordMatch = keywords.some((k) => k.toLowerCase().includes(q));
        return titleMatch || descMatch || catMatch || keywordMatch;
      });
    }
    return list;
  }, [visibleWidgets, activeCategory, searchQuery]);

  return (
    <div
      className="fixed inset-0 z-[160] bg-black/50 backdrop-blur-xs flex items-center justify-center p-1 sm:p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="bg-[#FAF7F2] dark:bg-stone-900 rounded-2xl sm:rounded-3xl max-w-4xl w-full h-[98dvh] sm:h-[88dvh] flex flex-col shadow-2xl overflow-hidden border-2 border-[#E0D8CB] dark:border-stone-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Sleek Header with View Switcher */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-[#FCF9F2] dark:bg-stone-900/95 border-b border-[#E0D8CB] dark:border-stone-800 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-6 h-6 sm:w-8 sm:h-8 bg-[#F5EFE6] dark:bg-stone-800 rounded-lg border border-[#E0D8CB] dark:border-stone-700 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-3 h-3 sm:w-4 sm:h-4 text-[#5D5045] dark:text-stone-300" />
            </span>
            <div className="flex items-center gap-1 min-w-0">
              <h2 className="text-[10px] sm:text-sm font-black text-[#2D241E] dark:text-stone-100 leading-tight truncate">
                {t('Dashboard Tools')}
              </h2>
              <span className="inline-flex px-1.5 py-0.5 rounded-full text-[8.5px] sm:text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800 shrink-0">
                {enabledWidgets.length}/{visibleWidgets.length} {t('Active')}
              </span>
              <span className="hidden sm:inline-flex items-center gap-0.5 text-[9px] font-bold text-[#8C7E72] dark:text-stone-400 shrink-0 ml-1">
                <GripVertical className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                {t('Drag to reorder')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* View Switcher: Choices vs Live Preview */}
            <div className="flex items-center bg-[#EDE5D8] dark:bg-stone-800 p-0.5 rounded-lg border border-[#D8CEBA] dark:border-stone-700">
              <button
                type="button"
                data-view-tab="customize"
                onClick={() => {
                  setViewMode('customize');
                  playChime('tap');
                }}
                className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md text-[9.5px] sm:text-xs font-black flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'customize'
                    ? 'bg-white dark:bg-stone-700 text-[#2D241E] dark:text-white shadow-2xs'
                    : 'text-[#6B5E52] dark:text-stone-400 hover:text-[#2D241E]'
                }`}
                aria-label="Customize choices view"
              >
                <Sliders className="w-3 h-3" />
                <span>{t('Choices')}</span>
              </button>
              <button
                type="button"
                data-view-tab="preview"
                onClick={() => {
                  setViewMode('preview');
                  playChime('tap');
                }}
                className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md text-[9.5px] sm:text-xs font-black flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'preview'
                    ? 'bg-white dark:bg-stone-700 text-[#2D241E] dark:text-white shadow-2xs'
                    : 'text-[#6B5E52] dark:text-stone-400 hover:text-[#2D241E]'
                }`}
                aria-label="Preview live dashboard order"
              >
                <Eye className="w-3 h-3" />
                <span>{t('Order')}</span>
                <span className="text-[9px] px-1 py-0.2 rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 font-black">
                  {enabledWidgets.length}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="p-1 rounded-lg bg-[#FCF9F2] dark:bg-stone-800 hover:bg-white dark:hover:bg-stone-700 text-[#6B5E52] dark:text-stone-300 hover:text-[#2D241E] transition cursor-pointer border border-[#E0D8CB] dark:border-stone-700 shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {viewMode === 'customize' ? (
          <>
            {/* Streamlined Controls Row: Actions & Compact Search */}
            <div className="flex items-center justify-between gap-1.5 px-2.5 sm:px-4 py-1.5 border-b border-[#E0D8CB] dark:border-stone-800 bg-[#FAF7F2] dark:bg-stone-900/60 shrink-0 flex-wrap">
              {/* Presets & Batch Actions */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowPresetsTray(!showPresetsTray);
                    playChime('tap');
                  }}
                  className={`px-2 py-0.5 sm:py-1 rounded-lg font-black text-[10px] sm:text-[11px] border transition cursor-pointer flex items-center gap-1 active:scale-95 whitespace-nowrap ${
                    showPresetsTray
                      ? 'bg-amber-500 text-white border-amber-600 shadow-2xs'
                      : 'bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#5D5045] dark:text-stone-300 border-[#E0D8CB] dark:border-stone-700'
                  }`}
                  title="Choose from 1-tap curated profile presets"
                  aria-label="Toggle curated presets menu"
                >
                  <Layers className="w-3 h-3" />
                  <span>{t('Presets (5)')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleEnableAll}
                  className="px-2 py-0.5 sm:py-1 rounded-lg bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#5D5045] dark:text-stone-300 font-black text-[10px] sm:text-[11px] border border-[#E0D8CB] dark:border-stone-700 transition cursor-pointer active:scale-95 whitespace-nowrap"
                  title="Turn all tools on"
                >
                  {t('All ON')}
                </button>
                <button
                  type="button"
                  onClick={handleDisableAll}
                  className="px-2 py-0.5 sm:py-1 rounded-lg bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#7A6C60] dark:text-stone-400 font-black text-[10px] sm:text-[11px] border border-[#E0D8CB] dark:border-stone-700 transition cursor-pointer active:scale-95 whitespace-nowrap"
                  title="Turn all tools off"
                >
                  {t('All OFF')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetDashboardWidgets();
                    playChime('clear');
                  }}
                  className="px-1.5 py-0.5 sm:py-1 rounded-lg bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#7A6C60] dark:text-stone-400 font-black text-[10px] sm:text-[11px] border border-[#E0D8CB] dark:border-stone-700 transition cursor-pointer flex items-center gap-1 active:scale-95 whitespace-nowrap"
                  title="Reset to default"
                  aria-label="Reset tools"
                >
                  <RotateCcw className="w-3 h-3 text-[#8C7E72]" />
                  <span className="hidden sm:inline">{t('Reset')}</span>
                </button>
              </div>

              {/* Compact Search Input */}
              <div className="relative flex items-center flex-1 max-w-[200px] sm:max-w-[240px] ml-auto">
                <Search className="w-3 h-3 text-[#8C7E72] absolute left-2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('Search tools...')}
                  className="w-full pl-6 pr-6 py-0.5 sm:py-1 rounded-lg bg-white dark:bg-stone-800 text-[11px] sm:text-xs text-[#2D241E] dark:text-stone-100 placeholder:text-[#A89D91] border border-[#E0D8CB] dark:border-stone-700 focus:outline-none focus:ring-1 focus:ring-amber-400 transition"
                  aria-label="Search dashboard tools"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1.5 p-0.5 rounded text-[#8C7E72] hover:text-[#2D241E] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Horizontal Category Filter Strip */}
            <div className="flex items-center gap-1 px-2.5 sm:px-4 py-1.5 border-b border-[#E0D8CB] dark:border-stone-800 bg-[#FCF9F2] dark:bg-stone-900/40 overflow-x-auto no-scrollbar shrink-0">
              {[
                { id: 'all' as const, label: 'All Tools', count: visibleWidgets.length },
                { id: 'core' as const, label: 'Core & Schedule', count: visibleWidgets.filter((w) => w.category === 'core').length },
                { id: 'sensory' as const, label: 'Sensory', count: visibleWidgets.filter((w) => w.category === 'sensory').length },
                { id: 'wellness' as const, label: 'Health & Energy', count: visibleWidgets.filter((w) => w.category === 'wellness').length },
                { id: 'support' as const, label: 'Support', count: visibleWidgets.filter((w) => w.category === 'support').length },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    playChime('tap');
                  }}
                  className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg font-bold text-[10px] sm:text-[11px] flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    activeCategory === cat.id
                      ? 'bg-[#F5B865] text-[#4A2F0F] border border-[#E2A44E] shadow-2xs'
                      : 'bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#6B5E52] dark:text-stone-300 border border-[#E0D8CB] dark:border-stone-700'
                  }`}
                >
                  <span>{t(cat.label)}</span>
                  <span className={`text-[9px] px-1 py-0.2 rounded-full font-black ${
                    activeCategory === cat.id ? 'bg-amber-600/30 text-[#3A2000]' : 'bg-black/5 dark:bg-white/10 text-stone-500 dark:text-stone-400'
                  }`}>
                    {cat.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Curated Presets Dropdown Drawer */}
            {showPresetsTray && (
              <div className="bg-[#FAF3E8] dark:bg-stone-800/90 border-b border-[#E0D8CB] dark:border-stone-700 p-2.5 sm:p-3 shrink-0 animate-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="text-[11px] font-black text-[#3D2E24] dark:text-stone-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                    <span>{t('Curated Profile Presets')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPresetsTray(false)}
                    className="text-[10px] font-bold text-[#7A6C60] dark:text-stone-400 hover:text-[#2D241E] cursor-pointer"
                  >
                    {t('Close')}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {CURATED_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      data-preset-id={preset.id}
                      onClick={() => handleApplyPreset(preset)}
                      className="p-2 rounded-xl bg-white dark:bg-stone-900 border border-[#E0D8CB] dark:border-stone-700 hover:border-amber-400 transition cursor-pointer group flex flex-col justify-between text-left active:scale-[0.99]"
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="text-[11px] font-black text-[#2D241E] dark:text-stone-100 group-hover:text-amber-800 dark:group-hover:text-amber-300">
                          {t(preset.name)}
                        </span>
                        <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold border ${preset.badgeClass}`}>
                          {t(preset.badge)}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#7A6C60] dark:text-stone-400 font-medium leading-tight line-clamp-2">
                        {t(preset.desc)}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[9px] text-amber-700 dark:text-amber-400 font-bold">
                        <span>{preset.widgetIds.length} {t('tools included')}</span>
                        <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                          {t('Apply Preset')} <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Maximized Choices Area (Bigger Space, Responsive Multi-Column Grid) */}
            <div ref={scrollContainerRef} className="p-2 sm:p-3 overflow-y-auto flex-1">
              {filteredWidgets.length === 0 ? (
                <div className="text-center py-10 px-4">
                  <p className="text-xs sm:text-sm font-bold text-[#5D5045] dark:text-stone-300">
                    {t('No tools match')} "{searchQuery}"
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                    }}
                    className="mt-2.5 px-3 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black border border-amber-300 transition cursor-pointer"
                  >
                    {t('Clear Filter')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                  {filteredWidgets.map((widget) => {
                    const actualIndex = dashboardWidgets.findIndex((w) => w.id === widget.id);
                    const isEnabled = widget.enabled;
                    const priorityIndex = enabledWidgets.findIndex((w) => w.id === widget.id);
                    const priorityNumber = priorityIndex !== -1 ? priorityIndex + 1 : null;
                    const catInfo = CATEGORY_META[widget.category] || { label: widget.category, badgeClass: 'bg-stone-100 text-stone-700 border-stone-200' };
                    const isCurrentlyDragged = draggedWidgetId === widget.id;
                    const isDragTarget = dragOverWidgetId === widget.id && draggedWidgetId !== widget.id;

                    return (
                      <div
                        key={widget.id}
                        data-widget-id={widget.id}
                        tabIndex={0}
                        role="button"
                        draggable={true}
                        onDragStart={(e) => handleDragStart(e, widget.id)}
                        onDragOver={(e) => handleDragOver(e, widget.id)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, widget.id)}
                        onDragEnd={handleDragEnd}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggle(widget.id);
                          }
                        }}
                        onClick={() => {
                          if (justDroppedRef.current || isDraggingRef.current) return;
                          handleToggle(widget.id);
                        }}
                        className={`p-2 sm:p-2.5 rounded-xl border-2 transition-all flex items-center justify-between gap-1.5 sm:gap-2 cursor-pointer select-none active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                          isCurrentlyDragged
                            ? 'opacity-40 scale-[0.98] border-dashed border-amber-500 bg-amber-50/50 dark:bg-amber-950/30 shadow-none'
                            : isDragTarget
                            ? 'ring-2 ring-amber-400 border-amber-500 bg-amber-100/70 dark:bg-amber-950/60 scale-[1.02] shadow-md z-10'
                            : isEnabled
                            ? 'bg-white dark:bg-stone-900/90 border-amber-300 dark:border-amber-600 shadow-2xs'
                            : 'bg-[#F5EFE6]/60 dark:bg-stone-800/40 border-[#E8DFC2] dark:border-stone-700/60 hover:bg-white/80 opacity-80 hover:opacity-100'
                        }`}
                      >
                        {/* Drag Handle */}
                        <div
                          onTouchStart={(e) => handleTouchStart(e, widget.id)}
                          onTouchMove={handleTouchMove}
                          onTouchEnd={handleTouchEnd}
                          className="p-1 -ml-1 text-[#8C7E72] dark:text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 cursor-grab active:cursor-grabbing touch-none select-none transition-colors shrink-0 flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/5"
                          title={t('Drag to reorder')}
                          aria-label={t('Drag to reorder')}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <GripVertical className="w-4 h-4" />
                        </div>

                        {/* Left: Sticker Icon with Priority Badge */}
                        <div className="relative shrink-0">
                          <div className={`w-8 h-8 sm:w-9 sm:h-9 p-1 rounded-lg shrink-0 flex items-center justify-center border transition-colors ${
                            isEnabled ? 'bg-amber-100/90 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700' : 'bg-[#EAE2D5] dark:bg-stone-800 border-[#D8CEBA] dark:border-stone-700'
                          }`}>
                            <RoutineStickerIcon emoji={widget.emoji} title={widget.title} className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow-2xs" />
                          </div>
                          {isEnabled && priorityNumber ? (
                            <span
                              className="absolute -top-1.5 -left-1.5 px-1 py-0.2 rounded bg-amber-500 text-white font-black text-[8px] sm:text-[9px] shadow-2xs border border-amber-600"
                              title={`Position #${priorityNumber} on Home Dashboard`}
                            >
                              #{priorityNumber}
                            </span>
                          ) : null}
                        </div>

                        {/* Center: Title, Category Badge & 1-Line Description */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-black text-xs sm:text-sm text-[#2D241E] dark:text-stone-100 leading-snug truncate">
                              {t(widget.title)}
                            </h4>
                            <span className={`px-1 py-0.2 rounded text-[8px] sm:text-[9px] font-bold border uppercase tracking-wider ${catInfo.badgeClass}`}>
                              {t(catInfo.label)}
                            </span>
                          </div>
                          <p className="text-[10px] sm:text-[11px] text-[#7A6C60] dark:text-stone-400 font-medium truncate mt-0.5">
                            {t(widget.description)}
                          </p>
                        </div>

                        {/* Right: Compact Reorder Arrows & Tactile Toggle Pill */}
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center">
                            <button
                              type="button"
                              onClick={() => handleMove(actualIndex, 'up')}
                              disabled={actualIndex === 0}
                              className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#6B5E52] dark:text-stone-300 hover:text-[#2D241E] disabled:opacity-20 border border-[#E0D8CB] dark:border-stone-700 flex items-center justify-center cursor-pointer transition active:scale-95 touch-manipulation"
                              title="Move up"
                              aria-label={`Move ${widget.title} up`}
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(actualIndex, 'down')}
                              disabled={actualIndex === dashboardWidgets.length - 1}
                              className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#6B5E52] dark:text-stone-300 hover:text-[#2D241E] disabled:opacity-20 border border-[#E0D8CB] dark:border-stone-700 flex items-center justify-center cursor-pointer transition active:scale-95 touch-manipulation ml-0.5"
                              title="Move down"
                              aria-label={`Move ${widget.title} down`}
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Toggle Pill */}
                          <button
                            type="button"
                            onClick={() => handleToggle(widget.id)}
                            className={`h-6 sm:h-7 px-2 rounded-lg font-black text-[10px] sm:text-[11px] flex items-center gap-1 border transition-all cursor-pointer shadow-2xs active:scale-95 touch-manipulation ${
                              isEnabled
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                                : 'bg-stone-200 dark:bg-stone-700 hover:bg-stone-300 text-stone-700 dark:text-stone-200 border-stone-300 dark:border-stone-600'
                            }`}
                            aria-label={`${widget.title} is currently ${isEnabled ? 'ON' : 'OFF'}. Tap to toggle.`}
                          >
                            {isEnabled ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                            <span className="uppercase min-w-[20px] text-center">
                              {isEnabled ? t('ON') : t('OFF')}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* End of list notices (Informational Welcome & Widget Studio - scrolled at bottom so choices get full space!) */}
              <div className="mt-3 pt-2 border-t border-[#E8DFC2] dark:border-stone-800 space-y-2">
                <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-300/70 dark:border-emerald-800/50 rounded-xl p-2 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-black text-emerald-950 dark:text-emerald-100">
                      {t('Daily Welcome Greeting is Always Active')}
                    </span>
                    <p className="text-[10px] text-emerald-800 dark:text-emerald-300 font-medium truncate">
                      {t('Mascot companion and greeting banner stay at the top of your dashboard.')}
                    </p>
                  </div>
                </div>

                <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-800/50 rounded-xl p-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Smartphone className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                    <span className="text-[11px] font-bold text-amber-950 dark:text-amber-100 truncate">
                      {t('Design 1-tap widgets for phone or tablet home screen')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDashboardCustomizer(false);
                      setShowWidgetStudioModal(true);
                      playChime('tap');
                    }}
                    className="text-[10px] font-black text-amber-900 dark:text-amber-100 px-2 py-0.5 rounded-lg bg-amber-200/80 hover:bg-amber-200 border border-amber-300 dark:border-amber-700 shrink-0 flex items-center gap-1 cursor-pointer transition active:scale-95"
                  >
                    <span>{t('Widget Studio')}</span>
                    <ArrowRight className="w-2.5 h-2.5 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Live Order Preview View */
          <div ref={scrollContainerRef} className="p-2.5 sm:p-4 overflow-y-auto flex-1 space-y-2">
            <div className="bg-[#FAF3E8] dark:bg-stone-800/80 border border-[#E0D8CB] dark:border-stone-700 rounded-xl p-2.5 flex items-start gap-2">
              <span className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0 border border-amber-300 dark:border-amber-700">
                <Eye className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-[#2D241E] dark:text-stone-100">
                  {t('Live Home Dashboard Sequence')}
                </h4>
                <p className="text-[10px] sm:text-[11px] text-[#7A6C60] dark:text-stone-400 font-medium mt-0.5">
                  {t('This is the exact top-to-bottom layout of your home screen. Drag cards or use arrows to reorder items.')}
                </p>
              </div>
            </div>

            {/* Pinned Mascot Item at Top */}
            <div className="p-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-700/60 flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white font-black text-[9px] shrink-0">
                  TOP
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-emerald-950 dark:text-emerald-100 truncate">
                    {t('Daily Mascot Greeting & Banner')}
                  </div>
                  <div className="text-[10px] text-emerald-800 dark:text-emerald-300 font-medium truncate">
                    {t('Always displays at the very top of the dashboard')}
                  </div>
                </div>
              </div>
              <span className="text-[9px] font-black text-emerald-800 dark:text-emerald-300 px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700 shrink-0">
                {t('Fixed Header')}
              </span>
            </div>

            {/* Sequence of Active Tools */}
            {enabledWidgets.length === 0 ? (
              <div className="text-center py-10 px-4 bg-white dark:bg-stone-900 rounded-2xl border-2 border-dashed border-[#E0D8CB] dark:border-stone-800">
                <p className="text-xs sm:text-sm font-bold text-[#5D5045] dark:text-stone-300">
                  {t('No tools are currently enabled')}
                </p>
                <p className="text-[11px] text-[#7A6C60] dark:text-stone-400 mt-1 max-w-sm mx-auto">
                  {t('Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!')}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const sensoryPreset = CURATED_PRESETS.find((p) => p.id === 'sensory_calm');
                      if (sensoryPreset) handleApplyPreset(sensoryPreset);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 border border-purple-300 font-black text-[11px] cursor-pointer transition active:scale-95"
                  >
                    {t('Apply Sensory Calm')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const schoolPreset = CURATED_PRESETS.find((p) => p.id === 'school_routine');
                      if (schoolPreset) handleApplyPreset(schoolPreset);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-900 border border-blue-300 font-black text-[11px] cursor-pointer transition active:scale-95"
                  >
                    {t('Apply School & Routine')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('customize')}
                    className="px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-black text-[11px] cursor-pointer transition active:scale-95"
                  >
                    {t('Pick Custom Tools')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                {enabledWidgets.map((widget, index) => {
                  const actualIndex = dashboardWidgets.findIndex((w) => w.id === widget.id);
                  const catInfo = CATEGORY_META[widget.category] || { label: widget.category, badgeClass: 'bg-stone-100 text-stone-700 border-stone-200' };
                  const isCurrentlyDragged = draggedWidgetId === widget.id;
                  const isDragTarget = dragOverWidgetId === widget.id && draggedWidgetId !== widget.id;

                  return (
                    <div
                      key={widget.id}
                      data-widget-id={widget.id}
                      draggable={true}
                      onDragStart={(e) => handleDragStart(e, widget.id)}
                      onDragOver={(e) => handleDragOver(e, widget.id)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, widget.id)}
                      onDragEnd={handleDragEnd}
                      className={`p-2 sm:p-2.5 rounded-xl border-2 flex items-center justify-between gap-2 transition-all select-none ${
                        isCurrentlyDragged
                          ? 'opacity-40 scale-[0.98] border-dashed border-amber-500 bg-amber-50/50 dark:bg-amber-950/30 shadow-none'
                          : isDragTarget
                          ? 'ring-2 ring-amber-400 border-amber-500 bg-amber-100/70 dark:bg-amber-950/60 scale-[1.01] shadow-md z-10'
                          : 'bg-white dark:bg-stone-900 border-amber-300 dark:border-amber-600 shadow-2xs hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        {/* Drag Handle */}
                        <div
                          onTouchStart={(e) => handleTouchStart(e, widget.id)}
                          onTouchMove={handleTouchMove}
                          onTouchEnd={handleTouchEnd}
                          className="p-1 -ml-1 text-[#8C7E72] dark:text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 cursor-grab active:cursor-grabbing touch-none select-none transition-colors shrink-0 flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/5"
                          title={t('Drag to reorder')}
                          aria-label={t('Drag to reorder')}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <GripVertical className="w-4 h-4" />
                        </div>

                        {/* Sequence Pill */}
                        <span className="w-5 h-5 rounded-md bg-amber-500 text-white font-black text-[10px] flex items-center justify-center shrink-0 shadow-2xs">
                          {index + 1}
                        </span>

                        <div className="w-7 h-7 sm:w-8 sm:h-8 p-1 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 shrink-0 flex items-center justify-center">
                          <RoutineStickerIcon emoji={widget.emoji} title={widget.title} className="w-5 h-5 sm:w-6 sm:h-6 object-contain" />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-black text-xs sm:text-sm text-[#2D241E] dark:text-stone-100 truncate">
                              {t(widget.title)}
                            </h4>
                            <span className={`px-1 py-0.2 rounded text-[8px] sm:text-[9px] font-bold border uppercase ${catInfo.badgeClass}`}>
                              {t(catInfo.label)}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#7A6C60] dark:text-stone-400 font-medium truncate">
                            {t(widget.description)}
                          </p>
                        </div>
                      </div>

                      {/* Preview Actions: Move Up / Down & Hide */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMove(actualIndex, 'up')}
                          disabled={actualIndex === 0}
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#6B5E52] dark:text-stone-300 disabled:opacity-20 border border-[#E0D8CB] dark:border-stone-700 flex items-center justify-center cursor-pointer transition active:scale-95"
                          title="Move up"
                          aria-label={`Move ${widget.title} up`}
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(actualIndex, 'down')}
                          disabled={actualIndex === dashboardWidgets.length - 1}
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-[#F5EFE6] dark:bg-stone-800 hover:bg-white text-[#6B5E52] dark:text-stone-300 disabled:opacity-20 border border-[#E0D8CB] dark:border-stone-700 flex items-center justify-center cursor-pointer transition active:scale-95"
                          title="Move down"
                          aria-label={`Move ${widget.title} down`}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(widget.id)}
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 flex items-center justify-center cursor-pointer transition active:scale-95 ml-0.5"
                          title="Hide from home screen"
                          aria-label={`Hide ${widget.title}`}
                        >
                          <EyeOff className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Compact Pinned Footer */}
        <div className="px-3 sm:px-4 py-2 sm:py-2.5 bg-[#FCF9F2] dark:bg-stone-900/95 border-t border-[#E0D8CB] dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <p className="text-[11px] sm:text-xs text-[#7A6C60] dark:text-stone-400 font-medium truncate">
            {enabledWidgets.length === 0
              ? t('Dashboard starts clean & empty')
              : `${enabledWidgets.length} ${t('tools active on dashboard')}`}
          </p>
          <button
            type="button"
            data-action="save-dashboard"
            onClick={() => {
              try {
                localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
              } catch {}
              setShowDashboardCustomizer(false);
              playChime('complete');
            }}
            className="px-4 sm:px-5 py-1.5 sm:py-2 rounded-xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border border-[#E2A44E] font-black text-xs sm:text-sm shadow-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0 touch-manipulation"
          >
            <span>{t('Save Dashboard')}</span>
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
};
