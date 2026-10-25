import React from 'react';
import { useApp } from '../context/AppContext';
import { Lock, Crown, Wifi, WifiOff, HelpCircle, SlidersHorizontal, AlertCircle } from 'lucide-react';
import { playChime } from '../utils/audio';
import { setActiveDeviceView } from '../services/authService';
import { t } from '../services/translator';

import { AppTheme } from '../types';
import { BeeMascotSticker } from './icons/JournalStickers';
import { getThemeIcon } from '../data/themesData';

export interface ChildHeaderProps {
  previewTheme?: AppTheme;
}

export const ChildHeader: React.FC<ChildHeaderProps> = ({ previewTheme }) => {
  const {
    settings,
    childProfile,
    setShowPinModal,
    setShowCaregiverModal,
    setShowAboutMeModal,
    connectionStatus,
    isCaregiverConnected,
    plansChanged,
    setShowPlansChangedModal,
    setShowAccessibilityModal,
    activeTheme,
    userAgeGroup,
    isPremium,
    triggerUpgrade,
  } = useApp();

  const effectiveTheme = previewTheme || activeTheme;

  return (
    <header className="px-2 sm:px-4 pt-[calc(env(safe-area-inset-top,0px)+0.375rem)] pb-1 sticky top-0 z-30 select-none">
      <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-slate-800 rounded-full px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 shadow-2xs backdrop-blur-md transition-all">
        {/* 1. Clean, Focused Left Branding */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            data-compact="true"
            onClick={() => {
              setShowAboutMeModal(true);
              playChime('tap');
            }}
            title={t('About Me ID Card')}
            aria-label={t('Open About Me ID card')}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-100/90 dark:bg-amber-950/70 p-0.5 flex items-center justify-center shrink-0 shadow-2xs cursor-pointer active:scale-95 transition-transform"
          >
            {getThemeIcon(effectiveTheme) ? (
              <img src={getThemeIcon(effectiveTheme)} alt="Mascot" className="w-full h-full object-contain" />
            ) : (
              <BeeMascotSticker className="w-full h-full object-contain" />
            )}
          </button>
          <div className="flex items-center gap-1.5 min-w-0 shrink-0">
            <span className="text-sm sm:text-lg font-black text-stone-900 dark:text-stone-100 tracking-tight leading-none shrink-0">
              BeeYou
            </span>
            {childProfile.name?.trim() && (
              <span className="hidden md:inline text-xs font-bold text-stone-400 dark:text-stone-500 truncate max-w-[120px]">
                ({childProfile.name.trim()})
              </span>
            )}
          </div>
        </div>

        {/* Center Plans Changed Pill (When Active) */}
        {plansChanged.active && (
          <button
            type="button"
            data-compact="true"
            onClick={() => setShowPlansChangedModal(true)}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-xs cursor-pointer transition-all active:scale-95"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span className="truncate max-w-[140px]">{t('Plans Changed')}</span>
          </button>
        )}

        {/* Right Action Groups */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* 3. Grouped Utility Actions Capsule (Link, Help, Sensory) */}
          <div className="bg-[#FFFDF7] dark:bg-slate-800/90 border-2 border-amber-200/90 dark:border-slate-700 rounded-full p-0.5 sm:p-1 flex items-center gap-0.5 shadow-2xs shrink-0">
            {/* Link / Live Status */}
            <button
              type="button"
              data-compact="true"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade('Caregiver Remote Live Sync & Portal is a BeeYou Plus feature! Start your 15-day free trial.');
                  return;
                }
                setShowCaregiverModal(true);
                playChime('tap');
              }}
              className={`px-1.5 sm:px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95 ${
                isCaregiverConnected
                  ? 'bg-emerald-500 text-white shadow-2xs'
                  : 'text-stone-700 dark:text-stone-300 hover:bg-amber-100/60 dark:hover:bg-slate-700'
              }`}
              title={isCaregiverConnected ? `${t('Live')} (${connectionStatus.peerName || 'Caregiver'})` : t('Caregiver Link')}
            >
              {isCaregiverConnected ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                  <Wifi className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="hidden sm:inline font-bold">{t('Live')}</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
                  <span className="hidden sm:inline font-bold">{t('Link')}</span>
                </>
              )}
            </button>

            {/* Help Hub */}
            <button
              type="button"
              data-compact="true"
              onClick={() => {
                playChime('tap');
                window.dispatchEvent(new CustomEvent('beeyou_open_caregiver_help_hub'));
              }}
              className="px-1.5 sm:px-2.5 py-1 rounded-full text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-amber-100/60 dark:hover:bg-slate-700 flex items-center gap-1 transition-all cursor-pointer active:scale-95"
              title={t('Help & Quick Guides')}
              aria-label={t('Help')}
            >
              <HelpCircle className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
              <span className="hidden sm:inline font-bold">{t('Help')}</span>
            </button>

            {/* Sensory Preferences */}
            <button
              type="button"
              data-compact="true"
              onClick={() => {
                setShowAccessibilityModal(true);
                playChime('tap');
              }}
              className="px-1.5 sm:px-2.5 py-1 rounded-full text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-amber-100/60 dark:hover:bg-slate-700 flex items-center gap-1 transition-all cursor-pointer active:scale-95"
              title={t('Sensory & Accessibility Preferences')}
              aria-label={t('Sensory')}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
              <span className="hidden sm:inline font-bold">{t('Sensory')}</span>
            </button>
          </div>

          {/* Vertical Separator */}
          <div className="h-4 sm:h-5 w-px bg-amber-200/80 dark:bg-slate-700 mx-0.5 shrink-0" />

          {/* 4. Combined Unified Caregiver Hub & PIN Lock Button */}
          <button
            type="button"
            data-compact="true"
            onClick={() => {
              playChime('tap');
              if (userAgeGroup === 'adult' && !settings?.pin) {
                setActiveDeviceView('caregiver');
                try {
                  sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
                  localStorage.setItem('beeyou_active_device_view', 'caregiver');
                } catch {}
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('beeyou_role_change', { detail: { role: 'caregiver' } }));
                }
              } else {
                setShowPinModal(true);
              }
            }}
            className="bg-[#E5933A] hover:bg-[#D98229] active:scale-95 text-white font-black text-xs sm:text-sm px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-full flex items-center gap-1 sm:gap-1.5 shadow-xs transition-all cursor-pointer shrink-0 border border-amber-500/80"
            title={userAgeGroup === 'adult' ? t('Caregiver Hub & Settings') : t('Caregiver Hub (Protected by PIN)')}
            aria-label={t('Caregiver Hub')}
          >
            <Crown className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
            <span>{t('Hub')}</span>
            <Lock className="w-3 h-3 text-amber-200/90 hidden sm:inline ml-0.5 shrink-0" />
          </button>
        </div>
      </div>
    </header>
  );
};
