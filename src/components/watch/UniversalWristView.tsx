/**
 * Universal Smartwatch Companion View
 * Designed for all smartwatches: Wear OS (Galaxy Watch, Pixel Watch), Apple Watch (watchOS),
 * and standalone wrist browsers / micro-PWAs.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  WatchSyncPayload,
  WatchAacTile,
  WatchActiveRoutine,
  WatchSensoryPreset,
  BreathingPattern,
  SENSORY_PATTERNS,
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
  Droplet,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Heart,
  Volume2,
  VolumeX,
  RotateCcw,
  Smartphone,
  Eye,
  Sliders,
} from 'lucide-react';

type WatchTab = 'aac' | 'routine' | 'sensory';
type WatchDeviceFrame = 'circular' | 'squircle' | 'fullscreen';

export function UniversalWristView() {
  const [syncState, setSyncState] = useState<WatchSyncPayload>(getWatchSyncState);
  const [activeTab, setActiveTab] = useState<WatchTab>('aac');
  const [deviceFrame, setDeviceFrame] = useState<WatchDeviceFrame>('circular');
  const [spokenToast, setSpokenToast] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [isSensoryDimmed, setIsSensoryDimmed] = useState<boolean>(false);

  // Sensory Breathing State
  const [breathingPhase, setBreathingPhase] = useState<'inhale' | 'hold' | 'exhale' | 'pause'>('inhale');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(4);
  const sensoryTimerRef = useRef<number | null>(null);

  // Routine countdown ticker
  const [secondsRemaining, setSecondsRemaining] = useState<number>(
    syncState.activeRoutine?.secondsLeft ?? 180
  );

  // Subscribe to real-time sync updates
  useEffect(() => {
    return subscribeToWatchSync((updated) => {
      setSyncState(updated);
      if (updated.activeRoutine) {
        setSecondsRemaining(updated.activeRoutine.secondsLeft);
      }
    });
  }, []);

  // Update real-time watch clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateClock();
    const interval = window.setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Active Routine timer countdown
  useEffect(() => {
    if (!syncState.activeRoutine || !syncState.activeRoutine.isRunning || syncState.activeRoutine.isPaused) {
      return;
    }

    const interval = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          triggerWatchFeedback('routine_done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [syncState.activeRoutine]);

  // Sensory Breathing cycle engine
  useEffect(() => {
    if (activeTab !== 'sensory') {
      if (sensoryTimerRef.current) clearInterval(sensoryTimerRef.current);
      return;
    }

    const preset = syncState.sensoryPreset || SENSORY_PATTERNS.box;
    let currentPhase: 'inhale' | 'hold' | 'exhale' | 'pause' = 'inhale';
    let timeLeft = preset.inhaleSeconds;

    setBreathingPhase('inhale');
    setPhaseSecondsLeft(preset.inhaleSeconds);
    triggerWatchFeedback('breathe_inhale');

    sensoryTimerRef.current = window.setInterval(() => {
      timeLeft -= 1;
      if (timeLeft <= 0) {
        if (currentPhase === 'inhale') {
          if (preset.holdSeconds > 0) {
            currentPhase = 'hold';
            timeLeft = preset.holdSeconds;
            triggerWatchFeedback('breathe_hold');
          } else {
            currentPhase = 'exhale';
            timeLeft = preset.exhaleSeconds;
            triggerWatchFeedback('breathe_exhale');
          }
        } else if (currentPhase === 'hold') {
          currentPhase = 'exhale';
          timeLeft = preset.exhaleSeconds;
          triggerWatchFeedback('breathe_exhale');
        } else if (currentPhase === 'exhale') {
          if (preset.holdAfterExhaleSeconds > 0) {
            currentPhase = 'pause';
            timeLeft = preset.holdAfterExhaleSeconds;
            triggerWatchFeedback('breathe_hold');
          } else {
            currentPhase = 'inhale';
            timeLeft = preset.inhaleSeconds;
            triggerWatchFeedback('breathe_inhale');
          }
        } else if (currentPhase === 'pause') {
          currentPhase = 'inhale';
          timeLeft = preset.inhaleSeconds;
          triggerWatchFeedback('breathe_inhale');
        }
        setBreathingPhase(currentPhase);
      }
      setPhaseSecondsLeft(Math.max(1, timeLeft));
    }, 1000);

    return () => {
      if (sensoryTimerRef.current) clearInterval(sensoryTimerRef.current);
    };
  }, [activeTab, syncState.sensoryPreset]);

  // Handle AAC tile vocalization & tactile feedback
  const handleAacTap = useCallback(async (tile: WatchAacTile) => {
    await triggerWatchFeedback('aac_tap');
    setSpokenToast(tile.spokenText || tile.label);

    speakText(tile.spokenText || tile.label).catch(() => {});

    await sendWatchAction({
      type: 'SPEAK_AAC',
      payload: { id: tile.id, text: tile.spokenText || tile.label },
      timestamp: Date.now(),
    });

    setTimeout(() => {
      setSpokenToast(null);
    }, 1500);
  }, []);

  // Handle Routine Step Completion
  const handleCompleteStep = useCallback(async () => {
    await triggerWatchFeedback('routine_done');
    await sendWatchAction({
      type: 'COMPLETE_ROUTINE_STEP',
      payload: {
        routineId: syncState.activeRoutine?.routineId,
        stepIndex: syncState.activeRoutine?.stepIndex,
      },
      timestamp: Date.now(),
    });
  }, [syncState.activeRoutine]);

  // Handle Routine Play / Pause Toggle
  const handleTogglePlay = useCallback(async () => {
    await triggerWatchFeedback('mode_switch');
    await sendWatchAction({
      type: 'TOGGLE_ROUTINE_PLAY',
      timestamp: Date.now(),
    });
  }, []);

  // Handle Step Navigation
  const handleNextStep = useCallback(async () => {
    await triggerWatchFeedback('mode_switch');
    await sendWatchAction({
      type: 'NEXT_ROUTINE_STEP',
      timestamp: Date.now(),
    });
  }, []);

  const handlePrevStep = useCallback(async () => {
    await triggerWatchFeedback('mode_switch');
    await sendWatchAction({
      type: 'PREV_ROUTINE_STEP',
      timestamp: Date.now(),
    });
  }, []);

  // Cycle Sensory pattern
  const handleCyclePattern = useCallback(async () => {
    await triggerWatchFeedback('mode_switch');
    const patterns: BreathingPattern[] = ['box', 'calm-pulse', '4-7-8'];
    const current = syncState.sensoryPreset.pattern;
    const nextIdx = (patterns.indexOf(current) + 1) % patterns.length;
    const nextPattern = patterns[nextIdx];

    await sendWatchAction({
      type: 'SET_SENSORY_PATTERN',
      payload: { pattern: nextPattern },
      timestamp: Date.now(),
    });
  }, [syncState.sensoryPreset]);

  const activeRoutine = syncState.activeRoutine;
  const routineProgressPercent = activeRoutine
    ? Math.max(
        0,
        Math.min(
          100,
          ((activeRoutine.durationSeconds - secondsRemaining) /
            activeRoutine.durationSeconds) *
            100
        )
      )
    : 100;

  const formatMinutesSeconds = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-3 select-none font-sans">
      {/* Device Frame Selector & Status Bar (Preview Controls) */}
      <div className="w-full max-w-md flex items-center justify-between px-3 py-2 text-xs text-slate-400 border-b border-slate-800 mb-4">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-semibold tracking-wide text-slate-300">
            Smartwatch Companion
          </span>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-full p-1">
          <button
            onClick={() => setDeviceFrame('circular')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
              deviceFrame === 'circular'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Wear OS / Pixel Watch / Galaxy Watch"
          >
            Wear OS (Round)
          </button>
          <button
            onClick={() => setDeviceFrame('squircle')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
              deviceFrame === 'squircle'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Apple Watch (watchOS)"
          >
            Apple Watch
          </button>
          <button
            onClick={() => setDeviceFrame('fullscreen')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
              deviceFrame === 'fullscreen'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Full Screen Wrist Browser"
          >
            Direct Wrist
          </button>
        </div>
      </div>

      {/* Watch Outer Shell Container */}
      <div
        className={`relative flex flex-col items-center justify-center transition-all duration-300 ${
          deviceFrame === 'circular'
            ? 'w-[380px] h-[380px] rounded-full border-[10px] border-slate-800 ring-4 ring-slate-900 shadow-2xl bg-black p-4'
            : deviceFrame === 'squircle'
            ? 'w-[370px] h-[450px] rounded-[48px] border-[12px] border-slate-800 ring-4 ring-slate-900 shadow-2xl bg-black p-4'
            : 'w-full max-w-[420px] aspect-square rounded-3xl border border-slate-800 bg-black p-4'
        }`}
      >
        {/* Physical Digital Crown Simulation on Right for Squircle */}
        {deviceFrame === 'squircle' && (
          <div className="absolute -right-5 top-20 w-3 h-14 bg-slate-700 rounded-r-md border border-slate-600 shadow-md" />
        )}

        {/* Watch Top Header: Clock & Quick Mode Badges */}
        <div className="w-full flex items-center justify-between px-6 pt-1 text-[11px] text-slate-400 z-20">
          <span className="font-mono font-bold tracking-wider text-slate-200">
            {currentTime}
          </span>

          {/* Tab Selector Buttons */}
          <div className="flex items-center gap-1 bg-slate-900/90 rounded-full p-0.5 border border-slate-800">
            <button
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setActiveTab('aac');
              }}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                activeTab === 'aac'
                  ? 'bg-emerald-500 text-slate-950 font-black shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              AAC
            </button>
            <button
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setActiveTab('routine');
              }}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                activeTab === 'routine'
                  ? 'bg-blue-500 text-white font-black shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Task
            </button>
            <button
              onClick={() => {
                triggerWatchFeedback('mode_switch');
                setActiveTab('sensory');
              }}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                activeTab === 'sensory'
                  ? 'bg-purple-500 text-white font-black shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Calm
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden pt-1 pb-2">
          {/* Spoken Speech Toast Feedback */}
          {spokenToast && (
            <div className="absolute inset-0 bg-slate-950/95 z-30 flex flex-col items-center justify-center p-4 text-center animate-fade-in">
              <span className="text-4xl mb-2 animate-bounce">🗣️</span>
              <p className="text-xl font-black text-amber-300 leading-tight">
                "{spokenToast}"
              </p>
              <span className="text-[10px] text-slate-400 mt-2 uppercase tracking-widest font-semibold">
                Spoken Aloud
              </span>
            </div>
          )}

          {/* TAB 1: WRIST AAC (4 High-Contrast Quadrants) */}
          {activeTab === 'aac' && (
            <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-2 p-2">
              {syncState.aacTiles.map((tile) => {
                const getTileStyle = (id: string) => {
                  switch (id) {
                    case 'yes':
                      return 'bg-emerald-700/80 hover:bg-emerald-600 active:bg-emerald-500 border-emerald-400/50 text-emerald-50';
                    case 'no':
                      return 'bg-rose-700/80 hover:bg-rose-600 active:bg-rose-500 border-rose-400/50 text-rose-50';
                    case 'help':
                      return 'bg-amber-600/80 hover:bg-amber-500 active:bg-amber-400 border-amber-300/50 text-amber-50';
                    case 'water':
                      return 'bg-sky-600/80 hover:bg-sky-500 active:bg-sky-400 border-sky-300/50 text-sky-50';
                    default:
                      return 'bg-slate-800 hover:bg-slate-700 active:bg-slate-600 border-slate-600 text-slate-100';
                  }
                };

                return (
                  <button
                    key={tile.id}
                    onClick={() => handleAacTap(tile)}
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 active:scale-95 transition-transform shadow-lg ${getTileStyle(
                      tile.id
                    )}`}
                  >
                    <span className="text-3xl leading-none mb-1">{tile.emoji}</span>
                    <span className="text-base font-black tracking-wide uppercase">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* TAB 2: ACTIVE ROUTINE & VISUAL TIMER PACER */}
          {activeTab === 'routine' && (
            <div className="w-full h-full flex flex-col items-center justify-between p-2">
              {activeRoutine ? (
                <>
                  {/* Step Banner */}
                  <div className="text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                      Step {activeRoutine.stepIndex + 1} of {activeRoutine.totalSteps}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-100 truncate max-w-[200px]">
                      {activeRoutine.currentStepTitle}
                    </h3>
                  </div>

                  {/* Circular Visual Timer Ring */}
                  <div className="relative w-32 h-32 flex items-center justify-center my-1">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      {/* Background Track */}
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        className="stroke-slate-800"
                        strokeWidth="8"
                        fill="none"
                      />
                      {/* Animated Progress Arc */}
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        className="stroke-blue-500 transition-all duration-1000 ease-linear"
                        strokeWidth="8"
                        strokeDasharray={264}
                        strokeDashoffset={264 - (264 * routineProgressPercent) / 100}
                        strokeLinecap="round"
                        fill="none"
                      />
                    </svg>

                    {/* Timer Center Content */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-2xl leading-none mb-0.5">
                        {activeRoutine.currentStepEmoji}
                      </span>
                      <span className="text-xl font-black font-mono tracking-tight text-white">
                        {formatMinutesSeconds(secondsRemaining)}
                      </span>
                    </div>
                  </div>

                  {/* 1-Tap Done Button */}
                  <button
                    onClick={handleCompleteStep}
                    className="w-full max-w-[220px] py-2 px-3 rounded-full bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-300 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg flex items-center justify-center gap-1.5 transition-transform active:scale-95"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    Done
                  </button>

                  {/* Secondary Play / Step Controls */}
                  <div className="flex items-center gap-4 text-slate-400 pt-1">
                    <button
                      onClick={handlePrevStep}
                      disabled={activeRoutine.stepIndex <= 0}
                      className="p-1 hover:text-white disabled:opacity-30"
                      title="Previous Step"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleTogglePlay}
                      className="p-1 hover:text-white"
                      title={activeRoutine.isRunning ? 'Pause Timer' : 'Resume Timer'}
                    >
                      {activeRoutine.isRunning ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={handleNextStep}
                      disabled={
                        activeRoutine.stepIndex >= activeRoutine.totalSteps - 1
                      }
                      className="p-1 hover:text-white disabled:opacity-30"
                      title="Next Step"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-3">
                  <span className="text-4xl mb-2">🎉</span>
                  <h4 className="text-base font-black text-emerald-400">
                    All Done!
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Great job completing your routine.
                  </p>
                  <button
                    onClick={async () => {
                      await updateWatchSyncState({
                        activeRoutine: {
                          routineId: 'routine-reset',
                          routineTitle: 'Daily Routine',
                          stepIndex: 0,
                          totalSteps: 4,
                          currentStepTitle: 'Brush Teeth',
                          currentStepEmoji: '🪥',
                          durationSeconds: 180,
                          secondsLeft: 180,
                          targetEndTime: Date.now() + 180 * 1000,
                          isRunning: true,
                          isPaused: false,
                        },
                      });
                    }}
                    className="mt-3 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restart
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SENSORY SOS & TACTILE BREATHING PACER */}
          {activeTab === 'sensory' && (
            <div
              className={`w-full h-full flex flex-col items-center justify-between p-2 rounded-2xl transition-colors duration-500 ${
                isSensoryDimmed ? 'bg-black text-slate-600' : ''
              }`}
            >
              {/* Pattern Header */}
              <div className="flex items-center justify-between w-full px-2">
                <button
                  onClick={handleCyclePattern}
                  className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded-full border border-purple-800/50 hover:bg-purple-900"
                >
                  <Sliders className="w-3 h-3" />
                  {syncState.sensoryPreset.name}
                </button>

                <button
                  onClick={() => setIsSensoryDimmed(!isSensoryDimmed)}
                  className={`p-1 rounded-full text-xs ${
                    isSensoryDimmed
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Emergency Screen Dim"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Pulsing Breathing Circle */}
              <div className="relative w-36 h-36 flex items-center justify-center my-1">
                {/* Expanding Halo */}
                <div
                  className={`absolute rounded-full transition-all ease-in-out ${
                    breathingPhase === 'inhale'
                      ? 'w-32 h-32 bg-purple-600/40 border-2 border-purple-400 animate-pulse'
                      : breathingPhase === 'hold'
                      ? 'w-32 h-32 bg-indigo-600/50 border-2 border-indigo-300'
                      : breathingPhase === 'exhale'
                      ? 'w-20 h-20 bg-purple-900/60 border border-purple-500'
                      : 'w-20 h-20 bg-slate-900 border border-slate-700'
                  }`}
                  style={{
                    transitionDuration: `${
                      breathingPhase === 'inhale'
                        ? syncState.sensoryPreset.inhaleSeconds
                        : breathingPhase === 'exhale'
                        ? syncState.sensoryPreset.exhaleSeconds
                        : syncState.sensoryPreset.holdSeconds
                    }s`,
                  }}
                />

                {/* Center Phase Label & Second Counter */}
                <div className="relative z-10 flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-black uppercase tracking-widest text-purple-200">
                    {breathingPhase === 'inhale'
                      ? 'Breathe In'
                      : breathingPhase === 'hold'
                      ? 'Hold'
                      : breathingPhase === 'exhale'
                      ? 'Breathe Out'
                      : 'Rest'}
                  </span>
                  <span className="text-3xl font-black font-mono text-white mt-0.5">
                    {phaseSecondsLeft}
                  </span>
                  <span className="text-[9px] text-purple-300 uppercase tracking-wider font-semibold">
                    Wrist Haptics Active
                  </span>
                </div>
              </div>

              {/* SOS Sound Toggle */}
              <button
                onClick={async () => {
                  await triggerWatchFeedback('sos_trigger');
                  speakText('I am feeling overwhelmed. I need a calm quiet break.').catch(
                    () => {}
                  );
                }}
                className="w-full max-w-[200px] py-1.5 px-3 rounded-full bg-rose-600 hover:bg-rose-500 active:bg-rose-400 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-1.5 transition-transform active:scale-95"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Alert Caregiver
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Helper Footer Link */}
      <div className="mt-4 text-center text-xs text-slate-500">
        Compatible with Wear OS 3/4/5 (Galaxy Watch, Pixel Watch), Apple Watch (watchOS 9/10/11), and wrist browsers.
      </div>
    </div>
  );
}

export default UniversalWristView;
