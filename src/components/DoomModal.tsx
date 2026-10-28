import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ArrowLeft, RotateCcw, Maximize2, Minimize2, ExternalLink, Gamepad2, Info } from 'lucide-react';
import { playChime } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { useModalBackHandler } from '../services/modalBackHandler';
import { t } from '../services/translator';

interface DoomModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DoomModal: React.FC<DoomModalProps> = ({ isOpen, onClose }) => {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useModalBackHandler(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // If fullscreen, exit fullscreen first, else close modal
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  const handleRestart = () => {
    playChime('tap');
    triggerHaptic('medium');
    setIsLoaded(false);
    setIframeKey((k) => k + 1);
  };

  if (!isOpen) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="DOOM 1993 Easter Egg"
      className="fixed inset-0 z-[250] bg-black/98 backdrop-blur-2xl flex flex-col text-white select-none animate-in fade-in duration-200"
    >
      {/* Top Retro HUD Navigation Bar */}
      <header className="relative z-30 pt-[max(0.6rem,calc(env(safe-area-inset-top,0px)+0.4rem))] px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between border-b border-red-900/40 bg-gradient-to-r from-red-950/40 via-stone-950 to-red-950/40 backdrop-blur-md shrink-0 gap-2">
        {/* Left: Exit */}
        <button
          type="button"
          onClick={() => {
            playChime('tap');
            triggerHaptic('light');
            onClose();
          }}
          aria-label={t('Exit DOOM')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-950/60 hover:bg-red-900/60 border border-red-700/50 text-red-200 hover:text-white text-xs font-black backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xs shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-red-400" />
          <span>{t('Exit')}</span>
          <span className="hidden sm:inline text-[10px] font-mono text-red-400/80 ml-0.5">[Esc]</span>
        </button>

        {/* Center: Title & Easter Egg Badge */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-red-900/40 border border-red-500/50 flex items-center justify-center p-1.5 shrink-0 shadow-xs text-red-400">
            <Gamepad2 className="w-full h-full" />
          </div>
          <div className="truncate text-center sm:text-left">
            <div className="flex items-center gap-1.5 justify-center sm:justify-start">
              <h1 className="text-sm sm:text-base font-black tracking-widest text-red-400 uppercase font-mono">
                DOOM (1993)
              </h1>
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-red-500/20 border border-red-500/40 text-red-300 tracking-wider">
                Easter Egg
              </span>
            </div>
            <p className="text-[10px] sm:text-xs text-stone-400 font-mono truncate">
              Yes, BeeYou can run DOOM!
            </p>
          </div>
        </div>

        {/* Right: Actions (Restart, Fullscreen, Open external) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleRestart}
            title="Restart DOOM"
            aria-label="Restart DOOM"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-stone-300 hover:text-white transition-all active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            aria-label="Toggle Fullscreen"
            className="hidden sm:flex p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-stone-300 hover:text-white transition-all active:scale-95 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <a
            href="https://js-dos.com/games/doom.exe.html"
            target="_blank"
            rel="noopener noreferrer"
            title="Open in new window"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-stone-300 hover:text-white transition-all active:scale-95 cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </header>

      {/* Main Emulator Viewport */}
      <main className="relative z-10 flex-1 overflow-hidden flex flex-col items-center justify-center p-2 sm:p-4 bg-stone-950">
        <div className="relative w-full h-full max-w-4xl max-h-[700px] flex flex-col items-center justify-center rounded-2xl overflow-hidden border-2 border-red-900/60 shadow-[0_0_50px_rgba(220,38,38,0.2)] bg-black">
          {/* Loading Indicator */}
          {!isLoaded && (
            <div className="absolute inset-0 z-20 bg-stone-950 flex flex-col items-center justify-center gap-3 text-center p-4">
              <div className="w-10 h-10 border-4 border-red-600/30 border-t-red-500 rounded-full animate-spin" />
              <p className="text-xs font-mono font-bold text-red-400 tracking-wider">
                INITIALIZING DOOM V1.9 DOS ENGINE...
              </p>
              <p className="text-[11px] text-stone-400 max-w-xs">
                Downloading shareware assets via WebAssembly. Tap or click inside the window once loaded to play!
              </p>
            </div>
          )}

          {/* DOOM Emulator Iframe */}
          <iframe
            key={iframeKey}
            src="https://js-dos.com/games/doom.exe.html"
            title="DOOM (1993) WebAssembly DOS Emulator"
            onLoad={() => setIsLoaded(true)}
            className="w-full h-full border-0 bg-black"
            allow="autoplay; fullscreen; keyboard"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"
          />
        </div>
      </main>

      {/* Footer Instructions */}
      <footer className="relative z-30 pb-[max(0.6rem,calc(env(safe-area-inset-bottom,0px)+0.4rem))] px-3 sm:px-6 py-2 border-t border-red-950/60 bg-stone-950/95 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone-400 shrink-0">
        <div className="flex items-center gap-1.5 text-red-400 font-bold">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>Click game canvas once to capture keyboard & mouse.</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-stone-300">
          <span><kbd className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200 border border-stone-700">WASD / Arrows</kbd> Move</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200 border border-stone-700">Ctrl / Space</kbd> Fire / Open</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200 border border-stone-700">1 - 7</kbd> Weapon</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200 border border-stone-700">Esc</kbd> Menu</span>
        </div>
      </footer>
    </div>
  );
};
