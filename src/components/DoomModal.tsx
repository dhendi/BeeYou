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
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { useModalBackHandler } from '../services/modalBackHandler';
import { t } from '../services/translator';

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
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    return typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);
  const gameInstanceRef = useRef<any>(null);
  const memoryRef = useRef<WebAssembly.Memory | null>(null);

  useModalBackHandler(isOpen, onClose);

  // Map keyboard codes to Doom internal scan codes
  const mapKeyCode = useCallback((e: KeyboardEvent): number => {
    const code = e.code;

    // WASD and Arrow Navigation
    if (code === 'KeyW' || code === 'ArrowUp') return 173; // Up
    if (code === 'KeyS' || code === 'ArrowDown') return 175; // Down
    if (code === 'KeyA' || code === 'ArrowLeft') return 172; // Left
    if (code === 'KeyD' || code === 'ArrowRight') return 174; // Right

    // Actions
    if (code === 'ControlLeft' || code === 'ControlRight') return 157; // Fire (Ctrl)
    if (code === 'Space' || code === 'KeyE') return 32; // Use / Open door (Space / E)
    if (code === 'Enter' || code === 'NumpadEnter') return 13; // Enter
    if (code === 'Escape') return 27; // Menu / Esc
    if (code === 'Backspace') return 127;
    if (code === 'AltLeft' || code === 'AltRight') return 184; // Strafe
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

  // Keyboard Event Listeners for Native WASM
  useEffect(() => {
    if (!isOpen || engineMode !== 'wasm') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if modifier keys are pressed for browser actions
      if (e.ctrlKey && e.altKey) return;

      // Allow Escape to close modal if at top-level, else let Doom menu handle it
      if (e.key === 'Escape' && !isLoaded) {
        onClose();
        return;
      }

      const doomCode = mapKeyCode(e);
      sendDoomEvent('down', doomCode);

      // Prevent scrolling / default browser actions for game keys
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const doomCode = mapKeyCode(e);
      sendDoomEvent('up', doomCode);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isOpen, engineMode, isLoaded, mapKeyCode, sendDoomEvent, onClose]);

  // Clean up native WASM game loop on unmount or mode switch
  const cleanupGame = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    gameInstanceRef.current = null;
    memoryRef.current = null;
  }, []);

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
  }, [cleanupGame]);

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
        width: '100vw',
        height: '100vh',
        zIndex: 99999,
      }}
      className="fixed inset-0 z-[99999] bg-black text-white w-screen h-screen flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-150"
    >
      {/* Floating HUD Header - Minimal & Unobtrusive */}
      <header className="absolute top-0 inset-x-0 z-40 p-2 sm:p-4 flex items-center justify-between pointer-events-none">
        {/* Left: Title Badge & Engine Switcher */}
        <div className="flex items-center gap-2 pointer-events-auto bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-full border border-red-500/40 shadow-lg">
          <Gamepad2 className="w-4 h-4 text-red-500 animate-pulse" />
          <span className="text-xs font-black tracking-widest text-red-400 uppercase font-mono">
            DOOM
          </span>
          <span className="text-[10px] font-bold text-stone-400 hidden sm:inline">
            {engineMode === 'wasm' ? '• Ultra-Fast Native Wasm' : '• Classic DOSBox'}
          </span>

          {/* Engine Mode Switch */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setEngineMode((m) => (m === 'wasm' ? 'dosbox' : 'wasm'));
            }}
            title="Switch Engine"
            className="ml-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-950 hover:bg-red-900 border border-red-700/60 text-red-300 transition cursor-pointer"
          >
            {engineMode === 'wasm' ? 'Classic DOS' : 'Fast WASM'}
          </button>
        </div>

        {/* Right: Controls & Exit */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-black/75 backdrop-blur-md px-2 py-1.5 rounded-full border border-stone-800 shadow-lg">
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
      <main className="relative flex-1 w-full h-full flex items-center justify-center bg-black overflow-hidden">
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
                      className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 text-white font-bold text-xs"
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
                      Fast streaming WebAssembly engine. Ready in just a couple seconds!
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Native Fullscreen Canvas */}
            <canvas
              ref={canvasRef}
              tabIndex={0}
              className="w-full h-full max-w-full max-h-full object-contain cursor-crosshair focus:outline-none"
            />
          </>
        ) : (
          /* Classic DOSBox Mode */
          <iframe
            src="https://js-dos.com/games/doom.exe.html"
            title="DOOM Classic DOSBox"
            className="w-full h-full border-0 bg-black"
            allow="autoplay; fullscreen; keyboard"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"
          />
        )}

        {/* On-Screen Mobile Touch Controls Overlay */}
        {showTouchControls && (
          <div className="absolute inset-x-0 bottom-3 z-30 px-3 sm:px-8 flex items-end justify-between pointer-events-none">
            {/* Left D-Pad */}
            <div className="grid grid-cols-3 gap-1.5 p-2 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 pointer-events-auto touch-manipulation">
              <div />
              <button
                type="button"
                onPointerDown={() => sendDoomEvent('down', 173)}
                onPointerUp={() => sendDoomEvent('up', 173)}
                className="w-12 h-12 rounded-xl bg-white/15 active:bg-red-600 flex items-center justify-center text-white active:scale-95 transition"
              >
                <ArrowUp className="w-6 h-6" />
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => sendDoomEvent('down', 172)}
                onPointerUp={() => sendDoomEvent('up', 172)}
                className="w-12 h-12 rounded-xl bg-white/15 active:bg-red-600 flex items-center justify-center text-white active:scale-95 transition"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => sendDoomEvent('down', 175)}
                onPointerUp={() => sendDoomEvent('up', 175)}
                className="w-12 h-12 rounded-xl bg-white/15 active:bg-red-600 flex items-center justify-center text-white active:scale-95 transition"
              >
                <ArrowDown className="w-6 h-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => sendDoomEvent('down', 174)}
                onPointerUp={() => sendDoomEvent('up', 174)}
                className="w-12 h-12 rounded-xl bg-white/15 active:bg-red-600 flex items-center justify-center text-white active:scale-95 transition"
              >
                <ArrowRight className="w-6 h-6" />
              </button>
            </div>

            {/* Right Action Buttons */}
            <div className="flex items-center gap-2.5 p-2 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 pointer-events-auto touch-manipulation">
              {/* Fire (Ctrl - 157) */}
              <button
                type="button"
                onPointerDown={() => sendDoomEvent('down', 157)}
                onPointerUp={() => sendDoomEvent('up', 157)}
                className="w-14 h-14 rounded-2xl bg-red-600 active:bg-red-500 text-white font-black text-xs flex flex-col items-center justify-center shadow-lg active:scale-95 transition"
              >
                <Crosshair className="w-5 h-5 mb-0.5" />
                <span>FIRE</span>
              </button>

              {/* Open / Use (Space - 32) */}
              <button
                type="button"
                onPointerDown={() => sendDoomEvent('down', 32)}
                onPointerUp={() => sendDoomEvent('up', 32)}
                className="w-14 h-14 rounded-2xl bg-amber-600 active:bg-amber-500 text-white font-black text-xs flex flex-col items-center justify-center shadow-lg active:scale-95 transition"
              >
                <KeyRound className="w-5 h-5 mb-0.5" />
                <span>USE</span>
              </button>

              {/* Enter (13) */}
              <button
                type="button"
                onPointerDown={() => sendDoomEvent('down', 13)}
                onPointerUp={() => sendDoomEvent('up', 13)}
                className="w-11 h-11 rounded-xl bg-emerald-700 active:bg-emerald-600 text-white font-black text-[10px] flex flex-col items-center justify-center active:scale-95 transition"
              >
                <CornerDownLeft className="w-4 h-4" />
                <span>ENTER</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>,
    document.body
  );
};
