import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Users, Check, Plus, Crown, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { t } from '../../services/translator';
import { PROFILE_MASCOTS, getProfileMascotIcon } from '../../data/mascotOptions';

interface CaregiverHeaderProfileSwitcherProps {
  onShowNotification?: (msg: string) => void;
  className?: string;
}

export const CaregiverHeaderProfileSwitcher: React.FC<CaregiverHeaderProfileSwitcherProps> = ({
  onShowNotification,
  className = '',
}) => {
  const {
    childProfile,
    savedProfiles,
    activeProfileId,
    switchChildProfile,
    addChildProfile,
    isPremium,
    triggerUpgrade,
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileEmoji, setNewProfileEmoji] = useState('bee');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setShowAddForm(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setShowAddForm(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectProfile = (profileId: string, name: string) => {
    if (profileId === activeProfileId) {
      setIsOpen(false);
      return;
    }

    switchChildProfile(profileId);
    playChime('tap');
    triggerHaptic('selection');
    onShowNotification?.(`${t('Switched to profile:')} ${name}`);
    setIsOpen(false);
    setShowAddForm(false);
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newProfileName.trim();
    if (!cleanName) return;

    if (!isPremium && savedProfiles.length >= 1) {
      triggerUpgrade(
        'BeeYou Basic includes 1 profile. Upgrade to BeeYou Plus to create up to 5 profiles for siblings, classroom students, or Home vs. School setups!'
      );
      setIsOpen(false);
      return;
    }

    const success = addChildProfile(cleanName, newProfileEmoji);
    if (success) {
      playChime('complete');
      triggerHaptic('success');
      onShowNotification?.(`${t('Created profile:')} ${cleanName}`);
      setNewProfileName('');
      setShowAddForm(false);
      setIsOpen(false);
    }
  };

  const activeName = childProfile?.name?.trim() || t('Child');
  const activeEmoji = childProfile?.avatarEmoji || (savedProfiles.find((p) => p.id === activeProfileId)?.avatarEmoji) || 'bee';

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      {/* Trigger Pill Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          playChime('tap');
        }}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100/90 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border border-amber-300 dark:border-amber-700/60 text-slate-800 dark:text-amber-100 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs shrink-0 max-w-[180px] sm:max-w-[220px]"
        title={t('Switch Child Profile')}
      >
        <img
          src={getProfileMascotIcon(activeEmoji)}
          alt=""
          className="w-4 h-4 object-contain shrink-0 drop-shadow-2xs"
          onError={(e) => {
            (e.currentTarget as HTMLElement).style.display = 'none';
          }}
        />
        <span className="truncate font-black">{activeName}</span>
        {savedProfiles.length > 1 && (
          <span className="px-1.5 py-0.2 rounded-full bg-amber-200/90 dark:bg-amber-900 text-amber-950 dark:text-amber-200 text-[10px] font-black shrink-0">
            {savedProfiles.length}
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-amber-800 dark:text-amber-300 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={t('Switch Child Profile')}
          className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-300/80 dark:border-amber-600/50 shadow-xl z-50 p-3 space-y-2.5 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-slate-800 pb-2">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-black text-slate-900 dark:text-white">
                {t('Child Profiles')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[10px] font-black">
                {savedProfiles.length} / {isPremium ? 5 : 1}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setShowAddForm(false);
              }}
              className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={t('Close')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Profiles List */}
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5 scrollbar-thin">
            {savedProfiles.map((prof) => {
              const isActive = prof.id === activeProfileId;
              return (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => handleSelectProfile(prof.id, prof.name)}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-black transition-all cursor-pointer text-left ${
                    isActive
                      ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-950 dark:text-amber-200 border-2 border-amber-400/80 shadow-2xs'
                      : 'bg-stone-50 hover:bg-stone-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-stone-200 dark:border-slate-700/60'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={getProfileMascotIcon(prof.avatarEmoji)}
                      alt=""
                      className="w-5 h-5 object-contain shrink-0 drop-shadow-2xs"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                    <span className="truncate">{prof.name}</span>
                  </div>
                  {isActive ? (
                    <span className="flex items-center gap-1 text-[10px] font-black text-amber-800 dark:text-amber-300 bg-amber-200/80 dark:bg-amber-900/60 px-2 py-0.5 rounded-full shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>{t('Active')}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-stone-400 hover:text-stone-600 dark:text-slate-500 font-bold shrink-0">
                      {t('Switch')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Add Profile Section */}
          <div className="pt-2 border-t border-stone-200/80 dark:border-slate-800">
            {showAddForm ? (
              <form onSubmit={handleCreateProfile} className="space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                    {t('New Profile')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="text-[10px] text-stone-500 hover:underline cursor-pointer"
                  >
                    {t('Cancel')}
                  </button>
                </div>

                {/* Mascot Icon strip */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {PROFILE_MASCOTS.map((m) => {
                    const isSelected = newProfileEmoji === m.id || newProfileEmoji === m.emoji || newProfileEmoji === m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setNewProfileEmoji(m.id)}
                        title={m.name}
                        aria-label={m.name}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center p-0.5 cursor-pointer transition-all shrink-0 ${
                          isSelected
                            ? 'bg-amber-300 dark:bg-amber-600 ring-2 ring-amber-500 scale-105 border border-amber-400'
                            : 'bg-stone-100 dark:bg-slate-800 hover:bg-stone-200'
                        }`}
                      >
                        <img
                          src={m.icon}
                          alt={m.name}
                          className="w-full h-full object-contain pointer-events-none drop-shadow-2xs select-none"
                          loading="lazy"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Name input & submit */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder={t("Child's name...")}
                    maxLength={24}
                    autoFocus
                    className="flex-1 px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={!newProfileName.trim()}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-black text-xs cursor-pointer shadow-xs active:scale-95 transition"
                  >
                    {t('Add')}
                  </button>
                </div>
              </form>
            ) : (
              <div>
                {savedProfiles.length < 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPremium && savedProfiles.length >= 1) {
                        triggerUpgrade(
                          'BeeYou Basic includes 1 profile. Upgrade to BeeYou Plus to create up to 5 profiles for siblings, classroom students, or Home vs. School setups!'
                        );
                        setIsOpen(false);
                        return;
                      }
                      setShowAddForm(true);
                      playChime('tap');
                    }}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-950/30 dark:hover:bg-amber-900/40 border border-dashed border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('Add Child Profile')}</span>
                    {!isPremium && (
                      <span className="px-1.5 py-0.2 rounded-md bg-amber-200/90 dark:bg-amber-900 text-amber-950 dark:text-amber-200 text-[9px] font-black flex items-center gap-0.5 ml-1">
                        <Crown className="w-2.5 h-2.5 fill-amber-600 text-amber-700" />
                        <span>{t('Plus')}</span>
                      </span>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
