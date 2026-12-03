import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Shield, ArrowLeft, Check, Lock, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { t } from '../services/translator';
import { verifyPin } from '../utils/security';
import {
  setActiveDeviceView,
  getActiveDeviceView,
  getStoredFamilyAccount,
  updateCaregiverPin,
  saveSecureCaregiverPin,
} from '../services/authService';
import { getProfileMascotIcon } from '../data/mascotOptions';
import { TrialCrownSticker, BeeMascotSticker } from './icons/JournalStickers';
import { isAdultUser } from '../utils/personaHelpers';
import { UserPersona } from '../types';

const AVAILABLE_MASCOTS = [
  { id: 'bee', name: 'Honey Bee', icon: '/assets/stickers/bee_mascot.webp' },
  { id: 'turtle', name: 'Wise Turtle', icon: '/assets/stickers/turtle_mascot.webp' },
  { id: 'dino', name: 'Rex Dino', icon: '/assets/stickers/dino_rex.webp' },
  { id: 'frog', name: 'Hoppy Frog', icon: '/assets/stickers/frog_mascot.webp' },
  { id: 'space', name: 'Astro Pup', icon: '/assets/stickers/space_mascot.webp' },
  { id: 'train', name: 'Steam Train', icon: '/assets/stickers/train_mascot.webp' },
  { id: 'ocean', name: 'Splash Dolphin', icon: '/assets/stickers/ocean_mascot.webp' },
  { id: 'star', name: 'Golden Star', icon: '/assets/stickers/star_gold.webp' },
];

export const WhosUsingModal: React.FC = () => {
  const {
    showWhosUsingModal,
    setShowWhosUsingModal,
    childProfile,
    savedProfiles,
    activeProfileId,
    switchChildProfile,
    addChildProfile,
    settings,
    isParentMode,
    setIsParentMode,
    isPremium,
    triggerUpgrade,
    userPersona,
    userAgeGroup,
    userRole,
  } = useApp();

  const isAdult = isAdultUser(userPersona, userAgeGroup, userRole);
  const activeDeviceView = getActiveDeviceView();
  const isSupportingMode = isParentMode || activeDeviceView === 'caregiver' || userRole === 'caregiver';
  const hasConfiguredPin = Boolean(settings?.pin && String(settings.pin).trim().length > 0);

  const [view, setView] = useState<'profiles' | 'pin' | 'create_pin' | 'add'>('profiles');
  const [pinInput, setPinInput] = useState<string>('');
  const [confirmPinInput, setConfirmPinInput] = useState<string>('');
  const [createPinStep, setCreatePinStep] = useState<'enter' | 'confirm'>('enter');
  const [pinError, setPinError] = useState<boolean>(false);
  const [pinErrorMsg, setPinErrorMsg] = useState<string | null>(null);
  const [isSubmittingPin, setIsSubmittingPin] = useState<boolean>(false);
  const [newProfileName, setNewProfileName] = useState<string>('');
  const [newProfileEmoji, setNewProfileEmoji] = useState<string>('bee');
  const [selectedPersona, setSelectedPersona] = useState<UserPersona>(isAdult ? 'adult' : 'child');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Reset state on open
  useEffect(() => {
    if (showWhosUsingModal) {
      setView('profiles');
      setPinInput('');
      setConfirmPinInput('');
      setCreatePinStep('enter');
      setPinError(false);
      setPinErrorMsg(null);
      setIsSubmittingPin(false);
      setNewProfileName('');
      setSelectedPersona(isAdult ? 'adult' : 'child');
    }
  }, [showWhosUsingModal, isAdult]);

  // Ensure each modal view starts cleanly at top of scroll region
  useEffect(() => {
    if (showWhosUsingModal && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [view, showWhosUsingModal]);

  // Handle escape key
  useEffect(() => {
    if (!showWhosUsingModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowWhosUsingModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showWhosUsingModal, setShowWhosUsingModal]);

  if (!showWhosUsingModal) return null;

  const handleClose = () => {
    playChime('tap');
    setShowWhosUsingModal(false);
  };

  const handleSelectUserProfile = (profileId: string) => {
    playChime('complete');
    triggerHaptic(25, true);
    switchChildProfile(profileId);
    setShowWhosUsingModal(false);
  };

  const enterCaregiverHub = () => {
    playChime('complete');
    triggerHaptic(35, true);
    setIsParentMode(true);
    setActiveDeviceView('caregiver');
    try {
      sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
      localStorage.setItem('beeyou_active_device_view', 'caregiver');
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('beeyou_role_change', { detail: { role: 'caregiver' } }));
    }
    setShowWhosUsingModal(false);
  };

  const handleSelectCaregiver = () => {
    playChime('tap');
    triggerHaptic(15, true);
    setPinInput('');
    setConfirmPinInput('');
    setCreatePinStep('enter');
    setPinError(false);
    setPinErrorMsg(null);
    setIsSubmittingPin(false);
    setView(hasConfiguredPin ? 'pin' : 'create_pin');
  };

  const handleDigit = async (digit: string) => {
    if (isSubmittingPin) return;

    if (view === 'create_pin') {
      setPinError(false);
      setPinErrorMsg(null);

      if (createPinStep === 'enter') {
        if (pinInput.length < 4) {
          const next = pinInput + digit;
          setPinInput(next);
          playChime('tap');
          if (next.length === 4) {
            setTimeout(() => {
              setCreatePinStep('confirm');
            }, 150);
          }
        }
      } else if (confirmPinInput.length < 4) {
        const next = confirmPinInput + digit;
        setConfirmPinInput(next);
        playChime('tap');
        if (next.length === 4) {
          if (next === pinInput) {
            setIsSubmittingPin(true);
            try {
              const ok = await updateCaregiverPin(next);
              if (ok) {
                enterCaregiverHub();
                return;
              }
              setPinError(true);
              setPinErrorMsg(t('Could not save PIN. Please try again.'));
            } catch {
              setPinError(true);
              setPinErrorMsg(t('Could not save PIN. Please try again.'));
            } finally {
              setIsSubmittingPin(false);
            }
          } else {
            setPinError(true);
            setPinErrorMsg(t('PINs did not match. Try again.'));
            playChime('clear');
            triggerHaptic(40, true);
            setTimeout(() => {
              setPinInput('');
              setConfirmPinInput('');
              setCreatePinStep('enter');
              setPinError(false);
            }, 600);
          }
        }
      }
      return;
    }

    if (pinInput.length < 4) {
      const next = pinInput + digit;
      setPinInput(next);
      playChime('tap');
      setPinError(false);
      setPinErrorMsg(null);

      if (next.length === 4) {
        setIsSubmittingPin(true);
        try {
          const result = await verifyPin(next, settings.pin);
          if (result.valid) {
            if (result.shouldUpgrade && result.upgradedHash) {
              saveSecureCaregiverPin(result.upgradedHash).catch(() => {});
            }
            enterCaregiverHub();
          } else {
            setPinError(true);
            if (result.isLocked) {
              setPinErrorMsg(`${t('Too many attempts. Wait')} ${result.remainingLockoutSeconds || 30}s.`);
            }
            playChime('clear');
            triggerHaptic(40, true);
            setTimeout(() => {
              setPinInput('');
              setPinError(false);
            }, 600);
          }
        } finally {
          setIsSubmittingPin(false);
        }
      }
    }
  };

  const handleBackspace = () => {
    if (isSubmittingPin) return;
    if (view === 'create_pin' && createPinStep === 'confirm') {
      setConfirmPinInput((prev) => prev.slice(0, -1));
    } else {
      setPinInput((prev) => prev.slice(0, -1));
    }
    playChime('tap');
  };

  const handleCreateProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newProfileName.trim();
    if (!clean) return;

    if (!isPremium && savedProfiles.length >= 1) {
      triggerUpgrade(
        t('BeeYou Basic includes 1 profile. Upgrade to BeeYou Plus to create multiple profiles for siblings or students!')
      );
      setShowWhosUsingModal(false);
      return;
    }

    const success = addChildProfile(clean, newProfileEmoji, selectedPersona);
    if (success) {
      playChime('complete');
      triggerHaptic(30, true);
      setView('profiles');
      setNewProfileName('');
    }
  };

  const displayedProfiles = savedProfiles.length > 0 ? savedProfiles : [
    {
      id: 'default-profile',
      name: childProfile.name?.trim() || t('Child'),
      avatarEmoji: childProfile.avatarEmoji || 'bee',
      voicePersona: 'system',
      profileData: childProfile,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whos-using-title"
      className="fixed inset-0 z-[250] bg-black/85 backdrop-blur-xl flex items-center justify-center p-2.5 sm:p-4 md:p-6 animate-in fade-in duration-200 overflow-hidden"
    >
      <div className="relative w-full max-w-2xl max-h-[min(92dvh,820px)] rounded-[2rem] sm:rounded-[2.5rem] bg-gradient-to-b from-[#1c1815] via-[#141210] to-[#0c0a09] border-2 border-white/15 text-white shadow-2xl flex flex-col min-h-0 overflow-hidden">
        
        {/* Top Close Button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-all cursor-pointer active:scale-90 z-30"
          title={t('Close')}
          aria-label={t('Close')}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Scrollable Modal Body Container */}
        <div
          ref={scrollContainerRef}
          id="whos-using-scroll-container"
          className="w-full flex-1 min-h-0 max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-3.5rem)] sm:max-h-[min(calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-2.5rem),816px)] overflow-y-auto overflow-x-hidden p-4 sm:p-8 overscroll-y-contain touch-pan-y [-webkit-overflow-scrolling:touch] scrollbar-thin"
        >
          <div className="w-full flex flex-col items-center">

        {/* VIEW 1: PROFILES GRID (Netflix Style) */}
        {view === 'profiles' && (
          <div className="w-full flex flex-col items-center">
            {/* Top Branding Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-black uppercase tracking-wider mb-2">
              <BeeMascotSticker className="w-4 h-4 object-contain inline-block" />
              <span>
                {isSupportingMode
                  ? `${getStoredFamilyAccount()?.caregiverName || t('Caregiver')} • ${t('Family Profiles')}`
                  : isAdult
                  ? t('Account Profiles')
                  : t('Family Profiles')}
              </span>
            </div>

            <h2 id="whos-using-title" className="text-xl sm:text-3xl font-black text-center tracking-tight text-white mb-1.5">
              {t("Who's using BeeYou?")}
            </h2>
                <p className="text-xs sm:text-sm text-slate-400 text-center mb-6 sm:mb-8 max-w-sm font-medium">
              {isSupportingMode
                ? t('Switch which child you are supporting, or tap Caregiver Hub.')
                : hasConfiguredPin
                ? t('Select your profile for instant access, or tap Caregiver to unlock with your PIN.')
                : t('Select your profile for instant access, or tap Caregiver to create a PIN and open Support Hub.')}
            </p>

            {/* Profile Tiles Row / Grid */}
            <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5 w-full max-w-xl mb-6">
              
              {/* Caregiver Profile Tile (Always visible for primary account identity) */}
              <button
                type="button"
                onClick={() => {
                  if (isSupportingMode) {
                    playChime('tap');
                    triggerHaptic(15, true);
                    setShowWhosUsingModal(false);
                  } else {
                    handleSelectCaregiver();
                  }
                }}
                className="group flex flex-col items-center gap-2 w-24 sm:w-28 p-2 rounded-3xl hover:bg-white/5 transition-all cursor-pointer active:scale-95 text-center shrink-0"
                title={
                  isSupportingMode
                    ? `${getStoredFamilyAccount()?.caregiverName || t('Caregiver')} (${t('Active')})`
                    : hasConfiguredPin
                    ? t('Caregiver • PIN')
                    : t('Caregiver • Create PIN')
                }
              >
                <div className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-amber-600/30 via-slate-800 to-slate-900 border-2 transition-all shadow-xl flex items-center justify-center p-3 ${
                  isSupportingMode
                    ? 'border-amber-400 ring-4 ring-amber-400/30 scale-105'
                    : 'border-amber-400/60 group-hover:border-amber-400 group-hover:scale-105'
                }`}>
                  <TrialCrownSticker className="w-10 h-10 object-contain drop-shadow-md" />
                  <div className={`absolute -bottom-2 px-2 py-0.5 rounded-full font-black text-[9px] flex items-center gap-0.5 shadow-md uppercase tracking-wider ${
                    isSupportingMode ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-slate-950'
                  }`}>
                    {isSupportingMode ? (
                      <>
                        <Check className="w-2.5 h-2.5" />
                        <span>{t('Active')}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-2.5 h-2.5" />
                        <span>{hasConfiguredPin ? 'PIN' : t('Create PIN')}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="w-full mt-1 px-1">
                  <span className="text-[11px] sm:text-sm font-black text-amber-300 group-hover:text-amber-200 truncate block">
                    {getStoredFamilyAccount()?.caregiverName || t('Caregiver')}
                  </span>
                  <span className="text-[8.5px] xs:text-[9.5px] sm:text-[10px] text-slate-400 font-bold block truncate">
                    {isSupportingMode
                      ? t('Caregiver Hub')
                      : hasConfiguredPin
                      ? t('Caregiver • PIN')
                      : t('Create a PIN')}
                  </span>
                </div>
              </button>

              {/* User / Child Profiles */}
              {displayedProfiles.map((p) => {
                const isActive = p.id === activeProfileId;
                const mascotSrc = getProfileMascotIcon(p.avatarEmoji || 'bee');

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectUserProfile(p.id)}
                    className="group flex flex-col items-center gap-2 w-24 sm:w-28 p-2 rounded-3xl hover:bg-white/5 transition-all cursor-pointer active:scale-95 text-center shrink-0"
                  >
                    <div className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 border-2 transition-all shadow-xl flex items-center justify-center p-2.5 ${
                      isActive && !isSupportingMode
                        ? 'border-amber-300 ring-4 ring-amber-400/30 scale-105'
                        : isActive && isSupportingMode
                        ? 'border-emerald-400 ring-4 ring-emerald-400/30 scale-105'
                        : 'border-white/20 group-hover:border-amber-400 group-hover:scale-105'
                    }`}>
                      {mascotSrc ? (
                        <img
                          src={mascotSrc}
                          alt={p.name}
                          className="w-full h-full object-contain pointer-events-none drop-shadow-md"
                        />
                      ) : (
                        <BeeMascotSticker className="w-full h-full object-contain pointer-events-none drop-shadow-md" />
                      )}
                      {isActive && (
                        <div className="absolute -bottom-2 px-2 py-0.5 rounded-full bg-emerald-500 text-white font-black text-[9px] flex items-center gap-0.5 shadow-md uppercase tracking-wider">
                          <Check className="w-2.5 h-2.5" />
                          <span>{isSupportingMode ? t('Supporting') : t('Active')}</span>
                        </div>
                      )}
                    </div>
                    <div className="w-full mt-1 px-1">
                      <span className="text-[11px] sm:text-sm font-black text-slate-200 group-hover:text-amber-300 truncate block">
                        {p.name === 'Primary Profile' ? t('Primary Profile') : (p.name || t('User'))}
                      </span>
                      <span className="text-[8.5px] xs:text-[9.5px] sm:text-[10px] text-amber-300/80 font-bold block truncate">
                        {isSupportingMode ? (isActive ? t('Live Now') : t('Tap to Switch')) : t('Instant Access')}
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Add Profile Tile */}
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setView('add');
                }}
                className="group flex flex-col items-center gap-2 w-24 sm:w-28 p-2 rounded-3xl hover:bg-white/5 transition-all cursor-pointer active:scale-95 text-center shrink-0"
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/5 border-2 border-dashed border-white/25 group-hover:border-white/50 group-hover:bg-white/10 transition-all flex items-center justify-center text-slate-400 group-hover:text-white">
                  <Plus className="w-8 h-8" />
                </div>
                <div className="w-full mt-1 px-1">
                  <span className="text-[11px] sm:text-sm font-bold text-slate-400 group-hover:text-white truncate block">
                    + {t('Add Profile')}
                  </span>
                </div>
              </button>

            </div>

            {/* Quick Switch to Main App when in Supporting Mode */}
            {isSupportingMode && (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={() => {
                    playChime('tap');
                    triggerHaptic(20, true);
                    setIsParentMode(false);
                    setActiveDeviceView('child');
                    setShowWhosUsingModal(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer border border-white/10"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('Switch to Main Child App')}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 2 & 2B: 4-DIGIT PIN CHALLENGE OR CREATE PIN (For Caregiver Access) */}
        {(view === 'pin' || view === 'create_pin') && (() => {
          const isCreateFlow = view === 'create_pin';
          const activePinValue = isCreateFlow && createPinStep === 'confirm' ? confirmPinInput : pinInput;

          return (
          <div className="w-full max-w-xs flex flex-col items-center animate-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                setView('profiles');
              }}
              className="self-start flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 text-xs font-bold mb-3 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('Back to Profiles')}</span>
            </button>

            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-2 shadow-xs">
              <Shield className="w-6 h-6" />
            </div>

            <h3 className="text-base sm:text-lg font-black text-white text-center">
              {isCreateFlow
                ? createPinStep === 'confirm'
                  ? t('Confirm Support Hub PIN')
                  : t('Create Support Hub PIN')
                : t('Enter Support Hub PIN')}
            </h3>
            <p className="text-xs text-slate-400 text-center mt-0.5 mb-4 font-medium">
              {isCreateFlow
                ? createPinStep === 'confirm'
                  ? t('Re-enter your 4-digit PIN to save and unlock Support Hub.')
                  : t('No PIN is set yet. Choose a 4-digit PIN to protect Support Hub.')
                : t('Unlock Support Hub with live alerts, chat, and reports.')}
            </p>

            {pinErrorMsg && (
              <p className="text-xs font-bold text-red-400 text-center mb-3">
                {pinErrorMsg}
              </p>
            )}

            {/* 4 PIN Dots */}
            <div className={`flex items-center gap-3.5 mb-6 ${pinError ? 'animate-bounce' : ''}`}>
              {[1, 2, 3, 4].map((idx) => {
                const filled = activePinValue.length >= idx;
                return (
                  <div
                    key={idx}
                    className={`w-4 h-4 rounded-full border-2 transition-all ${
                      pinError
                        ? 'border-red-500 bg-red-500/50 shadow-md shadow-red-500/50'
                        : filled
                        ? 'border-amber-400 bg-amber-400 shadow-md shadow-amber-400/50 scale-110'
                        : 'border-slate-600 bg-transparent'
                    }`}
                  />
                );
              })}
            </div>

            {/* Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2 w-full max-w-[240px]">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="h-12 rounded-2xl bg-white/5 hover:bg-white/15 active:bg-amber-500 active:text-slate-950 text-white font-black text-lg transition-all cursor-pointer shadow-xs"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  if (isCreateFlow && createPinStep === 'confirm') {
                    setConfirmPinInput('');
                    setCreatePinStep('enter');
                    setPinInput('');
                  } else {
                    setView('profiles');
                  }
                }}
                className="h-12 rounded-2xl bg-transparent hover:bg-white/5 text-slate-400 font-bold text-xs transition cursor-pointer"
              >
                {t('Cancel')}
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-12 rounded-2xl bg-white/5 hover:bg-white/15 active:bg-amber-500 active:text-slate-950 text-white font-black text-lg transition-all cursor-pointer shadow-xs"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className="h-12 rounded-2xl bg-white/5 hover:bg-white/15 active:bg-white/25 text-slate-300 font-bold text-base transition-all cursor-pointer shadow-xs flex items-center justify-center"
                title={t('Backspace')}
              >
                ⌫
              </button>
            </div>
          </div>
          );
        })()}

        {/* VIEW 3: ADD NEW PROFILE FORM */}
        {view === 'add' && (
          <form onSubmit={handleCreateProfileSubmit} className="w-full max-w-md flex flex-col items-center animate-in zoom-in-95 duration-150">
            {/* Top Navigation Row */}
            <div className="w-full flex items-center justify-between mb-2 pr-10 sm:pr-12">
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setView('profiles');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 text-xs font-bold cursor-pointer active:scale-95 transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('Back to Profiles')}</span>
              </button>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                <BeeMascotSticker className="w-3.5 h-3.5 object-contain inline-block" />
                <span>{t('Profile Studio')}</span>
              </div>
            </div>

            <h3 className="text-xl sm:text-2xl font-black text-white text-center mb-1">
              {t('Add New Profile')}
            </h3>
            <p className="text-xs text-slate-400 text-center mb-4 font-medium max-w-sm">
              {t('Personalize routines, communication, and sensory tools.')}
            </p>

            {/* 1. LIVE AVATAR PREVIEW CARD */}
            <div className="w-full rounded-3xl bg-gradient-to-br from-amber-500/20 via-amber-500/5 to-white/5 border-2 border-amber-400/40 p-3.5 sm:p-4 mb-4 flex items-center gap-3.5 sm:gap-4 shadow-xl">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-600 p-2 flex items-center justify-center shrink-0 shadow-md ring-4 ring-amber-400/20">
                <img
                  src={getProfileMascotIcon(newProfileEmoji)}
                  alt={newProfileName || 'Preview'}
                  className="w-full h-full object-contain drop-shadow-md pointer-events-none"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[9.5px] font-black text-amber-300 uppercase tracking-widest block">
                  {t('Live Avatar Preview')}
                </span>
                <h4 className="text-lg sm:text-xl font-black text-white truncate leading-tight">
                  {newProfileName.trim() || (selectedPersona === 'adult' ? t('Your Name') : t('Name'))}
                </h4>
                <div className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-slate-200">
                  <User className="w-2.5 h-2.5 text-amber-300" />
                  <span>
                    {selectedPersona === 'adult'
                      ? t('Adult / Self')
                      : selectedPersona === 'teen'
                      ? t('Teen')
                      : t('Child')}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. FORM FIELDS */}
            <div className="w-full space-y-3.5 mb-5">
              {/* Profile Name Input */}
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1 flex items-center justify-between">
                  <span>{t('Profile Name')}:</span>
                  <span className="text-[10px] text-slate-500 font-medium">{newProfileName.length}/24</span>
                </label>
                <input
                  type="text"
                  required
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder={selectedPersona === 'adult' ? t('e.g. Alex') : t('e.g. Maya')}
                  className="w-full px-4 py-2.5 sm:py-3 rounded-2xl bg-white/10 border-2 border-white/20 text-white placeholder-slate-500 text-base sm:text-sm font-bold focus:outline-none focus:border-amber-400 focus:bg-white/15 transition-all"
                  maxLength={24}
                />
              </div>

              {/* Persona / Life Stage Selector */}
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  {t('Who is this profile for?')}:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'child', label: t('Child'), desc: t('Visual & Playful') },
                    { id: 'teen', label: t('Teen'), desc: t('Lo-Fi Focus') },
                    { id: 'adult', label: t('Adult / Self'), desc: t('Executive Tools') },
                  ].map((p) => {
                    const isSel = selectedPersona === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPersona(p.id as UserPersona);
                          playChime('tap');
                        }}
                        className={`py-2 px-2 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${
                          isSel
                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-black scale-102 ring-2 ring-amber-400/40'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20'
                        }`}
                      >
                        <span className="text-xs font-black">{p.label}</span>
                        <span className={`text-[8.5px] font-medium leading-tight mt-0.5 ${isSel ? 'text-amber-950 font-bold' : 'text-slate-400'}`}>
                          {p.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Mascot Avatar Picker (3D illustrated sticker tokens - ZERO generic emojis) */}
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  {t('Choose Custom Icon')}:
                </label>
                <div className="grid grid-cols-4 gap-2.5">
                  {AVAILABLE_MASCOTS.map((m) => {
                    const isSel = newProfileEmoji === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setNewProfileEmoji(m.id);
                          playChime('tap');
                        }}
                        aria-label={m.name}
                        title={m.name}
                        className={`relative aspect-square p-2 sm:p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-center group active:scale-95 ${
                          isSel
                            ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50 shadow-md scale-105'
                            : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-amber-400/40'
                        }`}
                      >
                        <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-xl bg-white/10 p-1 flex items-center justify-center">
                          <img
                            src={m.icon}
                            alt=""
                            className="w-full h-full object-contain drop-shadow-sm group-hover:scale-110 transition-transform pointer-events-none select-none"
                          />
                        </div>
                        {isSel && (
                          <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-xs">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 sm:py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 active:scale-98 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-amber-500/25 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{t('Create Profile')}</span>
            </button>

            {/* Bottom scroll clearance spacer */}
            <div className="h-6 sm:h-3 shrink-0 pointer-events-none" aria-hidden="true" />
          </form>
        )}

          </div>
        </div>
      </div>
    </div>
  );
};
