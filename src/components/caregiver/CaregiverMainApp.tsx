import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { setActiveDeviceView } from '../../services/authService';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { t } from '../../services/translator';
import { ProfilesCustomIcon } from '../icons/ProfilesCustomIcon';
import { WhosUsingModal } from '../WhosUsingModal';
import { getCurrentTimeRoutine } from '../../utils/routineTimeHelper';
import {
  Home,
  ShieldAlert,
  BarChart3,
  BookOpen,
  Settings,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Send,
  Copy,
  Check,
  AlertTriangle,
  ShieldCheck,
  Wifi,
  WifiOff,
  Bell,
  Mail,
  UserCheck,
  Unlink,
  Link,
  Volume2,
  Smile,
  BatteryCharging,
  Share2
} from 'lucide-react';
import {
  getPairingCode,
  setPairingCode,
  subscribeToCloudChannel,
  sendCaregiverMessage,
  onCaregiverAlert,
  onCaregiverAlertResolve,
  fetchCaregiverSession,
  getAlertHistory,
  resolveCaregiverAlert,
  acknowledgeCaregiverAlert,
  sendTestCaregiverAlert
} from '../../services/caregiverSync';
import { CaregiverAlert, CaregiverChildStatus } from '../../types';

export type CaregiverTabType = 'home' | 'alerts' | 'reports' | 'resources' | 'settings';

export const CaregiverMainApp: React.FC = () => {
  const {
    childProfile,
    settings,
    routines,
    getTodaySpoonEntry,
    moodJournalEntries,
    setIsParentMode,
    setShowWhosUsingModal,
    showWhosUsingModal,
    connectionStatus,
    activeTheme,
    userRole,
    isPremium,
    triggerUpgrade,
    updateSettings,
    medications,
    logMedicationTaken,
    savedProfiles,
    activeProfileId,
    switchChildProfile,
  } = useApp();

  const [activeTab, setActiveTab] = useState<CaregiverTabType>('home');
  const [pairingCode, setCodeState] = useState<string>(() => getPairingCode() || 'BEE-4829');
  const [inputChildCode, setInputChildCode] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [customMsgText, setCustomMsgText] = useState('');
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Active remote alerts
  const [activeAlerts, setActiveAlerts] = useState<CaregiverAlert[]>(() => {
    try {
      const raw = localStorage.getItem('beeyou_active_caregiver_alert');
      if (raw) return [JSON.parse(raw)];
    } catch {}
    return [];
  });
  const [alertHistory, setAlertHistory] = useState<CaregiverAlert[]>(() => getAlertHistory());
  const [liveSession, setLiveSession] = useState<CaregiverChildStatus | null>(null);

  // Clean quick encouragement messages (Zero emojis)
  const QUICK_ENCOURAGEMENTS = [
    { label: 'Proud of you', text: 'Proud of you. Keep going.' },
    { label: 'Great focus', text: 'Great focus. You are doing well.' },
    { label: 'Deep breath', text: 'Take a slow, gentle breath. You got this.' },
    { label: 'Water break', text: 'Remember to take a sip of water.' },
  ];

  // Clean 1-Tap SOS reassurance replies (Zero emojis)
  const QUICK_REASSURANCES = [
    { label: "I'm on my way", text: "I'm on my way right now. Hold tight." },
    { label: 'Take deep breaths', text: 'Breathe with me: In for 4, out for 4. You are safe.' },
    { label: 'Playing calming sound', text: 'Starting calming soundscape for you now.' },
    { label: 'Everything is okay', text: 'Everything is okay. You are safe.' },
  ];

  // Setup pairing subscription and alert listeners
  useEffect(() => {
    const code = getPairingCode() || pairingCode;
    if (code) {
      subscribeToCloudChannel(code);
    }

    const unsubAlert = onCaregiverAlert((alert) => {
      if (alert) {
        setActiveAlerts((prev) => {
          const exists = prev.some((a) => a.id === alert.id);
          return exists ? prev : [alert, ...prev];
        });
        setAlertHistory(getAlertHistory());
        playChime('alert');
        triggerHaptic('warning', true);
        showToast(`Alert from ${alert.childName || childProfile?.name || 'Child'}: ${alert.label}`);
      }
    });

    const unsubResolve = onCaregiverAlertResolve((alertId) => {
      setActiveAlerts((prev) => prev.filter((a) => !alertId || a.id !== alertId));
      setAlertHistory(getAlertHistory());
    });

    // Poll session periodically
    const poll = setInterval(() => {
      const activeCode = getPairingCode() || pairingCode;
      if (activeCode) {
        fetchCaregiverSession(activeCode).then((session) => {
          if (session) {
            setLiveSession(session);
            if (session.activeAlert && session.activeAlert.status === 'active') {
              setActiveAlerts((prev) => {
                const exists = prev.some((a) => a.id === session.activeAlert?.id);
                return exists ? prev : [session.activeAlert!, ...prev];
              });
            }
          }
        });
      }
    }, 2500);

    return () => {
      unsubAlert();
      unsubResolve();
      clearInterval(poll);
    };
  }, [pairingCode, childProfile?.name]);

  const showToast = (msg: string) => {
    setSuccessBanner(msg);
    setTimeout(() => setSuccessBanner(null), 3500);
  };

  const handleReturnToChild = () => {
    playChime('tap');
    triggerHaptic(20);
    setActiveDeviceView('child');
    setIsParentMode(false);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('beeyou_active_device_view', 'child');
      localStorage.setItem('beeyou_active_device_view', 'child');
      window.history.replaceState(null, '', window.location.pathname.replace(/^\/caregiver/, '') || '/');
      window.dispatchEvent(new CustomEvent('beeyou_role_change', { detail: { role: 'child' } }));
    }
  };

  const handleCopyCode = () => {
    playChime('tap');
    triggerHaptic(15);
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(pairingCode);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  // 1-Step Pairing: Connect to child code
  const handleConnectChildCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputChildCode.trim().toUpperCase();
    if (!clean || clean.length < 3) return;

    setIsConnecting(true);
    playChime('tap');
    try {
      setPairingCode(clean);
      setCodeState(clean);
      subscribeToCloudChannel(clean);
      const session = await fetchCaregiverSession(clean);
      if (session) {
        setLiveSession(session);
      }
      playChime('complete');
      triggerHaptic(30);
      showToast(`Connected to device ${clean}`);
      setInputChildCode('');
    } catch {
      showToast('Could not link to device. Please verify the code.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnectDevice = () => {
    playChime('tap');
    setPairingCode('');
    setCodeState('BEE-4829');
    setLiveSession(null);
    showToast('Device unlinked.');
  };

  const handleSendQuickEncouragement = async (text: string) => {
    playChime('complete');
    triggerHaptic(25);
    setIsSendingMsg(true);
    await sendCaregiverMessage(pairingCode, text, 'Caregiver');
    setIsSendingMsg(false);
    showToast(`Sent: "${text}"`);
  };

  const handleSendCustomMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMsgText.trim()) return;
    playChime('complete');
    triggerHaptic(25);
    setIsSendingMsg(true);
    await sendCaregiverMessage(pairingCode, customMsgText.trim(), 'Caregiver');
    setCustomMsgText('');
    setIsSendingMsg(false);
    showToast('Message sent to child device.');
  };

  const handleAcknowledgeAlert = async (alertId: string, replyText: string) => {
    playChime('tap');
    triggerHaptic(25);
    await acknowledgeCaregiverAlert(pairingCode, 'Caregiver', replyText, 'im_here', alertId);
    await sendCaregiverMessage(pairingCode, replyText, 'Caregiver');
    showToast(`Reassurance sent: "${replyText}"`);
  };

  const handleResolveAlert = async (alertId: string) => {
    playChime('complete');
    triggerHaptic(30);
    await resolveCaregiverAlert(pairingCode, alertId);
    setActiveAlerts((prev) => prev.filter((a) => a.id !== alertId));
    setAlertHistory(getAlertHistory());
    showToast('Alert marked as resolved.');
  };

  const handleTriggerTestAlert = async () => {
    playChime('tap');
    const targetName = childProfile?.name || 'Dee';
    const test = await sendTestCaregiverAlert(pairingCode, targetName);
    setActiveAlerts((prev) => [test, ...prev.filter((a) => a.id !== test.id)]);
    showToast(`Simulated test alert received for ${targetName}`);
  };

  // Status summaries
  const todaySpoons = getTodaySpoonEntry();
  const currentRoutine = getCurrentTimeRoutine(routines) || routines[0];
  const completedSteps = currentRoutine?.steps.filter((s) => s.completed).length || 0;
  const totalSteps = currentRoutine?.steps.length || 0;
  const routineProgressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
  const latestMood = moodJournalEntries && moodJournalEntries.length > 0 ? moodJournalEntries[0] : null;

  const isPaired = Boolean(pairingCode && pairingCode !== 'BEE-4829');

  return (
    <div className="min-h-screen w-full bg-[#FAF8F5] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-amber-400 selection:text-slate-950 transition-colors duration-300 relative overflow-x-hidden">
      {/* Toast Notification Banner */}
      {successBanner && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92%] px-4 py-3 rounded-2xl bg-slate-900/95 dark:bg-amber-400 text-white dark:text-slate-950 shadow-xl backdrop-blur-md flex items-center justify-between gap-3 text-sm font-bold animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2.5 truncate">
            <CheckCircle2 className="w-5 h-5 text-amber-400 dark:text-slate-950 shrink-0" />
            <span className="truncate">{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="text-xs uppercase tracking-wider opacity-80 hover:opacity-100 px-2 py-1"
          >
            Close
          </button>
        </div>
      )}

      {/* TOP CAREGIVER COMPANION HEADER */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-stone-200/80 dark:border-slate-800/80 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3 px-3 sm:px-6 transition-colors duration-300">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Active Learner Indicator & Profile Switcher */}
          <div className="shrink-0 flex items-center gap-2 sm:gap-3">
            {/* Clean Monogram Avatar */}
            <div className="relative shrink-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-400/80 flex items-center justify-center text-base sm:text-lg font-black text-amber-900 dark:text-amber-200 shadow-2xs">
                {(childProfile?.name || 'D').charAt(0).toUpperCase()}
              </div>
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900"
                title="Live Sync Active"
              />
            </div>

            {/* Learner Info */}
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Supporting
                </span>
                <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-black">
                  Live
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 dark:text-white truncate max-w-[120px] sm:max-w-[200px]">
                {childProfile?.name || 'Dee'}
              </h1>
            </div>

            {/* Switch Profile Button */}
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                triggerHaptic(15);
                setShowWhosUsingModal(true);
              }}
              className="ml-1 sm:ml-2 flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition active:scale-95 cursor-pointer border border-stone-200/80 dark:border-slate-700 shadow-2xs shrink-0"
              title="Switch active profile"
              aria-label="Switch Profiles"
            >
              <ProfilesCustomIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Switch</span>
            </button>
          </div>

          {/* Center (Desktops & Landscape Tablets): Integrated Header Tabs */}
          <nav className="hidden lg:flex items-center gap-1 bg-stone-100 dark:bg-slate-800/90 p-1 rounded-2xl border border-stone-200/80 dark:border-slate-700/80 shrink-0">
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setActiveTab('home');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setActiveTab('alerts');
              }}
              className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeTab === 'alerts'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Alerts</span>
              {activeAlerts.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setActiveTab('reports');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Reports</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setActiveTab('resources');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeTab === 'resources'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Resources</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setActiveTab('settings');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          </nav>

          {/* Right: Return to Child App Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReturnToChild}
              className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer"
              title="Return to Child / Learner view"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Return to Child App</span>
              <span className="sm:hidden">Child App</span>
            </button>
          </div>
        </div>
      </header>

      {/* MULTI-CHILD PROFILE QUICK SWITCHER STRIP (Shown when caregiver supports > 1 child) */}
      {savedProfiles && savedProfiles.length > 1 && (
        <div className="bg-stone-100/90 dark:bg-slate-900/90 border-b border-stone-200/80 dark:border-slate-800/80 py-2 px-3 sm:px-6">
          <div className="max-w-6xl mx-auto w-full flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[10px] sm:text-xs font-black text-stone-500 dark:text-stone-400 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-amber-600" />
              Learners:
            </span>
            {savedProfiles.map((p) => {
              const isSelected = p.id === activeProfileId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    if (p.id !== activeProfileId) {
                      playChime('tap');
                      triggerHaptic(15);
                      switchChildProfile(p.id);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-2xl flex items-center gap-2 text-xs font-black transition active:scale-95 shrink-0 cursor-pointer border ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:border-amber-300'
                  }`}
                >
                  <div className="w-4 h-4 rounded-full bg-stone-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-[9px] font-black flex items-center justify-center shrink-0">
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="truncate max-w-[100px]">{p.name}</span>
                  {isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setShowWhosUsingModal(true);
              }}
              className="px-2.5 py-1.5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-600 dark:text-stone-300 text-xs font-bold transition shrink-0 cursor-pointer border border-dashed border-stone-300 dark:border-slate-600 flex items-center gap-1"
            >
              <span>+ Add</span>
            </button>
          </div>
        </div>
      )}

      {/* URGENT SOS ALERT BANNER (Visible on all tabs when emergency is active) */}
      {activeAlerts.length > 0 && activeTab !== 'alerts' && (
        <div className="bg-rose-600 text-white px-4 py-2.5 shadow-md flex items-center justify-between gap-3 text-xs sm:text-sm font-black animate-in fade-in">
          <div className="flex items-center gap-2 truncate">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">
              Alert: Live SOS from {activeAlerts[0].childName || childProfile?.name || 'Child'} — {activeAlerts[0].label}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setActiveTab('alerts');
            }}
            className="px-3 py-1 bg-white text-rose-700 font-black rounded-xl text-xs shadow-xs hover:bg-rose-50 transition active:scale-95 shrink-0 cursor-pointer"
          >
            View Alert
          </button>
        </div>
      )}

      {/* MAIN BODY CONTENT AREA */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-28 md:pb-12">
        {/* ======================================================== */}
        {/* TAB 1: HOME FEED (Live Status & Daily Support) */}
        {/* ======================================================== */}
        {activeTab === 'home' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Tablet/Desktop Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {/* Card 1: Active Routine Status */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      Active Routine
                    </span>
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                      {routineProgressPct}% Done
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    {currentRoutine?.title || 'Daily Routine'}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-slate-400 mt-1">
                    {completedSteps} of {totalSteps} steps completed today
                  </p>

                  {/* Visual Progress Bar */}
                  <div className="w-full bg-stone-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden mt-3">
                    <div
                      className="bg-amber-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(5, routineProgressPct)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-stone-500 dark:text-slate-400">Next step:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                    {currentRoutine?.steps.find((s) => !s.completed)?.title || 'All steps completed'}
                  </span>
                </div>
              </div>

              {/* Card 2: Spoon Energy Battery */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                      <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
                      Spoon Energy
                    </span>
                    <span
                      className={`text-xs font-extrabold px-2 py-0.5 rounded-lg ${
                        (todaySpoons?.spoonsRemaining || 8) <= 3
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {(todaySpoons?.spoonsRemaining || 8) <= 3 ? 'Low Energy' : 'Good Energy'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                      {todaySpoons?.spoonsRemaining ?? 8}
                    </span>
                    <span className="text-xs font-bold text-stone-500 dark:text-slate-400">
                      / {todaySpoons?.totalSpoonsAllocated ?? 12} spoons left
                    </span>
                  </div>

                  {/* Spoon icon pills */}
                  <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                    {Array.from({ length: todaySpoons?.totalSpoonsAllocated || 10 }).map((_, i) => {
                      const isActive = i < (todaySpoons?.spoonsRemaining ?? 8);
                      return (
                        <div
                          key={i}
                          className={`w-3 h-5 rounded-md transition-all ${
                            isActive
                              ? 'bg-emerald-500 shadow-2xs'
                              : 'bg-stone-200 dark:bg-slate-800 opacity-60'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-stone-500 dark:text-slate-400">Sensory pacing:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Balanced pace</span>
                </div>
              </div>

              {/* Card 3: Mood & Emotional State */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                      <Smile className="w-3.5 h-3.5 text-blue-500" />
                      Current Feeling
                    </span>
                    <span className="text-xs font-bold text-stone-400">
                      {latestMood ? 'Recorded today' : 'Default'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-300 shrink-0">
                      <Smile className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white capitalize">
                        {latestMood?.mood || 'Calm & Happy'}
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {latestMood?.notes || 'Feeling regulated and ready'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-stone-500 dark:text-slate-400">Regulation status:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">Comfort Zone</span>
                </div>
              </div>
            </div>

            {/* Quick Encouragements Section */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                Send Quick Encouragement to {childProfile?.name || 'Child'}
              </h2>
              <p className="text-xs text-stone-600 dark:text-slate-400 mb-4">
                Displays a reassuring message directly on the learner's screen.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {QUICK_ENCOURAGEMENTS.map((enc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendQuickEncouragement(enc.text)}
                    disabled={isSendingMsg}
                    className="p-3 rounded-2xl bg-stone-50 hover:bg-amber-50 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-stone-200/80 dark:border-slate-700 text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 transition active:scale-95 text-center flex items-center justify-center cursor-pointer shadow-2xs hover:border-amber-300"
                  >
                    {enc.label}
                  </button>
                ))}
              </div>

              {/* Custom Quick Message Form */}
              <form onSubmit={handleSendCustomMsg} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={customMsgText}
                  onChange={(e) => setCustomMsgText(e.target.value)}
                  placeholder={`Write a quick message to ${childProfile?.name || 'Child'}...`}
                  className="flex-1 px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="submit"
                  disabled={isSendingMsg || !customMsgText.trim()}
                  className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm transition active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: ALERTS & SOS CENTER (STEP 1 & STEP 2) */}
        {/* ======================================================== */}
        {activeTab === 'alerts' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* STEP 1: DEAD-SIMPLE 1-STEP PAIRING SYSTEM */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {/* Card A: This Caregiver Device Code */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5" />
                      Pairing Code
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-black">
                      Active
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-xl sm:text-2xl font-black font-mono tracking-widest text-slate-900 dark:text-white px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                      {pairingCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                      title="Copy Pairing Code"
                    >
                      {codeCopied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mt-2">
                    Share this code to link any child tablet or phone to this caregiver app.
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-stone-500 dark:text-slate-400">Connection test:</span>
                  <button
                    type="button"
                    onClick={handleTriggerTestAlert}
                    className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    <Bell className="w-3.5 h-3.5 text-stone-500" />
                    <span>Send Test Alert</span>
                  </button>
                </div>
              </div>

              {/* Card B: Link to Child Code (1-Step Connect) */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <Link className="w-3.5 h-3.5 text-blue-500" />
                      Connect Child Device
                    </span>
                    {isPaired && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-[10px] font-black">
                        Linked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mb-3">
                    Enter the 4-character code displayed on the child's screen to connect immediately:
                  </p>

                  <form onSubmit={handleConnectChildCode} className="flex gap-2">
                    <input
                      type="text"
                      value={inputChildCode}
                      onChange={(e) => setInputChildCode(e.target.value.toUpperCase())}
                      placeholder="e.g. BEE-4829"
                      maxLength={10}
                      className="w-full px-3.5 py-2 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs sm:text-sm font-mono uppercase tracking-wider text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={isConnecting || !inputChildCode.trim()}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 font-bold text-xs transition active:scale-95 disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      {isConnecting ? 'Linking...' : 'Connect'}
                    </button>
                  </form>
                </div>

                {isPaired && (
                  <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                      Linked to: {pairingCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleDisconnectDevice}
                      className="text-xs text-rose-600 hover:text-rose-700 font-bold cursor-pointer"
                    >
                      Unlink
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* STEP 2: LIVE EMERGENCY SOS ALERTS & 1-TAP REASSURANCE */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  Live Incoming Alerts ({activeAlerts.length})
                </h2>
                {activeAlerts.length > 0 && (
                  <span className="text-xs font-black text-rose-600 uppercase tracking-wider animate-pulse">
                    Urgent Attention
                  </span>
                )}
              </div>

              {activeAlerts.length === 0 ? (
                <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 text-center flex flex-col items-center justify-center">
                  <ShieldCheck className="w-12 h-12 text-emerald-600 mb-2" />
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    All Quiet and Safe
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
                    No active emergency or help alerts from {childProfile?.name || 'Child'}. When a child presses the SOS button on their tablet, it will immediately sound and display here.
                  </p>
                </div>
              ) : (
                activeAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-5 rounded-3xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-400 dark:border-rose-800 shadow-md space-y-4 animate-in fade-in"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-rose-950 dark:text-rose-100 text-sm sm:text-base">
                              {alert.label || 'Immediate Help Requested'}
                            </span>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-200 uppercase">
                              Active SOS
                            </span>
                          </div>
                          <p className="text-xs text-rose-800 dark:text-rose-300 mt-0.5">
                            From: {alert.childName || childProfile?.name || 'Child'} • {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                          {alert.note && (
                            <p className="text-xs font-bold text-rose-950 dark:text-rose-100 mt-2 bg-white/70 dark:bg-slate-900/70 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 leading-relaxed">
                              "{alert.note}"
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleResolveAlert(alert.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-stone-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-black shadow-xs transition active:scale-95 cursor-pointer shrink-0 border border-stone-200 dark:border-slate-700"
                      >
                        Mark Resolved
                      </button>
                    </div>

                    {/* 1-Tap Quick Reassurance Responses (Zero Emojis) */}
                    <div className="pt-3 border-t border-rose-200 dark:border-rose-900/60">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300 block mb-2">
                        1-Tap Reassurance Response:
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {QUICK_REASSURANCES.map((reply, rIdx) => (
                          <button
                            key={rIdx}
                            type="button"
                            onClick={() => handleAcknowledgeAlert(alert.id, reply.text)}
                            className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-slate-800 text-xs font-black text-slate-800 dark:text-slate-200 border border-rose-200 dark:border-rose-900/60 transition active:scale-95 cursor-pointer text-center shadow-2xs"
                          >
                            {reply.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Previous Alert History */}
            {alertHistory.length > 0 && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  Recent Alert History
                </h3>
                <div className="space-y-2">
                  {alertHistory.slice(0, 5).map((h, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-bold text-slate-800 dark:text-slate-200">{h.label}</span>
                        <span className="text-stone-400">• Resolved</span>
                      </div>
                      <span className="text-stone-400">
                        {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: DAILY REPORTS & TIMELINE */}
        {/* ======================================================== */}
        {activeTab === 'reports' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Header with Export */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Daily Activity & Therapy Reports
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Real-time timeline of steps, routine completions, and regulation moments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  window.print();
                }}
                className="px-3.5 py-2 rounded-2xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Export / Print</span>
              </button>
            </div>

            {/* Daily Timeline Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {/* Routine Completion Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Routine Steps Timeline
                </span>
                <div className="space-y-2 mt-2">
                  {currentRoutine?.steps.map((st, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                            st.completed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-200 dark:bg-slate-700 text-stone-600 dark:text-slate-300'
                          }`}
                        >
                          {st.completed ? '✓' : sIdx + 1}
                        </div>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{st.title}</span>
                      </div>
                      <span className={`font-black text-[11px] ${st.completed ? 'text-emerald-600' : 'text-stone-400'}`}>
                        {st.completed ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Medication & Sensory Logs */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Health & Medication Checks
                </span>
                {medications && medications.length > 0 ? (
                  <div className="space-y-2 mt-2">
                    {medications.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-800 dark:text-slate-200">{m.name}</div>
                          <div className="text-[10px] text-stone-500">{m.dosage} • {m.scheduledTime || 'Scheduled'}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playChime('complete');
                            logMedicationTaken(m.id);
                            showToast(`Logged medication: ${m.name}`);
                          }}
                          className="px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-extrabold text-[11px] transition active:scale-95 cursor-pointer"
                        >
                          Log Dose
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-stone-500 dark:text-slate-400 pt-2">
                    No active medications scheduled. Add medications in settings to track adherence.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: RESOURCES & DE-ESCALATION */}
        {/* ======================================================== */}
        {activeTab === 'resources' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Caregiver Resources & Calming Protocols
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Evidence-based neuroaffirming calming strategies and support contacts.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {/* Protocol 1: 5-4-3-2-1 Grounding */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-2">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Grounding Protocol
                </span>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  5-4-3-2-1 Sensory Grounding
                </h3>
                <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed">
                  Name 5 things you see, 4 things you can physically touch, 3 sounds you hear, 2 things you smell, and 1 positive affirmation.
                </p>
              </div>

              {/* Protocol 2: Sensory Overload vs Meltdown */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-2">
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  De-escalation
                </span>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  Sensory Overload vs. Meltdown
                </h3>
                <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed">
                  Reduce auditory and visual stimulation immediately. Dim lights, minimize speaking, provide deep pressure or headphones, and allow recovery time without pressure to talk.
                </p>
              </div>

              {/* Protocol 3: Support Contact */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-2">
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Direct Support
                </span>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  Questions & Feedback
                </h3>
                <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed">
                  Have ideas, feedback, or need assistance? Reach out to the team directly at:
                </p>
                <a
                  href="mailto:contact@dhen.ca"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 text-xs font-black transition"
                >
                  <Mail className="w-3.5 h-3.5" />
                  contact@dhen.ca
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: CAREGIVER SETTINGS */}
        {/* ======================================================== */}
        {activeTab === 'settings' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Caregiver App Settings
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Security PIN, notification preferences, and learner profile switcher.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4">
              {/* Profile Switcher Card */}
              <div className="flex items-center justify-between pb-4 border-b border-stone-100 dark:border-slate-800">
                <div>
                  <div className="font-black text-sm text-slate-900 dark:text-white">
                    Learner Profile Management
                  </div>
                  <div className="text-xs text-stone-500 dark:text-slate-400">
                    Currently supporting: {childProfile?.name || 'Dee'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWhosUsingModal(true)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer"
                >
                  Change Profile
                </button>
              </div>

              {/* Return to Child App */}
              <div className="flex items-center justify-between pt-2">
                <div>
                  <div className="font-black text-sm text-slate-900 dark:text-white">
                    Exit Caregiver View
                  </div>
                  <div className="text-xs text-stone-500 dark:text-slate-400">
                    Switch device back to normal learner mode.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReturnToChild}
                  className="px-3.5 py-2 rounded-2xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-black text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Return to Child
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MOBILE / TABLET FLOATING BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Caregiver App Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-stone-200/80 dark:border-slate-800/80 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] px-2 pt-2 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:max-w-lg md:mx-auto md:bottom-6 md:rounded-3xl md:border md:shadow-2xl transition-all duration-300"
      >
        <div className="flex items-center justify-around gap-1">
          {/* Tab 1: Home */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              triggerHaptic(10);
              setActiveTab('home');
            }}
            className={`flex-1 py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
              activeTab === 'home'
                ? 'text-amber-700 dark:text-amber-400 font-black bg-amber-50 dark:bg-amber-950/40'
                : 'text-stone-500 dark:text-slate-400 font-bold hover:text-stone-800 dark:hover:text-white'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] sm:text-xs">Home</span>
          </button>

          {/* Tab 2: Alerts */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              triggerHaptic(10);
              setActiveTab('alerts');
            }}
            className={`flex-1 py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 relative ${
              activeTab === 'alerts'
                ? 'text-rose-600 dark:text-rose-400 font-black bg-rose-50 dark:bg-rose-950/40'
                : 'text-stone-500 dark:text-slate-400 font-bold hover:text-stone-800 dark:hover:text-white'
            }`}
          >
            <div className="relative">
              <ShieldAlert className="w-5 h-5" />
              {activeAlerts.length > 0 && (
                <span className="absolute -top-1 -right-1.5 w-3 h-3 rounded-full bg-rose-500 border-2 border-white dark:border-slate-900 animate-pulse" />
              )}
            </div>
            <span className="text-[10px] sm:text-xs">Alerts</span>
          </button>

          {/* Tab 3: Reports */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              triggerHaptic(10);
              setActiveTab('reports');
            }}
            className={`flex-1 py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
              activeTab === 'reports'
                ? 'text-blue-600 dark:text-blue-400 font-black bg-blue-50 dark:bg-blue-950/40'
                : 'text-stone-500 dark:text-slate-400 font-bold hover:text-stone-800 dark:hover:text-white'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[10px] sm:text-xs">Reports</span>
          </button>

          {/* Tab 4: Resources */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              triggerHaptic(10);
              setActiveTab('resources');
            }}
            className={`flex-1 py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
              activeTab === 'resources'
                ? 'text-emerald-600 dark:text-emerald-400 font-black bg-emerald-50 dark:bg-emerald-950/40'
                : 'text-stone-500 dark:text-slate-400 font-bold hover:text-stone-800 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[10px] sm:text-xs">Resources</span>
          </button>

          {/* Tab 5: Settings */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              triggerHaptic(10);
              setActiveTab('settings');
            }}
            className={`flex-1 py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
              activeTab === 'settings'
                ? 'text-stone-900 dark:text-white font-black bg-stone-100 dark:bg-slate-800'
                : 'text-stone-500 dark:text-slate-400 font-bold hover:text-stone-800 dark:hover:text-white'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[10px] sm:text-xs">Settings</span>
          </button>
        </div>
      </nav>

      {/* Netflix-Style Profile Switcher Modal */}
      {showWhosUsingModal && <WhosUsingModal />}
    </div>
  );
};
