import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  MoreHorizontal,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Hand,
  Compass,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Vibrate,
  FlipHorizontal,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';
import { playChime } from '../utils/audio';
import { triggerHaptic } from './fidgets/FidgetAudioEngine';
import {
  useStimTimeLimit,
  StimCountdownBadge,
  CaregiverStimLimitPicker,
  StimBreakFinishedOverlay,
} from './common/StimTimeLimitBar';
import {
  TiltSandEngine,
  TILT_SAND_PRESETS,
  TiltSandPresetId,
  TiltSandBackdrop,
  TiltSandTool,
  isWebGL2Supported,
} from './fidgets/TiltSandEngine';
import { TiltSandAudioEngine } from './fidgets/TiltSandAudio';
import { PocketTiltSandSticker } from './icons/JournalStickers';

const PRESET_ORDER: TiltSandPresetId[] = ['river', 'beach', 'desert', 'volcanic', 'coral', 'honey'];

function isIOSPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  const angle =
    window.screen?.orientation?.angle ??
    (window as unknown as { orientation?: number }).orientation ??
    0;
  return typeof angle === 'number' ? angle : 0;
}

function rotateGravityByScreen(gx: number, gy: number, angleDeg: number): { x: number; y: number } {
  // Screen orientation angle (0, 90, 180, 270 deg) coordinate rotation
  // Guarantees screen-relative gravity always matches physical gravity in landscape and portrait!
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: gx * cos - gy * sin,
    y: gx * sin + gy * cos,
  };
}

export const TiltSandModal: React.FC = () => {
  const { showTiltSandModal, setShowTiltSandModal } = useApp();

  const [presetId, setPresetId] = useState<TiltSandPresetId>(() => {
    try {
      const saved = localStorage.getItem('beeyou_tilt_sand_preset_v2') as TiltSandPresetId;
      if (saved && TILT_SAND_PRESETS[saved]) return saved;
    } catch {}
    return 'river';
  });
  const [backdrop, setBackdrop] = useState<TiltSandBackdrop>(() => {
    try {
      const saved = localStorage.getItem('beeyou_tilt_sand_backdrop');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return 'light';
  });
  const [amountRatio, setAmountRatio] = useState<number>(0.72);
  const [grainSizeScale, setGrainSizeScale] = useState<number>(1.0);
  const [gravityScale, setGravityScale] = useState<number>(1.0);
  const [activeTool, setActiveTool] = useState<TiltSandTool>('plow');

  const [started, setStarted] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [edgeHaptics, setEdgeHaptics] = useState<boolean>(true);
  const [flipTilt, setFlipTilt] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_tilt_sand_flip') === 'true';
    } catch {
      return false;
    }
  });
  const [showTiltPad, setShowTiltPad] = useState<boolean>(false);
  const [motionState, setMotionState] = useState<'pending' | 'active' | 'unsupported'>('pending');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(true);
  const [grainCountDisplay, setGrainCountDisplay] = useState<number>(175_000);
  const [sandAddedToast, setSandAddedToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TiltSandEngine | null>(null);
  const audioRef = useRef<TiltSandAudioEngine | null>(null);

  const flipTiltRef = useRef(flipTilt);
  flipTiltRef.current = flipTilt;
  const edgeHapticsRef = useRef(edgeHaptics);
  edgeHapticsRef.current = edgeHaptics;

  const filteredTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const manualTiltRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const lastEdgeVibrateRef = useRef<number>(0);

  const handleClose = useCallback(() => {
    setShowTiltSandModal(false);
  }, [setShowTiltSandModal]);

  const handleAddSand = useCallback(() => {
    triggerHaptic(20);
    playChime('star');
    const newCount = engineRef.current?.addGrains(18_000);
    if (newCount !== undefined) {
      setGrainCountDisplay(newCount);
      const isMax = newCount >= (engineRef.current?.getMaxGrainCount() || 220_000);
      setSandAddedToast(isMax ? t('Tray full of sand!') : `+18,000 ${t('grains poured!')}`);
      setTimeout(() => setSandAddedToast(null), 1800);
    }
  }, []);

  const stimTimer = useStimTimeLimit({
    isOpen: showTiltSandModal,
    isActiveSession: started && !webglError,
    onExpire: () => {
      setSoundEnabled(false);
      setMenuOpen(false);
    },
  });

  useModalBackHandler(showTiltSandModal, () => {
    if (menuOpen) setMenuOpen(false);
    else handleClose();
  });

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_tilt_sand_preset_v2', presetId);
    } catch {}
    engineRef.current?.setPreset(presetId);
    audioRef.current?.setOptions({ brightness: TILT_SAND_PRESETS[presetId].audioBrightness });
  }, [presetId]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_tilt_sand_backdrop', backdrop);
    } catch {}
    engineRef.current?.setBackdrop(backdrop);
  }, [backdrop]);

  useEffect(() => {
    engineRef.current?.setAmountRatio(amountRatio);
  }, [amountRatio]);

  useEffect(() => {
    engineRef.current?.setGrainSizeScale(grainSizeScale);
    audioRef.current?.setOptions({ grainScale: grainSizeScale });
  }, [grainSizeScale]);

  useEffect(() => {
    engineRef.current?.setGravityScale(gravityScale);
  }, [gravityScale]);

  useEffect(() => {
    engineRef.current?.setTool(activeTool);
  }, [activeTool]);

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('beeyou_tilt_sand_flip', String(flipTilt));
    } catch {}
  }, [flipTilt]);

  // Initialize GPU WebGL2 simulation & granular audio engine
  useEffect(() => {
    if (!showTiltSandModal) return;

    if (!isWebGL2Supported()) {
      setWebglError('Your browser does not support WebGL2 graphics needed for particle sand.');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    setWebglError(null);
    const audio = new TiltSandAudioEngine();
    audioRef.current = audio;

    let engine: TiltSandEngine | null = null;
    try {
      engine = new TiltSandEngine(canvas, {
        presetId,
        backdrop,
        amountRatio,
        grainSizeScale,
        gravityScale,
        onTelemetry: (motionEnergy, wallImpact) => {
          audioRef.current?.updateMotion(motionEnergy, wallImpact);
          if (wallImpact > 0.28) {
            audioRef.current?.triggerWallImpact(wallImpact);
            const now = performance.now();
            if (edgeHapticsRef.current && now - lastEdgeVibrateRef.current > 180) {
              lastEdgeVibrateRef.current = now;
              triggerHaptic(Math.round(10 + wallImpact * 14));
            }
          }
        },
      });
      engineRef.current = engine;
    } catch (err: any) {
      setWebglError(err?.message || 'Unable to start WebGL2 sand simulator.');
      audio.destroy();
      audioRef.current = null;
      return;
    }

    const handleResize = () => {
      engineRef.current?.resize();
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      engine?.destroy();
      engineRef.current = null;
      audio.destroy();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTiltSandModal]);

  // 3D Accelerometer DeviceMotion listener
  const attachMotionListener = useCallback(() => {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      setMotionState('unsupported');
      return () => {};
    }

    const isIOS = isIOSPlatform();
    let gotSensorReading = false;

    const handleDeviceMotion = (e: DeviceMotionEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      const accG = e.accelerationIncludingGravity;
      if (!accG || (accG.x === null && accG.y === null && accG.z === null)) return;

      if (!gotSensorReading) {
        gotSensorReading = true;
        setMotionState('active');
      }

      if (pressedKeysRef.current.size > 0 || manualTiltRef.current) return;

      const rawX = accG.x ?? 0;
      const rawY = accG.y ?? 0;
      const rawZ = accG.z ?? -9.81;

      // Normalize 3D gravity vector across iOS vs Android W3C conventions:
      // Flat screen-up on glass plate -> (0, 0, -1)
      const xySign = (isIOS ? 1 : -1) * (flipTiltRef.current ? -1 : 1);
      const zSign = isIOS ? 1 : -1;
      const gx = (rawX * xySign) / 9.81;
      const gy = (rawY * xySign) / 9.81;
      const gz = (rawZ * zSign) / 9.81;

      // Compensate for screen orientation angle so tilting up ALWAYS makes sand fall towards bottom of screen
      const screenAngle = getScreenOrientationAngle();
      const rotated = rotateGravityByScreen(gx, gy, screenAngle);

      let targetGx = rotated.x;
      let targetGy = rotated.y;

      // Accelerometer deadband: when phone or tablet is flat on a desk or held very steady (< 2.6 deg), snap to 0!
      // This stops phantom crawling when the user does not move the device!
      const planarTilt = Math.hypot(targetGx, targetGy);
      if (planarTilt < 0.045) {
        targetGx = 0;
        targetGy = 0;
      }

      // Smooth sensor thermal noise with exponential moving average (EMA)
      filteredTiltRef.current.x = filteredTiltRef.current.x * 0.75 + targetGx * 0.25;
      filteredTiltRef.current.y = filteredTiltRef.current.y * 0.75 + targetGy * 0.25;

      engine.setGravityDirection(filteredTiltRef.current.x, filteredTiltRef.current.y, gz);

      const lin = e.acceleration;
      if (lin && lin.x !== null && lin.y !== null) {
        const jMag = Math.hypot(lin.x, lin.y);
        if (jMag > 4.2) {
          const jRot = rotateGravityByScreen(lin.x * xySign, lin.y * xySign, screenAngle);
          engine.addShakeImpulse(jRot.x * 900, jRot.y * 900);
        }
      }
    };

    window.addEventListener('devicemotion', handleDeviceMotion);
    const timeout = setTimeout(() => {
      if (!gotSensorReading) {
        setMotionState('unsupported');
      }
    }, 1200);

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('devicemotion', handleDeviceMotion);
    };
  }, []);

  useEffect(() => {
    if (!showTiltSandModal || !started) return;
    const detach = attachMotionListener();
    return () => {
      detach();
    };
  }, [showTiltSandModal, started, attachMotionListener]);

  // Keyboard tilt controls (Arrow keys / WASD + Space shake + M mute + R re-pour)
  useEffect(() => {
    if (!showTiltSandModal) return;

    const updateKeyboardGravity = () => {
      const engine = engineRef.current;
      if (!engine) return;
      const keys = pressedKeysRef.current;
      let gx = 0;
      let gy = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) gx -= 0.78;
      if (keys.has('ArrowRight') || keys.has('KeyD')) gx += 0.78;
      if (keys.has('ArrowUp') || keys.has('KeyW')) gy += 0.78;
      if (keys.has('ArrowDown') || keys.has('KeyS')) gy -= 0.78;

      if (gx !== 0 || gy !== 0) {
        engine.setGravityDirection(gx, gy, -0.58);
      } else if (!manualTiltRef.current) {
        engine.setGravityDirection(0, 0, -1);
      }
    };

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
        engineRef.current?.triggerShakeBurst();
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        setSoundEnabled((prev) => !prev);
        return;
      }

      if (e.key.toLowerCase() === 'r') {
        engineRef.current?.populateGrains('natural');
        return;
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        pressedKeysRef.current.add(e.code);
        updateKeyboardGravity();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (pressedKeysRef.current.has(e.code)) {
        pressedKeysRef.current.delete(e.code);
        updateKeyboardGravity();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [showTiltSandModal, menuOpen, handleClose]);

  const handlePourStart = async () => {
    audioRef.current?.unlockAndInit({
      brightness: TILT_SAND_PRESETS[presetId].audioBrightness,
      grainScale: grainSizeScale,
    });

    if (
      typeof DeviceMotionEvent !== 'undefined' &&
      typeof (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission === 'function'
    ) {
      try {
        const res = await (DeviceMotionEvent as unknown as { requestPermission: () => Promise<string> }).requestPermission();
        setMotionState(res === 'granted' ? 'active' : 'unsupported');
      } catch {
        setMotionState('unsupported');
      }
    }

    setStarted(true);
    engineRef.current?.populateGrains('natural');
    if (edgeHapticsRef.current) triggerHaptic(10);
    setTimeout(() => setShowHint(false), 4500);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!started) return;
    if (menuOpen) setMenuOpen(false);
    audioRef.current?.unlockAndInit();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    engineRef.current?.pointerDown(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!started) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    engineRef.current?.pointerMove(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {}
    engineRef.current?.pointerUp();
  };

  const applyManualTilt = (gx: number, gy: number, gz = -0.58) => {
    manualTiltRef.current = { x: gx, y: gy, z: gz };
    engineRef.current?.setGravityDirection(gx, gy, gz);
  };

  const releaseManualTilt = () => {
    manualTiltRef.current = null;
    if (motionState !== 'active') {
      engineRef.current?.setGravityDirection(0, 0, -1);
    }
  };

  if (!showTiltSandModal) return null;

  const isDarkBg = backdrop === 'dark';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tilt-sand-title"
      className={`fixed inset-0 z-[200] flex flex-col select-none overflow-hidden animate-in fade-in duration-200 ${
        isDarkBg ? 'bg-[#121110] text-stone-100' : 'bg-[#FAF8F4] text-stone-900'
      }`}
    >
      {/* Fullscreen WebGL2 Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="fixed inset-0 w-full h-full touch-none block cursor-crosshair"
        aria-label={t('Interactive sand canvas')}
      />

      {/* WebGL2 Error Fallback */}
      {webglError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-stone-950/85 backdrop-blur-md">
          <div className="max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 text-center space-y-4 border border-stone-200 dark:border-slate-800 shadow-2xl">
            <div className="w-16 h-16 mx-auto">
              <PocketTiltSandSticker className="w-full h-full" />
            </div>
            <h2 className="text-lg font-black text-stone-900 dark:text-stone-100">
              {t('Pocket Tilt Sand')}
            </h2>
            <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
              {t(webglError)}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-sm cursor-pointer transition-all"
            >
              {t('Close')}
            </button>
          </div>
        </div>
      )}

      {/* Minimalist Top Corner Floating Controls */}
      {!webglError && (
        <div className="fixed top-[max(0.6rem,env(safe-area-inset-top,0px))] left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              handleClose();
            }}
            aria-label={t('Close Pocket Tilt Sand')}
            className={`pointer-events-auto w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition-opacity cursor-pointer active:scale-90 ${
              started ? 'opacity-65 hover:opacity-100' : 'opacity-85 hover:opacity-100'
            } ${
              isDarkBg
                ? 'bg-white/20 text-stone-100 border border-white/15'
                : 'bg-stone-900/25 text-white border border-black/10 shadow-xs'
            }`}
          >
            <X className="w-4 h-4" />
          </button>

          {started && (
            <StimCountdownBadge
              limitMinutes={stimTimer.limitMinutes}
              remainingSeconds={stimTimer.remainingSeconds}
              progressFraction={stimTimer.progressFraction}
              showWrapUpWarning={stimTimer.showWrapUpWarning}
            />
          )}

          {started && (
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={handleAddSand}
                title={t('Add More Sand')}
                aria-label={t('Add More Sand')}
                className={`h-9 px-3 rounded-full backdrop-blur-md flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 text-xs font-bold ${
                  isDarkBg
                    ? 'bg-amber-400/25 hover:bg-amber-400/35 text-amber-200 border border-amber-300/30 shadow-xs'
                    : 'bg-stone-900/30 hover:bg-stone-900/40 text-white border border-black/10 shadow-xs'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('Add Sand')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                title={t('Sand Settings')}
                aria-label={t('Sand Settings')}
                aria-expanded={menuOpen}
                className={`w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                  menuOpen
                    ? 'opacity-100 bg-stone-900 text-white shadow-md'
                    : isDarkBg
                    ? 'opacity-65 hover:opacity-100 bg-white/20 text-stone-100 border border-white/15'
                    : 'opacity-65 hover:opacity-100 bg-stone-900/25 text-white border border-black/10 shadow-xs'
                }`}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Toast feedback when sand is added */}
      {sandAddedToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-stone-900/90 text-amber-300 text-xs font-black shadow-lg backdrop-blur-md border border-amber-400/30 animate-in fade-in zoom-in duration-200 pointer-events-none">
          ✨ {sandAddedToast}
        </div>
      )}

      {/* Initial Start / Pour Overlay Card (Clean, Light & Uncluttered) */}
      {!started && !webglError && (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4 pointer-events-auto">
          <div
            className={`w-full max-w-[320px] rounded-[28px] p-6 shadow-2xl backdrop-blur-2xl animate-in zoom-in-95 duration-200 text-center space-y-5 border ${
              isDarkBg
                ? 'bg-stone-900/75 border-white/15 text-stone-100'
                : 'bg-[#FAF8F4]/78 border-stone-300/60 text-stone-900'
            }`}
          >
            <div className="space-y-1.5">
              <h2 id="tilt-sand-title" className="text-3xl font-light tracking-[0.28em] uppercase pl-[0.28em]">
                {t('SAND')}
              </h2>
              <p className={`text-xs font-medium leading-relaxed ${isDarkBg ? 'text-stone-300' : 'text-stone-600'}`}>
                {t('Drag to carve, tilt to slide, shake to scatter')}
              </p>
            </div>

            {/* Natural Mineral Swatches */}
            <div className="grid grid-cols-6 gap-1.5 px-1">
              {PRESET_ORDER.map((id) => {
                const p = TILT_SAND_PRESETS[id];
                const selected = presetId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPresetId(id)}
                    className="flex flex-col items-center gap-1.5 cursor-pointer group active:scale-95 transition-transform"
                  >
                    <span
                      className={`w-8 h-8 rounded-full block transition-all border ${
                        selected
                          ? isDarkBg
                            ? 'ring-2 ring-white ring-offset-2 ring-offset-stone-900 border-white/40 scale-105'
                            : 'ring-2 ring-stone-900 ring-offset-2 ring-offset-[#FAF8F4] border-black/20 scale-105'
                          : 'border-black/15 opacity-85 group-hover:opacity-100'
                      }`}
                      style={{ backgroundColor: p.swatch }}
                    />
                    <span className={`text-[10px] ${selected ? 'font-bold' : 'font-medium opacity-75'}`}>
                      {t(p.name)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Light / Dark Glass Surface Pills */}
            <div className="flex items-center justify-center gap-2">
              {(['light', 'dark'] as TiltSandBackdrop[]).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setBackdrop(bg)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                    backdrop === bg
                      ? isDarkBg
                        ? 'bg-stone-100 text-stone-900'
                        : 'bg-stone-900 text-stone-100'
                      : isDarkBg
                      ? 'bg-white/10 text-stone-300 hover:bg-white/15'
                      : 'bg-stone-900/10 text-stone-700 hover:bg-stone-900/15'
                  }`}
                >
                  {bg === 'light' ? t('Light Glass') : t('Dark Glass')}
                </button>
              ))}
            </div>

            {/* Caregiver PIN-locked Play Time Limit */}
            <div className="rounded-2xl bg-stone-900/80 border border-white/10 p-3 text-left">
              <CaregiverStimLimitPicker
                limitMinutes={stimTimer.limitMinutes}
                onSelectLimit={stimTimer.applyTimeLimit}
                variant="inline-dark"
              />
            </div>

            <button
              type="button"
              onClick={handlePourStart}
              className={`w-full max-w-[160px] mx-auto py-3 rounded-full font-semibold text-sm shadow-lg cursor-pointer active:scale-95 transition-all flex items-center justify-center ${
                isDarkBg
                  ? 'bg-stone-100 hover:bg-white text-stone-900'
                  : 'bg-stone-900 hover:bg-black text-stone-50'
              }`}
            >
              <span>{t('Pour')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Minimal Settings Popover */}
      {started && menuOpen && (
        <div
          className="fixed right-3 top-[calc(max(0.6rem,env(safe-area-inset-top,0px))+2.75rem)] z-30 w-[min(320px,calc(100vw-1.5rem))] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-[22px] p-4 shadow-2xl backdrop-blur-2xl bg-stone-900/82 border border-white/10 text-stone-100 space-y-4 animate-in slide-in-from-top-2 duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Presets */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400 mb-2">
              {t('Sand')}
            </p>
            <div className="grid grid-cols-6 gap-1.5">
              {PRESET_ORDER.map((id) => {
                const p = TILT_SAND_PRESETS[id];
                const selected = presetId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPresetId(id)}
                    className="flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                  >
                    <span
                      className={`w-7 h-7 rounded-full block border ${
                        selected
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-stone-900 border-white/40'
                          : 'border-white/20 opacity-85 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: p.swatch }}
                    />
                    <span className={`text-[10px] truncate max-w-full ${selected ? 'font-bold text-white' : 'text-stone-300'}`}>
                      {t(p.name)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>{t('More sand')}</span>
                <span className="text-stone-400">{Math.round(amountRatio * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.15}
                max={1.0}
                step={0.05}
                value={amountRatio}
                onChange={(e) => setAmountRatio(parseFloat(e.target.value))}
                className="w-full accent-stone-200 cursor-pointer"
              />
              <button
                type="button"
                onClick={handleAddSand}
                className="w-full mt-2 py-1.5 px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-400/30 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('Pour More Sand (+18k)')}</span>
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>{t('Larger grains')}</span>
                <span className="text-stone-400">{grainSizeScale.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.75}
                step={0.05}
                value={grainSizeScale}
                onChange={(e) => setGrainSizeScale(parseFloat(e.target.value))}
                className="w-full accent-stone-200 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>{t('Gravity')}</span>
                <span className="text-stone-400">{gravityScale.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.35}
                max={1.65}
                step={0.05}
                value={gravityScale}
                onChange={(e) => setGravityScale(parseFloat(e.target.value))}
                className="w-full accent-stone-200 cursor-pointer"
              />
            </div>
          </div>

          {/* Touch Mode + Surface */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'plow', label: 'Plow' },
                  { id: 'scoop', label: 'Gather' },
                  { id: 'pour', label: 'Scatter' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveTool(m.id)}
                  className={`py-1.5 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-1 transition-all ${
                    activeTool === m.id
                      ? 'bg-white text-stone-900'
                      : 'bg-white/10 text-stone-200 hover:bg-white/15'
                  }`}
                >
                  <Hand className="w-3 h-3" />
                  <span>{t(m.label)}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-stone-300">{t('Surface')}</span>
              <div className="flex items-center gap-1.5">
                {(['light', 'dark'] as TiltSandBackdrop[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBackdrop(bg)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      backdrop === bg
                        ? 'bg-white text-stone-900'
                        : 'bg-white/10 text-stone-300 hover:bg-white/15'
                    }`}
                  >
                    {bg === 'light' ? t('Light') : t('Dark')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Actions & Sensor Toggles */}
          <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                engineRef.current?.triggerShakeBurst();
                if (edgeHaptics) triggerHaptic(18);
              }}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-stone-100 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('Shake')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                engineRef.current?.populateGrains('natural');
                if (edgeHaptics) triggerHaptic(10);
              }}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-stone-100 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Re-Pour')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((p) => !p)}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                soundEnabled ? 'bg-white/20 text-white' : 'bg-white/5 text-stone-400'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? t('Sound On') : t('Muted')}</span>
            </button>

            <button
              type="button"
              onClick={() => setEdgeHaptics((p) => !p)}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                edgeHaptics ? 'bg-white/20 text-white' : 'bg-white/5 text-stone-400'
              }`}
            >
              <Vibrate className="w-3.5 h-3.5" />
              <span>{t('Haptics')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTiltPad((p) => !p)}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                showTiltPad ? 'bg-white text-stone-900' : 'bg-white/10 text-stone-200 hover:bg-white/15'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t('Tilt Pad')}</span>
            </button>

            <button
              type="button"
              onClick={() => setFlipTilt((p) => !p)}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                flipTilt ? 'bg-white text-stone-900' : 'bg-white/10 text-stone-200 hover:bg-white/15'
              }`}
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>{t('Flip Tilt')}</span>
            </button>
          </div>

          {/* PIN-Locked Caregiver Time Limit */}
          <div className="pt-2 border-t border-white/10">
            <CaregiverStimLimitPicker
              limitMinutes={stimTimer.limitMinutes}
              onSelectLimit={stimTimer.applyTimeLimit}
            />
          </div>
        </div>
      )}

      {/* Optional On-Screen Tilt Pad (only when user toggles Tilt Pad ON) */}
      {started && showTiltPad && !webglError && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl backdrop-blur-md border shadow-md bg-stone-900/20 border-black/10">
          <button
            type="button"
            aria-label={t('Tilt Left')}
            onPointerDown={() => applyManualTilt(-0.8, 0, -0.58)}
            onPointerUp={releaseManualTilt}
            onPointerCancel={releaseManualTilt}
            onPointerLeave={releaseManualTilt}
            className="w-9 h-9 rounded-xl bg-white/85 text-stone-800 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={t('Tilt Up')}
            onPointerDown={() => applyManualTilt(0, 0.8, -0.58)}
            onPointerUp={releaseManualTilt}
            onPointerCancel={releaseManualTilt}
            onPointerLeave={releaseManualTilt}
            className="w-9 h-9 rounded-xl bg-white/85 text-stone-800 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={t('Tilt Down')}
            onPointerDown={() => applyManualTilt(0, -0.8, -0.58)}
            onPointerUp={releaseManualTilt}
            onPointerCancel={releaseManualTilt}
            onPointerLeave={releaseManualTilt}
            className="w-9 h-9 rounded-xl bg-white/85 text-stone-800 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={t('Tilt Right')}
            onPointerDown={() => applyManualTilt(0.8, 0, -0.58)}
            onPointerUp={releaseManualTilt}
            onPointerCancel={releaseManualTilt}
            onPointerLeave={releaseManualTilt}
            className="w-9 h-9 rounded-xl bg-white/85 text-stone-800 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Subtle Transient Hint Text (Fades out automatically for pure unobstructed sand) */}
      {started && showHint && !showTiltPad && !webglError && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <p
            className={`text-[11px] font-medium px-3.5 py-1.5 rounded-full backdrop-blur-md transition-opacity duration-500 whitespace-nowrap ${
              isDarkBg ? 'bg-black/45 text-stone-300' : 'bg-white/70 text-stone-600'
            }`}
          >
            {motionState === 'active'
              ? t('Drag to carve • Tilt to slide • Shake to scatter')
              : t('Drag to carve • Arrow keys to tilt • Space to shake')}
          </p>
        </div>
      )}

      {/* Peaceful PIN-Locked Break Finished Overlay */}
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
