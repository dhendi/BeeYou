import React, { useState, useEffect } from 'react';
import { X, Plus, Shield, ArrowLeft, Check, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { t } from '../services/translator';
import { verifyPin } from '../utils/security';
import { setActiveDeviceView } from '../services/authService';
import { getProfileMascotIcon } from '../data/mascotOptions';
import { TrialCrownSticker, BeeMascotSticker } from './icons/JournalStickers';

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
    setIsParentMode,
    isPremium,
    triggerUpgrade,
  } = useApp();

  const [view, setView] = useState<'profiles' | 'pin' | 'add'>('profiles');
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<boolean>(false);
  const [newProfileName, setNewProfileName] = useState<string>('');
  const [newProfileEmoji, setNewProfileEmoji] = useState<string>('bee');

  // Reset state on open
  useEffect(() => {
    if (showWhosUsingModal) {
      setView('profiles');
      setPinInput('');
      setPinError(false);
      setNewProfileName('');
    }
  }, [showWhosUsingModal]);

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

  const handleSelectCaregiver = () => {
    playChime('tap');
    triggerHaptic(15, true);
    setPinInput('');
    setPinError(false);
    setView('pin');
  };

  const handleDigit = async (digit: string) => {
    if (pinInput.length < 4) {
      const next = pinInput + digit;
      setPinInput(next);
      playChime('tap');
      setPinError(false);

      if (next.length === 4) {
        const result = await verifyPin(next, settings.pin);
        if (result.valid) {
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
        } else {
          setPinError(true);
          playChime('clear');
          triggerHaptic(40, true);
          setTimeout(() => setPinInput(''), 600);
        }
      }
    }
  };

  const handleBackspace = () => {
    setPinInput((prev) => prev.slice(0, -1));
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

    const success = addChildProfile(clean, newProfileEmoji);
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
      className="fixed inset-0 z-[250] bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 select-none animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-2xl rounded-[2.5rem] bg-gradient-to-b from-[#1c1815] via-[#141210] to-[#0c0a09] border-2 border-white/15 p-5 sm:p-8 text-white shadow-2xl flex flex-col items-center">
        
        {/* Top Close Button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-all cursor-pointer active:scale-90"
          title={t('Close')}
          aria-label={t('Close')}
        >
          <X className="w-5 h-5" />
        </button>

        {/* VIEW 1: PROFILES GRID (Netflix Style) */}
        {view === 'profiles' && (
          <div className="w-full flex flex-col items-center">
            {/* Top Branding Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-black uppercase tracking-wider mb-2">
              <BeeMascotSticker className="w-4 h-4 object-contain inline-block" />
              <span>{t('Family Profiles')}</span>
            </div>

            <h2 id="whos-using-title" className="text-xl sm:text-3xl font-black text-center tracking-tight text-white mb-1.5">
              {t("Who's using BeeYou?")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 text-center mb-6 sm:mb-8 max-w-sm font-medium">
              {t('Select your profile for instant access, or tap Caregiver to unlock with your PIN.')}
            </p>

            {/* Profile Tiles Row / Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-5 w-full max-w-xl justify-items-center mb-6">
              
              {/* User Profiles */}
              {displayedProfiles.map((p) => {
                const isActive = p.id === activeProfileId;
                const mascotSrc = getProfileMascotIcon(p.avatarEmoji || 'bee');

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectUserProfile(p.id)}
                    className="group flex flex-col items-center gap-2 w-full max-w-[130px] p-2 rounded-3xl hover:bg-white/5 transition-all cursor-pointer active:scale-95 text-center"
                  >
                    <div className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 border-2 transition-all shadow-xl flex items-center justify-center p-2.5 ${
                      isActive
                        ? 'border-amber-300 ring-4 ring-amber-400/30 scale-105'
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
                          <span>{t('Active')}</span>
                        </div>
                      )}
                    </div>
                    <div className="w-full mt-1 px-1">
                      <span className="text-[11px] sm:text-sm font-black text-slate-200 group-hover:text-amber-300 truncate block">
                        {p.name === 'Primary Profile' ? t('Primary Profile') : (p.name || t('User'))}
                      </span>
                      <span className="text-[8.5px] xs:text-[9.5px] sm:text-[10px] text-amber-300/80 font-bold block truncate">
                        {t('Instant Access')}
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Caregiver Profile Tile (Protected by PIN) */}
              <button
                type="button"
                onClick={handleSelectCaregiver}
                className="group flex flex-col items-center gap-2 w-full max-w-[130px] p-2 rounded-3xl hover:bg-white/5 transition-all cursor-pointer active:scale-95 text-center"
              >
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 border-2 border-amber-400/60 group-hover:border-amber-400 group-hover:scale-105 transition-all shadow-xl flex items-center justify-center p-3">
                  <TrialCrownSticker className="w-10 h-10 object-contain drop-shadow-md" />
                  <div className="absolute -bottom-2 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[9px] flex items-center gap-0.5 shadow-md uppercase tracking-wider">
                    <Lock className="w-2.5 h-2.5" />
                    <span>PIN</span>
                  </div>
                </div>
                <div className="w-full mt-1 px-1">
                  <span className="text-[11px] sm:text-sm font-black text-slate-200 group-hover:text-amber-300 truncate block">
                    {t('Caregiver')}
                  </span>
                  <span className="text-[8.5px] xs:text-[9.5px] sm:text-[10px] text-slate-400 font-bold block truncate">
                    {t('Alerts & Reports')}
                  </span>
                </div>
              </button>

              {/* Add Profile Tile */}
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setView('add');
                }}
                className="group flex flex-col items-center gap-2 w-full max-w-[130px] p-2 rounded-3xl hover:bg-white/5 transition-all cursor-pointer active:scale-95 text-center"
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
          </div>
        )}

        {/* VIEW 2: 4-DIGIT PIN CHALLENGE (For Caregiver Access) */}
        {view === 'pin' && (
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
              {t('Enter Caregiver PIN')}
            </h3>
            <p className="text-xs text-slate-400 text-center mt-0.5 mb-5 font-medium">
              {t('Unlock caregiver companion app with live alerts and reports.')}
            </p>

            {/* 4 PIN Dots */}
            <div className={`flex items-center gap-3.5 mb-6 ${pinError ? 'animate-bounce' : ''}`}>
              {[1, 2, 3, 4].map((idx) => {
                const filled = pinInput.length >= idx;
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
                  setView('profiles');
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
        )}

        {/* VIEW 3: ADD NEW PROFILE FORM */}
        {view === 'add' && (
          <form onSubmit={handleCreateProfileSubmit} className="w-full max-w-sm flex flex-col items-center animate-in zoom-in-95 duration-150">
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

            <h3 className="text-base sm:text-lg font-black text-white text-center mb-1">
              {t('Add New Family Profile')}
            </h3>
            <p className="text-xs text-slate-400 text-center mb-4 font-medium">
              {t('Create a personalized profile for a child, teen, or adult.')}
            </p>

            <div className="w-full space-y-3 mb-5">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  {t('Profile Name')}:
                </label>
                <input
                  type="text"
                  required
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder={t('e.g. Maya')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-500 text-xs font-bold focus:outline-none focus:border-amber-400"
                  maxLength={24}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  {t('Choose Mascot Avatar')}:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'bee', label: 'Bee', emoji: '🐝' },
                    { id: 'turtle', label: 'Turtle', emoji: '🐢' },
                    { id: 'dino', label: 'Dino', emoji: '🦖' },
                    { id: 'frog', label: 'Frog', emoji: '🐸' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setNewProfileEmoji(m.id);
                        playChime('tap');
                      }}
                      className={`p-2.5 rounded-xl border text-xl flex flex-col items-center justify-center transition-all cursor-pointer ${
                        newProfileEmoji === m.id
                          ? 'bg-amber-500/30 border-amber-400 scale-105'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <span>{m.emoji}</span>
                      <span className="text-[10px] font-bold text-slate-300 mt-1">{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black text-xs shadow-md transition cursor-pointer"
            >
              + {t('Create Profile')}
            </button>
          </form>
        )}

      </div>
    </div>
  );
};
