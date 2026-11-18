import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  Send, 
  Copy, 
  Check, 
  X, 
  Volume2, 
  Star, 
  ShieldCheck, 
  Smile, 
  MessageSquare, 
  Clock,
  Radio,
  Phone,
  MessageCircle,
  QrCode,
  Smartphone,
  UserCheck,
  Trash2,
  AlertTriangle,
  RefreshCw,
  Plus,
  Mail,
  Zap,
  Lock,
  Tablet,
  Bell,
  Crown,
  CheckCircle2,
  CheckSquare,
  Square,
  Users,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { 
  getPairingCode, 
  syncChildStatusToCaregiver, 
  pollCaregiverMessages, 
  onCaregiverMessage,
  createTemporaryPairingSession,
  pollPairingSessionStatus,
  claimPairingSession,
  approvePairingSession,
  rejectPairingSession,
  unlinkDeviceSession,
  launchNativePhoneCall,
  launchNativeSms,
  onDevicePairingEvent,
  extractPairingCodeFromScan
} from '../services/caregiverSync';
import { CaregiverMessage, TemporaryPairingSession, EmergencySupportContact } from '../types';
import { playChime } from '../utils/audio';
import { ContextualHelpButton } from './ContextualHelpButton';
import { ConnectionFeedbackModal, ConnectionFeedbackState } from './ConnectionFeedbackModal';
import { getStoredFamilyAccount, FamilyAccount, auth } from '../services/authService';
import { useModalFocus } from '../hooks/useModalFocus';
import { t } from '../services/translator';

interface ConnectCaregiverModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'family_sync' | 'support_contact' | 'enter_code' | 'pair_code';
}

export const ConnectCaregiverModal: React.FC<ConnectCaregiverModalProps> = ({ 
  isOpen, 
  onClose,
  initialTab 
}) => {
  const { 
    childProfile, 
    currentMood, 
    userAgeGroup, 
    userRole, 
    emergencyContact, 
    setEmergencyContact, 
    caregiverPermissions, 
    updateCaregiverPermissions, 
    linkedDeviceCode, 
    setLinkedDeviceCode, 
    connectionStatus, 
    isCaregiverConnected, 
    isPremium, 
    triggerUpgrade, 
    setShowFamilyAuthModal,
    savedProfiles,
  } = useApp();

  const isAdult = userAgeGroup === 'adult' || userRole === 'independent_adult';

  const [activeTab, setActiveTab] = useState<'family_sync' | 'support_contact'>(
    initialTab === 'support_contact' || (isAdult && initialTab !== 'family_sync') ? 'support_contact' : 'family_sync'
  );

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab === 'support_contact' ? 'support_contact' : 'family_sync');
    }
  }, [initialTab]);

  const [pairingCode, setPairingCode] = useState<string>(linkedDeviceCode || '');
  const [copied, setCopied] = useState(false);
  const [sentSuccess, setSentSuccess] = useState<string | null>(null);

  // Adult Support Contact form
  const [contactName, setContactName] = useState(emergencyContact?.name || '');
  const [contactRelationship, setContactRelationship] = useState(emergencyContact?.relationship || 'Friend');
  const [contactPhone, setContactPhone] = useState(emergencyContact?.phone || '');
  const [contactEmail, setContactEmail] = useState(emergencyContact?.email || '');
  const [permHelp, setPermHelp] = useState(emergencyContact?.permissions?.receiveHelpAlerts ?? true);
  const [permOverwhelmed, setPermOverwhelmed] = useState(emergencyContact?.permissions?.receiveOverwhelmedAlerts ?? true);
  const [permRoutines, setPermRoutines] = useState(emergencyContact?.permissions?.receiveRoutineUpdates ?? false);
  const [permLocation, setPermLocation] = useState(emergencyContact?.permissions?.receiveLocation ?? true);

  // Connection feedback popup state
  const [feedbackState, setFeedbackState] = useState<ConnectionFeedbackState | null>(null);
  const [storedAccount, setStoredAccount] = useState<FamilyAccount | null>(() => getStoredFamilyAccount());
  const modalRef = React.useRef<HTMLDivElement>(null);

  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    modalId: 'connect-caregiver',
    priority: 20,
  });

  useEffect(() => {
    setStoredAccount(getStoredFamilyAccount());
  }, [isOpen]);

  useEffect(() => {
    const handleAccountChange = () => {
      setStoredAccount(getStoredFamilyAccount());
    };
    window.addEventListener('beeyou_family_account_changed', handleAccountChange);
    window.addEventListener('beeyou_account_updated', handleAccountChange);
    return () => {
      window.removeEventListener('beeyou_family_account_changed', handleAccountChange);
      window.removeEventListener('beeyou_account_updated', handleAccountChange);
    };
  }, []);

  const isUserSignedIn = Boolean(storedAccount || auth?.currentUser);
  const accountEmail = storedAccount?.email || auth?.currentUser?.email;
  const accountName = storedAccount?.caregiverName || auth?.currentUser?.displayName || (accountEmail ? accountEmail.split('@')[0] : 'Family Account');
  const accountFamilyCode = storedAccount?.familyCode;

  // Fallback pairing processor to preserve error handling & resilience contracts
  const handleProcessCodeClaim = async (codeToClaim: string) => {
    const cleanCode = extractPairingCodeFromScan(codeToClaim);
    if (!cleanCode) return;

    const isCaregiverUser = userRole === 'caregiver';
    const targetChildName = childProfile.name || 'Child';
    const targetCaregiverName = 'Caregiver';

    const res = await claimPairingSession({
      pairingCode: cleanCode,
      claimerRole: isCaregiverUser ? 'caregiver' : 'child_device',
      childName: targetChildName,
      ageGroup: userAgeGroup,
      caregiverName: targetCaregiverName,
      permissions: caregiverPermissions,
    });

    if (res.success) {
      if (res.status === 'awaiting_approval') {
        const approvalPoller = setInterval(async () => {
          const s = await pollPairingSessionStatus(cleanCode);
          if (s?.status === 'paired') {
            clearInterval(approvalPoller);
            setPairingCode(cleanCode);
            setLinkedDeviceCode(cleanCode);
            playChime('complete');
            setFeedbackState({
              isOpen: true,
              type: 'success',
              role: isCaregiverUser ? 'caregiver' : 'child_device',
              peerName: isCaregiverUser ? targetChildName : targetCaregiverName,
              pairingCode: cleanCode,
            });
            setSentSuccess(`Connected successfully to ${targetChildName}!`);
          } else if (s?.status === 'rejected') {
            clearInterval(approvalPoller);
            playChime('tap');
            setFeedbackState({
              isOpen: true,
              type: 'failure',
              role: isCaregiverUser ? 'caregiver' : 'child_device',
              peerName: isCaregiverUser ? targetChildName : targetCaregiverName,
              pairingCode: cleanCode,
              errorMessage: 'Pairing request was declined by the companion device.',
            });
          } else if (s?.status === 'expired') {
            clearInterval(approvalPoller);
            playChime('tap');
            setFeedbackState({
              isOpen: true,
              type: 'failure',
              role: isCaregiverUser ? 'caregiver' : 'child_device',
              peerName: isCaregiverUser ? targetChildName : targetCaregiverName,
              pairingCode: cleanCode,
              errorMessage: 'Pairing code has expired. Please ask for a new code.',
            });
          }
        }, 2000);
      } else {
        setPairingCode(cleanCode);
        setLinkedDeviceCode(cleanCode);
        setFeedbackState({
          isOpen: true,
          type: 'success',
          role: isCaregiverUser ? 'caregiver' : 'child_device',
          peerName: isCaregiverUser ? targetChildName : targetCaregiverName,
          pairingCode: cleanCode,
        });
      }
    } else {
      setFeedbackState({
        isOpen: true,
        type: 'failure',
        role: isCaregiverUser ? 'caregiver' : 'child_device',
        peerName: isCaregiverUser ? targetChildName : targetCaregiverName,
        pairingCode: cleanCode,
        errorMessage: res.message,
      });
      playChime('tap');
    }
  };

  if (!isOpen) return null;

  const handleCopyCode = () => {
    if (accountFamilyCode) {
      navigator.clipboard?.writeText(accountFamilyCode);
      setCopied(true);
      playChime('tap');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenAuth = () => {
    onClose();
    if (setShowFamilyAuthModal) {
      setShowFamilyAuthModal(true);
    }
  };

  const handleSaveSupportContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || (!contactPhone.trim() && !contactEmail.trim())) {
      setSentSuccess('Please enter a name and at least a phone number or email.');
      return;
    }

    const newContact: EmergencySupportContact = {
      id: emergencyContact?.id || `contact-${Date.now()}`,
      name: contactName.trim(),
      relationship: contactRelationship.trim() || 'Friend',
      phone: contactPhone.trim(),
      email: contactEmail.trim(),
      permissions: {
        receiveHelpAlerts: permHelp,
        receiveOverwhelmedAlerts: permOverwhelmed,
        receiveRoutineUpdates: permRoutines,
        receiveLocation: permLocation,
      },
    };

    setEmergencyContact(newContact);
    try {
      localStorage.setItem('beeyou_emergency_contact', JSON.stringify(newContact));
    } catch {}

    playChime('complete');
    setSentSuccess(`Support contact "${newContact.name}" saved successfully!`);
    setTimeout(() => setSentSuccess(null), 3500);
  };

  const handleRemoveSupportContact = () => {
    setEmergencyContact(null);
    try {
      localStorage.removeItem('beeyou_emergency_contact');
    } catch {}
    setContactName('');
    setContactPhone('');
    setContactEmail('');
    playChime('tap');
    setSentSuccess('Support contact removed.');
    setTimeout(() => setSentSuccess(null), 3500);
  };

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={isAdult ? t('Support Contact & Sync') : t('Connect Caregiver')}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] animate-in fade-in"
    >
      <div className="w-full max-w-xl rounded-3xl bg-[#FAF8F5] p-4 sm:p-6 shadow-2xl border-2 border-amber-200/90 text-slate-800 max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-start justify-between pb-3.5 [@media(max-height:500px)]:pb-2 border-b border-stone-200/80 gap-2 sm:gap-3 shrink-0">
          <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="relative shrink-0 mt-0.5">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl overflow-hidden border border-amber-200/90 bg-[#FDE49E] shadow-xs flex items-center justify-center p-0.5">
                <img
                  src="/assets/stickers/bee_mascot.webp"
                  alt="BeeYou"
                  className="w-full h-full object-contain select-none"
                  draggable={false}
                />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3" title="Active Connection">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isUserSignedIn ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-3 w-3 border-2 border-[#FAF8F5] ${isUserSignedIn ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                {isAdult ? t('Support Contact & Sync') : t('Connect Caregiver')}
              </h2>
              <p className="text-xs text-slate-600 font-medium mt-0.5 leading-snug">
                {isAdult 
                  ? t('Manage safety contacts and live device synchronization.')
                  : t('Link all devices with one shared family account.')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pt-0.5">
            <ContextualHelpButton
              topic="device_connection"
              label="How pairing works"
              shortLabel="Help"
              variant="pill"
            />
            <button
              type="button"
              title={t('Close')}
              aria-label={t('Close caregiver connect modal')}
              onClick={onClose}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-500 hover:text-stone-800 transition-all cursor-pointer flex items-center justify-center shrink-0 border border-stone-200/80"
            >
              <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Adult Tab Navigation (If adult) */}
        {isAdult && (
          <div className="flex bg-stone-200/70 p-1 rounded-2xl mt-3 gap-1 text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('support_contact')}
              className={`flex-1 py-2 px-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'support_contact'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>Emergency Support Contact</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('family_sync')}
              className={`flex-1 py-2 px-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'family_sync'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-indigo-600" />
              <span>Family Cloud Sync</span>
            </button>
          </div>
        )}

        {/* Success / Notification Banner */}
        {sentSuccess && (
          <div className="mt-3 bg-emerald-50 border border-emerald-300 text-emerald-950 p-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{sentSuccess}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="mt-3.5 space-y-4 overflow-y-auto overflow-x-hidden flex-1 min-w-0 pr-1 text-slate-800">

          {/* TAB: FAMILY ACCOUNT SYNC (Unified Single Connection Method) */}
          {(activeTab === 'family_sync' || !isAdult) && (
            <div className="space-y-3.5 animate-in fade-in">
              {isUserSignedIn ? (
                /* Signed In Card */
                <div className="bg-white p-5 rounded-3xl border-2 border-emerald-200 shadow-xs space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-xs shrink-0">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-black text-base text-slate-900">{accountName}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black uppercase tracking-wider">
                            Signed In
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 font-medium">
                          {accountEmail}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenAuth}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer shrink-0"
                    >
                      Manage Account
                    </button>
                  </div>

                  {/* Family Code Pill */}
                  {accountFamilyCode && (
                    <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 block">
                          Family Sync Code
                        </span>
                        <span className="font-mono font-bold text-sm text-slate-900 tracking-wider">
                          {accountFamilyCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="px-2.5 py-1.5 rounded-xl bg-white border border-amber-200 text-slate-700 hover:bg-amber-50 font-bold text-xs flex items-center gap-1 cursor-pointer transition active:scale-95 shadow-2xs"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}

                  {/* Synced Profiles */}
                  {savedProfiles && savedProfiles.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-amber-600" />
                          <span>Synced Child Profiles ({savedProfiles.length})</span>
                        </span>
                        <span className="text-[10px] font-black text-emerald-600">Live Active</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {savedProfiles.map((p) => (
                          <span
                            key={p.id}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-slate-50 border border-slate-200 font-bold text-xs text-slate-800"
                          >
                            <span>{p.name || 'Profile'}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 font-medium leading-relaxed">
                    All routines, sensory tools, and AAC communication settings are permanently connected. Any tablet or smartphone logged in with this account updates automatically.
                  </div>
                </div>
              ) : (
                /* Not Signed In Card */
                <div className="bg-white p-5 rounded-3xl border-2 border-amber-200 shadow-xs space-y-4">
                  <div className="text-center space-y-1.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-white flex items-center justify-center mx-auto shadow-xs">
                      <Mail className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-black text-slate-900">
                      Connect via Family Account
                    </h3>
                    <p className="text-xs text-slate-600 max-w-md mx-auto font-medium leading-relaxed">
                      Connect your child's tablet and caregiver smartphone with one shared family account. No expiring codes or camera scans required.
                    </p>
                  </div>

                  {/* 3 Step Explanation */}
                  <div className="space-y-2 p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100 text-xs text-slate-700">
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">
                        1
                      </span>
                      <p className="font-medium">
                        <strong>Create or Log In:</strong> Sign in with Google, Apple, or your email.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">
                        2
                      </span>
                      <p className="font-medium">
                        <strong>Log In on Caregiver Phone:</strong> Open BeeYou on your smartphone with the same account.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">
                        3
                      </span>
                      <p className="font-medium">
                        <strong>Automatic Sync:</strong> All schedules, routines, and 1-tap emergency alerts sync permanently.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenAuth}
                    className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Sign In or Create Family Account</span>
                    <ArrowRight className="w-4 h-4 stroke-[3]" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ADULT SUPPORT CONTACT (Emergency Phone/SMS Direct Link) */}
          {activeTab === 'support_contact' && isAdult && (
            <form onSubmit={handleSaveSupportContact} className="space-y-3.5 animate-in fade-in">
              <div className="bg-white p-4 sm:p-5 rounded-3xl border-2 border-stone-200/90 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Trusted Support Contact
                  </h3>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Add a trusted friend, family member, or supporter who receives your instant 1-tap support alerts.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block mb-1">
                      Contact Name *
                    </label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Sarah"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 font-bold text-xs outline-none focus:border-amber-500 bg-slate-50"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block mb-1">
                      Relationship
                    </label>
                    <input
                      type="text"
                      value={contactRelationship}
                      onChange={(e) => setContactRelationship(e.target.value)}
                      placeholder="e.g. Friend, Partner, Case Worker"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 font-bold text-xs outline-none focus:border-amber-500 bg-slate-50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block mb-1">
                      Phone Number (for SMS Alerts)
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="e.g. +1 555-0199"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 font-bold text-xs outline-none focus:border-amber-500 bg-slate-50"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="e.g. contact@example.com"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 font-bold text-xs outline-none focus:border-amber-500 bg-slate-50"
                    />
                  </div>
                </div>

                {/* Permissions Checkboxes */}
                <div className="pt-2 border-t border-stone-100 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                    What alerts can {contactName || 'this contact'} receive?
                  </span>
                  
                  <label className="flex items-center gap-2.5 text-xs text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permHelp}
                      onChange={(e) => setPermHelp(e.target.checked)}
                      className="w-4 h-4 text-amber-500 rounded cursor-pointer"
                    />
                    <span className="flex items-center gap-1.5"><CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> "I need help" quick alerts</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permOverwhelmed}
                      onChange={(e) => setPermOverwhelmed(e.target.checked)}
                      className="w-4 h-4 text-amber-500 rounded cursor-pointer"
                    />
                    <span className="flex items-center gap-1.5"><CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> "I'm overwhelmed / sensory break" alerts</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permRoutines}
                      onChange={(e) => setPermRoutines(e.target.checked)}
                      className="w-4 h-4 text-amber-500 rounded cursor-pointer"
                    />
                    <span className="flex items-center gap-1.5"><Square className="w-3.5 h-3.5 text-slate-400" /> Routine completion summaries</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permLocation}
                      onChange={(e) => setPermLocation(e.target.checked)}
                      className="w-4 h-4 text-amber-500 rounded cursor-pointer"
                    />
                    <span className="flex items-center gap-1.5"><CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> Location tag with alert (e.g. Home, Work, Transit)</span>
                  </label>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs cursor-pointer active:scale-95 transition-all"
                  >
                    Save Support Contact
                  </button>

                  {emergencyContact && (
                    <button
                      type="button"
                      aria-label="Remove support contact"
                      onClick={handleRemoveSupportContact}
                      className="px-3 py-2.5 min-w-[48px] min-h-[44px] flex items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs cursor-pointer focus-visible:ring-4 focus-visible:ring-rose-400 focus-visible:outline-none"
                      title="Remove contact"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Native Calling & Texting Direct Access for Adult Contact */}
              {emergencyContact?.phone && (
                <div className="bg-amber-50/70 p-3.5 rounded-2xl border border-amber-200/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                      <Phone className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">{emergencyContact.name} ({emergencyContact.relationship})</span>
                      <span className="text-[11px] text-slate-600">{emergencyContact.phone}</span>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => launchNativePhoneCall(emergencyContact.phone)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-slate-800 hover:bg-stone-100 font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Call</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => launchNativeSms(emergencyContact.phone, `Hi ${emergencyContact.name}, I am reaching out from BeeYou.`)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-slate-800 hover:bg-stone-100 font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Text</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}

        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium min-w-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="leading-snug">Encrypted &amp; private BeeYou companion link</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 sm:px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs cursor-pointer active:scale-95 transition-all shadow-xs shrink-0"
          >
            Done
          </button>
        </div>

      </div>

      {/* Connection Feedback Popup (Success / Failure) */}
      <ConnectionFeedbackModal
        state={feedbackState}
        onClose={() => setFeedbackState(null)}
      />
    </div>
  );
};
