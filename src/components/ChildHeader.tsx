import React from 'react';
import { useApp } from '../context/AppContext';
import { Lock, Crown, Wifi, WifiOff, HelpCircle, SlidersHorizontal, AlertCircle } from 'lucide-react';
import { playChime } from '../utils/audio';
import { setActiveDeviceView } from '../services/authService';
import { t } from '../services/translator';

import { LanguageDropdown } from './LanguageDropdown';
import { AppTheme } from '../types';
import { BeeMascotSticker } from './icons/JournalStickers';
import { getThemeIcon } from '../data/themesData';

export interface ChildHeaderProps {
  previewTheme?: AppTheme;
}

export const ChildHeader: React.FC<ChildHeaderProps> = ({ previewTheme }) => {
  const {
    childProfile,
    setShowPinModal,
    setShowCaregiverModal,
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
      <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-slate-800 rounded-3xl sm:rounded-full px-2.5 sm:px-4 py-1.5 flex items-center justify-between shadow-2xs backdrop-blur-md transition-all">
        {/* 1. Clean, Focused Left Branding */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-amber-100/90 dark:bg-amber-950/70 p-0.5 flex items-center justify-center shrink-0 shadow-2xs">
            {getThemeIcon(effectiveTheme) ? (
              <img src={getThemeIcon(effectiveTheme)} alt="Mascot" className="w-full h-full object-contain" />
            ) : (
              <BeeMascotSticker className="w-full h-full object-contain" />
            )}
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-100 tracking-tight leading-none">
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
            onClick={() => setShowPlansChangedModal(true)}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-xs cursor-pointer transition-all active:scale-95"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span className="truncate max-w-[140px]">{t('Plans Changed')}</span>
          </button>
        )}

        {/* Right Action Groups (Image Mockup Match) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* 2. Accessible Language Selector */}
          <LanguageDropdown
            align="left"
            buttonClassName="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-2xl bg-[#FFFDF7] dark:bg-slate-800 hover:bg-amber-50 text-stone-900 dark:text-stone-100 font-extrabold text-xs sm:text-sm border-2 border-amber-200/90 dark:border-slate-700 shadow-2xs transition-all active:scale-95 cursor-pointer shrink-0"
          />

          {/* Vertical Separator */}
          <div className="h-5 w-px bg-amber-200/80 dark:bg-slate-700 mx-0.5 shrink-0" />

          {/* 3. Grouped Utility Actions Capsule (Link, Help, Sensory) */}
          <div className="bg-[#FFFDF7] dark:bg-slate-800/90 border-2 border-amber-200/90 dark:border-slate-700 rounded-2xl p-0.5 sm:p-1 flex items-center gap-0.5 shadow-2xs shrink-0">
            {/* Link / Live Status */}
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade('Caregiver Remote Live Sync & Portal is a BeeYou Plus feature! Start your 15-day free trial.');
                  return;
                }
                setShowCaregiverModal(true);
                playChime('tap');
              }}
              className={`px-1.5 sm:px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95 ${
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
              onClick={() => {
                playChime('tap');
                window.dispatchEvent(new CustomEvent('beeyou_open_caregiver_help_hub'));
              }}
              className="px-1.5 sm:px-2.5 py-1 rounded-xl text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-amber-100/60 dark:hover:bg-slate-700 flex items-center gap-1 transition-all cursor-pointer active:scale-95"
              title={t('Help & Quick Guides')}
              aria-label={t('Help')}
            >
              <HelpCircle className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
              <span className="hidden sm:inline font-bold">{t('Help')}</span>
            </button>

            {/* Sensory Preferences */}
            <button
              type="button"
              onClick={() => {
                setShowAccessibilityModal(true);
                playChime('tap');
              }}
              className="px-1.5 sm:px-2.5 py-1 rounded-xl text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-amber-100/60 dark:hover:bg-slate-700 flex items-center gap-1 transition-all cursor-pointer active:scale-95"
              title={t('Sensory & Accessibility Preferences')}
              aria-label={t('Sensory')}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
              <span className="hidden sm:inline font-bold">{t('Sensory')}</span>
            </button>
          </div>

          {/* Vertical Separator */}
          <div className="h-5 w-px bg-amber-200/80 dark:bg-slate-700 mx-0.5 shrink-0" />

          {/* 4. Clear Primary Action (Hub) */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setActiveDeviceView('caregiver');
              try {
                sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
                localStorage.setItem('beeyou_active_device_view', 'caregiver');
              } catch {}
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('beeyou_role_change', { detail: { role: 'caregiver' } }));
              }
            }}
            className="bg-[#E5933A] hover:bg-[#D98229] active:scale-95 text-white font-black text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0 border border-amber-500/80"
            title={t('Open Caregiver Hub')}
          >
            <Crown className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{t('Hub')}</span>
          </button>

          {/* 5. Isolated Standalone Profile / Lock Button */}
          <button
            type="button"
            onClick={() => setShowPinModal(true)}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-white dark:bg-slate-800 border-2 border-amber-200/90 dark:border-slate-700 flex items-center justify-center text-stone-700 dark:text-stone-300 hover:bg-stone-50 active:scale-95 shadow-2xs transition-all cursor-pointer shrink-0"
            title={userAgeGroup === 'adult' ? 'Settings (Protected by PIN)' : 'Caregiver PIN Lock'}
          >
            <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-600 dark:text-stone-400" />
          </button>
        </div>
      </div>
    </header>
  );
};
