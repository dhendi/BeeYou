import React, { useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useModalFocus } from '../hooks/useModalFocus';
import { t } from '../services/translator';
import { X, RotateCcw, Palette } from 'lucide-react';
import { ThemeShopAndStudio } from './ThemeShopAndStudio';
import { playChime } from '../utils/audio';
import { getThemeCustomizerHeaderStyles } from '../utils/themeWidgetHelper';

export const ThemeCustomizerModal: React.FC = () => {
  const { showThemeModal, setShowThemeModal, showPaywallModal, activeThemeId, activeTheme, setTheme } = useApp();
  const modalRef = useRef<HTMLDivElement>(null);

  // The upgrade paywall renders above this modal, but taps on it were landing on
  // the theme layer underneath. Closing this modal when the paywall opens leaves
  // a single overlay and removes the stacking conflict.
  useEffect(() => {
    if (showPaywallModal && showThemeModal) {
      setShowThemeModal(false);
    }
  }, [showPaywallModal, showThemeModal, setShowThemeModal]);

  const handleClose = () => {
    setShowThemeModal(false);
    playChime('tap');
  };

  useModalFocus({
    isOpen: showThemeModal,
    onClose: handleClose,
    containerRef: modalRef,
    modalId: 'theme-customizer',
    priority: 15,
  });

  if (!showThemeModal) return null;

  const headerStyles = getThemeCustomizerHeaderStyles(activeTheme);

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('BeeYou Themes & Customizer')}
      aria-labelledby="theme-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div 
        className={`bg-slate-50 w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] rounded-3xl shadow-2xl flex flex-col overflow-hidden border-2 ${headerStyles.modalBorder} animate-in zoom-in-95 duration-200`}
      >
        {/* Modal Top Bar */}
        <div className={`${headerStyles.topBarGradient} px-4 sm:px-6 py-3 [@media(max-height:500px)]:py-1.5 border-b ${headerStyles.topBarBorder} flex items-center justify-between shrink-0 transition-all duration-300`}>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-white/80 shadow-xs flex items-center justify-center">
              <Palette className="w-5 h-5 text-amber-600" />
            </span>
            <div>
              <h2 id="theme-modal-title" className={`font-black ${headerStyles.topBarText} text-base sm:text-lg leading-tight`}>
                BeeYou Themes & Customizer
              </h2>
              <p className={`text-xs ${headerStyles.topBarSubtext} font-medium`}>
                Pick ready-made themes or customize & edit in Theme Studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeThemeId !== 'theme-classic' && (
              <button
                type="button"
                onClick={() => {
                  setTheme('theme-classic');
                  playChime('tap');
                }}
                className="px-3 py-1.5 rounded-xl bg-white/85 hover:bg-white text-slate-900 font-black text-xs flex items-center gap-1.5 border border-white/60 shadow-2xs transition-all cursor-pointer active:scale-95"
                title="Reset to default BeeYou yellow theme"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-700" />
                <span className="hidden sm:inline">Reset to Default</span>
                <span className="sm:hidden">Default</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="w-10 h-10 min-w-[44px] min-h-[44px] rounded-xl bg-white/30 hover:bg-white/60 text-current transition-colors cursor-pointer flex items-center justify-center shrink-0"
              title={t('Close')}
              aria-label={t('Close themes modal')}
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5">
          <ThemeShopAndStudio onClose={handleClose} />
        </div>
      </div>
    </div>
  );
};
