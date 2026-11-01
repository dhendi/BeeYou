import React from 'react';
import {
  Volume2,
  Clock,
  ArrowRight,
  ShieldAlert,
  Music,
  Play,
  Check,
  Phone,
  Plus,
  BatteryCharging,
  Wind,
} from 'lucide-react';
import {
  FavHelpSosSticker,
  FavWaterSticker,
  FavQuietBreakSticker,
  ToiletSticker,
  ToothbrushSticker,
  FidgetBubblesSticker,
  IdCardSticker,
  FavMusicSticker,
  BreathingCloudSticker,
  SpoonSticker,
  FavSandwichSticker,
  FavLegoSticker,
  TeddyBearSticker,
  QuietTimeSticker,
  SneakersSticker,
  BackpackSticker,
  WashHandsSticker,
} from '../icons/JournalStickers';
import { WidgetConfig, WidgetSlotConfig } from '../../types/widgets';
import { playChime, speakText } from '../../utils/audio';

interface WidgetCardRendererProps {
  widget: WidgetConfig;
  activeSlotIndex?: number;
  onSlotClick?: (slotIndex: number) => void;
  className?: string;
  interactive?: boolean;
}

interface SlotHeaderProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  badge?: string;
  tone: 'amber' | 'emerald' | 'indigo' | 'rose' | 'teal' | 'sky';
  pulseDot?: boolean;
}

const SlotHeader: React.FC<SlotHeaderProps> = ({ icon: Icon, title, badge, tone, pulseDot }) => {
  const toneStyles = {
    amber: {
      pill: 'bg-amber-100/90 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-300/80 dark:border-amber-800/60',
      badge: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/50',
    },
    emerald: {
      pill: 'bg-emerald-100/90 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 border-emerald-300/80 dark:border-emerald-800/60',
      badge: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/50',
    },
    indigo: {
      pill: 'bg-indigo-100/90 dark:bg-indigo-950/70 text-indigo-900 dark:text-indigo-300 border-indigo-300/80 dark:border-indigo-800/60',
      badge: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/50',
    },
    rose: {
      pill: 'bg-rose-100/90 dark:bg-rose-950/70 text-rose-900 dark:text-rose-300 border-rose-300/80 dark:border-rose-800/60',
      badge: 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/50',
    },
    teal: {
      pill: 'bg-teal-100/90 dark:bg-teal-950/70 text-teal-900 dark:text-teal-300 border-teal-300/80 dark:border-teal-800/60',
      badge: 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border-teal-200/80 dark:border-teal-800/50',
    },
    sky: {
      pill: 'bg-sky-100/90 dark:bg-sky-950/70 text-sky-900 dark:text-sky-300 border-sky-300/80 dark:border-sky-800/60',
      badge: 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/50',
    },
  }[tone];

  return (
    <div className="w-full flex items-center justify-between gap-1.5 pb-2 border-b border-stone-200/70 dark:border-slate-700/60 shrink-0">
      <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 border whitespace-nowrap shrink-0 ${toneStyles.pill}`}>
        <Icon className="w-3 h-3 shrink-0" />
        <span>{title}</span>
      </span>

      {badge && (
        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black border flex items-center gap-1 whitespace-nowrap shrink-0 ${toneStyles.badge}`}>
          {pulseDot && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />}
          <span>{badge}</span>
        </span>
      )}
    </div>
  );
};

export const WidgetCardRenderer: React.FC<WidgetCardRendererProps> = ({
  widget,
  activeSlotIndex,
  onSlotClick,
  className = '',
  interactive = true,
}) => {
  const handleAacTileClick = (e: React.MouseEvent, label: string) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');
    let spoken = label;
    const l = label.toLowerCase();
    if (l.includes('help')) spoken = 'I need help';
    else if (l.includes('water')) spoken = 'I want water';
    else if (l.includes('break')) spoken = 'I need a break';
    else if (l.includes('toilet') || l.includes('bathroom')) spoken = 'I need the restroom';
    else if (l.includes('snack') || l.includes('food')) spoken = 'I want a snack';
    else if (l.includes('play')) spoken = 'I want to play';
    else if (l.includes('comfort') || l.includes('hug')) spoken = 'I need a hug';
    else if (l.includes('quiet')) spoken = 'I need quiet time';
    speakText(spoken);
  };

  const handleActionClick = (e: React.MouseEvent, chime: 'celebration' | 'tap' = 'tap') => {
    e.stopPropagation();
    if (!interactive) return;
    playChime(chime);
  };

  const getAacSticker = (iconKey: string) => {
    switch (iconKey) {
      case 'water': return FavWaterSticker;
      case 'break': return FavQuietBreakSticker;
      case 'bathroom': return ToiletSticker;
      case 'snack': return FavSandwichSticker;
      case 'play': return FavLegoSticker;
      case 'comfort': return TeddyBearSticker;
      case 'quiet': return QuietTimeSticker;
      case 'help':
      default:
        return FavHelpSosSticker;
    }
  };

  const getRoutineSticker = (iconKey?: string) => {
    switch (iconKey) {
      case 'backpack': return BackpackSticker;
      case 'sneakers': return SneakersSticker;
      case 'wash_hands': return WashHandsSticker;
      case 'toothbrush':
      default:
        return ToothbrushSticker;
    }
  };

  const getFirstThenSticker = (iconKey?: string) => {
    switch (iconKey) {
      case 'sneakers': return SneakersSticker;
      case 'wash_hands': return WashHandsSticker;
      case 'backpack': return BackpackSticker;
      case 'bubbles': return FidgetBubblesSticker;
      case 'lego': return FavLegoSticker;
      case 'snack': return FavSandwichSticker;
      case 'play': return FavLegoSticker;
      case 'toothbrush':
      default:
        return ToothbrushSticker;
    }
  };

  const renderSlotContent = (slot: WidgetSlotConfig, slotIndex: number) => {
    switch (slot.moduleType) {
      case 'quick-aac': {
        const tiles = slot.aacTiles || [];
        const isDual = tiles.length <= 2;
        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Volume2}
              title={slot.customTitle || 'Quick AAC'}
              badge="Tap to Speak"
              tone="amber"
            />

            <div className={`grid ${isDual ? 'grid-cols-2 gap-2' : 'grid-cols-2 gap-1.5 sm:gap-2'} w-full flex-1 items-center min-h-0 my-0.5`}>
              {tiles.map((tile) => {
                const StickerIcon = getAacSticker(tile.iconKey);

                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={(e) => handleAacTileClick(e, tile.label)}
                    className="p-1 sm:p-1.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border-2 border-stone-200/90 dark:border-slate-700 shadow-xs hover:border-amber-400 active:scale-95 transition-all flex flex-col items-center justify-center text-center gap-1 cursor-pointer group h-full min-h-[46px]"
                  >
                    <div className="w-6 h-6 shrink-0 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <StickerIcon className="w-full h-full object-contain" />
                    </div>
                    <span className="text-[10px] sm:text-xs font-black text-slate-900 dark:text-white leading-tight text-center break-words px-0.5 max-w-full">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'routine-pacer': {
        const routineTitle = slot.routineTitle || 'Brush Teeth';
        const routineStep = slot.routineStepText || 'Step 2 of 4';
        const routineMins = slot.routineMinutesLeft ?? 5;
        const RoutineSticker = getRoutineSticker(slot.routineIconKey);

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Clock}
              title={slot.customTitle || 'Next Routine'}
              badge={`${routineMins}m Left`}
              tone="emerald"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 flex items-center justify-center mb-1 drop-shadow-xs">
                <RoutineSticker className="w-8 h-8 object-contain" />
              </div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight text-center">
                {routineTitle}
              </h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold text-center">
                {routineStep}
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => handleActionClick(e, 'celebration')}
              className="w-full h-8 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <Check className="w-3.5 h-3.5 stroke-3" />
              <span>Done</span>
            </button>
          </div>
        );
      }

      case 'first-then': {
        const firstTitle = slot.firstTask?.title || 'Brushing';
        const FirstSticker = getFirstThenSticker(slot.firstTask?.iconKey || 'toothbrush');
        const thenTitle = slot.thenReward?.title || 'Play Time';
        const ThenSticker = getFirstThenSticker(slot.thenReward?.iconKey || 'bubbles');

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={ArrowRight}
              title={slot.customTitle || 'First • Then'}
              badge="Step 1 of 2"
              tone="indigo"
            />

            <div className="flex items-center justify-between gap-1.5 my-auto w-full py-0.5">
              {/* First Task */}
              <div className="flex-1 p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800/80 flex flex-col items-center text-center">
                <span className="text-[9px] font-black uppercase text-indigo-700 dark:text-indigo-400 block mb-0.5">First</span>
                <FirstSticker className="w-6 h-6 object-contain my-0.5" />
                <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 leading-tight">{firstTitle}</span>
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />

              {/* Then Task */}
              <div className="flex-1 p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800/80 flex flex-col items-center text-center">
                <span className="text-[9px] font-black uppercase text-emerald-700 dark:text-emerald-400 block mb-0.5">Then</span>
                <ThenSticker className="w-6 h-6 object-contain my-0.5" />
                <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 leading-tight">{thenTitle}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleActionClick(e, 'celebration')}
              className="w-full h-8 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <Check className="w-3.5 h-3.5 stroke-3" />
              <span>Next Step</span>
            </button>
          </div>
        );
      }

      case 'digital-id': {
        const contactName = slot.emergencyContactName || 'Alex Miller';
        const medicalNote = slot.medicalNote || 'Autistic • Uses AAC';

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={ShieldAlert}
              title={slot.customTitle || 'Safety ID'}
              badge="Active SOS"
              pulseDot={true}
              tone="rose"
            />

            <div className="flex items-center gap-2 my-auto p-1.5 sm:p-2 rounded-xl bg-white dark:bg-slate-800 border border-rose-200/80 dark:border-rose-800/60 w-full">
              <IdCardSticker className="w-8 h-8 object-contain shrink-0" />
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">{contactName}</h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold truncate">{medicalNote}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleActionClick(e, 'tap')}
              className="w-full h-8 px-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
            >
              <Phone className="w-3.5 h-3.5 fill-current" />
              <span className="truncate">{slot.emergencyPhone || 'Call Caregiver'}</span>
            </button>
          </div>
        );
      }

      case 'soundscape': {
        const track = slot.soundscapeTrack || 'rain';
        let trackLabel = 'Gentle Rain';
        if (track === 'ocean') trackLabel = 'Ocean Waves';
        else if (track === 'brown-noise') trackLabel = 'Brown Noise';
        else if (track === 'forest') trackLabel = 'Forest Wind';

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Music}
              title={slot.customTitle || 'Soundscape'}
              badge={trackLabel}
              tone="teal"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="w-9 h-9 rounded-2xl bg-teal-100 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center mb-1">
                <FavMusicSticker className="w-7 h-7 object-contain" />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">{trackLabel}</h4>
              {/* Animated Waveform Bars */}
              <div className="flex items-center justify-center gap-0.5 mt-1 h-3.5">
                {[40, 75, 55, 90, 60, 80, 45, 70].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-1 bg-teal-500 rounded-full animate-pulse"
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleActionClick(e, 'tap')}
              className="w-full h-8 px-3 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Calm</span>
            </button>
          </div>
        );
      }

      case 'calm-meter': {
        const pace = slot.breathPaceSeconds || 4;

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Wind}
              title={slot.customTitle || 'Calm Breath'}
              badge={`Box ${pace}s`}
              tone="sky"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-950/60 border-2 border-sky-300 flex items-center justify-center mb-1">
                <BreathingCloudSticker className="w-7 h-7 object-contain" />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-white">Breathe In</h4>
              <div className="w-full bg-sky-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-1">
                <div className="bg-sky-500 h-full w-2/3 rounded-full animate-pulse" />
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleActionClick(e, 'tap')}
              className="w-full h-8 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Breathe ({pace}s)</span>
            </button>
          </div>
        );
      }

      case 'spoon-budget': {
        const total = slot.totalSpoons || 5;
        const active = slot.activeSpoons || total;

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={BatteryCharging}
              title={slot.customTitle || 'Energy Spoons'}
              badge={`${active} / ${total} Spoons`}
              tone="amber"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="flex items-center justify-center gap-1 my-1">
                {Array.from({ length: total }, (_, i) => i + 1).map((s) => (
                  <div key={s} className={`w-5 h-5 flex items-center justify-center ${s > active ? 'opacity-30' : ''}`}>
                    <SpoonSticker className="w-full h-full object-contain" />
                  </div>
                ))}
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-white">{active} Spoons Active</h4>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Energy Good</p>
            </div>

            <div className="w-full h-8 px-2 rounded-xl bg-amber-500/15 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/60 flex items-center justify-center gap-1.5 text-amber-900 dark:text-amber-200 font-black text-xs shrink-0">
              <BatteryCharging className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Sensory Rested</span>
            </div>
          </div>
        );
      }

      default:
        return (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center">
            <Plus className="w-6 h-6 text-slate-400 mb-1" />
            <span className="text-xs font-bold text-slate-500">Tap to Add Module</span>
          </div>
        );
    }
  };

  const getContainerThemeClasses = () => {
    switch (widget.themeId) {
      case 'theme-turtle':
        return 'bg-[#F2F9F5] dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800';
      case 'theme-dino':
        return 'bg-[#FAF5EE] dark:bg-stone-900/60 border-amber-300 dark:border-amber-800';
      case 'theme-frog':
        return 'bg-[#F5FAF0] dark:bg-lime-950/50 border-lime-300 dark:border-lime-800';
      case 'theme-slate':
        return 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700';
      case 'theme-classic':
      default:
        return 'bg-[#FAF7EE] dark:bg-slate-900 border-stone-200/90 dark:border-slate-700';
    }
  };

  // Layout sizing containers
  const getContainerClasses = () => {
    const themeClass = getContainerThemeClasses();
    switch (widget.size) {
      case 'small':
        return `w-full max-w-[280px] aspect-square rounded-[2rem] p-3 sm:p-3.5 shadow-lg border-2 ${themeClass} flex flex-col items-center justify-center`;
      case 'medium':
        return `w-full max-w-[580px] rounded-[2rem] p-3 sm:p-3.5 shadow-lg border-2 ${themeClass} grid grid-cols-1 min-[480px]:grid-cols-2 gap-2.5 sm:gap-3`;
      case 'large':
        return `w-full max-w-[560px] aspect-square rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-3`;
      case 'tablet_xl':
        return `w-full max-w-5xl rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3`;
    }
  };

  return (
    <div className={`relative ${getContainerClasses()} ${className}`}>
      {widget.slots.map((slot, index) => {
        const isSelected = activeSlotIndex === index;
        return (
          <div
            key={slot.slotId || index}
            onClick={() => onSlotClick && onSlotClick(index)}
            className={`w-full h-full rounded-2xl bg-white/95 dark:bg-slate-800/95 border-2 transition-all relative overflow-hidden flex flex-col justify-between min-h-[178px] ${
              isSelected
                ? 'border-amber-500 ring-4 ring-amber-400/30 shadow-md'
                : 'border-stone-200/80 dark:border-slate-700 hover:border-amber-300'
            } ${onSlotClick ? 'cursor-pointer hover:scale-[1.01]' : ''}`}
          >
            {renderSlotContent(slot, index)}
          </div>
        );
      })}
    </div>
  );
};
