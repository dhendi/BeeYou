import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Mic,
  MicOff,
  Headphones,
  ShieldCheck,
  Volume2,
  VolumeX,
  Wind,
  Music,
  Info,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { useModalBackHandler } from '../services/modalBackHandler';
import {
  TeenHeadphonesSticker,
  TurtleShellHeadphonesSticker,
  LoudNoiseSticker,
  TurtleSoundSofteningShellSticker,
  BeeMascotSticker,
  DinoRexSticker,
  FrogMascotSticker,
} from './icons/JournalStickers';

export type NoiseZone = 'calm' | 'normal' | 'loud' | 'overload';

interface ZoneInfo {
  id: NoiseZone;
  label: string;
  badge: string;
  minDb: number;
  maxDb: number;
  color: string;
  bgBadge: string;
  borderColor: string;
  textColor: string;
  description: string;
  copingTip: string;
}

const NOISE_ZONES: ZoneInfo[] = [
  {
    id: 'calm',
    label: 'Calm & Quiet',
    badge: 'Gentle on Ears',
    minDb: 30,
    maxDb: 50,
    color: '#10b981', // emerald-500
    bgBadge: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700',
    borderColor: 'border-emerald-400',
    textColor: 'text-emerald-700 dark:text-emerald-400',
    description: 'Whispering, library, or peaceful bedroom. Safe and relaxing for your ears.',
    copingTip: 'Great time to focus, read, or enjoy calm rest.',
  },
  {
    id: 'normal',
    label: 'Normal Sounds',
    badge: 'Everyday Level',
    minDb: 50,
    maxDb: 70,
    color: '#eab308', // amber-500
    bgBadge: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700',
    borderColor: 'border-amber-400',
    textColor: 'text-amber-700 dark:text-amber-400',
    description: 'Everyday conversations, classroom work, and quiet music.',
    copingTip: 'Comfortable for most people. Take a break whenever you need one.',
  },
  {
    id: 'loud',
    label: 'Getting Loud',
    badge: 'Noise Caution',
    minDb: 70,
    maxDb: 80,
    color: '#f97316', // orange-500
    bgBadge: 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-700',
    borderColor: 'border-orange-400',
    textColor: 'text-orange-700 dark:text-orange-400',
    description: 'Noisy cafeteria, heavy street traffic, or loud television chatter.',
    copingTip: 'Ears may feel fatigued soon. Consider slipping on your headphones or ear defenders.',
  },
  {
    id: 'overload',
    label: 'Sensory Overload Alert!',
    badge: 'Protect Your Ears',
    minDb: 80,
    maxDb: 105,
    color: '#f43f5e', // rose-500
    bgBadge: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-700',
    borderColor: 'border-rose-500',
    textColor: 'text-rose-600 dark:text-rose-400',
    description: 'Sirens, blenders, shouting, or loud crowds. High risk of sensory overwhelm.',
    copingTip: 'Put on ear defenders now, take deep breaths, or step into a quiet room.',
  },
];

function getZoneForDb(db: number): ZoneInfo {
  if (db < 50) return NOISE_ZONES[0];
  if (db < 70) return NOISE_ZONES[1];
  if (db < 80) return NOISE_ZONES[2];
  return NOISE_ZONES[3];
}

export const SensoryNoiseMeterModal: React.FC = () => {
  const {
    showNoiseMeterModal,
    setShowNoiseMeterModal,
    activeTheme,
    openCopingToolkit,
    announce,
  } = useApp();

  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const [micStatus, setMicStatus] = useState<'idle' | 'requesting' | 'active' | 'denied' | 'unsupported'>('idle');
  const [isPracticeMode, setIsPracticeMode] = useState<boolean>(false);
  const [simulatedDb, setSimulatedDb] = useState<number>(45);
  const [currentDb, setCurrentDb] = useState<number>(38);
  const [peakDb, setPeakDb] = useState<number>(38);
  const [hasEarDefenders, setHasEarDefenders] = useState<boolean>(false);
  const [sensitivityOffset, setSensitivityOffset] = useState<number>(0); // -6, 0, +6
  const [soundAlerts, setSoundAlerts] = useState<boolean>(true);
  const [showSensitivityDrawer, setShowSensitivityDrawer] = useState<boolean>(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastZoneRef = useRef<NoiseZone>('calm');
  const peakHistoryRef = useRef<{ val: number; time: number }[]>([]);

  const handleClose = useCallback(() => {
    setShowNoiseMeterModal(false);
  }, [setShowNoiseMeterModal]);

  useModalBackHandler(showNoiseMeterModal, handleClose);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    if (!showNoiseMeterModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showNoiseMeterModal, handleClose]);

  // Teardown Web Audio
  const stopAudio = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  }, []);

  // Initialize Web Audio API Microphone
  const startAudio = useCallback(async () => {
    stopAudio();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicStatus('unsupported');
      setIsPracticeMode(true);
      return;
    }

    try {
      setMicStatus('requesting');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });

      streamRef.current = stream;

      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtxClass();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.85;
      source.connect(analyser);
      analyserRef.current = analyser;

      setMicStatus('active');

      const bufferLength = analyser.fftSize;
      const dataArray = new Float32Array(bufferLength);
      let smoothDb = 40;

      const analyze = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getFloatTimeDomainData(dataArray);

        let sumSquares = 0;
        for (let i = 0; i < bufferLength; i++) {
          const val = dataArray[i];
          sumSquares += val * val;
        }
        const rms = Math.sqrt(sumSquares / bufferLength);

        // Approximate decibel calculation:
        // RMS for room silence is ~0.0001 (-80 dBFS) -> calibrated to ~35 dB
        // RMS for conversational room is ~0.01 (-40 dBFS) -> calibrated to ~62 dB
        // RMS for shouting / clatter is ~0.1 (-20 dBFS) -> calibrated to ~82 dB
        const calculatedDb = Math.max(
          30,
          Math.min(105, Math.round(20 * Math.log10(Math.max(rms, 0.00005)) + 115 + sensitivityOffset))
        );

        // Exponential smoothing (80% previous, 20% instant)
        smoothDb = smoothDb * 0.78 + calculatedDb * 0.22;
        const finalDb = Math.round(smoothDb);
        setCurrentDb(finalDb);

        // Rolling 3-second peak tracker
        const now = Date.now();
        peakHistoryRef.current.push({ val: finalDb, time: now });
        peakHistoryRef.current = peakHistoryRef.current.filter((item) => now - item.time <= 3000);
        const currentPeak = Math.max(...peakHistoryRef.current.map((item) => item.val), finalDb);
        setPeakDb(currentPeak);

        // Zone transition alerts
        const currentZone = getZoneForDb(finalDb).id;
        if (currentZone !== lastZoneRef.current) {
          if (currentZone === 'overload' && lastZoneRef.current !== 'overload') {
            if (soundAlerts) playChime('tap');
            if (announce) announce(t('Noise Alert: Sound level is very high. Consider ear defenders.'));
          } else if (currentZone === 'calm' && (lastZoneRef.current === 'loud' || lastZoneRef.current === 'overload')) {
            if (soundAlerts) playChime('complete');
          }
          lastZoneRef.current = currentZone;
        }

        animFrameRef.current = requestAnimationFrame(analyze);
      };

      animFrameRef.current = requestAnimationFrame(analyze);
    } catch (err: any) {
      console.warn('Microphone permission denied or device error:', err);
      setMicStatus(err?.name === 'NotAllowedError' ? 'denied' : 'unsupported');
      setIsPracticeMode(true);
    }
  }, [sensitivityOffset, soundAlerts, announce, stopAudio]);

  // Handle live vs practice mode
  useEffect(() => {
    if (!showNoiseMeterModal) {
      stopAudio();
      return;
    }

    if (isPracticeMode) {
      stopAudio();
      setCurrentDb(simulatedDb);
      setPeakDb(Math.min(105, simulatedDb + 4));
    } else {
      startAudio();
    }

    return () => {
      stopAudio();
    };
  }, [showNoiseMeterModal, isPracticeMode, simulatedDb, startAudio, stopAudio]);

  if (!showNoiseMeterModal) return null;

  const activeDb = isPracticeMode ? simulatedDb : currentDb;
  const activeZone = getZoneForDb(activeDb);
  const effectiveDb = hasEarDefenders ? Math.max(25, activeDb - 22) : activeDb;
  const effectiveZone = getZoneForDb(effectiveDb);

  // SVG Semi-Circular Meter Geometry
  // Arc spans 180° (from 180° to 0°: left to right)
  // Mapping dB (30 to 105) -> Angle (180° down to 0°)
  const minMeterDb = 30;
  const maxMeterDb = 105;
  const dbFraction = Math.max(0, Math.min(1, (activeDb - minMeterDb) / (maxMeterDb - minMeterDb)));
  const needleAngle = 180 - dbFraction * 180; // 180° at min, 0° at max

  const peakFraction = Math.max(0, Math.min(1, (peakDb - minMeterDb) / (maxMeterDb - minMeterDb)));
  const peakAngle = 180 - peakFraction * 180;

  // Arc helper: polar to cartesian
  const centerX = 160;
  const centerY = 160;
  const radius = 120;
  const innerRadius = 85;

  const polarToCartesian = (cx: number, cy: number, r: number, angleDegrees: number) => {
    const angleRadians = (angleDegrees * Math.PI) / 180.0;
    return {
      x: cx + r * Math.cos(angleRadians),
      y: cy - r * Math.sin(angleRadians),
    };
  };

  const needleTip = polarToCartesian(centerX, centerY, radius + 2, needleAngle);
  const peakTip = polarToCartesian(centerX, centerY, radius - 4, peakAngle);
  const peakBase = polarToCartesian(centerX, centerY, innerRadius + 4, peakAngle);

  // Semicircular segment paths
  const makeSegmentPath = (startDb: number, endDb: number) => {
    const startFrac = Math.max(0, Math.min(1, (startDb - minMeterDb) / (maxMeterDb - minMeterDb)));
    const endFrac = Math.max(0, Math.min(1, (endDb - minMeterDb) / (maxMeterDb - minMeterDb)));
    const startA = 180 - startFrac * 180;
    const endA = 180 - endFrac * 180;

    const p1 = polarToCartesian(centerX, centerY, radius, startA);
    const p2 = polarToCartesian(centerX, centerY, radius, endA);
    const p3 = polarToCartesian(centerX, centerY, innerRadius, endA);
    const p4 = polarToCartesian(centerX, centerY, innerRadius, startA);

    return `M ${p1.x} ${p1.y} A ${radius} ${radius} 0 0 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${innerRadius} ${innerRadius} 0 0 0 ${p4.x} ${p4.y} Z`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="noise-meter-title"
      className="fixed inset-0 z-[200] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
    >
      <div className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-xl max-h-[94vh] shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        {/* MODAL HEADER */}
        <div className="px-4 sm:px-5 pt-2 pb-2.5 sm:py-4 [@media(max-height:500px)]:py-1.5 border-b border-slate-100 dark:border-slate-800/80 flex flex-col bg-gradient-to-r from-amber-500/10 via-emerald-500/5 to-transparent shrink-0">
          {/* Mobile Sheet Grab Handle */}
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-1.5 sm:hidden shrink-0" aria-hidden="true" />

          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 pr-2">
              <div className="w-9 h-9 sm:w-12 sm:h-12 [@media(max-height:500px)]:w-8 [@media(max-height:500px)]:h-8 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/60 flex items-center justify-center shadow-sm p-1 shrink-0">
                {isTurtleTheme ? (
                  <TurtleShellHeadphonesSticker className="w-7 h-7 sm:w-10 sm:h-10 [@media(max-height:500px)]:w-6 [@media(max-height:500px)]:h-6 object-contain drop-shadow" />
                ) : (
                  <TeenHeadphonesSticker className="w-7 h-7 sm:w-10 sm:h-10 [@media(max-height:500px)]:w-6 [@media(max-height:500px)]:h-6 object-contain drop-shadow" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h2 id="noise-meter-title" className="text-sm sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    {t('Sensory Sound Level Meter')}
                  </h2>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 whitespace-nowrap shrink-0">
                    {t('100% Private')}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {isTurtleTheme
                    ? t('Wise Turtle Sanctuary Sound Monitor')
                    : isDinoTheme
                    ? t('Jurassic Ambient Decibel Monitor')
                    : t('Real-time ambient room decibels & ear protection')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label={t('Close Sound Meter')}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="p-3 sm:p-6 [@media(max-height:500px)]:p-2.5 overflow-y-auto flex-1 min-h-0 space-y-3 sm:space-y-5">
          {/* TOP CONTROLS & PRIVACY BADGE */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {/* Live Mic vs Practice Mode Toggle */}
            <div className="flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setIsPracticeMode(false);
                  playChime('tap');
                }}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  !isPracticeMode
                    ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                {t('Live Microphone')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPracticeMode(true);
                  playChime('tap');
                }}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isPracticeMode
                    ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                {t('Practice / Demo Slider')}
              </button>
            </div>

            {/* Sound alerts toggle & calibration button */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSoundAlerts(!soundAlerts)}
                aria-label={soundAlerts ? t('Mute alerts') : t('Unmute alerts')}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${
                  soundAlerts
                    ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 text-rose-600'
                }`}
                title={soundAlerts ? 'Sound alerts on' : 'Sound alerts muted'}
              >
                {soundAlerts ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setShowSensitivityDrawer(!showSensitivityDrawer)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer flex items-center gap-1"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{sensitivityOffset > 0 ? `+${sensitivityOffset} dB` : sensitivityOffset < 0 ? `${sensitivityOffset} dB` : t('Calibrate')}</span>
              </button>
            </div>
          </div>

          {/* SENSITIVITY CALIBRATION DRAWER */}
          {showSensitivityDrawer && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs animate-in fade-in">
              <div className="flex items-center justify-between font-bold text-slate-700 dark:text-slate-300">
                <span>{t('Microphone Sensitivity Calibration')}:</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">
                  {sensitivityOffset === 0 ? t('Standard Profile') : `${sensitivityOffset > 0 ? '+' : ''}${sensitivityOffset} dB`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSensitivityOffset(-6)}
                  className={`py-1.5 rounded-xl font-bold border transition-all cursor-pointer ${
                    sensitivityOffset === -6
                      ? 'bg-amber-100 dark:bg-amber-950 border-amber-400 text-amber-900 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t('Loud Mic (-6 dB)')}
                </button>
                <button
                  type="button"
                  onClick={() => setSensitivityOffset(0)}
                  className={`py-1.5 rounded-xl font-bold border transition-all cursor-pointer ${
                    sensitivityOffset === 0
                      ? 'bg-amber-100 dark:bg-amber-950 border-amber-400 text-amber-900 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t('Standard (0 dB)')}
                </button>
                <button
                  type="button"
                  onClick={() => setSensitivityOffset(6)}
                  className={`py-1.5 rounded-xl font-bold border transition-all cursor-pointer ${
                    sensitivityOffset === 6
                      ? 'bg-amber-100 dark:bg-amber-950 border-amber-400 text-amber-900 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t('Quiet Mic (+6 dB)')}
                </button>
              </div>
            </div>
          )}

          {/* MIC DENIED / BLOCKED WARNING BANNER */}
          {!isPracticeMode && micStatus === 'denied' && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 flex items-start gap-3 text-xs">
              <MicOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-2 flex-1">
                <p className="font-bold">
                  {t('Microphone permission is blocked in your browser.')}
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  {t('To measure room noise live, tap the lock/tune icon near your browser address bar and enable microphone access.')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsPracticeMode(true);
                    playChime('tap');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-200 hover:bg-amber-300 dark:bg-amber-800 dark:hover:bg-amber-700 font-bold text-amber-900 dark:text-white transition-all cursor-pointer"
                >
                  {t('Switch to Practice & Demo Mode')}
                </button>
              </div>
            </div>
          )}

          {/* SEMICIRCULAR GAUGE SVG */}
          <div className="relative flex flex-col items-center justify-center pt-2 [@media(max-height:500px)]:scale-[0.72] [@media(max-height:500px)]:-my-4 [@media(max-height:500px)]:origin-center">
            <svg
              width="320"
              height="185"
              viewBox="0 0 320 185"
              className="drop-shadow-sm select-none"
              role="img"
              aria-label={`${t('Room Sound Level')}: ${activeDb} dB - ${activeZone.label}`}
            >
              <defs>
                <filter id="gauge-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.2" floodColor="#000" />
                </filter>
              </defs>

              {/* Background Arch Track */}
              <path
                d={makeSegmentPath(30, 105)}
                fill="#f1f5f9"
                className="dark:fill-slate-800"
                stroke="#e2e8f0"
                strokeWidth="1"
              />

              {/* Segment 1: Calm Zone (< 50 dB) */}
              <path
                d={makeSegmentPath(30, 50)}
                fill="#10b981"
                opacity={activeZone.id === 'calm' ? '1' : '0.45'}
                className="transition-opacity duration-300"
              />

              {/* Segment 2: Normal Zone (50 - 70 dB) */}
              <path
                d={makeSegmentPath(50, 70)}
                fill="#eab308"
                opacity={activeZone.id === 'normal' ? '1' : '0.45'}
                className="transition-opacity duration-300"
              />

              {/* Segment 3: Loud Zone (70 - 80 dB) */}
              <path
                d={makeSegmentPath(70, 80)}
                fill="#f97316"
                opacity={activeZone.id === 'loud' ? '1' : '0.45'}
                className="transition-opacity duration-300"
              />

              {/* Segment 4: Overload Zone (> 80 dB) */}
              <path
                d={makeSegmentPath(80, 105)}
                fill="#f43f5e"
                opacity={activeZone.id === 'overload' ? '1' : '0.45'}
                className="transition-opacity duration-300"
              />

              {/* Peak Hold Tick */}
              <line
                x1={peakTip.x}
                y1={peakTip.y}
                x2={peakBase.x}
                y2={peakBase.y}
                stroke="#dc2626"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="transition-all duration-150"
              />

              {/* Needle Indicator */}
              <line
                x1={centerX}
                y1={centerY}
                x2={needleTip.x}
                y2={needleTip.y}
                stroke="#1e293b"
                strokeWidth="4"
                strokeLinecap="round"
                className="dark:stroke-slate-100 transition-all duration-100"
                filter="url(#gauge-glow)"
              />

              {/* Center Pivot Hub */}
              <circle
                cx={centerX}
                cy={centerY}
                r="18"
                fill="#ffffff"
                stroke="#94a3b8"
                strokeWidth="3"
                className="dark:fill-slate-800 dark:stroke-slate-600"
              />
              <circle cx={centerX} cy={centerY} r="7" fill={activeZone.color} />

              {/* Scale Labels */}
              <text x="32" y="165" fontSize="10" fontWeight="bold" fill="#64748b" textAnchor="middle">
                30 dB
              </text>
              <text x="75" y="65" fontSize="10" fontWeight="bold" fill="#10b981" textAnchor="middle">
                50 dB
              </text>
              <text x="160" y="32" fontSize="10" fontWeight="bold" fill="#eab308" textAnchor="middle">
                70 dB
              </text>
              <text x="245" y="65" fontSize="10" fontWeight="bold" fill="#f97316" textAnchor="middle">
                80 dB
              </text>
              <text x="288" y="165" fontSize="10" fontWeight="bold" fill="#f43f5e" textAnchor="middle">
                100+
              </text>
            </svg>

            {/* Overload Pulsing Halo */}
            {activeZone.id === 'overload' && (
              <div
                className="absolute inset-x-12 top-4 bottom-8 rounded-full border-4 border-rose-500/70 animate-ping pointer-events-none opacity-40"
                aria-hidden="true"
              />
            )}

            {/* DIGITAL READOUT CARD */}
            <div className="mt-[-10px] text-center space-y-1">
              <div className="inline-flex items-baseline gap-1.5 font-black text-slate-900 dark:text-white">
                <span className="text-4xl sm:text-5xl font-mono tracking-tight font-black">
                  {activeDb}
                </span>
                <span className="text-base text-slate-500 dark:text-slate-400 font-bold">dB SPL</span>
              </div>

              <div>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-black border ${activeZone.bgBadge}`}
                >
                  {t(activeZone.label)} • {t(activeZone.badge)}
                </span>
              </div>

              <p className="text-xs font-medium text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                {t(activeZone.description)}
              </p>
            </div>
          </div>

          {/* PRACTICE MODE SLIDER & QUICK PRESETS */}
          {isPracticeMode && (
            <div className="p-4 rounded-3xl bg-purple-50/70 dark:bg-purple-950/30 border-2 border-purple-200 dark:border-purple-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-purple-900 dark:text-purple-300">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" />
                  {t('Practice / Simulation Slider')}
                </span>
                <span className="font-mono text-purple-700 dark:text-purple-400">{simulatedDb} dB</span>
              </div>

              <input
                type="range"
                min="30"
                max="100"
                value={simulatedDb}
                onChange={(e) => setSimulatedDb(parseInt(e.target.value, 10))}
                className="w-full accent-purple-600 cursor-pointer h-2 bg-purple-200 dark:bg-purple-900 rounded-lg"
              />

              {/* Zone Simulation Quick Presets */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSimulatedDb(38)}
                  className={`py-1.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                    activeZone.id === 'calm'
                      ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t('Library (38 dB)')}
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedDb(62)}
                  className={`py-1.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                    activeZone.id === 'normal'
                      ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t('Class (62 dB)')}
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedDb(76)}
                  className={`py-1.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                    activeZone.id === 'loud'
                      ? 'bg-orange-500 text-white border-orange-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t('Cafeteria (76 dB)')}
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedDb(88)}
                  className={`py-1.5 px-2 rounded-xl font-bold border transition-all cursor-pointer ${
                    activeZone.id === 'overload'
                      ? 'bg-rose-500 text-white border-rose-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t('Siren (88 dB)')}
                </button>
              </div>
            </div>
          )}

          {/* HEADPHONES / EAR DEFENDERS INTERACTIVE CUSHION */}
          <div
            className={`p-4 rounded-3xl border-2 transition-all ${
              hasEarDefenders
                ? 'bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border-emerald-400 dark:border-emerald-600'
                : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 p-1">
                  {isTurtleTheme ? (
                    <TurtleSoundSofteningShellSticker className="w-10 h-10 object-contain drop-shadow" />
                  ) : (
                    <TeenHeadphonesSticker className="w-10 h-10 object-contain drop-shadow" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    {t('Ear Defenders / Headphones')}
                    {hasEarDefenders && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                        {t('Active')}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                    {hasEarDefenders
                      ? t('Cushioning room noise by ~22 dB. Your ears feel safer!')
                      : t('Wearing noise-cancelling headphones or earmuffs?')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setHasEarDefenders(!hasEarDefenders);
                  playChime('tap');
                }}
                className={`px-4 py-2 rounded-2xl font-black text-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-sm ${
                  hasEarDefenders
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-500/20'
                    : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                }`}
              >
                {hasEarDefenders ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                    {t('On My Ears')}
                  </>
                ) : (
                  <>
                    <Headphones className="w-4 h-4" />
                    {t('Put On')}
                  </>
                )}
              </button>
            </div>

            {hasEarDefenders && (
              <div className="mt-3 pt-3 border-t border-emerald-200/80 dark:border-emerald-800/80 flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-900 dark:text-emerald-300">
                  {t('Effective sound inside headphones')}:
                </span>
                <span className="font-mono font-black text-emerald-700 dark:text-emerald-400">
                  ~{effectiveDb} dB ({t(effectiveZone.label)})
                </span>
              </div>
            )}
          </div>

          {/* THEMATIC MASCOT GUIDANCE CARD */}
          <div className="p-4 rounded-3xl bg-amber-500/10 border-2 border-amber-300/80 dark:border-amber-700/60 flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 flex items-center justify-center shrink-0 p-1">
              {isTurtleTheme ? (
                <TurtleShellHeadphonesSticker className="w-10 h-10 object-contain drop-shadow" />
              ) : isDinoTheme ? (
                <DinoRexSticker className="w-10 h-10 object-contain drop-shadow" />
              ) : isFrogTheme ? (
                <FrogMascotSticker className="w-10 h-10 object-contain drop-shadow" />
              ) : (
                <BeeMascotSticker className="w-10 h-10 object-contain drop-shadow" />
              )}
            </div>

            <div className="space-y-1">
              <h4 className="text-xs font-black text-amber-900 dark:text-amber-200">
                {isTurtleTheme
                  ? t('Wise Turtle Sensory Advice')
                  : isDinoTheme
                  ? t('Dino Companion Advice')
                  : t('Bee Mascot Sensory Advice')}
              </h4>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                {activeZone.id === 'overload'
                  ? t('The sound in this room is very intense! Protect your ears with headphones, take a deep breath, or go to a calm, quiet corner right now.')
                  : activeZone.id === 'loud'
                  ? t('Notice how your body feels. Loud environments can drain your energy faster. Putting on headphones or stepping outside can help!')
                  : activeZone.id === 'normal'
                  ? t('This is a comfortable sound level for everyday listening and conversations. Enjoy your activities!')
                  : t('Nice and peaceful! Your ears are in a super calm, restorative space.')}
              </p>
            </div>
          </div>

          {/* QUICK SENSORY COPING SHORTCUTS */}
          <div className="space-y-2 pt-1">
            <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t('Sensory Regulation Shortcuts')}
            </h4>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  openCopingToolkit('breathing');
                }}
                className="p-3 rounded-2xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-950 dark:text-teal-200 text-left transition-all active:scale-95 cursor-pointer flex items-center gap-2.5"
              >
                <div className="w-9 h-9 rounded-xl bg-teal-200 dark:bg-teal-900 flex items-center justify-center shrink-0">
                  <Wind className="w-4 h-4 text-teal-800 dark:text-teal-200" />
                </div>
                <div>
                  <p className="text-xs font-black">{t('Sensory Breathing')}</p>
                  <p className="text-[10px] text-teal-700 dark:text-teal-400">{t('Box breathing & flower pacer')}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleClose();
                  openCopingToolkit('sound');
                }}
                className="p-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-950 dark:text-indigo-200 text-left transition-all active:scale-95 cursor-pointer flex items-center gap-2.5"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-200 dark:bg-indigo-900 flex items-center justify-center shrink-0">
                  <Music className="w-4 h-4 text-indigo-800 dark:text-indigo-200" />
                </div>
                <div>
                  <p className="text-xs font-black">{t('Soothing Audio')}</p>
                  <p className="text-[10px] text-indigo-700 dark:text-indigo-400">{t('Rain, waves & brown noise')}</p>
                </div>
              </button>
            </div>
          </div>

          {/* PRIVACY FOOTER NOTE */}
          <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {t('100% on-device Web Audio. No recordings are ever made, saved, or sent across the internet.')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
