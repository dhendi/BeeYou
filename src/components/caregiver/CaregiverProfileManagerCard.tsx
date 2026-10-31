import React, { useState, useRef } from 'react';
import { Users, Plus, Crown, Trash2, Database, Download, Upload, QrCode } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playChime } from '../../utils/audio';
import { t } from '../../services/translator';
import { PROFILE_MASCOTS, getProfileMascotIcon } from '../../data/mascotOptions';
import { QrBoardTransferModal } from '../QrBoardTransferModal';

interface CaregiverProfileManagerCardProps {
  onShowNotification?: (msg: string) => void;
  className?: string;
}

export const CaregiverProfileManagerCard: React.FC<CaregiverProfileManagerCardProps> = ({
  onShowNotification,
  className = '',
}) => {
  const {
    savedProfiles,
    activeProfileId,
    switchChildProfile,
    addChildProfile,
    deleteChildProfile,
    exportProfileBackup,
    importProfileBackup,
    isPremium,
    triggerUpgrade,
  } = useApp();

  const [showAddProfileForm, setShowAddProfileForm] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileEmoji, setNewProfileEmoji] = useState('bee');
  const [showQrTransferModal, setShowQrTransferModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackup = () => {
    if (!isPremium) {
      triggerUpgrade(
        'Full Profile & AAC Backup (.json) is exclusive to BeeYou Plus! Upgrade to safeguard and export all custom voice tiles, routines, and child profiles.'
      );
      return;
    }
    const res = exportProfileBackup();
    if (res) {
      playChime('complete');
      onShowNotification?.(t('Full backup file downloaded successfully!'));
    }
  };

  const handleTriggerRestore = () => {
    if (!isPremium) {
      triggerUpgrade(
        'Restoring Profile & AAC backups is exclusive to BeeYou Plus! Upgrade to restore your child\'s custom tiles, schedules, and settings.'
      );
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;
        const res = importProfileBackup(text);
        if (res.success) {
          playChime('complete');
          onShowNotification?.(res.message || t('Profile backup restored successfully!'));
        } else {
          playChime('clear');
          onShowNotification?.(res.message || t('Failed to restore backup file.'));
        }
      } catch (err: any) {
        onShowNotification?.(err?.message || t('Error reading backup file.'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleOpenQrTransfer = () => {
    if (!isPremium) {
      triggerUpgrade(
        '1-Tap QR Board Transfer is exclusive to BeeYou Plus! Instantly beam custom communication boards and routines to school tablets and family phones.'
      );
      return;
    }
    setShowQrTransferModal(true);
  };

  return (
    <div
      className={`bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/80 dark:border-slate-800 rounded-3xl p-3 sm:p-3.5 shadow-2xs space-y-2.5 ${className}`}
    >
      {/* 1. Header Row: Active Profile Title, Badge, and Add Profile Button */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          <span className="text-xs font-black text-stone-800 dark:text-stone-100">
            {t('Active Profile')}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[10px] font-black">
            {savedProfiles.length} / {isPremium ? 5 : 1} {t('Profiles')}
          </span>
        </div>

        {savedProfiles.length < 5 && (
          <button
            type="button"
            onClick={() => {
              if (!isPremium && savedProfiles.length >= 1) {
                triggerUpgrade(
                  'BeeYou Basic includes 1 profile. Upgrade to BeeYou Plus to create up to 5 profiles for siblings, classroom students, or Home vs. School setups!'
                );
                return;
              }
              setShowAddProfileForm(!showAddProfileForm);
              playChime('tap');
            }}
            className="px-2.5 py-1.5 rounded-xl bg-amber-100/90 hover:bg-amber-200/80 text-amber-950 border border-amber-300 font-black text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5 text-amber-700" />
            <span>{t('Add Profile')}</span>
            {!isPremium && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-300/80 text-amber-950 text-[9px] font-black flex items-center gap-0.5">
                <Crown className="w-2.5 h-2.5 fill-amber-600 text-amber-700" />
                <span>{t('Plus (Up to 5)')}</span>
              </span>
            )}
          </button>
        )}
      </div>

      {/* 2. Profile Pills Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-thin">
        {savedProfiles.map((prof) => {
          const isActive = prof.id === activeProfileId;
          return (
            <div
              key={prof.id}
              className={`flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-2xl border-2 text-xs font-black transition-all shrink-0 ${
                isActive
                  ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-2xs'
                  : 'bg-white dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-stone-700 dark:text-stone-200 hover:border-amber-300'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  switchChildProfile(prof.id);
                  playChime('tap');
                  onShowNotification?.(`${t('Switched to profile:')} ${prof.name}`);
                }}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <img
                  src={getProfileMascotIcon(prof.avatarEmoji)}
                  alt=""
                  className="w-5 h-5 object-contain shrink-0 drop-shadow-2xs"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = 'none';
                  }}
                />
                <span className="max-w-[110px] truncate">{prof.name}</span>
              </button>
              {savedProfiles.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteChildProfile(prof.id);
                    playChime('clear');
                    onShowNotification?.(`${t('Removed profile:')} ${prof.name}`);
                  }}
                  className="p-0.5 rounded-full hover:bg-black/10 text-stone-500 hover:text-rose-600 cursor-pointer ml-0.5"
                  title={t('Remove profile')}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* 3. Inline Add New Profile Form (Plus users, up to 5 profiles) */}
      {showAddProfileForm && isPremium && savedProfiles.length < 5 && (
        <div className="pt-2 border-t border-amber-200/60 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2 animate-in fade-in">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 max-w-full scrollbar-none">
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
                      ? 'bg-amber-300 ring-2 ring-amber-500 scale-105 border border-amber-400'
                      : 'bg-stone-100 hover:bg-stone-200'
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
          <input
            type="text"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            placeholder={t('Profile name (e.g. Lucas, Classroom B, School Setup)')}
            className="flex-1 px-3 py-1.5 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 dark:text-white text-xs font-bold text-stone-900 outline-none focus:ring-2 focus:ring-amber-400"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const finalName = newProfileName.trim() || `Profile ${savedProfiles.length + 1}`;
                const ok = addChildProfile(finalName, newProfileEmoji);
                if (ok) {
                  setNewProfileName('');
                  setShowAddProfileForm(false);
                  playChime('complete');
                  onShowNotification?.(`${t('Created profile:')} ${finalName}`);
                }
              }}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer shadow-2xs"
            >
              {t('Create & Onboard Profile')}
            </button>
            <button
              type="button"
              onClick={() => setShowAddProfileForm(false)}
              className="px-2.5 py-1.5 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-stone-600 dark:text-stone-300 font-bold text-xs cursor-pointer"
            >
              {t('Cancel')}
            </button>
          </div>
        </div>
      )}

      {/* 4. Profile Backup, Restore & QR Board Transfer Row */}
      <div className="pt-2 border-t border-amber-200/60 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap text-xs">
        <div className="flex items-center gap-1.5 text-stone-600 dark:text-stone-300 font-bold">
          <Database className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span className="text-[11px] font-black">{t('Backup & QR Transfer')}</span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-stone-700 dark:text-stone-200 hover:bg-amber-50 text-[11px] font-black flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition"
            title={t('Download full profile backup (.json)')}
          >
            <Download className="w-3 h-3 text-amber-700 dark:text-amber-400" />
            <span>{t('Backup')}</span>
            {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-700 fill-amber-500" />}
          </button>

          <button
            type="button"
            onClick={handleTriggerRestore}
            className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-stone-700 dark:text-stone-200 hover:bg-amber-50 text-[11px] font-black flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition"
            title={t('Restore profile from file (.json)')}
          >
            <Upload className="w-3 h-3 text-amber-700 dark:text-amber-400" />
            <span>{t('Restore')}</span>
            {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-700 fill-amber-500" />}
          </button>

          <button
            type="button"
            onClick={handleOpenQrTransfer}
            className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 border border-amber-500 text-[11px] font-black flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition"
            title={t('Beam communication board to another device via QR scan')}
          >
            <QrCode className="w-3 h-3 stroke-[2.5]" />
            <span>{t('1-Tap QR Transfer')}</span>
            {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-900 fill-amber-700" />}
          </button>
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        accept=".json,application/json"
        className="hidden"
        onChange={handleFileImport}
      />

      {showQrTransferModal && (
        <QrBoardTransferModal
          isOpen={showQrTransferModal}
          onClose={() => setShowQrTransferModal(false)}
        />
      )}
    </div>
  );
};
