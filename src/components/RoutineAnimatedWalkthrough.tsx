import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Check,
  Plus,
  Clock,
  Calendar,
  ArrowRight,
  MousePointer2,
  CheckCircle2,
  ListPlus,
  SlidersHorizontal
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { RoutineStickerIcon, BeeMascotSticker } from './icons/JournalStickers';

interface RoutineAnimatedWalkthroughProps {
  onStartCreating: () => void;
  onExploreTemplates?: () => void;
}

type SceneId = 1 | 2 | 3;

export const RoutineAnimatedWalkthrough: React.FC<RoutineAnimatedWalkthroughProps> = ({
  onStartCreating,
  onExploreTemplates,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [progressSec, setProgressSec] = useState<number>(0);
  const totalDurationSec = 15;

  // Scene 1: 0 - 5s (Tap + New)
  // Scene 2: 5 - 10s (Name & Steps)
  // Scene 3: 10 - 15s (Days & Save)
  const currentScene: SceneId = progressSec < 5 ? 1 : progressSec < 10 ? 2 : 3;

  const intervalRef = useRef<any>(null);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setProgressSec((prev) => {
          if (prev >= totalDurationSec) {
            return 0; // loop smoothly
          }
          return parseFloat((prev + 0.1).toFixed(1));
        });
      }, 100);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying]);

  const jumpToScene = (scene: SceneId) => {
    if (scene === 1) setProgressSec(0);
    if (scene === 2) setProgressSec(5);
    if (scene === 3) setProgressSec(10);
    playChime('tap');
  };

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
    playChime('tap');
  };

  const handleRestart = () => {
    setProgressSec(0);
    setIsPlaying(true);
    playChime('tap');
  };

  return (
    <div className="bg-[#FAF6F0] dark:bg-slate-800/90 border-2 border-[#E8DEC9] dark:border-slate-700 rounded-3xl p-3 sm:p-5 flex flex-col gap-3.5 shadow-sm overflow-hidden">
      {/* Player Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E8DEC9] dark:border-slate-700/80 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300 text-[11px] font-black tracking-wide uppercase">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span>{t('15-Sec Interactive Guide')}</span>
          </div>
          <span className="text-xs font-bold text-stone-600 dark:text-stone-300 hidden sm:inline">
            {t('How to Create a Routine in 3 Simple Steps')}
          </span>
        </div>

        {/* Scene Navigation Tabs */}
        <div className="flex items-center gap-1">
          {([1, 2, 3] as SceneId[]).map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => jumpToScene(sc)}
              className={`px-2 py-0.5 rounded-lg text-[10px] sm:text-xs font-black transition-all cursor-pointer ${
                currentScene === sc
                  ? 'bg-amber-400 text-amber-950 shadow-xs'
                  : 'bg-white/70 dark:bg-slate-700/60 text-stone-600 dark:text-stone-400 hover:bg-white'
              }`}
            >
              {sc === 1 ? t('1. Tap ＋') : sc === 2 ? t('2. Add Steps') : t('3. Time & Save')}
            </button>
          ))}
        </div>
      </div>

      {/* Screen / Stage Window */}
      <div className="relative w-full aspect-[16/9] min-h-[220px] max-h-[300px] bg-[#FFFDF9] dark:bg-slate-900 rounded-2xl border-2 border-[#E0D5C1] dark:border-slate-800 shadow-inner overflow-hidden select-none flex flex-col justify-between p-3 sm:p-4">
        
        {/* SCENE 1: Tap ＋ New Routine */}
        {currentScene === 1 && (
          <div className="h-full flex flex-col justify-between animate-in fade-in duration-300">
            {/* Top Mock Header */}
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950 flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                </div>
                <div>
                  <div className="text-xs font-black text-stone-800 dark:text-stone-200">
                    {t('My Daily Schedule')}
                  </div>
                  <div className="text-[10px] text-stone-500">Today • 7:30 AM</div>
                </div>
              </div>

              {/* Pulsing "+ New Routine" Button Target */}
              <div
                className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 border-2 transition-all ${
                  progressSec >= 2.5
                    ? 'bg-amber-400 text-amber-950 border-amber-500 scale-95 shadow-md'
                    : 'bg-amber-300/80 text-amber-950 border-amber-400 ring-4 ring-amber-300/40 animate-bounce'
                }`}
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>{t('＋ New Routine')}</span>
              </div>
            </div>

            {/* Mock Schedule Body */}
            <div className="flex-1 flex items-center justify-center py-2">
              <div className="w-full max-w-xs p-3 rounded-xl border border-dashed border-stone-300 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-800/40 text-center space-y-1">
                <p className="text-xs font-bold text-stone-600 dark:text-stone-300">
                  {t('Your schedule starts clean & empty')}
                </p>
                <p className="text-[10px] text-stone-400">
                  {t('Tap "+ New" in the top corner to build your first one!')}
                </p>
              </div>
            </div>

            {/* Virtual Gliding Hand/Cursor */}
            <div
              className="absolute pointer-events-none transition-all duration-700 ease-out z-20"
              style={{
                top: progressSec < 2 ? '65%' : '14px',
                right: progressSec < 2 ? '45%' : '20px',
              }}
            >
              <div className="flex items-center gap-1 bg-stone-900 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow-lg animate-pulse">
                <MousePointer2 className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                <span>{t('Click here!')}</span>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 2: Name it & Add Steps */}
        {currentScene === 2 && (
          <div className="h-full flex flex-col justify-between animate-in fade-in duration-300">
            {/* Mock Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 pb-1.5">
              <div className="flex items-center gap-2">
                <RoutineStickerIcon emoji="sun" className="w-5 h-5 object-contain" />
                <div className="text-xs font-black text-amber-900 dark:text-amber-300">
                  {progressSec < 6.5 ? t('Title: ...') : t('Morning Adventure')}
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {t('Building steps')}
              </span>
            </div>

            {/* Steps Preview List */}
            <div className="space-y-1.5 my-auto">
              <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 animate-in slide-in-from-left duration-200">
                <div className="flex items-center gap-2 min-w-0">
                  <RoutineStickerIcon emoji="toothbrush" className="w-4 h-4 object-contain" />
                  <span className="text-xs font-bold text-stone-800 dark:text-stone-100">{t('Brush teeth for 2 min')}</span>
                </div>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-stone-200 dark:bg-slate-700 text-stone-700 dark:text-stone-300">
                  <span className="inline-flex items-center gap-1"><Clock className="w-2.5 h-2.5" /> 2 min</span>
                </span>
              </div>

              {progressSec >= 6.8 && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 animate-in slide-in-from-left duration-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <RoutineStickerIcon emoji="clothes" className="w-4 h-4 object-contain" />
                    <span className="text-xs font-bold text-stone-800 dark:text-stone-100">{t('Put on cozy clothes')}</span>
                  </div>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-stone-200 dark:bg-slate-700 text-stone-700 dark:text-stone-300">
                    <span className="inline-flex items-center gap-1"><Clock className="w-2.5 h-2.5" /> 3 min</span>
                  </span>
                </div>
              )}

              {progressSec >= 8.2 && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 animate-in slide-in-from-left duration-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <RoutineStickerIcon emoji="breakfast" className="w-4 h-4 object-contain" />
                    <span className="text-xs font-bold text-stone-800 dark:text-stone-100">{t('Eat healthy breakfast')}</span>
                  </div>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-stone-200 dark:bg-slate-700 text-stone-700 dark:text-stone-300">
                    <span className="inline-flex items-center gap-1"><Clock className="w-2.5 h-2.5" /> 15 min</span>
                  </span>
                </div>
              )}
            </div>

            {/* Virtual Click on ＋ Add Step */}
            <div className="flex items-center justify-end pt-1">
              <div
                className={`px-3 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 border transition-all ${
                  progressSec >= 8.0
                    ? 'bg-emerald-500 text-white border-emerald-600 scale-95'
                    : 'bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-slate-700'
                }`}
              >
                <Plus className="w-3 h-3 stroke-[3]" />
                <span>{t('＋ Add Step')}</span>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 3: Days, Reminder & Save */}
        {currentScene === 3 && (
          <div className="h-full flex flex-col justify-between animate-in fade-in duration-300">
            {/* Top Time and Days Selector Mock */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-black text-stone-800 dark:text-stone-200">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>{t('Reminder Time:')}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-200 dark:bg-amber-950/80 text-amber-950 dark:text-amber-300 font-black">
                    7:30 AM
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {['M', 'T', 'W', 'T', 'F'].map((day, i) => (
                    <span
                      key={i}
                      className="w-5 h-5 rounded-md bg-emerald-500 text-white font-black text-[10px] flex items-center justify-center shadow-xs"
                    >
                      {day}
                    </span>
                  ))}
                </div>
              </div>

              {/* Complete Result Card */}
              <div className="p-3 rounded-2xl bg-amber-100/90 dark:bg-slate-800 border-2 border-amber-300 dark:border-slate-700 flex items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-200 dark:bg-amber-950 flex items-center justify-center p-1">
                    <RoutineStickerIcon emoji="sun" className="w-6 h-6 object-contain" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-stone-900 dark:text-stone-100">
                      {t('Morning Adventure')}
                    </h4>
                    <p className="text-[10px] text-stone-600 dark:text-stone-400">
                      3 steps • 7:30 AM Mon–Fri
                    </p>
                  </div>
                </div>
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex items-center justify-between pt-1 border-t border-stone-200 dark:border-slate-800">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('Ready to use!')}</span>
              </span>
              <div className="px-4 py-1.5 rounded-xl bg-amber-400 text-amber-950 font-black text-xs border border-amber-500 flex items-center gap-1.5 shadow-xs">
                <span>{t('Save Routine')}</span>
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </div>
            </div>
          </div>
        )}

        {/* Bottom Captions Overlay */}
        <div className="mt-2 px-3 py-1.5 rounded-xl bg-stone-900/90 text-white text-xs font-bold flex items-center justify-between gap-2 backdrop-blur-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.2 rounded bg-amber-400 text-amber-950 text-[10px] font-black uppercase shrink-0">
              {currentScene === 1 ? t('Step 1') : currentScene === 2 ? t('Step 2') : t('Step 3')}
            </span>
            <span className="truncate">
              {currentScene === 1 && t('Tap "+ New Routine" on your schedule to start from scratch.')}
              {currentScene === 2 && t('Give it a fun title, pick an emoji, and add bite-sized steps.')}
              {currentScene === 3 && t('Set your reminder time & days. Save and your routine is live!')}
            </span>
          </div>

          <span className="text-[10px] font-mono opacity-80 shrink-0">
            {Math.floor(progressSec)}s / {totalDurationSec}s
          </span>
        </div>
      </div>

      {/* Scrubber Progress Bar & Media Controls */}
      <div className="space-y-2">
        <div className="w-full bg-stone-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-amber-500 h-full transition-all duration-100 ease-linear"
            style={{ width: `${(progressSec / totalDurationSec) * 100}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Play/Pause & Restart */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              className="p-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-stone-50 border border-[#E0D5C1] dark:border-slate-700 text-stone-700 dark:text-stone-300 font-bold text-xs flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-2xs"
              title={isPlaying ? t('Pause walkthrough') : t('Play walkthrough')}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="text-[11px]">{isPlaying ? t('Pause') : t('Play')}</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="p-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-stone-50 border border-[#E0D5C1] dark:border-slate-700 text-stone-700 dark:text-stone-300 font-bold text-xs flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-2xs"
              title={t('Replay from beginning')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="text-[11px]">{t('Replay')}</span>
            </button>
          </div>

          {/* Primary Action Button: "Build My Routine Now" */}
          <button
            type="button"
            onClick={onStartCreating}
            className="flex-1 sm:flex-initial px-5 py-2.5 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{t('Build My First Routine Now')}</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
};
