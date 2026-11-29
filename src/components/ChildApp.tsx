/**
 * BeeYou Dedicated User / Child Tablet Application
 * Features AAC speech, visual schedules (My Day), Life Skills, Adventures, Feelings check-in, and instant SOS alerts.
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { ShieldAlert, X, BatteryCharging, Moon } from 'lucide-react';
import { SpoonSticker } from './icons/JournalStickers';
import { AppProvider, useApp } from '../context/AppContext';
import { playChime, speakText } from '../utils/audio';
import { syncNativeWidgets } from '../services/nativeWidgetSyncService';
import { subscribeToWatchActions } from '../services/smartwatchSyncService';
import { ChildHeader } from './ChildHeader';
import { t } from '../services/translator';
import { isDarkAppTheme, isCviGoldTheme } from '../utils/themeWidgetHelper';
import { getAccessibilityClasses } from '../utils/a11yPreferences';
import { ChildNavBar } from './ChildNavBar';
import { ChildHomeView } from './ChildHomeView';
import { QuickPhrasesDrawer } from './QuickPhrasesDrawer';
import { PinModal } from './PinModal';
import { WhosUsingModal } from './WhosUsingModal';
import { CaregiverMessageToast } from './CaregiverMessageToast';
import { OfflineIndicator } from './OfflineIndicator';
import { ThemeWallpaperArt } from './ThemeWallpaperArt';
import { ConnectionFeedbackModal, ConnectionFeedbackState } from './ConnectionFeedbackModal';
import { setActiveDeviceView } from '../services/authService';
import { setPairingCode, subscribeToCloudChannel, onDevicePairingEvent } from '../services/caregiverSync';
import { SensoryEmergencyButton } from './SensoryEmergencyButton';
import { FloatingRoutineTimerBar } from './FloatingRoutineTimerBar';
import { FloatingVisualTimerBar } from './FloatingVisualTimerBar';
import { RoutineReminderBanner } from './RoutineReminderBanner';
import { SensorySafeModeOverlay } from './SensorySafeModeOverlay';
import { useModalBackHandler } from '../services/modalBackHandler';
import { useMobileHardwareBack } from '../hooks/useMobileHardwareBack';
import { ParentalGateModal } from './common/ParentalGateModal';

// Lazy-loaded child views
const AACView = lazy(() => import('./AACView').then((m) => ({ default: m.AACView })));
const MeView = lazy(() => import('./MeView').then((m) => ({ default: m.MeView })));
const MyRoutineView = lazy(() => import('./MyRoutineView').then((m) => ({ default: m.MyRoutineView })));
const MyDayView = lazy(() => import('./MyDayView').then((m) => ({ default: m.MyDayView })));
const ToolsView = lazy(() => import('./ToolsView').then((m) => ({ default: m.ToolsView })));
const AdventuresView = lazy(() => import('./AdventuresView').then((m) => ({ default: m.AdventuresView })));
const SkillsView = lazy(() => import('./SkillsView').then((m) => ({ default: m.SkillsView })));
const FeelingsView = lazy(() => import('./FeelingsView').then((m) => ({ default: m.FeelingsView })));

// Lazy-loaded child tools and modals
const OnboardingModal = lazy(() => import('./onboarding/OnboardingModal').then(m => ({ default: m.OnboardingModal })));
const AACExperiencePromptModal = lazy(() => import('./onboarding/AACExperiencePromptModal').then(m => ({ default: m.AACExperiencePromptModal })));
import { AdaptiveOnboardingFlow } from './AdaptiveOnboardingFlow';
const CopingToolkitModal = lazy(() => import('./CopingToolkitModal').then(m => ({ default: m.CopingToolkitModal })));
const PlansChangedModal = lazy(() => import('./PlansChangedModal').then(m => ({ default: m.PlansChangedModal })));
const MorningBriefModal = lazy(() => import('./MorningBriefModal').then(m => ({ default: m.MorningBriefModal })));
const ConnectCaregiverModal = lazy(() => import('./ConnectCaregiverModal').then(m => ({ default: m.ConnectCaregiverModal })));
const CaregiverAlertModal = lazy(() => import('./CaregiverAlertModal').then(m => ({ default: m.CaregiverAlertModal })));
const RoutineStickerCelebrationModal = lazy(() => import('./RoutineStickerCelebrationModal').then(m => ({ default: m.RoutineStickerCelebrationModal })));
const AboutMeIDModal = lazy(() => import('./AboutMeIDModal').then(m => ({ default: m.AboutMeIDModal })));
const MedicationRemindersModal = lazy(() => import('./MedicationRemindersModal').then(m => ({ default: m.MedicationRemindersModal })));
const MoodJournalModal = lazy(() => import('./MoodJournalModal').then(m => ({ default: m.MoodJournalModal })));
const CycleTrackerModal = lazy(() => import('./CycleTrackerModal').then(m => ({ default: m.CycleTrackerModal })));
const DailyRecollectionModal = lazy(() => import('./DailyRecollectionModal').then(m => ({ default: m.DailyRecollectionModal })));
const FivePointScaleModal = lazy(() => import('./FivePointScaleModal').then(m => ({ default: m.FivePointScaleModal })));
const DecisionWheelModal = lazy(() => import('./DecisionWheelModal').then(m => ({ default: m.DecisionWheelModal })));
const CommunicationPassportModal = lazy(() => import('./CommunicationPassportModal').then(m => ({ default: m.CommunicationPassportModal })));
const SpoonBudgetModal = lazy(() => import('./SpoonBudgetModal').then(m => ({ default: m.SpoonBudgetModal })));
const PieTimerModal = lazy(() => import('./PieTimerModal').then(m => ({ default: m.PieTimerModal })));
const DigitalFidgetModal = lazy(() => import('./DigitalFidgetModal').then(m => ({ default: m.DigitalFidgetModal })));
const CalmPaintModal = lazy(() => import('./CalmPaintModal').then(m => ({ default: m.CalmPaintModal })));
const SensoryFluidSandboxModal = lazy(() => import('./SensoryFluidSandboxModal').then(m => ({ default: m.SensoryFluidSandboxModal })));
const TiltSandModal = lazy(() => import('./TiltSandModal').then(m => ({ default: m.TiltSandModal })));
const WidgetStudioModal = lazy(() => import('./widgets/WidgetStudioModal').then(m => ({ default: m.WidgetStudioModal })));
const AacKeyboardModal = lazy(() => import('./AacKeyboardModal').then(m => ({ default: m.AacKeyboardModal })));
const AccessibilityPreferencesModal = lazy(() => import('./AccessibilityPreferencesModal').then(m => ({ default: m.AccessibilityPreferencesModal })));
const DashboardCustomizerModal = lazy(() => import('./DashboardCustomizerModal').then(m => ({ default: m.DashboardCustomizerModal })));
const EditAlertsModal = lazy(() => import('./EditAlertsModal').then(m => ({ default: m.EditAlertsModal })));
const EditCalmModal = lazy(() => import('./EditCalmModal').then(m => ({ default: m.EditCalmModal })));
const FamilyAuthModal = lazy(() => import('./FamilyAuthModal').then(m => ({ default: m.FamilyAuthModal })));
const CaregiverMainApp = lazy(() => import('./caregiver/CaregiverMainApp').then(m => ({ default: m.CaregiverMainApp })));
const Rewards = lazy(() => import('./Rewards').then(m => ({ default: m.Rewards })));
const PrintScheduleModal = lazy(() => import('./PrintScheduleModal').then(m => ({ default: m.PrintScheduleModal })));
const ThemeCustomizerModal = lazy(() => import('./ThemeCustomizerModal').then(m => ({ default: m.ThemeCustomizerModal })));
const ScheduleSetupModal = lazy(() => import('./ScheduleSetupModal').then(m => ({ default: m.ScheduleSetupModal })));
const PaywallModal = lazy(() => import('./PaywallModal').then(m => ({ default: m.PaywallModal })));

const ModalLoadingFallback: React.FC = () => (
  <div
    role="status"
    aria-label="Opening tool"
    className="fixed inset-0 z-[200] bg-slate-900/30 backdrop-blur-[2px] flex items-center justify-center pointer-events-auto animate-fadeIn"
  >
    <div className="bg-white/95 dark:bg-slate-900/95 border border-stone-200 dark:border-slate-700 rounded-2xl px-4 py-3 shadow-xl flex items-center gap-2.5 text-slate-700 dark:text-slate-100">
      <div className="w-4 h-4 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
      <span className="text-xs font-extrabold tracking-wide">Opening…</span>
    </div>
  </div>
);

const ViewLoadingFallback: React.FC = () => (
  <div className="w-full h-full min-h-[200px] flex items-center justify-center">
    <div className="bg-white/90 dark:bg-slate-900/90 border border-stone-200 dark:border-slate-700 rounded-full px-4 py-2 shadow-sm flex items-center gap-2 text-slate-600 dark:text-slate-200">
      <div className="w-3.5 h-3.5 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
      <span className="text-xs font-bold">Loading…</span>
    </div>
  </div>
);

const ChildAppContent: React.FC = () => {
  const { 
    childView, 
    setChildView,
    showCaregiverModal, 
    setShowCaregiverModal,
    showFamilyAuthModal,
    setShowFamilyAuthModal,
    authInitialTab,
    showCaregiverAlertModal,
    setShowCaregiverAlertModal,
    showPinModal,
    setShowPinModal,
    activeTheme,
    showOnboardingModal,
    setShowOnboardingModal,
    enabledFeatures,
    showAboutMeModal,
    setShowAboutMeModal,
    showRecollectionModal,
    setShowRecollectionModal,
    showCycleTrackerModal,
    setShowCycleTrackerModal,
    showCopingToolkit,
    openCopingToolkit,
    showPlansChangedModal,
    showMorningBrief,
    newlyAwardedSticker,
    showPrintScheduleModal,
    showThemeModal,
    setShowThemeModal,
    showMedicationModal,
    setShowMedicationModal,
    showMoodJournalModal,
    showEmergencyModal,
    showFivePointModal,
    showDecisionWheelModal,
    setShowDecisionWheelModal,
    showPassportModal,
    showSpoonModal,
    setShowSpoonModal,
    showPieTimerModal,
    setShowPieTimerModal,
    showFidgetModal,
    showCalmPaintModal,
    showFluidSandboxModal,
    setShowFluidSandboxModal,
    showTiltSandModal,
    setShowTiltSandModal,
    showWidgetStudioModal,
    setShowWidgetStudioModal,
    showAacKeyboardModal,
    showAccessibilityModal,
    setShowAccessibilityModal,
    showDashboardCustomizer,
    routines,
    setRoutines,
    showScheduleSetupModal,
    setShowScheduleSetupModal,
    showEditAlertsModal,
    showEditCalmModal,
    setShowEditCalmModal,
    showPaywallModal,
    setShowPaywallModal,
    showParentalGateForPaywall,
    setShowParentalGateForPaywall,
    paywallTriggerReason,
    settings,
    isParentMode,
    isSafeModeActive,
    lastSpoonToast,
    dismissSpoonToast,
    voiceLoadingState,
    setVoiceLoadingState,
  } = useApp();

  // Prefetch high-priority views during idle browser time
  useEffect(() => {
    const handler = () => setShowEditCalmModal(true);
    window.addEventListener('beeyou_open_edit_calm', handler);
    return () => window.removeEventListener('beeyou_open_edit_calm', handler);
  }, [setShowEditCalmModal]);

  // Preload core views & high-frequency tool chunks during idle time so taps feel instant on mobile
  useEffect(() => {
    const timer = setTimeout(() => {
      import('./AACView');
      import('./ToolsView');
      import('./MyDayView');
      import('./MeView');
    }, 350);
    const modalTimer = setTimeout(() => {
      import('./PieTimerModal');
      import('./DigitalFidgetModal');
      import('./SensoryFluidSandboxModal');
      import('./TiltSandModal');
      import('./CalmPaintModal');
      import('./AccessibilityPreferencesModal');
      import('./CopingToolkitModal');
    }, 1100);
    return () => {
      clearTimeout(timer);
      clearTimeout(modalTimer);
    };
  }, []);

  const [globalFeedbackState, setGlobalFeedbackState] = useState<ConnectionFeedbackState | null>(null);
  const [pieTimerMounted, setPieTimerMounted] = useState(false);
  useEffect(() => {
    if (showPieTimerModal) setPieTimerMounted(true);
  }, [showPieTimerModal]);
  const mainScrollRef = React.useRef<HTMLElement | null>(null);

  // 6-Step Gradual Interactive AAC Onboarding Tour State (Only triggered when clicking AAC / requested, never automatically upon signup)
  const [showInteractiveOnboarding, setShowInteractiveOnboarding] = useState<boolean>(false);

  const isAacEnabled = 
    enabledFeatures?.aacCommunication !== false && 
    enabledFeatures?.aac !== false && 
    settings?.features?.aacCommunication !== false && 
    settings?.features?.aac !== false;

  useEffect(() => {
    if (!isAacEnabled && childView === 'aac') {
      setChildView('home');
    }
  }, [isAacEnabled, childView, setChildView]);

  // Initialize native Android Home Screen Widget SharedPreferences on launch
  useEffect(() => {
    syncNativeWidgets().catch(() => {});
  }, []);

  // Option 2: 1-Tap Widget Deep-Link Actions Listener
  useEffect(() => {
    const handleWidgetDeepLink = (e: any) => {
      const target = e?.detail?.target;
      const say = e?.detail?.say;
      if (say) {
        speakText(say).catch(() => {});
      }
      if (!target) return;
      if (target === 'aac') {
        setChildView('aac');
        setShowWidgetStudioModal(false);
      } else if (target === 'my-routine' || target === 'schedule') {
        setChildView('my-routine');
        setShowWidgetStudioModal(false);
      } else if (target === 'pie-timer' || target === 'timer') {
        setShowPieTimerModal(true);
      } else if (target === 'id-card' || target === 'sos') {
        setShowAboutMeModal(true);
      } else if (target === 'sensory-sos' || target === 'fluid-sandbox') {
        setShowFluidSandboxModal(true);
        setShowWidgetStudioModal(false);
      } else if (target === 'tilt-sand') {
        setShowTiltSandModal(true);
        setShowWidgetStudioModal(false);
      }
    };

    window.addEventListener('beeyou_widget_deeplink' as any, handleWidgetDeepLink);
    return () => {
      window.removeEventListener('beeyou_widget_deeplink' as any, handleWidgetDeepLink);
    };
  }, [setChildView, setShowWidgetStudioModal, setShowPieTimerModal, setShowAboutMeModal, setShowFluidSandboxModal, setShowTiltSandModal]);

  // Listen for actions dispatched from any smartwatch (Wear OS, Apple Watch, wrist browser)
  useEffect(() => {
    return subscribeToWatchActions((action) => {
      if (action.type === 'SPEAK_AAC' && action.payload?.text) {
        speakText(action.payload.text).catch(() => {});
      } else if (action.type === 'TRIGGER_SOS') {
        setShowFluidSandboxModal(true);
      }
    });
  }, [setShowFluidSandboxModal]);

  // First-Time AAC Experience Knowledge Prompt Modal State ("Do you know how AAC works?")
  const [showAacExperiencePrompt, setShowAacExperiencePrompt] = useState<boolean>(false);

  // Hardware Back Button (Android Capacitor) & Keyboard Escape Handler
  useMobileHardwareBack({
    onNavigateBack: () => {
      if (childView !== 'home') {
        setChildView('home');
        return true;
      }
      return false;
    },
  });

  useModalBackHandler(showInteractiveOnboarding, () => setShowInteractiveOnboarding(false));
  useModalBackHandler(showAacExperiencePrompt, () => setShowAacExperiencePrompt(false));
  useModalBackHandler(showCaregiverModal, () => setShowCaregiverModal(false));
  useModalBackHandler(showCaregiverAlertModal, () => setShowCaregiverAlertModal(false));
  useModalBackHandler(showParentalGateForPaywall, () => setShowParentalGateForPaywall(false));
  useModalBackHandler(showPaywallModal, () => setShowPaywallModal(false));
  useModalBackHandler(showOnboardingModal, () => setShowOnboardingModal(false));
  useModalBackHandler(showAboutMeModal, () => setShowAboutMeModal(false));
  useModalBackHandler(showMedicationModal, () => setShowMedicationModal(false));
  useModalBackHandler(showSpoonModal, () => setShowSpoonModal(false));
  useModalBackHandler(showRecollectionModal, () => setShowRecollectionModal(false));
  useModalBackHandler(showCycleTrackerModal, () => setShowCycleTrackerModal(false));
  useModalBackHandler(showThemeModal, () => setShowThemeModal(false));
  useModalBackHandler(showAccessibilityModal, () => setShowAccessibilityModal(false));
  useModalBackHandler(!!globalFeedbackState, () => setGlobalFeedbackState(null));

  useEffect(() => {
    const handleStartTour = () => setShowInteractiveOnboarding(true);
    const handleOpenAacPrompt = () => setShowAacExperiencePrompt(true);
    const handleMedOpen = () => setShowMedicationModal(true);
    const handleWheelOpen = () => setShowDecisionWheelModal(true);
    const handleCopingOpen = (e: any) => {
      const tab = e?.detail?.tab || 'breathing';
      openCopingToolkit(tab);
    };
    const handleCaregiverAlertOpen = () => setShowCaregiverAlertModal(true);
    const handleConnectCaregiverOpen = () => setShowCaregiverModal(true);
    const handlePinOpen = () => setShowPinModal(true);
    const handleParentalGateOpen = () => setShowParentalGateForPaywall(true);
    const handlePaywallOpen = () => setShowPaywallModal(true);

    window.addEventListener('beeyou_replay_onboarding_tour', handleStartTour);
    window.addEventListener('beeyou_start_onboarding_tour', handleStartTour);
    window.addEventListener('beeyou_open_aac_prompt', handleOpenAacPrompt);
    window.addEventListener('beeyou_open_medication_modal', handleMedOpen);
    window.addEventListener('beeyou_open_decision_wheel', handleWheelOpen);
    window.addEventListener('beeyou_open_coping_toolkit', handleCopingOpen);
    window.addEventListener('beeyou_open_caregiver_alert_modal', handleCaregiverAlertOpen);
    window.addEventListener('beeyou_open_connect_caregiver_modal', handleConnectCaregiverOpen);
    window.addEventListener('beeyou_open_pin_modal', handlePinOpen);
    window.addEventListener('beeyou_open_parental_gate', handleParentalGateOpen);
    window.addEventListener('beeyou_open_parental_gate_modal', handleParentalGateOpen);
    window.addEventListener('beeyou_open_paywall_modal', handlePaywallOpen);
    return () => {
      window.removeEventListener('beeyou_replay_onboarding_tour', handleStartTour);
      window.removeEventListener('beeyou_start_onboarding_tour', handleStartTour);
      window.removeEventListener('beeyou_open_aac_prompt', handleOpenAacPrompt);
      window.removeEventListener('beeyou_open_medication_modal', handleMedOpen);
      window.removeEventListener('beeyou_open_decision_wheel', handleWheelOpen);
      window.removeEventListener('beeyou_open_coping_toolkit', handleCopingOpen);
      window.removeEventListener('beeyou_open_caregiver_alert_modal', handleCaregiverAlertOpen);
      window.removeEventListener('beeyou_open_connect_caregiver_modal', handleConnectCaregiverOpen);
      window.removeEventListener('beeyou_open_pin_modal', handlePinOpen);
      window.removeEventListener('beeyou_open_parental_gate', handleParentalGateOpen);
      window.removeEventListener('beeyou_open_parental_gate_modal', handleParentalGateOpen);
      window.removeEventListener('beeyou_open_paywall_modal', handlePaywallOpen);
    };
  }, [setShowMedicationModal, setShowDecisionWheelModal, openCopingToolkit, setShowCaregiverAlertModal, setShowCaregiverModal, setShowPinModal, setShowParentalGateForPaywall, setShowPaywallModal]);

  // When navigating to the AAC view for the very first time, show the "Do you know how AAC works?" prompt
  useEffect(() => {
    if (childView === 'aac') {
      try {
        const promptDone = localStorage.getItem('beeyou_aac_prompt_completed');
        if (promptDone !== 'true') {
          setShowAacExperiencePrompt(true);
        }
      } catch {}
    }
  }, [childView]);

  useEffect(() => {
    if (sessionStorage.getItem('beeyou_active_device_view') !== 'caregiver') {
      setActiveDeviceView('child');
    }

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const codeParam = params.get('code');
      if (codeParam) {
        const cleanCode = codeParam.trim().toUpperCase();
        setPairingCode(cleanCode);
        subscribeToCloudChannel(cleanCode);
      }
    }

    const unsubPair = onDevicePairingEvent((evt) => {
      if (evt.type === 'DEVICE_PAIRED') {
        const caregiverName = evt.session?.caregiverName || 'Caregiver';

        setGlobalFeedbackState({
          isOpen: true,
          type: 'success',
          role: 'child_device',
          peerName: caregiverName,
          pairingCode: evt.pairingCode,
        });
      }
    });

    return () => unsubPair();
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

  // When tab changes, reset scroll smoothly to top
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [childView]);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-text-size', settings.textSize || 'standard');
      document.documentElement.setAttribute('data-dyslexia', settings.dyslexiaFont ? 'true' : 'false');
      document.documentElement.setAttribute('data-high-contrast', settings.highContrast ? 'true' : 'false');
    }
  }, [settings.textSize, settings.dyslexiaFont, settings.highContrast]);

  if (isSafeModeActive || showEmergencyModal) {
    return (
      <div className="h-[100dvh] max-h-[100dvh] w-full bg-gray-950 overflow-hidden relative select-none">
        <SensorySafeModeOverlay />
        {showCaregiverAlertModal && (
          <CaregiverAlertModal
            isOpen={showCaregiverAlertModal}
            onClose={() => setShowCaregiverAlertModal(false)}
          />
        )}
      </div>
    );
  }

  // When onboarding is active (e.g. first-time launch before completion),
  // render ONLY the full-screen onboarding flow so users never see a glimpse of the dashboard.
  if (showOnboardingModal) {
    return (
      <div className="fixed inset-0 bg-[#FAF7EE] dark:bg-slate-950 overflow-y-auto overflow-x-hidden z-[9000]">
        <AdaptiveOnboardingFlow
          isOpen={true}
          onClose={() => setShowOnboardingModal(false)}
          canDismiss={true}
        />
        {showFamilyAuthModal && (
          <Suspense fallback={null}>
            <FamilyAuthModal
              isOpen={showFamilyAuthModal}
              initialTab={authInitialTab}
              onAuthSuccess={(account) => {
                window.dispatchEvent(new CustomEvent('beeyou_auth_success', { detail: { familyCode: account.familyCode } }));
              }}
              onClose={() => setShowFamilyAuthModal(false)}
            />
          </Suspense>
        )}
      </div>
    );
  }

  const isDarkTheme = !isParentMode && isDarkAppTheme(activeTheme);
  const isCviGold = !isParentMode && isCviGoldTheme(activeTheme);

  const a11yClasses = [
    getAccessibilityClasses(settings),
    isDarkTheme ? 'dark' : '',
  ].filter(Boolean).join(' ');

  const rootInkClass = isCviGold
    ? 'text-[#FFD600]'
    : isDarkTheme
      ? 'text-slate-100'
      : 'text-slate-800';

  return (
    <div 
      data-high-contrast={settings.highContrast ? 'true' : 'false'}
      data-dyslexia={settings.dyslexiaFont ? 'true' : 'false'}
      data-dark-theme={isDarkTheme ? 'true' : 'false'}
      data-text-size={settings.textSize || 'standard'}
      data-reduce-motion={settings.reduceMotion ? 'true' : 'false'}
      data-large-targets={settings.largeButtonMode ? 'true' : 'false'}
      className={`w-full ${isParentMode ? `h-[100dvh] max-h-[100dvh] bg-slate-950 text-slate-100 support-hub-root ${a11yClasses} print:min-h-0 print:overflow-visible print:bg-white print:text-slate-900` : `h-[100dvh] max-h-[100dvh] ${activeTheme?.palette?.appBg || 'bg-amber-50/40'} ${a11yClasses} ${rootInkClass} flex flex-col`} font-sans selection:bg-amber-200 overflow-hidden relative transition-colors duration-500`}
    >
      {isParentMode ? (
        <Suspense fallback={<div className="h-screen w-screen bg-slate-950" />}>
          <CaregiverMainApp />
          <div className="no-print print:hidden">
            <CaregiverMessageToast />
            <OfflineIndicator />
          </div>
        </Suspense>
      ) : (
        <>
          {/* Theme Art Layer */}
          <ThemeWallpaperArt
            themeId={activeTheme?.id}
            pattern={activeTheme?.wallpaperPattern}
            category={activeTheme?.category}
            wallpaperUrl={activeTheme?.palette?.wallpaperUrl}
            reduceMotion={settings.reduceMotion}
          />

          {/* Child Top Header (Consistent floating header island across all views) */}
          <div className="shrink-0 z-30 relative print:hidden">
            <ChildHeader />
          </div>

          {/* Main Content View Switcher */}
          <main 
            ref={mainScrollRef} 
            className={`flex-1 ${childView === 'aac' ? 'overflow-hidden flex flex-col p-1 sm:p-2 pb-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] sm:pb-24' : 'overflow-y-auto p-2 sm:p-4 pb-[calc(env(safe-area-inset-bottom,0px)+8.5rem)] landscape:pb-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] sm:pb-32'} overscroll-contain relative print:hidden`}
          >
            <Suspense fallback={<ViewLoadingFallback />}>
              {childView === 'home' && <ChildHomeView />}
              {childView === 'aac' && <AACView />}
              {childView === 'me' && <MeView />}
              {childView === 'my-routine' && <MyRoutineView />}
              {childView === 'tools' && <ToolsView />}
              {childView === 'my-day' && <MyDayView />}
              {childView === 'adventures' && <AdventuresView />}
              {childView === 'skills' && <SkillsView />}
              {childView === 'feelings' && <FeelingsView />}
              {childView === 'rewards' && <Rewards />}
            </Suspense>
          </main>

          {/* Persistent High-Contrast Sensory Emergency Button (only if user explicitly turned it on and not on full-screen AAC board) */}
          {enabledFeatures?.emergencyAlertSOS === true && childView !== 'aac' && (
            <div className="print:hidden">
              <SensoryEmergencyButton />
            </div>
          )}

          {/* Live Scheduled Routine Reminder Banner */}
          <div className="print:hidden">
            <RoutineReminderBanner />
          </div>

          {/* Persistent Routine Step Timer (floats across AAC, Home, Tools, Me when timer is running) */}
          <div className="print:hidden">
            <FloatingRoutineTimerBar />
          </div>

          {/* Persistent Visual & Break Countdown Timer (floats across all views when timer is running) */}
          <div className="print:hidden">
            <FloatingVisualTimerBar />
          </div>

          {/* Navigation Footer */}
          <footer className="shrink-0 z-20 print:hidden">
            <ChildNavBar />
          </footer>

          {/* Real-time Caregiver Message Toast */}
          <div className="print:hidden">
            <CaregiverMessageToast />
          </div>

          {/* Offline Status & Diagnostic Indicator */}
          <div className="print:hidden">
            <OfflineIndicator />
          </div>

          {/* Adaptive Spoon Depletion Micro-Toast */}
          {lastSpoonToast && (
            <div
              role="status"
              aria-live="polite"
              className={`fixed top-4 left-1/2 -translate-x-1/2 z-[250] max-w-sm px-4 py-2.5 rounded-2xl shadow-xl border-2 flex items-center justify-between gap-3 text-xs font-black animate-in fade-in slide-in-from-top-3 duration-200 select-none print:hidden ${
                lastSpoonToast.type === 'warning'
                  ? 'bg-amber-100 dark:bg-amber-950/95 border-amber-400 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                  : lastSpoonToast.type === 'conserved'
                  ? 'bg-teal-100 dark:bg-teal-950/95 border-teal-400 dark:border-teal-700 text-teal-950 dark:text-teal-100'
                  : lastSpoonToast.type === 'refunded' || lastSpoonToast.type === 'recharged'
                  ? 'bg-emerald-100 dark:bg-emerald-950/95 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 shadow-emerald-500/10 ring-2 ring-emerald-300 dark:ring-emerald-800'
                  : 'bg-stone-900/95 dark:bg-slate-850/95 border-amber-300/60 text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="shrink-0 flex items-center justify-center">
                  {lastSpoonToast.type === 'recharged' ? (
                    <BatteryCharging className="w-4 h-4 text-emerald-600" />
                  ) : lastSpoonToast.type === 'conserved' ? (
                    <Moon className="w-4 h-4 text-teal-600" />
                  ) : (
                    <SpoonSticker className="w-4 h-4 object-contain" />
                  )}
                </span>
                <span>{t(lastSpoonToast.message)}</span>
              </div>
              <button
                type="button"
                onClick={dismissSpoonToast}
                aria-label={t('Dismiss')}
                className="w-5 h-5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0 ml-1"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Global Modals & Drawers */}
      <QuickPhrasesDrawer />
      <PinModal />
      <WhosUsingModal />

      <Suspense fallback={<ModalLoadingFallback />}>
        {showCopingToolkit && <CopingToolkitModal />}
        {showPlansChangedModal && <PlansChangedModal />}
        {showMorningBrief && <MorningBriefModal />}
        {showCaregiverModal && (
          <ConnectCaregiverModal 
            isOpen={showCaregiverModal} 
            onClose={() => setShowCaregiverModal(false)} 
            initialTab="enter_code"
          />
        )}
        {showCaregiverAlertModal && (
          <CaregiverAlertModal
            isOpen={showCaregiverAlertModal}
            onClose={() => setShowCaregiverAlertModal(false)}
          />
        )}
        {newlyAwardedSticker && <RoutineStickerCelebrationModal />}
        {showPrintScheduleModal && <PrintScheduleModal />}
        {showThemeModal && <ThemeCustomizerModal />}

        {/* First-Time AAC Experience Knowledge Prompt Modal ("Do you know how AAC works?") */}
        {showAacExperiencePrompt && (
          <AACExperiencePromptModal
            isOpen={showAacExperiencePrompt}
            onSelectKnowledgeable={() => {
              try {
                localStorage.setItem('beeyou_aac_prompt_completed', 'true');
                localStorage.setItem('beeyou_aac_experience_known', 'yes');
                localStorage.setItem('beeyou_grid_stage', '3');
                window.dispatchEvent(new CustomEvent('beeyou_grid_stage_change', { detail: { stage: 3 } }));
              } catch {}
              setShowAacExperiencePrompt(false);
            }}
            onSelectNewToAAC={() => {
              try {
                localStorage.setItem('beeyou_aac_prompt_completed', 'true');
                localStorage.setItem('beeyou_aac_experience_known', 'no');
              } catch {}
              setShowAacExperiencePrompt(false);
              setShowInteractiveOnboarding(true);
            }}
            onClose={() => setShowAacExperiencePrompt(false)}
          />
        )}

        {/* 6-Step Gradual Interactive AAC Onboarding Tour */}
        {showInteractiveOnboarding && (
          <OnboardingModal
            isOpen={showInteractiveOnboarding}
            onClose={() => setShowInteractiveOnboarding(false)}
          />
        )}

        {/* About Me & Emergency ID Card Modal */}
        {showAboutMeModal && (
          <AboutMeIDModal
            isOpen={showAboutMeModal}
            onClose={() => setShowAboutMeModal(false)}
          />
        )}

        {/* Medication & Health Reminders Modal */}
        {showMedicationModal && <MedicationRemindersModal />}

        {/* Teen & Adult Deep Mood Reflection Journal Modal */}
        {showMoodJournalModal && <MoodJournalModal />}

        {/* Cycle & Hormonal Rhythm Tracker Modal */}
        {showCycleTrackerModal && <CycleTrackerModal />}

        {/* Daily Mood & Recollection Check-in Modal */}
        {showRecollectionModal && <DailyRecollectionModal />}

        {/* Incredible 5-Point Scale Modal */}
        {showFivePointModal && <FivePointScaleModal />}

        {/* Decision Wheel Modal */}
        {showDecisionWheelModal && <DecisionWheelModal />}

        {/* Communication Passport Modal */}
        {showPassportModal && <CommunicationPassportModal />}

        {/* Spoon Theory Energy Budget Modal */}
        {showSpoonModal && <SpoonBudgetModal />}

        {/* Visual Pie Clock (Time Timer) Modal */}
        {(showPieTimerModal || pieTimerMounted) && <PieTimerModal />}

        {/* Digital Sensory Fidget Toys Modal */}
        {showFidgetModal && <DigitalFidgetModal />}

        {/* Calm Paint & Doodle Sensory Canvas Modal */}
        {showCalmPaintModal && <CalmPaintModal />}

        {/* Kinetic Sand & Fluid Stim Sandbox Modal */}
        {showFluidSandboxModal && <SensoryFluidSandboxModal />}

        {/* Pocket Tilt Sand Modal (GPU WebGL2 Grain Physics) */}
        {showTiltSandModal && <TiltSandModal />}

        {/* Home Screen & In-App Widget Studio Modal */}
        {showWidgetStudioModal && (
          <WidgetStudioModal
            isOpen={showWidgetStudioModal}
            onClose={() => setShowWidgetStudioModal(false)}
          />
        )}

        {/* Dyslexia-Friendly AAC Keyboard Modal */}
        {showAacKeyboardModal && <AacKeyboardModal />}

        {/* Accessibility & Sensory Preferences Hub Modal */}
        {showAccessibilityModal && <AccessibilityPreferencesModal />}

        {/* Editable Dashboard Customizer Modal */}
        {showDashboardCustomizer && <DashboardCustomizerModal />}

        {/* Schedule Setup Modal ("What do you want on your schedule?") */}
        {showScheduleSetupModal && (
          <ScheduleSetupModal
            isOpen={showScheduleSetupModal}
            onClose={() => setShowScheduleSetupModal(false)}
            currentRoutines={routines}
            onSave={(selectedRoutines) => {
              setRoutines(selectedRoutines);
              try {
                if (selectedRoutines.length > 0) {
                  localStorage.setItem('beeyou_routines_customized', 'true');
                } else {
                  localStorage.removeItem('beeyou_routines_customized');
                }
                localStorage.setItem('beeyou_routines', JSON.stringify(selectedRoutines));
              } catch {}
              setShowScheduleSetupModal(false);
            }}
          />
        )}

        {/* Editable Help Alerts & Caregiver Responses Customizer Modal */}
        {showEditAlertsModal && <EditAlertsModal />}

        {/* Editable Calm Tools & Breathing Pacer Customizer Modal */}
        {showEditCalmModal && <EditCalmModal />}

        {/* Global Connection Feedback Modal */}
        {globalFeedbackState && (
          <ConnectionFeedbackModal
            state={globalFeedbackState}
            onClose={() => setGlobalFeedbackState(null)}
            onOpenCamera={() => setShowCaregiverModal(true)}
          />
        )}

        {/* Apple Kids Category & COPPA Compliant Parental Gate for Upgrades */}
        {showParentalGateForPaywall && (
          <ParentalGateModal
            isOpen={showParentalGateForPaywall}
            onClose={() => setShowParentalGateForPaywall(false)}
            onSuccess={() => {
              setShowParentalGateForPaywall(false);
              setShowPaywallModal(true);
            }}
            actionType="in_app_purchase"
            reason={paywallTriggerReason}
          />
        )}

        {/* BeeYou Plus Paywall & Subscription Modal */}
        {showPaywallModal && (
          <PaywallModal
            isOpen={showPaywallModal}
            onClose={() => setShowPaywallModal(false)}
            reason={paywallTriggerReason}
          />
        )}

        {/* Shared Family Email & Demo Modal */}
        {showFamilyAuthModal && (
          <FamilyAuthModal
            isOpen={showFamilyAuthModal}
            initialTab={authInitialTab}
            onAuthSuccess={(account) => {
              window.dispatchEvent(new CustomEvent('beeyou_auth_success', { detail: { familyCode: account.familyCode } }));
            }}
            onClose={() => setShowFamilyAuthModal(false)}
          />
        )}
      </Suspense>
    </div>
  );
};

export const ChildApp: React.FC = () => {
  return (
    <AppProvider initialRole="child">
      <ChildAppContent />
    </AppProvider>
  );
};
