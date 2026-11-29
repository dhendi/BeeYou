import React, { useState, useEffect } from 'react';
import { Crown, Users, Check, X } from 'lucide-react';
import { playChime } from '../utils/audio';
import { useApp } from '../context/AppContext';
import { AppLanguage, UserAgeGroup } from '../types';
import { 
  loginWithSharedEmail, 
  loginWithGoogle,
  loginWithApple,
  checkGoogleRedirectResult,
  checkSocialRedirectResult,
  registerSharedFamilyAccount, 
  getStoredFamilyAccount,
  saveStoredFamilyAccount,
  logoutFamilyAccount,
  deleteFamilyAccount,
  AccountDeletionResult,
  setActiveDeviceView,
  sendAccountPasswordResetEmail,
  sanitizeAuthErrorMessage,
  updateCaregiverPin,
  saveSecureCaregiverPin,
  FamilyAccount
} from '../services/authService';
import {
  getDefaultBasicSubscription,
  getPermanentPremiumSubscription,
  fetchCloudFamilySubscription,
  saveSecureSubscription,
} from '../services/subscriptionService';
import { 
  setPairingCode, 
  subscribeToCloudChannel, 
  sendHeartbeat 
} from '../services/caregiverSync';
import { fetchFamilyState } from '../services/familySync';
import { BeeMascot } from './BeeYouLogo';
import { LegalModal } from './LegalModals';
import { useModalBackHandler } from '../services/modalBackHandler';
import { useModalFocus } from '../hooks/useModalFocus';
import { t } from '../services/translator';

// Subcomponents
import { AuthLoginCard } from './auth/AuthLoginCard';
import { AuthRegisterStep1 } from './auth/AuthRegisterStep1';
import { AuthForgotPasswordCard } from './auth/AuthForgotPasswordCard';
import { AccountDeletionModal } from './auth/AccountDeletionModal';

interface FamilyAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'login' | 'register' | 'forgot_password';
  /** Notified after an account is applied to the app context (registration or sign-in). */
  onAuthSuccess?: (account: FamilyAccount, role: 'child' | 'caregiver') => void;
}

export const FamilyAuthModal: React.FC<FamilyAuthModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'login',
  onAuthSuccess,
}) => {
  const {
    childProfile,
    userAgeGroup,
    userRole,
    updateChildProfile,
    setUserRole,
    setUserAgeGroup,
    setIsParentMode,
    setLinkedDeviceCode,
    setShowCaregiverModal,
    setShowPinModal,
    settings,
    updateSettings,
    subscription,
    setShowOnboardingModal,
    setSubscriptionTier,
    updateEnabledFeatures,
    savedProfiles,
    syncRemoteProfiles,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'forgot_password'>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab || 'login');
    }
  }, [isOpen, initialTab]);
  const [legalModalTab, setLegalModalTab] = useState<'privacy' | 'terms' | null>(null);
  const [currentAccount, setCurrentAccount] = useState<FamilyAccount | null>(() => getStoredFamilyAccount());
  const [showSwitchAccount, setShowSwitchAccount] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentAccount(getStoredFamilyAccount());
      setShowSwitchAccount(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleAccountChange = () => {
      setCurrentAccount(getStoredFamilyAccount());
    };
    window.addEventListener('beeyou_family_account_changed', handleAccountChange);
    window.addEventListener('beeyou_account_updated', handleAccountChange);
    return () => {
      window.removeEventListener('beeyou_family_account_changed', handleAccountChange);
      window.removeEventListener('beeyou_account_updated', handleAccountChange);
    };
  }, []);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginDeviceRole, setLoginDeviceRole] = useState<'child' | 'caregiver'>('caregiver');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Forgot password & PIN recovery state
  const [forgotInput, setForgotInput] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  // Register form state (Streamlined 1-step registration)
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regBackupEmail, setRegBackupEmail] = useState('');
  const [regCaregiverName, setRegCaregiverName] = useState('');
  const [regCaregiverRole, setRegCaregiverRole] = useState('Parent');
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);
  const [appleAuthLoading, setAppleAuthLoading] = useState(false);

  // Account deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return (
        params.get('action') === 'delete-account' ||
        params.get('delete') === 'true' ||
        window.location.pathname === '/delete-account'
      );
    }
    return false;
  });
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteResult, setDeleteResult] = useState<AccountDeletionResult | null>(null);
  const [acknowledgedSubNotice, setAcknowledgedSubNotice] = useState(false);
  const modalRef = React.useRef<HTMLDivElement>(null);
  const deleteOpenerRef = React.useRef<HTMLButtonElement>(null);

  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    modalId: 'family-auth',
    priority: 20,
  });
  useModalBackHandler(Boolean(legalModalTab), () => setLegalModalTab(null), 50);
  useModalBackHandler(showDeleteModal, () => setShowDeleteModal(false), 50);
  useModalBackHandler(isOpen && activeTab !== 'login', () => setActiveTab('login'));

  // Reset form whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setRegError(null);
    }
  }, [isOpen]);

  // Check if returning from Google / Apple OAuth redirect (especially for mobile browsers/PWAs)
  useEffect(() => {
    let isMounted = true;
    checkSocialRedirectResult()
      .then((res) => {
        if (!isMounted || !res) return;
        if (res.success && res.account) {
          applyAccountToContext(res.account, 'caregiver');
        } else if (res.message) {
          setLoginError(res.message);
          setRegError(res.message);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Listen for login/forgot password triggers from password reset flow
  useEffect(() => {
    const handleOpenLogin = (e: any) => {
      setActiveTab('login');
      if (e?.detail?.email) {
        setLoginEmail(e.detail.email);
      }
    };
    const handleOpenForgot = () => {
      setActiveTab('forgot_password');
    };
    window.addEventListener('beeyou_open_login', handleOpenLogin);
    window.addEventListener('beeyou_open_forgot_password', handleOpenForgot);
    return () => {
      window.removeEventListener('beeyou_open_login', handleOpenLogin);
      window.removeEventListener('beeyou_open_forgot_password', handleOpenForgot);
    };
  }, []);

  if (!isOpen) return null;

  const applyAccountToContext = (account: FamilyAccount, asRole: 'child' | 'caregiver') => {
    try {
      const code = account.familyCode || '';
      setPairingCode(code);
      if (code) {
        subscribeToCloudChannel(code);
      }

      if (setLinkedDeviceCode) {
        setLinkedDeviceCode(code);
      }

      // Immediately sync family child profiles to this device
      if (syncRemoteProfiles) {
        if (account.savedProfiles && Array.isArray(account.savedProfiles) && account.savedProfiles.length > 0) {
          syncRemoteProfiles(account.savedProfiles, account.activeProfileId);
        } else if (code) {
          fetchFamilyState(code).then((state) => {
            if (state?.savedProfiles && Array.isArray(state.savedProfiles) && state.savedProfiles.length > 0) {
              syncRemoteProfiles(state.savedProfiles, state.activeProfileId);
            }
          }).catch(() => {});
        }
      }

      // Mark onboarding as fully completed upon authenticated family account login/registration
      try {
        localStorage.removeItem('beeyou_active_caregiver_alert');
        localStorage.setItem('beeyou_onboarding_completed', 'true');
        sessionStorage.removeItem('beeyou_onboarding_current_step');
        sessionStorage.removeItem('beeyou_onboarding_name');
        sessionStorage.removeItem('beeyou_onboarding_persona');
        sessionStorage.removeItem('beeyou_onboarding_pairing');
      } catch {}
      if (setShowOnboardingModal) {
        setShowOnboardingModal(false);
      }

      if (account.familyCode) {
        fetchCloudFamilySubscription(account.familyCode).then((cloudSub) => {
          if (cloudSub && cloudSub.tier === 'premium' && cloudSub.status === 'active') {
            saveSecureSubscription(cloudSub).catch(() => {});
            window.dispatchEvent(new CustomEvent('beeyou_subscription_updated', { detail: cloudSub }));
          } else {
            const basicSub = getDefaultBasicSubscription();
            saveSecureSubscription(basicSub).catch(() => {});
            window.dispatchEvent(new CustomEvent('beeyou_subscription_updated', { detail: basicSub }));
          }
        }).catch(() => {});
      }

      if (asRole === 'caregiver') {
        setActiveDeviceView('caregiver');
        try {
          localStorage.setItem('beeyou_user_role', 'caregiver');
          localStorage.setItem('beeyou_active_device_view', 'caregiver');
        } catch {}
        if (setUserRole) setUserRole('caregiver');
        if ((account.subscriptionTier as string) === 'free' || (account.subscriptionTier as string) === 'basic') {
          if (setSubscriptionTier) setSubscriptionTier('basic');
          updateSettings({ voicePersona: 'system' });
        }
        updateChildProfile({
          name: account.childProfile.name,
          ageGroup: account.childProfile.ageGroup,
          userRole: 'caregiver_managing',
        });
        if (account.childProfile?.pin) {
          saveSecureCaregiverPin(account.childProfile.pin).catch(() => {});
        }
        setSuccessMessage(`Caregiver active! Linked with ${account.childProfile.name} (Code: ${account.familyCode}). Opening Caregiver Link...`);

        sendHeartbeat({
          role: 'caregiver',
          name: account.caregiverName || 'Caregiver',
          pairingCode: code,
        });
      } else {
        setActiveDeviceView('child');
        try {
          localStorage.setItem('beeyou_user_role', 'child_dependent');
          localStorage.setItem('beeyou_active_device_view', 'child');
        } catch {}
        setIsParentMode(false);
        if (setUserRole) setUserRole('child_dependent');
        if ((account.subscriptionTier as string) === 'free' || (account.subscriptionTier as string) === 'basic') {
          if (setSubscriptionTier) setSubscriptionTier('basic');
          updateSettings({ voicePersona: 'system' });
        }
        if (setUserAgeGroup) setUserAgeGroup(account.childProfile.ageGroup);
        updateChildProfile({
          name: account.childProfile.name,
          ageGroup: account.childProfile.ageGroup,
          userRole: 'self',
        });
        setSuccessMessage(`Logged in! Connected to ${account.caregiverName || 'Caregiver'}.`);

        sendHeartbeat({
          role: 'child_device',
          name: account.childProfile.name || 'Child',
          pairingCode: code,
        });
      }

      try {
        playChime('complete');
      } catch {}

      try {
        onAuthSuccess?.(account, asRole);
      } catch {}

      onClose();
      const safeCode = account.familyCode || '';
      if (typeof window !== 'undefined') {
        if (account.familyCode) {
        fetchCloudFamilySubscription(account.familyCode).then((cloudSub) => {
          if (cloudSub && cloudSub.tier === 'premium' && cloudSub.status === 'active') {
            saveSecureSubscription(cloudSub).catch(() => {});
            window.dispatchEvent(new CustomEvent('beeyou_subscription_updated', { detail: cloudSub }));
          } else {
            const basicSub = getDefaultBasicSubscription();
            saveSecureSubscription(basicSub).catch(() => {});
            window.dispatchEvent(new CustomEvent('beeyou_subscription_updated', { detail: basicSub }));
          }
        }).catch(() => {});
      }

      if (asRole === 'caregiver') {
          window.history.replaceState(null, '', `/?role=caregiver&code=${encodeURIComponent(safeCode)}`);
          window.dispatchEvent(new CustomEvent('beeyou_role_change', { detail: { role: 'caregiver' } }));
        } else {
          window.history.replaceState(null, '', `/?role=child&code=${encodeURIComponent(safeCode)}`);
          window.dispatchEvent(new CustomEvent('beeyou_role_change', { detail: { role: 'child' } }));
        }
      }
      if (typeof window !== 'undefined' && localStorage.getItem('beeyou_pending_pin_reset') === 'true') {
        const isAdultAcc = account?.childProfile?.ageGroup === 'adult';
        if (!isAdultAcc) {
          setShowPinModal(true);
        }
      }
    } catch (err) {
      console.error('Failed to apply account context:', err);
      onClose();
    }
  };


  const handleGoogleAuth = async (targetRole: 'child' | 'caregiver' = 'caregiver') => {
    const isRegister = activeTab === 'register';
    try {
      setGoogleAuthLoading(true);
      if (isRegister) {
        setRegLoading(true);
        setRegError(null);
      } else {
        setLoginLoading(true);
        setLoginError(null);
      }

      const res = await loginWithGoogle();

      setGoogleAuthLoading(false);
      if (isRegister) {
        setRegLoading(false);
      } else {
        setLoginLoading(false);
      }

      if (res.success && res.account) {
        applyAccountToContext(res.account, targetRole);
      } else {
        const msg = res.message || 'Google sign-in was not completed.';
        if (isRegister) {
          setRegError(msg);
        } else {
          setLoginError(msg);
        }
      }
    } catch (err: any) {
      setGoogleAuthLoading(false);
      setRegLoading(false);
      setLoginLoading(false);
      const msg = sanitizeAuthErrorMessage(err);
      if (isRegister) {
        setRegError(msg);
      } else {
        setLoginError(msg);
      }
    }
  };

  const handleAppleAuth = async (targetRole: 'child' | 'caregiver' = 'caregiver') => {
    const isRegister = activeTab === 'register';
    try {
      setAppleAuthLoading(true);
      if (isRegister) {
        setRegLoading(true);
        setRegError(null);
      } else {
        setLoginLoading(true);
        setLoginError(null);
      }

      const res = await loginWithApple();

      setAppleAuthLoading(false);
      if (isRegister) {
        setRegLoading(false);
      } else {
        setLoginLoading(false);
      }

      if (res.success && res.account) {
        applyAccountToContext(res.account, targetRole);
      } else {
        const msg = res.message || 'Apple sign-in was not completed.';
        if (isRegister) {
          setRegError(msg);
        } else {
          setLoginError(msg);
        }
      }
    } catch (err: any) {
      setAppleAuthLoading(false);
      setRegLoading(false);
      setLoginLoading(false);
      const msg = sanitizeAuthErrorMessage(err);
      if (isRegister) {
        setRegError(msg);
      } else {
        setLoginError(msg);
      }
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!loginEmail.trim()) {
        setLoginError('Please enter your family account email address.');
        return;
      }
      if (!loginPassword) {
        setLoginError('Please enter your account password.');
        return;
      }

      setLoginLoading(true);
      setLoginError(null);

      const res = await loginWithSharedEmail(loginEmail, loginPassword);
      setLoginLoading(false);

      if (res.success && res.account) {
        applyAccountToContext(res.account, loginDeviceRole);
      } else {
        setLoginError(res.message || 'Login failed. Please verify email and password.');
        try {
          playChime('tap');
        } catch {}
      }
    } catch (err: any) {
      setLoginLoading(false);
      setLoginError(sanitizeAuthErrorMessage(err));
    }
  };

  const handleRegisterSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      const cleanEmail = regEmail.trim();
      if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
        setRegError('Please enter a valid email address.');
        return;
      }

      if (!regPassword || regPassword.length < 8) {
        setRegError('Please choose a password with at least 8 characters to secure your family space.');
        return;
      }

      if (!regConfirmPassword || regPassword !== regConfirmPassword) {
        setRegError('Passwords do not match. Please ensure both password fields are identical.');
        return;
      }

      setRegLoading(true);
      setRegError(null);

      // Auto-derive names from existing local state or email
      const isAdult = userAgeGroup === 'adult' || userRole === 'independent_adult';
      const existingChildName = childProfile?.name?.trim() || (savedProfiles && savedProfiles[0]?.name) || 'My Child';
      const emailPrefix = cleanEmail.split('@')[0];
      const capitalizedPrefix = emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
      const effectiveCaregiverName = isAdult ? existingChildName : (regCaregiverName.trim() || capitalizedPrefix);
      const effectiveCaregiverRole = isAdult ? 'Self' : (regCaregiverRole.trim() || 'Parent / Caregiver');

      const res = await registerSharedFamilyAccount({
        email: cleanEmail,
        password: regPassword,
        backupEmail: regBackupEmail.trim() || undefined,
        caregiverName: effectiveCaregiverName,
        caregiverRole: effectiveCaregiverRole,
        childName: existingChildName,
        childAgeGroup: (userAgeGroup as UserAgeGroup) || 'kid',
        pin: settings?.pin || '',
      });

      setRegLoading(false);

      if (res.success && res.account) {
        applyAccountToContext(res.account, 'caregiver');
      } else {
        setRegError(res.message || 'Registration failed. Please check fields.');
        try {
          playChime('tap');
        } catch {}
      }
    } catch (err: any) {
      setRegLoading(false);
      setRegError(sanitizeAuthErrorMessage(err));
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotInput.trim()) {
      setForgotError('Please enter your primary email or registered backup email.');
      return;
    }
    try {
      setForgotLoading(true);
      setForgotError(null);
      setForgotSuccess(null);
      const res = await sendAccountPasswordResetEmail(forgotInput);
      setForgotLoading(false);

      if (res.success) {
        setForgotSuccess(res.message);
        try {
          localStorage.setItem('beeyou_pending_pin_reset', 'true');
          playChime('complete');
        } catch {}
      } else {
        setForgotError(res.message);
        try {
          playChime('tap');
        } catch {}
      }
    } catch (err: any) {
      setForgotLoading(false);
      setForgotError(sanitizeAuthErrorMessage(err));
    }
  };

  const handleLogout = async () => {
    try {
      await logoutFamilyAccount();
      setCurrentAccount(null);
      setSuccessMessage('Logged out of Shared Family Account.');
      try {
        playChime('tap');
      } catch {}
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
      }, 500);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const hasActiveSubscription = Boolean(
    subscription && (
      subscription.tier === 'premium' ||
      subscription.status === 'active' ||
      subscription.status === 'trial'
    )
  );

  const handleExecuteDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setDeleteLoading(true);
      setDeleteError(null);
      setDeleteResult(null);

      const res = await deleteFamilyAccount(deletePassword);
      setDeleteLoading(false);
      setDeleteResult(res);

      if (res.success) {
        playChime('clear');
        setCurrentAccount(null);
        setTimeout(() => {
          if (typeof window !== 'undefined') {
            window.location.reload();
          }
        }, 1800);
      } else {
        setDeleteError(res.message);
        playChime('clear');
      }
    } catch (err: any) {
      setDeleteLoading(false);
      setDeleteError(err?.message || 'Failed to delete account.');
    }
  };

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("Shared Family Account")}
      className="fixed inset-0 z-[100000] bg-[#FAF8F5] dark:bg-slate-950 flex flex-col overflow-hidden animate-in fade-in duration-200"
    >
      <div className="w-full h-full flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        
        {/* TOP HEADER */}
        <div className="pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] px-3.5 sm:px-6 pb-3.5 sm:pb-4 [@media(max-height:500px)]:py-1.5 bg-gradient-to-r from-amber-500 via-amber-600 to-indigo-700 text-white flex items-center justify-between shrink-0 shadow-md gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-white shadow-inner shrink-0">
              <BeeMascot size="xs" pose="celebrating" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/25 text-white whitespace-nowrap shrink-0 shadow-2xs">
                  <span className="sm:hidden">Shared Family</span>
                  <span className="hidden sm:inline">Shared Family Account</span>
                </span>
                <span className="text-[11px] sm:text-xs text-amber-100 font-bold whitespace-nowrap shrink-0">
                  1 Email Links Both Devices
                </span>
              </div>
              <h2 className="text-sm sm:text-base md:text-lg font-black text-white mt-0.5 tracking-tight leading-tight truncate sm:whitespace-normal">
                Connect Caregiver &amp; User
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-2xl bg-white/20 hover:bg-white/30 text-white transition-all cursor-pointer flex items-center justify-center shrink-0 active:scale-95"
            title={t("Close")}
            aria-label={t("Close family account modal")}
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* TAB SELECTOR */}
        <div className="p-2 sm:px-6 bg-amber-100/60 dark:bg-slate-800 border-b border-amber-200/80 dark:border-slate-700 flex shrink-0 text-xs font-bold">
          <div className="w-full max-w-2xl mx-auto flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                setShowSwitchAccount(false);
                playChime('tap');
              }}
              className={`flex-1 py-2.5 px-3 rounded-2xl transition cursor-pointer flex items-center justify-center ${
                activeTab === 'login'
                  ? 'bg-indigo-600 text-white shadow-xs font-black'
                  : 'bg-white/70 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-white'
              }`}
            >
              <span>{currentAccount ? 'Family Account' : 'Sign In with Email'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('register');
                playChime('tap');
              }}
              className={`flex-1 py-2.5 px-3 rounded-2xl transition cursor-pointer flex items-center justify-center ${
                activeTab === 'register'
                  ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-xs font-black'
                  : 'bg-white/70 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-white'
              }`}
            >
              <span>Create New Family</span>
            </button>

            {activeTab === 'forgot_password' && (
              <button
                type="button"
                className="flex-1 py-2.5 px-3 rounded-2xl transition cursor-pointer flex items-center justify-center bg-indigo-700 text-white shadow-xs font-black"
              >
                <span>Recover Account</span>
              </button>
            )}
          </div>
        </div>

        {/* MODAL BODY CONTENT */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 pb-[calc(env(safe-area-inset-bottom,0px)+2rem)]">
          <div className="max-w-2xl mx-auto space-y-5">
            {successMessage && (
              <div className="p-4 rounded-2xl bg-emerald-500 text-white font-bold text-sm shadow-lg animate-in zoom-in-95">
                <p className="font-black text-white">{successMessage}</p>
                <p className="text-xs text-emerald-100 mt-0.5">Connecting and loading your environment...</p>
              </div>
            )}

            {/* TAB: SIGN IN WITH SHARED EMAIL / GOOGLE / APPLE (OR ACTIVE FAMILY CARD) */}
            {activeTab === 'login' && currentAccount && !showSwitchAccount ? (
              <div className="p-5 rounded-3xl bg-amber-500/10 dark:bg-slate-800/90 border-2 border-amber-400/40 dark:border-slate-700 space-y-4 text-xs animate-in fade-in">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 border border-amber-300 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                      <Crown className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-black text-base text-slate-900 dark:text-white">
                          {currentAccount.caregiverName || 'Caregiver'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider">
                          Signed In
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-950/80 text-amber-950 dark:text-amber-300 text-[10px] font-black uppercase tracking-wider">
                          {currentAccount.caregiverRole || 'Account Owner'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium">
                        {currentAccount.email} • Code: <strong className="font-mono text-amber-800 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 rounded">{currentAccount.familyCode}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 hover:bg-stone-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold border border-stone-200 dark:border-slate-600 transition cursor-pointer"
                    >
                      <span>Sign Out</span>
                    </button>
                    <button
                      ref={deleteOpenerRef}
                      type="button"
                      onClick={() => {
                        setShowDeleteModal(true);
                        setDeletePassword('');
                        setDeleteError(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 font-bold border border-rose-200 dark:border-rose-900 transition cursor-pointer"
                    >
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {/* Synced Profiles Strip */}
                {savedProfiles && savedProfiles.length > 0 && (
                  <div className="pt-3 border-t border-amber-200/60 dark:border-slate-700/80 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-600 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Synced Profiles ({savedProfiles.length})</span>
                      </span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-black">Cloud Active</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {savedProfiles.map((p) => (
                        <span
                          key={p.id}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 font-black text-xs text-slate-800 dark:text-slate-200 shadow-2xs"
                        >
                          <span>{p.name || 'Profile'}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-amber-200/60 dark:border-slate-700/80 flex flex-col sm:flex-row items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSwitchAccount(true);
                      playChime('tap');
                    }}
                    className="w-full sm:flex-1 py-2.5 rounded-xl border border-dashed border-stone-300 dark:border-slate-600 hover:bg-stone-50 dark:hover:bg-slate-800 text-stone-600 dark:text-slate-300 font-bold text-xs transition cursor-pointer text-center"
                  >
                    <span>Switch Account / Sign In with Another Email</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#5B8E7D] hover:bg-[#4E7D6D] text-white font-black text-xs shadow-xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Done</span>
                  </button>
                </div>
              </div>
            ) : activeTab === 'login' ? (
              <div className="space-y-3">
                {currentAccount && showSwitchAccount && (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Currently signed in as: <strong className="font-bold">{currentAccount.email}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSwitchAccount(false)}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold border border-slate-200 dark:border-slate-600 hover:bg-slate-100"
                    >
                      Return to Active Account
                    </button>
                  </div>
                )}
                <AuthLoginCard
                  loginEmail={loginEmail}
                  setLoginEmail={setLoginEmail}
                  loginPassword={loginPassword}
                  setLoginPassword={setLoginPassword}
                  showLoginPassword={showLoginPassword}
                  setShowLoginPassword={setShowLoginPassword}
                  loginDeviceRole={loginDeviceRole}
                  setLoginDeviceRole={setLoginDeviceRole}
                  loginLoading={loginLoading}
                  loginError={loginError}
                  googleAuthLoading={googleAuthLoading}
                  appleAuthLoading={appleAuthLoading}
                  onSubmit={handleLoginSubmit}
                  onGoogleAuth={() => handleGoogleAuth(loginDeviceRole)}
                  onAppleAuth={() => handleAppleAuth(loginDeviceRole)}
                  onForgotPassword={() => {
                    setActiveTab('forgot_password');
                    setForgotError(null);
                    setForgotSuccess(null);
                    playChime('tap');
                  }}
                  onOpenTerms={() => setLegalModalTab('terms')}
                  onOpenPrivacy={() => setLegalModalTab('privacy')}
                  onReturnToSetup={onClose}
                />
              </div>
            ) : null}

            {/* TAB 3: REGISTER NEW FAMILY / ADULT SPACE */}
            {activeTab === 'register' && (
              <AuthRegisterStep1
                regEmail={regEmail}
                setRegEmail={setRegEmail}
                regPassword={regPassword}
                setRegPassword={setRegPassword}
                regConfirmPassword={regConfirmPassword}
                setRegConfirmPassword={setRegConfirmPassword}
                showRegPassword={showRegPassword}
                setShowRegPassword={setShowRegPassword}
                showRegConfirmPassword={showRegConfirmPassword}
                setShowRegConfirmPassword={setShowRegConfirmPassword}
                regBackupEmail={regBackupEmail}
                setRegBackupEmail={setRegBackupEmail}
                regLoading={regLoading}
                regError={regError}
                googleAuthLoading={googleAuthLoading}
                appleAuthLoading={appleAuthLoading}
                onGoogleAuth={() => handleGoogleAuth('caregiver')}
                onAppleAuth={() => handleAppleAuth('caregiver')}
                onSubmit={handleRegisterSubmit}
                onOpenTerms={() => setLegalModalTab('terms')}
                onOpenPrivacy={() => setLegalModalTab('privacy')}
              />
            )}

            {/* TAB 4: FORGOT PASSWORD / PIN RECOVERY */}
            {activeTab === 'forgot_password' && (
              <AuthForgotPasswordCard
                forgotInput={forgotInput}
                setForgotInput={setForgotInput}
                forgotLoading={forgotLoading}
                forgotError={forgotError}
                forgotSuccess={forgotSuccess}
                onSubmit={handleForgotPasswordSubmit}
                onReturnToLogin={() => {
                  setActiveTab('login');
                  setForgotError(null);
                  setForgotSuccess(null);
                  playChime('tap');
                }}
              />
            )}

            {/* HIGHLIGHT: ADVANTAGES OF HAVING A SHARED FAMILY EMAIL */}
            <div className="p-4 sm:p-5 rounded-3xl bg-emerald-50/90 dark:bg-slate-800 border-2 border-emerald-300 dark:border-slate-700 space-y-3">
              <div className="text-emerald-950 dark:text-emerald-200 font-black text-sm">
                Advantages of Having a Shared Family Email:
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    <strong>Only 1 Email Needed:</strong> Users do not need their own email or password.
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    <strong>Permanent Device Sync:</strong> No QR codes or expiring codes required. Log in once to stay linked.
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    <strong>Cloud Routine Backup:</strong> Schedules, photo tiles &amp; AAC voices are safely backed up in the cloud.
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    <strong>Real-Time Help SOS:</strong> Instant 1-tap alerts stream to the caregiver from school or therapy.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* 
        Account Deletion Modal (Triggered by Delete button on Active Account card)
        Renders AccountDeletionModal with:
        - Direct Apple App Store subscriptions management link: https://apps.apple.com/account/subscriptions
        - Direct Google Play Store subscriptions management link: https://play.google.com/store/account/subscriptions
        - Active subscription warning and acknowledgment: hasActiveSubscription && acknowledgedSubNotice
        - Step-by-step audit: Deletion Lifecycle Progress
        - Action Required callout: Action Required to Complete Deletion with partialFailure
        - Retry capability: Retry Remaining Steps
      */}
      <AccountDeletionModal
        isOpen={showDeleteModal}
        openerRef={deleteOpenerRef}
        hasActiveSubscription={hasActiveSubscription}
        deletePassword={deletePassword}
        setDeletePassword={setDeletePassword}
        deleteLoading={deleteLoading}
        deleteError={deleteError}
        deleteResult={deleteResult}
        acknowledgedSubNotice={acknowledgedSubNotice}
        setAcknowledgedSubNotice={setAcknowledgedSubNotice}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteResult(null);
          setDeleteError(null);
        }}
        onExecuteDelete={handleExecuteDeleteAccount}
      />

      {legalModalTab && (
        <LegalModal
          isOpen={Boolean(legalModalTab)}
          onClose={() => setLegalModalTab(null)}
          initialTab={legalModalTab}
        />
      )}
    </div>
  );
};
