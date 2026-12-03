import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  MoreHorizontal,
  Volume2,
  VolumeX,
  RotateCcw,
  Compass,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Vibrate,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';
import { playChime } from '../utils/audio';
import { triggerHaptic } from './fidgets/FidgetAudioEngine';
import {
  useStimTimeLimit,
  StimCountdownBadge,
  CaregiverStimWheelModal,
  CaregiverStimLimitPicker,
  StimBreakFinishedOverlay,
} from './common/StimTimeLimitBar';
import { SafeSandEngine, PRESETS, PRESET_ORDER, SCREENS, SCREEN_ORDER } from './fidgets/safesand/safeSandEngine.js';

export const TiltSandModal: React.FC = () => {
  const { showTiltSandModal, setShowTiltSandModal } = useApp();

  const [presetKey, setPresetKey] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('beeyou_safe_sand_preset');
      if (saved && (PRESETS as Record<string, any>)[saved]) return saved;
    } catch {}
    return 'river';
  });

  const [screenKey, setScreenKey] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('beeyou_safe_sand_screen');
      if (saved && (SCREENS as Record<string, any>)[saved]) return saved;
    } catch {}
    return 'light';
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_safe_sand_sound') !== 'false';
    } catch {
      return true;
    }
  });

  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_safe_sand_haptics') !== 'false';
    } catch {
      return true;
    }
  });

  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [showTimerPopover, setShowTimerPopover] = useState<boolean>(false);
  const [showTiltPad, setShowTiltPad] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [motionState, setMotionState] = useState<string>('unknown');
  const [showHint, setShowHint] = useState<boolean>(true);
  const [sandAddedToast, setSandAddedToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SafeSandEngine | null>(null);

  const handleClose = useCallback(() => {
    setShowTiltSandModal(false);
  }, [setShowTiltSandModal]);

  const stimTimer = useStimTimeLimit({
    isOpen: showTiltSandModal,
    isActiveSession: !webglError,
    onExpire: () => {
      setSoundEnabled(false);
      setMenuOpen(false);
    },
  });

  useModalBackHandler(showTiltSandModal, () => {
    if (menuOpen) setMenuOpen(false);
    else handleClose();
  });

  const handlePourAgain = useCallback(() => {
    triggerHaptic(15);
    playChime('tap');
    engineRef.current?.pourAgain();
    setMenuOpen(false);
  }, []);

  const handleShake = useCallback(() => {
    triggerHaptic(25);
    engineRef.current?.shake();
  }, []);

  // Initialize SafeSand WebGL2 engine
  useEffect(() => {
    if (!showTiltSandModal) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: SafeSandEngine | null = null;
    try {
      engine = new SafeSandEngine(canvas, {
        presetKey,
        screenKey,
        sound: soundEnabled,
        haptics: hapticsEnabled,
        onMotionStateChange: (st: string) => setMotionState(st),
      });
      engineRef.current = engine;
      setMotionState(engine.getMotionState());
      setWebglError(null);
    } catch (err: any) {
      setWebglError(err?.message || 'WebGL2 is not supported on this device.');
      return;
    }

    const timer = setTimeout(() => setShowHint(false), 5000);

    return () => {
      clearTimeout(timer);
      engine?.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTiltSandModal]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_safe_sand_preset', presetKey);
    } catch {}
    engineRef.current?.setPreset(presetKey);
  }, [presetKey]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_safe_sand_screen', screenKey);
    } catch {}
    engineRef.current?.setScreen(screenKey);
  }, [screenKey]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_safe_sand_sound', String(soundEnabled));
    } catch {}
    engineRef.current?.setSound(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_safe_sand_haptics', String(hapticsEnabled));
    } catch {}
    engineRef.current?.setHaptics(hapticsEnabled);
  }, [hapticsEnabled]);

  // Keyboard shortcut listener (Space to shake, M to mute, R to pour again, Esc to close)
  useEffect(() => {
    if (!showTiltSandModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (menuOpen) setMenuOpen(false);
        else handleClose();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleShake();
        return;
      }
      if (e.key.toLowerCase() === 'm') {
        setSoundEnabled((prev) => !prev);
        return;
      }
      if (e.key.toLowerCase() === 'r') {
        handlePourAgain();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTiltSandModal, menuOpen, handleClose, handleShake, handlePourAgain]);

  if (!showTiltSandModal) return null;

  const isDarkScreen = screenKey !== 'light';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Pocket Tilt Sand')}
      className="fixed inset-0 z-50 overflow-hidden select-none bg-stone-900"
      style={{ touchAction: 'none' }}
    >
      {/* Simulation WebGL2 Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full block cursor-pointer"
        style={{ touchAction: 'none' }}
      />

      {/* WebGL Unsupported Fallback */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-stone-950/90 text-stone-100">
          <div className="max-w-md p-6 rounded-3xl bg-stone-900 border border-white/10 text-center space-y-4">
            <h2 className="text-xl font-bold">{t('Hardware Acceleration Required')}</h2>
            <p className="text-sm text-stone-300">{webglError}</p>
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2.5 rounded-full bg-white text-stone-900 font-bold text-sm cursor-pointer"
            >
              {t('Back to BeeYou')}
            </button>
          </div>
        </div>
      )}

      {/* Top Floating Glass HUD Controls */}
      <div className="fixed top-0 left-0 right-0 z-30 pointer-events-none p-3 sm:p-4 flex items-center justify-between gap-2">
        {/* Left: Close Button */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('Close')}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center backdrop-blur-xl border shadow-lg transition-transform active:scale-95 cursor-pointer ${
              isDarkScreen
                ? 'bg-stone-900/60 hover:bg-stone-900/80 text-white border-white/15'
                : 'bg-white/70 hover:bg-white/90 text-stone-800 border-stone-300/60'
            }`}
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>

          {/* Caregiver Stim Limit Countdown Ring */}
          <StimCountdownBadge
            remainingSeconds={stimTimer.remainingSeconds}
            limitMinutes={stimTimer.limitMinutes}
            progressFraction={stimTimer.progressFraction}
            showWrapUpWarning={stimTimer.showWrapUpWarning}
          />
        </div>

        {/* Right: Timer & Menu Buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Caregiver PIN-Locked Timer Button */}
          <div className="relative">
            <button
              type="button"
              data-testid="tiltsand-timer-btn"
              onClick={() => setShowTimerPopover((p) => !p)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-black backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xs ${
                stimTimer.remainingSeconds !== null && stimTimer.remainingSeconds > 0
                  ? 'bg-amber-400 text-amber-950 border-amber-300 ring-2 ring-amber-400/40 shadow-amber-500/20'
                  : isDarkScreen
                  ? 'bg-stone-900/60 hover:bg-stone-900/80 text-white border-white/15'
                  : 'bg-white/70 hover:bg-white/90 text-stone-800 border-stone-300/60'
              }`}
              title={t('PIN-locked Caregiver Time Limit')}
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {stimTimer.remainingSeconds !== null && stimTimer.remainingSeconds > 0
                  ? `${Math.ceil(stimTimer.remainingSeconds / 60)}m`
                  : t('Timer: Off')}
              </span>
            </button>

            <CaregiverStimWheelModal
              isOpen={showTimerPopover}
              onClose={() => setShowTimerPopover(false)}
              currentSeconds={stimTimer.remainingSeconds}
              onApplySeconds={(sec) => stimTimer.applyTimeLimit(sec)}
            />
          </div>

          {/* Direct On-Screen Tilt Pad Toggle */}
          <button
            type="button"
            onClick={() => setShowTiltPad((p) => !p)}
            aria-label={showTiltPad ? t('Hide Tilt Pad') : t('Show On-Screen Tilt Pad')}
            aria-pressed={showTiltPad}
            title={showTiltPad ? t('Hide Tilt Pad') : t('Show On-Screen Tilt Pad')}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center backdrop-blur-xl border shadow-lg transition-transform active:scale-95 cursor-pointer ${
              showTiltPad
                ? 'bg-amber-400 text-amber-950 border-amber-300'
                : isDarkScreen
                ? 'bg-stone-900/60 hover:bg-stone-900/80 text-white border-white/15'
                : 'bg-white/70 hover:bg-white/90 text-stone-800 border-stone-300/60'
            }`}
          >
            <Compass className="w-5 h-5" />
          </button>

          {/* Settings / Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            aria-label={t('Sand Menu')}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center backdrop-blur-xl border shadow-lg transition-transform active:scale-95 cursor-pointer ${
              isDarkScreen
                ? 'bg-stone-900/60 hover:bg-stone-900/80 text-white border-white/15'
                : 'bg-white/70 hover:bg-white/90 text-stone-800 border-stone-300/60'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Floating Menu Popover */}
      {menuOpen && (
        <div
          className="fixed right-3 top-[calc(max(0.6rem,env(safe-area-inset-top,0px))+3.25rem)] z-40 w-[min(320px,calc(100vw-1.5rem))] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-[24px] p-4 shadow-2xl backdrop-blur-2xl bg-stone-900/88 border border-white/10 text-stone-100 space-y-4 animate-in slide-in-from-top-2 duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Presets Row */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400 mb-2">
              {t('Sand')}
            </p>
            <div className="grid grid-cols-5 gap-2">
              {PRESET_ORDER.map((k) => {
                const p = (PRESETS as Record<string, any>)[k];
                const selected = presetKey === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setPresetKey(k);
                      triggerHaptic(10);
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                  >
                    <span
                      className={`w-9 h-9 rounded-full block border ${
                        selected
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-stone-900 border-white/50 scale-105'
                          : 'border-white/20 opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: p.swatch }}
                    />
                    <span className={`text-[10px] truncate max-w-full ${selected ? 'font-black text-white' : 'text-stone-300'}`}>
                      {p.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Screen Backgrounds */}
          <div className="pt-2 border-t border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400 mb-2">
              {t('Screen')}
            </p>
            <div className="flex gap-2">
              {SCREEN_ORDER.map((k) => {
                const sc = (SCREENS as Record<string, any>)[k];
                const selected = screenKey === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setScreenKey(k);
                      triggerHaptic(10);
                    }}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                      selected
                        ? 'bg-white text-stone-900 font-black'
                        : 'bg-white/10 text-stone-200 hover:bg-white/15'
                    }`}
                  >
                    {sc.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound & Haptics Toggles */}
          <div className="pt-2 border-t border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400 mb-2">
              {t('Controls')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled((p) => !p)}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  soundEnabled ? 'bg-white text-stone-900' : 'bg-white/10 text-stone-300'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{soundEnabled ? t('Sound On') : t('Muted')}</span>
              </button>

              <button
                type="button"
                onClick={() => setHapticsEnabled((p) => !p)}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  hapticsEnabled ? 'bg-white text-stone-900' : 'bg-white/10 text-stone-300'
                }`}
              >
                <Vibrate className="w-4 h-4" />
                <span>{hapticsEnabled ? t('Haptics On') : t('Haptics Off')}</span>
              </button>
            </div>
          </div>

          {/* Action Buttons: Shake & Pour Again */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShake}
                className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-stone-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Vibrate className="w-3.5 h-3.5" />
                <span>{t('Shake')}</span>
              </button>

              <button
                type="button"
                onClick={handlePourAgain}
                className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-stone-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('Pour Again')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowTiltPad((p) => !p)}
              className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                showTiltPad ? 'bg-white text-stone-900' : 'bg-white/10 text-stone-200'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{showTiltPad ? t('Hide Tilt Pad') : t('Show On-Screen Tilt Pad')}</span>
            </button>
          </div>

          {/* Caregiver Play Time Limit */}
          <div className="pt-2 border-t border-white/10">
            <CaregiverStimLimitPicker
              limitMinutes={stimTimer.limitMinutes}
              onSelectLimit={stimTimer.applyTimeLimit}
              variant="inline-dark"
            />
          </div>
        </div>
      )}

      {/* iOS Motion Permission CTA (must run inside a user tap) */}
      {motionState === 'needs_permission' && !webglError && (
        <div className="fixed top-[calc(max(0.6rem,env(safe-area-inset-top,0px))+3.5rem)] left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={() => {
              void engineRef.current?.requestMotion();
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs shadow-lg border border-amber-500/80 cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            <span>{t('Tap to Enable Tilt Sensor')}</span>
          </button>
        </div>
      )}

      {/* Optional On-Screen Tilt Pad */}
      {showTiltPad && !webglError && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl backdrop-blur-md border shadow-md bg-stone-900/30 border-white/10">
          <button
            type="button"
            aria-label={t('Tilt Left')}
            onPointerDown={() => engineRef.current?.tiltManual(-0.9, 0)}
            onPointerUp={() => engineRef.current?.releaseManualTilt()}
            onPointerCancel={() => engineRef.current?.releaseManualTilt()}
            onPointerLeave={() => engineRef.current?.releaseManualTilt()}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white/85 text-stone-800 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label={t('Tilt Up')}
            onPointerDown={() => engineRef.current?.tiltManual(0, -0.9)}
            onPointerUp={() => engineRef.current?.releaseManualTilt()}
            onPointerCancel={() => engineRef.current?.releaseManualTilt()}
            onPointerLeave={() => engineRef.current?.releaseManualTilt()}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white/85 text-stone-800 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label={t('Tilt Down')}
            onPointerDown={() => engineRef.current?.tiltManual(0, 0.9)}
            onPointerUp={() => engineRef.current?.releaseManualTilt()}
            onPointerCancel={() => engineRef.current?.releaseManualTilt()}
            onPointerLeave={() => engineRef.current?.releaseManualTilt()}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white/85 text-stone-800 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label={t('Tilt Right')}
            onPointerDown={() => engineRef.current?.tiltManual(0.9, 0)}
            onPointerUp={() => engineRef.current?.releaseManualTilt()}
            onPointerCancel={() => engineRef.current?.releaseManualTilt()}
            onPointerLeave={() => engineRef.current?.releaseManualTilt()}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white/85 text-stone-800 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Transient Hint Text */}
      {showHint && !showTiltPad && !webglError && (
        <div className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <p
            className={`text-xs font-semibold px-4 py-2 rounded-full backdrop-blur-md border shadow-lg whitespace-nowrap ${
              isDarkScreen
                ? 'bg-black/60 text-stone-200 border-white/10'
                : 'bg-white/80 text-stone-700 border-black/10'
            }`}
          >
            {t('Drag to carve • Tilt to slide • Shake to scatter')}
          </p>
        </div>
      )}

      {/* Break Finished Overlay */}
      <StimBreakFinishedOverlay
        isExpired={stimTimer.isExpired}
        onCloseTool={handleClose}
        onExtendTime={(extraMins) => {
          stimTimer.extendTime(extraMins);
          setSoundEnabled(true);
        }}
      />
    </div>
  );
};
