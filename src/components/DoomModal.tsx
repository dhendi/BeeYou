import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  RotateCcw,
  Maximize2,
  Minimize2,
  Gamepad2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Crosshair,
  KeyRound,
  CornerDownLeft,
  Sliders,
  ChevronsLeft,
  ChevronsRight,
  FastForward,
  Menu,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { useModalBackHandler } from '../services/modalBackHandler';
import { t } from '../services/translator';
import {
  startDoomMusic,
  stopDoomMusic,
  playShotgunSound,
  playDoorSound,
  playItemPickupSound,
  setDoomMuted,
  isDoomMuted,
  toggleDoomMute,
} from '../utils/doomAudio';

const DOOM_WIDTH = 640;
const DOOM_HEIGHT = 400;
const WASM_URLS = [
  '/wasm/doom.wasm',
  'https://cdn.jsdelivr.net/npm/wasm-doom/wasm/doom.wasm',
];

interface DoomModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DoomModal: React.FC<DoomModalProps> = ({ isOpen, onClose }) => {
  const [engineMode, setEngineMode] = useState<'wasm' | 'dosbox'>('wasm');
  const [loadingStatus, setLoadingStatus] = useState<string>('Initializing DOOM WebAssembly...');
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(isDoomMuted());
  const [isSprintActive, setIsSprintActive] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);
  const gameInstanceRef = useRef<any>(null);
  const memoryRef = useRef<WebAssembly.Memory | null>(null);
  const activePointersRef = useRef<Map<number, number>>(new Map());
  const heldKeysRef = useRef<Set<number>>(new Set());

  useModalBackHandler(isOpen, onClose);

  // Map keyboard codes to Doom internal scan codes
  const mapKeyCode = useCallback((e: KeyboardEvent): number => {
    const code = e.code;

    // WASD and Arrow Navigation
    if (code === 'KeyW' || code === 'ArrowUp') return 173; // Up
    if (code === 'KeyS' || code === 'ArrowDown') return 175; // Down
    if (code === 'KeyA' || code === 'ArrowLeft') return 172; // Left
    if (code === 'KeyD' || code === 'ArrowRight') return 174; // Right

    // Strafe with comma and period
    if (code === 'Comma') return 44; // Strafe Left
    if (code === 'Period') return 46; // Strafe Right

    // Actions
    if (code === 'ControlLeft' || code === 'ControlRight') return 157; // Fire (Ctrl)
    if (code === 'Space' || code === 'KeyE') return 32; // Use / Open door (Space / E)
    if (code === 'Enter' || code === 'NumpadEnter') return 13; // Enter
    if (code === 'Escape') return 27; // Menu / Esc
    if (code === 'Backspace') return 127;
    if (code === 'AltLeft' || code === 'AltRight') return 184; // Strafe mode
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 182; // Speed run

    // Weapons 1-7
    if (e.keyCode >= 49 && e.keyCode <= 55) return e.keyCode;

    // Generic letters & digits
    if (e.keyCode >= 65 && e.keyCode <= 90) return e.keyCode + 32;
    if (e.keyCode >= 112 && e.keyCode <= 123) return e.keyCode + 75; // F1-F12

    return e.keyCode;
  }, []);

  const sendDoomEvent = useCallback((type: 'down' | 'up', doomCode: number) => {
    if (!gameInstanceRef.current) return;
    try {
      gameInstanceRef.current.exports.add_browser_event(type === 'down' ? 0 : 1, doomCode);
    } catch (err) {
      console.warn('DOOM event error:', err);
    }
  }, []);

  // Flush all held keys to 'up' to guarantee no stuck controls
  const releaseAllKeys = useCallback(() => {
    if (heldKeysRef.current.size > 0) {
      heldKeysRef.current.forEach((code) => {
        sendDoomEvent('up', code);
      });
      heldKeysRef.current.clear();
      activePointersRef.current.clear();
    }
  }, [sendDoomEvent]);

  // Pointer event handlers with Pointer Capture for ultra-reliable touch controls
  const handlePointerDown = (code: number, sfx?: () => void) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    activePointersRef.current.set(e.pointerId, code);
    heldKeysRef.current.add(code);
    sendDoomEvent('down', code);
    if (sfx) sfx();
    triggerHaptic('light');
  };

  const handlePointerUp = (code: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    activePointersRef.current.delete(e.pointerId);
    heldKeysRef.current.delete(code);
    sendDoomEvent('up', code);
  };

  // Keyboard Event Listeners for Native WASM
  useEffect(() => {
    if (!isOpen || engineMode !== 'wasm') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if modifier keys are pressed for browser actions
      if (e.ctrlKey && e.altKey) return;

      // Allow Escape to close modal if at top-level before loaded
      if (e.key === 'Escape' && !isLoaded) {
        onClose();
        return;
      }

      const doomCode = mapKeyCode(e);
      sendDoomEvent('down', doomCode);

      // Trigger SFX on keyboard fire / use
      if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
        playShotgunSound();
      } else if (e.code === 'Space' || e.code === 'KeyE') {
        playDoorSound();
      }

      // Prevent scrolling / default browser actions for game keys
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const doomCode = mapKeyCode(e);
      sendDoomEvent('up', doomCode);
    };

    const handleBlur = () => {
      releaseAllKeys();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      releaseAllKeys();
    };
  }, [isOpen, engineMode, isLoaded, mapKeyCode, sendDoomEvent, onClose, releaseAllKeys]);

  // Clean up native WASM game loop and audio on unmount or mode switch
  const cleanupGame = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    gameInstanceRef.current = null;
    memoryRef.current = null;
    releaseAllKeys();
    stopDoomMusic();
  }, [releaseAllKeys]);

  // Launch Native WebAssembly DOOM
  const startWasmDoom = useCallback(async () => {
    cleanupGame();
    setIsLoaded(false);
    setLoadError(null);

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    canvas.width = DOOM_WIDTH;
    canvas.height = DOOM_HEIGHT;

    try {
      setLoadingStatus('Downloading DOOM Wasm engine (1.7 MB compressed)...');

      const memory = new WebAssembly.Memory({ initial: 108 });
      memoryRef.current = memory;

      const startTime = performance.now();

      const handleDrawScreen = (offset: number) => {
        try {
          const screen = new Uint8ClampedArray(memory.buffer, offset, DOOM_WIDTH * DOOM_HEIGHT * 4);
          const frame = new ImageData(screen, DOOM_WIDTH, DOOM_HEIGHT);
          ctx.putImageData(frame, 0, 0);
        } catch {}
      };

      // Direct streaming instantiation for instant startup
      setLoadingStatus('Streaming & compiling WebAssembly engine...');
      let response: Response | null = null;
      let lastErr: any = null;
      for (const url of WASM_URLS) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            response = res;
            break;
          }
        } catch (e) {
          lastErr = e;
        }
      }
      if (!response) throw lastErr || new Error('Failed to load DOOM engine');

      const bytes = await response.arrayBuffer();

      const wasmModule = await WebAssembly.instantiate(bytes, {
        js: {
          js_console_log: () => {},
          js_stdout: () => {},
          js_stderr: () => {},
          js_draw_screen: handleDrawScreen,
          js_milliseconds_since_start: () => performance.now() - startTime,
        },
        env: {
          memory,
        },
      });

      gameInstanceRef.current = wasmModule.instance;
      setLoadingStatus('Starting DOOM engine...');

      // Call main() to initialize game
      (wasmModule.instance.exports as any).main();
      setIsLoaded(true);

      // Start retro E1M1 music if unmuted
      if (!isMuted) {
        startDoomMusic();
      }

      // 60 FPS Game Loop
      const step = () => {
        if (gameInstanceRef.current) {
          try {
            (gameInstanceRef.current.exports as any).doom_loop_step();
          } catch (e) {
            console.warn('Game loop step error:', e);
          }
          animFrameRef.current = requestAnimationFrame(step);
        }
      };
      animFrameRef.current = requestAnimationFrame(step);
    } catch (err: any) {
      console.error('DOOM Wasm launch failed:', err);
      setLoadError(err?.message || 'Failed to initialize DOOM engine');
    }
  }, [cleanupGame, isMuted]);

  useEffect(() => {
    if (!isOpen) {
      cleanupGame();
      return;
    }

    if (engineMode === 'wasm') {
      const timer = setTimeout(() => {
        startWasmDoom();
      }, 50);
      return () => {
        clearTimeout(timer);
        cleanupGame();
      };
    } else {
      stopDoomMusic();
    }
  }, [isOpen, engineMode, startWasmDoom, cleanupGame]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleRestart = () => {
    playChime('tap');
    triggerHaptic('medium');
    if (engineMode === 'wasm') {
      startWasmDoom();
    }
  };

  const handleToggleSound = () => {
    const nextMuted = toggleDoomMute();
    setIsMuted(nextMuted);
    triggerHaptic('selection');
    if (nextMuted) {
      stopDoomMusic();
    } else if (engineMode === 'wasm' && isLoaded) {
      startDoomMusic();
    }
  };

  const handleToggleSprint = () => {
    triggerHaptic('medium');
    setIsSprintActive((prev) => {
      const next = !prev;
      sendDoomEvent(next ? 'down' : 'up', 182); // Shift - Run
      return next;
    });
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="DOOM 1993 Fullscreen Pop-up"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100dvh',
        zIndex: 99999,
      }}
      className="fixed inset-0 z-[99999] bg-black text-white w-full h-[100dvh] max-h-[100dvh] flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-150"
    >
      {/* Floating HUD Header - Minimal & Functional */}
      <header className="absolute top-0 inset-x-0 z-40 p-2 sm:p-4 flex items-center justify-between pointer-events-none">
        {/* Left: Title Badge & Engine Switcher */}
        <div className="flex items-center gap-2 pointer-events-auto bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-red-500/40 shadow-xl">
          <Gamepad2 className="w-4 h-4 text-red-500 animate-pulse" />
          <span className="text-xs font-black tracking-widest text-red-400 uppercase font-mono">
            DOOM
          </span>
          <span className="text-[10px] font-bold text-stone-400 hidden md:inline">
            {engineMode === 'wasm' ? '• Ultra-Fast Wasm' : '• Classic DOSBox'}
          </span>

          {/* Engine Mode Switch */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              const nextMode = engineMode === 'wasm' ? 'dosbox' : 'wasm';
              setEngineMode(nextMode);
              if (nextMode === 'dosbox') stopDoomMusic();
            }}
            title="Switch Engine"
            className="ml-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-950 hover:bg-red-900 border border-red-700/60 text-red-300 transition cursor-pointer"
          >
            {engineMode === 'wasm' ? 'Classic DOS' : 'Fast WASM'}
          </button>
        </div>

        {/* Right: Sound, Controls & Exit */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-black/80 backdrop-blur-md px-2 py-1.5 rounded-full border border-stone-800 shadow-xl">
          {/* Sound Toggle */}
          <button
            type="button"
            onClick={handleToggleSound}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            className={`p-1.5 rounded-full border transition cursor-pointer ${
              !isMuted
                ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-400'
                : 'bg-white/10 border-white/15 text-stone-400 hover:text-white'
            }`}
          >
            {!isMuted ? <Volume2 className="w-3.5 h-3.5 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {/* Toggle Touch Controls */}
          <button
            type="button"
            onClick={() => setShowTouchControls((p) => !p)}
            title="Toggle On-Screen Touch Controls"
            className={`p-1.5 rounded-full border transition cursor-pointer ${
              showTouchControls
                ? 'bg-red-600/30 border-red-500 text-red-300'
                : 'bg-white/10 border-white/15 text-stone-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>

          {/* Restart */}
          <button
            type="button"
            onClick={handleRestart}
            title="Restart Game"
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-stone-300 hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="hidden sm:flex p-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-stone-300 hover:text-white transition cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Exit Button */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              triggerHaptic('light');
              cleanupGame();
              onClose();
            }}
            aria-label={t('Exit')}
            className="flex items-center gap-1 px-3 py-1 rounded-full bg-red-600 hover:bg-red-500 text-white font-black text-xs shadow-md transition active:scale-95 cursor-pointer ml-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t('Exit')}</span>
          </button>
        </div>
      </header>

      {/* Main Fullscreen Game Screen */}
      <main className="relative flex-1 w-full min-h-0 flex flex-col landscape:flex-row items-center justify-between bg-black overflow-hidden pt-12 landscape:pt-0 pb-1 landscape:pb-0">
        {/* Game Screen Container */}
        <div className="relative w-full landscape:w-auto h-full flex-1 min-h-0 max-h-[46dvh] landscape:max-h-full flex items-center justify-center overflow-hidden">
          {engineMode === 'wasm' ? (
            <>
              {/* Loading / Error Screen */}
              {!isLoaded && (
                <div className="absolute inset-0 z-20 bg-stone-950 flex flex-col items-center justify-center gap-3 p-4 text-center">
                  {loadError ? (
                    <div className="space-y-3 max-w-sm">
                      <p className="text-red-400 font-mono text-sm font-bold">{loadError}</p>
                      <button
                        type="button"
                        onClick={() => setEngineMode('dosbox')}
                        className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 text-white font-bold text-xs cursor-pointer"
                      >
                        Try Classic DOSBox Mode Instead
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 border-4 border-red-600/30 border-t-red-500 rounded-full animate-spin" />
                      <p className="text-xs font-mono font-bold text-red-400 tracking-wider">
                        {loadingStatus}
                      </p>
                      <p className="text-[11px] text-stone-400 max-w-xs font-mono">
                        Fast streaming WebAssembly engine with real-time audio synth!
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* Native Fullscreen Canvas */}
              <canvas
                ref={canvasRef}
                tabIndex={0}
                className="max-w-full max-h-full aspect-[4/3] object-contain cursor-crosshair focus:outline-none"
              />
            </>
          ) : (
            /* Classic DOSBox Mode (Features complete Sound Blaster 16 emulation) */
            <iframe
              src="https://js-dos.com/games/doom.exe.html"
              title="DOOM Classic DOSBox"
              className="w-full h-full aspect-[4/3] max-w-full max-h-full border-0 bg-black"
              allow="autoplay; fullscreen; keyboard"
              sandbox="allow-scripts allow-same-origin allow-pointer-lock"
            />
          )}
        </div>

        {/* On-Screen Mobile Touch Controls Overlay */}
        {showTouchControls && (
          <div className="w-full landscape:fixed landscape:inset-0 landscape:pointer-events-none z-30 px-2 sm:px-6 pb-[max(0.5rem,calc(env(safe-area-inset-bottom,0px)+0.25rem))] landscape:pb-0 flex flex-col gap-1.5 shrink-0">
            {/* Top Weapon Switcher Ribbon */}
            <div className="self-center flex items-center gap-1 sm:gap-1.5 p-1 bg-black/85 backdrop-blur-md rounded-2xl border border-white/10 pointer-events-auto shadow-lg touch-manipulation landscape:fixed landscape:top-2 landscape:left-1/2 landscape:-translate-x-1/2 landscape:z-50">
              <span className="text-[9px] sm:text-[10px] font-mono font-bold text-stone-400 px-1 hidden xs:inline">
                WEAPON:
              </span>
              {[
                { code: 49, label: '1 Fist' },
                { code: 50, label: '2 Pistol' },
                { code: 51, label: '3 Shotgun' },
                { code: 52, label: '4 Chaingun' },
                { code: 53, label: '5 Rocket' },
              ].map((w) => (
                <button
                  key={w.code}
                  type="button"
                  onPointerDown={handlePointerDown(w.code, playItemPickupSound)}
                  onPointerUp={handlePointerUp(w.code)}
                  className="px-2 py-0.5 sm:py-1 rounded-lg bg-white/10 hover:bg-amber-600/30 active:bg-amber-500 text-stone-300 active:text-white font-mono font-bold text-[9px] sm:text-xs border border-white/10 active:scale-95 transition cursor-pointer"
                >
                  {w.label}
                </button>
              ))}
            </div>

            {/* Bottom Controls Row: D-Pad & Actions */}
            <div className="flex items-end justify-between w-full max-w-4xl mx-auto landscape:fixed landscape:inset-x-0 landscape:bottom-3 landscape:px-4 landscape:pointer-events-none">
              {/* Left Compact Ergonomic D-Pad */}
              <div className="flex flex-col items-center bg-black/80 backdrop-blur-md p-1.5 rounded-2xl sm:rounded-3xl border border-white/15 pointer-events-auto shadow-2xl touch-manipulation landscape:fixed landscape:bottom-3 landscape:left-3">
                {/* Run sprint toggle chip */}
                <button
                  type="button"
                  onClick={handleToggleSprint}
                  aria-label="Toggle Sprint"
                  title={isSprintActive ? 'Sprint ON' : 'Sprint OFF'}
                  className={`w-full py-0.5 mb-1 rounded-lg border flex items-center justify-center gap-1 font-black active:scale-95 transition text-[9px] font-mono ${
                    isSprintActive
                      ? 'bg-red-600 text-white border-red-400 shadow-md animate-pulse'
                      : 'bg-white/10 text-stone-400 border-white/15 hover:text-white'
                  }`}
                >
                  <FastForward className="w-3 h-3" />
                  <span>{isSprintActive ? 'SPRINT ON' : 'SPRINT'}</span>
                </button>

                {/* Row 1: Strafe Left, Move Up, Strafe Right */}
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onPointerDown={handlePointerDown(44)}
                    onPointerUp={handlePointerUp(44)}
                    onPointerCancel={handlePointerUp(44)}
                    onLostPointerCapture={handlePointerUp(44)}
                    aria-label="Strafe Left"
                    title="Strafe Left"
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-amber-600/25 active:bg-amber-500 border border-amber-500/40 flex flex-col items-center justify-center text-amber-200 active:text-white active:scale-95 shadow-xs transition"
                  >
                    <ChevronsLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="text-[7px] sm:text-[8px] font-black font-mono">STRAFE</span>
                  </button>

                  <button
                    type="button"
                    onPointerDown={handlePointerDown(173)}
                    onPointerUp={handlePointerUp(173)}
                    onPointerCancel={handlePointerUp(173)}
                    onLostPointerCapture={handlePointerUp(173)}
                    aria-label="Move Forward"
                    className="w-11 h-11 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl bg-white/15 active:bg-red-600 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white active:scale-95 shadow-md transition"
                  >
                    <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>

                  <button
                    type="button"
                    onPointerDown={handlePointerDown(46)}
                    onPointerUp={handlePointerUp(46)}
                    onPointerCancel={handlePointerUp(46)}
                    onLostPointerCapture={handlePointerUp(46)}
                    aria-label="Strafe Right"
                    title="Strafe Right"
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-amber-600/25 active:bg-amber-500 border border-amber-500/40 flex flex-col items-center justify-center text-amber-200 active:text-white active:scale-95 shadow-xs transition"
                  >
                    <ChevronsRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="text-[7px] sm:text-[8px] font-black font-mono">STRAFE</span>
                  </button>
                </div>

                {/* Row 2: Turn Left, Move Down, Turn Right */}
                <div className="flex items-center gap-1 sm:gap-1.5 mt-1">
                  <button
                    type="button"
                    onPointerDown={handlePointerDown(172)}
                    onPointerUp={handlePointerUp(172)}
                    onPointerCancel={handlePointerUp(172)}
                    onLostPointerCapture={handlePointerUp(172)}
                    aria-label="Turn Left"
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white/15 active:bg-red-600 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white active:scale-95 shadow-md transition"
                  >
                    <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>

                  <button
                    type="button"
                    onPointerDown={handlePointerDown(175)}
                    onPointerUp={handlePointerUp(175)}
                    onPointerCancel={handlePointerUp(175)}
                    onLostPointerCapture={handlePointerUp(175)}
                    aria-label="Move Backward"
                    className="w-11 h-11 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl bg-white/15 active:bg-red-600 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white active:scale-95 shadow-md transition"
                  >
                    <ArrowDown className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>

                  <button
                    type="button"
                    onPointerDown={handlePointerDown(174)}
                    onPointerUp={handlePointerUp(174)}
                    onPointerCancel={handlePointerUp(174)}
                    onLostPointerCapture={handlePointerUp(174)}
                    aria-label="Turn Right"
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white/15 active:bg-red-600 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white active:scale-95 shadow-md transition"
                  >
                    <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>
              </div>

              {/* Right Tactile Action Cluster */}
              <div className="flex flex-col items-end gap-1.5 bg-black/80 backdrop-blur-md p-1.5 sm:p-2 rounded-2xl sm:rounded-3xl border border-white/15 pointer-events-auto shadow-2xl touch-manipulation landscape:fixed landscape:bottom-3 landscape:right-3">
                {/* Secondary Row: In-Game Menu & Enter */}
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onPointerDown={handlePointerDown(27)}
                    onPointerUp={handlePointerUp(27)}
                    onPointerCancel={handlePointerUp(27)}
                    onLostPointerCapture={handlePointerUp(27)}
                    aria-label="Doom Menu"
                    title="In-Game Menu (Esc)"
                    className="w-10 h-7 sm:w-12 sm:h-8 rounded-lg sm:rounded-xl bg-stone-800 active:bg-stone-600 border border-stone-600 text-stone-300 active:text-white flex items-center justify-center gap-1 active:scale-95 transition shadow-xs"
                  >
                    <Menu className="w-3.5 h-3.5" />
                    <span className="text-[8px] sm:text-[9px] font-mono font-bold">MENU</span>
                  </button>

                  <button
                    type="button"
                    onPointerDown={handlePointerDown(13)}
                    onPointerUp={handlePointerUp(13)}
                    onPointerCancel={handlePointerUp(13)}
                    onLostPointerCapture={handlePointerUp(13)}
                    aria-label="Enter"
                    title="Enter / Confirm"
                    className="w-10 h-7 sm:w-12 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-800 active:bg-emerald-600 border border-emerald-600 text-emerald-100 active:text-white flex items-center justify-center gap-1 active:scale-95 transition shadow-xs"
                  >
                    <CornerDownLeft className="w-3.5 h-3.5" />
                    <span className="text-[8px] sm:text-[9px] font-mono font-bold">ENTER</span>
                  </button>
                </div>

                {/* Primary Action Buttons: USE & FIRE */}
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onPointerDown={handlePointerDown(32, playDoorSound)}
                    onPointerUp={handlePointerUp(32)}
                    onPointerCancel={handlePointerUp(32)}
                    onLostPointerCapture={handlePointerUp(32)}
                    aria-label="Use / Open Door"
                    title="Open Doors, Flip Switches (Space)"
                    className="w-12 h-12 sm:w-15 sm:h-15 rounded-2xl sm:rounded-3xl bg-amber-600 active:bg-amber-500 hover:bg-amber-500 border-2 border-amber-400 text-white font-black flex flex-col items-center justify-center shadow-lg active:scale-95 transition"
                  >
                    <KeyRound className="w-5 h-5 sm:w-6 sm:h-6 mb-0.5" />
                    <span className="text-[10px] sm:text-xs font-mono tracking-wider">USE</span>
                  </button>

                  <button
                    type="button"
                    onPointerDown={handlePointerDown(157, playShotgunSound)}
                    onPointerUp={handlePointerUp(157)}
                    onPointerCancel={handlePointerUp(157)}
                    onLostPointerCapture={handlePointerUp(157)}
                    aria-label="Fire Weapon"
                    title="Fire Weapon (Ctrl)"
                    className="w-14 h-14 sm:w-18 sm:h-18 rounded-2xl sm:rounded-3xl bg-red-600 active:bg-red-500 hover:bg-red-500 border-2 border-red-400 text-white font-black flex flex-col items-center justify-center shadow-2xl active:scale-95 transition"
                  >
                    <Crosshair className="w-6 h-6 sm:w-7 sm:h-7 mb-0.5 animate-pulse" />
                    <span className="text-[10px] sm:text-xs font-mono tracking-widest">FIRE</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>,
    document.body
  );
};
