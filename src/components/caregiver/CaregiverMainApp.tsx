import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { setActiveDeviceView, getStoredFamilyAccount } from '../../services/authService';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { t } from '../../services/translator';
import { APP_RELEASE_VERSION } from '../../utils/autoCacheBust';
import { ProfilesCustomIcon } from '../icons/ProfilesCustomIcon';
import { getAccessibilityClasses } from '../../utils/a11yPreferences';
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
  Share2,
  Printer,
  FileText,
  Activity,
  Heart,
  Calendar,
  Pill,
  CheckCheck,
  Lock,
  KeyRound,
  Smartphone,
  Tablet,
  VolumeX,
  Sliders,
  AlertCircle,
  Info,
  ExternalLink,
  Plus,
  Trash2,
  Edit3,
  TrendingUp,
  BarChart2,
  BellRing,
  ChevronRight,
  X,
  RotateCcw,
  Camera,
  QrCode,
  Compass
} from 'lucide-react';
import { hashPin, verifyPin } from '../../utils/security';
import { getSyncSecureCaregiverPin, saveSecureCaregiverPin } from '../../services/secureStorageService';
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
  sendTestCaregiverAlert,
  extractPairingCodeFromScan,
  claimPairingSession,
  pollPairingSessionStatus,
  unlinkCaregiverDevice,
  onDevicePairingEvent,
  canCaregiverEditRoutines,
  canCaregiverEditAac
} from '../../services/caregiverSync';
import { parseTimestampMs } from '../../services/firebaseSync';
import { PairingQrModal } from './PairingQrModal';
import { PairingScannerModal } from './PairingScannerModal';
import { PracticeDrillModal } from './PracticeDrillModal';
import { SupportHubMessagingInbox } from './SupportHubMessagingInbox';
import { CaregiverResourcesTab } from './CaregiverResourcesTab';
import { CaregiverTourDirectoryModal } from '../CaregiverTourDirectoryModal';
import { CaregiverAlert, CaregiverChildStatus, Routine, VisualScheduleStep, SpoonBudgetEntry } from '../../types';
import { RoutineCompletionRecord } from '../../hooks/useRoutinesSchedule';
import { useModalBackHandler } from '../../services/modalBackHandler';

export type CaregiverTabType = 'home' | 'alerts' | 'reports' | 'resources' | 'settings';

export const CaregiverMainApp: React.FC = () => {
  const {
    childProfile,
    settings,
    routines,
    updateRoutine,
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
    medicationLogs,
    takeMedicationDose,
    savedProfiles,
    activeProfileId,
    switchChildProfile,
    openPrintSchedule,
  } = useApp();

  const a11yClasses = getAccessibilityClasses(settings);

  const familyAccount = getStoredFamilyAccount();
  const caregiverName = familyAccount?.caregiverName?.trim() || t('Caregiver');

  const [activeTab, setActiveTab] = useState<CaregiverTabType>(() => {
    try {
      if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search);
        const tParam = p.get('tab') as CaregiverTabType;
        if (tParam && ['home', 'alerts', 'schedule', 'meds', 'mood', 'analytics', 'settings'].includes(tParam)) {
          return tParam;
        }
      }
    } catch {}
    return 'home';
  });
  const [pairingCode, setCodeState] = useState<string>(() => {
    return getPairingCode() || '';
  });
  const [pairingStatus, setPairingStatus] = useState<
    'connected' | 'pending_approval' | 'expired' | 'rejected' | 'disconnected' | 'failed' | 'idle'
  >(() => {
    const code = getPairingCode();
    if (!code) return 'disconnected';
    const fam = getStoredFamilyAccount();
    if (fam && fam.familyCode && fam.familyCode.toUpperCase() === code.toUpperCase()) {
      return 'connected';
    }
    try {
      const raw = localStorage.getItem('beeyou_temporary_pairing_session');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.pairingCode === code) {
          if (Date.now() > parsed.expiresAt && parsed.status !== 'paired') return 'expired';
          if (parsed.status === 'paired') return 'connected';
          if (parsed.status === 'awaiting_approval') return 'pending_approval';
          if (parsed.status === 'rejected') return 'rejected';
        }
      }
    } catch {}
    return 'idle';
  });
  const [inputChildCode, setInputChildCode] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [customMsgText, setCustomMsgText] = useState('');
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // First-time Usability & Practice Drill modals
  const [showQrModal, setShowQrModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [showPracticeDrill, setShowPracticeDrill] = useState(false);
  const [showTourDirectoryModal, setShowTourDirectoryModal] = useState(false);

  useEffect(() => {
    if (import.meta.env?.DEV) {
      const handleSetPairingStatus = (e: any) => {
        try {
          sessionStorage.setItem('__beeyou_test_override_pairing', 'true');
        } catch {}
        if (typeof window !== 'undefined') {
          (window as any).__beeyou_test_override_pairing = true;
        }
        const status = e.detail?.status || e.detail;
        const code = e.detail?.code !== undefined ? e.detail.code : 'TEST99';
        if (status) {
          setPairingStatus(status);
          setCodeState(code);
        }
      };
      window.addEventListener('beeyou_set_pairing_status', handleSetPairingStatus);
      return () => window.removeEventListener('beeyou_set_pairing_status', handleSetPairingStatus);
    }
  }, []);

  useEffect(() => {
    const handleOpenTourDirectory = () => setShowTourDirectoryModal(true);
    window.addEventListener('beeyou_open_tour_directory', handleOpenTourDirectory);
    return () => window.removeEventListener('beeyou_open_tour_directory', handleOpenTourDirectory);
  }, []);
  const [hasCompletedDrill, setHasCompletedDrill] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('beeyou_practice_drill_completed');
      if (stored !== null) return stored === 'true';
      return true;
    } catch {
      return true;
    }
  });

  // Security PIN state (Phase 3 Option 2)
  const [showChangePin, setShowChangePin] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isSavingPin, setIsSavingPin] = useState(false);

  // Notification audio preferences (Phase 3 Option 2)
  const [alertAudioPref, setAlertAudioPref] = useState<'chime' | 'gentle' | 'silent'>(() => {
    try {
      const saved = localStorage.getItem('beeyou_alert_audio_pref');
      if (saved === 'gentle' || saved === 'silent' || saved === 'chime') return saved;
    } catch {}
    return 'chime';
  });
  const [stickyBannerEnabled, setStickyBannerEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_sticky_banner_pref') !== 'false';
    } catch {}
    return true;
  });

  // Phase 4 Item 1: Remote Visual Schedule & Routine Editor State
  const [showRoutineEditor, setShowRoutineEditor] = useState(false);
  const [selectedEditingRoutineId, setSelectedEditingRoutineId] = useState<string>('');
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepDuration, setNewStepDuration] = useState<number>(10);

  useModalBackHandler(showQrModal, () => setShowQrModal(false), 50);
  useModalBackHandler(showScannerModal, () => setShowScannerModal(false), 50);
  useModalBackHandler(showPracticeDrill, () => setShowPracticeDrill(false), 50);
  useModalBackHandler(showTourDirectoryModal, () => setShowTourDirectoryModal(false), 50);
  useModalBackHandler(showRoutineEditor, () => setShowRoutineEditor(false), 50);
  useModalBackHandler(showChangePin, () => setShowChangePin(false), 50);
  useModalBackHandler(activeTab !== 'home', () => setActiveTab('home'), 40);

  // Phase 4 Item 2: Native Web Background Notification State
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'default';
  });

  // Phase 4 Item 3: Clinical & IEP Trend Analytics Timeframe State
  const [reportTimeframe, setReportTimeframe] = useState<'daily' | '7day' | '30day'>('daily');

  // Active remote alerts (only restore if active and recent < 3 mins old)
  const [activeAlerts, setActiveAlerts] = useState<CaregiverAlert[]>(() => {
    try {
      const raw = localStorage.getItem('beeyou_active_caregiver_alert');
      if (raw) {
        const parsed = JSON.parse(raw);
        const eventTime = parseTimestampMs(parsed?.timestamp || parsed?.sentAt);
        if (parsed?.status === 'active' && eventTime > 0 && (Date.now() - eventTime) < 180000) {
          return [parsed];
        }
        localStorage.removeItem('beeyou_active_caregiver_alert');
      }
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
    if (import.meta.env?.DEV) {
      if (typeof window !== 'undefined' && ((window as any).__beeyou_test_override_pairing || sessionStorage.getItem('__beeyou_test_override_pairing') === 'true')) {
        return;
      }
    }
    const code = getPairingCode() || pairingCode;
    if (code) {
      subscribeToCloudChannel(code);
      const fam = getStoredFamilyAccount();
      if (fam && fam.familyCode && fam.familyCode.toUpperCase() === code.toUpperCase()) {
        fetchCaregiverSession(code).then((session) => {
          if (session) {
            setLiveSession(session);
            setPairingStatus('connected');
          }
        });
      } else {
        pollPairingSessionStatus(code).then((session) => {
          if (!session) {
            setPairingStatus('disconnected');
          } else if (session.status === 'paired') {
            setPairingStatus('connected');
            if (session.targetFamilyCode) {
              setPairingCode(session.targetFamilyCode);
              setCodeState(session.targetFamilyCode);
            }
          } else if (session.status === 'awaiting_approval') {
            setPairingStatus('pending_approval');
          } else if (session.status === 'expired') {
            setPairingStatus('expired');
          } else if (session.status === 'rejected') {
            setPairingStatus('rejected');
          }
        });
      }
    }

    const unsubPairing = onDevicePairingEvent((event) => {
      if (event.type === 'DEVICE_PAIRED' || event.type === 'PAIRING_APPROVED') {
        const approvedCode = event.pairingCode || pairingCode;
        if (approvedCode) {
          setPairingCode(approvedCode);
          setCodeState(approvedCode);
          subscribeToCloudChannel(approvedCode);
        }
        setPairingStatus('connected');
        playChime('complete');
        triggerHaptic(30);
        showToast('Device pairing approved and connected!');
      } else if (event.type === 'PAIRING_REJECTED') {
        setPairingStatus('rejected');
        showToast('Pairing request was rejected.');
      } else if (event.type === 'DEVICE_UNLINKED') {
        setPairingStatus('disconnected');
        showToast('Pairing connection was revoked.');
      }
    });

    const unsubAlert = onCaregiverAlert((alert) => {
      if (alert) {
        setActiveAlerts((prev) => {
          const exists = prev.some((a) => a.id === alert.id);
          return exists ? prev : [alert, ...prev];
        });
        setAlertHistory(getAlertHistory());
        if (!alert.silent && alert.alertId !== 'sensory_overload' && alert.emotion !== 'sensory_overload') {
          playChime('alert');
          triggerHaptic('warning', true);
        }
        showToast(`Alert from ${alert.childName || childProfile?.name || 'Child'}: ${alert.label}`);

        // Phase 4 Item 2: Native Web Background Push Notification
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            const notif = new Notification(`Emergency SOS: ${alert.childName || childProfile?.name || 'Child'}`, {
              body: `${alert.label || 'SOS Alert'}${alert.note ? ` - ${alert.note}` : ' - Immediate assistance requested'}`,
              icon: '/favicon.ico',
              tag: alert.id,
            });
            notif.onclick = () => {
              window.focus();
              setActiveTab('alerts');
            };
          } catch (err) {
            console.warn('System push notification error:', err);
          }
        }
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
        if (pairingStatus === 'connected') {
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
        } else if (pairingStatus === 'pending_approval') {
          pollPairingSessionStatus(activeCode).then((session) => {
            if (session?.status === 'paired') {
              setPairingStatus('connected');
              if (session.targetFamilyCode) {
                setPairingCode(session.targetFamilyCode);
                setCodeState(session.targetFamilyCode);
              }
            } else if (session?.status === 'rejected') {
              setPairingStatus('rejected');
            } else if (session?.status === 'expired') {
              setPairingStatus('expired');
            }
          });
        }
      }
    }, 2500);

    return () => {
      unsubPairing();
      unsubAlert();
      unsubResolve();
      clearInterval(poll);
    };
  }, [pairingCode, childProfile?.name, pairingStatus]);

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

  const handleCopyInviteLink = () => {
    playChime('tap');
    triggerHaptic(15);
    const link = typeof window !== 'undefined'
      ? `${window.location.origin}/?role=caregiver&pair=${encodeURIComponent(pairingCode)}`
      : `https://beeyouapp.com/?role=caregiver&pair=${encodeURIComponent(pairingCode)}`;
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(link);
      setCopiedInviteLink(true);
      setTimeout(() => setCopiedInviteLink(false), 2000);
      showToast('Pairing invite link copied to clipboard.');
    }
  };

  // 1-Step Pairing: Connect to child code (or custom code from QR scanner)
  const handleConnectChildCode = async (e?: React.FormEvent, customCode?: string) => {
    if (e) e.preventDefault();
    const raw = customCode || inputChildCode;
    const clean = extractPairingCodeFromScan(raw).trim().toUpperCase();
    if (!clean || clean.length < 3) {
      showToast('Please enter a valid pairing code.');
      return;
    }

    setIsConnecting(true);
    playChime('tap');
    try {
      // 1. Check same-family account
      const fam = getStoredFamilyAccount();
      if (fam && fam.familyCode && fam.familyCode.toUpperCase() === clean) {
        const session = await fetchCaregiverSession(clean);
        if (session) {
          setPairingCode(clean);
          setCodeState(clean);
          setLiveSession(session);
          setPairingStatus('connected');
          subscribeToCloudChannel(clean);
          playChime('complete');
          triggerHaptic(30);
          showToast(`Connected to family ${clean}`);
          setInputChildCode('');
          return;
        }
      }

      // 2. Submit pairing request through authenticated pairing flow
      const res = await claimPairingSession({
        pairingCode: clean,
        claimerRole: 'caregiver',
        caregiverName: caregiverName || 'Caregiver',
        permissions: {
          receiveAlerts: true,
          receiveMood: true,
          receiveRoutines: true,
          canEditRoutines: canCaregiverEditRoutines(),
          canEditAac: canCaregiverEditAac(),
          allowLocationTag: false,
        },
      });

      if (!res.success) {
        if (res.message?.toLowerCase().includes('expired')) {
          setPairingStatus('expired');
          showToast('This pairing code has expired. Please ask for a new code.');
        } else if (res.message?.toLowerCase().includes('rejected')) {
          setPairingStatus('rejected');
          showToast('Pairing request was rejected.');
        } else if (res.message?.toLowerCase().includes('offline')) {
          setPairingStatus('failed');
          showToast('Device is offline. Check your network connection.');
        } else {
          setPairingStatus('failed');
          showToast(res.message || 'Invalid pairing code. No active device found.');
        }
        return;
      }

      if (res.status === 'paired') {
        setPairingCode(clean);
        setCodeState(clean);
        setPairingStatus('connected');
        subscribeToCloudChannel(clean);
        if (res.session) setLiveSession(res.session as any);
        playChime('complete');
        triggerHaptic(30);
        showToast(`Connected to device ${clean}`);
        setInputChildCode('');
      } else if (res.status === 'awaiting_approval') {
        setCodeState(clean);
        setPairingStatus('pending_approval');
        subscribeToCloudChannel(clean);
        showToast('Pairing request sent. Please tap Approve on the companion tablet.');
        setInputChildCode('');
      }
    } catch {
      setPairingStatus('failed');
      showToast('Could not link to device. Please verify the code.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnectDevice = () => {
    playChime('tap');
    unlinkCaregiverDevice();
    setPairingCode('');
    setCodeState('');
    setLiveSession(null);
    setPairingStatus('disconnected');
    showToast('Device unlinked.');
  };

  const handleSendQuickEncouragement = async (text: string) => {
    triggerHaptic(25);
    setIsSendingMsg(true);
    const activeCode = getPairingCode() || pairingCode;
    const profileKey = activeProfileId || (childProfile as any)?.id || 'default';
    const res = await sendCaregiverMessage(activeCode, text, caregiverName || 'Support Hub', '', undefined, 'caregiver', profileKey);
    setIsSendingMsg(false);
    if (res.deliveryStatus === 'failed') {
      showToast(`Delivery failed for: "${text}"`);
    } else {
      playChime('complete');
      showToast(`Sent: "${text}"`);
    }
  };

  const handleSendCustomMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMsgText.trim()) return;
    triggerHaptic(25);
    setIsSendingMsg(true);
    const activeCode = getPairingCode() || pairingCode;
    const profileKey = activeProfileId || (childProfile as any)?.id || 'default';
    const res = await sendCaregiverMessage(activeCode, customMsgText.trim(), caregiverName || 'Support Hub', '', undefined, 'caregiver', profileKey);
    setCustomMsgText('');
    setIsSendingMsg(false);
    if (res.deliveryStatus === 'failed') {
      showToast('Delivery failed. Message queued offline or server unreachable.');
    } else {
      playChime('complete');
      showToast('Message sent to child device.');
    }
  };

  const handleAcknowledgeAlert = async (alertId: string, replyText: string) => {
    playChime('tap');
    triggerHaptic(25);
    const activeCode = getPairingCode() || pairingCode;
    await acknowledgeCaregiverAlert(activeCode, caregiverName || 'Support Hub', replyText, 'im_here', alertId);
    await sendCaregiverMessage(activeCode, replyText, caregiverName || 'Support Hub', '', 'im_here', 'caregiver');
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
    const targetName = childProfile?.name || t('Child');
    const test = await sendTestCaregiverAlert(pairingCode, targetName);
    setActiveAlerts((prev) => [test, ...prev.filter((a) => a.id !== test.id)]);
    showToast(`Simulated test alert received for ${targetName}`);
  };

  // Status summaries with real-time sync fallbacks (Phase 2 Step 3)
  const todaySpoons = getTodaySpoonEntry();
  const currentRoutine = getCurrentTimeRoutine(routines) || routines[0];
  const editingRoutine: Routine =
    routines.find((r) => r.id === (selectedEditingRoutineId || currentRoutine?.id)) ||
    currentRoutine ||
    routines[0] ||
    ({
      id: 'routine-default',
      title: 'Daily Routine',
      category: 'morning',
      emoji: '',
      steps: [],
    } as Routine);
  const localCompletedSteps = currentRoutine?.steps?.filter((s) => s.completed).length || 0;
  const localTotalSteps = currentRoutine?.steps?.length || 0;

  // Real-time remote or local merge
  const displayRoutineTitle = liveSession?.routineProgress?.routineTitle || currentRoutine?.title || 'Daily Routine';
  const displayCompletedSteps = liveSession?.routineProgress?.completedSteps ?? localCompletedSteps;
  const displayTotalSteps = liveSession?.routineProgress?.totalSteps ?? localTotalSteps;
  const displayRoutinePct = displayTotalSteps > 0 ? Math.round((displayCompletedSteps / displayTotalSteps) * 100) : 0;
  const displayNextStepTitle =
    liveSession?.routineProgress?.currentStepTitle ??
    currentRoutine?.steps?.find((s) => !s.completed)?.title ??
    'All steps completed';
  const isRoutineLiveSynced = Boolean(liveSession?.routineProgress);

  const displaySpoonsRemaining = liveSession?.spoonsRemaining ?? (todaySpoons ? Math.max(0, todaySpoons.totalSpoons - todaySpoons.usedSpoons) : 8);
  const displayTotalSpoons = liveSession?.totalSpoons ?? todaySpoons?.totalSpoons ?? 12;
  const isSpoonsLiveSynced = liveSession?.spoonsRemaining !== undefined;
  const spoonPct = Math.round((displaySpoonsRemaining / Math.max(1, displayTotalSpoons)) * 100);

  const latestMood = moodJournalEntries && moodJournalEntries.length > 0 ? moodJournalEntries[0] : null;
  const displayMood = liveSession?.currentMood || latestMood?.customMood || latestMood?.primaryMood || 'Calm & Happy';
  const isMoodLiveSynced = Boolean(liveSession?.currentMood);

  // Health and medication adherence stats (Phase 2 Step 4)
  const totalMeds = medications?.length || 0;
  const takenMeds = medications?.filter((m) => (m.takenTimesToday?.length || 0) > 0).length || 0;
  const medAdherencePct = totalMeds > 0 ? Math.round((takenMeds / totalMeds) * 100) : 100;

  const isPaired = pairingStatus === 'connected' && Boolean(pairingCode);

  // Phase 4 Item 1: Remote Visual Schedule & Routine Editor Handlers
  const handleOpenRoutineEditor = (routineId?: string) => {
    if (!canCaregiverEditRoutines()) {
      showToast('View only: You do not have permission to edit routines.');
      return;
    }
    playChime('tap');
    triggerHaptic(15);
    const targetId = routineId || currentRoutine?.id || routines[0]?.id || 'routine-default';
    setSelectedEditingRoutineId(targetId);
    setShowRoutineEditor(true);
  };

  const handleAddRoutineStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCaregiverEditRoutines()) {
      showToast('View only: You do not have permission to edit routines.');
      return;
    }
    if (!newStepTitle.trim()) return;
    const targetRoutine: Routine =
      routines.find((r) => r.id === (selectedEditingRoutineId || currentRoutine?.id)) ||
      currentRoutine ||
      routines[0] ||
      ({
        id: `routine-${Date.now()}`,
        title: 'Daily Routine',
        category: 'morning',
        emoji: '',
        steps: [],
      } as Routine);

    const newStep: VisualScheduleStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: newStepTitle.trim(),
      durationMin: Number(newStepDuration) || 10,
      completed: false,
      emoji: '',
    };

    const updated: Routine = {
      ...targetRoutine,
      steps: [...(targetRoutine.steps || []), newStep],
    };

    updateRoutine(updated);
    setSelectedEditingRoutineId(updated.id);
    playChime('complete');
    triggerHaptic(20);
    setNewStepTitle('');
    showToast(`Added "${newStep.title}" to ${targetRoutine.title}. Synced to tablet.`);
  };

  const handleLoadStarterSchedule = () => {
    if (!canCaregiverEditRoutines()) {
      showToast('View only: You do not have permission to edit routines.');
      return;
    }
    const starterRoutine: Routine = {
      id: `routine-starter-${Date.now()}`,
      title: 'Daily Schedule',
      category: 'morning',
      emoji: '',
      steps: [
        { id: `step-${Date.now()}-1`, title: 'Morning stretch & wake up', durationMin: 5, completed: true, emoji: '' },
        { id: `step-${Date.now()}-2`, title: 'Brush teeth & wash face', durationMin: 5, completed: true, emoji: '' },
        { id: `step-${Date.now()}-3`, title: 'Sensory quiet break', durationMin: 10, completed: false, emoji: '' },
        { id: `step-${Date.now()}-4`, title: 'Pack school backpack', durationMin: 10, completed: false, emoji: '' },
      ],
    };
    updateRoutine(starterRoutine);
    setSelectedEditingRoutineId(starterRoutine.id);
    playChime('complete');
    triggerHaptic(25);
    showToast('Loaded starter schedule. Synced to tablet.');
  };

  const handleDeleteRoutineStep = (stepId: string) => {
    if (!canCaregiverEditRoutines()) {
      showToast('View only: You do not have permission to edit routines.');
      return;
    }
    const targetRoutine = routines.find((r) => r.id === (selectedEditingRoutineId || currentRoutine?.id)) || currentRoutine;
    if (!targetRoutine) return;

    const stepToDelete = targetRoutine.steps.find((s) => s.id === stepId);
    const updated: Routine = {
      ...targetRoutine,
      steps: targetRoutine.steps.filter((s) => s.id !== stepId),
    };

    updateRoutine(updated);
    playChime('tap');
    triggerHaptic(15);
    showToast(`Removed "${stepToDelete?.title || 'step'}". Synced to tablet.`);
  };

  const handleToggleStepRemote = (stepId: string) => {
    const targetRoutine = routines.find((r) => r.id === (selectedEditingRoutineId || currentRoutine?.id)) || currentRoutine;
    if (!targetRoutine) return;

    const updatedSteps = targetRoutine.steps.map((s) =>
      s.id === stepId ? { ...s, completed: !s.completed } : s
    );
    const toggledStep = updatedSteps.find((s) => s.id === stepId);

    const updated: Routine = {
      ...targetRoutine,
      steps: updatedSteps,
    };

    updateRoutine(updated);
    playChime(toggledStep?.completed ? 'complete' : 'tap');
    triggerHaptic(15);
    showToast(`Marked "${toggledStep?.title}" as ${toggledStep?.completed ? 'completed' : 'pending'}. Synced.`);
  };

  const handleResetRoutineSteps = () => {
    if (!canCaregiverEditRoutines()) {
      showToast('View only: You do not have permission to edit routines.');
      return;
    }
    const targetRoutine = routines.find((r) => r.id === (selectedEditingRoutineId || currentRoutine?.id)) || currentRoutine;
    if (!targetRoutine) return;

    const updated: Routine = {
      ...targetRoutine,
      steps: targetRoutine.steps.map((s) => ({ ...s, completed: false })),
    };

    updateRoutine(updated);
    playChime('tap');
    triggerHaptic(20);
    showToast(`Reset all steps for ${targetRoutine.title}. Synced.`);
  };

  // Phase 4 Item 2: Native Web Background Notification Handlers
  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('System notifications are not supported in this browser.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') {
        playChime('complete');
        triggerHaptic(20);
        showToast('Background push notifications enabled.');
        try {
          new Notification('BeeYou Emergency Alerts Active', {
            body: `Emergency notifications from ${childProfile?.name || 'Child'} will alert this device immediately.`,
            icon: '/favicon.ico',
          });
        } catch {}
      } else if (perm === 'denied') {
        showToast('Notification permission was blocked in browser settings.');
      }
    } catch (err) {
      console.error('Failed to request notification permission:', err);
    }
  };

  const handleSendTestSystemNotification = () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('System notifications not supported in this browser.');
      return;
    }
    if (Notification.permission !== 'granted') {
      handleRequestNotificationPermission();
      return;
    }
    playChime('alert');
    triggerHaptic('warning', true);
    try {
      const notif = new Notification(`Emergency SOS: ${childProfile?.name || 'Child'}`, {
        body: 'Help Requested: Sensory Overload. Immediate assistance needed.',
        icon: '/favicon.ico',
        tag: 'beeyou-test-notification',
      });
      notif.onclick = () => {
        window.focus();
        setActiveTab('alerts');
      };
      showToast('Test system notification dispatched.');
    } catch (err) {
      showToast('Could not fire system notification.');
    }
  };

  // Derives honest observational analytics strictly from actual stored data
  const getObservationalAnalytics = (days: 7 | 30) => {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const targetChildId = activeProfileId || (childProfile as any)?.id;

    let routineHistory: RoutineCompletionRecord[] = [];
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('beeyou_routine_completion_history') : null;
      if (raw) routineHistory = JSON.parse(raw);
    } catch {}
    const recentRoutines = Array.isArray(routineHistory)
      ? routineHistory.filter((r) => {
          if (!r.timestamp || r.timestamp < cutoff) return false;
          // Multi-child isolation: strictly scope records to the selected child
          const rPid = (r as any).childProfileId || (r as any).profileId;
          if (targetChildId && rPid) {
            return rPid === targetChildId;
          }
          // Older records without attribution remain unassigned and are excluded from child-specific calculations
          return false;
        })
      : [];

    const dayBuckets: { day: string; count: number }[] = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dayName = dayNames[d.getDay()];
      const dayDateStr = d.toISOString().split('T')[0];
      const count = recentRoutines.filter((r) => {
        if (r.dateStr) return r.dateStr === dayDateStr;
        const rDate = new Date(r.timestamp).toISOString().split('T')[0];
        return rDate === dayDateStr;
      }).length;
      if (days === 7 || i < 7) {
        dayBuckets.push({ day: dayName, count });
      }
    }

    let spoonEntries: SpoonBudgetEntry[] = [];
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('beeyou_spoon_entries') : null;
      if (raw) spoonEntries = JSON.parse(raw);
    } catch {}
    const recentSpoons = Array.isArray(spoonEntries)
      ? spoonEntries.filter((s) => {
          const t = new Date(s.date).getTime();
          if (isNaN(t) || t < cutoff) return false;
          const sPid = (s as any).childProfileId || (s as any).profileId;
          if (targetChildId && sPid) {
            return sPid === targetChildId;
          }
          return false;
        })
      : [];

    const recentAlerts = alertHistory.filter((a) => {
      const ts = typeof a.timestamp === 'number' ? a.timestamp : new Date(a.timestamp || 0).getTime();
      if (isNaN(ts) || ts < cutoff) return false;
      const aPid = a.childProfileId || a.profileId;
      if (targetChildId && aPid) {
        return aPid === targetChildId;
      }
      return false;
    });
    const resolvedAlerts = recentAlerts.filter((a) => a.status === 'resolved' || a.status === 'acknowledged');

    return {
      hasRoutineData: recentRoutines.length > 0,
      totalRoutinesCompleted: recentRoutines.length,
      dayBuckets: dayBuckets.slice(-7),
      hasSpoonData: recentSpoons.length > 0,
      spoonDaysLogged: recentSpoons.length,
      avgSpoonsRemaining: recentSpoons.length > 0
        ? Math.round(recentSpoons.reduce((acc, s) => acc + Math.max(0, s.totalSpoons - s.usedSpoons), 0) / recentSpoons.length)
        : 0,
      hasAlertData: recentAlerts.length > 0,
      totalAlertsLogged: recentAlerts.length,
      resolvedAlerts: resolvedAlerts.length,
    };
  };

  const stats7Day = getObservationalAnalytics(7);
  const stats30Day = getObservationalAnalytics(30);

  // Copy structured observational summary report to clipboard
  const handleCopyIEPReport = () => {
    playChime('complete');
    triggerHaptic(20);
    const childName = childProfile?.name || t('Primary Profile');
    const age = (childProfile as any)?.age || 8;
    const dateStr = new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    let reportLines: string[] = [];

    if (reportTimeframe === 'daily') {
      reportLines = [
        `BEEYOU FAMILY OBSERVATIONAL DAILY SUMMARY`,
        `Child Profile: ${childName} (Age ${age})`,
        `Date: ${dateStr}`,
        ``,
        `1. ROUTINE & TASK OBSERVATIONS`,
        `- Active Routine: ${displayRoutineTitle}`,
        `- Progress: ${displayCompletedSteps} of ${displayTotalSteps} steps (${displayRoutinePct}%)`,
        `- Next Scheduled Task: ${displayNextStepTitle}`,
        ``,
        `2. SENSORY ENERGY (SPOON THEORY CHECK-IN)`,
        `- Status: ${todaySpoons ? `${displaySpoonsRemaining} of ${displayTotalSpoons} spoons remaining (${spoonPct}%)` : 'No spoon check-in recorded for today.'}`,
        ``,
        `3. EMOTIONAL STATE & SUPPORT ALERTS`,
        `- Primary Observed State: ${displayMood}`,
        `- Safety & Distress Alerts: ${activeAlerts.length} active alerts (${alertHistory.length} recorded today)`,
        ``,
        `4. MEDICATION & HEALTH TRACKING`,
        `- Doses Administered Today: ${takenMeds} of ${totalMeds} scheduled (${medAdherencePct}%)`,
        ``,
        `--------------------------------------------------`,
        `Notice: Informational observational log for family coordination; not a clinical assessment, medical diagnosis, or formal IEP document.`,
        `Generated by BeeYou Family Support Hub`
      ];
    } else if (reportTimeframe === '7day') {
      const dailyBreakdown = stats7Day.dayBuckets.map((b) => `${b.day}: ${b.count}`).join(', ');
      reportLines = [
        `BEEYOU 7-DAY FAMILY OBSERVATIONAL SUMMARY`,
        `Child Profile: ${childName} (Age ${age})`,
        `Evaluation Period: 7-Day Assessment (Ending ${dateStr})`,
        ``,
        `1. ROUTINE ACTIVITY (7-DAY OBSERVATIONS)`,
        stats7Day.hasRoutineData
          ? `- Total Completed Routines: ${stats7Day.totalRoutinesCompleted}\n- Daily Completed: ${dailyBreakdown}`
          : `- Insufficient routine completion data recorded for this period.`,
        ``,
        `2. SENSORY CHECK-INS & SPOON CAPACITY`,
        stats7Day.hasSpoonData
          ? `- Check-in Days Logged: ${stats7Day.spoonDaysLogged} of 7 days\n- Average Spoons Remaining: ${stats7Day.avgSpoonsRemaining}`
          : `- Insufficient sensory check-in data recorded for this period.`,
        ``,
        `3. FAMILY SUPPORT ALERTS`,
        `- Alerts Logged: ${stats7Day.totalAlertsLogged} (${stats7Day.resolvedAlerts} resolved).`,
        ``,
        `--------------------------------------------------`,
        `Notice: Informational observational log for family coordination; not a clinical assessment, medical diagnosis, or formal IEP document.`,
        `Generated by BeeYou Family Support Hub`
      ];
    } else {
      reportLines = [
        `BEEYOU 30-DAY FAMILY OBSERVATIONAL SUMMARY`,
        `Child Profile: ${childName} (Age ${age})`,
        `Evaluation Period: 30-Day Longitudinal Review (Ending ${dateStr})`,
        ``,
        `1. ROUTINE ACTIVITY (30-DAY OBSERVATIONS)`,
        stats30Day.hasRoutineData
          ? `- Total Completed Routines: ${stats30Day.totalRoutinesCompleted}\n- Daily Average: ${(stats30Day.totalRoutinesCompleted / 30).toFixed(1)} routines/day`
          : `- Insufficient routine completion data recorded for this period.`,
        ``,
        `2. SENSORY CHECK-INS & REGULATION`,
        stats30Day.hasSpoonData
          ? `- Check-in Days Logged: ${stats30Day.spoonDaysLogged} of 30 days\n- Average Spoons Remaining: ${stats30Day.avgSpoonsRemaining}`
          : `- Insufficient sensory check-in data recorded for this period.`,
        ``,
        `3. FAMILY SUPPORT ALERTS`,
        `- Total Alerts Logged: ${stats30Day.totalAlertsLogged} (${stats30Day.resolvedAlerts} resolved).`,
        ``,
        `--------------------------------------------------`,
        `Notice: Informational observational log for family coordination; not a clinical assessment, medical diagnosis, or formal IEP document.`,
        `Generated by BeeYou Family Support Hub`
      ];
    }

    const fullText = reportLines.join('\n');
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(fullText);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2500);
      showToast(`${reportTimeframe === 'daily' ? 'Daily' : reportTimeframe === '7day' ? '7-Day' : '30-Day'} Observational Summary copied to clipboard.`);
    }
  };

  // Dedicated Print Report Handler with high-contrast formatting and layout commit
  const handlePrintReport = () => {
    playChime('star');
    triggerHaptic(20);
    // Allow brief tick to guarantee layout recalculation prior to print dialog
    setTimeout(() => {
      window.print();
    }, 100);
  };

  // Handle Security PIN Update (Phase 3 Option 2)
  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);

    if (newPinInput.length !== 4 || !/^\d{4}$/.test(newPinInput)) {
      setPinError('New PIN must be exactly 4 digits (0-9).');
      return;
    }
    if (newPinInput !== confirmPinInput) {
      setPinError('New PIN and confirmation do not match.');
      return;
    }

    setIsSavingPin(true);
    try {
      const stored = getSyncSecureCaregiverPin();
      if (stored) {
        const check = await verifyPin(currentPinInput, stored);
        if (!check.valid) {
          setPinError(check.error || 'Current PIN is incorrect.');
          setIsSavingPin(false);
          return;
        }
      }

      const hashed = await hashPin(newPinInput);
      await saveSecureCaregiverPin(hashed);
      playChime('complete');
      triggerHaptic(30);
      showToast(t('Support Hub Security PIN updated.'));
      setShowChangePin(false);
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
    } catch {
      setPinError('Could not update PIN. Please try again.');
    } finally {
      setIsSavingPin(false);
    }
  };

  // Notification Audio Preferences
  const handleUpdateAudioPref = (pref: 'chime' | 'gentle' | 'silent') => {
    setAlertAudioPref(pref);
    try {
      localStorage.setItem('beeyou_alert_audio_pref', pref);
    } catch {}
    if (pref === 'chime') playChime('alert');
    else if (pref === 'gentle') playChime('tap');
    triggerHaptic(15);
    showToast(`Alert tone set to: ${pref === 'silent' ? 'Silent (Haptic Only)' : pref === 'gentle' ? 'Gentle Chime' : 'Audible Siren'}`);
  };

  const handleToggleStickyBanner = () => {
    const next = !stickyBannerEnabled;
    setStickyBannerEnabled(next);
    try {
      localStorage.setItem('beeyou_sticky_banner_pref', String(next));
    } catch {}
    playChime('tap');
    showToast(`Persistent emergency banner ${next ? 'enabled' : 'disabled'}.`);
  };

  return (
    <div 
      data-high-contrast={settings?.highContrast ? 'true' : 'false'}
      data-dyslexia={settings?.dyslexiaFont ? 'true' : 'false'}
      data-text-size={settings?.textSize || 'standard'}
      data-reduce-motion={settings?.reduceMotion ? 'true' : 'false'}
      data-large-targets={settings?.largeButtonMode ? 'true' : 'false'}
      className={`h-[100dvh] max-h-[100dvh] w-full bg-[#FAF8F5] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-amber-400 selection:text-slate-950 transition-colors duration-300 relative overflow-y-auto overflow-x-hidden overscroll-y-contain [webkit-overflow-scrolling:touch] support-hub-root ${a11yClasses} print:bg-white print:text-slate-900 print:min-h-0 print:overflow-visible`}
    >
      {/* Toast Notification Banner */}
      {successBanner && (
        <div className="no-print print:hidden fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92%] px-4 py-3 rounded-2xl bg-slate-900/95 dark:bg-amber-400 text-white dark:text-slate-950 shadow-xl backdrop-blur-md flex items-center justify-between gap-3 text-sm font-bold animate-in fade-in slide-in-from-top-2 duration-200">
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
      <header className="no-print print:hidden sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-stone-200/80 dark:border-slate-800/80 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2.5 sm:pb-3 px-2.5 sm:px-6 transition-colors duration-300">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-1.5 sm:gap-4">
          {/* Left: Active Profile Indicator & Switcher */}
          <div className="min-w-0 flex items-center gap-1.5 sm:gap-3 flex-1">
            {/* Clean Monogram Avatar */}
            <div className="relative shrink-0">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-400/80 flex items-center justify-center text-sm sm:text-lg font-black text-amber-900 dark:text-amber-200 shadow-2xs">
                {(childProfile?.name || 'P').charAt(0).toUpperCase()}
              </div>
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900"
                title="Live Sync Active"
              />
            </div>

            {/* Profile Info */}
            <div className="flex flex-col justify-center min-w-0">
              <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 truncate max-w-[85px] xs:max-w-[120px] sm:max-w-none">
                  {caregiverName ? `${caregiverName} • ${t('Supporting')}` : t('Supporting')}
                </span>
                <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9px] sm:text-[10px] font-black shrink-0">
                  {t('Live')}
                </span>
              </div>
              <h1 className="text-xs sm:text-base font-black tracking-tight text-slate-900 dark:text-white truncate max-w-[85px] xs:max-w-[120px] sm:max-w-[200px]">
                {childProfile?.name || t('Primary Profile')}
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
              className="ml-0.5 sm:ml-2 flex items-center gap-1 px-2 py-1.5 sm:px-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition active:scale-95 cursor-pointer border border-stone-200/80 dark:border-slate-700 shadow-2xs shrink-0"
              title={t('Switch active profile')}
              aria-label={t('Switch Profiles')}
            >
              <ProfilesCustomIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">{t('Switch')}</span>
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

          {/* Right: Guides Directory & Return to Main App Button */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setShowTourDirectoryModal(true);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl bg-white dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 active:scale-95 text-amber-950 dark:text-amber-200 font-extrabold text-xs sm:text-sm border border-amber-300 dark:border-amber-700 shadow-xs transition-all cursor-pointer shrink-0"
              title={t('Interactive Feature Guides')}
              aria-label={t('Interactive Feature Guides')}
            >
              <Compass className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">{t('Guides')}</span>
            </button>

            <button
              type="button"
              onClick={handleReturnToChild}
              className="flex items-center gap-1 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer shrink-0"
              title={t('Return to Main App')}
              aria-label={t('Return to Main App')}
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">{t('Main App')}</span>
              <span className="inline sm:hidden font-black text-[11px]">{t('App')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* MULTI-CHILD PROFILE QUICK SWITCHER STRIP (Shown when caregiver supports > 1 child) */}
      {savedProfiles && savedProfiles.length > 1 && (
        <div className="no-print print:hidden bg-stone-100/90 dark:bg-slate-900/90 border-b border-stone-200/80 dark:border-slate-800/80 py-2 px-3 sm:px-6">
          <div className="max-w-6xl mx-auto w-full flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[10px] sm:text-xs font-black text-stone-500 dark:text-stone-400 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-amber-600" />
              {t('Profiles')}:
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
              <span>+ {t('Add')}</span>
            </button>
          </div>
        </div>
      )}

      {/* URGENT SOS ALERT BANNER (Visible on all tabs when emergency is active) */}
      {activeAlerts.length > 0 && activeTab !== 'alerts' && stickyBannerEnabled && (
        <div className="no-print print:hidden bg-rose-600 text-white px-4 py-2.5 shadow-md flex items-center justify-between gap-3 text-xs sm:text-sm font-black animate-in fade-in">
          <div className="flex items-center gap-2 truncate">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">
              Alert: Live SOS from {activeAlerts[0].childName || childProfile?.name || 'Child'} — {activeAlerts[0].label}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleResolveAlert(activeAlerts[0].id)}
              className="px-2.5 py-1 bg-white/20 hover:bg-white/30 text-white font-bold rounded-xl text-xs transition active:scale-95 cursor-pointer"
            >
              {t('Dismiss')}
            </button>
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
        </div>
      )}

      {/* MAIN BODY CONTENT AREA */}
      <main className="print-report-main flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-32 lg:pb-12 print:p-0 print:m-0 print:max-w-none print:w-full">
        {/* ======================================================== */}
        {/* TAB 1: HOME FEED (Live Status & Daily Support) */}
        {/* ======================================================== */}
        {activeTab === 'home' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Tablet/Desktop Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {/* Card 1: Active Routine Status (Live Tracking) */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      Active Routine
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isRoutineLiveSynced && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-black">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Synced
                        </span>
                      )}
                      <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                        {displayRoutinePct}% Done
                      </span>
                    </div>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    {displayRoutineTitle}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-slate-400 mt-1">
                    {displayCompletedSteps} of {displayTotalSteps} steps completed today
                  </p>

                  {/* Visual Progress Bar */}
                  <div className="w-full bg-stone-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden mt-3">
                    <div
                      className="bg-amber-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(5, displayRoutinePct)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800/80 flex items-center justify-between text-xs gap-2">
                  <div className="truncate mr-1">
                    <span className="text-stone-500 dark:text-slate-400">Next: </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                      {displayNextStepTitle}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenRoutineEditor(currentRoutine?.id)}
                    className="px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/80 text-amber-950 dark:text-amber-200 font-extrabold text-xs transition active:scale-95 flex items-center gap-1 shrink-0 cursor-pointer border border-amber-300 dark:border-amber-800/60 shadow-2xs"
                    title="Open remote visual schedule editor"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit Schedule</span>
                  </button>
                </div>
              </div>

              {/* Card 2: Spoon Energy Battery (Live Tracking) */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                      <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
                      Spoon Energy
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isSpoonsLiveSynced && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-black">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Synced
                        </span>
                      )}
                      <span
                        className={`text-xs font-extrabold px-2 py-0.5 rounded-lg ${
                          displaySpoonsRemaining <= 3
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {displaySpoonsRemaining <= 3 ? 'Low Energy' : 'Good Energy'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                      {displaySpoonsRemaining}
                    </span>
                    <span className="text-xs font-bold text-stone-500 dark:text-slate-400">
                      / {displayTotalSpoons} spoons left ({spoonPct}%)
                    </span>
                  </div>

                  {/* Spoon icon pills */}
                  <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                    {Array.from({ length: Math.max(1, displayTotalSpoons) }).map((_, i) => {
                      const isActive = i < displaySpoonsRemaining;
                      return (
                        <div
                          key={i}
                          className={`w-3 h-5 rounded-md transition-all ${
                            isActive
                              ? displaySpoonsRemaining <= 3
                                ? 'bg-rose-500 shadow-2xs'
                                : 'bg-emerald-500 shadow-2xs'
                              : 'bg-stone-200 dark:bg-slate-800 opacity-60'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-stone-500 dark:text-slate-400">Sensory pacing:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {displaySpoonsRemaining <= 3 ? 'Sensory break recommended' : 'Balanced pace'}
                  </span>
                </div>
              </div>

              {/* Card 3: Mood & Emotional State (Live Tracking) */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                      <Smile className="w-3.5 h-3.5 text-blue-500" />
                      Current Feeling
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isMoodLiveSynced && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-[10px] font-black">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                          Synced
                        </span>
                      )}
                      <span className="text-xs font-bold text-stone-400">
                        {latestMood ? 'Recorded today' : 'Default'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-300 shrink-0">
                      <Smile className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white capitalize">
                        {displayMood}
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {latestMood?.notes || 'Feeling regulated and ready'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-stone-500 dark:text-slate-400">Regulation status:</span>
                  <span className={`font-bold ${displaySpoonsRemaining <= 3 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {displaySpoonsRemaining <= 3 ? 'Recovery Window' : 'Comfort Zone'}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Support Hub Messaging & Activity Inbox */}
            <SupportHubMessagingInbox
              childName={childProfile?.name || 'Child'}
              profileId={activeProfileId || (childProfile as any)?.id || 'default'}
              pairingCode={pairingCode}
              isSendingMsg={isSendingMsg}
              onSendMessage={async (text, existingId) => {
                setIsSendingMsg(true);
                try {
                  const activeCode = getPairingCode() || pairingCode;
                  const profileKey = activeProfileId || (childProfile as any)?.id || 'default';
                  const res = await sendCaregiverMessage(
                    activeCode,
                    text,
                    caregiverName || 'Support Hub',
                    '',
                    undefined,
                    'caregiver',
                    profileKey,
                    existingId
                  );
                  if (res && res.deliveryStatus !== 'failed') {
                    setSuccessBanner(`Sent to ${childProfile?.name || 'Child'}: "${text}"`);
                    setTimeout(() => setSuccessBanner(null), 3500);
                  }
                  return res;
                } catch (e) {
                  console.error('Failed to send message:', e);
                  return { deliveryStatus: 'failed' };
                } finally {
                  setIsSendingMsg(false);
                }
              }}
              alertHistory={alertHistory}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: ALERTS & SOS CENTER (STEP 1 & STEP 2) */}
        {/* ======================================================== */}
        {activeTab === 'alerts' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* 30-SECOND GUIDED PAIRING WIZARD */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5" />
                      Quick Device Pairing (3-Step Guide)
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                    Connect Phone & Tablet in 30 Seconds
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  {pairingStatus === 'connected' && pairingCode ? (
                    <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs font-black text-emerald-800 dark:text-emerald-300">
                        Connected: {pairingCode}
                      </span>
                      <button
                        type="button"
                        onClick={handleDisconnectDevice}
                        className="ml-1 text-xs text-rose-600 hover:text-rose-700 font-bold cursor-pointer"
                        title="Unlink device"
                      >
                        Unlink
                      </button>
                    </div>
                  ) : pairingStatus === 'pending_approval' ? (
                    <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                      <span>Pending Approval ({pairingCode || 'Device'})</span>
                      <button
                        type="button"
                        onClick={handleDisconnectDevice}
                        className="ml-1 text-xs text-stone-500 hover:text-stone-700 font-bold cursor-pointer"
                        title="Cancel request"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : pairingStatus === 'expired' ? (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span>Code Expired</span>
                    </div>
                  ) : pairingStatus === 'rejected' ? (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span>Pairing Rejected</span>
                    </div>
                  ) : pairingStatus === 'failed' ? (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span>Connection Failed</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-stone-400" />
                      <span>Not Linked</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 3 Step Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
                {/* Step 1: On Child's Tablet */}
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/80 dark:border-slate-700/80 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-amber-200 dark:bg-amber-900 text-amber-950 dark:text-amber-200 font-black text-xs flex items-center justify-center">
                        1
                      </span>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">
                        On Child's Tablet
                      </h4>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                      Open BeeYou on {childProfile?.name || t('Child')}'s tablet. The pairing code is displayed in the top bar or under Caregiver PIN.
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-stone-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 border border-stone-200 dark:border-slate-700 cursor-pointer shadow-2xs"
                    >
                      <QrCode className="w-3.5 h-3.5 text-amber-600" />
                      <span>View QR Code</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyInviteLink}
                      className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-stone-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 border border-stone-200 dark:border-slate-700 cursor-pointer shadow-2xs"
                    >
                      {copiedInviteLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Link className="w-3.5 h-3.5 text-blue-500" />}
                      <span>{copiedInviteLink ? 'Link Copied' : 'Copy Invite Link'}</span>
                    </button>
                  </div>
                </div>

                {/* Step 2: Enter Code or Scan */}
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/80 dark:border-slate-700/80 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-blue-200 dark:bg-blue-900 text-blue-950 dark:text-blue-200 font-black text-xs flex items-center justify-center">
                        2
                      </span>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">
                        Enter Code or Scan
                      </h4>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                      Type the code from the tablet screen, or scan its QR code using your phone camera.
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <form onSubmit={handleConnectChildCode} className="flex gap-1.5">
                      <input
                        type="text"
                        value={inputChildCode}
                        onChange={(e) => setInputChildCode(e.target.value.toUpperCase())}
                        placeholder="e.g. BEE-K7P492"
                        maxLength={10}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs font-mono uppercase tracking-wider text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                      <button
                        type="submit"
                        disabled={isConnecting || !inputChildCode.trim()}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 font-bold text-xs transition active:scale-95 disabled:opacity-50 shrink-0 cursor-pointer"
                      >
                        {isConnecting ? '...' : 'Connect'}
                      </button>
                    </form>

                    <button
                      type="button"
                      onClick={() => setShowScannerModal(true)}
                      className="w-full py-2 px-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-800 dark:text-blue-300 text-xs font-bold transition flex items-center justify-center gap-1.5 border border-blue-200 dark:border-blue-800 cursor-pointer shadow-2xs"
                    >
                      <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Scan with Camera</span>
                    </button>
                  </div>
                </div>

                {/* Step 3: Verify & Practice */}
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/80 dark:border-slate-700/80 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-emerald-200 dark:bg-emerald-900 text-emerald-950 dark:text-emerald-200 font-black text-xs flex items-center justify-center">
                        3
                      </span>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">
                        Verify & Practice
                      </h4>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                      Rehearse an emergency SOS so both of you know what happens before an actual emergency occurs.
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowPracticeDrill(true)}
                      className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                      <span>{hasCompletedDrill ? 'Re-run Practice Drill' : 'Run Practice SOS Drill'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTriggerTestAlert}
                      className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-stone-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 border border-stone-200 dark:border-slate-700 cursor-pointer shadow-2xs"
                    >
                      <Bell className="w-3.5 h-3.5 text-stone-500" />
                      <span>Send Test Alert</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* PRACTICE SOS DRILL STATUS CARD */}
            {hasCompletedDrill ? (
              <div className="p-4 rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-emerald-950 dark:text-emerald-100">
                      Emergency SOS Drill Verified
                    </h4>
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-0.5">
                      Both devices tested and ready for real emergencies. You can re-run the rehearsal anytime.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPracticeDrill(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-emerald-100 dark:hover:bg-slate-800 text-emerald-800 dark:text-emerald-300 text-xs font-black border border-emerald-300 dark:border-emerald-700 transition cursor-pointer shrink-0"
                >
                  Re-run Drill
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-amber-950 dark:text-amber-100">
                      First Time? Run a 1-Minute Practice Drill
                    </h4>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                      Rehearse an emergency alert with {childProfile?.name || t('Child')} with zero stress so you both know what happens.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPracticeDrill(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer shrink-0 shadow-xs flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Start Practice Drill</span>
                </button>
              </div>
            )}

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
        {/* ======================================================== */}
        {/* TAB 3: CLINICAL & IEP DAILY REPORT & MULTI-DAY TRENDS (PHASE 2 & PHASE 4 ITEM 3) */}
        {/* ======================================================== */}
        {activeTab === 'reports' && (
          <div id="caregiver-report-printable-area" className="support-hub-printable space-y-6 animate-in fade-in duration-200 print:space-y-4 print:p-0">
            {/* Header with Export & Print */}
            <div className="no-print print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Clinical & IEP Documentation
                  </span>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-300">
                    {reportTimeframe === 'daily' ? 'Daily Summary' : reportTimeframe === '7day' ? '7-Day Trend' : '30-Day Evaluation'}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {reportTimeframe === 'daily'
                    ? 'Daily Progress & Therapy Report'
                    : reportTimeframe === '7day'
                    ? '7-Day Clinical Trend & IEP Analytics'
                    : '30-Day Longitudinal IEP Evaluation'}
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                  Profile: {childProfile?.name || t('Primary Profile')} • {reportTimeframe === 'daily'
                    ? new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
                    : reportTimeframe === '7day'
                    ? 'Last 7 Days (Comprehensive Schedule & Sensory Pacing)'
                    : '30-Day IEP Progress & Accommodation Review'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyIEPReport}
                  className="px-3.5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-xs"
                  title="Copy formatted observational summary for family records"
                >
                  {copiedReport ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>
                    {copiedReport
                      ? 'Copied Summary'
                      : reportTimeframe === 'daily'
                      ? 'Copy Daily Summary'
                      : reportTimeframe === '7day'
                      ? 'Copy 7-Day Summary'
                      : 'Copy 30-Day Summary'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-stone-200 dark:border-slate-700 font-bold text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-2xs"
                  title="Print observational summary or export to PDF"
                >
                  <Printer className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="hidden sm:inline">Print Report</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playChime('tap');
                    triggerHaptic(15);
                    openPrintSchedule({ mode: 'checklist' });
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-stone-200 dark:border-slate-700 font-bold text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-2xs"
                  title="Open Print & Export Studio"
                >
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="hidden md:inline">Print Studio</span>
                </button>
              </div>
            </div>

            {/* Dedicated Print-Only Official Document Header */}
            <div className="hidden print:block pb-4 mb-4 border-b-2 border-stone-800">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-600">
                      BeeYou Support Hub
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-300">
                      FAMILY OBSERVATIONAL RECORD
                    </span>
                  </div>
                  <h1 className="text-xl font-black text-slate-900 mt-1">
                    {reportTimeframe === 'daily'
                      ? 'Daily Observational Progress Report'
                      : reportTimeframe === '7day'
                      ? '7-Day Family Observational Trends'
                      : '30-Day Longitudinal Progress Review'}
                  </h1>
                  <p className="text-xs text-stone-600 mt-0.5 font-medium">
                    Profile: <strong className="text-slate-900">{childProfile?.name || t('Primary Profile')}</strong> (Age {(childProfile as any)?.age || 8}) • Generated: {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Evaluation Scope</span>
                  <div className="text-sm font-black text-slate-900">
                    {reportTimeframe === 'daily' ? 'Daily Summary' : reportTimeframe === '7day' ? 'Last 7 Days' : '30-Day Review'}
                  </div>
                </div>
              </div>
            </div>

            {/* Timeframe Selector Pills (Phase 4 Item 3) */}
            <div className="no-print print:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {[
                { id: 'daily', label: 'Daily Summary' },
                { id: '7day', label: '7-Day Trends' },
                { id: '30day', label: '30-Day Progress' },
              ].map((tab) => {
                const isSel = reportTimeframe === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      triggerHaptic(10);
                      setReportTimeframe(tab.id as any);
                    }}
                    className={`px-3.5 py-1.5 rounded-2xl text-xs font-black transition active:scale-95 shrink-0 cursor-pointer border ${
                      isSel
                        ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:border-blue-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* ======================================================== */}
            {/* VIEW A: DAILY SUMMARY (TODAY) */}
            {/* ======================================================== */}
            {reportTimeframe === 'daily' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* 4 Clinical Metric Scorecards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {/* Scorecard 1: Routine Independence */}
                  <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
                          <CheckCheck className="w-3.5 h-3.5" />
                          Routine Autonomy
                        </span>
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                          {displayRoutinePct >= 80 ? 'Independent' : 'In Progress'}
                        </span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                        {displayRoutinePct}%
                      </div>
                      <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                        {displayCompletedSteps} of {displayTotalSteps} steps completed
                      </p>
                    </div>
                    <div className="w-full bg-stone-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-amber-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(5, displayRoutinePct)}%` }}
                      />
                    </div>
                  </div>

                  {/* Scorecard 2: Spoon Energy Reserve */}
                  <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <BatteryCharging className="w-3.5 h-3.5" />
                          Sensory Energy
                        </span>
                        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                          displaySpoonsRemaining <= 3
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}>
                          {displaySpoonsRemaining <= 3 ? 'Depleted' : 'Comfort Zone'}
                        </span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                        {displaySpoonsRemaining}
                        <span className="text-sm font-bold text-stone-400 ml-1">/ {displayTotalSpoons}</span>
                      </div>
                      <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                        {spoonPct}% daily capacity remaining
                      </p>
                    </div>
                    <div className="w-full bg-stone-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-3">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          displaySpoonsRemaining <= 3 ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(5, spoonPct)}%` }}
                      />
                    </div>
                  </div>

                  {/* Scorecard 3: Emotional Regulation */}
                  <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1">
                          <Smile className="w-3.5 h-3.5" />
                          Emotional State
                        </span>
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                          {activeAlerts.length === 0 ? 'Comfort' : 'Alert'}
                        </span>
                      </div>
                      <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                        {displayMood}
                      </div>
                      <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                        {activeAlerts.length === 0 ? '0 active safety alerts' : `${activeAlerts.length} urgent attention alert`}
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-stone-100 dark:border-slate-800 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                      {alertHistory.length} incident(s) safely resolved
                    </div>
                  </div>

                  {/* Scorecard 4: Medication Adherence */}
                  <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                          <Pill className="w-3.5 h-3.5" />
                          Medication
                        </span>
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                          {totalMeds === 0 ? 'No Rx' : takenMeds >= totalMeds ? 'Complete' : 'Pending'}
                        </span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                        {medAdherencePct}%
                      </div>
                      <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                        {takenMeds} of {totalMeds} doses administered
                      </p>
                    </div>
                    <div className="w-full bg-stone-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(5, medAdherencePct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Formatted Family Observational Daily Summary Note Card */}
                <div className="p-5 sm:p-6 rounded-3xl bg-stone-100 dark:bg-slate-900/90 border border-stone-300/80 dark:border-slate-700 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-amber-600" />
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        Family Observational Daily Summary Box
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyIEPReport}
                      className="no-print print:hidden px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition active:scale-95 cursor-pointer border border-stone-200 dark:border-slate-700 flex items-center gap-1.5 shadow-2xs"
                    >
                      {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedReport ? 'Copied' : 'Copy Note'}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 space-y-1.5 leading-relaxed selection:bg-amber-400 selection:text-slate-950 overflow-x-auto">
                    <div className="text-stone-400 font-bold pb-1 border-b border-stone-100 dark:border-slate-800">
                      --- BEEYOU FAMILY OBSERVATIONAL DAILY SUMMARY ---
                    </div>
                    <div><span className="text-stone-500">Profile:</span> <span className="font-bold">{childProfile?.name || t('Primary Profile')}</span> (Age {(childProfile as any)?.age || 8})</div>
                    <div><span className="text-stone-500">Date:</span> {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
                    <div className="pt-1"><span className="text-stone-500">1. Routine Independence:</span> {displayRoutinePct}% ({displayCompletedSteps}/{displayTotalSteps} steps completed) — {displayRoutinePct >= 80 ? 'High autonomy demonstrated' : 'Supported schedule in progress'}.</div>
                    <div><span className="text-stone-500">2. Sensory Energy:</span> {displaySpoonsRemaining}/{displayTotalSpoons} spoons remaining ({spoonPct}% capacity) — {displaySpoonsRemaining <= 3 ? 'Recovery break required' : 'Optimal regulation maintained'}.</div>
                    <div><span className="text-stone-500">3. Emotional State:</span> {displayMood} • {activeAlerts.length} active alerts.</div>
                    <div><span className="text-stone-500">4. Medication Adherence:</span> {takenMeds}/{totalMeds} scheduled doses logged ({medAdherencePct}%).</div>
                    <div><span className="text-stone-500">5. Notice:</span> Informational observational log for family coordination; not a clinical assessment or medical diagnosis.</div>
                    <div className="text-stone-400 font-bold pt-1 border-t border-stone-100 dark:border-slate-800">
                      -------------------------------------------
                    </div>
                  </div>
                </div>

                {/* Detailed Panels: Routine Steps & Medication Administration */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  {/* Routine Step Breakdown */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Routine Schedule Breakdown
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-500 dark:text-slate-400 truncate max-w-[120px]">
                          {displayRoutineTitle}
                        </span>
                        {canCaregiverEditRoutines() ? (
                          <button
                            type="button"
                            onClick={() => handleOpenRoutineEditor(currentRoutine?.id)}
                            className="no-print print:hidden px-2 py-0.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 font-bold text-[11px] transition active:scale-95 flex items-center gap-1 cursor-pointer border border-amber-300 dark:border-amber-800"
                            title="Edit Schedule"
                          >
                            <Edit3 className="w-2.5 h-2.5" />
                            <span>Edit</span>
                          </button>
                        ) : (
                          <span className="no-print print:hidden px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-slate-800 text-stone-500 dark:text-slate-400 font-bold text-[11px] flex items-center gap-1 border border-stone-200 dark:border-slate-700">
                            <Lock className="w-2.5 h-2.5" />
                            <span>View Only</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 mt-2">
                      {currentRoutine?.steps && currentRoutine.steps.length > 0 ? (
                        currentRoutine.steps.map((st, sIdx) => (
                          <div
                            key={st.id || sIdx}
                            className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2.5 truncate mr-2">
                              <div
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                                  st.completed
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-stone-200 dark:bg-slate-700 text-stone-600 dark:text-slate-300'
                                }`}
                              >
                                {st.completed ? '✓' : sIdx + 1}
                              </div>
                              <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{st.title}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {(st.durationMin || (st as any).durationMinutes) && (
                                <span className="text-[10px] text-stone-400">{st.durationMin || (st as any).durationMinutes}m</span>
                              )}
                              <span className={`font-black text-[11px] ${st.completed ? 'text-emerald-600' : 'text-stone-400'}`}>
                                {st.completed ? 'Completed' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-stone-500 dark:text-slate-400 pt-2">
                          No routine steps scheduled for today.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Health & Medication Administration */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                        <Pill className="w-3.5 h-3.5" />
                        Medication Administration
                      </span>
                      <span className="text-xs font-bold text-stone-500 dark:text-slate-400">
                        {takenMeds}/{totalMeds} Doses
                      </span>
                    </div>

                    {medications && medications.length > 0 ? (
                      <div className="space-y-2 mt-2">
                        {medications.map((m) => {
                          const isTaken = (m.takenTimesToday?.length || 0) > 0;
                          return (
                            <div
                              key={m.id}
                              className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                            >
                              <div>
                                <div className="font-bold text-slate-800 dark:text-slate-200">{m.name}</div>
                                <div className="text-[10px] text-stone-500">
                                  {m.dosage} {m.unit || 'dose'} • {m.times?.join(', ') || 'Scheduled'}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  playChime('complete');
                                  triggerHaptic(20);
                                  takeMedicationDose(m.id);
                                  showToast(`Logged dose for: ${m.name}`);
                                }}
                                className={`px-3 py-1.5 rounded-xl font-extrabold text-xs transition active:scale-95 cursor-pointer flex items-center gap-1 ${
                                  isTaken
                                    ? 'bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                }`}
                              >
                                {isTaken ? <Check className="w-3 h-3" /> : null}
                                <span>{isTaken ? 'Dose Logged' : 'Log Dose'}</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-stone-50 dark:bg-slate-800/60 text-center">
                        <p className="text-xs text-stone-500 dark:text-slate-400">
                          No active medications scheduled. Add daily reminders in settings to track medical adherence.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Chronological Daily Timeline */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-amber-500" />
                      Chronological Daily Timeline
                    </span>
                    <span className="text-[11px] font-bold text-stone-400">
                      Today's Milestones
                    </span>
                  </div>

                  <div className="space-y-3 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-stone-200 dark:before:bg-slate-800">
                    {/* Event 1: Morning Schedule Started */}
                    <div className="flex items-start gap-3 relative">
                      <div className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-[10px] font-black shrink-0 ring-4 ring-white dark:ring-slate-900">
                        <Clock className="w-3 h-3" />
                      </div>
                      <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">Active Routine Progress</span>
                          <span className="text-[10px] text-stone-400 font-mono">Today</span>
                        </div>
                        <p className="text-xs text-stone-600 dark:text-slate-400 mt-0.5">
                          Completed {displayCompletedSteps} of {displayTotalSteps} steps ({displayRoutinePct}% finished). Next: {displayNextStepTitle}.
                        </p>
                      </div>
                    </div>

                    {/* Event 2: Mood Check-in */}
                    <div className="flex items-start gap-3 relative">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 ring-4 ring-white dark:ring-slate-900">
                        <Smile className="w-3 h-3" />
                      </div>
                      <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">Observed Emotional Regulation</span>
                          <span className="text-[10px] text-stone-400 font-mono">Current</span>
                        </div>
                        <p className="text-xs text-stone-600 dark:text-slate-400 mt-0.5">
                          State recorded as "{displayMood}". {displaySpoonsRemaining} of {displayTotalSpoons} spoons remaining.
                        </p>
                      </div>
                    </div>

                    {/* Event 3: Medication Check */}
                    <div className="flex items-start gap-3 relative">
                      <div className="w-6 h-6 rounded-full bg-indigo-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 ring-4 ring-white dark:ring-slate-900">
                        <Pill className="w-3 h-3" />
                      </div>
                      <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">Health & Medication Log</span>
                          <span className="text-[10px] text-stone-400 font-mono">Adherence</span>
                        </div>
                        <p className="text-xs text-stone-600 dark:text-slate-400 mt-0.5">
                          {totalMeds > 0 ? `${takenMeds} of ${totalMeds} doses administered on schedule.` : 'No scheduled medications required today.'}
                        </p>
                      </div>
                    </div>

                    {/* Event 4: Safety & SOS Status */}
                    <div className="flex items-start gap-3 relative">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ring-4 ring-white dark:ring-slate-900 ${
                        activeAlerts.length > 0 ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
                      }`}>
                        {activeAlerts.length > 0 ? <AlertTriangle className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                      </div>
                      <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">Safety Status</span>
                          <span className="text-[10px] text-stone-400 font-mono">Real-time</span>
                        </div>
                        <p className="text-xs text-stone-600 dark:text-slate-400 mt-0.5">
                          {activeAlerts.length > 0
                            ? `${activeAlerts.length} active emergency alert requiring caregiver attention.`
                            : `All systems quiet. ${alertHistory.length} alert(s) resolved safely today.`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* VIEW B: 7-DAY OBSERVATIONAL TRENDS */}
            {/* ======================================================== */}
            {reportTimeframe === '7day' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {!stats7Day.hasRoutineData && !stats7Day.hasSpoonData && !stats7Day.hasAlertData ? (
                  <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-stone-200/80 dark:border-slate-800 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center mx-auto">
                      <BarChart3 className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      Insufficient data recorded for this period
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-slate-400 max-w-md mx-auto">
                      7-day observational summaries are derived exclusively from real stored routine completions, daily spoon check-ins, and safety alerts. No activity has been logged on the tablet in the past 7 days.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* 4 Observational Scorecards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                      {/* Scorecard 1 */}
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
                              <TrendingUp className="w-3.5 h-3.5" />
                              Routines Completed
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                              7-Day Total
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats7Day.totalRoutinesCompleted}
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                            {stats7Day.hasRoutineData ? 'Logged completions this week' : 'No routines logged yet'}
                          </p>
                        </div>
                      </div>

                      {/* Scorecard 2 */}
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <BatteryCharging className="w-3.5 h-3.5" />
                              Sensory Energy
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                              {stats7Day.hasSpoonData ? `${stats7Day.spoonDaysLogged} Check-ins` : 'No Data'}
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats7Day.hasSpoonData ? `${stats7Day.avgSpoonsRemaining} Spoons` : '—'}
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                            {stats7Day.hasSpoonData ? 'Average remaining capacity' : 'No check-ins logged this week'}
                          </p>
                        </div>
                      </div>

                      {/* Scorecard 3 */}
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Safety Alerts
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                              {stats7Day.resolvedAlerts} Resolved
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats7Day.totalAlertsLogged}
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                            {stats7Day.totalAlertsLogged === 0 ? 'Zero distress alerts logged' : `${stats7Day.resolvedAlerts} of ${stats7Day.totalAlertsLogged} alerts resolved`}
                          </p>
                        </div>
                      </div>

                      {/* Scorecard 4 */}
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Tracking Days
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                              Last 7 Days
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats7Day.dayBuckets.filter((b) => b.count > 0).length} / 7
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                            Days with recorded routine activity
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 7-Day Day-by-Day Routine Independence Bar Chart */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                            <BarChart2 className="w-3.5 h-3.5" />
                            7-Day Routine Completion Activity
                          </span>
                          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                            Daily Completed Routines
                          </h3>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-stone-400">Total Completed: </span>
                          <span className="text-xs font-black text-amber-600 dark:text-amber-400">{stats7Day.totalRoutinesCompleted}</span>
                        </div>
                      </div>

                      {/* Visual CSS Bar Chart */}
                      {stats7Day.hasRoutineData ? (
                        <div className="pt-4 pb-2">
                          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 border-b border-stone-200 dark:border-slate-800 px-2">
                            {stats7Day.dayBuckets.map((item, idx) => {
                              const maxCount = Math.max(1, ...stats7Day.dayBuckets.map((b) => b.count));
                              const pct = Math.round((item.count / maxCount) * 100);
                              return (
                                <div key={idx} className="flex flex-col items-center h-full justify-end group">
                                  <span className="text-[10px] font-black text-stone-600 dark:text-slate-300 mb-1">
                                    {item.count}
                                  </span>
                                  <div className="w-full max-w-[42px] bg-stone-100 dark:bg-slate-800 rounded-t-xl overflow-hidden flex flex-col justify-end h-32">
                                    <div
                                      className="w-full rounded-t-xl transition-all duration-500 bg-amber-500 group-hover:brightness-110"
                                      style={{ height: `${item.count > 0 ? Math.max(15, pct) : 0}%` }}
                                    />
                                  </div>
                                  <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 mt-2">
                                    {item.day}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="py-8 text-center text-xs text-stone-400">
                          Insufficient routine data recorded for this period.
                        </div>
                      )}
                    </div>

                    {/* Observational Family Insight Box */}
                    <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
                      <Info className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                      <div className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                        <strong>Observational Family Note:</strong> {stats7Day.hasRoutineData ? `${stats7Day.totalRoutinesCompleted} routines were completed across ${stats7Day.dayBuckets.filter((b) => b.count > 0).length} active days this week.` : 'No routine completions recorded this week.'} {stats7Day.hasSpoonData ? `Energy check-ins averaged ${stats7Day.avgSpoonsRemaining} remaining spoons.` : 'No energy check-ins logged.'} {stats7Day.totalAlertsLogged > 0 ? `${stats7Day.totalAlertsLogged} distress alert(s) were logged.` : 'Zero distress alerts logged.'}
                      </div>
                    </div>
                  </>
                )}

                {/* Formatted 7-Day Family Observational Report Box */}
                <div className="p-5 sm:p-6 rounded-3xl bg-stone-100 dark:bg-slate-900/90 border border-stone-300/80 dark:border-slate-700 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-amber-600" />
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        Family Observational 7-Day Trend Report Box
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyIEPReport}
                      className="no-print print:hidden px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition active:scale-95 cursor-pointer border border-stone-200 dark:border-slate-700 flex items-center gap-1.5 shadow-2xs"
                    >
                      {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedReport ? 'Copied' : 'Copy 7-Day Report'}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 space-y-1.5 leading-relaxed selection:bg-amber-400 selection:text-slate-950 overflow-x-auto">
                    <div className="text-stone-400 font-bold pb-1 border-b border-stone-100 dark:border-slate-800">
                      --- BEEYOU 7-DAY FAMILY OBSERVATIONAL SUMMARY ---
                    </div>
                    <div><span className="text-stone-500">Profile:</span> <span className="font-bold">{childProfile?.name || t('Primary Profile')}</span> (Age {(childProfile as any)?.age || 8})</div>
                    <div><span className="text-stone-500">Evaluation Period:</span> Last 7 Days (Ending {new Date().toLocaleDateString()})</div>
                    <div className="pt-1"><span className="text-stone-500">1. Routine Activity:</span> {stats7Day.hasRoutineData ? `${stats7Day.totalRoutinesCompleted} completions recorded (${stats7Day.dayBuckets.map((b) => `${b.day}: ${b.count}`).join(', ')}).` : 'Insufficient routine completion data recorded for this period.'}</div>
                    <div><span className="text-stone-500">2. Sensory Energy:</span> {stats7Day.hasSpoonData ? `${stats7Day.spoonDaysLogged} check-ins logged (Average ${stats7Day.avgSpoonsRemaining} spoons remaining).` : 'Insufficient sensory check-in data recorded for this period.'}</div>
                    <div><span className="text-stone-500">3. Family Support Events:</span> {stats7Day.totalAlertsLogged} alerts logged ({stats7Day.resolvedAlerts} resolved).</div>
                    <div><span className="text-stone-500">4. Notice:</span> Informational observational log for family coordination; not a clinical assessment or medical diagnosis.</div>
                    <div className="text-stone-400 font-bold pt-1 border-t border-stone-100 dark:border-slate-800">
                      ------------------------------------------------
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* VIEW C: 30-DAY OBSERVATIONAL PROGRESS REVIEW */}
            {/* ======================================================== */}
            {reportTimeframe === '30day' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {!stats30Day.hasRoutineData && !stats30Day.hasSpoonData && !stats30Day.hasAlertData ? (
                  <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-stone-200/80 dark:border-slate-800 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center mx-auto">
                      <FileText className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      Insufficient data recorded for this period
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-slate-400 max-w-md mx-auto">
                      30-day longitudinal summaries require recorded routine completions or sensory check-ins. No activity has been logged on the tablet in the past 30 days.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* 4 Scorecards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                      {/* Scorecard 1 */}
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
                              <CheckCheck className="w-3.5 h-3.5" />
                              30-Day Routines
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                              30-Day Total
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats30Day.totalRoutinesCompleted}
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                            {stats30Day.hasRoutineData ? 'Total routines completed' : 'No routine activity logged'}
                          </p>
                        </div>
                      </div>

                      {/* Scorecard 2 */}
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <BatteryCharging className="w-3.5 h-3.5" />
                              Logged Check-ins
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                              {stats30Day.spoonDaysLogged} / 30 Days
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats30Day.hasSpoonData ? `${stats30Day.avgSpoonsRemaining} Spoons` : '—'}
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                            {stats30Day.hasSpoonData ? 'Average remaining capacity' : 'No sensory check-ins recorded'}
                          </p>
                        </div>
                      </div>

                      {/* Scorecard 3 */}
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Safety Alerts
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                              {stats30Day.resolvedAlerts} Resolved
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats30Day.totalAlertsLogged}
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                            {stats30Day.totalAlertsLogged === 0 ? 'Zero alerts logged over 30 days' : `${stats30Day.resolvedAlerts} of ${stats30Day.totalAlertsLogged} resolved`}
                          </p>
                        </div>
                      </div>

                      {/* Scorecard 4 */}
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Daily Average
                            </span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                              Routines
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {(stats30Day.totalRoutinesCompleted / 30).toFixed(1)}
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                            Completed routines per day
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Formatted 30-Day Observational Progress Box */}
                <div className="p-5 sm:p-6 rounded-3xl bg-stone-100 dark:bg-slate-900/90 border border-stone-300/80 dark:border-slate-700 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        Family Observational 30-Day Progress Summary Box
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyIEPReport}
                      className="no-print print:hidden px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition active:scale-95 cursor-pointer border border-stone-200 dark:border-slate-700 flex items-center gap-1.5 shadow-2xs"
                    >
                      {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedReport ? 'Copied' : 'Copy 30-Day Summary'}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 space-y-1.5 leading-relaxed selection:bg-amber-400 selection:text-slate-950 overflow-x-auto">
                    <div className="text-stone-400 font-bold pb-1 border-b border-stone-100 dark:border-slate-800">
                      --- BEEYOU 30-DAY FAMILY OBSERVATIONAL SUMMARY ---
                    </div>
                    <div><span className="text-stone-500">Profile:</span> <span className="font-bold">{childProfile?.name || t('Primary Profile')}</span> (Age {(childProfile as any)?.age || 8})</div>
                    <div><span className="text-stone-500">Evaluation Period:</span> 30-Day Longitudinal Review (Ending {new Date().toLocaleDateString()})</div>
                    <div className="pt-1"><span className="text-stone-500">1. Routine Activity:</span> {stats30Day.hasRoutineData ? `${stats30Day.totalRoutinesCompleted} completions recorded (${(stats30Day.totalRoutinesCompleted / 30).toFixed(1)} daily average).` : 'Insufficient routine data recorded for this period.'}</div>
                    <div><span className="text-stone-500">2. Sensory Energy:</span> {stats30Day.hasSpoonData ? `${stats30Day.spoonDaysLogged} of 30 days logged with spoon check-ins (Average ${stats30Day.avgSpoonsRemaining} spoons remaining).` : 'Insufficient sensory check-in data recorded for this period.'}</div>
                    <div><span className="text-stone-500">3. Family Support Events:</span> {stats30Day.totalAlertsLogged} alerts logged ({stats30Day.resolvedAlerts} resolved).</div>
                    <div><span className="text-stone-500">4. Notice:</span> Informational observational log for family coordination; not a clinical assessment or medical diagnosis.</div>
                    <div className="text-stone-400 font-bold pt-1 border-t border-stone-100 dark:border-slate-800">
                      -----------------------------------------------------------
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Dedicated Print-Only Observational Attestation */}
            <div className="hidden print:block pt-6 mt-6 border-t-2 border-stone-300 print-avoid-break">
              <h3 className="text-xs font-black uppercase tracking-wider text-stone-800 mb-3">
                Family Observational Record Attestation
              </h3>
              <div className="grid grid-cols-2 gap-6 text-xs text-stone-700">
                <div>
                  <div className="font-bold text-slate-900 mb-6">Parent / Primary Caregiver:</div>
                  <div className="border-b border-stone-400 mb-1" />
                  <div className="text-[10px] text-stone-500">Signature & Date</div>
                </div>
                <div>
                  <div className="font-bold text-slate-900 mb-6">Family Member / Support Contact:</div>
                  <div className="border-b border-stone-400 mb-1" />
                  <div className="text-[10px] text-stone-500">Signature & Date</div>
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-stone-200 text-[9px] text-stone-400 flex items-center justify-between">
                <span>BeeYou Family Support Companion • Observational Summary (Non-Clinical Record)</span>
                <span>Page 1 of 1</span>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: EXTERNAL COMMUNITY DIRECTORY & RESOURCES (STEP 3) */}
        {/* ======================================================== */}
        {activeTab === 'resources' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <CaregiverResourcesTab
              onShowNotification={(msg) => {
                setSuccessBanner(msg);
                setTimeout(() => setSuccessBanner(null), 3000);
              }}
              onStartTour={() => setShowTourDirectoryModal(true)}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: CAREGIVER SETTINGS & DEVICE MANAGEMENT (STEP 2) */}
        {/* ======================================================== */}
        {activeTab === 'settings' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="pb-3 border-b border-stone-200/80 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5" />
                Companion Configuration
              </span>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                {t('Support Hub Settings & Device Management')}
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                {t('Security PIN encryption, paired tablet connections, and emergency notification preferences.')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Card 1: Security PIN Management */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      {t('Security PIN')}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                      PBKDF2 Encrypted
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    {t('Support Hub PIN')}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {t('Locks caregiver-only controls on this device — home widgets, the widget studio, profile switching, and cloud pairing — so a child cannot open them. This is a device-level lock, not account security.')}
                  </p>

                  {/* Change PIN Form or Trigger */}
                  {!showChangePin ? (
                    <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-xs font-mono text-stone-500">•••• (Protected)</span>
                      <button
                        type="button"
                        onClick={() => {
                          playChime('tap');
                          setShowChangePin(true);
                          setPinError(null);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer shadow-2xs flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Change PIN</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleChangePin} className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800 space-y-3">
                      {pinError && (
                        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                          <span>{pinError}</span>
                        </div>
                      )}

                      <div>
                        <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block mb-1">
                          Current PIN:
                        </label>
                        <input
                          type="password"
                          maxLength={4}
                          value={currentPinInput}
                          onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="••••"
                          className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-sm font-mono tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block mb-1">
                            New 4-Digit PIN:
                          </label>
                          <input
                            type="password"
                            maxLength={4}
                            value={newPinInput}
                            onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                            placeholder="••••"
                            className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-sm font-mono tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block mb-1">
                            Confirm PIN:
                          </label>
                          <input
                            type="password"
                            maxLength={4}
                            value={confirmPinInput}
                            onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ''))}
                            placeholder="••••"
                            className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-sm font-mono tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={isSavingPin || !currentPinInput || !newPinInput || !confirmPinInput}
                          className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer shadow-xs"
                        >
                          {isSavingPin ? 'Saving...' : 'Save New PIN'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowChangePin(false);
                            setCurrentPinInput('');
                            setNewPinInput('');
                            setConfirmPinInput('');
                          }}
                          className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* Card 2: Paired Devices & Cloud Sync */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5" />
                      Paired Devices
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                      Sync Status
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    Remote Devices & Tablets
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                    Manage connected devices broadcasting live routine completions and urgent SOS alerts.
                  </p>

                  <div className="mt-4 space-y-2">
                    {/* Device A: This Companion App */}
                    <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <Smartphone className="w-4 h-4 text-amber-600 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{t('This Support Hub Device')}</div>
                          <div className="text-[10px] text-stone-400">{t('Primary Companion App')} • Code: {pairingCode}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">Active</span>
                    </div>

                    {/* Device B: Linked Child Tablet */}
                    <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <Tablet className="w-4 h-4 text-blue-600 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {isPaired ? `${childProfile?.name || 'Child'}'s Tablet` : 'No Remote Tablet Linked'}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {isPaired ? `Linked via channel ${pairingCode}` : 'Enter code in Alerts tab to pair'}
                          </div>
                        </div>
                      </div>
                      {isPaired ? (
                        <button
                          type="button"
                          onClick={handleDisconnectDevice}
                          className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-extrabold text-[11px] transition active:scale-95 cursor-pointer"
                        >
                          Unlink
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveTab('alerts')}
                          className="px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-extrabold text-[11px] transition active:scale-95 cursor-pointer"
                        >
                          Pair Now
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 3: Alert Sound Preferences */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-amber-500" />
                    Alert Notifications
                  </span>
                  <span className="text-[10px] font-bold text-stone-400">Audio & Visual</span>
                </div>

                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    Emergency SOS Tone
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mt-1 mb-3">
                    Choose the alert sound intensity when a child presses the SOS button:
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'chime', label: 'Audible Siren' },
                      { id: 'gentle', label: 'Gentle Chime' },
                      { id: 'silent', label: 'Silent / Vibrate' },
                    ].map((tone) => {
                      const isSel = alertAudioPref === tone.id;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => handleUpdateAudioPref(tone.id as any)}
                          className={`p-2.5 rounded-2xl text-xs font-black transition active:scale-95 cursor-pointer text-center border ${
                            isSel
                              ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                              : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-amber-300'
                          }`}
                        >
                          {tone.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white">Persistent Sticky Banner</div>
                    <div className="text-[10px] text-stone-500">Show red alert across all tabs while emergency is active</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleStickyBanner}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      stickyBannerEnabled ? 'bg-amber-500' : 'bg-stone-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform transform ${
                        stickyBannerEnabled ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* Phase 4 Item 2: Native Web Background Push Notifications */}
                <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                        <BellRing className="w-3.5 h-3.5 text-amber-500" />
                        Background System Notifications
                      </div>
                      <div className="text-[10px] text-stone-500">
                        System banner alerts when browser tab is minimized or in background
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                        notificationPermission === 'granted'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : notificationPermission === 'denied'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-stone-100 text-stone-700 dark:bg-slate-800 dark:text-stone-300'
                      }`}
                    >
                      {notificationPermission === 'granted'
                        ? 'Granted'
                        : notificationPermission === 'denied'
                        ? 'Denied'
                        : 'Default'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    {notificationPermission !== 'granted' && (
                      <button
                        type="button"
                        onClick={handleRequestNotificationPermission}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer shadow-2xs flex items-center gap-1"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Enable Notifications</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSendTestSystemNotification}
                      className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 border border-stone-200 dark:border-slate-700 shadow-2xs"
                    >
                      <BellRing className="w-3.5 h-3.5 text-stone-500" />
                      <span>Send Test Notification</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 4: Profile Management & Return */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      Profile Navigation
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-300">
                      Isolated Data
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    Active Profile & App Switch
                  </h3>
                  <div className="text-xs text-stone-500 dark:text-slate-400 mt-1 space-y-1">
                    <p>
                      Caregiver Account: <strong className="text-slate-900 dark:text-white">{caregiverName}</strong> ({familyAccount?.email || 'Connected'})
                    </p>
                    <p>
                      Currently supporting: <strong className="text-slate-900 dark:text-white">{childProfile?.name || t('Primary Profile')}</strong> (Age {(childProfile as any)?.age || 8})
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-stone-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-stone-600 dark:text-slate-300">Switch active profile:</span>
                    <button
                      type="button"
                      onClick={() => setShowWhosUsingModal(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition active:scale-95 cursor-pointer shadow-2xs"
                    >
                      Change Profile
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-stone-600 dark:text-slate-300">{t('Return to main app')}:</span>
                    <button
                      type="button"
                      onClick={handleReturnToChild}
                      className="px-3.5 py-2 rounded-2xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-black text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                      title={t('Return to Main App')}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{t('Main App')}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-center text-[10px] font-mono text-stone-400 dark:text-slate-500 pt-4 select-text">
              {t('Version')} {APP_RELEASE_VERSION}
            </p>
          </div>
        )}
      </main>

      {/* MOBILE / TABLET FLOATING BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Caregiver App Navigation"
        className="no-print print:hidden lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-stone-200/80 dark:border-slate-800/80 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] px-2 pt-2 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:max-w-lg md:mx-auto md:bottom-6 md:rounded-3xl md:border md:shadow-2xl transition-all duration-300"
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

      {/* Phase 4 Item 1: Remote Visual Schedule & Routine Editor Modal */}
      {showRoutineEditor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="routine-editor-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200"
        >
          <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="routine-editor-title" className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    Remote Schedule & Routine Editor
                  </h2>
                  <p className="text-[11px] text-stone-500 dark:text-slate-400">
                    Live changes sync instantly to child's tablet in real time
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setShowRoutineEditor(false);
                }}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-stone-600 dark:text-stone-300 transition cursor-pointer"
                title="Close editor"
                aria-label="Close Schedule Editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Routine Selector (if > 1 routine exists) */}
            {routines && routines.length > 1 && (
              <div className="px-4 sm:px-5 py-2.5 bg-stone-50 dark:bg-slate-950/60 border-b border-stone-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 shrink-0">
                  Routine:
                </span>
                {routines.map((r) => {
                  const isSel = r.id === (editingRoutine?.id || currentRoutine?.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        playChime('tap');
                        setSelectedEditingRoutineId(r.id);
                      }}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition active:scale-95 shrink-0 cursor-pointer border ${
                        isSel
                          ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-2xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                      }`}
                    >
                      {r.title}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Routine Status & Reset Bar */}
            <div className="px-4 sm:px-5 py-2.5 flex items-center justify-between border-b border-stone-100 dark:border-slate-800/80 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-black text-slate-900 dark:text-white">
                  {editingRoutine?.title || 'Routine'}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-stone-300">
                  {editingRoutine?.steps?.filter((s) => s.completed).length || 0} of {editingRoutine?.steps?.length || 0} completed
                </span>
              </div>
              <button
                type="button"
                onClick={handleResetRoutineSteps}
                className="text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                title="Reset all steps for today"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All</span>
              </button>
            </div>

            {/* Step List (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2 max-h-[340px]">
              {editingRoutine?.steps && editingRoutine.steps.length > 0 ? (
                editingRoutine.steps.map((st, idx) => (
                  <div
                    key={st.id || idx}
                    className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                      st.completed
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                        : 'bg-stone-50 dark:bg-slate-800/60 border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate flex-1 mr-2">
                      {/* Completion Toggle Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleStepRemote(st.id)}
                        className={`w-6 h-6 rounded-xl flex items-center justify-center text-xs font-black transition active:scale-90 cursor-pointer shrink-0 border ${
                          st.completed
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                            : 'bg-white dark:bg-slate-800 text-stone-400 border-stone-300 dark:border-slate-600 hover:border-amber-400'
                        }`}
                        title={st.completed ? 'Mark incomplete' : 'Mark completed remotely'}
                      >
                        {st.completed ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                      </button>

                      <div className="truncate">
                        <span
                          className={`text-xs font-bold truncate block ${
                            st.completed
                              ? 'line-through text-stone-400 dark:text-stone-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {st.title}
                        </span>
                        {(st.durationMin || (st as any).durationMinutes) && (
                          <span className="text-[10px] text-stone-400 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {st.durationMin || (st as any).durationMinutes} min
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDeleteRoutineStep(st.id)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition cursor-pointer"
                        title="Delete step"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center space-y-3">
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    No steps in this routine yet. Add your first step below or load a starter schedule.
                  </p>
                  <button
                    type="button"
                    onClick={handleLoadStarterSchedule}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-bold text-xs transition active:scale-95 cursor-pointer border border-amber-300 dark:border-amber-800"
                  >
                    Load Starter Schedule
                  </button>
                </div>
              )}
            </div>

            {/* Add New Step Form */}
            <form onSubmit={handleAddRoutineStep} className="p-4 sm:p-5 border-t border-stone-100 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/70 space-y-3">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Add Step to Schedule
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newStepTitle}
                  onChange={(e) => setNewStepTitle(e.target.value)}
                  placeholder="e.g. Sensory rest break, Pack backpack..."
                  className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="submit"
                  disabled={!newStepTitle.trim()}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black text-xs transition active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Step</span>
                </button>
              </div>

              {/* Quick Duration Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mr-1">
                  Duration:
                </span>
                {[5, 10, 15, 20, 30].map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setNewStepDuration(dur)}
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer border ${
                      newStepDuration === dur
                        ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-2xs'
                        : 'bg-white dark:bg-slate-800 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-slate-700 hover:border-amber-300'
                    }`}
                  >
                    {dur}m
                  </button>
                ))}
              </div>
            </form>

            {/* Done Footer */}
            <div className="p-3 sm:p-4 border-t border-stone-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  playChime('complete');
                  setShowRoutineEditor(false);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-slate-950 text-xs font-black transition active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1-Scan QR Code Display Modal */}
      <PairingQrModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        pairingCode={pairingCode}
        childName={childProfile?.name || t('Child')}
      />

      {/* Camera QR Code Scanner Modal */}
      <PairingScannerModal
        isOpen={showScannerModal}
        onClose={() => setShowScannerModal(false)}
        onCodeScanned={(code) => handleConnectChildCode(undefined, code)}
      />

      {/* Safe Emergency Practice Drill Modal */}
      <PracticeDrillModal
        isOpen={showPracticeDrill}
        onClose={() => setShowPracticeDrill(false)}
        childName={childProfile?.name || t('Child')}
        onDrillCompleted={() => {
          setHasCompletedDrill(true);
          try {
            localStorage.setItem('beeyou_practice_drill_completed', 'true');
          } catch {}
          showToast('Practice SOS drill completed successfully! Both devices verified.');
        }}
      />

      {/* Netflix-Style Profile Switcher Modal */}
      {showWhosUsingModal && <WhosUsingModal />}

      {/* Interactive Feature Guides Directory Modal */}
      <CaregiverTourDirectoryModal
        isOpen={showTourDirectoryModal}
        onClose={() => setShowTourDirectoryModal(false)}
      />
    </div>
  );
};
