import React, { useEffect } from 'react';
import { 
  X, 
  SlidersHorizontal, 
  CheckCircle2, 
  ArrowRight, 
  CalendarDays, 
  Clock, 
  Smartphone, 
  Heart, 
  HelpCircle,
  LayoutGrid,
  BookOpen,
  PlusCircle
} from 'lucide-react';
import { playChime } from '../../utils/audio';
import { t } from '../../services/translator';
import { useModalBackHandler } from '../../services/modalBackHandler';
import {
  ScheduleCalendarSticker,
  FidgetBubblesSticker,
  IdCardSticker,
  TabletIpadSticker,
  BeeMascotSticker
} from '../icons/JournalStickers';

export type GuideTabType = 'home' | 'schedule' | 'tools' | 'me';

export interface TabWidgetGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  tabType: GuideTabType;
  onOpenCustomizer?: () => void;
  activeProfileId?: string;
}

interface StepInfo {
  stepNumber: number;
  title: string;
  desc: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
}

interface GuideContent {
  badgeTitle: string;
  headerTitle: string;
  headerSubtitle: string;
  actionButtonText: string;
  Sticker: React.ComponentType<{ className?: string; size?: number }>;
  steps: StepInfo[];
}

export const TabWidgetGuideModal: React.FC<TabWidgetGuideModalProps> = ({
  isOpen,
  onClose,
  tabType,
  onOpenCustomizer,
  activeProfileId,
}) => {
  useModalBackHandler(isOpen, onClose);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleMarkSeenAndClose = () => {
    try {
      localStorage.setItem(`beeyou_guide_seen_${tabType}`, 'true');
      if (activeProfileId) {
        localStorage.setItem(`beeyou_guide_seen_${tabType}_${activeProfileId}`, 'true');
      }
    } catch {}
    playChime('tap');
    onClose();
  };

  const handleAction = () => {
    try {
      localStorage.setItem(`beeyou_guide_seen_${tabType}`, 'true');
      if (activeProfileId) {
        localStorage.setItem(`beeyou_guide_seen_${tabType}_${activeProfileId}`, 'true');
      }
    } catch {}
    playChime('complete');
    onClose();
    if (onOpenCustomizer) {
      onOpenCustomizer();
    }
  };

  const contentMap: Record<GuideTabType, GuideContent> = {
    home: {
      badgeTitle: t('Home Dashboard Guide'),
      headerTitle: t('How to Add & Organize Home Widgets'),
      headerSubtitle: t('Personalize your home screen with the exact tools and companions you need each day.'),
      actionButtonText: t('Customize Dashboard Now'),
      Sticker: TabletIpadSticker,
      steps: [
        {
          stepNumber: 1,
          title: t('Tap the Customize Button'),
          desc: t('Tap "Customize" or "Widgets" at the top of your screen, or scroll to the bottom and tap "+ Customize Dashboard Widgets".'),
          badge: t('Step 1 • Location'),
          icon: SlidersHorizontal,
          iconBg: 'bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700',
          iconColor: 'text-amber-800 dark:text-amber-300',
        },
        {
          stepNumber: 2,
          title: t('Choose Your Favorite Widgets'),
          desc: t('Toggle tools on or off with a single tap: Mascot Companion, Today\'s Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.'),
          badge: t('Step 2 • Selection'),
          icon: CheckCircle2,
          iconBg: 'bg-sky-100 dark:bg-sky-900/40 border border-sky-300 dark:border-sky-700',
          iconColor: 'text-sky-800 dark:text-sky-300',
        },
        {
          stepNumber: 3,
          title: t('Reorder & Design Device Widgets'),
          desc: t('Drag your favorite dashboard tools to the top, or tap "Widgets" to design 1-tap sensory and schedule widgets for your phone home screen.'),
          badge: t('Step 3 • Widgets & Layout'),
          icon: Smartphone,
          iconBg: 'bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700',
          iconColor: 'text-emerald-800 dark:text-emerald-300',
        },
      ],
    },
    schedule: {
      badgeTitle: t('Visual Schedule Guide'),
      headerTitle: t('How to Add & Customize Your Schedule'),
      headerSubtitle: t('Create predictable, supportive visual schedules with timers, sticker icons, and chimes.'),
      actionButtonText: t('Customize Schedule Now'),
      Sticker: ScheduleCalendarSticker,
      steps: [
        {
          stepNumber: 1,
          title: t('Tap Customize Schedule or + Add'),
          desc: t('Tap the amber "Customize Schedule" button in the top header or tap "+ New Routine" to start building.'),
          badge: t('Step 1 • Action'),
          icon: CalendarDays,
          iconBg: 'bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700',
          iconColor: 'text-emerald-800 dark:text-emerald-300',
        },
        {
          stepNumber: 2,
          title: t('1-Tap Ready Templates'),
          desc: t('Switch to the "Templates" tab to instantly import morning, evening, school, hygiene, and calm sanctuary flows with one click.'),
          badge: t('Step 2 • Templates'),
          icon: BookOpen,
          iconBg: 'bg-purple-100 dark:bg-purple-900/40 border border-purple-300 dark:border-purple-700',
          iconColor: 'text-purple-800 dark:text-purple-300',
        },
        {
          stepNumber: 3,
          title: t('Add Custom Steps & Timers'),
          desc: t('Customize step names, choose recognizable stickers, set optional step countdown timers, and choose calming completion chimes.'),
          badge: t('Step 3 • Personalize'),
          icon: Clock,
          iconBg: 'bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700',
          iconColor: 'text-amber-800 dark:text-amber-300',
        },
      ],
    },
    tools: {
      badgeTitle: t('Sensory Toolkit Guide'),
      headerTitle: t('How to Add & Customize Sensory Tools'),
      headerSubtitle: t('Keep the exact regulation, breathing, and focus tools you need organized and clutter-free.'),
      actionButtonText: t('Customize Tools Now'),
      Sticker: FidgetBubblesSticker,
      steps: [
        {
          stepNumber: 1,
          title: t('Tap the Customize Button'),
          desc: t('Tap "Customize" in the top right corner of the Tools screen to open your sensory cards tray.'),
          badge: t('Step 1 • Open Tray'),
          icon: SlidersHorizontal,
          iconBg: 'bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700',
          iconColor: 'text-amber-800 dark:text-amber-300',
        },
        {
          stepNumber: 2,
          title: t('Toggle Your Regulation Favorites'),
          desc: t('Turn on only the tools that help you feel grounded: Sensory Soundscapes, Visual Breathing Pacer, Fluid Sandbox, Noise Meter, Digital Fidgets, Calm Paint, and Decision Wheel.'),
          badge: t('Step 2 • Select Tools'),
          icon: CheckCircle2,
          iconBg: 'bg-teal-100 dark:bg-teal-900/40 border border-teal-300 dark:border-teal-700',
          iconColor: 'text-teal-800 dark:text-teal-300',
        },
        {
          stepNumber: 3,
          title: t('Reorder Your Regulation Cards'),
          desc: t('Position your most important calming and focus tools at the top so they are always instantly reachable when you need comfort.'),
          badge: t('Step 3 • Layout'),
          icon: LayoutGrid,
          iconBg: 'bg-indigo-100 dark:bg-indigo-900/40 border border-indigo-300 dark:border-indigo-700',
          iconColor: 'text-indigo-800 dark:text-indigo-300',
        },
      ],
    },
    me: {
      badgeTitle: t('Me & Wellbeing Guide'),
      headerTitle: t('How to Add & Organize Wellbeing Cards'),
      headerSubtitle: t('Personalize self-advocacy cards, emergency profiles, health tracking, and daily check-ins.'),
      actionButtonText: t('Customize Me Space Now'),
      Sticker: IdCardSticker,
      steps: [
        {
          stepNumber: 1,
          title: t('Tap the Customize Button'),
          desc: t('Tap "Customize" in the top header to manage which personal wellness cards appear in your space.'),
          badge: t('Step 1 • Header Button'),
          icon: SlidersHorizontal,
          iconBg: 'bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700',
          iconColor: 'text-amber-800 dark:text-amber-300',
        },
        {
          stepNumber: 2,
          title: t('Select Your Wellbeing Tools'),
          desc: t('Choose which cards to display: Feelings & Thermometer, About Me & Emergency ID, Mood & Sensory Journal, Medication Reminders, Daily Recollection, Communication Passport, and Spoon Budget.'),
          badge: t('Step 2 • Your Needs'),
          icon: CheckCircle2,
          iconBg: 'bg-rose-100 dark:bg-rose-900/40 border border-rose-300 dark:border-rose-700',
          iconColor: 'text-rose-800 dark:text-rose-300',
        },
        {
          stepNumber: 3,
          title: t('Self-Advocacy & Health Safety'),
          desc: t('Keep your emergency ID, medical notes, and communication preferences ready to show helpers, teachers, or medical providers whenever needed.'),
          badge: t('Step 3 • Peace of Mind'),
          icon: Heart,
          iconBg: 'bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700',
          iconColor: 'text-emerald-800 dark:text-emerald-300',
        },
      ],
    },
  };

  const currentContent = contentMap[tabType];
  const ContentSticker = currentContent.Sticker;

  return (
    <div 
      className="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-5 bg-stone-900/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div 
        className="w-full max-w-lg bg-[#FAF7EE] dark:bg-slate-900 rounded-3xl border-2 border-[#E8E2D2] dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden max-h-[92dvh] animate-in zoom-in-95 duration-200"
      >
        {/* Top Header Banner */}
        <div className="relative px-5 py-4 sm:px-6 sm:py-5 border-b border-[#E8E2D2] dark:border-slate-800 bg-[#FAF7EE] dark:bg-slate-900 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700 flex items-center justify-center shrink-0 p-1.5 shadow-xs">
              <ContentSticker className="w-9 h-9 object-contain" />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black tracking-wide bg-amber-200/90 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700">
                {currentContent.badgeTitle}
              </span>
              <h2 id="guide-modal-title" className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1 leading-snug">
                {currentContent.headerTitle}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleMarkSeenAndClose}
            className="w-9 h-9 rounded-full bg-stone-200/80 dark:bg-slate-800 hover:bg-stone-300 dark:hover:bg-slate-700 text-stone-600 dark:text-stone-300 flex items-center justify-center cursor-pointer transition-all shrink-0 active:scale-95 ml-2"
            aria-label={t('Close guide')}
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 sm:space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed bg-amber-50/80 dark:bg-slate-800/60 p-3 rounded-2xl border border-amber-200/60 dark:border-slate-700/80">
            {currentContent.headerSubtitle}
          </p>

          {/* 3 Step Cards */}
          <div className="space-y-3">
            {currentContent.steps.map((step) => {
              const StepIcon = step.icon;
              return (
                <div 
                  key={step.stepNumber}
                  className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-start gap-3.5"
                >
                  <div className={`w-10 h-10 rounded-xl ${step.iconBg} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs`}>
                    <StepIcon className={`w-5 h-5 ${step.iconColor} stroke-[2.2]`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                        {step.badge}
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5">
                      {step.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed mt-1">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-[#E8E2D2] dark:border-slate-800 bg-[#FAF7EE] dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleMarkSeenAndClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 text-stone-700 dark:text-stone-300 font-bold text-xs sm:text-sm transition-all cursor-pointer text-center active:scale-95"
          >
            {t('Got It, Explore First')}
          </button>

          {onOpenCustomizer && (
            <button
              type="button"
              onClick={handleAction}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 border border-amber-600/30 active:scale-95"
            >
              <span>{currentContent.actionButtonText}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
