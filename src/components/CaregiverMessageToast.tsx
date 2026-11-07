import React, { useState, useEffect, useRef } from 'react';
import { Heart, Volume2, X, Send, Star, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';
import { sendCaregiverMessage, getPairingCode } from '../services/caregiverSync';

export const CaregiverMessageToast: React.FC = () => {
  const { 
    incomingCaregiverMessage, 
    dismissIncomingCaregiverMessage, 
    childProfile,
    speak 
  } = useApp();

  const [isHovered, setIsHovered] = useState(false);
  const [progressPct, setProgressPct] = useState(100);
  const autoDismissTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-dismiss countdown (6 seconds) with pause on hover
  useEffect(() => {
    if (!incomingCaregiverMessage) return;

    // Reset progress
    setProgressPct(100);
    const totalMs = 6000;
    const intervalMs = 100;
    const step = (intervalMs / totalMs) * 100;

    const interval = setInterval(() => {
      if (!isHovered) {
        setProgressPct((prev) => {
          if (prev <= step) {
            clearInterval(interval);
            dismissIncomingCaregiverMessage();
            return 0;
          }
          return prev - step;
        });
      }
    }, intervalMs);

    return () => clearInterval(interval);
  }, [incomingCaregiverMessage, isHovered, dismissIncomingCaregiverMessage]);

  if (!incomingCaregiverMessage) return null;

  // Defensive auto-healing: if text is "Caregiver" and senderName is not "Caregiver", auto-correct them
  const rawSender = incomingCaregiverMessage.senderName || 'Caregiver';
  const rawText = incomingCaregiverMessage.text || '';
  const isInverted =
    (rawText.trim().toLowerCase() === 'caregiver' || rawText.trim().toLowerCase() === 'child') &&
    rawSender.trim().toLowerCase() !== rawText.trim().toLowerCase();
  const senderName = isInverted ? rawText : rawSender;
  const rawClean = (isInverted ? rawSender : rawText)
    // Remove unicode emojis: emoticons, symbols, pictographs, transport, flags, etc.
    .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  const messageText = rawClean || 'Here for you';

  const handleListen = () => {
    playChime('tap');
    speak(`${senderName} says: ${messageText}`, { force: true });
  };

  const handleQuickReply = async (replyText: string, emoji: string) => {
    playChime('complete');
    const code = getPairingCode();
    await sendCaregiverMessage(code, replyText, childProfile.name || 'Child', emoji, undefined, 'child');
    speak(`Sent reply: ${replyText}`, { force: true });
    dismissIncomingCaregiverMessage();
  };

  return (
    <aside
      aria-label="Caregiver Message Notification"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsHovered(true)}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-lg animate-in slide-in-from-top-4 duration-300 pointer-events-auto shadow-2xl"
    >
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-3xl p-4 sm:p-5 border-2 border-amber-300 dark:border-amber-700/80 ring-4 ring-amber-400/20 text-slate-800 dark:text-slate-100 shadow-xl overflow-hidden relative">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center text-xl shrink-0 shadow-xs border border-amber-300 dark:border-amber-800 p-1 overflow-hidden font-black">
            <Heart className="w-6 h-6 fill-amber-500 text-amber-500" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>Message from {senderName || 'Caregiver'}</span>
              </span>
              <button
                type="button"
                aria-label="Dismiss caregiver message"
                onClick={dismissIncomingCaregiverMessage}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-2 min-w-[36px] min-h-[36px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center justify-center"
                title="Dismiss"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1 leading-snug">
              "{messageText}"
            </p>

            {/* Quick Actions & 1-Tap Fast Replies */}
            <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Tap Quick Reply:
                </span>
                <button
                  onClick={handleListen}
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 transition active:scale-95 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                  <span>Read Aloud</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { text: 'Got it!', bg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100' },
                  { text: 'Love you!', bg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-800 hover:bg-rose-100' },
                  { text: 'Waiting!', bg: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border-indigo-300 dark:border-indigo-800 hover:bg-indigo-100' },
                  { text: '2 mins!', bg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800 hover:bg-amber-100' },
                ].map((r, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickReply(r.text, '')}
                    className={`px-2.5 py-2 rounded-xl border font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer shadow-2xs ${r.bg}`}
                  >
                    <span>{r.text}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Subtle auto-dismiss countdown bar at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-stone-100 dark:bg-slate-800">
          <div
            className="h-full bg-amber-400 dark:bg-amber-500 transition-all duration-100 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </aside>
  );
};
