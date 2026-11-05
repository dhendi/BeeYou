/**
 * Universal Smartwatch Companion View & Interactive Concept Showcase
 * Provides two modes:
 * 1. Full Watch OS (4-Tab Live Carousel):
 *    - Tab 0: Communicator (AAC 4-Tile / 2-Tile Stack + "Flip for Partner" 180° Display)
 *    - Tab 1: Routine & Focus (Countdown Ring + "+1 Min Grace" Button + First-Then Board + Checklist)
 *    - Tab 2: Sensory SOS (3-Zone Mood Thermometer + Calming Fidget Pebble + Haptic Breathing Wave)
 *    - Tab 3: Safety & ICE ID (Decibel Noise Meter Guard + Non-Verbal Emergency Medical Card)
 * 2. Concept Showcase (Individual deep-dive inspector for all 8 standalone concepts)
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  WatchSyncPayload,
  WatchAacTile,
  AacPalette,
  WatchConceptId,
  WatchDeviceFrame,
  getWatchSyncState,
  sendWatchAction,
  addWatchRoutineGrace,
  recordWatchMoodCheckIn,
  DEFAULT_WATCH_ICE_PROFILE,
  DEFAULT_WATCH_PREFERENCES,
} from '../../services/smartwatchSyncService';
import { triggerWatchFeedback } from '../../utils/watchHaptics';
import { speakText } from '../../utils/audio';
import {
  Volume2,
  Check,
  Pause,
  Play,
  RotateCcw,
  Smile,
  Meh,
  Frown,
  Square,
  CheckSquare,
  ArrowDown,
  Headphones,
  RotateCw,
  Clock,
  Heart,
  Phone,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Shield,
  Layers,
  Activity,
  Sliders,
  CheckCircle2,
  Sparkles as SparklesIcon,
  Wind,
} from 'lucide-react';

export type WatchViewMode = 'carousel' | 'concepts';
export type WatchCarouselTab = 0 | 1 | 2 | 3;

interface ChecklistItem {
  id: string;
  title: string;
  emoji: string;
  done: boolean;
}

export function UniversalWristView() {
  const [syncState, setSyncState] = useState<WatchSyncPayload>(getWatchSyncState);
  const [viewMode, setViewMode] = useState<WatchViewMode>('carousel');
  const [carouselTab, setCarouselTab] = useState<WatchCarouselTab>(0);
  const [activeConcept, setActiveConcept] = useState<WatchConceptId>('aac_4tile');
  const [deviceFrame, setDeviceFrame] = useState<WatchDeviceFrame>('circular');
  const [spokenToast, setSpokenToast] = useState<string | null>(null);
  const [graceToast, setGraceToast] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');

  // Communicator Tab State
  const [currentPalette, setCurrentPalette] = useState<AacPalette>('everyday');
  const [isMotorStackMode, setIsMotorStackMode] = useState<boolean>(false);
  const [isPartnerFlipped, setIsPartnerFlipped] = useState<boolean>(false);

  // Routine Ring State
  const [secondsRemaining, setSecondsRemaining] = useState<number>(165);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(true);
  const [routineSubView, setRoutineSubView] = useState<'ring' | 'first_then' | 'checklist'>('ring');

  // First-Then State
  const [isFirstDone, setIsFirstDone] = useState<boolean>(false);

  // Micro-Checklist State
  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: '1', title: 'Math Notebook', emoji: '📚', done: true },
    { id: '2', title: 'Healthy Snack', emoji: '🥪', done: false },
    { id: '3', title: 'Water Bottle', emoji: '💧', done: false },
  ]);

  // Sensory State
  const [sensorySubView, setSensorySubView] = useState<'mood' | 'pebble' | 'breathing'>('mood');
  const [selectedMood, setSelectedMood] = useState<'green' | 'yellow' | 'red' | null>(null);
  const [pebbleRipples, setPebbleRipples] = useState<number[]>([]);
  const [pebbleTouches, setPebbleTouches] = useState<number>(0);
  const [breathingPhase, setBreathingPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');
  const [breathingSecs, setBreathingSecs] = useState<number>(4);

  // Safety & Decibel State
  const [simulatedDb, setSimulatedDb] = useState<number>(68);
  const [safetySubView, setSafetySubView] = useState<'meter' | 'ice'>('meter');
  const [callSimulated, setCallSimulated] = useState<boolean>(false);

  // Update clock every second
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    update();
    const interval = window.setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  // Timer countdown
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  // Breathing cycle animation loop
  useEffect(() => {
    if (viewMode === 'carousel' && carouselTab === 2 && sensorySubView === 'breathing') {
      const phases: Array<'Inhale' | 'Hold' | 'Exhale' | 'Rest'> = ['Inhale', 'Hold', 'Exhale', 'Rest'];
      let phaseIdx = 0;
      let secs = 4;
      const interval = window.setInterval(() => {
        secs -= 1;
        if (secs <= 0) {
          phaseIdx = (phaseIdx + 1) % 4;
          secs = 4;
          setBreathingPhase(phases[phaseIdx]);
          if (phases[phaseIdx] === 'Inhale') triggerWatchFeedback('breathe_inhale');
          else if (phases[phaseIdx] === 'Hold') triggerWatchFeedback('breathe_hold');
          else if (phases[phaseIdx] === 'Exhale') triggerWatchFeedback('breathe_exhale');
        }
        setBreathingSecs(secs);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [viewMode, carouselTab, sensorySubView]);

  // Noise meter gentle random oscillation
  useEffect(() => {
    const shouldRunNoise =
      (viewMode === 'carousel' && carouselTab === 3 && safetySubView === 'meter') ||
      (viewMode === 'concepts' && activeConcept === 'sensory_noise');
    if (!shouldRunNoise) return;

    const interval = window.setInterval(() => {
      setSimulatedDb((prev) => {
        const delta = (Math.random() - 0.48) * 8;
        return Math.min(92, Math.max(48, Math.round(prev + delta)));
      });
    }, 1200);
    return () => clearInterval(interval);
  }, [viewMode, carouselTab, safetySubView, activeConcept]);

  // Vocalize and show toast
  const handleVocalize = useCallback(async (phrase: string, emoji?: string) => {
    await triggerWatchFeedback('aac_tap');
    setSpokenToast(phrase);
    speakText(phrase).catch(() => {});
    await sendWatchAction({
      type: 'SPEAK_AAC',
      payload: { text: phrase },
      timestamp: Date.now(),
    });
    setTimeout(() => setSpokenToast(null), 1500);
  }, []);

  // "+1 Min Grace" Handler
  const handleAddGrace = useCallback(async () => {
    await triggerWatchFeedback('grace_tick');
    setSecondsRemaining((prev) => prev + 60);
    setGraceToast('+1 Min Grace Added. Take your time! ⏱️');
    await addWatchRoutineGrace(60);
    setTimeout(() => setGraceToast(null), 2000);
  }, []);

  // Mood Thermometer Handler
  const handleMoodCheckIn = useCallback(async (mood: 'green' | 'yellow' | 'red') => {
    setSelectedMood(mood);
    if (mood === 'green') {
      await triggerWatchFeedback('aac_tap');
      await recordWatchMoodCheckIn('okay');
      setSpokenToast("I'm feeling good and calm right now 🟢");
    } else if (mood === 'yellow') {
      await triggerWatchFeedback('aac_tap');
      await recordWatchMoodCheckIn('tense');
      setSpokenToast("Feeling a little tense 🟡");
    } else {
      await triggerWatchFeedback('sos_trigger');
      await recordWatchMoodCheckIn('overwhelmed');
      setSpokenToast("Feeling overwhelmed! Alerted Caregiver 🔴");
    }
    setTimeout(() => setSpokenToast(null), 1800);
  }, []);

  // Pebble tap handler
  const handlePebbleTap = async () => {
    await triggerWatchFeedback('timer_tick');
    const id = Date.now();
    setPebbleRipples((prev) => [...prev.slice(-3), id]);
    setPebbleTouches((prev) => prev + 1);
    setTimeout(() => {
      setPebbleRipples((prev) => prev.filter((r) => r !== id));
    }, 1200);
  };

  // Switch tabs in carousel
  const nextTab = () => {
    triggerWatchFeedback('mode_switch');
    setCarouselTab((prev) => ((prev + 1) % 4) as WatchCarouselTab);
  };
  const prevTab = () => {
    triggerWatchFeedback('mode_switch');
    setCarouselTab((prev) => ((prev - 1 + 4) % 4) as WatchCarouselTab);
  };

  // Palettes definition
  const palettesData: Record<AacPalette, Array<{ id: string; label: string; emoji: string; text: string; color: string }>> = {
    everyday: [
      { id: 'yes', label: 'YES', emoji: '✓', text: 'Yes', color: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400/60' },
      { id: 'no', label: 'NO', emoji: '✗', text: 'No', color: 'bg-rose-600 hover:bg-rose-500 border-rose-400/60' },
      { id: 'help', label: 'HELP', emoji: '🆘', text: 'I need help please', color: 'bg-amber-600 hover:bg-amber-500 border-amber-400/60' },
      { id: 'water', label: 'WATER', emoji: '💧', text: 'I would like water', color: 'bg-sky-600 hover:bg-sky-500 border-sky-400/60' },
    ],
    school: [
      { id: 'bathroom', label: 'RESTROOM', emoji: '🚻', text: 'May I please use the restroom?', color: 'bg-indigo-600 hover:bg-indigo-500 border-indigo-400/60' },
      { id: 'break', label: 'BREAK', emoji: '⏸️', text: 'I need a short break', color: 'bg-teal-600 hover:bg-teal-500 border-teal-400/60' },
      { id: 'quiet', label: 'QUIET', emoji: '🤫', text: 'It is too noisy here', color: 'bg-purple-600 hover:bg-purple-500 border-purple-400/60' },
      { id: 'ready', label: 'READY', emoji: '👍', text: 'I am ready for the task', color: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400/60' },
    ],
    needs: [
      { id: 'loud', label: 'TOO LOUD', emoji: '🔊', text: 'This sound is overwhelming me', color: 'bg-rose-700 hover:bg-rose-600 border-rose-400/60' },
      { id: 'hug', label: 'NEED HUG', emoji: '🤗', text: 'I need comfort and a hug', color: 'bg-pink-600 hover:bg-pink-500 border-pink-400/60' },
      { id: 'hurt', label: 'I HURT', emoji: '🩹', text: 'Something hurts me', color: 'bg-orange-600 hover:bg-orange-500 border-orange-400/60' },
      { id: 'tired', label: 'TIRED', emoji: '🥱', text: 'My energy is low, I feel tired', color: 'bg-blue-600 hover:bg-blue-500 border-blue-400/60' },
    ],
  };

  const conceptsList: Array<{ id: WatchConceptId; label: string; category: string; description: string }> = [
    { id: 'aac_4tile', label: '1. 4-Tile Multi-Palette AAC', category: 'Communication', description: '4 high-contrast quadrants with instant palette switching (Everyday, School, Needs).' },
    { id: 'aac_2tile', label: '2. 2-Tile High-Target Stack', category: 'Accessibility', description: 'Massive 50% screen buttons designed for tremors or low fine-motor coordination.' },
    { id: 'routine_ring', label: '3. Routine Countdown Arc', category: 'Focus', description: 'Visual circular sand timer with task details and high-contrast 1-tap "Done" button.' },
    { id: 'routine_first_then', label: '4. Wrist "First-Then" Board', category: 'Focus', description: 'First: Brush Teeth ➔ Then: Bedtime Story. Classic behavioral support on wrist.' },
    { id: 'routine_checklist', label: '5. Micro-Step Task Checklist', category: 'Executive Function', description: 'Breakdown checklist with checkmarks for complex multi-step tasks.' },
    { id: 'sensory_mood', label: '6. 3-Zone Mood Thermometer', category: 'Regulation', description: 'Green (Good), Yellow (Tense), Red (Overloaded) emotional check-in with haptic cues.' },
    { id: 'sensory_pebble', label: '7. Tactile Fidget Pebble', category: 'Calming', description: 'Digital soothing stone with interactive water ripples and grounding haptic clicks.' },
    { id: 'sensory_noise', label: '8. Decibel Noise Guard', category: 'Sensory Safety', description: 'Live ambient sound meter alerting the child when noise levels risk sensory overload.' },
  ];

  const formatMinSec = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const CAROUSEL_TABS = [
    { id: 0, label: 'Communicator', shortLabel: 'AAC', icon: '💬', desc: '4-Tile AAC + Partner Flip' },
    { id: 1, label: 'Routine & Focus', shortLabel: 'ROUTINE', icon: '⏱️', desc: 'Countdown + Grace + First-Then' },
    { id: 2, label: 'Sensory SOS', shortLabel: 'SENSORY', icon: '🌿', desc: 'Mood Check-In + Pebble + Breath' },
    { id: 3, label: 'Safety & ICE', shortLabel: 'SAFETY', icon: '🛡️', desc: 'Decibel Guard + Medical ID' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-3 select-none font-sans">
      {/* Top Controller Header */}
      <div className="w-full max-w-4xl flex flex-col md:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-900 border border-slate-800 rounded-2xl mb-3 shadow-xl">
        <div className="flex items-center gap-3">
          <a
            href="#/"
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-colors flex items-center gap-1 border border-slate-700"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </a>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <h1 className="text-sm font-black uppercase tracking-wider text-white">
                Smartwatch Companion Simulator
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              Wear OS (Galaxy / Pixel) & Apple Watch Companion with real-time phone sync
            </p>
          </div>
        </div>

        {/* Mode & Frame Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Main Experience Mode Toggle */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setViewMode('carousel');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                viewMode === 'carousel'
                  ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>⌚ Full Watch OS</span>
            </button>
            <button
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setViewMode('concepts');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                viewMode === 'concepts'
                  ? 'bg-blue-600 text-white shadow-md font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>🔬 Concept Showcase</span>
            </button>
          </div>

          {/* Hardware Frame Switcher */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setDeviceFrame('circular');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                deviceFrame === 'circular'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Wear OS (Round)
            </button>
            <button
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setDeviceFrame('squircle');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                deviceFrame === 'squircle'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Apple Watch
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1: Carousel Tab Switcher */}
      {viewMode === 'carousel' && (
        <div className="w-full max-w-xl flex items-center justify-between gap-1.5 bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl mb-3 shadow-lg">
          {CAROUSEL_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setCarouselTab(tab.id as WatchCarouselTab);
              }}
              className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition-all text-center flex flex-col items-center gap-0.5 border ${
                carouselTab === tab.id
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md font-black scale-102'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800/80 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <span className="text-sm leading-none">{tab.icon}</span>
              <span className="text-[10px] uppercase tracking-wider truncate w-full">{tab.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Mode 2: Concept Pills Bar */}
      {viewMode === 'concepts' && (
        <div className="w-full max-w-4xl flex items-center gap-2 overflow-x-auto pb-2 mb-2 scrollbar-thin">
          {conceptsList.map((concept) => (
            <button
              key={concept.id}
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setActiveConcept(concept.id);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all border ${
                activeConcept === concept.id
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md scale-102'
                  : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {concept.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Watch Frame Mockup */}
      <div className="relative flex items-center justify-center my-auto">
        {/* Left Carousel Swipe Arrow */}
        {viewMode === 'carousel' && (
          <button
            onClick={prevTab}
            title="Previous Watch Tab"
            className="absolute -left-12 z-30 w-10 h-10 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 text-slate-300 hover:text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Physical Bezel & Watch Container */}
        <div
          className={`relative flex items-center justify-center transition-all duration-300 ${
            deviceFrame === 'circular'
              ? 'w-[390px] h-[390px] rounded-full bg-slate-900 border-[14px] border-slate-800 ring-4 ring-slate-950 shadow-2xl p-0 overflow-hidden'
              : 'w-[370px] h-[450px] rounded-[52px] bg-slate-900 border-[14px] border-slate-800 ring-4 ring-slate-950 shadow-2xl p-0 overflow-hidden'
          }`}
        >
          {/* Apple Watch Digital Crown Simulation */}
          {deviceFrame === 'squircle' && (
            <button
              onClick={nextTab}
              title="Click Digital Crown to Advance Tab"
              className="absolute -right-5 top-24 w-3.5 h-14 bg-slate-700 hover:bg-amber-500 rounded-r-md border border-slate-600 shadow-md cursor-pointer transition-colors"
            />
          )}

          {/* OLED Screen Surface - Strict Circular / Squircle Clipping & Safe Insets */}
          <div
            className={`relative w-full h-full bg-black flex flex-col items-center justify-between overflow-hidden select-none ${
              deviceFrame === 'circular'
                ? 'rounded-full px-6 py-4'
                : 'rounded-[38px] px-4 py-4'
            }`}
          >
            {/* Watch Top Clock Bar */}
            <div className="w-full flex items-center justify-between px-6 pt-1 text-[11px] text-slate-400 z-20 shrink-0">
              <span className="font-mono font-bold tracking-wider text-slate-200">
                {currentTime}
              </span>
              <div className="flex items-center gap-1.5">
                {viewMode === 'carousel' && (
                  <span className="text-[9px] font-black uppercase text-amber-400/90 tracking-wider">
                    {CAROUSEL_TABS[carouselTab].shortLabel}
                  </span>
                )}
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Synced to Phone" />
              </div>
            </div>

            {/* Watch Display Viewport */}
            <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden py-1">
              {/* Spoken Speech Toast */}
              {spokenToast && (
                <div
                  className="absolute inset-0 bg-slate-950/95 z-40 flex flex-col items-center justify-center p-4 text-center animate-fade-in transition-transform duration-500"
                  style={{ transform: isPartnerFlipped ? 'rotate(180deg)' : 'none' }}
                >
                  <span className="text-3xl mb-1 animate-bounce">🗣️</span>
                  <p className="text-base font-black text-amber-300 leading-tight max-w-[220px]">
                    "{spokenToast}"
                  </p>
                  <span className="text-[8px] text-slate-400 mt-1 uppercase tracking-widest font-bold">
                    Spoken Aloud & Synced
                  </span>
                </div>
              )}

              {/* Grace Added Toast */}
              {graceToast && (
                <div className="absolute inset-0 bg-amber-950/95 z-40 flex flex-col items-center justify-center p-4 text-center animate-fade-in">
                  <span className="text-3xl mb-1">⏱️</span>
                  <p className="text-sm font-black text-amber-200 leading-tight max-w-[200px]">
                    {graceToast}
                  </p>
                </div>
              )}

              {/* ========================================================= */}
              {/* MODE 1: FULL WATCH OS CAROUSEL                           */}
              {/* ========================================================= */}
              {viewMode === 'carousel' && (
                <div className="w-full h-full flex flex-col items-center justify-between">
                  {/* TAB 0: COMMUNICATOR (AAC + PARTNER FLIP) */}
                  {carouselTab === 0 && (
                    <div className="w-full h-full flex flex-col items-center justify-between py-0.5">
                      {/* Top Bar: Palette & Flip for Partner */}
                      <div className="w-full flex items-center justify-between px-2 max-w-[240px]">
                        {/* Palette Selector */}
                        <div className="flex items-center gap-1">
                          {(['everyday', 'school', 'needs'] as AacPalette[]).map((p) => (
                            <button
                              key={p}
                              onClick={() => {
                                triggerWatchFeedback('mode_switch');
                                setCurrentPalette(p);
                              }}
                              className={`px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider transition-all ${
                                currentPalette === p
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>

                        {/* Flip for Partner Toggle */}
                        <button
                          onClick={async () => {
                            await triggerWatchFeedback('partner_flip');
                            setIsPartnerFlipped(!isPartnerFlipped);
                          }}
                          title="Rotate 180° for Opposite Facing Partner"
                          className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase flex items-center gap-1 border transition-all ${
                            isPartnerFlipped
                              ? 'bg-purple-600 text-white border-purple-400 shadow-md ring-1 ring-purple-300'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          <RotateCw className="w-2.5 h-2.5" />
                          <span>{isPartnerFlipped ? 'Facing Partner' : 'Flip'}</span>
                        </button>
                      </div>

                      {/* AAC Grid or 2-Tile Motor Target Stack (Rotates 180° when Flipped) */}
                      {!isMotorStackMode ? (
                        <div
                          className="w-full max-w-[260px] h-[200px] grid grid-cols-2 grid-rows-2 gap-2 p-1 mx-auto my-auto transition-transform duration-500"
                          style={{ transform: isPartnerFlipped ? 'rotate(180deg)' : 'none' }}
                        >
                          {palettesData[currentPalette].map((tile, idx) => {
                            const cornerStyles = [
                              'rounded-tl-[28px] rounded-tr-xl rounded-bl-xl rounded-br-md',
                              'rounded-tr-[28px] rounded-tl-xl rounded-br-xl rounded-bl-md',
                              'rounded-bl-[28px] rounded-br-xl rounded-tl-xl rounded-tr-md',
                              'rounded-br-[28px] rounded-bl-xl rounded-tr-xl rounded-tl-md',
                            ];
                            return (
                              <button
                                key={tile.id}
                                onClick={() => handleVocalize(tile.text, tile.emoji)}
                                className={`flex flex-col items-center justify-center border-2 active:scale-95 transition-transform shadow-lg ${
                                  cornerStyles[idx]
                                } ${tile.color}`}
                              >
                                <span className="text-2xl leading-none mb-1">{tile.emoji}</span>
                                <span className="text-[11px] font-black tracking-wider uppercase text-white">
                                  {tile.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div
                          className="w-full max-w-[240px] h-[200px] flex flex-col justify-between p-1 mx-auto transition-transform duration-500"
                          style={{ transform: isPartnerFlipped ? 'rotate(180deg)' : 'none' }}
                        >
                          <button
                            onClick={() => handleVocalize('Yes, I agree', '✓')}
                            className="w-full h-[90px] bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-400 border-2 border-emerald-300 rounded-full flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-xl my-0.5"
                          >
                            <span className="text-3xl leading-none">✓</span>
                            <span className="text-xl font-black tracking-wider uppercase text-white">
                              YES
                            </span>
                          </button>
                          <button
                            onClick={() => handleVocalize('No, I do not want that', '✗')}
                            className="w-full h-[90px] bg-rose-600 hover:bg-rose-500 active:bg-rose-400 border-2 border-rose-300 rounded-full flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-xl my-0.5"
                          >
                            <span className="text-3xl leading-none">✗</span>
                            <span className="text-xl font-black tracking-wider uppercase text-white">
                              NO
                            </span>
                          </button>
                        </div>
                      )}

                      {/* Motor Mode Switcher Footnote */}
                      <div className="flex items-center justify-center gap-3 text-[9px] text-slate-400">
                        <button
                          onClick={() => {
                            triggerWatchFeedback('mode_switch');
                            setIsMotorStackMode(!isMotorStackMode);
                          }}
                          className="hover:text-amber-300 underline font-bold"
                        >
                          {isMotorStackMode ? 'Switch to 4-Tile Grid' : 'Switch to 2-Tile Big Target'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 1: ROUTINE & FOCUS (+1 MIN GRACE + COUNTDOWN + FIRST-THEN) */}
                  {carouselTab === 1 && (
                    <div className="w-full max-w-[240px] h-full flex flex-col items-center justify-between py-0.5 mx-auto">
                      {/* Routine Sub-View Switcher */}
                      <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-full border border-slate-800">
                        <button
                          onClick={() => setRoutineSubView('ring')}
                          className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${
                            routineSubView === 'ring' ? 'bg-blue-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          Timer Ring
                        </button>
                        <button
                          onClick={() => setRoutineSubView('first_then')}
                          className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${
                            routineSubView === 'first_then' ? 'bg-blue-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          First-Then
                        </button>
                        <button
                          onClick={() => setRoutineSubView('checklist')}
                          className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${
                            routineSubView === 'checklist' ? 'bg-blue-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          Checklist
                        </button>
                      </div>

                      {routineSubView === 'ring' && (
                        <>
                          <div className="text-center">
                            <span className="text-[9px] font-extrabold uppercase tracking-wider text-blue-400">
                              Step 1 of 4 • Morning Routine
                            </span>
                            <h3 className="text-xs font-black text-white truncate max-w-[160px]">
                              Brush Teeth
                            </h3>
                          </div>

                          {/* Dynamic Sand Timer Arc */}
                          <div className="relative w-22 h-22 flex items-center justify-center my-0.5">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                              <circle
                                cx="50"
                                cy="50"
                                r="40"
                                className="stroke-slate-800"
                                strokeWidth="8"
                                fill="none"
                              />
                              <circle
                                cx="50"
                                cy="50"
                                r="40"
                                className="stroke-blue-500 transition-all duration-1000 ease-linear"
                                strokeWidth="8"
                                strokeDasharray={251}
                                strokeDashoffset={251 - (251 * Math.max(0, 180 - secondsRemaining)) / 180}
                                strokeLinecap="round"
                                fill="none"
                              />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                              <span className="text-lg">🪥</span>
                              <span className="text-sm font-black font-mono text-white">
                                {formatMinSec(secondsRemaining)}
                              </span>
                            </div>
                          </div>

                          {/* Action Buttons: +1 Min Grace & Done */}
                          <div className="w-full flex items-center gap-1.5 px-2">
                            <button
                              onClick={handleAddGrace}
                              title="Add 1 Minute of Grace Time"
                              className="flex-1 py-1 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/50 font-black text-[10px] uppercase tracking-wider shadow flex items-center justify-center gap-1 active:scale-95 transition-transform"
                            >
                              <Clock className="w-3 h-3" />
                              <span>+1 Min Grace</span>
                            </button>

                            <button
                              onClick={async () => {
                                await triggerWatchFeedback('routine_done');
                                handleVocalize('I finished brushing my teeth!', '✓');
                              }}
                              className="flex-1 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[10px] uppercase tracking-wider shadow flex items-center justify-center gap-1 active:scale-95 transition-transform"
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>DONE ✓</span>
                            </button>
                          </div>
                        </>
                      )}

                      {routineSubView === 'first_then' && (
                        <div className="w-full max-w-[220px] h-[190px] flex flex-col justify-between py-1 mx-auto">
                          <div
                            onClick={() => {
                              triggerWatchFeedback('routine_done');
                              setIsFirstDone(!isFirstDone);
                            }}
                            className={`w-full p-2 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                              isFirstDone
                                ? 'bg-slate-900 border-slate-700 opacity-60'
                                : 'bg-blue-950/80 border-blue-500 text-white shadow-lg'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-lg">🪥</span>
                              <div className="text-left">
                                <span className="text-[8px] font-black uppercase text-blue-300">FIRST</span>
                                <div className="text-[11px] font-black leading-tight">Brush Teeth</div>
                              </div>
                            </div>
                            {isFirstDone ? (
                              <CheckSquare className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <Square className="w-4 h-4 text-blue-400" />
                            )}
                          </div>

                          <div className="flex justify-center my-0.5">
                            <ArrowDown className="w-3 h-3 text-slate-500" />
                          </div>

                          <div
                            className={`w-full p-2 rounded-2xl border-2 flex items-center justify-between transition-all ${
                              isFirstDone
                                ? 'bg-purple-950 border-purple-400 text-white shadow-lg animate-pulse'
                                : 'bg-slate-900/60 border-slate-800 text-slate-400'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-lg">📖</span>
                              <div className="text-left">
                                <span className="text-[8px] font-black uppercase text-purple-300">THEN</span>
                                <div className="text-[11px] font-black leading-tight">Bedtime Story</div>
                              </div>
                            </div>
                            <span className="text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-purple-900/80 text-purple-200">
                              {isFirstDone ? 'Ready!' : 'Waiting'}
                            </span>
                          </div>
                        </div>
                      )}

                      {routineSubView === 'checklist' && (
                        <div className="w-full max-w-[220px] h-[190px] flex flex-col justify-between py-1 mx-auto">
                          <div className="space-y-1 my-auto">
                            {checklist.map((item) => (
                              <div
                                key={item.id}
                                onClick={() => {
                                  triggerWatchFeedback('routine_done');
                                  setChecklist((prev) =>
                                    prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                                  );
                                }}
                                className={`px-2 py-1.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                                  item.done
                                    ? 'bg-emerald-950/50 border-emerald-700/60 text-slate-300 line-through'
                                    : 'bg-slate-900 border-slate-700 text-white font-bold'
                                }`}
                              >
                                <div className="flex items-center gap-2 text-[10px]">
                                  <span>{item.emoji}</span>
                                  <span>{item.title}</span>
                                </div>
                                {item.done ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                                ) : (
                                  <div className="w-3 h-3 rounded-md border border-slate-500" />
                                )}
                              </div>
                            ))}
                          </div>
                          <span className="text-[8px] text-center text-slate-500">Tap items on wrist as you pack</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: SENSORY SOS (MOOD THERMOMETER + PEBBLE + BREATHING) */}
                  {carouselTab === 2 && (
                    <div className="w-full max-w-[240px] h-full flex flex-col items-center justify-between py-0.5 mx-auto">
                      {/* Sensory Sub-View Switcher */}
                      <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-full border border-slate-800">
                        <button
                          onClick={() => setSensorySubView('mood')}
                          className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${
                            sensorySubView === 'mood' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
                          }`}
                        >
                          Mood Check-In
                        </button>
                        <button
                          onClick={() => setSensorySubView('pebble')}
                          className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${
                            sensorySubView === 'pebble' ? 'bg-teal-500 text-slate-950' : 'text-slate-400'
                          }`}
                        >
                          Fidget Stone
                        </button>
                        <button
                          onClick={() => setSensorySubView('breathing')}
                          className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${
                            sensorySubView === 'breathing' ? 'bg-purple-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          Breathing
                        </button>
                      </div>

                      {/* 1. Mood Thermometer */}
                      {sensorySubView === 'mood' && (
                        <div className="w-full flex flex-col items-center space-y-1.5 my-auto">
                          <button
                            onClick={() => handleMoodCheckIn('green')}
                            className={`w-[210px] py-1.5 px-3 rounded-full flex items-center justify-between font-black text-[11px] transition-transform active:scale-95 ${
                              selectedMood === 'green'
                                ? 'bg-emerald-500 text-slate-950 ring-2 ring-white'
                                : 'bg-emerald-950/80 border border-emerald-600 text-emerald-300'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <Smile className="w-3.5 h-3.5" />
                              <span>I'M OKAY</span>
                            </div>
                            <span>🟢</span>
                          </button>

                          <button
                            onClick={() => handleMoodCheckIn('yellow')}
                            className={`w-[230px] py-1.5 px-3 rounded-full flex items-center justify-between font-black text-[11px] transition-transform active:scale-95 ${
                              selectedMood === 'yellow'
                                ? 'bg-amber-400 text-slate-950 ring-2 ring-white'
                                : 'bg-amber-950/80 border border-amber-600 text-amber-300'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <Meh className="w-3.5 h-3.5" />
                              <span>FEELING TENSE</span>
                            </div>
                            <span>🟡</span>
                          </button>

                          <button
                            onClick={() => handleMoodCheckIn('red')}
                            className={`w-[210px] py-1.5 px-3 rounded-full flex items-center justify-between font-black text-[11px] transition-transform active:scale-95 ${
                              selectedMood === 'red'
                                ? 'bg-rose-600 text-white ring-2 ring-white animate-pulse'
                                : 'bg-rose-950/80 border border-rose-600 text-rose-300'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <Frown className="w-3.5 h-3.5" />
                              <span>OVERWHELMED</span>
                            </div>
                            <span>🔴</span>
                          </button>

                          <span className="text-[8px] text-center text-slate-400 pt-1">
                            Silently notifies caregiver phone
                          </span>
                        </div>
                      )}

                      {/* 2. Tactile Calming Pebble */}
                      {sensorySubView === 'pebble' && (
                        <div className="w-full flex flex-col items-center justify-center my-auto">
                          <div
                            onClick={handlePebbleTap}
                            className="relative w-24 h-24 flex items-center justify-center cursor-pointer active:scale-95 transition-transform my-1"
                          >
                            {pebbleRipples.map((rId) => (
                              <div
                                key={rId}
                                className="absolute w-20 h-20 rounded-full border border-teal-400/60 animate-ping pointer-events-none"
                              />
                            ))}

                            <div className="w-20 h-20 rounded-full bg-linear-to-br from-teal-500/80 via-emerald-600/70 to-indigo-800/80 border-2 border-teal-300 shadow-[0_0_20px_rgba(45,212,191,0.4)] flex flex-col items-center justify-center text-center p-2">
                              <span className="text-xl animate-pulse">🪨</span>
                              <span className="text-[8px] font-black uppercase tracking-wider text-teal-100 mt-0.5">
                                Tap to Calm
                              </span>
                            </div>
                          </div>
                          <div className="text-center text-[9px] text-slate-400 font-medium">
                            Touches: <span className="font-bold text-teal-300">{pebbleTouches}</span> • Tactile clicks active
                          </div>
                        </div>
                      )}

                      {/* 3. Silent Breathing Wave */}
                      {sensorySubView === 'breathing' && (
                        <div className="w-full flex flex-col items-center justify-center my-auto">
                          <div className="relative w-22 h-22 flex items-center justify-center my-1">
                            <div
                              className={`w-20 h-20 rounded-full bg-purple-600/30 border-2 border-purple-400 flex flex-col items-center justify-center transition-transform duration-1000 ${
                                breathingPhase === 'Inhale'
                                  ? 'scale-110'
                                  : breathingPhase === 'Exhale'
                                  ? 'scale-90'
                                  : 'scale-100'
                              }`}
                            >
                              <span className="text-xs font-black text-purple-200 uppercase tracking-wider">
                                {breathingPhase}
                              </span>
                              <span className="text-lg font-black font-mono text-white">{breathingSecs}s</span>
                            </div>
                          </div>
                          <span className="text-[8px] text-center text-slate-400">Box Breathing 4-4-4 • Silent Haptic Wave</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: SAFETY & EMERGENCY ICE ID (DECIBEL NOISE GUARD + MEDICAL ID) */}
                  {carouselTab === 3 && (
                    <div className="w-full max-w-[240px] h-full flex flex-col items-center justify-between py-0.5 mx-auto">
                      {/* Safety Sub-View Switcher */}
                      <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-full border border-slate-800">
                        <button
                          onClick={() => setSafetySubView('meter')}
                          className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase ${
                            safetySubView === 'meter' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
                          }`}
                        >
                          Decibel Guard
                        </button>
                        <button
                          onClick={() => setSafetySubView('ice')}
                          className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase ${
                            safetySubView === 'ice' ? 'bg-rose-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          Medical ICE ID
                        </button>
                      </div>

                      {/* 1. Decibel Noise Guard */}
                      {safetySubView === 'meter' && (
                        <div className="w-full flex flex-col items-center justify-between my-auto">
                          {/* Decibel Dial Gauge */}
                          <div className="relative w-22 h-22 flex flex-col items-center justify-center my-0.5">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                              <circle
                                cx="50"
                                cy="50"
                                r="40"
                                className="stroke-slate-800"
                                strokeWidth="8"
                                fill="none"
                              />
                              <circle
                                cx="50"
                                cy="50"
                                r="40"
                                className={`transition-all duration-700 ${
                                  simulatedDb > 80
                                    ? 'stroke-rose-500'
                                    : simulatedDb > 65
                                    ? 'stroke-amber-400'
                                    : 'stroke-emerald-400'
                                }`}
                                strokeWidth="8"
                                strokeDasharray={251}
                                strokeDashoffset={251 - (251 * Math.min(100, simulatedDb)) / 100}
                                strokeLinecap="round"
                                fill="none"
                              />
                            </svg>

                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                              <span className="text-xl font-black font-mono text-white">{simulatedDb}</span>
                              <span className="text-[8px] font-black text-slate-400 uppercase">dB SPL</span>
                            </div>
                          </div>

                          {/* Status Alert Banner */}
                          <div
                            className={`w-[200px] py-1 px-2 rounded-full text-center text-[9px] font-black flex items-center justify-center gap-1.5 ${
                              simulatedDb > 80
                                ? 'bg-rose-950/90 border border-rose-500 text-rose-200 animate-pulse'
                                : simulatedDb > 65
                                ? 'bg-amber-950/90 border border-amber-500 text-amber-200'
                                : 'bg-emerald-950/90 border border-emerald-500 text-emerald-200'
                            }`}
                          >
                            {simulatedDb > 80 ? (
                              <>
                                <Headphones className="w-3 h-3 text-rose-300" />
                                <span>Loud! Put on Headphones</span>
                              </>
                            ) : simulatedDb > 65 ? (
                              <>
                                <Volume2 className="w-3 h-3 text-amber-300" />
                                <span>Busy Environment</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3 h-3 text-emerald-300" />
                                <span>Peaceful & Quiet</span>
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 2. Medical ICE ID */}
                      {safetySubView === 'ice' && (
                        <div className="w-full max-w-[220px] h-[190px] flex flex-col justify-between p-1.5 bg-slate-900 border border-rose-500/60 rounded-2xl mx-auto my-auto text-left shadow-lg">
                          <div>
                            <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                              <span className="text-[9px] font-black uppercase text-rose-400">
                                🆘 Emergency ID
                              </span>
                              <span className="text-[10px] font-bold text-white">Alex</span>
                            </div>
                            <div className="mt-1 space-y-0.5">
                              <p className="text-[9px] text-amber-300 font-bold leading-tight">
                                Non-Verbal / Autistic. Please speak gently.
                              </p>
                              <p className="text-[8px] text-slate-400">Allergies: Peanuts, Penicillin</p>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              triggerWatchFeedback('sos_trigger');
                              setCallSimulated(true);
                              setTimeout(() => setCallSimulated(false), 2000);
                            }}
                            className="w-full py-1 rounded-xl bg-rose-600 hover:bg-rose-500 active:bg-rose-400 text-white font-black text-[10px] flex items-center justify-center gap-1.5 shadow"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{callSimulated ? 'Calling Mom...' : 'Call Mom: (555) 019-2834'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Bottom Tab Carousel Dots */}
                  <div className="w-full flex items-center justify-center gap-2 py-0.5 z-20 shrink-0">
                    {CAROUSEL_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => {
                          triggerWatchFeedback('mode_switch');
                          setCarouselTab(tab.id as WatchCarouselTab);
                        }}
                        className={`h-1.5 rounded-full transition-all ${
                          carouselTab === tab.id ? 'w-5 bg-amber-400' : 'w-1.5 bg-slate-700 hover:bg-slate-500'
                        }`}
                        title={tab.label}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* MODE 2: CONCEPT SHOWCASE (8 INDIVIDUAL CONCEPTS)          */}
              {/* ========================================================= */}
              {viewMode === 'concepts' && (
                <>
                  {/* CONCEPT 1: 4-TILE MULTI-PALETTE AAC */}
                  {activeConcept === 'aac_4tile' && (
                    <div className="w-full h-full flex flex-col items-center justify-between py-0.5">
                      <div className="flex items-center justify-center gap-1 max-w-[200px] mx-auto">
                        {(['everyday', 'school', 'needs'] as AacPalette[]).map((p) => (
                          <button
                            key={p}
                            onClick={() => {
                              triggerWatchFeedback('mode_switch');
                              setCurrentPalette(p);
                            }}
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all ${
                              currentPalette === p
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>

                      <div className="w-full max-w-[260px] h-[220px] grid grid-cols-2 grid-rows-2 gap-2 p-1 mx-auto my-auto">
                        {palettesData[currentPalette].map((tile, idx) => {
                          const cornerStyles = [
                            'rounded-tl-[28px] rounded-tr-xl rounded-bl-xl rounded-br-md',
                            'rounded-tr-[28px] rounded-tl-xl rounded-br-xl rounded-bl-md',
                            'rounded-bl-[28px] rounded-br-xl rounded-tl-xl rounded-tr-md',
                            'rounded-br-[28px] rounded-bl-xl rounded-tr-xl rounded-tl-md',
                          ];
                          return (
                            <button
                              key={tile.id}
                              onClick={() => handleVocalize(tile.text, tile.emoji)}
                              className={`flex flex-col items-center justify-center border-2 active:scale-95 transition-transform shadow-lg ${
                                cornerStyles[idx]
                              } ${tile.color}`}
                            >
                              <span className="text-2xl leading-none mb-1">{tile.emoji}</span>
                              <span className="text-[11px] font-black tracking-wider uppercase text-white">
                                {tile.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* CONCEPT 2: 2-TILE HIGH-TARGET MOTOR STACK */}
                  {activeConcept === 'aac_2tile' && (
                    <div className="w-full max-w-[240px] h-full flex flex-col justify-between py-1 mx-auto">
                      <div className="text-center text-[9px] font-black text-amber-400 uppercase tracking-widest">
                        Motor Target Mode
                      </div>
                      <button
                        onClick={() => handleVocalize('Yes, I agree', '✓')}
                        className="w-full h-[95px] bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-400 border-2 border-emerald-300 rounded-full flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-xl my-1"
                      >
                        <span className="text-3xl leading-none">✓</span>
                        <span className="text-xl font-black tracking-wider uppercase text-white">YES</span>
                      </button>
                      <button
                        onClick={() => handleVocalize('No, I do not want that', '✗')}
                        className="w-full h-[95px] bg-rose-600 hover:bg-rose-500 active:bg-rose-400 border-2 border-rose-300 rounded-full flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-xl my-1"
                      >
                        <span className="text-3xl leading-none">✗</span>
                        <span className="text-xl font-black tracking-wider uppercase text-white">NO</span>
                      </button>
                    </div>
                  )}

                  {/* CONCEPT 3: ROUTINE COUNTDOWN ARC */}
                  {activeConcept === 'routine_ring' && (
                    <div className="w-full max-w-[240px] h-full flex flex-col items-center justify-between py-1 mx-auto">
                      <div className="text-center">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-blue-400">
                          Step 1 of 4
                        </span>
                        <h3 className="text-xs font-black text-white truncate max-w-[160px]">Brush Teeth</h3>
                      </div>

                      <div className="relative w-24 h-24 flex items-center justify-center my-0.5">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="40" className="stroke-slate-800" strokeWidth="8" fill="none" />
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            className="stroke-blue-500 transition-all duration-1000 ease-linear"
                            strokeWidth="8"
                            strokeDasharray={251}
                            strokeDashoffset={251 - (251 * (180 - secondsRemaining)) / 180}
                            strokeLinecap="round"
                            fill="none"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-xl">🪥</span>
                          <span className="text-base font-black font-mono text-white">
                            {formatMinSec(secondsRemaining)}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={async () => {
                          await triggerWatchFeedback('routine_done');
                          handleVocalize('I finished brushing my teeth!', '✓');
                        }}
                        className="w-[190px] py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        DONE ✓
                      </button>

                      <div className="flex items-center gap-4 text-slate-400 text-xs pt-0.5">
                        <button onClick={() => setIsTimerRunning(!isTimerRunning)} className="hover:text-white">
                          {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                        <button onClick={() => setSecondsRemaining(180)} className="hover:text-white">
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CONCEPT 4: WRIST "FIRST-THEN" BOARD */}
                  {activeConcept === 'routine_first_then' && (
                    <div className="w-full max-w-[230px] h-full flex flex-col justify-between py-1 mx-auto">
                      <div className="text-center text-[9px] font-black text-blue-400 uppercase tracking-wider">
                        Visual First-Then Board
                      </div>

                      <div
                        onClick={() => {
                          triggerWatchFeedback('routine_done');
                          setIsFirstDone(!isFirstDone);
                        }}
                        className={`w-full p-2 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                          isFirstDone
                            ? 'bg-slate-900 border-slate-700 opacity-60'
                            : 'bg-blue-950/80 border-blue-500 text-white shadow-lg'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xl">🪥</span>
                          <div className="text-left">
                            <span className="text-[8px] font-black uppercase text-blue-300">FIRST</span>
                            <div className="text-[11px] font-black leading-tight">Brush Teeth</div>
                          </div>
                        </div>
                        {isFirstDone ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4 text-blue-400" />
                        )}
                      </div>

                      <div className="flex justify-center my-0.5">
                        <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
                      </div>

                      <div
                        className={`w-full p-2 rounded-2xl border-2 flex items-center justify-between transition-all ${
                          isFirstDone
                            ? 'bg-purple-950 border-purple-400 text-white shadow-lg animate-pulse'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xl">📖</span>
                          <div className="text-left">
                            <span className="text-[8px] font-black uppercase text-purple-300">THEN</span>
                            <div className="text-[11px] font-black leading-tight">Bedtime Story</div>
                          </div>
                        </div>
                        <span className="text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-purple-900/80 text-purple-200">
                          {isFirstDone ? 'Ready!' : 'Waiting'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* CONCEPT 5: MICRO-STEP TASK CHECKLIST */}
                  {activeConcept === 'routine_checklist' && (
                    <div className="w-full max-w-[230px] h-full flex flex-col justify-between py-1 mx-auto">
                      <div className="text-center">
                        <span className="text-[8px] font-black uppercase text-amber-400">Task Breakdown</span>
                        <h4 className="text-[11px] font-black text-white">🎒 Pack Backpack</h4>
                      </div>

                      <div className="space-y-1 my-auto">
                        {checklist.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => {
                              triggerWatchFeedback('routine_done');
                              setChecklist((prev) =>
                                prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                              );
                            }}
                            className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                              item.done
                                ? 'bg-emerald-950/50 border-emerald-700/60 text-slate-300 line-through'
                                : 'bg-slate-900 border-slate-700 text-white font-bold'
                            }`}
                          >
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="text-sm">{item.emoji}</span>
                              <span>{item.title}</span>
                            </div>
                            {item.done ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                            ) : (
                              <div className="w-3 h-3 rounded-md border border-slate-500" />
                            )}
                          </div>
                        ))}
                      </div>

                      <span className="text-[8px] text-center text-slate-500 font-semibold">
                        Tap items on wrist as you pack
                      </span>
                    </div>
                  )}

                  {/* CONCEPT 6: 3-ZONE MOOD THERMOMETER */}
                  {activeConcept === 'sensory_mood' && (
                    <div className="w-full h-full flex flex-col justify-between py-1 items-center">
                      <div className="text-center text-[9px] font-black uppercase tracking-wider text-amber-300">
                        Emotional Check-In
                      </div>

                      <div className="w-full flex flex-col items-center space-y-1.5 my-auto">
                        <button
                          onClick={() => {
                            setSelectedMood('green');
                            handleVocalize('I am feeling good and calm right now', '🟢');
                          }}
                          className={`w-[210px] py-1.5 px-3 rounded-full flex items-center justify-between font-black text-[11px] transition-transform active:scale-95 ${
                            selectedMood === 'green'
                              ? 'bg-emerald-500 text-slate-950 ring-2 ring-white'
                              : 'bg-emerald-950/80 border border-emerald-600 text-emerald-300'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Smile className="w-3.5 h-3.5" />
                            <span>I'M OKAY</span>
                          </div>
                          <span>🟢</span>
                        </button>

                        <button
                          onClick={() => {
                            setSelectedMood('yellow');
                            handleVocalize('I am starting to feel tense and uneasy', '🟡');
                          }}
                          className={`w-[235px] py-1.5 px-3 rounded-full flex items-center justify-between font-black text-[11px] transition-transform active:scale-95 ${
                            selectedMood === 'yellow'
                              ? 'bg-amber-400 text-slate-950 ring-2 ring-white'
                              : 'bg-amber-950/80 border border-amber-600 text-amber-300'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Meh className="w-3.5 h-3.5" />
                            <span>FEELING TENSE</span>
                          </div>
                          <span>🟡</span>
                        </button>

                        <button
                          onClick={() => {
                            setSelectedMood('red');
                            triggerWatchFeedback('sos_trigger');
                            handleVocalize('I am feeling overwhelmed. I need help right now.', '🔴');
                          }}
                          className={`w-[210px] py-1.5 px-3 rounded-full flex items-center justify-between font-black text-[11px] transition-transform active:scale-95 ${
                            selectedMood === 'red'
                              ? 'bg-rose-600 text-white ring-2 ring-white animate-pulse'
                              : 'bg-rose-950/80 border border-rose-600 text-rose-300'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Frown className="w-3.5 h-3.5" />
                            <span>OVERWHELMED</span>
                          </div>
                          <span>🔴</span>
                        </button>
                      </div>

                      <span className="text-[8px] text-center text-slate-400">
                        Quietly alerts caregiver phone
                      </span>
                    </div>
                  )}

                  {/* CONCEPT 7: TACTILE FIDGET PEBBLE */}
                  {activeConcept === 'sensory_pebble' && (
                    <div className="w-full max-w-[240px] h-full flex flex-col items-center justify-between py-1 mx-auto">
                      <div className="text-center">
                        <span className="text-[8px] font-black uppercase text-teal-400">Sensory Grounding</span>
                        <div className="text-[10px] font-black text-slate-300">Fidget Pebble</div>
                      </div>

                      <div
                        onClick={handlePebbleTap}
                        className="relative w-28 h-28 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                      >
                        {pebbleRipples.map((rId) => (
                          <div
                            key={rId}
                            className="absolute w-20 h-20 rounded-full border border-teal-400/60 animate-ping pointer-events-none"
                          />
                        ))}

                        <div className="w-20 h-20 rounded-full bg-linear-to-br from-teal-500/80 via-emerald-600/70 to-indigo-800/80 border-2 border-teal-300 shadow-[0_0_20px_rgba(45,212,191,0.4)] flex flex-col items-center justify-center text-center p-2">
                          <span className="text-xl animate-pulse">🪨</span>
                          <span className="text-[8px] font-black uppercase tracking-wider text-teal-100 mt-0.5">
                            Tap to Calm
                          </span>
                        </div>
                      </div>

                      <div className="text-center text-[9px] text-slate-400 font-medium">
                        Touches: <span className="font-bold text-teal-300">{pebbleTouches}</span> • Tactile clicks active
                      </div>
                    </div>
                  )}

                  {/* CONCEPT 8: ENVIRONMENTAL DECIBEL NOISE GUARD */}
                  {activeConcept === 'sensory_noise' && (
                    <div className="w-full max-w-[240px] h-full flex flex-col items-center justify-between py-1 mx-auto">
                      <div className="text-center">
                        <span className="text-[8px] font-black uppercase text-amber-400">Noise Meter Guard</span>
                        <div className="text-[10px] font-black text-slate-300">Sound Environment</div>
                      </div>

                      <div className="relative w-24 h-24 flex flex-col items-center justify-center">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="40" className="stroke-slate-800" strokeWidth="8" fill="none" />
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            className={`transition-all duration-700 ${
                              simulatedDb > 80
                                ? 'stroke-rose-500'
                                : simulatedDb > 65
                                ? 'stroke-amber-400'
                                : 'stroke-emerald-400'
                            }`}
                            strokeWidth="8"
                            strokeDasharray={251}
                            strokeDashoffset={251 - (251 * Math.min(100, simulatedDb)) / 100}
                            strokeLinecap="round"
                            fill="none"
                          />
                        </svg>

                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-xl font-black font-mono text-white">{simulatedDb}</span>
                          <span className="text-[8px] font-black text-slate-400 uppercase">dB SPL</span>
                        </div>
                      </div>

                      <div
                        className={`w-[200px] py-1 px-2 rounded-full text-center text-[9px] font-black flex items-center justify-center gap-1.5 ${
                          simulatedDb > 80
                            ? 'bg-rose-950/90 border border-rose-500 text-rose-200 animate-pulse'
                            : simulatedDb > 65
                            ? 'bg-amber-950/90 border border-amber-500 text-amber-200'
                            : 'bg-emerald-950/90 border border-emerald-500 text-emerald-200'
                        }`}
                      >
                        {simulatedDb > 80 ? (
                          <>
                            <Headphones className="w-3 h-3 text-rose-300" />
                            <span>Loud! Put on Headphones</span>
                          </>
                        ) : simulatedDb > 65 ? (
                          <>
                            <Volume2 className="w-3 h-3 text-amber-300" />
                            <span>Busy Environment</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3 h-3 text-emerald-300" />
                            <span>Peaceful & Quiet</span>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Carousel Swipe Arrow */}
        {viewMode === 'carousel' && (
          <button
            onClick={nextTab}
            title="Next Watch Tab"
            className="absolute -right-12 z-30 w-10 h-10 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 text-slate-300 hover:text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Helper Footer */}
      <div className="mt-4 text-center text-xs text-slate-500">
        {viewMode === 'carousel'
          ? 'Use left/right arrows, bottom dots, or the Digital Crown to swipe between Communicator, Routine, Sensory, and Safety.'
          : 'Click any of the 8 concepts above to test how they function on Wear OS & Apple Watch.'}
      </div>
    </div>
  );
}

export default UniversalWristView;
