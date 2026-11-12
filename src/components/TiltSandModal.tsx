import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  RotateCcw,
  Maximize2,
  Minimize2,
  Sparkles,
  Hand,
  Compass,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Vibrate,
  FlipHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';
import { playChime } from '../utils/audio';
import { triggerHaptic } from './fidgets/FidgetAudioEngine';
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

const PRESET_ORDER: TiltSandPresetId[] = ['beach', 'river', 'desert', 'volcanic', 'coral', 'honey'];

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
  // Align physical device gravity vector with visual viewport rotation
  const rad = (-angleDeg * Math.PI) / 180;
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
      const saved = localStorage.getItem('beeyou_tilt_sand_preset') as TiltSandPresetId;
      if (saved && TILT_SAND_PRESETS[saved]) return saved;
    } catch {}
    return 'beach';
  });
  const [backdrop, setBackdrop] = useState<TiltSandBackdrop>(() => {
    try {
      const saved = localStorage.getItem('beeyou_tilt_sand_backdrop');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return 'light';
  });
  const [amountRatio, setAmountRatio] = useState<number>(0.68);
  const [grainSizeScale, setGrainSizeScale] = useState<number>(1.0);
  const [gravityScale, setGravityScale] = useState<number>(1.0);
  const [activeTool, setActiveTool] = useState<TiltSandTool>('plow');

  const [started, setStarted] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [isZenMode, setIsZenMode] = useState<boolean>(false);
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
  const [showDesktopHint, setShowDesktopHint] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TiltSandEngine | null>(null);
  const audioRef = useRef<TiltSandAudioEngine | null>(null);

  const flipTiltRef = useRef(flipTilt);
  flipTiltRef.current = flipTilt;
  const edgeHapticsRef = useRef(edgeHaptics);
  edgeHapticsRef.current = edgeHaptics;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Keyboard tilt hold tracking
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const manualTiltRef = useRef<{ x: number; y: number } | null>(null);
  const lastEdgeVibrateRef = useRef<number>(0);

  const handleClose = useCallback(() => {
    setShowTiltSandModal(false);
  }, [setShowTiltSandModal]);

  useModalBackHandler(showTiltSandModal, () => {
    if (menuOpen) setMenuOpen(false);
    else if (isZenMode) setIsZenMode(false);
    else handleClose();
  });

  // Sync settings to localStorage & running engines
  useEffect(() => {
    try {
      localStorage.setItem('beeyou_tilt_sand_preset', presetId);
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
      setWebglError('Your browser does not support WebGL2 graphics needed for 3D particle sand.');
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
    // Only create/destroy on modal open/close; reactive option changes are synced via dedicated effects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTiltSandModal]);

  // DeviceMotion accelerometer listener (starts after Start / Pour tap)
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
      if (!accG || (accG.x === null && accG.y === null)) return;

      if (!gotSensorReading) {
        gotSensorReading = true;
        setMotionState('active');
        setShowDesktopHint(false);
      }

      // Skip overwriting keyboard / on-screen manual tilt if actively held
      if (pressedKeysRef.current.size > 0 || manualTiltRef.current) return;

      const rawX = accG.x ?? 0;
      const rawY = accG.y ?? 0;

      // Normalize iOS vs Android/W3C coordinate signs
      const sign = (isIOS ? 1 : -1) * (flipTiltRef.current ? -1 : 1);
      const gx = (rawX * sign) / 9.81;
      const gy = (rawY * sign) / 9.81;

      const rotated = rotateGravityByScreen(gx, gy, getScreenOrientationAngle());
      // When phone lies flat on desk (gx & gy small), give subtle resting downward bias or natural tilt
      engine.setGravityDirection(rotated.x, rotated.y);

      // Linear jerk/shake without gravity
      const lin = e.acceleration;
      if (lin && lin.x !== null && lin.y !== null) {
        const jMag = Math.hypot(lin.x, lin.y);
        if (jMag > 4.2) {
          const jRot = rotateGravityByScreen(lin.x * sign, lin.y * sign, getScreenOrientationAngle());
          engine.addShakeImpulse(jRot.x * 950, jRot.y * 950);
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
      if (keys.has('ArrowLeft') || keys.has('KeyA')) gx -= 0.95;
      if (keys.has('ArrowRight') || keys.has('KeyD')) gx += 0.95;
      if (keys.has('ArrowUp') || keys.has('KeyW')) gy += 0.95;
      if (keys.has('ArrowDown') || keys.has('KeyS')) gy -= 0.95;

      if (gx !== 0 || gy !== 0) {
        engine.setGravityDirection(gx, gy);
      } else if (!manualTiltRef.current) {
        engine.setGravityDirection(0, -1);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (menuOpen) setMenuOpen(false);
        else if (isZenMode) setIsZenMode(false);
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
        engineRef.current?.populateGrains('cascade');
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
  }, [showTiltSandModal, menuOpen, isZenMode, handleClose]);

  const handlePourStart = async () => {
    // Must happen synchronously inside user tap gesture for iOS Safari audio & motion unlock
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
    engineRef.current?.populateGrains('cascade');
    if (edgeHapticsRef.current) triggerHaptic(12);
    setTimeout(() => setShowDesktopHint(false), 6500);
  };

  // Canvas pointer plowing handlers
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

  const applyManualTilt = (gx: number, gy: number) => {
    manualTiltRef.current = { x: gx, y: gy };
    engineRef.current?.setGravityDirection(gx, gy);
  };

  const releaseManualTilt = () => {
    manualTiltRef.current = null;
    if (motionState !== 'active') {
      engineRef.current?.setGravityDirection(0, -1);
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
        isDarkBg ? 'bg-[#11100F] text-stone-100' : 'bg-[#F5F0E6] text-stone-900'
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

      {/* Top Floating Bar (Hidden in Zen Mode) */}
      {!isZenMode && !webglError && (
        <div className="fixed top-[max(0.65rem,env(safe-area-inset-top,0px))] left-3 right-3 sm:left-5 sm:right-5 z-20 flex items-center justify-between gap-2 pointer-events-none">
          {/* Left: Back & Title Pill */}
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                handleClose();
              }}
              aria-label={t('Close Pocket Tilt Sand')}
              className={`h-10 px-3 rounded-2xl backdrop-blur-md border font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all ${
                isDarkBg
                  ? 'bg-stone-900/75 hover:bg-stone-800/90 border-white/15 text-stone-100'
                  : 'bg-white/75 hover:bg-white/95 border-stone-300/80 text-stone-800'
              }`}
            >
              <X className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline">{t('Done')}</span>
            </button>

            {started && (
              <div
                className={`h-10 px-3 rounded-2xl backdrop-blur-md border hidden sm:flex items-center gap-2 shadow-sm ${
                  isDarkBg
                    ? 'bg-stone-900/65 border-white/10 text-stone-200'
                    : 'bg-white/65 border-stone-300/70 text-stone-800'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: TILT_SAND_PRESETS[presetId].swatch }}
                />
                <span className="text-xs font-black tracking-tight">
                  {t(TILT_SAND_PRESETS[presetId].name)} {t('Sand')}
                </span>
                {motionState === 'active' && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${
                      isDarkBg
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                        : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    }`}
                  >
                    {t('Tilt Active')}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right: Quick Action Controls */}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {started && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.triggerShakeBurst();
                    if (edgeHaptics) triggerHaptic(18);
                  }}
                  title={t('Shake Sand (Space)')}
                  aria-label={t('Shake Sand')}
                  className={`h-10 px-3 rounded-2xl backdrop-blur-md border font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all ${
                    isDarkBg
                      ? 'bg-stone-900/75 hover:bg-stone-800/90 border-white/15 text-amber-300'
                      : 'bg-white/80 hover:bg-white border-amber-300 text-amber-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('Shake')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.populateGrains('cascade');
                    if (edgeHaptics) triggerHaptic(10);
                  }}
                  title={t('Re-Pour Sand (R)')}
                  aria-label={t('Re-Pour Sand')}
                  className={`w-10 h-10 rounded-2xl backdrop-blur-md border flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-all ${
                    isDarkBg
                      ? 'bg-stone-900/75 hover:bg-stone-800/90 border-white/15 text-stone-200'
                      : 'bg-white/80 hover:bg-white border-stone-300/80 text-stone-700'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  title={soundEnabled ? t('Mute Sound (M)') : t('Enable Sound (M)')}
                  aria-label={soundEnabled ? t('Mute Sound') : t('Enable Sound')}
                  className={`w-10 h-10 rounded-2xl backdrop-blur-md border flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-all ${
                    isDarkBg
                      ? 'bg-stone-900/75 hover:bg-stone-800/90 border-white/15 text-stone-200'
                      : 'bg-white/80 hover:bg-white border-stone-300/80 text-stone-700'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-50" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setIsZenMode(true);
                  }}
                  title={t('Fullscreen Zen View')}
                  aria-label={t('Fullscreen Zen View')}
                  className={`w-10 h-10 rounded-2xl backdrop-blur-md border hidden sm:flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-all ${
                    isDarkBg
                      ? 'bg-stone-900/75 hover:bg-stone-800/90 border-white/15 text-stone-200'
                      : 'bg-white/80 hover:bg-white border-stone-300/80 text-stone-700'
                  }`}
                >
                  <Maximize2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  title={t('Sand Settings')}
                  aria-label={t('Sand Settings')}
                  aria-expanded={menuOpen}
                  className={`w-10 h-10 rounded-2xl backdrop-blur-md border flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-all ${
                    menuOpen
                      ? 'bg-amber-400 text-amber-950 border-amber-500'
                      : isDarkBg
                      ? 'bg-stone-900/75 hover:bg-stone-800/90 border-white/15 text-stone-100'
                      : 'bg-white/80 hover:bg-white border-stone-300/80 text-stone-800'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Restore Zen Mode Button */}
      {isZenMode && !webglError && (
        <button
          type="button"
          onClick={() => setIsZenMode(false)}
          aria-label={t('Exit Zen Mode')}
          className={`fixed top-[max(0.75rem,env(safe-area-inset-top,0px))] right-4 z-20 w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer transition-all ${
            isDarkBg
              ? 'bg-stone-900/70 border-white/15 text-white'
              : 'bg-white/70 border-stone-300 text-stone-800'
          }`}
        >
          <Minimize2 className="w-4 h-4" />
        </button>
      )}

      {/* Initial Start / Pour Overlay Card (Unlocks iOS Motion & Web Audio on Tap) */}
      {!started && !webglError && (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4 pointer-events-auto">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 sm:p-6 shadow-2xl border backdrop-blur-xl animate-in zoom-in-95 duration-200 text-center space-y-4 ${
              isDarkBg
                ? 'bg-stone-900/82 border-white/15 text-stone-100'
                : 'bg-[#FFFDF8]/84 border-stone-300/80 text-stone-900'
            }`}
          >
            <div className="w-16 h-16 mx-auto">
              <PocketTiltSandSticker className="w-full h-full drop-shadow-sm" />
            </div>

            <div>
              <h2 id="tilt-sand-title" className="text-xl font-black tracking-tight">
                {t('Pocket Tilt Sand')}
              </h2>
              <p className={`text-xs font-medium mt-1 leading-relaxed ${isDarkBg ? 'text-stone-300' : 'text-stone-600'}`}>
                {t('Drag to carve channels, tilt your device to slide dunes, and shake to scatter grains.')}
              </p>
            </div>

            {/* Sand Mineral Presets Row */}
            <div className="space-y-1.5">
              <p className={`text-[10px] font-black uppercase tracking-widest ${isDarkBg ? 'text-stone-400' : 'text-stone-500'}`}>
                {t('Choose Sand')}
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
                      className={`flex flex-col items-center gap-1 p-1.5 rounded-2xl border transition-all cursor-pointer active:scale-95 ${
                        selected
                          ? isDarkBg
                            ? 'bg-white/15 border-white shadow-xs'
                            : 'bg-amber-100/90 border-amber-500 shadow-xs'
                          : isDarkBg
                          ? 'bg-white/5 border-white/10 hover:bg-white/10'
                          : 'bg-white/60 border-stone-200 hover:bg-white'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full border border-black/20 shadow-inner block"
                        style={{ backgroundColor: p.swatch }}
                      />
                      <span className="text-[10px] font-bold truncate max-w-full">
                        {t(p.name)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Glass Surface Toggle */}
            <div className="flex items-center justify-center gap-2">
              {(['light', 'dark'] as TiltSandBackdrop[]).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setBackdrop(bg)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-black border cursor-pointer transition-all ${
                    backdrop === bg
                      ? isDarkBg
                        ? 'bg-stone-100 text-stone-900 border-stone-100'
                        : 'bg-stone-900 text-white border-stone-900'
                      : isDarkBg
                      ? 'bg-white/5 text-stone-300 border-white/15'
                      : 'bg-white/70 text-stone-700 border-stone-300'
                  }`}
                >
                  {bg === 'light' ? t('Light Glass') : t('Dark Glass')}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handlePourStart}
              className="w-full py-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-base shadow-lg border-2 border-amber-500/80 cursor-pointer active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <span>{t('Pour Sand')}</span>
            </button>

            <p className={`text-[10px] font-bold uppercase tracking-wider ${isDarkBg ? 'text-stone-400' : 'text-stone-500'}`}>
              {t('Tilt device • Drag to plow • 100% Offline GPU')}
            </p>
          </div>
        </div>
      )}

      {/* Floating Settings Popover Menu */}
      {started && menuOpen && !isZenMode && (
        <div
          className={`fixed right-3 sm:right-5 top-[calc(max(0.65rem,env(safe-area-inset-top,0px))+3rem)] z-30 w-[min(330px,calc(100vw-1.5rem))] max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-3xl p-4 shadow-2xl border backdrop-blur-xl space-y-4 animate-in slide-in-from-top-2 duration-150 ${
            isDarkBg
              ? 'bg-stone-900/90 border-white/15 text-stone-100'
              : 'bg-[#FFFDF8]/92 border-stone-300 text-stone-900'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Presets */}
          <div>
            <p className={`text-[10px] font-black uppercase tracking-wider mb-2 ${isDarkBg ? 'text-stone-400' : 'text-stone-500'}`}>
              {t('Mineral Sand')}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {PRESET_ORDER.map((id) => {
                const p = TILT_SAND_PRESETS[id];
                const selected = presetId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPresetId(id)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left cursor-pointer transition-all ${
                      selected
                        ? isDarkBg
                          ? 'bg-white/15 border-amber-400 text-white'
                          : 'bg-amber-100 border-amber-500 text-amber-950'
                        : isDarkBg
                        ? 'bg-white/5 border-white/10 text-stone-300 hover:bg-white/10'
                        : 'bg-white/80 border-stone-200 text-stone-700 hover:bg-white'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: p.swatch }}
                    />
                    <span className="text-xs font-black truncate">{t(p.name)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Touch Mode */}
          <div>
            <p className={`text-[10px] font-black uppercase tracking-wider mb-2 ${isDarkBg ? 'text-stone-400' : 'text-stone-500'}`}>
              {t('Touch Interaction')}
            </p>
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
                  className={`py-2 rounded-xl text-xs font-black border cursor-pointer transition-all ${
                    activeTool === m.id
                      ? 'bg-amber-400 text-amber-950 border-amber-500'
                      : isDarkBg
                      ? 'bg-white/5 border-white/10 text-stone-300'
                      : 'bg-white/80 border-stone-200 text-stone-700'
                  }`}
                >
                  {t(m.label)}
                </button>
              ))}
            </div>
          </div>

          {/* Surface Backdrop */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black">{t('Glass Surface')}</span>
            <div className="flex items-center gap-1.5">
              {(['light', 'dark'] as TiltSandBackdrop[]).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setBackdrop(bg)}
                  className={`px-3 py-1 rounded-xl text-xs font-black border cursor-pointer ${
                    backdrop === bg
                      ? isDarkBg
                        ? 'bg-stone-100 text-stone-900 border-stone-100'
                        : 'bg-stone-900 text-white border-stone-900'
                      : isDarkBg
                      ? 'bg-white/5 border-white/15 text-stone-300'
                      : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  {bg === 'light' ? t('Light') : t('Dark')}
                </button>
              ))}
            </div>
          </div>

          {/* Physics Sliders */}
          <div className="space-y-3 pt-1 border-t border-stone-400/20">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>{t('Sand Amount')}</span>
                <span className="opacity-70">{Math.round(amountRatio * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={amountRatio}
                onChange={(e) => setAmountRatio(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>{t('Grain Size')}</span>
                <span className="opacity-70">{grainSizeScale.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.65}
                step={0.05}
                value={grainSizeScale}
                onChange={(e) => setGrainSizeScale(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>{t('Gravity Speed')}</span>
                <span className="opacity-70">{gravityScale.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.35}
                max={1.65}
                step={0.05}
                value={gravityScale}
                onChange={(e) => setGravityScale(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Utility Toggles */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-stone-400/20">
            <button
              type="button"
              onClick={() => setShowTiltPad((p) => !p)}
              className={`px-2.5 py-2 rounded-xl text-xs font-black border flex items-center justify-center gap-1.5 cursor-pointer ${
                showTiltPad
                  ? 'bg-amber-400 text-amber-950 border-amber-500'
                  : isDarkBg
                  ? 'bg-white/5 border-white/10 text-stone-300'
                  : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t('Tilt Pad')}</span>
            </button>

            <button
              type="button"
              onClick={() => setEdgeHaptics((p) => !p)}
              className={`px-2.5 py-2 rounded-xl text-xs font-black border flex items-center justify-center gap-1.5 cursor-pointer ${
                edgeHaptics
                  ? isDarkBg
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : isDarkBg
                  ? 'bg-white/5 border-white/10 text-stone-400'
                  : 'bg-white border-stone-200 text-stone-500'
              }`}
            >
              <Vibrate className="w-3.5 h-3.5" />
              <span>{t('Edge Bump')}</span>
            </button>

            <button
              type="button"
              onClick={() => setFlipTilt((p) => !p)}
              className={`col-span-2 px-2.5 py-2 rounded-xl text-xs font-black border flex items-center justify-center gap-1.5 cursor-pointer ${
                flipTilt
                  ? isDarkBg
                    ? 'bg-indigo-500/25 text-indigo-300 border-indigo-400/50'
                    : 'bg-indigo-100 text-indigo-800 border-indigo-300'
                  : isDarkBg
                  ? 'bg-white/5 border-white/10 text-stone-300'
                  : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>{flipTilt ? t('Tilt Axis Flipped') : t('Flip Tilt Axis')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Floating Interaction Bar (Plow/Gather/Scatter quick switcher + Tilt Pad) */}
      {started && !isZenMode && !webglError && (
        <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] left-3 right-3 z-20 flex flex-col items-center gap-2 pointer-events-none">
          {/* Optional On-Screen Tilt Pad for Desktop / Stationary Tablets */}
          {(showTiltPad || motionState === 'unsupported') && (
            <div className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl backdrop-blur-md border shadow-md bg-black/15 dark:bg-white/10 border-white/20">
              <button
                type="button"
                aria-label={t('Tilt Left')}
                onPointerDown={() => applyManualTilt(-1.0, -0.15)}
                onPointerUp={releaseManualTilt}
                onPointerCancel={releaseManualTilt}
                onPointerLeave={releaseManualTilt}
                className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer active:scale-90 transition-transform ${
                  isDarkBg ? 'bg-stone-900/80 text-white' : 'bg-white/85 text-stone-800'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={t('Tilt Up')}
                onPointerDown={() => applyManualTilt(0, 1.0)}
                onPointerUp={releaseManualTilt}
                onPointerCancel={releaseManualTilt}
                onPointerLeave={releaseManualTilt}
                className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer active:scale-90 transition-transform ${
                  isDarkBg ? 'bg-stone-900/80 text-white' : 'bg-white/85 text-stone-800'
                }`}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={t('Tilt Down')}
                onPointerDown={() => applyManualTilt(0, -1.0)}
                onPointerUp={releaseManualTilt}
                onPointerCancel={releaseManualTilt}
                onPointerLeave={releaseManualTilt}
                className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer active:scale-90 transition-transform ${
                  isDarkBg ? 'bg-stone-900/80 text-white' : 'bg-white/85 text-stone-800'
                }`}
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={t('Tilt Right')}
                onPointerDown={() => applyManualTilt(1.0, -0.15)}
                onPointerUp={releaseManualTilt}
                onPointerCancel={releaseManualTilt}
                onPointerLeave={releaseManualTilt}
                className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer active:scale-90 transition-transform ${
                  isDarkBg ? 'bg-stone-900/80 text-white' : 'bg-white/85 text-stone-800'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Compact Tool Mode Pill + Desktop/Motion Hint */}
          <div
            className={`pointer-events-auto flex items-center gap-1 p-1 rounded-full backdrop-blur-md border shadow-md ${
              isDarkBg
                ? 'bg-stone-900/82 border-white/20'
                : 'bg-white/88 border-stone-300/90'
            }`}
          >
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-black cursor-pointer transition-all flex items-center gap-1 ${
                  activeTool === m.id
                    ? 'bg-amber-400 text-amber-950 shadow-xs'
                    : isDarkBg
                    ? 'text-stone-200 hover:text-white'
                    : 'text-stone-800 hover:text-black'
                }`}
              >
                <Hand className="w-3 h-3" />
                <span>{t(m.label)}</span>
              </button>
            ))}
          </div>

          {showDesktopHint && motionState !== 'active' && (
            <p className={`text-[10px] font-bold px-3 py-1 rounded-full backdrop-blur-sm ${
              isDarkBg ? 'bg-black/40 text-stone-300' : 'bg-white/70 text-stone-600'
            }`}>
              {t('Drag to plow • Arrow keys or WASD to tilt • Space to shake')}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
