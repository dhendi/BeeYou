import React, { useState, useEffect } from 'react';
import {
  X,
  Smartphone,
  Share2,
  PlusCircle,
  Download,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
  Sparkles as _UnusedSparkles, // lint guard
  Layers,
  Check,
  ChevronRight,
  Info
} from 'lucide-react';
import { t } from '../../services/translator';
import { useModalBackHandler } from '../../services/modalBackHandler';

export interface AddToHomeScreenGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  widgetSize?: string;
}

export const AddToHomeScreenGuideModal: React.FC<AddToHomeScreenGuideModalProps> = ({
  isOpen,
  onClose,
  widgetSize = 'medium',
}) => {
  // Detect OS for default tab
  const [activeTab, setActiveTab] = useState<'ios' | 'android'>(() => {
    if (typeof navigator === 'undefined') return 'ios';
    const ua = navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return isIOS ? 'ios' : 'android';
  });

  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);

  useModalBackHandler(isOpen, onClose);

  // Listen for native PWA beforeinstallprompt on Android / Chromium
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPromptEvent(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    if (!installPromptEvent) return;
    try {
      await installPromptEvent.prompt();
      const choiceResult = await installPromptEvent.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setInstallPromptEvent(null);
    } catch (err) {
      console.warn('Install prompt error:', err);
    }
  };

  const formattedSize =
    widgetSize === 'small' ? 'Small 2×2' :
    widgetSize === 'medium' ? 'Medium 4×2' :
    widgetSize === 'large' ? 'Large 4×4' : 'Tablet XL';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg bg-[#FAF7EE] dark:bg-slate-900 border-2 border-[#E0D8C5] dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8E2D2] dark:border-slate-800 flex items-center justify-between bg-white/70 dark:bg-slate-900/80 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 shadow-2xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                {t('Add Widget to Home Screen')}
              </h3>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t('Step-by-step native guide for your device')} • {formattedSize}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Selector Tabs */}
        <div className="px-5 pt-3 pb-1 border-b border-[#E8E2D2] dark:border-slate-800 flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('ios')}
            className={`flex-1 py-2 px-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'ios'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'bg-stone-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-stone-300/60'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Apple iOS (iPhone / iPad)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('android')}
            className={`flex-1 py-2 px-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'android'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'bg-stone-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-stone-300/60'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Android (Samsung / Pixel)</span>
          </button>
        </div>

        {/* Scrollable Step-by-Step Instructions */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {activeTab === 'ios' ? (
            <div className="space-y-3.5">
              {/* Step 1: Install to Home Screen */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center font-black text-xs">
                    1
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    {t('Step 1: Save App to Home Screen')}
                  </h4>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 pl-8 font-medium">
                  <p className="flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>In Safari, tap the <strong>Share</strong> button at the bottom of your screen.</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Scroll down and tap <strong>"Add to Home Screen"</strong>.</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tap <strong>Add</strong> in the top-right corner to place the BeeYou app icon.
                  </p>
                </div>
              </div>

              {/* Step 2: Add Native iOS Widget */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center font-black text-xs">
                    2
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    {t('Step 2: Add BeeYou Live Widget')}
                  </h4>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 pl-8 font-medium">
                  <p>
                    Touch and hold any empty area on your iPhone Home Screen until the app icons jiggle.
                  </p>
                  <p className="flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Tap the <strong>+ (Add)</strong> button in the upper-left corner.</span>
                  </p>
                  <p>
                    Scroll or search for <strong>BeeYou</strong>, select your desired footprint (<strong>{formattedSize}</strong>), and tap <strong>Add Widget</strong>.
                  </p>
                </div>
              </div>

              {/* Step 3: Interactive Features */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-black text-xs">
                    3
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    {t('Step 3: Instant Live Sync')}
                  </h4>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 pl-8 font-medium">
                  <p>
                    Your home screen widget updates in real time whenever you mark routines complete, log mood check-ins, or activate safety alerts.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Android 1-Tap PWA Install if supported */}
              {installPromptEvent && !isInstalled && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 to-amber-600/20 border-2 border-amber-500/40 shadow-xs flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      {t('1-Tap Android App Installation Ready')}
                    </h4>
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      {t('Install BeeYou to your home screen with a single tap.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Install App</span>
                  </button>
                </div>
              )}

              {/* Step 1: Install Chrome App */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 flex items-center justify-center font-black text-xs">
                    1
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    {t('Step 1: Install from Chrome / Browser')}
                  </h4>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 pl-8 font-medium">
                  <p>
                    Tap the <strong>Three Dots Menu (⋮)</strong> in the upper right corner of Chrome.
                  </p>
                  <p>
                    Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Confirm by tapping <strong>Install</strong>.
                  </p>
                </div>
              </div>

              {/* 4 Native Android Widgets Catalog */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-black text-xs">
                    1
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    {t('Choose From 4 Native Android Widgets')}
                  </h4>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2 pl-8 font-medium">
                  <p>
                    Long-press any empty space on your Android home screen, tap <strong>Widgets</strong>, and expand <strong>BeeYou</strong>:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px]">
                      <span className="font-black text-amber-900 dark:text-amber-200">🗣️ Quick AAC Voice (4x1 / 2x2)</span>
                      <p className="text-[10px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                        Instant native voice buttons ("Yes", "No", "Help", "Water") that speak aloud without opening the app.
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px]">
                      <span className="font-black text-emerald-900 dark:text-emerald-200">⏱️ Routine Countdown (4x2)</span>
                      <p className="text-[10px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                        Active task, visual timer, and an interactive "Done ✓" checkbox right on your launcher screen.
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-[11px]">
                      <span className="font-black text-teal-900 dark:text-teal-200">🌿 Sensory SOS Tile (2x2)</span>
                      <p className="text-[10px] text-teal-800/80 dark:text-teal-300/80 mt-0.5">
                        1-tap calming button that silences noise and opens the soothing Kinetic Sand & Fluid Stim Sandbox.
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[11px]">
                      <span className="font-black text-sky-900 dark:text-sky-200">🌅 Smart Stack (4x2)</span>
                      <p className="text-[10px] text-sky-800/80 dark:text-sky-300/80 mt-0.5">
                        Time-of-Day adaptive stack: automatically switches between Morning, Focus, and Bedtime modes.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2: Placing & Resizing on Device */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 flex items-center justify-center font-black text-xs">
                    2
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    {t('Step 2: Drag & Resize on Your Screen')}
                  </h4>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 pl-8 font-medium">
                  <p>
                    Touch and hold the widget you want and drag it onto your home screen.
                  </p>
                  <p>
                    On Samsung Galaxy and Google Pixel devices, touch and hold the placed widget to adjust its grid boundary handles (stretch to full width or compress).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Offline & Safety Guarantee Callout */}
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-[11px] text-emerald-950 dark:text-emerald-200 leading-relaxed font-semibold">
              <strong>{t('100% Private & Offline Ready')}:</strong> {t('All widget quick actions, AAC speech tiles, and daily routine steps run completely on-device without internet or cloud dependencies.')}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-[#E8E2D2] dark:border-slate-800 bg-[#FAF7EE]/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {t('Configuration saved and ready')}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-sm active:scale-95 transition cursor-pointer"
          >
            {t('Got It, Return to Studio')}
          </button>
        </div>
      </div>
    </div>
  );
};
