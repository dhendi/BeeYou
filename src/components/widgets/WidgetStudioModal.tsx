import React, { useState, useEffect } from 'react';
import {
  WidgetConfig,
  WidgetSize,
  WidgetModuleType,
  AVAILABLE_MODULES,
  DEFAULT_AAC_TILES,
  WIDGET_THEMES,
  CURATED_PRESETS,
  CuratedWidgetPreset,
} from '../../types/widgets';
import { isTabletDevice } from '../../utils/deviceHelper';
import {
  getActiveWidget,
  saveWidget,
  isAutoScheduleEnabled,
  setAutoScheduleEnabled,
  getTimeOfDayProfile,
  getMorningPresetWidget,
  getSchoolPresetWidget,
  getBedtimePresetWidget,
} from '../../services/widgetService';
import { syncNativeWidgets } from '../../services/nativeWidgetSyncService';
import { useApp } from '../../context/AppContext';
import { WidgetCardRenderer } from './WidgetCardRenderer';
import { AddToHomeScreenGuideModal } from './AddToHomeScreenGuideModal';
import {
  X,
  Check,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Smartphone,
  Palette,
  Wifi,
  Battery,
  Lock,
  Shield,
  Clock,
  Sun,
  Sunrise,
  Moon,
  Watch,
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
  MoodHappySticker,
  CountdownTimerSticker,
  ConnectHeartSticker,
} from '../icons/JournalStickers';

interface WidgetStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WidgetStudioModal: React.FC<WidgetStudioModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { userPersona, userAgeGroup, userRole, setChildView, setShowPieTimerModal, setShowAboutMeModal } = useApp();
  const isAdult = userPersona === 'adult' || userAgeGroup === 'adult' || userRole === 'independent_adult' || userRole === 'caregiver';

  const [isTablet, setIsTablet] = useState<boolean>(() => isTabletDevice());
  const [autoSchedule, setAutoSchedule] = useState<boolean>(() => isAutoScheduleEnabled());
  const [timeOfDayPhase, setTimeOfDayPhase] = useState<'custom' | 'morning' | 'school' | 'bedtime'>('custom');
  
  // 4-Step Wizard State: 1 = Size, 2 = Features, 3 = Preview, 4 = Accepted on Home Screen
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedSize, setSelectedSize] = useState<WidgetSize>('medium');
  const [selectedFeatures, setSelectedFeatures] = useState<WidgetModuleType[]>([]);
  const [currentWidget, setCurrentWidget] = useState<WidgetConfig>(() => getActiveWidget('medium'));
  const [activeThemeId, setActiveThemeId] = useState<string>('theme-classic');
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  useModalBackHandler(isOpen, onClose);

  const handleWidgetNavigate = (target: string) => {
    playChime('tap');
    onClose();
    if (target === 'aac') {
      setChildView('aac');
    } else if (target === 'my-routine' || target === 'schedule') {
      setChildView('my-routine');
    } else if (target === 'pie-timer' || target === 'timer') {
      setShowPieTimerModal(true);
    } else if (target === 'id-card' || target === 'sos') {
      setShowAboutMeModal(true);
    }
  };

  const handleSelectTimePhase = (phase: 'morning' | 'school' | 'bedtime' | 'custom') => {
    playChime('tap');
    setTimeOfDayPhase(phase);
    if (phase === 'morning') {
      setCurrentWidget(getMorningPresetWidget());
    } else if (phase === 'school') {
      setCurrentWidget(getSchoolPresetWidget());
    } else if (phase === 'bedtime') {
      setCurrentWidget(getBedtimePresetWidget());
    } else {
      setCurrentWidget(getActiveWidget(selectedSize));
    }
  };

  const handleToggleAutoSchedule = () => {
    playChime('tap');
    const next = !autoSchedule;
    setAutoSchedule(next);
    setAutoScheduleEnabled(next);
    if (next) {
      const currentPhase = getTimeOfDayProfile();
      setCurrentWidget(currentPhase.widget);
      setTimeOfDayPhase(currentPhase.profileId === 'default' ? 'custom' : currentPhase.profileId);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setIsTablet(isTabletDevice());
    }
    const handleResize = () => setIsTablet(isTabletDevice());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

  // Constrain phone viewport to phone sizes
  useEffect(() => {
    if (!isTablet && selectedSize === 'tablet_xl') {
      setSelectedSize('medium');
    }
  }, [isTablet, selectedSize]);

  // Max features based on chosen footprint
  const getMaxFeaturesForSize = (size: WidgetSize): number => {
    switch (size) {
      case 'small': return 1;
      case 'medium': return 2;
      case 'large': return 4;
      case 'tablet_xl': return 4;
    }
  };

  const maxFeatures = getMaxFeaturesForSize(selectedSize);

  // Sync selected features if size decreases
  useEffect(() => {
    if (selectedFeatures.length > maxFeatures) {
      setSelectedFeatures((prev) => prev.slice(0, maxFeatures));
    }
  }, [maxFeatures, selectedFeatures.length]);

  if (!isOpen) return null;

  // Build slots from selected features
  const constructSlotsFromFeatures = (features: WidgetModuleType[]) => {
    return features.map((feat, idx) => {
      switch (feat) {
        case 'quick-aac':
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
            aacTiles: DEFAULT_AAC_TILES,
          };
        case 'routine-pacer':
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
            routineTitle: 'Brush Teeth',
            routineStepText: 'Step 1 of 4',
            routineMinutesLeft: 3,
            routineIconKey: 'toothbrush' as const,
          };
        case 'first-then':
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
            firstTask: { title: 'Shoes On', iconKey: 'sneakers' as const },
            thenReward: { title: 'Play Time', iconKey: 'bubbles' as const },
          };
        case 'digital-id':
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
            emergencyContactName: '',
            emergencyPhone: '',
            medicalNote: 'Autistic • Uses AAC Speech',
            emergencyActionType: 'both' as const,
          };
        case 'pie-timer':
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
            pieTimerMinutes: 10,
          };
        case 'calm-meter':
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
            breathPaceSeconds: 4,
          };
        case 'soundscape':
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
            soundscapeTrack: 'rain' as const,
          };
        case 'spoon-budget':
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
            totalSpoons: 5,
            activeSpoons: 5,
          };
        case 'haptic-fidget':
        case 'mood-checkin':
        default:
          return {
            slotId: `slot-${idx}`,
            moduleType: feat,
          };
      }
    });
  };

  // Toggle feature selection in Step 2
  const handleToggleFeature = (type: WidgetModuleType) => {
    playChime('tap');
    if (selectedFeatures.includes(type)) {
      setSelectedFeatures((prev) => prev.filter((t) => t !== type));
    } else {
      if (selectedFeatures.length >= maxFeatures) {
        if (maxFeatures === 1) {
          setSelectedFeatures([type]);
        } else {
          setSelectedFeatures((prev) => [...prev.slice(1), type]);
        }
      } else {
        setSelectedFeatures((prev) => [...prev, type]);
      }
    }
  };

  // Move from Step 1 to Step 2
  const handleStep1Next = () => {
    playChime('tap');
    if (selectedFeatures.length > maxFeatures) {
      setSelectedFeatures(selectedFeatures.slice(0, maxFeatures));
    }
    setWizardStep(2);
  };

  // Move from Step 2 to Step 3 (Preview)
  const handleStep2Next = () => {
    if (selectedFeatures.length === 0) return;
    playChime('tap');
    const slots = constructSlotsFromFeatures(selectedFeatures);
    const updated: WidgetConfig = {
      id: `widget-${selectedSize}-${Date.now()}`,
      name: `Custom ${selectedSize.toUpperCase()} Widget`,
      size: selectedSize,
      themeId: activeThemeId,
      slots,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setCurrentWidget(updated);
    setWizardStep(3);
  };

  // Move from Step 3 to Step 4 (Accept & Show Outside App)
  const handleAcceptWidget = () => {
    playChime('complete');
    const finalWidget = {
      ...currentWidget,
      themeId: activeThemeId,
      updatedAt: new Date().toISOString(),
    };
    saveWidget(finalWidget);
    setCurrentWidget(finalWidget);
    syncNativeWidgets({ smartStackEnabled: autoSchedule }).catch(() => {});
    setWizardStep(4);
  };

  // 1-Tap Preset Loader (shortcut)
  const handleApplyPreset = (preset: CuratedWidgetPreset) => {
    playChime('complete');
    setSelectedSize(preset.size);
    setActiveThemeId(preset.themeId);
    setSelectedFeatures(preset.slots.map((s) => s.moduleType));
    setCurrentWidget({
      id: `widget-${preset.size}-${Date.now()}`,
      name: preset.name,
      size: preset.size,
      themeId: preset.themeId,
      slots: [...preset.slots],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setWizardStep(3); // Jump straight to preview
  };

  const getModuleIcon = (type: WidgetModuleType) => {
    switch (type) {
      case 'quick-aac': return <QuickPhrasesSticker className="w-6 h-6 object-contain" />;
      case 'routine-pacer': return <ScheduleCalendarSticker className="w-6 h-6 object-contain" />;
      case 'first-then': return <DecisionWheelSticker className="w-6 h-6 object-contain" />;
      case 'digital-id': return <IdCardSticker className="w-6 h-6 object-contain" />;
      case 'soundscape': return <FavMusicSticker className="w-6 h-6 object-contain" />;
      case 'calm-meter': return <BreathingCloudSticker className="w-6 h-6 object-contain" />;
      case 'spoon-budget': return <SpoonSticker className="w-6 h-6 object-contain" />;
      case 'mood-checkin': return <MoodHappySticker className="w-6 h-6 object-contain" />;
      case 'haptic-fidget': return <FidgetBubblesSticker className="w-6 h-6 object-contain" />;
      case 'pie-timer': return <CountdownTimerSticker className="w-6 h-6 object-contain" />;
      case 'caregiver-comm': return <ConnectHeartSticker className="w-6 h-6 object-contain" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="widget-studio-title"
    >
      <div className="relative w-full max-w-2xl bg-[#FAF7EE] dark:bg-slate-900 border-2 border-[#E8E2D2] dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Top Handle on Mobile */}
        <div className="sm:hidden flex justify-center pt-2 pb-0.5">
          <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-slate-700" />
        </div>

        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 border-b border-[#E8E2D2] dark:border-slate-800 flex items-center justify-between gap-3 bg-[#FAF7EE]/90 dark:bg-slate-900/90 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-amber-400/30 flex items-center justify-center shrink-0 p-1 shadow-2xs">
              <DecisionWheelSticker className="w-6 h-6 object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="widget-studio-title" className="text-base font-black text-slate-900 dark:text-white truncate">
                  Widget Studio Builder
                </h2>
                {!isAdult && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                    <Lock className="w-2.5 h-2.5" /> PIN Protected
                  </span>
                )}
              </div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                Design custom widgets for your device home screen
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                window.location.hash = '#/wrist';
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 shadow-sm transition shrink-0"
              title="Preview Wear OS & Apple Watch Companion"
              aria-label="Preview Wear OS & Apple Watch Companion"
            >
              <Watch className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Watch Companion</span>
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

        {/* 4-Step Wizard Progress Breadcrumb Bar */}
        <div className="px-4 sm:px-6 py-2 bg-stone-100/90 dark:bg-slate-800/60 border-b border-stone-200/80 dark:border-slate-800 shrink-0">
          <div className="flex items-center justify-between gap-1 text-[11px] font-black">
            {[
              { num: 1, label: '1. Size' },
              { num: 2, label: '2. Features' },
              { num: 3, label: '3. Preview' },
              { num: 4, label: '4. Home Screen' },
            ].map((st) => {
              const isActive = wizardStep === st.num;
              const isPast = wizardStep > st.num;
              return (
                <button
                  key={st.num}
                  type="button"
                  disabled={st.num > wizardStep && wizardStep !== 4}
                  onClick={() => {
                    playChime('tap');
                    setWizardStep(st.num as any);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : isPast
                      ? 'text-emerald-700 dark:text-emerald-400 hover:bg-stone-200 dark:hover:bg-slate-700'
                      : 'text-stone-400 dark:text-slate-600 cursor-not-allowed'
                  }`}
                >
                  {isPast ? <Check className="w-3 h-3 stroke-3" /> : <span>{st.num}</span>}
                  <span className="hidden sm:inline">{st.label.replace(/^\d+\.\s*/, '')}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body: Content Depends on Wizard Step */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">

          {/* ========================================================================= */}
          {/* STEP 1: CHOOSE FOOTPRINT SIZE */}
          {/* ========================================================================= */}
          {wizardStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="text-left">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Step 1: Choose Widget Size
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  Pick how much space you want this widget to occupy on the device home screen.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'small',
                    label: 'Small 2×2',
                    desc: 'Compact single tile',
                    capacity: '1 Feature',
                    badge: 'Single Focus',
                  },
                  {
                    id: 'medium',
                    label: 'Medium 4×2',
                    desc: 'Dual split or wide banner',
                    capacity: '1 or 2 Features (Fills 100%)',
                    badge: 'Most Popular',
                  },
                  {
                    id: 'large',
                    label: 'Large 4×4',
                    desc: 'Dynamic command hub',
                    capacity: '1 to 4 Features (Fills 100%)',
                    badge: 'Complete Hub',
                  },
                  ...(isTablet ? [{
                    id: 'tablet_xl',
                    label: 'Tablet XL',
                    desc: 'Wide command bar',
                    capacity: '1 to 4 Features (Fills 100%)',
                    badge: 'Tablet Optimized',
                  }] : []),
                ].map((s) => {
                  const isSelected = selectedSize === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        playChime('tap');
                        setSelectedSize(s.id as WidgetSize);
                      }}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between h-32 group ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 ring-2 ring-amber-400/40 shadow-xs'
                          : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 hover:border-amber-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-stone-100 dark:bg-slate-700 text-stone-700 dark:text-stone-300">
                          {s.badge}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-amber-600 fill-current" />}
                      </div>

                      <div>
                        <div className="text-sm font-black text-slate-900 dark:text-white group-hover:text-amber-600 transition-colors">
                          {s.label}
                        </div>
                        <div className="text-xs text-slate-500 font-semibold">{s.desc}</div>
                      </div>

                      <div className="text-[11px] font-black text-amber-700 dark:text-amber-300">
                        {s.capacity}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quick Preset Shortcut Option */}
              <div className="pt-2 border-t border-stone-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-slate-500 block mb-2">
                  Or start from a ready-made template:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CURATED_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleApplyPreset(p)}
                      className="p-2 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:border-amber-400 text-left transition cursor-pointer"
                    >
                      <div className="text-[10px] font-black text-amber-700 dark:text-amber-300 uppercase">{p.badge}</div>
                      <div className="text-xs font-black text-slate-900 dark:text-white truncate">{p.name}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 2: CHOOSE FEATURES (SINGLE OR MULTIPLE) */}
          {/* ========================================================================= */}
          {wizardStep === 2 && (
            <div className="space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Step 2: Choose Features
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    Pick 1 to {maxFeatures} tools for your {selectedSize.toUpperCase()} widget.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-400/40">
                  {selectedFeatures.length} / {maxFeatures} Selected
                </span>
              </div>

              {/* Dynamic Expansion Tip */}
              <div className="px-3.5 py-2.5 rounded-2xl bg-amber-500/10 dark:bg-amber-950/30 border border-amber-400/40 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200 font-bold">
                <Check className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 stroke-3" />
                <span>
                  {selectedFeatures.length === 1
                    ? `1 feature chosen: It dynamically expands to fill 100% of your ${selectedSize === 'medium' ? '4×2 banner' : selectedSize === 'large' ? '4×4 hub' : 'widget'} with rich content!`
                    : selectedFeatures.length === 2 && selectedSize === 'large'
                    ? '2 features chosen: They dynamically fill your 4×4 widget as two full-width stacked banners!'
                    : selectedFeatures.length === 3 && selectedSize === 'large'
                    ? '3 features chosen: Top slot spans the full width and bottom 2 fill equal quadrants with zero empty space!'
                    : `Features automatically adapt to fill the entire widget with zero blank space.`}
                </span>
              </div>

              {/* Grid of 10 Features with Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.entries(AVAILABLE_MODULES) as [WidgetModuleType, any][]).map(([type, meta]) => {
                  const isSelected = selectedFeatures.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleToggleFeature(type)}
                      className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 shadow-xs ring-1 ring-amber-400/30'
                          : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 hover:border-amber-300'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs">
                        {getModuleIcon(type)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                            {meta.name}
                          </h4>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-stone-100 dark:bg-slate-700 text-stone-600 dark:text-stone-300 shrink-0">
                            {meta.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold line-clamp-1 mt-0.5">
                          {meta.description}
                        </p>
                      </div>

                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-amber-500 border-amber-500 text-slate-950'
                          : 'border-stone-300 dark:border-slate-600'
                      }`}>
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 3: PREVIEW & CUSTOMIZE */}
          {/* ========================================================================= */}
          {wizardStep === 3 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Step 3: Live Preview
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    Test your widget modules directly. Everything is live and interactive.
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400">Palette:</span>
                  <div className="flex items-center gap-1">
                    {WIDGET_THEMES.slice(0, 4).map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          playChime('tap');
                          setActiveThemeId(th.id);
                          setCurrentWidget((w) => ({ ...w, themeId: th.id }));
                        }}
                        className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${th.bg} ${th.border} ${
                          activeThemeId === th.id ? 'scale-125 ring-2 ring-amber-500' : 'hover:scale-110'
                        }`}
                        title={th.name}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Option 3: Time-of-Day Adaptive "Smart Stack" */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">
                        Time-of-Day Adaptive "Smart Stack"
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Automatically changes widget tools based on time of day and routine
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleAutoSchedule}
                    className={`px-3 py-1 rounded-full text-xs font-black transition-all cursor-pointer border ${
                      autoSchedule
                        ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                        : 'bg-stone-200 text-stone-700 border-stone-300'
                    }`}
                  >
                    {autoSchedule ? 'Smart Stack ON' : 'Manual Stack'}
                  </button>
                </div>

                {/* 3 Time Phases Selector / Simulator */}
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  {[
                    { id: 'morning', label: '7:00–9:00 AM', title: 'Morning Stack', sub: 'Morning Routine • Breakfast AAC • Visual Timer', icon: Sunrise },
                    { id: 'school', label: '9:00 AM–3:00 PM', title: 'School & Focus', sub: 'Breathing Pacer • Soundscapes • Break AAC', icon: Sun },
                    { id: 'bedtime', label: '7:00–9:00 PM', title: 'Evening Bedtime', sub: 'Bedtime Checklist • Night Noise • Mood Check-in', icon: Moon },
                  ].map((phase) => {
                    const Icon = phase.icon;
                    const isPhaseActive = timeOfDayPhase === phase.id;
                    return (
                      <button
                        key={phase.id}
                        type="button"
                        onClick={() => handleSelectTimePhase(phase.id as any)}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isPhaseActive
                            ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-500 text-amber-950 dark:text-amber-200 ring-1 ring-amber-400'
                            : 'bg-stone-50 dark:bg-slate-900 border-stone-200 dark:border-slate-700 hover:border-amber-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="text-[9px] font-black uppercase text-amber-800 dark:text-amber-300">
                            {phase.id}
                          </span>
                        </div>
                        <div className="text-[11px] font-black mt-1 text-slate-900 dark:text-white truncate">
                          {phase.title}
                        </div>
                        <div className="text-[9px] font-bold text-amber-700 dark:text-amber-400 truncate">
                          {phase.label}
                        </div>
                        <div className="text-[9px] text-slate-500 font-semibold truncate mt-0.5">
                          {phase.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* The Live Interactive Widget Card */}
              <div className="w-full flex items-center justify-center p-3 sm:p-5 rounded-3xl bg-[#F4EFE6] dark:bg-slate-950/60 border border-[#E0D8C5] dark:border-slate-800 shadow-inner">
                <WidgetCardRenderer
                  widget={{
                    ...currentWidget,
                    themeId: activeThemeId,
                  }}
                  interactive={true}
                  onNavigate={handleWidgetNavigate}
                />
              </div>

              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-300 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Modules are fully responsive. You can test speech, routines, and timers right now.</span>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 4: ACCEPTED & LIVE OUTSIDE THE APP */}
          {/* ========================================================================= */}
          {wizardStep === 4 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border-2 border-emerald-400 text-emerald-600 dark:text-emerald-300 flex items-center justify-center mx-auto mb-1">
                  <Check className="w-6 h-6 stroke-3" />
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Widget Saved & Ready for Your Home Screen!
                </h3>
                <p className="text-xs text-slate-500 font-semibold max-w-md mx-auto">
                  Your custom layout is now active outside the app on your phone / tablet home screen.
                </p>
              </div>

              {/* Simulated Phone Home Screen Mockup Showing Live Widget Outside App */}
              <div className="w-full flex justify-center py-1">
                <div className="w-full max-w-[340px] rounded-[36px] bg-linear-to-b from-sky-400/20 via-amber-200/20 to-indigo-300/30 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 border-4 border-stone-800 dark:border-slate-700 p-3 shadow-2xl flex flex-col items-center">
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
                  <div className="text-center my-1 shrink-0">
                    <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">09:41</div>
                    <div className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Sunday, Nov 1</div>
                  </div>

                  {/* The Live Widget Sitting on Phone Wallpaper */}
                  <div className="w-full my-2 drop-shadow-md">
                    <WidgetCardRenderer
                      widget={currentWidget}
                      interactive={true}
                      onNavigate={handleWidgetNavigate}
                    />
                  </div>

                  {/* App Icons Dock */}
                  <div className="grid grid-cols-4 gap-3 w-full px-2 pt-2 pb-1 shrink-0">
                    {[
                      { name: 'Lumina', bg: 'bg-amber-400 text-slate-950 font-black' },
                      { name: 'Speak', bg: 'bg-sky-500 text-white font-black' },
                      { name: 'Calm', bg: 'bg-emerald-500 text-white font-bold' },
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

                  {/* Home Bar Indicator */}
                  <div className="w-24 h-1 rounded-full bg-slate-400 dark:bg-slate-600 mt-3 mb-1 shrink-0" />
                </div>
              </div>

              {/* Smartwatch Companion Sync Card */}
              <div className="w-full max-w-md mx-auto p-3.5 rounded-2xl bg-slate-900 border border-slate-800 text-white flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-purple-600/30 border border-purple-500/50 flex items-center justify-center shrink-0">
                    <Watch className="w-5 h-5 text-purple-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black uppercase tracking-wider text-purple-300">
                      Smartwatch Sync Ready
                    </div>
                    <div className="text-[11px] text-slate-300 truncate font-medium">
                      Compatible with Wear OS (Galaxy / Pixel) & Apple Watch
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    window.location.hash = '#/wrist';
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition"
                >
                  Open Watch
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Modal Wizard Navigation Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#E8E2D2] dark:border-slate-800 flex items-center justify-between gap-3 bg-[#FAF7EE] dark:bg-slate-900 shrink-0">
          <div>
            {wizardStep > 1 && wizardStep < 4 ? (
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setWizardStep((prev) => (prev - 1) as any);
                }}
                className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-xs flex items-center gap-1.5 hover:bg-stone-50 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-xs hover:bg-stone-50 transition cursor-pointer"
              >
                Close
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {wizardStep === 1 && (
              <button
                type="button"
                onClick={handleStep1Next}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
              >
                <span>Continue to Features</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {wizardStep === 2 && (
              <button
                type="button"
                disabled={selectedFeatures.length === 0}
                onClick={handleStep2Next}
                className={`px-4 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer ${
                  selectedFeatures.length > 0
                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 active:scale-95'
                    : 'bg-stone-300 dark:bg-slate-700 text-stone-500 cursor-not-allowed'
                }`}
              >
                <span>Continue to Preview ({selectedFeatures.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {wizardStep === 3 && (
              <button
                type="button"
                onClick={handleAcceptWidget}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-3" />
                <span>Accept & Add to Home Screen</span>
              </button>
            )}

            {wizardStep === 4 && (
              <>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(true)}
                  className="px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-black text-xs flex items-center gap-1.5 hover:bg-amber-100 transition cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Home Screen Guide</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
                >
                  <span>Done</span>
                </button>
              </>
            )}
          </div>
        </div>

      </div>

      {/* 1-Tap Add to Home Screen & Native Widget Guide */}
      <AddToHomeScreenGuideModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
      />
    </div>
  );
};
