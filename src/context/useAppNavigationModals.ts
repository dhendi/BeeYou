import { useState, useCallback } from 'react';
import { ChildViewType } from './appContextTypes';

export function useAppNavigationModals(initialRole?: 'caregiver' | 'child') {
  // Navigation & View Modals
  const [childView, setChildView] = useState<ChildViewType>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view');
      if (v && ['home', 'aac', 'me', 'my-routine', 'tools', 'my-day', 'adventures', 'skills', 'feelings', 'rewards'].includes(v)) {
        return v as ChildViewType;
      }
    }
    return 'home';
  });
  const [activeAdventureId, setActiveAdventureId] = useState<string | null>(null);
  const [activeSkillId, setActiveSkillId] = useState<string | null>(null);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [isParentMode, setIsParentMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('parentMode') === 'true' || params.get('mode') === 'caregiver') return true;
    }
    if (initialRole === 'caregiver') return true;
    if (initialRole === 'child') return false;
    if (typeof window !== 'undefined') {
      if (window.location.port === '3001' || window.location.pathname.startsWith('/caregiver')) return true;
      const params = new URLSearchParams(window.location.search);
      if (params.get('role') === 'caregiver' || params.get('mode') === 'caregiver') return true;
      if (params.get('role') === 'child') return false;
    }
    return false;
  });
  const [showPinModal, setShowPinModal] = useState<boolean>(false);
  const [showWhosUsingModal, setShowWhosUsingModal] = useState<boolean>(false);
  const [showQuickPhrasesDrawer, setShowQuickPhrasesDrawer] = useState<boolean>(false);
  const [showCopingToolkit, setShowCopingToolkit] = useState<boolean>(false);
  const [copingToolkitTab, setCopingToolkitTab] = useState<'breathing' | 'strategies' | 'timer' | 'grounding' | 'sound'>('breathing');

  const openCopingToolkit = useCallback((tab?: 'breathing' | 'strategies' | 'timer' | 'grounding' | 'sound') => {
    if (tab) setCopingToolkitTab(tab);
    setShowCopingToolkit(true);
  }, []);

  // Printable Schedules State
  const [showPrintScheduleModal, setShowPrintScheduleModal] = useState<boolean>(false);
  const [printScheduleConfig, setPrintScheduleConfig] = useState<{
    mode: 'checklist' | 'cards' | 'first-then' | 'aac' | 'medications' | 'iep-report';
    routineId?: string;
    pageIndex?: number;
    aacCategory?: string;
    iepFormat?: 'brief' | 'full';
  }>({
    mode: 'checklist',
  });

  const openPrintSchedule = useCallback((config?: Partial<{
    mode: 'checklist' | 'cards' | 'first-then' | 'aac' | 'medications' | 'iep-report';
    routineId?: string;
    pageIndex?: number;
    aacCategory?: string;
    iepFormat?: 'brief' | 'full';
  }>) => {
    if (config) {
      setPrintScheduleConfig((prev) => ({ ...prev, ...config }));
    }
    setShowPrintScheduleModal(true);
  }, []);

  const [showPlansChangedModal, setShowPlansChangedModal] = useState<boolean>(false);
  const [showMorningBrief, setShowMorningBrief] = useState<boolean>(false);
  const [showCaregiverModal, setShowCaregiverModal] = useState<boolean>(false);
  const [showCaregiverAlertModal, setShowCaregiverAlertModal] = useState<boolean>(false);
  const [showFamilyAuthModal, setShowFamilyAuthModal] = useState<boolean>(false);
  // Which tab the auth modal should open on. Lets "Start Free Trial" CTAs route
  // straight to registration instead of the sign-in form.
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register' | 'forgot_password'>('login');
  const openFamilyAuthModal = useCallback((tab: 'login' | 'register' | 'forgot_password' = 'login') => {
    setAuthInitialTab(tab);
    setShowFamilyAuthModal(true);
  }, []);
  const [showAboutMeModal, setShowAboutMeModal] = useState<boolean>(false);
  const [activeContextTopic, setActiveContextTopic] = useState<string | null>(null);

  return {
    childView,
    setChildView,
    activeAdventureId,
    setActiveAdventureId,
    activeSkillId,
    setActiveSkillId,
    activeStoryId,
    setActiveStoryId,
    isParentMode,
    setIsParentMode,
    showPinModal,
    setShowPinModal,
    showWhosUsingModal,
    setShowWhosUsingModal,
    showQuickPhrasesDrawer,
    setShowQuickPhrasesDrawer,
    showCopingToolkit,
    setShowCopingToolkit,
    copingToolkitTab,
    setCopingToolkitTab,
    openCopingToolkit,
    showPrintScheduleModal,
    setShowPrintScheduleModal,
    printScheduleConfig,
    setPrintScheduleConfig,
    openPrintSchedule,
    showPlansChangedModal,
    setShowPlansChangedModal,
    showMorningBrief,
    setShowMorningBrief,
    showCaregiverModal,
    setShowCaregiverModal,
    showCaregiverAlertModal,
    setShowCaregiverAlertModal,
    showFamilyAuthModal,
    setShowFamilyAuthModal,
    authInitialTab,
    openFamilyAuthModal,
    showAboutMeModal,
    setShowAboutMeModal,
    activeContextTopic,
    setActiveContextTopic,
  };
}
