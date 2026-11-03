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
import { AacVoiceLoadingScreen } from './common/AacVoiceLoadingScreen';

const ParentDashboard = lazy(() => import('./ParentDashboard').then(m => ({ default: m.ParentDashboard })));
const ConnectCaregiverModal = lazy(() => import('./ConnectCaregiverModal').then(m => ({ default: m.ConnectCaregiverModal })));
const AdaptiveOnboardingFlow = lazy(() => import('./AdaptiveOnboardingFlow').then(m => ({ default: m.AdaptiveOnboardingFlow })));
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
    showEmailVerificationModal,
    setShowEmailVerificationModal,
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
  } = useApp();

  useMobileHardwareBack();
  useModalBackHandler(showCaregiverModal, () => setShowCaregiverModal(false));
  useModalBackHandler(showOnboardingModal, () => setShowOnboardingModal(false));
  useModalBackHandler(showFamilyAuthModal, () => setShowFamilyAuthModal(false));
  useModalBackHandler(showEmailVerificationModal, () => setShowEmailVerificationModal(false));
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
      const codeParam = params.get('code');
      if (codeParam) {
        const cleanCode = codeParam.trim().toUpperCase();
        setPairingCode(cleanCode);
        subscribeToCloudChannel(cleanCode);
      }
    }
  }, []);

  return (
    <div className={`min-h-screen w-full ${activeTheme?.palette?.appBg || 'bg-[#FEF9F1]'} text-slate-900 font-sans selection:bg-amber-400 selection:text-slate-950 transition-colors duration-300 relative`}>
      <ThemeWallpaperArt
        themeId={activeTheme?.id}
        pattern={activeTheme?.wallpaperPattern}
        category={activeTheme?.category}
        wallpaperUrl={activeTheme?.palette?.wallpaperUrl}
      />
      <div className="relative z-10">
        <Suspense fallback={
          <div className={`h-screen w-screen ${activeTheme?.palette?.appBg || 'bg-[#FEF9F1]'}`} />
        }>
        <div className="print:hidden">
          <ParentDashboard />
        </div>
        <ConnectCaregiverModal 
          isOpen={showCaregiverModal} 
          onClose={() => setShowCaregiverModal(false)} 
          initialTab="enter_code"
        />
        {showOnboardingModal && (
          <AdaptiveOnboardingFlow
            isOpen={showOnboardingModal}
            onClose={() => setShowOnboardingModal(false)}
            canDismiss={true}
          />
        )}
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
        {showPrintScheduleModal && <PrintScheduleModal />}
        {voiceLoadingState.isOpen && (
          <AacVoiceLoadingScreen
            isOpen={voiceLoadingState.isOpen}
            persona={voiceLoadingState.persona}
            language={voiceLoadingState.language}
            onComplete={() => {
              const cb = voiceLoadingState.onReady;
              setVoiceLoadingState((prev) => ({ ...prev, isOpen: false, onReady: undefined }));
              if (cb) {
                try { cb(); } catch {}
              }
            }}
          />
        )}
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
