/**
 * BeeYou Dedicated Caregiver Controller Application
 * Completely isolated from Child device routines, AAC motor inputs, and audio engines.
 */

import React, { Suspense, lazy, useEffect } from 'react';
import { AppProvider, useApp } from '../context/AppContext';
import { setPairingCode, subscribeToCloudChannel } from '../services/caregiverSync';
import { setActiveDeviceView } from '../services/authService';

import { useModalBackHandler } from '../services/modalBackHandler';
import { useMobileHardwareBack } from '../hooks/useMobileHardwareBack';
import { ThemeWallpaperArt } from './ThemeWallpaperArt';
import { getAccessibilityClasses } from '../utils/a11yPreferences';

const CaregiverMainApp = lazy(() => import('./caregiver/CaregiverMainApp').then(m => ({ default: m.CaregiverMainApp })));
const ConnectCaregiverModal = lazy(() => import('./ConnectCaregiverModal').then(m => ({ default: m.ConnectCaregiverModal })));
import { AdaptiveOnboardingFlow } from './AdaptiveOnboardingFlow';
import { WhosUsingModal } from './WhosUsingModal';
const FamilyAuthModal = lazy(() => import('./FamilyAuthModal').then(m => ({ default: m.FamilyAuthModal })));
const PaywallModal = lazy(() => import('./PaywallModal').then(m => ({ default: m.PaywallModal })));
const PrintScheduleModal = lazy(() => import('./PrintScheduleModal').then(m => ({ default: m.PrintScheduleModal })));

const CaregiverAppContent: React.FC = () => {
  const {
    showCaregiverModal,
    setShowCaregiverModal,
    showOnboardingModal,
    setShowOnboardingModal,
    showFamilyAuthModal,
    setShowFamilyAuthModal,
    showAccessibilityModal,
    showPaywallModal,
    setShowPaywallModal,
    paywallTriggerReason,
    setShowAccessibilityModal,
    showPrintScheduleModal,
    setShowPrintScheduleModal,
    activeTheme,
    voiceLoadingState,
    setVoiceLoadingState,
    settings,
  } = useApp();

  const a11yClasses = getAccessibilityClasses(settings);

  useMobileHardwareBack();
  useModalBackHandler(showCaregiverModal, () => setShowCaregiverModal(false));
  useModalBackHandler(showOnboardingModal, () => setShowOnboardingModal(false));
  useModalBackHandler(showFamilyAuthModal, () => setShowFamilyAuthModal(false));
  useModalBackHandler(showAccessibilityModal, () => setShowAccessibilityModal(false));
  useModalBackHandler(showPaywallModal, () => setShowPaywallModal(false));
  useModalBackHandler(showPrintScheduleModal, () => setShowPrintScheduleModal(false));

  useEffect(() => {
    setActiveDeviceView('caregiver');
    try {
      localStorage.setItem('beeyou_user_role', 'caregiver');
      sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
    } catch {}

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const codeParam = params.get('code') || params.get('pair');
      if (codeParam) {
        const cleanCode = codeParam.trim().toUpperCase();
        setPairingCode(cleanCode);
        subscribeToCloudChannel(cleanCode);
      }
    }
  }, []);

  // Listen for login/forgot password triggers from password reset flow
  useEffect(() => {
    const handleOpenAuth = () => setShowFamilyAuthModal(true);
    window.addEventListener('beeyou_open_login', handleOpenAuth);
    window.addEventListener('beeyou_open_forgot_password', handleOpenAuth);
    return () => {
      window.removeEventListener('beeyou_open_login', handleOpenAuth);
      window.removeEventListener('beeyou_open_forgot_password', handleOpenAuth);
    };
  }, [setShowFamilyAuthModal]);

  if (showOnboardingModal) {
    return (
      <div className="fixed inset-0 bg-[#FAF7EE] dark:bg-slate-950 overflow-y-auto overflow-x-hidden z-[9000]">
        <AdaptiveOnboardingFlow
          isOpen={true}
          onClose={() => setShowOnboardingModal(false)}
          canDismiss={true}
        />
      </div>
    );
  }

  return (
    <div 
      data-high-contrast={settings?.highContrast ? 'true' : 'false'}
      data-dyslexia={settings?.dyslexiaFont ? 'true' : 'false'}
      data-text-size={settings?.textSize || 'standard'}
      data-reduce-motion={settings?.reduceMotion ? 'true' : 'false'}
      data-large-targets={settings?.largeButtonMode ? 'true' : 'false'}
      className={`h-[100dvh] max-h-[100dvh] w-full ${activeTheme?.palette?.appBg || 'bg-[#FEF9F1]'} ${a11yClasses} text-slate-900 font-sans selection:bg-amber-400 selection:text-slate-950 transition-colors duration-300 relative support-hub-root print:bg-white print:min-h-0 print:overflow-visible overflow-hidden`}
    >
      <div className="no-print print:hidden">
        <ThemeWallpaperArt
          themeId={activeTheme?.id}
          pattern={activeTheme?.wallpaperPattern}
          category={activeTheme?.category}
          wallpaperUrl={activeTheme?.palette?.wallpaperUrl}
        />
      </div>
      <div className="relative z-10 h-full w-full print:static print:z-auto print:overflow-visible">
        <Suspense fallback={
          <div className={`h-screen w-screen ${activeTheme?.palette?.appBg || 'bg-[#FEF9F1]'}`} />
        }>
          <CaregiverMainApp />
          <div className="no-print print:hidden">
            <WhosUsingModal />
            <ConnectCaregiverModal 
              isOpen={showCaregiverModal} 
              onClose={() => setShowCaregiverModal(false)} 
              initialTab="enter_code"
            />
            <FamilyAuthModal
              isOpen={showFamilyAuthModal}
              onClose={() => setShowFamilyAuthModal(false)}
            />
            {showPaywallModal && (
              <PaywallModal
                isOpen={showPaywallModal}
                onClose={() => setShowPaywallModal(false)}
                reason={paywallTriggerReason}
              />
            )}
          </div>
          {showPrintScheduleModal && <PrintScheduleModal />}
        </Suspense>
      </div>
    </div>
  );
};

export const CaregiverApp: React.FC = () => {
  return (
    <AppProvider initialRole="caregiver">
      <CaregiverAppContent />
    </AppProvider>
  );
};
