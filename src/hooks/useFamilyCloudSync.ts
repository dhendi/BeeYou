import { useState, useEffect, useRef } from 'react';
import {
  CaregiverMessage,
  CaregiverPermissions,
  EmergencySupportContact,
  UserAccountRole,
  Routine,
  AACItem,
  PlansChangedState,
  EmotionType,
  SavedChildProfile,
} from '../types';
import {
  ConnectionStatusInfo,
  getLiveConnectionStatus,
  onCaregiverMessage,
  onCaregiverAlert,
  onCaregiverAlertAck,
  onCaregiverAlertResolve,
  onConnectionStatusChange,
  getPairingCode,
  subscribeToCloudChannel,
  sendHeartbeat,
} from '../services/caregiverSync';
import {
  startFamilyLiveSync,
  onFamilyStateChange,
  pushFamilyStateUpdate,
} from '../services/familySync';
import { playChime } from '../utils/audio';
import {
  getDeletedRoutineIds,
  getDeletedAacIds,
  recordDeletedRoutineId,
  recordDeletedAacId,
} from '../utils/aacHelpers';

const seenAlertKeys = new Set<string>();
const seenAckKeys = new Set<string>();

interface UseFamilyCloudSyncProps {
  userRole: UserAccountRole;
  isParentMode: boolean;
  childName: string;
  currentMood: EmotionType | null;
  childView: string;
  stars: number;
  habitsCompletedToday: number;
  totalHabits: number;
  routines: Routine[];
  adventures?: any[];
  socialStories?: any[];
  aacItems: AACItem[];
  plansChanged: PlansChangedState;
  savedProfiles?: SavedChildProfile[];
  activeProfileId?: string;
  onRemoteRoutinesSync: (remoteRoutines: Routine[]) => void;
  onRemoteAdventuresSync?: (remoteAdventures: any[]) => void;
  onRemoteSocialStoriesSync?: (remoteStories: any[]) => void;
  onRemoteAacSync: (remoteAac: AACItem[]) => void;
  onRemotePlansChangedSync: (plans: Partial<PlansChangedState>) => void;
  onRemoteSavedProfilesSync?: (remoteProfiles: SavedChildProfile[], remoteActiveId?: string) => void;
  speak: (text: string) => Promise<void>;
}

export function useFamilyCloudSync({
  userRole,
  isParentMode,
  childName,
  currentMood,
  childView,
  stars,
  habitsCompletedToday,
  totalHabits,
  routines,
  adventures,
  socialStories,
  aacItems,
  plansChanged,
  savedProfiles,
  activeProfileId,
  onRemoteRoutinesSync,
  onRemoteAdventuresSync,
  onRemoteSocialStoriesSync,
  onRemoteAacSync,
  onRemotePlansChangedSync,
  onRemoteSavedProfilesSync,
  speak,
}: UseFamilyCloudSyncProps) {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatusInfo>(
    getLiveConnectionStatus()
  );
  const isCaregiverConnected =
    connectionStatus.isConnected &&
    (connectionStatus.peerRole === 'caregiver' ||
      !connectionStatus.peerRole ||
      connectionStatus.lastPingAgoSeconds <= 35);

  const [incomingCaregiverMessage, setIncomingCaregiverMessage] = useState<CaregiverMessage | null>(
    null
  );

  const [showCaregiverModal, setShowCaregiverModal] = useState<boolean>(false);
  const [showCaregiverAlertModal, setShowCaregiverAlertModal] = useState<boolean>(false);
  const [showFamilyAuthModal, setShowFamilyAuthModal] = useState<boolean>(false);

  const [emergencyContact, setEmergencyContactState] =
    useState<EmergencySupportContact | null>(() => {
      try {
        const saved = localStorage.getItem('beeyou_emergency_contact');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
      return null;
    });

  const [caregiverPermissions, setCaregiverPermissions] = useState<CaregiverPermissions>(() => {
    try {
      const saved = localStorage.getItem('beeyou_caregiver_permissions');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      canEditSchedules: true,
      canEditAAC: true,
      canViewLocation: true,
      canTriggerSensoryAlert: true,
      canAccessTherapistNotes: true,
    };
  });

  const [linkedDeviceCode, setLinkedDeviceCodeState] = useState<string>(() => {
    try {
      const code = (
        localStorage.getItem('beeyou_device_linked_code') ||
        localStorage.getItem('beeyou_caregiver_pairing_code') ||
        ''
      ).trim().toUpperCase();
      if (code === 'BEE-DEMO') {
        const fam = localStorage.getItem('beeyou_family_account');
        if (!fam || !JSON.parse(fam)?.isDemoAccount) return '';
      }
      return code;
    } catch {
      return '';
    }
  });

  const setLinkedDeviceCode = (code: string) => {
    const clean = code.trim().toUpperCase();
    setLinkedDeviceCodeState(clean);
    try {
      localStorage.setItem('beeyou_device_linked_code', clean);
      localStorage.setItem('beeyou_caregiver_pairing_code', clean);
    } catch {}
  };

  const setEmergencyContact = (contact: EmergencySupportContact | null) => {
    setEmergencyContactState(contact);
    try {
      if (contact) {
        localStorage.setItem('beeyou_emergency_contact', JSON.stringify(contact));
      } else {
        localStorage.removeItem('beeyou_emergency_contact');
      }
    } catch {}
  };

  const updateCaregiverPermissions = (updates: Partial<CaregiverPermissions>) => {
    setCaregiverPermissions((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem('beeyou_caregiver_permissions', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const dismissIncomingCaregiverMessage = () => {
    setIncomingCaregiverMessage(null);
  };

  const isSyncingFromRemoteRef = useRef(false);

  // Auto-open Account Deletion interface if accessed via Google Play public deletion URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'delete-account' || params.get('delete') === 'true' || window.location.pathname === '/delete-account') {
        setShowFamilyAuthModal(true);
      }
    }
  }, []);

  // Unified Family Cloud Sync (Real-time remote control + live alert relay)
  useEffect(() => {
    const code = getPairingCode();
    const unsubSync = startFamilyLiveSync(code);

    const unsubState = onFamilyStateChange((remoteState) => {
      if (!remoteState) return;

      isSyncingFromRemoteRef.current = true;

      if (Array.isArray(remoteState.deletedRoutineIds)) {
        remoteState.deletedRoutineIds.forEach((id) => recordDeletedRoutineId(id));
      }
      if (Array.isArray(remoteState.deletedAacIds)) {
        remoteState.deletedAacIds.forEach((id) => recordDeletedAacId(id));
      }

      if (Array.isArray(remoteState.routines)) {
        onRemoteRoutinesSync(remoteState.routines);
      }

      if (Array.isArray(remoteState.adventures) && remoteState.adventures.length > 0 && onRemoteAdventuresSync) {
        onRemoteAdventuresSync(remoteState.adventures);
      }

      if (Array.isArray(remoteState.socialStories) && remoteState.socialStories.length > 0 && onRemoteSocialStoriesSync) {
        onRemoteSocialStoriesSync(remoteState.socialStories);
      }

      if (Array.isArray(remoteState.aacItems)) {
        onRemoteAacSync(remoteState.aacItems);
      }

      if (remoteState.plansChanged) {
        onRemotePlansChangedSync(remoteState.plansChanged);
      }

      if (Array.isArray(remoteState.savedProfiles) && remoteState.savedProfiles.length > 0 && onRemoteSavedProfilesSync) {
        onRemoteSavedProfilesSync(remoteState.savedProfiles, remoteState.activeProfileId);
      }

      setTimeout(() => {
        isSyncingFromRemoteRef.current = false;
      }, 600);
    });

    return () => {
      unsubSync();
      unsubState();
    };
  }, [onRemoteSavedProfilesSync, onRemoteRoutinesSync, onRemoteAdventuresSync, onRemoteSocialStoriesSync, onRemoteAacSync, onRemotePlansChangedSync]);

  // Remote Push Debounce
  useEffect(() => {
    if (isSyncingFromRemoteRef.current) return;
    const timeout = setTimeout(() => {
      pushFamilyStateUpdate({
        routines,
        adventures,
        socialStories,
        aacItems,
        plansChanged,
        deletedRoutineIds: Array.from(getDeletedRoutineIds()),
        deletedAacIds: Array.from(getDeletedAacIds()),
        childProfile: {
          name: childName || 'Child',
          ageGroup: 'kid',
          pin: '',
          interests: [],
          pronouns: '',
        },
        childState: {
          lastActiveTime: new Date().toISOString(),
          currentActivity: `In ${childView === 'my-day' ? 'Visual Schedule' : childView === 'aac' ? 'AAC Speech Board' : 'BeeYou'}`,
          currentMood: currentMood || 'happy',
          habitsCompletedToday,
          totalHabits,
          stars,
          isOnline: true,
        },
      });
    }, 1200);

    return () => clearTimeout(timeout);
  }, [routines, adventures, socialStories, aacItems, plansChanged, currentMood, childView, stars, habitsCompletedToday, totalHabits, childName]);

  // Caregiver Message & Heartbeat Listeners
  const liveChildStatusRef = useRef({
    currentMood,
    childView,
    stars,
    childName: childName || 'Child',
  });
  liveChildStatusRef.current = {
    currentMood,
    childView,
    stars,
    childName: childName || 'Child',
  };

  useEffect(() => {
    const isCaregiver =
      userRole === 'caregiver' ||
      isParentMode ||
      (typeof window !== 'undefined' &&
        (window.location.port === '3001' ||
          window.location.pathname.startsWith('/caregiver') ||
          new URLSearchParams(window.location.search).get('role') === 'caregiver' ||
          sessionStorage.getItem('beeyou_active_device_view') === 'caregiver'));

    const unsubCaregiver = onCaregiverMessage((msg) => {
      const rawSender = msg.senderName || 'Caregiver';
      const rawText = msg.text || '';
      const isInverted =
        (rawText.trim().toLowerCase() === 'caregiver' || rawText.trim().toLowerCase() === 'child') &&
        rawSender.trim().toLowerCase() !== rawText.trim().toLowerCase();
      const sender = isInverted ? rawText : rawSender;
      const text = isInverted ? rawSender : rawText;

      const isFromCaregiver = msg.senderRole === 'caregiver' || (
        msg.senderRole !== 'child' && (
          sender.trim().toLowerCase() === 'caregiver' ||
          sender.trim().toLowerCase() === 'parent' ||
          sender.trim().toLowerCase() === 'support hub' ||
          sender.trim().toLowerCase() === 'caregiver hub'
        )
      );
      const isFromChild = !isFromCaregiver;

      // On Child Tablet: ONLY accept messages from Caregiver (silence own replies)
      if (!isCaregiver) {
        if (isFromChild) return;
        const normalizedMsg = { ...msg, senderName: sender, text, senderRole: 'caregiver' as const };
        setIncomingCaregiverMessage(normalizedMsg);
        playChime('star');
        return;
      }

      // On Caregiver Device: ONLY accept messages from Child
      if (isCaregiver) {
        if (!isFromChild) return;
        const normalizedMsg = { ...msg, senderName: sender, text, senderRole: 'child' as const };
        setIncomingCaregiverMessage(normalizedMsg);
        playChime('star');
        return;
      }
    });

    const unsubAlert = onCaregiverAlert((alert) => {
      if (!isCaregiver) return;
      const alertKey = `${alert.id || alert.label}:${alert.status || 'active'}`;
      if (seenAlertKeys.has(alertKey)) return;
      seenAlertKeys.add(alertKey);

      if (!alert.silent && alert.alertId !== 'sensory_overload' && alert.emotion !== 'sensory_overload') {
        playChime('star');
      }
      setIncomingCaregiverMessage({
        id: 'alert-' + alert.id,
        senderName: alert.childName || 'Child',
        text: `ALERT: ${alert.label} (${alert.location || 'Location shared'})`,
        emoji: '',
        timestamp: alert.timestamp || new Date().toISOString(),
        read: false,
        senderRole: 'child',
      });
    });

    const unsubAck = onCaregiverAlertAck((ack) => {
      if (isCaregiver) return;
      if (ack.responseMessage) {
        const ackKey = `${ack.alertId || ''}:${ack.responseMessage || ''}:${ack.by || ''}`;
        if (seenAckKeys.has(ackKey)) return;
        seenAckKeys.add(ackKey);

        setIncomingCaregiverMessage({
          id: 'ack-' + Date.now(),
          senderName: ack.by || 'Caregiver',
          text: ack.responseMessage,
          timestamp: new Date().toISOString(),
          read: false,
        });
        playChime('star');
      }
    });

    const unsubResolve = onCaregiverAlertResolve(() => {
      setIncomingCaregiverMessage((prev) => {
        if (prev?.text?.includes('ALERT:')) return null;
        return prev;
      });
    });

    const unsubConnection = onConnectionStatusChange((status) => {
      setConnectionStatus(status);
    });

    const code = getPairingCode();
    subscribeToCloudChannel(code);

    const sendPing = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return;
      }
      const snap = liveChildStatusRef.current;
      sendHeartbeat({
        role: isCaregiver ? 'caregiver' : 'child_device',
        name: isCaregiver ? 'Caregiver' : snap.childName || 'Child',
        pairingCode: code,
        childStatus: {
          childName: snap.childName || 'Child',
          currentMood: snap.currentMood,
          currentActivity: `In ${snap.childView === 'my-day' ? 'Visual Schedule' : snap.childView === 'aac' ? 'AAC Speech Board' : 'BeeYou'}`,
          stars: snap.stars,
        },
      });
    };

    const onForegroundResume = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        sendPing();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onForegroundResume);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', onForegroundResume);
    }

    sendPing();
    const interval = setInterval(sendPing, 3500);

    return () => {
      unsubCaregiver();
      unsubAlert();
      unsubAck();
      unsubResolve();
      unsubConnection();
      clearInterval(interval);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onForegroundResume);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', onForegroundResume);
      }
    };
  }, [userRole, isParentMode]);

  return {
    connectionStatus,
    isCaregiverConnected,
    incomingCaregiverMessage,
    dismissIncomingCaregiverMessage,
    emergencyContact,
    setEmergencyContact,
    caregiverPermissions,
    updateCaregiverPermissions,
    linkedDeviceCode,
    setLinkedDeviceCode,
    showCaregiverModal,
    setShowCaregiverModal,
    showCaregiverAlertModal,
    setShowCaregiverAlertModal,
    showFamilyAuthModal,
    setShowFamilyAuthModal,
  };
}
