import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ArrowLeft,
  Volume2, 
  VolumeX, 
  Smartphone, 
  ToggleLeft, 
  Star, 
  Grid, 
  CircleDot,
  Keyboard,
  RotateCw,
  Box,
  Waves,
  Clock,
  Lock,
} from 'lucide-react';
import { t } from '../services/translator';
import { 
  TurtlePondFidgetBubblesSticker, 
  DinoRexSticker, 
  FrogMascotSticker 
} from './icons/JournalStickers';
import { audioEngine, triggerHaptic } from './fidgets/FidgetAudioEngine';
import { getHapticIntensity, setHapticIntensity, HapticIntensity } from '../services/haptics';
import { useModalBackHandler } from '../services/modalBackHandler';
import {
  useStimTimeLimit,
  StimCountdownBadge,
  StimBreakFinishedOverlay,
  formatCountdownMMSS,
} from './common/StimTimeLimitBar';
import { CaregiverLockShield } from './CaregiverLockShield';
import { isAdultUser } from '../utils/personaHelpers';

// Direct synchronous imports eliminate double-lazy loading stutters & offline loading failures
import { PopItToy } from './fidgets/PopItToy';
import { BubbleWrapToy } from './fidgets/BubbleWrapToy';
import { MechanicalClickerToy } from './fidgets/MechanicalClickerToy';
import { PhysicsFidgetSpinnerToy } from './fidgets/PhysicsFidgetSpinnerToy';
import { ToggleSwitchBoardToy } from './fidgets/ToggleSwitchBoardToy';
import { CalmingStarlightToy } from './fidgets/CalmingStarlightToy';
import { FidgetCubeWorryStoneToy } from './fidgets/FidgetCubeWorryStoneToy';

export type FidgetCategory = 'pop' | 'bubblewrap' | 'switches' | 'spinner' | 'toggles' | 'starlight' | 'cube';

export const DigitalFidgetModal: React.FC = () => {
  const {
    showFidgetModal,
    setShowFidgetModal,
    setShowFluidSandboxModal,
    activeTheme,
    userPersona,
    userAgeGroup,
    userRole,
  } = useApp();
  const isAdult = isAdultUser(userPersona, userAgeGroup, userRole);
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';
  const [activeFidget, setActiveFidget] = useState<FidgetCategory>('pop');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [hapticIntensity, setHapticIntensityState] = useState<HapticIntensity>(getHapticIntensity);
  const [hapticEnabled, setHapticEnabled] = useState<boolean>(() => getHapticIntensity() !== 'off');
  const [showTimerPopover, setShowTimerPopover] = useState<boolean>(false);

  const closeSensoryRoom = useCallback(() => {
    setShowFidgetModal(false);
  }, [setShowFidgetModal]);

  const stimTimer = useStimTimeLimit({
    isOpen: showFidgetModal,
    isActiveSession: true,
  });

  useEffect(() => {
    const handleHapticChange = (e: any) => {
      if (e.detail?.intensity) {
        setHapticIntensityState(e.detail.intensity);
        setHapticEnabled(e.detail.intensity !== 'off');
      }
    };
    window.addEventListener('beeyou_haptic_intensity_changed', handleHapticChange);
    return () => window.removeEventListener('beeyou_haptic_intensity_changed', handleHapticChange);
  }, []);

  const handleSelectIntensity = (lvl: HapticIntensity) => {
    setHapticIntensity(lvl);
    setHapticIntensityState(lvl);
    if (lvl === 'off') {
      setHapticEnabled(false);
    } else {
      setHapticEnabled(true);
      triggerHaptic(lvl === 'gentle' ? 14 : lvl === 'strong' ? 38 : 22, true);
    }
  };

  const [, setLangVersion] = useState(0);
  useEffect(() => {
    const handleLangChanged = () => setLangVersion((v) => v + 1);
    window.addEventListener('beeyou_lang_changed', handleLangChanged);
    return () => window.removeEventListener('beeyou_lang_changed', handleLangChanged);
  }, []);

  useModalBackHandler(showFidgetModal, closeSensoryRoom);

  // Keyboard navigation & shortcuts
  useEffect(() => {
    if (!showFidgetModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeSensoryRoom();
      } else if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey) {
        setSoundEnabled((p) => !p);
      } else if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey) {
        setHapticEnabled((p) => !p);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFidgetModal, closeSensoryRoom]);

  if (!showFidgetModal) return null;

  const categories = [
    { id: 'pop' as const, label: 'Pop-It', icon: CircleDot, desc: '3D Silicone Pop-It' },
    { id: 'bubblewrap' as const, label: 'Bubble Wrap', icon: Grid, desc: 'Cellophane Air Sheet' },
    { id: 'switches' as const, label: 'Macro Pad', icon: Keyboard, desc: 'Mechanical Key Switches' },
    { id: 'spinner' as const, label: 'Spinner', icon: RotateCw, desc: 'Physics RPM Gyro' },
    { id: 'toggles' as const, label: 'Switches', icon: ToggleLeft, desc: 'Relays & Sliders' },
    { id: 'starlight' as const, label: 'Starlight', icon: Star, desc: 'Calming Galaxy Flow' },
    { id: 'cube' as const, label: 'Worry Stone', icon: Box, desc: 'Tactile Fidget Cube' },
  ];

  const currentToy = categories.find((c) => c.id === activeFidget) || categories[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Tactile Sensory Room')}
      className="fixed inset-0 z-[200] bg-slate-950/98 backdrop-blur-2xl flex flex-col text-slate-100 select-none animate-in fade-in duration-200"
    >
      {/* Ambient Sensory Aura Background */}
      <div 
        className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${
          isFrogTheme
            ? 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-950/40 via-slate-950 to-slate-950'
            : isTurtleTheme
            ? 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950/40 via-slate-950 to-slate-950'
            : isDinoTheme
            ? 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-green-950/40 via-slate-950 to-slate-950'
            : 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/40 via-slate-950 to-slate-950'
        }`}
      />

      {/* Floating Top Glass Navigation Bar */}
      <header className="relative z-30 pt-[max(0.75rem,calc(env(safe-area-inset-top,0px)+0.5rem))] [@media(max-height:500px)]:pt-[max(0.35rem,calc(env(safe-area-inset-top,0px)+0.2rem))] px-4 py-3 sm:py-4 [@media(max-height:500px)]:py-1.5 flex items-center justify-between border-b border-white/5 backdrop-blur-md shrink-0">
        {/* Left: Exit Sensory Room & Sandbox Shortcut */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={closeSensoryRoom}
            aria-label={t('Exit sensory room')}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 hover:text-white text-xs font-black backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-4 h-4 text-slate-300" />
            <span>{t('Exit')}</span>
            <span className="hidden sm:inline text-[10px] font-mono text-slate-400 opacity-60 ml-0.5">[Esc]</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowFidgetModal(false);
              setShowFluidSandboxModal(true);
            }}
            aria-label={t('Kinetic Sand & Fluid Stim Sandbox')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-200 text-xs font-black backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xs"
            title={t('Open Kinetic Sand & Fluid Stim Sandbox')}
          >
            <Waves className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden md:inline">{t('Stim Sandbox')}</span>
          </button>
        </div>

        {/* Center: Toy Title & Mascot Branding */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            {isTurtleTheme && (
              <div className="w-8 h-8 rounded-xl bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center p-1 shadow-xs shrink-0">
                <TurtlePondFidgetBubblesSticker className="w-full h-full object-contain" />
              </div>
            )}
            {isDinoTheme && (
              <div className="w-8 h-8 rounded-xl bg-green-950/60 border border-green-500/40 flex items-center justify-center p-1 shadow-xs shrink-0">
                <DinoRexSticker className="w-full h-full object-contain" />
              </div>
            )}
            {isFrogTheme && (
              <div className="w-8 h-8 rounded-xl bg-lime-950/60 border border-lime-500/40 flex items-center justify-center p-1 shadow-xs shrink-0">
                <FrogMascotSticker className="w-full h-full object-contain" />
              </div>
            )}

            <div className="text-center">
              <h1 className="text-xs sm:text-sm font-black text-slate-200 tracking-wide flex items-center justify-center gap-1.5">
                <span>{t(currentToy.label)}</span>
                <span className="text-[10px] font-bold text-slate-400 opacity-70 hidden sm:inline">• {t(currentToy.desc)}</span>
              </h1>
            </div>
          </div>

          {/* Prominent Caregiver Timer Pill (PIN Protected for Teen & Child) */}
          <div className="relative">
            {!isAdult ? (
              <CaregiverLockShield
                title={t('Caregiver Playtime Limit')}
                onUnlocked={() => setShowTimerPopover(true)}
                showLockBadge={false}
              >
                <button
                  type="button"
                  data-testid="fidget-timer-btn"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-black backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-md ${
                    stimTimer.limitMinutes > 0
                      ? 'bg-amber-400 text-amber-950 border-amber-300 ring-2 ring-amber-400/40 shadow-amber-500/20'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200'
                  }`}
                  title={t('PIN-locked Caregiver Time Limit')}
                >
                  <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="font-extrabold tracking-wide">
                    {stimTimer.limitMinutes > 0 && stimTimer.remainingSeconds !== null
                      ? `${formatCountdownMMSS(stimTimer.remainingSeconds)}`
                      : t('Timer: Off')}
                  </span>
                  <Lock className="w-3 h-3 text-amber-400/80 shrink-0" />
                </button>
              </CaregiverLockShield>
            ) : (
              <button
                type="button"
                data-testid="fidget-timer-btn"
                onClick={() => setShowTimerPopover((p) => !p)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-black backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-md ${
                  stimTimer.limitMinutes > 0
                    ? 'bg-amber-400 text-amber-950 border-amber-300 ring-2 ring-amber-400/40 shadow-amber-500/20'
                    : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200'
                }`}
                title={t('Set Session Timer')}
              >
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="font-extrabold tracking-wide">
                  {stimTimer.limitMinutes > 0 && stimTimer.remainingSeconds !== null
                    ? `${formatCountdownMMSS(stimTimer.remainingSeconds)}`
                    : t('Timer: Off')}
                </span>
              </button>
            )}

            {showTimerPopover && (
              <div
                data-testid="fidget-stim-limit-popover"
                className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-72 rounded-2xl bg-slate-900/98 border border-amber-400/40 p-4 shadow-2xl z-50 backdrop-blur-xl animate-in fade-in slide-in-from-top-1"
              >
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-700/60">
                  <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>{t('Caregiver Playtime Limit')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTimerPopover(false)}
                    className="text-xs text-slate-400 hover:text-white p-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[0, 2, 5, 10, 15, 20, 30].map((mins) => {
                    const active = stimTimer.limitMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          stimTimer.applyTimeLimit(mins);
                          setShowTimerPopover(false);
                        }}
                        className={`py-2 px-1 rounded-xl text-xs font-black cursor-pointer transition-all ${
                          active
                            ? 'bg-amber-400 text-amber-950 shadow-md font-black'
                            : 'bg-white/10 hover:bg-white/20 text-slate-200'
                        }`}
                      >
                        {mins === 0 ? t('Unlimited') : `${mins} min`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Sound & Haptic Controls */}
        <div className="flex items-center gap-2">
          {/* Live Countdown Badge */}
          <StimCountdownBadge
            limitMinutes={stimTimer.limitMinutes}
            remainingSeconds={stimTimer.remainingSeconds}
            progressFraction={stimTimer.progressFraction}
            showWrapUpWarning={stimTimer.showWrapUpWarning}
          />

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={() => {
              setSoundEnabled((p) => !p);
              triggerHaptic(20, hapticEnabled);
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
              soundEnabled
                ? 'bg-sky-500/20 border-sky-400/40 text-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                : 'bg-white/5 border-white/10 text-slate-500'
            }`}
            title={soundEnabled ? t('Mute sound (M)') : t('Unmute sound (M)')}
            aria-label={soundEnabled ? t('Mute sound') : t('Unmute sound')}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Haptic Toggle & 4-Level Intensity Control */}
          <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-full border border-white/10 backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                const next = !hapticEnabled;
                if (next) {
                  handleSelectIntensity(hapticIntensity === 'off' ? 'crisp' : hapticIntensity);
                } else {
                  handleSelectIntensity('off');
                }
              }}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                hapticEnabled
                  ? 'bg-indigo-500 text-white shadow-[0_0_8px_rgba(99,102,241,0.4)]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title={hapticEnabled ? t('Disable vibration') : t('Enable vibration')}
              aria-label={t('Haptics')}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>

            <div className="hidden sm:flex items-center gap-0.5 pr-0.5">
              {(['off', 'gentle', 'crisp', 'strong'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleSelectIntensity(lvl)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black capitalize transition-all cursor-pointer ${
                    hapticIntensity === lvl
                      ? 'bg-white/20 text-white shadow-2xs font-black'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                  title={`${t('Vibration')}: ${t(lvl)}`}
                >
                  {lvl === 'gentle' ? t('Gentle') : lvl === 'strong' ? t('Strong') : t(lvl)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Expansive Playground Room */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-start overflow-y-auto overflow-x-hidden p-2 sm:p-6 pb-24 sm:pb-8 [@media(max-height:500px)]:p-1 [@media(max-height:500px)]:pb-12">
        <div className="w-full max-w-4xl my-auto flex flex-col items-center justify-center animate-in zoom-in-95 duration-200 [@media(max-height:500px)]:scale-[0.80] [@media(max-height:500px)]:origin-top">
          {activeFidget === 'pop' && <PopItToy soundEnabled={soundEnabled} hapticEnabled={hapticEnabled} />}
          {activeFidget === 'bubblewrap' && <BubbleWrapToy soundEnabled={soundEnabled} hapticEnabled={hapticEnabled} />}
          {activeFidget === 'switches' && <MechanicalClickerToy soundEnabled={soundEnabled} hapticEnabled={hapticEnabled} />}
          {activeFidget === 'spinner' && <PhysicsFidgetSpinnerToy soundEnabled={soundEnabled} hapticEnabled={hapticEnabled} />}
          {activeFidget === 'toggles' && <ToggleSwitchBoardToy soundEnabled={soundEnabled} hapticEnabled={hapticEnabled} />}
          {activeFidget === 'starlight' && <CalmingStarlightToy soundEnabled={soundEnabled} hapticEnabled={hapticEnabled} />}
          {activeFidget === 'cube' && <FidgetCubeWorryStoneToy soundEnabled={soundEnabled} hapticEnabled={hapticEnabled} />}
        </div>
      </main>

      {/* Floating Bottom Sensory Dock */}
      <nav 
        aria-label={t('Sensory toys selector')}
        className="relative z-30 px-2 sm:px-3 mb-[max(3.5rem,calc(env(safe-area-inset-bottom,0px)+2.25rem))] [@media(max-height:500px)]:mb-1 sm:mb-6 pb-1 flex justify-center shrink-0 w-full"
      >
        <div className="max-w-[calc(100vw-1rem)] px-1.5 py-1 sm:px-2.5 sm:py-2 rounded-2xl sm:rounded-full bg-slate-900/90 backdrop-blur-2xl border border-white/20 shadow-[0_16px_36px_rgba(0,0,0,0.6)] flex items-center justify-start sm:justify-center gap-1 sm:gap-1.5 overflow-x-auto touch-pan-x no-scrollbar">
          {categories.map((c) => {
            const IconComp = c.icon;
            const isActive = activeFidget === c.id;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setActiveFidget(c.id);
                  audioEngine.playSwitch('red', soundEnabled);
                  triggerHaptic(16, hapticEnabled);
                }}
                title={t(c.desc)}
                aria-label={t(c.label)}
                className={`flex items-center justify-center gap-1.5 rounded-xl sm:rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 min-h-[36px] sm:min-h-[38px] active:scale-95 touch-manipulation select-none ${
                  isActive
                    ? `px-3 sm:px-3.5 py-1.5 sm:py-2 ${
                        isFrogTheme
                          ? 'bg-gradient-to-r from-lime-600 to-emerald-600 text-white shadow-md'
                          : isTurtleTheme
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                          : isDinoTheme
                          ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-md'
                          : 'bg-gradient-to-r from-indigo-500 to-sky-500 text-white shadow-md shadow-indigo-500/20'
                      }`
                    : 'w-9 h-9 sm:w-auto p-0 sm:px-3 sm:py-2 text-slate-400 hover:text-slate-200 hover:bg-white/10'
                }`}
              >
                <IconComp className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} aria-hidden="true" />
                <span className={`transition-all ${isActive ? 'inline' : 'hidden md:inline'}`}>
                  {t(c.label)}
                </span>
              </button>
            );
          })}

          <div className="w-px h-5 bg-white/20 mx-0.5 shrink-0" />
          <button
            type="button"
            onClick={() => {
              setShowFidgetModal(false);
              setShowFluidSandboxModal(true);
            }}
            title={t('Open Kinetic Sand & Fluid Stim Sandbox')}
            aria-label={t('Kinetic Sand & Fluid Stim Sandbox')}
            className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl sm:rounded-full text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 transition-all cursor-pointer shrink-0 min-h-[36px] sm:min-h-[38px] active:scale-95 touch-manipulation select-none"
          >
            <Waves className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{t('Sandbox')}</span>
          </button>
        </div>
      </nav>

      {/* Caregiver PIN-Protected Time Limit Finished Overlay */}
      <StimBreakFinishedOverlay
        isExpired={stimTimer.isExpired}
        onCloseTool={closeSensoryRoom}
        onExtendTime={stimTimer.extendTime}
      />
    </div>
  );
};
