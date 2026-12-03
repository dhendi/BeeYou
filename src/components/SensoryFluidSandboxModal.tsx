import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  RotateCcw,
  Waves,
  Sun,
  Palette,
  Orbit,
  HelpCircle,
  CircleDot,
  Droplets,
  Scissors,
  Wind,
  Stamp,
  Eraser,
  Star,
  Heart,
  Clock,
} from 'lucide-react';
import { playChime } from '../utils/audio';
import {
  useStimTimeLimit,
  StimCountdownBadge,
  CaregiverStimWheelModal,
  StimBreakFinishedOverlay,
} from './common/StimTimeLimitBar';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';
import {
  FidgetBubblesSticker,
  TurtleSpringLagoonPoolSticker,
  TurtlePondFidgetBubblesSticker,
  BeeMascotSticker,
  DinoRexSticker,
  FrogMascotSticker,
} from './icons/JournalStickers';
import { triggerHaptic } from './fidgets/FidgetAudioEngine';
import { createFluidSimulation, FluidEngineInstance, ColorRGB } from './fidgets/PavelFluidEngine';
import { KineticSandEngine, SandTool, SandStampShape } from './fidgets/KineticSandEngine';

export type SandboxMode = 'fluid' | 'sand' | 'lava' | 'cosmic';
export type PaletteId = 'aurora' | 'sunset' | 'ocean' | 'honey';

export const KINETIC_SAND_COLORS = [
  { id: 'pink', name: 'Neon Pink', hex: '#ec4899' },
  { id: 'cyan', name: 'Electric Cyan', hex: '#06b6d4' },
  { id: 'amber', name: 'Golden Amber', hex: '#f59e0b' },
  { id: 'purple', name: 'Royal Purple', hex: '#8b5cf6' },
  { id: 'emerald', name: 'Emerald Teal', hex: '#10b981' },
  { id: 'coral', name: 'Coral Rose', hex: '#f43f5e' },
  { id: 'beach', name: 'Natural Sand', hex: '#fde68a' },
];

interface PaletteOption {
  id: PaletteId;
  label: string;
  badge: string;
  colors: ColorRGB[];
  displayHex: string[];
}

const PALETTES: Record<PaletteId, PaletteOption> = {
  aurora: {
    id: 'aurora',
    label: 'Aurora Lagoon',
    badge: 'Teal & Purple',
    colors: [
      { r: 0.1, g: 0.9, b: 0.65 },
      { r: 0.2, g: 0.6, b: 0.95 },
      { r: 0.75, g: 0.25, b: 0.95 },
    ],
    displayHex: ['#10b981', '#06b6d4', '#a855f7'],
  },
  sunset: {
    id: 'sunset',
    label: 'Warm Sunset',
    badge: 'Coral & Gold',
    colors: [
      { r: 0.95, g: 0.5, b: 0.15 },
      { r: 0.95, g: 0.25, b: 0.4 },
      { r: 0.9, g: 0.75, b: 0.15 },
    ],
    displayHex: ['#f97316', '#f43f5e', '#eab308'],
  },
  ocean: {
    id: 'ocean',
    label: 'Deep Ocean',
    badge: 'Turquoise & Blue',
    colors: [
      { r: 0.05, g: 0.45, b: 0.95 },
      { r: 0.15, g: 0.85, b: 0.9 },
      { r: 0.35, g: 0.95, b: 0.75 },
    ],
    displayHex: ['#0284c7', '#06b6d4', '#14b8a6'],
  },
  honey: {
    id: 'honey',
    label: 'Golden Honey',
    badge: 'Warm Amber',
    colors: [
      { r: 0.98, g: 0.78, b: 0.2 },
      { r: 0.9, g: 0.58, b: 0.1 },
      { r: 0.85, g: 0.42, b: 0.15 },
    ],
    displayHex: ['#f59e0b', '#d97706', '#b45309'],
  },
};


function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export const SensoryFluidSandboxModal: React.FC = () => {
  const {
    showFluidSandboxModal,
    setShowFluidSandboxModal,
    setShowFidgetModal,
    activeTheme,
    announce,
  } = useApp();

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const [activeMode, setActiveMode] = useState<SandboxMode>('fluid');
  const [activePaletteId, setActivePaletteId] = useState<PaletteId>(isTurtleTheme ? 'aurora' : 'sunset');
  const [isZenMode, setIsZenMode] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showHelpDrawer, setShowHelpDrawer] = useState<boolean>(false);
  const [showTimerPopover, setShowTimerPopover] = useState<boolean>(false);

  const stimTimer = useStimTimeLimit({
    isOpen: showFluidSandboxModal,
    isActiveSession: true,
    onExpire: () => {
      setSoundEnabled(false);
      setShowTimerPopover(false);
    },
  });

  // Kinetic Sand State
  const [activeSandTool, setActiveSandTool] = useState<SandTool>('pour');
  const [activeSandColor, setActiveSandColor] = useState<string>('#ec4899');
  const [isRainbowPour, setIsRainbowPour] = useState<boolean>(false);
  const [activeSandStamp, setActiveSandStamp] = useState<SandStampShape>('star');

  // Separate canvas refs: WebGL cannot share the same DOM canvas with 2D context
  const fluidCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const fluidEngineRef = useRef<FluidEngineInstance | null>(null);
  const sandEngineRef = useRef<KineticSandEngine | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastSoundTimeRef = useRef<number>(0);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const bgAudioRef = useRef<{
    mode: SandboxMode;
    masterGain: GainNode;
    nodes: AudioNode[];
    stoppable: Array<{ stop: () => void }>;
  } | null>(null);

  const soundEnabledRef = useRef<boolean>(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const activeModeRef = useRef<SandboxMode>(activeMode);
  useEffect(() => {
    activeModeRef.current = activeMode;
  }, [activeMode]);

  const activeSandToolRef = useRef<SandTool>(activeSandTool);
  useEffect(() => {
    activeSandToolRef.current = activeSandTool;
  }, [activeSandTool]);

  // Sand / 2D particles state
  const sandParticlesRef = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
    size: number;
    settled: boolean;
  }>>([]);

  // Lava blobs state
  const lavaBlobsRef = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    targetY: number;
    phase: number;
  }>>([]);

  // Cosmic particles state
  const cosmicParticlesRef = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    trail: Array<{ x: number; y: number }>;
  }>>([]);

  const handleClose = useCallback(() => {
    setShowFluidSandboxModal(false);
  }, [setShowFluidSandboxModal]);

  useModalBackHandler(showFluidSandboxModal, () => {
    if (isZenMode) {
      setIsZenMode(false);
    } else {
      handleClose();
    }
  });

  // Keyboard navigation & shortcuts
  useEffect(() => {
    if (!showFluidSandboxModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (isZenMode) setIsZenMode(false);
        else handleClose();
      } else if (e.key === '1') {
        setActiveMode('fluid');
      } else if (e.key === '2') {
        setActiveMode('sand');
      } else if (e.key === '3') {
        setActiveMode('lava');
      } else if (e.key === '4') {
        setActiveMode('cosmic');
      } else if (e.key.toLowerCase() === 'm') {
        setSoundEnabled((prev) => !prev);
      } else if (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'z') {
        setIsZenMode((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFluidSandboxModal, isZenMode, handleClose]);

  // Audio context accessor & iOS WebKit unlock
  const getAudioContext = useCallback(() => {
    try {
      if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
        const session = (navigator as any).audioSession;
        if (session && session.type !== 'playback') {
          session.type = 'playback';
        }
      }
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      return audioCtxRef.current;
    } catch (e) {
      return null;
    }
  }, []);

  const stopBgSound = useCallback(() => {
    const active = bgAudioRef.current;
    if (!active) return;
    bgAudioRef.current = null;
    const ctx = audioCtxRef.current;
    if (ctx) {
      try {
        const now = ctx.currentTime;
        active.masterGain.gain.cancelScheduledValues(now);
        active.masterGain.gain.setValueAtTime(active.masterGain.gain.value, now);
        active.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      } catch {}
    }
    setTimeout(() => {
      active.stoppable.forEach((s) => {
        try { s.stop(); } catch {}
      });
      active.nodes.forEach((n) => {
        try { n.disconnect(); } catch {}
      });
    }, 95);
  }, []);

  const startBgSound = useCallback((ctx: AudioContext, mode: SandboxMode) => {
    if (!soundEnabledRef.current) return;
    if (bgAudioRef.current?.mode === mode) return;
    if (bgAudioRef.current) {
      stopBgSound();
    }

    try {
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      const targetGain = mode === 'sand' || mode === 'fluid' ? 0.16 : 0.13;
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.45);
      masterGain.connect(ctx.destination);

      const nodes: AudioNode[] = [masterGain];
      const stoppable: Array<{ stop: () => void }> = [];

      // Helper: create a smooth seamless 3-second pink/brown ambient noise loop buffer
      const createNoiseLoop = (isBrown: boolean, filterType: BiquadFilterType, freq: number, q: number, lfoHz: number, lfoDepth: number, vol: number) => {
        const dur = 3.0;
        const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        let state = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          state = isBrown ? (state + 0.03 * white) / 1.03 : (state + 0.08 * white) / 1.08;
          ch[i] = state * (isBrown ? 3.2 : 2.1);
        }
        // Short crossfade at loop boundaries so seamless looping has zero clicks
        const fadeSamples = Math.min(2048, Math.floor(len * 0.05));
        for (let i = 0; i < fadeSamples; i++) {
          const t = i / fadeSamples;
          const tailIdx = len - fadeSamples + i;
          const blended = ch[i] * t + ch[tailIdx] * (1 - t);
          ch[i] = blended;
          ch[tailIdx] = blended;
        }

        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(freq, now);
        filter.Q.setValueAtTime(q, now);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(lfoHz, now);
        lfoGain.gain.setValueAtTime(lfoDepth, now);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        const bedGain = ctx.createGain();
        bedGain.gain.setValueAtTime(vol, now);

        src.connect(filter);
        filter.connect(bedGain);
        bedGain.connect(masterGain);

        src.start(now);
        lfo.start(now);
        nodes.push(src, filter, lfo, lfoGain, bedGain);
        stoppable.push(src, lfo);
      };

      const addSoftPad = (freqs: number[], cutoff: number, lfoHz: number, vol: number) => {
        const padFilter = ctx.createBiquadFilter();
        padFilter.type = 'lowpass';
        padFilter.frequency.setValueAtTime(cutoff, now);

        const padGain = ctx.createGain();
        padGain.gain.setValueAtTime(vol, now);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(lfoHz, now);
        lfoGain.gain.setValueAtTime(vol * 0.25, now);
        lfo.connect(lfoGain);
        lfoGain.connect(padGain.gain);

        padFilter.connect(padGain);
        padGain.connect(masterGain);
        lfo.start(now);

        nodes.push(padFilter, padGain, lfo, lfoGain);
        stoppable.push(lfo);

        freqs.forEach((f) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(1 / freqs.length, now);
          osc.connect(g);
          g.connect(padFilter);
          osc.start(now);
          nodes.push(osc, g);
          stoppable.push(osc);
        });
      };

      if (mode === 'fluid') {
        createNoiseLoop(false, 'bandpass', 420, 0.9, 0.14, 150, 0.85);
        addSoftPad([196, 293.66], 520, 0.1, 0.28);
      } else if (mode === 'sand') {
        createNoiseLoop(true, 'lowpass', 440, 0.7, 0.11, 130, 0.9);
        addSoftPad([174.61, 261.63], 420, 0.08, 0.22);
      } else if (mode === 'lava') {
        createNoiseLoop(true, 'lowpass', 240, 0.8, 0.09, 70, 0.75);
        addSoftPad([110, 164.81], 300, 0.08, 0.55);
      } else {
        createNoiseLoop(false, 'lowpass', 360, 0.6, 0.08, 90, 0.45);
        addSoftPad([220, 329.63, 440], 680, 0.09, 0.6);
      }

      bgAudioRef.current = { mode, masterGain, nodes, stoppable };
    } catch {}
  }, [stopBgSound]);

  const withRunningAudio = useCallback((fn: (ctx: AudioContext) => void) => {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
      fn(ctx);
      return;
    }
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {}
    ctx.resume().then(() => {
      if (ctx.state === 'running') {
        fn(ctx);
      }
    }).catch(() => {});
  }, [getAudioContext]);

  // Synchronize continuous background soundscape with open state, active mode, soundEnabled, & iOS gesture unlock
  useEffect(() => {
    if (!showFluidSandboxModal || !soundEnabled) {
      stopBgSound();
      return;
    }

    const syncBg = () => {
      if (!soundEnabledRef.current) return;
      withRunningAudio((ctx) => {
        if (soundEnabledRef.current) {
          startBgSound(ctx, activeModeRef.current);
        }
      });
    };

    syncBg();
    window.addEventListener('pointerdown', syncBg, { passive: true });
    window.addEventListener('touchstart', syncBg, { passive: true });
    window.addEventListener('touchend', syncBg, { passive: true });
    window.addEventListener('click', syncBg, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', syncBg);
      window.removeEventListener('touchstart', syncBg);
      window.removeEventListener('touchend', syncBg);
      window.removeEventListener('click', syncBg);
    };
  }, [showFluidSandboxModal, activeMode, soundEnabled, startBgSound, stopBgSound, withRunningAudio]);

  // Ensure BG sound stops immediately when modal closes or unmounts
  useEffect(() => {
    return () => {
      stopBgSound();
    };
  }, [stopBgSound]);

  // Resonant water droplet & aquatic ripple synthesizer for 'fluid' mode
  const playWaterSound = useCallback((xRatio = 0.5, yRatio = 0.5, intensity = 0.6) => {
    if (!soundEnabledRef.current) return;
    const now = Date.now();
    if (now - lastSoundTimeRef.current < 65) return;
    lastSoundTimeRef.current = now;

    triggerHaptic(6);

    try {
      withRunningAudio((ctx) => {
        if (!soundEnabledRef.current) return;
        const t = ctx.currentTime;

      // Minnaert acoustic bubble pitch sweep (sweeps upward dynamically)
      const baseFreq = 340 + xRatio * 280 + (Math.random() - 0.5) * 40;
      const targetFreq = baseFreq * (1.75 + Math.random() * 0.35);

      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(targetFreq, t + 0.065);

      const oscVol = Math.min(0.045, 0.025 * intensity);
      oscGain.gain.setValueAtTime(0.001, t);
      oscGain.gain.linearRampToValueAtTime(oscVol, t + 0.005);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.085);

      // Secondary soft aquatic spray / surface ripple (bandpassed pink noise)
      const bufLen = Math.floor(ctx.sampleRate * 0.09);
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let pink = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        pink = (pink + 0.05 * white) / 1.05;
        data[i] = pink * 2.0;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950 + xRatio * 450, t);
      filter.Q.setValueAtTime(2.2, t);

      const noiseGain = ctx.createGain();
      const noiseVol = Math.min(0.03, 0.018 * intensity);
      noiseGain.gain.setValueAtTime(noiseVol, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);

      noiseSource.start(t);
      });
    } catch (e) {}
  }, [withRunningAudio]);

  // Tactile kinetic sand audio synthesizer with tool-specific granular acoustics
  const playSandSound = useCallback((tool: SandTool = 'pour', intensity = 0.5) => {
    if (!soundEnabledRef.current) return;
    const now = Date.now();
    if (now - lastSoundTimeRef.current < 55) return;
    lastSoundTimeRef.current = now;

    try {
      withRunningAudio((ctx) => {
        if (!soundEnabledRef.current) return;
        const t = ctx.currentTime;

      if (tool === 'slice') {
        // Crisp knife cutting / slicing through cohesive sand block
        triggerHaptic(Math.round(14 + intensity * 10));
        const bufLen = Math.floor(ctx.sampleRate * 0.06);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2300 + Math.random() * 300, t);
        filter.Q.setValueAtTime(1.8, t);

        const gain = ctx.createGain();
        const vol = Math.min(0.05, 0.025 * intensity);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.058);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(t);
      } else if (tool === 'stamp') {
        // Compacting squish thud + sand compression
        triggerHaptic(Math.round(18 + intensity * 12));

        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140, t);
        osc.frequency.exponentialRampToValueAtTime(55, t + 0.07);

        oscGain.gain.setValueAtTime(0.04 * intensity, t);
        oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.08);

        const bufLen = Math.floor(ctx.sampleRate * 0.07);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let brown = 0;
        for (let i = 0; i < bufLen; i++) {
          const white = Math.random() * 2 - 1;
          brown = (brown + 0.1 * white) / 1.1;
          data[i] = brown * 3.5;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(820, t);
        filter.Q.setValueAtTime(1.5, t);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.035 * intensity, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(t);
      } else if (tool === 'rake') {
        // Gritty textured zen rake combed ridges
        triggerHaptic(10);
        const bufLen = Math.floor(ctx.sampleRate * 0.075);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufLen) * Math.PI);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1250 + Math.random() * 400, t);
        filter.Q.setValueAtTime(2.4, t);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.03 * intensity, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.072);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(t);
      } else if (tool === 'smooth') {
        // Whispering soft sand buffing / velvet gliding
        triggerHaptic(6);
        const bufLen = Math.floor(ctx.sampleRate * 0.09);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let smoothNoise = 0;
        for (let i = 0; i < bufLen; i++) {
          const white = Math.random() * 2 - 1;
          smoothNoise = (smoothNoise + 0.03 * white) / 1.03;
          data[i] = smoothNoise * 2.2;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(500, t);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.02 * intensity, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(t);
      } else {
        // Default: 'pour' - silky granular sand trickle / streaming sand grains
        triggerHaptic(Math.round(8 + intensity * 8));
        const bufLen = Math.floor(ctx.sampleRate * 0.065);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let sandState = 0;
        for (let i = 0; i < bufLen; i++) {
          const white = Math.random() * 2 - 1;
          sandState = (sandState + 0.08 * white) / 1.08;
          const grit = Math.random() < 0.15 ? 1.4 : 0.85;
          data[i] = sandState * 2.8 * grit;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(780 + Math.random() * 280, t);
        filter.Q.setValueAtTime(1.6, t);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.032 * intensity, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.062);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(t);
      }
      });
    } catch (e) {}
  }, [withRunningAudio]);

  // Warm, viscous, deep gloopy lava bubble sound generator
  const playLavaSound = useCallback((intensity = 0.7) => {
    if (!soundEnabledRef.current) return;
    const now = Date.now();
    if (now - lastSoundTimeRef.current < 90) return;
    lastSoundTimeRef.current = now;

    triggerHaptic(12);

    try {
      withRunningAudio((ctx) => {
        if (!soundEnabledRef.current) return;
        const t = ctx.currentTime;

      // Pitch sweeps downward: 175Hz down to 70Hz over 110ms (thick liquid gloop)
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      const startF = 175 + (Math.random() - 0.5) * 30;
      const endF = 70 + (Math.random() - 0.5) * 15;
      osc.frequency.setValueAtTime(startF, t);
      osc.frequency.exponentialRampToValueAtTime(endF, t + 0.11);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(360, t);

      const vol = Math.min(0.045, 0.028 * intensity);
      oscGain.gain.setValueAtTime(0.001, t);
      oscGain.gain.linearRampToValueAtTime(vol, t + 0.012);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

      osc.connect(filter);
      filter.connect(oscGain);
      oscGain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.125);
      });
    } catch (e) {}
  }, [withRunningAudio]);

  // Celestial stardust shimmer tone generator
  const playCosmicSound = useCallback((xRatio = 0.5, yRatio = 0.5) => {
    if (!soundEnabledRef.current) return;
    const now = Date.now();
    if (now - lastSoundTimeRef.current < 85) return;
    lastSoundTimeRef.current = now;

    triggerHaptic(5);

    try {
      withRunningAudio((ctx) => {
        if (!soundEnabledRef.current) return;
        const t = ctx.currentTime;

      const COSMIC_FREQS = [523.25, 659.25, 783.99, 1046.50, 1174.66, 1318.51, 1567.98];
      const idx = Math.max(0, Math.min(COSMIC_FREQS.length - 1, Math.floor(xRatio * COSMIC_FREQS.length)));
      const freq = COSMIC_FREQS[idx];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const vol = 0.025 + (1 - yRatio) * 0.015;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.4);
      });
    } catch (e) {}
  }, [withRunningAudio]);


  // Synchronize dynamic tool and color choices to running sand engine
  useEffect(() => {
    if (sandEngineRef.current) {
      sandEngineRef.current.activeTool = activeSandTool;
      sandEngineRef.current.activeColor = activeSandColor;
      sandEngineRef.current.isRainbowPour = isRainbowPour;
      sandEngineRef.current.activeStamp = activeSandStamp;
    }
  }, [activeSandTool, activeSandColor, isRainbowPour, activeSandStamp]);

  // Clean up canvas animations and engines
  const cleanupSimulations = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (fluidEngineRef.current) {
      fluidEngineRef.current.destroy();
      fluidEngineRef.current = null;
    }
    if (sandEngineRef.current) {
      sandEngineRef.current.destroy();
      sandEngineRef.current = null;
    }
  }, []);

  // Initialize selected simulation mode
  const initMode = useCallback((mode: SandboxMode, paletteId: PaletteId) => {
    cleanupSimulations();
    const palette = PALETTES[paletteId];

    if (mode === 'fluid') {
      const canvas = fluidCanvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const width = rect.width || window.innerWidth;
      const height = rect.height || window.innerHeight;
      canvas.width = width;
      canvas.height = height;

      try {
        const engine = createFluidSimulation(canvas, {
          palette: palette.colors,
          onSplat: (xR = 0.5, yR = 0.5) => {
            playWaterSound(xR, yR, 0.7);
          },
          onMove: (xR = 0.5, yR = 0.5) => {
            playWaterSound(xR, yR, 0.45);
          },
        });
        fluidEngineRef.current = engine;
        engine.setBloom(true);
        engine.setSunrays(true);
        engine.setVorticity(25);
        // Initial gentle ripples
        engine.splatRandom(3);
      } catch (err) {
        console.warn('WebGL Fluid simulation failed, falling back to 2D sand:', err);
        setActiveMode('sand');
      }
    } else {
      // 2D modes: sand, lava, cosmic (all run on the dedicated 2D canvas)
      const canvas = canvas2dRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const width = rect.width || window.innerWidth;
      const height = rect.height || window.innerHeight;
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (mode === 'sand') {
        let engine = sandEngineRef.current;
        if (!engine) {
          engine = new KineticSandEngine(canvas, {
            onAudioCrunch: (intensity, tool) => {
              playSandSound(tool || activeSandToolRef.current, intensity);
            },
          });
          sandEngineRef.current = engine;
        } else {
          engine.resize();
        }

        engine.activeTool = activeSandToolRef.current;
        engine.activeColor = activeSandColor;
        engine.isRainbowPour = isRainbowPour;
        engine.activeStamp = activeSandStamp;
        engine.initDefaultDunes(palette.displayHex);

        const loop = () => {
          // Continuous multi-finger pouring, slicing, raking, or smoothing while pointers are held
          if (activePointersRef.current.size > 0 && sandEngineRef.current) {
            activePointersRef.current.forEach(({ x, y }) => {
              const eng = sandEngineRef.current!;
              if (eng.activeTool === 'pour') {
                eng.pourAt(x, y);
              } else if (eng.activeTool === 'slice') {
                eng.sliceAt(x, y);
              } else if (eng.activeTool === 'rake') {
                eng.rakeAt(x, y);
              } else if (eng.activeTool === 'smooth') {
                eng.smoothAt(x, y);
              }
            });
          }

          sandEngineRef.current?.update();
          sandEngineRef.current?.render();
          animFrameRef.current = requestAnimationFrame(loop);
        };
        animFrameRef.current = requestAnimationFrame(loop);
      } else if (mode === 'lava') {
        // Initialize lava lamp blobs
        lavaBlobsRef.current = [];
        const colors = palette.displayHex;
        const count = 12;
        for (let i = 0; i < count; i++) {
          lavaBlobsRef.current.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.8,
            vy: (Math.random() - 0.5) * 0.9,
            radius: 45 + Math.random() * 50,
            color: colors[i % colors.length],
            targetY: Math.random() * height,
            phase: Math.random() * Math.PI * 2,
          });
        }

        const loop = () => {
          ctx.fillStyle = '#090d16';
          ctx.fillRect(0, 0, width, height);

          // Continuous multi-touch attraction
          if (activePointersRef.current.size > 0) {
            activePointersRef.current.forEach(({ x, y }) => {
              for (let i = 0; i < lavaBlobsRef.current.length; i++) {
                const b = lavaBlobsRef.current[i];
                const dx = x - b.x;
                const dy = y - b.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 260) {
                  const force = (260 - dist) * 0.015;
                  b.vx += (dx / dist) * force;
                  b.vy += (dy / dist) * force;
                }
              }
            });
          }

          const blobs = lavaBlobsRef.current;
          for (let i = 0; i < blobs.length; i++) {
            const b = blobs[i];
            b.phase += 0.015;

            // Gentle lava float
            b.vy += (b.targetY - b.y) * 0.0004;
            b.vy *= 0.96;
            b.vx *= 0.97;
            b.x += b.vx + Math.sin(b.phase) * 0.4;
            b.y += b.vy;

            if (b.y < -b.radius) {
              b.y = height + b.radius;
              b.targetY = height * 0.3;
            }
            if (b.y > height + b.radius) {
              b.y = -b.radius;
              b.targetY = height * 0.7;
            }
            if (b.x < 0 || b.x > width) b.vx *= -1;

            // Render soft glowing metaball
            const rgb = hexToRgb(b.color);
            const grad = ctx.createRadialGradient(b.x, b.y, b.radius * 0.15, b.x, b.y, b.radius);
            grad.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.95)`);
            grad.addColorStop(0.5, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.6)`);
            grad.addColorStop(0.85, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.2)`);
            grad.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            ctx.fill();
          }

          animFrameRef.current = requestAnimationFrame(loop);
        };
        animFrameRef.current = requestAnimationFrame(loop);
      } else if (mode === 'cosmic') {
        // Initialize cosmic particles
        cosmicParticlesRef.current = [];
        const colors = palette.displayHex;
        const count = 110;
        for (let i = 0; i < count; i++) {
          cosmicParticlesRef.current.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 1.2,
            vy: (Math.random() - 0.5) * 1.2,
            radius: 2 + Math.random() * 3,
            color: colors[i % colors.length],
            trail: [],
          });
        }

        const loop = () => {
          ctx.fillStyle = '#05070e';
          ctx.fillRect(0, 0, width, height);

          // Continuous multi-touch vortex
          if (activePointersRef.current.size > 0) {
            activePointersRef.current.forEach(({ x, y }) => {
              const particles = cosmicParticlesRef.current;
              for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                const dx = x - p.x;
                const dy = y - p.y;
                const dist = Math.max(25, Math.sqrt(dx * dx + dy * dy));
                if (dist < 320) {
                  const force = 25 / dist;
                  p.vx += (dx / dist) * force * 0.25 - (dy / dist) * force * 0.45;
                  p.vy += (dy / dist) * force * 0.25 + (dx / dist) * force * 0.45;
                }
              }
            });
          }

          const particles = cosmicParticlesRef.current;
          const pLen = particles.length;

          // Draw subtle constellation filaments between close particles
          ctx.lineWidth = 0.8;
          for (let i = 0; i < pLen; i++) {
            for (let j = i + 1; j < pLen; j++) {
              const dx = particles[i].x - particles[j].x;
              const dy = particles[i].y - particles[j].y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < 80) {
                const alpha = (1 - dist / 80) * 0.28;
                ctx.strokeStyle = `rgba(168, 85, 247, ${alpha})`;
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.stroke();
              }
            }
          }

          // Draw particles and update trails
          for (let i = 0; i < pLen; i++) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < 0 || p.x > width) p.vx *= -1;
            if (p.y < 0 || p.y > height) p.vy *= -1;

            // Render particle
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }

          animFrameRef.current = requestAnimationFrame(loop);
        };
        animFrameRef.current = requestAnimationFrame(loop);
      }
    }
  }, [cleanupSimulations, playWaterSound, playSandSound]);

  // Sync mode and palette
  useEffect(() => {
    if (!showFluidSandboxModal) {
      cleanupSimulations();
      return;
    }

    const timer = setTimeout(() => {
      initMode(activeMode, activePaletteId);
    }, 60);

    return () => {
      clearTimeout(timer);
      cleanupSimulations();
    };
  }, [showFluidSandboxModal, activeMode, activePaletteId, initMode, cleanupSimulations]);

  // Handle window resizing
  useEffect(() => {
    const handleResize = () => {
      if (fluidEngineRef.current) {
        fluidEngineRef.current.resize();
      }
      const canvas2d = canvas2dRef.current;
      if (canvas2d) {
        const rect = canvas2d.getBoundingClientRect();
        canvas2d.width = rect.width;
        canvas2d.height = rect.height;
      }
      if (sandEngineRef.current) {
        sandEngineRef.current.resize();
      }
      const fluidCanvas = fluidCanvasRef.current;
      if (fluidCanvas) {
        const rect = fluidCanvas.getBoundingClientRect();
        fluidCanvas.width = rect.width;
        fluidCanvas.height = rect.height;
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 2D Multi-Touch Action Handler for Sand, Lava, and Cosmic modes
  const handlePointerAction = useCallback((x: number, y: number, width: number, height: number) => {
    const xRatio = width > 0 ? x / width : 0.5;
    const yRatio = height > 0 ? y / height : 0.5;

    if (activeMode === 'fluid') {
      playWaterSound(xRatio, yRatio, 0.65);
    } else if (activeMode === 'sand') {
      const engine = sandEngineRef.current;
      playSandSound(engine?.activeTool || activeSandToolRef.current, 0.55);
      if (engine) {
        if (engine.activeTool === 'pour') {
          engine.pourAt(x, y);
        } else if (engine.activeTool === 'slice') {
          engine.sliceAt(x, y);
        } else if (engine.activeTool === 'rake') {
          engine.rakeAt(x, y);
        } else if (engine.activeTool === 'stamp') {
          engine.stampAt(x, y, activeSandStamp);
        } else if (engine.activeTool === 'smooth') {
          engine.smoothAt(x, y);
        }
      }
    } else if (activeMode === 'lava') {
      playLavaSound(0.65);
      // Attract/push nearby blobs
      const blobs = lavaBlobsRef.current;
      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        const dx = x - b.x;
        const dy = y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 240) {
          const force = (240 - dist) * 0.055;
          b.vx += (dx / dist) * force;
          b.vy += (dy / dist) * force;
        }
      }
    } else if (activeMode === 'cosmic') {
      playCosmicSound(xRatio, yRatio);
      // Cosmic gravity vortex toward touch
      const particles = cosmicParticlesRef.current;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = x - p.x;
        const dy = y - p.y;
        const dist = Math.max(25, Math.sqrt(dx * dx + dy * dy));
        if (dist < 300) {
          const force = 48 / dist;
          p.vx += (dx / dist) * force * 0.3 - (dy / dist) * force * 0.6;
          p.vy += (dy / dist) * force * 0.3 + (dx / dist) * force * 0.6;
        }
      }
    }
  }, [activeMode, activeSandStamp, playWaterSound, playSandSound, playLavaSound, playCosmicSound]);

  // 2D Interaction handlers supporting multiple simultaneous touch points
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvas2dRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    activePointersRef.current.set(e.pointerId, { x, y });
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    handlePointerAction(x, y, rect.width, rect.height);
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (e) {
      activePointersRef.current.delete(e.pointerId);
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } else {
      activePointersRef.current.clear();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeMode === 'fluid') return; // Handled directly by WebGL engine
    if (!activePointersRef.current.has(e.pointerId)) return;

    const canvas = canvas2dRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    activePointersRef.current.set(e.pointerId, { x, y });
    handlePointerAction(x, y, rect.width, rect.height);
  };

  const handleClearCanvas = () => {
    if (soundEnabledRef.current) {
      playChime('clear');
    }
    if (activeMode === 'fluid' && fluidEngineRef.current) {
      fluidEngineRef.current.clear();
    } else if (activeMode === 'sand' && sandEngineRef.current) {
      const palette = PALETTES[activePaletteId];
      sandEngineRef.current.initDefaultDunes(palette.displayHex);
    } else {
      initMode(activeMode, activePaletteId);
    }
  };

  const handleSplatBurst = () => {
    if (activeMode === 'fluid' && fluidEngineRef.current) {
      playWaterSound(0.5, 0.5, 0.9);
      fluidEngineRef.current.splatRandom(5);
    } else if (activeMode === 'sand' && sandEngineRef.current) {
      playSandSound('pour', 0.9);
      const palette = PALETTES[activePaletteId];
      sandEngineRef.current.showerBurst(palette.displayHex);
    } else if (activeMode === 'lava') {
      playLavaSound(0.9);
      // Give all lava blobs a burst of kinetic energy
      const blobs = lavaBlobsRef.current;
      for (let i = 0; i < blobs.length; i++) {
        blobs[i].vx = (Math.random() - 0.5) * 8;
        blobs[i].vy = (Math.random() - 0.5) * 8;
        blobs[i].targetY = Math.random() * (canvas2dRef.current?.height || 500);
      }
    } else if (activeMode === 'cosmic') {
      playCosmicSound(0.5, 0.5);
      // Explode star particles from center
      const canvas = canvas2dRef.current;
      if (!canvas) return;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const particles = cosmicParticlesRef.current;
      for (let i = 0; i < particles.length; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 6;
        particles[i].x = cx + Math.cos(angle) * 10;
        particles[i].y = cy + Math.sin(angle) * 10;
        particles[i].vx = Math.cos(angle) * speed;
        particles[i].vy = Math.sin(angle) * speed;
      }
    }
  };

  if (!showFluidSandboxModal) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fluid-sandbox-title"
      className="fixed inset-0 z-[200] bg-slate-950 flex flex-col text-slate-100 select-none animate-in fade-in duration-200 overflow-hidden"
    >
      {/* 1. TOP HEADER (Hidden in Zen Mode) */}
      {!isZenMode && (
        <div className="px-3 sm:px-6 pt-[max(0.75rem,calc(env(safe-area-inset-top,0px)+0.5rem))] pb-2.5 sm:pb-3.5 [@media(max-height:500px)]:py-1.5 border-b border-slate-800/80 bg-slate-900/90 backdrop-blur-md flex items-center justify-between z-10 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center p-1 shadow-sm shrink-0">
              {isTurtleTheme ? (
                <TurtleSpringLagoonPoolSticker className="w-6 h-6 sm:w-8 sm:h-8 object-contain drop-shadow" />
              ) : (
                <FidgetBubblesSticker className="w-6 h-6 sm:w-8 sm:h-8 object-contain drop-shadow" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h2 id="fluid-sandbox-title" className="text-xs sm:text-base md:text-lg font-black text-white truncate">
                  <span className="sm:hidden">{t('Sensory Sandbox')}</span>
                  <span className="hidden sm:inline">{t('Kinetic Sand & Fluid Stim Sandbox')}</span>
                </h2>
                <span className="hidden sm:inline-flex text-[10px] font-black px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 whitespace-nowrap shrink-0">
                  {t('Sensory Zen')}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium truncate">
                {isTurtleTheme
                  ? t('Wise Turtle Sanctuary Spring & Lagoon Sandbox')
                  : isDinoTheme
                  ? t('Jurassic Kinetic Sand & Amber Flow')
                  : t('Soothing visual stimming, fluid ripples & kinetic sand')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
            {/* Caregiver Time Limit Button */}
            <button
              type="button"
              data-testid="fluid-stim-limit-btn"
              onClick={() => {
                setShowTimerPopover((prev) => !prev);
                playChime('tap');
              }}
              aria-label={t('Caregiver Time Limit')}
              className={`px-2 sm:px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                stimTimer.remainingSeconds !== null && stimTimer.remainingSeconds > 0
                  ? 'bg-amber-400 text-amber-950 border-amber-300 ring-2 ring-amber-400/40 shadow-amber-500/20'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200'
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

            {/* Audio sound toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                soundEnabledRef.current = next;
                setSoundEnabled(next);
                if (next) {
                  withRunningAudio((ctx) => startBgSound(ctx, activeModeRef.current));
                } else {
                  stopBgSound();
                }
              }}
              aria-label={soundEnabled ? t('Mute sensory sound') : t('Unmute sensory sound')}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                soundEnabled
                  ? 'bg-indigo-950/60 border-indigo-700 text-indigo-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
              title={soundEnabled ? t('Sound ON') : t('Sound Muted')}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Help / tips toggle - hidden on mobile */}
            <button
              type="button"
              onClick={() => setShowHelpDrawer(!showHelpDrawer)}
              aria-label={t('Sensory tips')}
              className="hidden sm:flex p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-all cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Quick Switch to Fidget Toys - hidden on mobile/small tablets */}
            <button
              type="button"
              onClick={() => {
                setShowFluidSandboxModal(false);
                setShowFidgetModal(true);
                playChime('tap');
              }}
              aria-label={t('Digital Fidget Toys')}
              className="hidden md:flex px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs transition-all cursor-pointer items-center gap-1.5 active:scale-95 shadow-2xs"
              title={t('Switch to Digital Fidget Toys')}
            >
              <CircleDot className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('Fidgets')}</span>
            </button>

            {/* Zen Mode Button - icon-only on mobile, full text on tablet+ */}
            <button
              type="button"
              onClick={() => {
                setIsZenMode(true);
                playChime('tap');
                if (announce) announce(t('Full-screen Zen Mode active. Tap exit button or press Escape to return.'));
              }}
              aria-label={t('Full-screen Zen Mode')}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95"
              title={t('Full-screen Zen Mode')}
            >
              <Maximize2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">{t('Zen Mode')}</span>
            </button>

            {/* Close Modal Button */}
            <button
              type="button"
              onClick={handleClose}
              aria-label={t('Close Sandbox')}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* 2. MODE SELECTOR & PALETTE TOOLBAR (Hidden in Zen Mode) */}
      {!isZenMode && (
        <div className="px-3 sm:px-6 py-2 [@media(max-height:500px)]:py-1 bg-slate-900/60 border-b border-slate-800/60 flex items-center justify-between gap-2 overflow-x-auto touch-pan-x no-scrollbar z-10 text-xs shrink-0">
          {/* Simulation Mode Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-2xl border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveMode('fluid');
                playChime('tap');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMode === 'fluid'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Waves className="w-3.5 h-3.5" />
              <span>{t('Fluid Waves')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMode('sand');
                playChime('tap');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMode === 'sand'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{t('Kinetic Sand')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMode('lava');
                playChime('tap');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMode === 'lava'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{t('Lava Blobs')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMode('cosmic');
                playChime('tap');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMode === 'cosmic'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              <span>{t('Cosmic Dust')}</span>
            </button>
          </div>

          {/* Palette Picker & Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 p-1 bg-slate-950/80 rounded-2xl border border-slate-800">
              {(Object.keys(PALETTES) as PaletteId[]).map((pId) => {
                const opt = PALETTES[pId];
                const isSelected = activePaletteId === pId;
                return (
                  <button
                    key={pId}
                    type="button"
                    onClick={() => {
                      setActivePaletteId(pId);
                      playChime('tap');
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                      isSelected
                        ? 'bg-slate-800 border-indigo-400 text-white shadow-xs'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                    title={opt.label}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: opt.displayHex[0] }}
                    />
                    <span>{opt.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSplatBurst}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs transition-all cursor-pointer active:scale-95"
              title={t('Gentle Color Burst')}
            >
              {t('Burst')}
            </button>

            <button
              type="button"
              onClick={handleClearCanvas}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs transition-all cursor-pointer active:scale-95 flex items-center gap-1"
              title={t('Smooth / Clear Canvas')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Clear')}</span>
            </button>
          </div>
        </div>
      )}

      {/* 2B. KINETIC SAND SPECIALIZED TOOLBAR (Active when in Kinetic Sand Mode) */}
      {activeMode === 'sand' && !isZenMode && (
        <div className="px-3 sm:px-6 py-1.5 sm:py-2 bg-slate-950/85 border-b border-slate-800/70 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar text-xs z-10 shrink-0 animate-in fade-in">
          {/* Sand Tools */}
          <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-2xl border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveSandTool('pour');
                playChime('tap');
              }}
              className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSandTool === 'pour'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
              title={t('Pour Sand (Drizzle colorful streams)')}
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>{t('Pour')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSandTool('slice');
                playChime('tap');
              }}
              className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSandTool === 'slice'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
              title={t('Slice & Carve (Cut dunes and expose layers)')}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>{t('Slice')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSandTool('rake');
                playChime('tap');
              }}
              className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSandTool === 'rake'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
              title={t('Zen Rake (Combed wavy sand grooves)')}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>{t('Rake')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSandTool('stamp');
                playChime('tap');
              }}
              className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSandTool === 'stamp'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
              title={t('Cookie Mold Stamp')}
            >
              <Stamp className="w-3.5 h-3.5" />
              <span>{t('Stamp')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSandTool('smooth');
                playChime('tap');
              }}
              className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSandTool === 'smooth'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
              title={t('Smooth / Pat sand')}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>{t('Smooth')}</span>
            </button>
          </div>

          {/* Color Swatches & Stamp Shapes */}
          <div className="flex items-center gap-2 shrink-0">
            {activeSandTool === 'stamp' ? (
              /* Stamp Shapes Selector */
              <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-2xl border border-slate-800">
                {(['star', 'heart', 'turtle', 'flower', 'bee'] as SandStampShape[]).map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => {
                      setActiveSandStamp(shape);
                      playChime('tap');
                    }}
                    className={`px-2 py-1 rounded-xl text-[11px] font-bold capitalize transition-all cursor-pointer ${
                      activeSandStamp === shape
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {shape === 'star' && <Star className="w-3 h-3 inline mr-1" />}
                    {shape === 'heart' && <Heart className="w-3 h-3 inline mr-1" />}
                    <span>{shape}</span>
                  </button>
                ))}
              </div>
            ) : (
              /* Sand Colors Palette */
              <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-2xl border border-slate-800">
                {KINETIC_SAND_COLORS.map((c) => {
                  const isSelected = !isRainbowPour && activeSandColor === c.hex;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setIsRainbowPour(false);
                        setActiveSandColor(c.hex);
                        playChime('tap');
                      }}
                      className={`w-6 h-6 rounded-full transition-transform cursor-pointer relative flex items-center justify-center ${
                        isSelected ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-slate-950' : 'hover:scale-105 opacity-85 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={`${c.name} (${t('Pour this color')})`}
                      aria-label={c.name}
                    />
                  );
                })}

                {/* Rainbow Stream Option */}
                <button
                  type="button"
                  onClick={() => {
                    setIsRainbowPour(!isRainbowPour);
                    playChime('tap');
                  }}
                  className={`px-2 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1 ${
                    isRainbowPour
                      ? 'bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-500 text-white shadow-xs font-black'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title={t('Rainbow Sand (Auto-shifting colors)')}
                >
                  <span>Rainbow</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. OPTIONAL HELP & ADVICE DRAWER */}
      {showHelpDrawer && !isZenMode && (
        <div className="p-3.5 sm:p-4 bg-slate-900 border-b border-slate-800 flex items-start gap-3 text-xs animate-in slide-in-from-top-2">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0 p-1">
            {isTurtleTheme ? (
              <TurtlePondFidgetBubblesSticker className="w-8 h-8 object-contain drop-shadow" />
            ) : isDinoTheme ? (
              <DinoRexSticker className="w-8 h-8 object-contain drop-shadow" />
            ) : isFrogTheme ? (
              <FrogMascotSticker className="w-8 h-8 object-contain drop-shadow" />
            ) : (
              <BeeMascotSticker className="w-8 h-8 object-contain drop-shadow" />
            )}
          </div>
          <div className="space-y-1">
            <h4 className="font-black text-amber-300">
              {isTurtleTheme
                ? t('Wise Turtle Sensory Stimming Guidance')
                : t('Calming Visual Stimming Tips')}
            </h4>
            <p className="text-slate-300 leading-relaxed font-medium">
              {t(
                'Visual stimming gives your nervous system a gentle, rhythmic anchor to slow racing thoughts. Drag your fingers smoothly across the screen, listen to the soft harmonic chimes, and take slow, easy breaths.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHelpDrawer(false)}
            className="text-slate-400 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4. MAIN INTERACTIVE CANVAS AREA */}
      <div className="relative flex-1 w-full h-full min-h-0 bg-slate-950 overflow-hidden cursor-crosshair">
        {/* Dedicated WebGL Canvas for Fluid Simulation */}
        <canvas
          ref={fluidCanvasRef}
          className={`w-full h-full absolute inset-0 block touch-none transition-opacity duration-150 ${
            activeMode === 'fluid' ? 'z-10 opacity-100 pointer-events-auto' : 'z-0 opacity-0 pointer-events-none'
          }`}
        />

        {/* Dedicated 2D Canvas for Kinetic Sand, Lava Blobs, and Cosmic Dust */}
        <canvas
          ref={canvas2dRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-full absolute inset-0 block touch-none transition-opacity duration-150 ${
            activeMode !== 'fluid' ? 'z-10 opacity-100 pointer-events-auto' : 'z-0 opacity-0 pointer-events-none'
          }`}
        />

        {/* Floating Controls in Zen Mode */}
        {isZenMode && (
          <div className="absolute top-[max(1rem,calc(env(safe-area-inset-top,0px)+0.5rem))] right-4 z-50 flex items-center gap-2 animate-in fade-in">
            <button
              type="button"
              onClick={handleSplatBurst}
              className="px-3 py-2 rounded-2xl bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700/80 backdrop-blur-md font-bold text-xs shadow-lg transition-all active:scale-95 cursor-pointer"
              title={t('Burst')}
            >
              {t('Burst')}
            </button>
            <button
              type="button"
              onClick={handleClearCanvas}
              className="p-2 rounded-2xl bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700/80 backdrop-blur-md shadow-lg transition-all active:scale-95 cursor-pointer"
              title={t('Clear')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsZenMode(false);
                playChime('tap');
              }}
              className="px-3.5 py-2 rounded-2xl bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700/80 backdrop-blur-md font-bold text-xs shadow-lg transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>{t('Exit Zen')}</span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700/80 backdrop-blur-md shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Dynamic touch hint overlay */}
        {!isZenMode && (
          <div className="absolute bottom-[max(1.25rem,calc(env(safe-area-inset-bottom,0px)+0.75rem))] left-1/2 -translate-x-1/2 pointer-events-none text-center z-20 w-full max-w-xs sm:max-w-md px-4">
            <span className="inline-block max-w-full px-3.5 py-1 rounded-full bg-slate-900/85 border border-slate-700/80 text-slate-300 text-[11px] font-semibold backdrop-blur-md whitespace-nowrap overflow-hidden text-ellipsis shadow-md">
              {activeMode === 'sand'
                ? activeSandTool === 'pour'
                  ? t('Click or drag anywhere to pour silky kinetic sand layers')
                  : activeSandTool === 'slice'
                  ? t('Drag through dunes to slice, carve, and expose color layers')
                  : activeSandTool === 'rake'
                  ? t('Drag across sand to create serene zen garden combed grooves')
                  : activeSandTool === 'stamp'
                  ? t('Tap on dunes to emboss a 3D mold stamp into the sand')
                  : t('Drag to gently pat, smooth, and level the sand')
                : activeMode === 'lava'
                ? t('Touch or drag to stir and attract soothing lava blobs')
                : activeMode === 'cosmic'
                ? t('Touch or drag to create cosmic gravitational whirlpools')
                : t('Touch, swipe, or drag anywhere to create calming motion')}
            </span>
          </div>
        )}

        {/* Calm Countdown Badge */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <StimCountdownBadge
            limitMinutes={stimTimer.limitMinutes}
            remainingSeconds={stimTimer.remainingSeconds}
            progressFraction={stimTimer.progressFraction}
            showWrapUpWarning={stimTimer.showWrapUpWarning}
          />
        </div>
      </div>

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
