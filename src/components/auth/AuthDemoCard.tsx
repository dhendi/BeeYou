import React from 'react';
import { RefreshCw } from 'lucide-react';

interface AuthDemoCardProps {
  onLaunchDemo: (role: 'child' | 'caregiver') => void;
  loading: boolean;
}

export const AuthDemoCard: React.FC<AuthDemoCardProps> = ({
  onLaunchDemo,
  loading,
}) => {
  return (
    <div className="space-y-4 animate-in fade-in">
      <div className="p-4 rounded-3xl bg-gradient-to-br from-amber-50 via-amber-100/50 to-indigo-50 dark:bg-slate-800 border-2 border-amber-300 dark:border-slate-700 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 shadow-2xs">
              <span>Ready-to-Test Demo</span>
              <span className="hidden sm:inline"> Account</span>
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-amber-300 dark:border-slate-700 text-xs font-mono font-bold text-amber-950 dark:text-amber-200 whitespace-nowrap shrink-0 shadow-2xs">
            <span className="text-[10px] font-sans uppercase font-black text-amber-800 dark:text-amber-400">Sync Code:</span>
            <span>BEE-DEMO</span>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white">
            Test Live Connectivity Instantly
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed font-medium">
            Test real-time routines, visual schedules, AAC speech buttons, and instant alerts with our preconfigured testing playground.
          </p>
        </div>

        {/* Pre-filled Account Card */}
        <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-slate-700 grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Demo Email</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">demo@beeyou.app</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Demo Password</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">beeyou2026</span>
          </div>
        </div>

        {/* 2 Big Launch Buttons */}
        <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onLaunchDemo('child')}
            disabled={loading}
            className="p-4 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-left shadow-md transition cursor-pointer flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs bg-amber-600/60 px-2.5 py-1 rounded-full text-amber-100 font-bold">
                Tablet Mode
              </span>
            </div>
            <div>
              <h4 className="text-base font-black tracking-tight">
                Launch Demo as Child
              </h4>
              <p className="text-xs text-amber-100 mt-0.5 font-normal leading-snug">
                Opens visual routines, AAC symbol talker &amp; SOS button linked to Caregiver.
              </p>
            </div>
            <div className="text-xs font-bold text-amber-950">
              <span>Open Child View</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onLaunchDemo('caregiver')}
            disabled={loading}
            className="p-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-left shadow-md transition cursor-pointer flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs bg-indigo-700/60 px-2.5 py-1 rounded-full text-indigo-100 font-bold">
                Caregiver Hub
              </span>
            </div>
            <div>
              <h4 className="text-base font-black tracking-tight">
                Launch Demo as Caregiver
              </h4>
              <p className="text-xs text-indigo-100 mt-0.5 font-normal leading-snug">
                Opens Live Command Hub to send 1-tap nudges &amp; receive child alerts.
              </p>
            </div>
            <div className="text-xs font-bold text-indigo-200">
              <span>Open Caregiver Hub</span>
            </div>
          </button>
        </div>

        <p className="text-[11px] text-slate-500 text-center">
          <strong>Tip:</strong> Open BeeYou in a second window or phone and launch both to watch them sync live in real-time!
        </p>
      </div>
    </div>
  );
};
