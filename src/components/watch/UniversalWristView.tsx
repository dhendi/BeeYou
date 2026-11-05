/**
 * Universal Smartwatch Companion View & Interactive Concept Showcase
 * Allows previewing, interacting with, and selecting from 8 dedicated smartwatch feature designs:
 * 1. 4-Quadrant AAC Grid (Everyday / School / Needs Palettes)
 * 2. High-Target 2-Tile Motor Stack (Maximum Accessibility)
 * 3. Routine Visual Progress Arc & Countdown
 * 4. Wrist "First-Then" Visual Board
 * 5. Micro-Step Task Checklist (e.g., Pack Backpack)
 * 6. 3-Zone Emotional Mood Thermometer
 * 7. Tactile Digital Fidget Pebble
 * 8. Environmental Sound & Decibel Guard
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  WatchSyncPayload,
  WatchAacTile,
  getWatchSyncState,
  subscribeToWatchSync,
  sendWatchAction,
  updateWatchSyncState,
} from '../../services/smartwatchSyncService';
import { triggerWatchFeedback } from '../../utils/watchHaptics';
import { speakText } from '../../utils/audio';
import {
  Check,
  X,
  AlertTriangle,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Sliders,
  Volume2,
  Headphones,
  ArrowDown,
  Layers,
  Smile,
  Meh,
  Frown,
  Activity,
  CheckSquare,
  Square,
} from 'lucide-react';

export type WatchConceptId =
  | 'aac_4tile'
  | 'aac_2tile'
  | 'routine_ring'
  | 'routine_first_then'
  | 'routine_checklist'
  | 'sensory_mood'
  | 'sensory_pebble'
  | 'sensory_noise';

type WatchDeviceFrame = 'circular' | 'squircle' | 'fullscreen';
type AacPalette = 'everyday' | 'school' | 'needs';

interface ChecklistItem {
  id: string;
  title: string;
  emoji: string;
  done: boolean;
}

export function UniversalWristView() {
  const [syncState, setSyncState] = useState<WatchSyncPayload>(getWatchSyncState);
  const [activeConcept, setActiveConcept] = useState<WatchConceptId>('aac_4tile');
  const [deviceFrame, setDeviceFrame] = useState<WatchDeviceFrame>('circular');
  const [spokenToast, setSpokenToast] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');

  // AAC Palettes State
  const [currentPalette, setCurrentPalette] = useState<AacPalette>('everyday');

  // Routine Ring State
  const [secondsRemaining, setSecondsRemaining] = useState<number>(165);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(true);

  // First-Then State
  const [isFirstDone, setIsFirstDone] = useState<boolean>(false);

  // Micro-Checklist State
  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: '1', title: 'Math Notebook', emoji: '📚', done: true },
    { id: '2', title: 'Healthy Snack', emoji: '🥪', done: false },
    { id: '3', title: 'Water Bottle', emoji: '💧', done: false },
  ]);

  // Fidget Pebble State
  const [pebbleRipples, setPebbleRipples] = useState<number[]>([]);
  const [pebbleTouches, setPebbleTouches] = useState<number>(0);

  // Mood Thermometer Selection
  const [selectedMood, setSelectedMood] = useState<'green' | 'yellow' | 'red' | null>(null);

  // Noise Meter Simulation
  const [simulatedDb, setSimulatedDb] = useState<number>(68);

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

  // Noise meter gentle random oscillation
  useEffect(() => {
    if (activeConcept !== 'sensory_noise') return;
    const interval = window.setInterval(() => {
      setSimulatedDb((prev) => {
        const delta = (Math.random() - 0.48) * 8;
        return Math.min(92, Math.max(48, Math.round(prev + delta)));
      });
    }, 1200);
    return () => clearInterval(interval);
  }, [activeConcept]);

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
    setTimeout(() => setSpokenToast(null), 1400);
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-3 select-none font-sans">
      {/* Top Controller Header */}
      <div className="w-full max-w-4xl flex flex-col md:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-900 border border-slate-800 rounded-2xl mb-4 shadow-xl">
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <div>
            <h1 className="text-sm font-black uppercase tracking-wider text-white">
              Smartwatch Design & Feature Gallery
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Interact with all 8 concept designs live on the watch to pick your favorites.
            </p>
          </div>
        </div>

        {/* Device Frame Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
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
            Wear OS (Galaxy / Pixel)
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
            Apple Watch (Series/Ultra)
          </button>
        </div>
      </div>

      {/* Feature Selector Pills Bar */}
      <div className="w-full max-w-4xl flex items-center gap-2 overflow-x-auto pb-3 mb-4 scrollbar-thin">
        {conceptsList.map((concept) => (
          <button
            key={concept.id}
            onClick={() => {
              triggerWatchFeedback('mode_switch');
              setActiveConcept(concept.id);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all border ${
              activeConcept === concept.id
                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md scale-102'
                : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {concept.label}
          </button>
        ))}
      </div>

      {/* Active Concept Info Card */}
      {(() => {
        const info = conceptsList.find((c) => c.id === activeConcept);
        return (
          <div className="w-full max-w-md text-center mb-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-700/50">
              {info?.category} Concept
            </span>
            <p className="text-xs text-slate-300 mt-1 font-semibold">{info?.description}</p>
          </div>
        );
      })()}

      {/* Main Watch Frame Mockup */}
      <div
        className={`relative flex items-center justify-center transition-all duration-300 my-auto ${
          deviceFrame === 'circular'
            ? 'w-[390px] h-[390px] rounded-full bg-slate-900 border-[14px] border-slate-800 ring-4 ring-slate-950 shadow-2xl p-0 overflow-hidden'
            : 'w-[370px] h-[450px] rounded-[52px] bg-slate-900 border-[14px] border-slate-800 ring-4 ring-slate-950 shadow-2xl p-0 overflow-hidden'
        }`}
      >
        {/* Apple Watch Digital Crown Simulation */}
        {deviceFrame === 'squircle' && (
          <div className="absolute -right-5 top-24 w-3.5 h-14 bg-slate-700 rounded-r-md border border-slate-600 shadow-md pointer-events-none" />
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
          <div className="w-full flex items-center justify-between px-4 pt-0 text-[11px] text-slate-400 z-20 shrink-0">
            <span className="font-mono font-bold tracking-wider text-slate-200">
              {currentTime}
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Synced to Phone" />
          </div>

          {/* Watch Display Viewport */}
          <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden py-1">
            {/* Spoken Speech Toast */}
            {spokenToast && (
              <div className="absolute inset-0 bg-slate-950/95 z-40 flex flex-col items-center justify-center p-4 text-center animate-fade-in">
                <span className="text-3xl mb-1 animate-bounce">🗣️</span>
                <p className="text-base font-black text-amber-300 leading-tight max-w-[220px]">
                  "{spokenToast}"
                </p>
                <span className="text-[8px] text-slate-400 mt-1 uppercase tracking-widest font-bold">
                  Spoken Aloud & Synced
                </span>
              </div>
            )}

            {/* CONCEPT 1: 4-TILE MULTI-PALETTE AAC */}
            {activeConcept === 'aac_4tile' && (
              <div className="w-full h-full flex flex-col items-center justify-between py-0.5">
                {/* Palette Switcher Bar */}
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

                {/* 4 Quadrant Grid (Contoured quadrant corners for round & squircle screens) */}
                <div className="w-full max-w-[260px] h-[220px] grid grid-cols-2 grid-rows-2 gap-2 p-1 mx-auto my-auto">
                  {palettesData[currentPalette].map((tile, idx) => {
                    const cornerStyles = [
                      'rounded-tl-[28px] rounded-tr-xl rounded-bl-xl rounded-br-md', // top-left
                      'rounded-tr-[28px] rounded-tl-xl rounded-br-xl rounded-bl-md', // top-right
                      'rounded-bl-[28px] rounded-br-xl rounded-tl-xl rounded-tr-md', // bottom-left
                      'rounded-br-[28px] rounded-bl-xl rounded-tr-xl rounded-tl-md', // bottom-right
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
                  <span className="text-xl font-black tracking-wider uppercase text-white">
                    YES
                  </span>
                </button>
                <button
                  onClick={() => handleVocalize('No, I do not want that', '✗')}
                  className="w-full h-[95px] bg-rose-600 hover:bg-rose-500 active:bg-rose-400 border-2 border-rose-300 rounded-full flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-xl my-1"
                >
                  <span className="text-3xl leading-none">✗</span>
                  <span className="text-xl font-black tracking-wider uppercase text-white">
                    NO
                  </span>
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
                  <h3 className="text-xs font-black text-white truncate max-w-[160px]">
                    Brush Teeth
                  </h3>
                </div>

                {/* Dynamic Sand Timer Arc */}
                <div className="relative w-24 h-24 flex items-center justify-center my-0.5">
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
                  <button
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    className="hover:text-white"
                  >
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

                {/* FIRST Card (Safely contoured inside circle) */}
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
                      <span className="text-[8px] font-black uppercase text-blue-300">
                        FIRST
                      </span>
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

                {/* THEN Card (Safely contoured inside circle) */}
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
                      <span className="text-[8px] font-black uppercase text-purple-300">
                        THEN
                      </span>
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
                  <span className="text-[8px] font-black uppercase text-amber-400">
                    Task Breakdown
                  </span>
                  <h4 className="text-[11px] font-black text-white">🎒 Pack Backpack</h4>
                </div>

                <div className="space-y-1 my-auto">
                  {checklist.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        triggerWatchFeedback('routine_done');
                        setChecklist((prev) =>
                          prev.map((c) =>
                            c.id === item.id ? { ...c, done: !c.done } : c
                          )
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

                {/* Contoured Pill Widths (210px -> 240px -> 210px) that naturally curve with circular bezel */}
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
                  <span className="text-[8px] font-black uppercase text-teal-400">
                    Sensory Grounding
                  </span>
                  <div className="text-[10px] font-black text-slate-300">Fidget Pebble</div>
                </div>

                {/* Interactive Glowing Pebble */}
                <div
                  onClick={handlePebbleTap}
                  className="relative w-28 h-28 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  {/* Concentric expanding ripples on tap */}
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
                  <span className="text-[8px] font-black uppercase text-amber-400">
                    Noise Meter Guard
                  </span>
                  <div className="text-[10px] font-black text-slate-300">Sound Environment</div>
                </div>

                {/* Decibel Dial Gauge */}
                <div className="relative w-24 h-24 flex flex-col items-center justify-center">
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
                    <span className="text-xl font-black font-mono text-white">
                      {simulatedDb}
                    </span>
                    <span className="text-[8px] font-black text-slate-400 uppercase">
                      dB SPL
                    </span>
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
          </div>
        </div>
      </div>

      {/* Helper Footer */}
      <div className="mt-4 text-center text-xs text-slate-500">
        Click any of the 8 concepts above to test how they function on Wear OS & Apple Watch.
      </div>
    </div>
  );
}

export default UniversalWristView;
