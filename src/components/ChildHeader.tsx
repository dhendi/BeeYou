import React from 'react';
import { useApp } from '../context/AppContext';
import { Wifi, WifiOff, SlidersHorizontal, AlertCircle } from 'lucide-react';
import { playChime } from '../utils/audio';
import { t } from '../services/translator';
import { AppTheme } from '../types';
import { ProfilesCustomIcon } from './icons/ProfilesCustomIcon';
import { getThemeFloatingNavStyles, isCviGoldTheme, isDarkAppTheme } from '../utils/themeWidgetHelper';

export interface ChildHeaderProps {
  previewTheme?: AppTheme;
}

export const ChildHeader: React.FC<ChildHeaderProps> = ({ previewTheme }) => {
  const {
    setShowWhosUsingModal,
    setShowCaregiverModal,
    setShowFamilyAuthModal,
    connectionStatus,
    isCaregiverConnected,
    plansChanged,
    setShowPlansChangedModal,
    setShowAccessibilityModal,
    isPremium,
    triggerUpgrade,
    activeTheme,
  } = useApp();

  const effectiveTheme = previewTheme || activeTheme;
  const navStyles = getThemeFloatingNavStyles(effectiveTheme);
  const isCvi = isCviGoldTheme(effectiveTheme);
  const isDark = isDarkAppTheme(effectiveTheme);

  const islandClass = isCvi
    ? 'bg-black border-2 border-[#FFD600] text-[#FFD600]'
    : isDark
      ? `bg-slate-900/95 border-2 ${navStyles.headerBorder} text-slate-100`
      : `bg-[#FFFDF7]/95 border-2 ${navStyles.headerBorder} text-stone-800`;

  const actionBtnClass = isCvi
    ? 'bg-black hover:bg-neutral-900 text-[#FFD600] border-2 border-[#FFD600]'
    : isDark
      ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-2 border-slate-700'
      : 'bg-[#FFFDF7] text-stone-700 border-2 border-amber-200/90 hover:bg-amber-100/60';

  return (
    <header className="px-2 sm:px-4 pt-[calc(env(safe-area-inset-top,0px)+0.375rem)] pb-1 sticky top-0 z-30 select-none">
      <div
        style={{ boxShadow: navStyles.headerShadow }}
        className={`${islandClass} rounded-full px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 backdrop-blur-md transition-all`}
      >
        {/* 1. Left: Live Sync Button (Replacing Hello Dhen) */}
        <button
          type="button"
          data-compact="true"
          onClick={() => {
            if (!isPremium) {
              triggerUpgrade('Caregiver Remote Live Sync & Portal is a BeeYou Plus feature! Start your 15-day free trial.');
              return;
            }
            if (setShowFamilyAuthModal) {
              setShowFamilyAuthModal(true);
            } else {
              setShowCaregiverModal(true);
            }
            playChime('tap');
          }}
          className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2 active:scale-95 border-2 shadow-2xs shrink-0 ${
            isCaregiverConnected
              ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-400'
              : actionBtnClass
          }`}
          title={isCaregiverConnected ? `${t('Live Sync')} (${connectionStatus.peerName || 'Caregiver'})` : t('Live Sync')}
          aria-label={t('Live Sync')}
        >
          {isCaregiverConnected ? (
            <>
              <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
              <Wifi className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="hidden min-[360px]:inline font-black text-xs sm:text-sm tracking-tight">{t('Live Sync')}</span>
            </>
          ) : (
            <>
              <WifiOff className={`w-3.5 h-3.5 shrink-0 ${isCvi ? 'text-[#FFD600]' : isDark ? 'text-slate-300' : 'text-stone-500'}`} />
              <span className="hidden min-[360px]:inline font-black text-xs sm:text-sm tracking-tight">{t('Live Sync')}</span>
            </>
          )}
        </button>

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
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Sensory Preferences */}
          <button
            type="button"
            data-compact="true"
            onClick={() => {
              setShowAccessibilityModal(true);
              playChime('tap');
            }}
            className={`px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-bold ${actionBtnClass} flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-2xs`}
            title={t('Sensory & Accessibility Preferences')}
            aria-label={t('Sensory')}
          >
            <SlidersHorizontal className={`w-3.5 h-3.5 shrink-0 ${isCvi ? 'text-[#FFD600]' : isDark ? 'text-slate-300' : 'text-stone-500'}`} />
            <span className="hidden min-[360px]:inline font-black text-xs sm:text-sm tracking-tight">{t('Sensory')}</span>
          </button>

          {/* 4. Netflix-Style Profiles Switcher & Caregiver Access Button */}
          <button
            type="button"
            data-compact="true"
            onClick={() => {
              playChime('tap');
              setShowWhosUsingModal(true);
            }}
            className="bg-[#E5933A] hover:bg-[#D98229] active:scale-95 text-white font-black text-xs sm:text-sm px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-full flex items-center gap-1 sm:gap-1.5 shadow-xs transition-all cursor-pointer shrink-0 border border-amber-500/80"
            title={t('Switch Profile or Caregiver')}
            aria-label={t('Profiles')}
          >
            <ProfilesCustomIcon className="w-3.5 h-3.5 text-white shrink-0 drop-shadow-2xs" />
            <span className="hidden min-[360px]:inline">{t('Profiles')}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
