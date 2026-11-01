import React, { useState, useEffect } from 'react';
import {
  WidgetConfig,
  WidgetSize,
  WidgetModuleType,
  AVAILABLE_MODULES,
  DEFAULT_AAC_TILES,
  AAC_TILE_CATALOG,
  ROUTINE_PRESETS,
  FIRST_TASK_OPTIONS,
  THEN_REWARD_OPTIONS,
  SOUNDSCAPE_TRACKS,
  WIDGET_THEMES,
  QuickAacTile,
  CURATED_PRESETS,
  CuratedWidgetPreset,
} from '../../types/widgets';
import { isTabletDevice } from '../../utils/deviceHelper';
import {
  getActiveWidget,
  saveWidget,
  createBlankWidget,
  loadWidgetProfiles,
  saveWidgetProfiles,
  WidgetProfile,
  getActiveProfileId,
  setActiveProfileId,
} from '../../services/widgetService';
import { getChildName, logCaregiverMoodCheckin } from '../../services/caregiverDailyLog';
import { WidgetCardRenderer } from './WidgetCardRenderer';
import { AddToHomeScreenGuideModal } from './AddToHomeScreenGuideModal';
import {
  X,
  Check,
  Save,
  RotateCcw,
  Palette,
  LayoutGrid,
  Plus,
  Type,
  Sliders,
  Smartphone,
  ArrowLeftRight,
  Wifi,
  Battery,
  Eye,
  Layers,
  Bookmark,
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
  ToothbrushSticker,
  FavSandwichSticker,
  FavLegoSticker,
  TeddyBearSticker,
  QuietTimeSticker,
  SneakersSticker,
  BackpackSticker,
  WashHandsSticker,
  FavHelpSosSticker,
  FavWaterSticker,
  FavQuietBreakSticker,
  ToiletSticker,
  MoodHappySticker,
  MoodCalmSticker,
  MoodUnsureSticker,
  MoodSleepySticker,
  CountdownTimerSticker,
  MorningToastSticker,
  AppleSticker,
  FavOutsideSticker,
  ReadingBookSticker,
  TabletIpadSticker,
  FavLoveHeartSticker,
  FavRestTiredSticker,
  FavStopSticker,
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
  const [studioTab, setStudioTab] = useState<'customize' | 'module' | 'theme'>('customize');
  const [activeTileEditIndex, setActiveTileEditIndex] = useState<number>(0);
  const [showSavedToast, setShowSavedToast] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  // Studio Preview Mode: 'card' (clean widget) vs 'phone_screen' (device mockup)
  const [previewMode, setPreviewMode] = useState<'card' | 'phone_screen'>('card');

  // Widget Profiles
  const [profiles, setProfiles] = useState<WidgetProfile[]>(() => loadWidgetProfiles());
  const [activeProfileId, setActiveProfile] = useState<string>(() => getActiveProfileId());

  // Custom word state for AAC talker
  const [customWordInput, setCustomWordInput] = useState<string>('');
  const [aacCategoryFilter, setAacCategoryFilter] = useState<'all' | 'needs' | 'food' | 'feelings' | 'activities'>('all');
  const [customWordIcon, setCustomWordIcon] = useState<string>('help');

  useModalBackHandler(isOpen, onClose);

  // Monitor device resize/orientation changes and modal open state
  useEffect(() => {
    if (isOpen) {
      setIsTablet(isTabletDevice());
    }
    const handleResize = () => {
      setIsTablet(isTabletDevice());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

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
    setActiveTileEditIndex(0);
  }, [selectedSize]);

  if (!isOpen) return null;

  // 1-Tap Curated Preset Loader
  const handleApplyPreset = (preset: CuratedWidgetPreset) => {
    playChime('celebration');
    setSelectedSize(preset.size);
    setCurrentWidget({
      ...currentWidget,
      size: preset.size,
      themeId: preset.themeId,
      name: preset.name,
      slots: [...preset.slots],
      updatedAt: new Date().toISOString(),
    });
    setActiveSlotIndex(0);
    setActiveTileEditIndex(0);
  };

  // Slot Reorder & Swap
  const handleSwapSlots = (indexA: number, indexB: number) => {
    if (indexA < 0 || indexB < 0 || indexA >= currentWidget.slots.length || indexB >= currentWidget.slots.length) return;
    playChime('tap');
    const newSlots = [...currentWidget.slots];
    const temp = newSlots[indexA];
    newSlots[indexA] = newSlots[indexB];
    newSlots[indexB] = temp;
    setCurrentWidget({
      ...currentWidget,
      slots: newSlots,
      updatedAt: new Date().toISOString(),
    });
    setActiveSlotIndex(indexB);
  };

  // Profile Switching & Renaming
  const handleSelectProfile = (profileId: string) => {
    playChime('tap');
    setActiveProfile(profileId);
    setActiveProfileId(profileId);
    const target = profiles.find((p) => p.id === profileId);
    if (target) {
      const saved = getActiveWidget(target.size);
      setCurrentWidget({
        ...saved,
        name: target.name,
      });
      setSelectedSize(target.size);
    }
  };

  const handleProfileNameChange = (newName: string) => {
    setCurrentWidget((prev) => ({ ...prev, name: newName }));
    setProfiles((prev) =>
      prev.map((p) => (p.id === activeProfileId ? { ...p, name: newName } : p))
    );
  };

  const handleSizeChange = (newSize: WidgetSize) => {
    playChime('tap');
    setSelectedSize(newSize);
  };

  const handleSelectModuleForSlot = (moduleType: WidgetModuleType) => {
    playChime('tap');
    const newSlots = [...currentWidget.slots];
    if (activeSlotIndex >= 0 && activeSlotIndex < newSlots.length) {
      newSlots[activeSlotIndex] = {
        slotId: newSlots[activeSlotIndex].slotId || `slot-${activeSlotIndex}`,
        moduleType,
        aacTiles: moduleType === 'quick-aac' ? DEFAULT_AAC_TILES : undefined,
      };

      const updated = {
        ...currentWidget,
        slots: newSlots,
        updatedAt: new Date().toISOString(),
      };
      setCurrentWidget(updated);
      setStudioTab('customize');
    }
  };

  const updateActiveSlot = (updater: (prev: typeof currentWidget.slots[0]) => typeof currentWidget.slots[0]) => {
    playChime('tap');
    const newSlots = [...currentWidget.slots];
    if (activeSlotIndex >= 0 && activeSlotIndex < newSlots.length) {
      newSlots[activeSlotIndex] = updater(newSlots[activeSlotIndex]);
      setCurrentWidget({
        ...currentWidget,
        slots: newSlots,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSwapAacTile = (tile: QuickAacTile) => {
    updateActiveSlot((slot) => {
      const currentTiles = slot.aacTiles ? [...slot.aacTiles] : [...DEFAULT_AAC_TILES];
      if (activeTileEditIndex >= 0 && activeTileEditIndex < currentTiles.length) {
        currentTiles[activeTileEditIndex] = tile;
      }
      return {
        ...slot,
        aacTiles: currentTiles,
      };
    });
  };

  const handleApplyCustomWord = () => {
    if (!customWordInput.trim()) return;
    playChime('celebration');
    const customTile: QuickAacTile = {
      id: `custom-${Date.now()}`,
      label: customWordInput.trim(),
      iconKey: customWordIcon,
      color: 'bg-amber-100 text-amber-900 border-amber-300',
      category: 'custom',
    };
    handleSwapAacTile(customTile);
    setCustomWordInput('');
  };

  const handleReset = () => {
    playChime('tap');
    const fresh = createBlankWidget(selectedSize);
    setCurrentWidget(fresh);
    setActiveSlotIndex(0);
    setActiveTileEditIndex(0);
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
      case 'mood-checkin':
        return <MoodHappySticker className="w-6 h-6 object-contain" />;
      case 'haptic-fidget':
        return <FidgetBubblesSticker className="w-6 h-6 object-contain" />;
      case 'pie-timer':
        return <CountdownTimerSticker className="w-6 h-6 object-contain" />;
    }
  };

  const getAacCatalogSticker = (iconKey: string) => {
    switch (iconKey) {
      case 'water': return FavWaterSticker;
      case 'break': return FavQuietBreakSticker;
      case 'bathroom': return ToiletSticker;
      case 'snack': return FavSandwichSticker;
      case 'play': return FavLegoSticker;
      case 'comfort': return TeddyBearSticker;
      case 'quiet': return QuietTimeSticker;
      case 'happy': return MoodHappySticker;
      case 'calm': return MoodCalmSticker;
      case 'anxious': return MoodUnsureSticker;
      case 'tired': return MoodSleepySticker;
      case 'outside': return FavOutsideSticker;
      case 'music': return FavMusicSticker;
      case 'tablet': return TabletIpadSticker;
      case 'book': return ReadingBookSticker;
      case 'walk': return SneakersSticker;
      case 'toast': return MorningToastSticker;
      case 'apple': return AppleSticker;
      case 'love': return FavLoveHeartSticker;
      case 'stop': return FavStopSticker;
      case 'help':
      default:
        return FavHelpSosSticker;
    }
  };

  const activeSlot = currentWidget.slots[activeSlotIndex] || currentWidget.slots[0];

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
                Build and deep-customize widgets for your home screen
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
          {/* Named Widget Profiles & Fast Switcher */}
          <div className="p-3 rounded-2xl bg-stone-100/80 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-amber-600" />
                <span>Widget Profile</span>
              </label>
              <span className="text-[10px] text-slate-500 font-bold">1-tap day-part switching</span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {profiles.map((p) => {
                const isSelected = p.id === activeProfileId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProfile(p.id)}
                    className={`px-3 py-1.5 rounded-xl border-2 text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-xs'
                        : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-300'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-xs font-bold text-slate-500 shrink-0">Name:</span>
              <input
                type="text"
                value={currentWidget.name}
                onChange={(e) => handleProfileNameChange(e.target.value)}
                placeholder="Profile Name (e.g. Morning Routine)"
                className="flex-1 px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs font-black text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Curated 1-Tap Quick-Start Presets */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-600" />
                <span>Curated Quick-Start Presets</span>
              </label>
              <span className="text-[10px] font-bold text-slate-500">Instant complete layouts</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CURATED_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className="p-2.5 rounded-2xl border-2 border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:border-amber-400 text-left transition-all active:scale-95 cursor-pointer shadow-xs group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200">
                      {preset.badge}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{preset.size.toUpperCase()}</span>
                  </div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white truncate group-hover:text-amber-600 transition-colors">
                    {preset.name}
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold line-clamp-1 mt-0.5">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector Segmented Controls */}
          <div className="space-y-1.5">
            <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Choose Widget Footprint
            </label>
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

              {/* Preview Mode Segmented Control: [Card View] [Phone Screen] */}
              <div className="flex items-center p-0.5 rounded-xl bg-stone-200/80 dark:bg-slate-800 border border-stone-300 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    playChime('tap');
                    setPreviewMode('card');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                    previewMode === 'card'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Card View
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playChime('tap');
                    setPreviewMode('phone_screen');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 transition-all cursor-pointer ${
                    previewMode === 'phone_screen'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Smartphone className="w-3 h-3 text-amber-600" />
                  <span>Phone Screen Preview</span>
                </button>
              </div>
            </div>

            {/* PREVIEW CONTAINER */}
            {previewMode === 'phone_screen' ? (
              /* Simulated Phone Home Screen Mockup */
              <div className="w-full flex justify-center py-2">
                <div className="w-full max-w-[340px] rounded-[36px] bg-linear-to-b from-sky-400/25 via-amber-200/20 to-indigo-300/30 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 border-4 border-stone-800 dark:border-slate-700 p-3 shadow-xl relative overflow-hidden flex flex-col items-center">
                  {/* Status Bar */}
                  <div className="w-full flex items-center justify-between text-[10px] font-black text-slate-700 dark:text-slate-300 px-2 pt-1 pb-2 shrink-0">
                    <span>9:41 AM</span>
                    <div className="w-16 h-3 rounded-full bg-stone-900 dark:bg-slate-800 shrink-0 mx-auto" />
                    <div className="flex items-center gap-1.5">
                      <Wifi className="w-3 h-3" />
                      <Battery className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Device Clock & Date Header */}
                  <div className="text-center my-1.5 shrink-0">
                    <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">09:41</div>
                    <div className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Sunday, Nov 1</div>
                  </div>

                  {/* The Live Widget Rendered on Phone Wallpaper */}
                  <div className="w-full my-2 drop-shadow-md">
                    <WidgetCardRenderer
                      widget={currentWidget}
                      activeSlotIndex={activeSlotIndex}
                      onSlotClick={(idx) => {
                        playChime('tap');
                        setActiveSlotIndex(idx);
                      }}
                    />
                  </div>

                  {/* Simulated App Icons Below Widget */}
                  <div className="grid grid-cols-4 gap-3 w-full px-2 pt-2 pb-1 shrink-0">
                    {[
                      { name: 'Lumina', bg: 'bg-amber-400 text-slate-950 font-black' },
                      { name: 'Speak', bg: 'bg-sky-500 text-white font-black' },
                      { name: 'Calendar', bg: 'bg-emerald-500 text-white font-bold' },
                      { name: 'Music', bg: 'bg-indigo-500 text-white font-bold' },
                    ].map((app, i) => (
                      <div key={i} className="flex flex-col items-center text-center gap-1">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xs shadow-xs ${app.bg}`}>
                          {app.name[0]}
                        </div>
                        <span className="text-[9px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-full">
                          {app.name}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Phone Home Bar */}
                  <div className="w-24 h-1 rounded-full bg-slate-400 dark:bg-slate-600 mt-3 mb-1 shrink-0" />
                </div>
              </div>
            ) : (
              /* Clean Card View */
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
            )}
          </div>

          {/* Slot Switcher Chips */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Select Active Slot
              </label>
              <div className="flex items-center gap-2">
                {currentWidget.slots.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetIdx = (activeSlotIndex + 1) % currentWidget.slots.length;
                      handleSwapSlots(activeSlotIndex, targetIdx);
                    }}
                    className="px-2 py-0.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 text-[10px] font-black flex items-center gap-1 hover:bg-amber-100 transition cursor-pointer"
                    title="Swap with next slot"
                  >
                    <ArrowLeftRight className="w-3 h-3 text-amber-600" />
                    <span>Swap Position</span>
                  </button>
                )}
                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  Editing Slot {activeSlotIndex + 1} of {currentWidget.slots.length}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {currentWidget.slots.map((s, idx) => {
                const meta = AVAILABLE_MODULES[s.moduleType];
                const isSelected = activeSlotIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      setActiveSlotIndex(idx);
                    }}
                    className={`px-3 py-1.5 rounded-xl border-2 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-xs ring-2 ring-amber-400/30'
                        : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-amber-300'
                    }`}
                  >
                    <span>Slot {idx + 1}: {meta?.name || 'Module'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drawer Mode Tabs: [Customize Slot] [Change Module] [Palette Theme] */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-stone-200/60 dark:bg-slate-800/80 border border-stone-300/60 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setStudioTab('customize');
              }}
              className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                studioTab === 'customize'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Customize Options</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setStudioTab('module');
              }}
              className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                studioTab === 'module'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Change Module</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setStudioTab('theme');
              }}
              className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                studioTab === 'theme'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Theme Palette</span>
            </button>
          </div>

          {/* TAB 1: CUSTOMIZE OPTIONS FOR CURRENT MODULE */}
          {studioTab === 'customize' && (
            <div className="p-3.5 rounded-2xl bg-white/80 dark:bg-slate-800/70 border border-stone-200 dark:border-slate-700 space-y-3.5">
              {/* Quick AAC Customizer */}
              {activeSlot.moduleType === 'quick-aac' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">
                        Customize AAC Communication Tiles
                      </h4>
                      <p className="text-[11px] text-slate-500 font-semibold">
                        Pick whichever words you want or type a custom word/phrase for your widget
                      </p>
                    </div>
                  </div>

                  {/* Active Tiles in this slot */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(activeSlot.aacTiles || DEFAULT_AAC_TILES).map((tile, tIdx) => {
                      const isSelectedTile = activeTileEditIndex === tIdx;
                      const Icon = getAacCatalogSticker(tile.iconKey);
                      return (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => {
                            playChime('tap');
                            setActiveTileEditIndex(tIdx);
                          }}
                          className={`p-2 rounded-xl border-2 flex items-center gap-2 transition cursor-pointer ${
                            isSelectedTile
                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 ring-2 ring-amber-400/40'
                              : 'border-stone-200 dark:border-slate-700 bg-stone-50/60 dark:bg-slate-800/60'
                          }`}
                        >
                          <Icon className="w-6 h-6 object-contain shrink-0" />
                          <div className="min-w-0 text-left">
                            <span className="text-[9px] uppercase font-black text-amber-700 dark:text-amber-400 block">
                              Tile {tIdx + 1}
                            </span>
                            <span className="text-xs font-black text-slate-900 dark:text-white truncate block">
                              {tile.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Category Filter Pills */}
                  <div className="pt-2 border-t border-stone-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Choose Word for Tile {activeTileEditIndex + 1}
                      </label>
                      <div className="inline-flex rounded-xl bg-stone-100 dark:bg-slate-800 p-0.5 border border-stone-200 dark:border-slate-700 text-[10px] font-black">
                        {(['all', 'needs', 'food', 'feelings', 'activities'] as const).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              playChime('tap');
                              setAacCategoryFilter(cat);
                            }}
                            className={`px-2 py-0.5 rounded-lg capitalize transition ${
                              aacCategoryFilter === cat
                                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            {cat === 'all' ? 'All' : cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-40 overflow-y-auto pr-1">
                      {AAC_TILE_CATALOG.filter((t) => aacCategoryFilter === 'all' || t.category === aacCategoryFilter).map((tile) => {
                        const Icon = getAacCatalogSticker(tile.iconKey);
                        const isCurrent = (activeSlot.aacTiles || DEFAULT_AAC_TILES)[activeTileEditIndex]?.label.toLowerCase() === tile.label.toLowerCase();
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() => handleSwapAacTile(tile)}
                            className={`p-2 rounded-xl border flex items-center gap-2 transition cursor-pointer text-left ${
                              isCurrent
                                ? 'border-amber-500 bg-amber-500 text-slate-950 font-black'
                                : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-amber-300'
                            }`}
                          >
                            <Icon className="w-5 h-5 object-contain shrink-0" />
                            <span className="text-xs font-black truncate">{tile.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* CUSTOM WORD / PHRASE INPUT - Complete User Customization */}
                  <div className="pt-3 border-t border-stone-200 dark:border-slate-700 space-y-2 bg-amber-50/50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-amber-200/80 dark:border-slate-700">
                    <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-white">
                      <Type className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Type Custom Word / Phrase for Tile {activeTileEditIndex + 1}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customWordInput}
                        onChange={(e) => setCustomWordInput(e.target.value)}
                        placeholder="e.g. Juice, Outside, Hug, iPad, Dog..."
                        className="flex-1 px-3 py-1.5 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-400"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleApplyCustomWord();
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleApplyCustomWord}
                        disabled={!customWordInput.trim()}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-slate-950 font-black text-xs transition cursor-pointer shadow-xs shrink-0"
                      >
                        Set Tile
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Icon:</span>
                      {[
                        { id: 'help', label: 'Help' },
                        { id: 'water', label: 'Drink' },
                        { id: 'snack', label: 'Food' },
                        { id: 'play', label: 'Play' },
                        { id: 'outside', label: 'Outside' },
                        { id: 'music', label: 'Music' },
                        { id: 'tablet', label: 'Tablet' },
                        { id: 'book', label: 'Book' },
                        { id: 'love', label: 'Hug' },
                        { id: 'comfort', label: 'Comfort' },
                      ].map((ic) => {
                        const IcSticker = getAacCatalogSticker(ic.id);
                        const isSel = customWordIcon === ic.id;
                        return (
                          <button
                            key={ic.id}
                            type="button"
                            onClick={() => {
                              playChime('tap');
                              setCustomWordIcon(ic.id);
                            }}
                            className={`p-1 rounded-lg border transition cursor-pointer ${
                              isSel
                                ? 'border-amber-500 bg-amber-100 dark:bg-amber-950 ring-1 ring-amber-400'
                                : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-amber-300'
                            }`}
                            title={ic.label}
                          >
                            <IcSticker className="w-4 h-4 object-contain" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Routine Pacer Customizer */}
              {activeSlot.moduleType === 'routine-pacer' && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Select Routine Task
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      Pick which step to display on the home screen widget
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ROUTINE_PRESETS.map((r) => {
                      const isSelected = (activeSlot.routineTitle || 'Brush Teeth') === r.title;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            updateActiveSlot((s) => ({
                              ...s,
                              routineTitle: r.title,
                              routineStepText: r.step,
                              routineMinutesLeft: r.mins,
                              routineIconKey: r.iconKey,
                            }));
                          }}
                          className={`p-2.5 rounded-xl border-2 flex flex-col items-center text-center gap-1 transition cursor-pointer ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 ring-2 ring-emerald-400/30'
                              : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-300'
                          }`}
                        >
                          <span className="text-xs font-black text-slate-900 dark:text-white">{r.title}</span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">{r.mins}m Duration</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Timer Duration Pills */}
                  <div className="pt-2 border-t border-stone-200 dark:border-slate-700 space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                      Remaining Countdown Minutes
                    </label>
                    <div className="flex items-center gap-2">
                      {[3, 5, 10, 15].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => updateActiveSlot((s) => ({ ...s, routineMinutesLeft: mins }))}
                          className={`flex-1 py-1.5 rounded-xl border-2 text-xs font-black transition cursor-pointer ${
                            (activeSlot.routineMinutesLeft ?? 5) === mins
                              ? 'border-emerald-500 bg-emerald-500 text-slate-950 shadow-xs'
                              : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {mins}m Left
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* First • Then Customizer */}
              {activeSlot.moduleType === 'first-then' && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      First Task & Then Reward
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      Pair an essential activity with an immediate reinforcer
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase text-indigo-700 dark:text-indigo-400 block">
                      First Task:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {FIRST_TASK_OPTIONS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => updateActiveSlot((s) => ({ ...s, firstTask: { title: f.title, iconKey: f.iconKey } }))}
                          className={`p-2 rounded-xl border-2 text-xs font-black transition cursor-pointer ${
                            (activeSlot.firstTask?.title || 'Brushing') === f.title
                              ? 'border-indigo-500 bg-indigo-500 text-white shadow-xs'
                              : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {f.title}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-slate-700">
                    <label className="text-[11px] font-black uppercase text-emerald-700 dark:text-emerald-400 block">
                      Then Reward:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {THEN_REWARD_OPTIONS.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => updateActiveSlot((s) => ({ ...s, thenReward: { title: r.title, iconKey: r.iconKey } }))}
                          className={`p-2 rounded-xl border-2 text-xs font-black transition cursor-pointer ${
                            (activeSlot.thenReward?.title || 'Play Time') === r.title
                              ? 'border-emerald-500 bg-emerald-500 text-slate-950 shadow-xs'
                              : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {r.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Digital Safety ID Customizer */}
              {activeSlot.moduleType === 'digital-id' && (
                <div className="space-y-3.5">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Digital Safety ID & Emergency Call
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      Configure direct phone calling (tel:), in-app alerts, or dual safety actions
                    </p>
                  </div>

                  {/* EMERGENCY ACTION MODE SELECTOR */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase text-slate-600 dark:text-slate-400 block">
                      Emergency Tap Action
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'both', label: 'Dual: Call & In-App Alert', desc: 'Shows both buttons on widget' },
                        { id: 'phone', label: 'Direct Phone Call (tel:)', desc: '1-tap native phone dialer' },
                        { id: 'in_app', label: 'In-App Caregiver SOS', desc: 'Sends app push & peer alert' },
                      ].map((act) => {
                        const isCurrent = (activeSlot.emergencyActionType || 'both') === act.id;
                        return (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => updateActiveSlot((s) => ({ ...s, emergencyActionType: act.id as any }))}
                            className={`p-2.5 rounded-xl border-2 text-left transition cursor-pointer flex flex-col justify-between ${
                              isCurrent
                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 ring-2 ring-rose-400/30'
                                : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-rose-300'
                            }`}
                          >
                            <span className="text-xs font-black text-slate-900 dark:text-white block">{act.label}</span>
                            <span className="text-[10px] text-slate-500 font-semibold block">{act.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* CAREGIVER PHONE NUMBER INPUT */}
                  <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-slate-700">
                    <label className="text-[11px] font-black uppercase text-slate-600 dark:text-slate-400 block">
                      Emergency Phone Number
                    </label>
                    <input
                      type="tel"
                      value={activeSlot.emergencyPhone || ''}
                      onChange={(e) => updateActiveSlot((s) => ({ ...s, emergencyPhone: e.target.value }))}
                      placeholder="e.g. (555) 234-5678"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                    />
                  </div>

                  {/* CAREGIVER CONTACT NAME */}
                  <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-slate-700">
                    <label className="text-[11px] font-black uppercase text-slate-600 dark:text-slate-400 block">
                      Caregiver Name / Preset
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Call Mom', 'Call Dad', 'Call Caregiver'].map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => updateActiveSlot((s) => ({ ...s, emergencyContactName: name }))}
                          className={`p-2 rounded-xl border-2 text-xs font-black transition cursor-pointer ${
                            (activeSlot.emergencyContactName || 'Call Mom') === name
                              ? 'border-rose-500 bg-rose-500 text-white shadow-xs'
                              : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CONDITION NOTICE */}
                  <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-slate-700">
                    <label className="text-[11px] font-black uppercase text-slate-600 dark:text-slate-400 block">
                      Condition Notice
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {['Autistic • Uses AAC', 'Sensory Sensitive', 'Non-Speaking'].map((note) => (
                        <button
                          key={note}
                          type="button"
                          onClick={() => updateActiveSlot((s) => ({ ...s, medicalNote: note }))}
                          className={`p-2 rounded-xl border-2 text-xs font-black transition cursor-pointer ${
                            (activeSlot.medicalNote || 'Autistic • Uses AAC') === note
                              ? 'border-rose-500 bg-rose-500 text-white shadow-xs'
                              : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {note}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Soundscape Customizer */}
              {activeSlot.moduleType === 'soundscape' && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Calming Soundscape Track
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      One-tap audio calming directly from the widget
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {SOUNDSCAPE_TRACKS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateActiveSlot((s) => ({ ...s, soundscapeTrack: t.id as any }))}
                        className={`p-2.5 rounded-xl border-2 text-center transition cursor-pointer ${
                          (activeSlot.soundscapeTrack || 'rain') === t.id
                            ? 'border-teal-500 bg-teal-500 text-white shadow-xs'
                            : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-xs font-black block">{t.label}</span>
                        <span className="text-[10px] opacity-80 block">{t.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Calm Breath Customizer */}
              {activeSlot.moduleType === 'calm-meter' && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Breathing Regulation Rhythm
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      Choose pacing for guided lung regulation
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { pace: 4, label: 'Box 4s (Standard)', desc: '4s Inhale • 4s Exhale' },
                      { pace: 5, label: 'Deep 5s (Relaxing)', desc: '5s Inhale • 5s Exhale' },
                    ].map((p) => (
                      <button
                        key={p.pace}
                        type="button"
                        onClick={() => updateActiveSlot((s) => ({ ...s, breathPaceSeconds: p.pace }))}
                        className={`p-2.5 rounded-xl border-2 text-center transition cursor-pointer ${
                          (activeSlot.breathPaceSeconds || 4) === p.pace
                            ? 'border-sky-500 bg-sky-500 text-white shadow-xs'
                            : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-xs font-black block">{p.label}</span>
                        <span className="text-[10px] opacity-80 block">{p.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Energy Spoons Customizer */}
              {activeSlot.moduleType === 'spoon-budget' && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Daily Spoon Capacity
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      Set total daily sensory energy budget
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { total: 3, label: '3 Spoons', desc: 'Gentle Day' },
                      { total: 5, label: '5 Spoons', desc: 'Standard Day' },
                      { total: 7, label: '7 Spoons', desc: 'Active Day' },
                    ].map((sp) => (
                      <button
                        key={sp.total}
                        type="button"
                        onClick={() => updateActiveSlot((s) => ({ ...s, totalSpoons: sp.total, activeSpoons: sp.total }))}
                        className={`p-2.5 rounded-xl border-2 text-center transition cursor-pointer ${
                          (activeSlot.totalSpoons || 5) === sp.total
                            ? 'border-amber-500 bg-amber-500 text-slate-950 font-black shadow-xs'
                            : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-xs font-black block">{sp.label}</span>
                        <span className="text-[10px] opacity-80 block">{sp.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* MODULE #8: Mood & Emotion Check-in Customizer */}
              {activeSlot.moduleType === 'mood-checkin' && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Mood & Emotion Check-in
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      1-Tap feeling logger that records directly to the caregiver and therapist daily file
                    </p>
                  </div>

                  {/* Daily file live integration info */}
                  <div className="p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 space-y-1.5">
                    <span className="text-[10px] uppercase font-black tracking-wider text-rose-700 dark:text-rose-400 block">
                      Daily File Live Output Format
                    </span>
                    <p className="text-xs font-bold text-rose-950 dark:text-rose-200">
                      &ldquo;{getChildName()} is [feeling] at [time]&rdquo;
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Whenever the user taps Happy, Calm, Anxious, or Tired on the home screen, an entry like &ldquo;{getChildName()} is happy at 10:15 AM&rdquo; is added to the caregiver log and therapist summary.
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                      Test 1-Tap Entry to Daily File
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'happy', label: 'Happy', Icon: MoodHappySticker },
                        { id: 'calm', label: 'Calm', Icon: MoodCalmSticker },
                        { id: 'anxious', label: 'Anxious', Icon: MoodUnsureSticker },
                        { id: 'tired', label: 'Tired', Icon: MoodSleepySticker },
                      ].map((m) => {
                        const IconComp = m.Icon;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              playChime('star');
                              logCaregiverMoodCheckin(m.id);
                              setShowSavedToast(true);
                              setTimeout(() => setShowSavedToast(false), 2000);
                            }}
                            className="p-2.5 rounded-xl border-2 border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-amber-400 flex items-center gap-2 transition cursor-pointer"
                          >
                            <IconComp className="w-5 h-5 object-contain shrink-0" />
                            <span className="text-xs font-black text-slate-900 dark:text-white">Log {m.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE #9: Instant Haptic Fidget Customizer */}
              {activeSlot.moduleType === 'haptic-fidget' && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Instant Bubble Pop Fidget
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      4-bubble silicone popper for calming tactile grounding and sensory focus
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 space-y-1">
                    <span className="text-[10px] uppercase font-black tracking-wider text-sky-700 dark:text-sky-400 block">
                      Sensory Features
                    </span>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      • Tactile sunken 3D pop states with responsive sound click
                    </p>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      • Subtle haptic vibration on mobile devices
                    </p>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      • 1-tap reset button when all 4 bubbles are popped
                    </p>
                  </div>
                </div>
              )}

              {/* MODULE #10: Visual Pie Timer Customizer */}
              {activeSlot.moduleType === 'pie-timer' && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Visual Pie Countdown Timer
                    </h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      Shrinking colored disk designed for pre-readers and visual focus
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                      Choose Timer Duration
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {[5, 10, 15, 20, 30].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => updateActiveSlot((s) => ({ ...s, pieTimerMinutes: mins }))}
                          className={`p-2.5 rounded-xl border-2 text-center transition cursor-pointer ${
                            (activeSlot.pieTimerMinutes || 10) === mins
                              ? 'border-amber-500 bg-amber-500 text-slate-950 font-black shadow-xs'
                              : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="text-xs font-black block">{mins}m</span>
                          <span className="text-[10px] opacity-80 block">Duration</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CHANGE MODULE */}
          {studioTab === 'module' && (
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                Assign Module to Slot {activeSlotIndex + 1}
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {(Object.keys(AVAILABLE_MODULES) as WidgetModuleType[]).map((type) => {
                  const meta = AVAILABLE_MODULES[type];
                  const isCurrent = activeSlot.moduleType === type;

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
          )}

          {/* TAB 3: THEME PALETTE */}
          {studioTab === 'theme' && (
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                Choose Widget Card Theme
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {WIDGET_THEMES.map((th) => {
                  const isSelected = (currentWidget.themeId || 'theme-classic') === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => {
                        playChime('tap');
                        setCurrentWidget({
                          ...currentWidget,
                          themeId: th.id,
                          updatedAt: new Date().toISOString(),
                        });
                      }}
                      className={`p-3 rounded-2xl border-2 flex items-center gap-3 transition cursor-pointer ${
                        isSelected
                          ? 'border-amber-500 ring-2 ring-amber-400/40 shadow-xs bg-white dark:bg-slate-800'
                          : 'border-stone-200 dark:border-slate-800 bg-white/60 dark:bg-slate-800/60 hover:border-amber-300'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full ${th.dot} shadow-xs shrink-0`} />
                      <div className="text-left min-w-0">
                        <span className="text-xs font-black text-slate-900 dark:text-white block truncate">
                          {th.name}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold block">
                          Card Theme
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
              onClick={() => setShowGuideModal(true)}
              className="px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-black text-xs flex items-center gap-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition cursor-pointer"
              title="Add to Home Screen Guide"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Home Screen Guide</span>
              <span className="sm:hidden">Guide</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-xs hover:bg-stone-50 transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Widget</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1-Tap Add to Home Screen & Native Widget Guide */}
      <AddToHomeScreenGuideModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        widgetSize={selectedSize}
      />
    </div>
  );
};
