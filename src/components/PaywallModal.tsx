import React, { useEffect, useState } from 'react';
import { 
  X, 
  Check, 
  ShieldCheck, 
  ArrowRight, 
  Lock, 
  RotateCcw,
  Volume2,
  Calendar,
  Grid,
  FileText,
  HeartHandshake,
  Palette
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getRevenueCatPrices } from '../services/revenueCatService';
import { BillingCycle } from '../types';
import { 
  SUBSCRIPTION_PRICES,
  openManageSubscriptions,
  fetchStoreProducts,
} from '../services/subscriptionService';
import { t } from '../services/translator';
import { playChime } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { getStoredFamilyAccount } from '../services/authService';
import { LegalModal } from './LegalModals';
import { TrialCrownSticker } from './icons/JournalStickers';
import { useModalBackHandler } from '../services/modalBackHandler';

export interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason?: string;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  onClose,
  reason,
}) => {
  const {
    subscription,
    startFreeTrial,
    purchaseSubscription,
    restorePurchases,
    isRestoring,
    setBillingCycle,
    setSubscriptionTier,
    openFamilyAuthModal,
  } = useApp();

  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>(
    subscription.billingCycle || 'monthly'
  );
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);
  const [legalModalTab, setLegalModalTab] = useState<'privacy' | 'terms' | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [rcPrices, setRcPrices] = useState<{ monthly?: string; annual?: string; lifetime?: string } | null>(null);

  // Localized store prices come from the RevenueCat offering when available.
  // Falls back to the catalogue constants, which are display-only.
  useEffect(() => {
    if (!isOpen) return;
    try {
      const savedCycle = sessionStorage.getItem('beeyou_paywall_selected_cycle') as BillingCycle | null;
      if (savedCycle === 'monthly' || savedCycle === 'yearly' || savedCycle === 'lifetime') {
        setSelectedCycle(savedCycle);
        sessionStorage.removeItem('beeyou_paywall_selected_cycle');
      }
    } catch {}
    let alive = true;
    getRevenueCatPrices()
      .then((p) => { if (alive) setRcPrices(p); })
      .catch(() => {});
    return () => { alive = false; };
  }, [isOpen]);

  useModalBackHandler(isOpen, onClose);
  useModalBackHandler(Boolean(legalModalTab), () => setLegalModalTab(null), 50);

  if (!isOpen) return null;

  const handleStartTrial = async () => {
    // A family account is required before a trial can be activated. Send the
    // user to registration rather than failing with ACCOUNT_REQUIRED.
    const account = getStoredFamilyAccount();
    if (!account?.familyCode) {
      playChime('tap');
      try {
        sessionStorage.setItem('beeyou_reopen_paywall_after_auth', String(Date.now()));
        sessionStorage.setItem('beeyou_paywall_selected_cycle', selectedCycle);
      } catch {}
      onClose();
      openFamilyAuthModal('register');
      return;
    }

    setIsPurchasing(true);
    setRestoreFeedback(null);
    playChime('tap');
    triggerHaptic('selection');

    try {
      setBillingCycle(selectedCycle);
      const result = await purchaseSubscription(selectedCycle);
      if (result.success) {
        playChime('star');
        triggerHaptic('success');
        onClose();
      } else {
        if (result.errorCode === 'USER_CANCELLED') {
          setRestoreFeedback(t('Purchase was cancelled. No charges were made.'));
        } else {
          setRestoreFeedback(result.error || t('Unable to complete purchase.'));
        }
        playChime('alert');
        triggerHaptic('warning');
      }
    } catch (err: any) {
      setRestoreFeedback(err?.message || t('Payment error. Please try again.'));
      playChime('alert');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleContinueFree = () => {
    setSubscriptionTier('basic');
    playChime('tap');
    onClose();
  };

  const handleRestore = async () => {
    playChime('tap');
    triggerHaptic('selection');
    const result = await restorePurchases();
    if (result.restored) {
      playChime('complete');
      triggerHaptic('success');
      setRestoreFeedback(t('Purchases restored successfully!'));
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setRestoreFeedback(result.message || t('No active subscriptions found to restore.'));
    }
  };

  return (
    <div 
      id="beeyou-paywall-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t('BeeYou Plus Subscription')}
      className="fixed inset-0 z-[300] bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-2xl bg-[#FCFAF5] dark:bg-slate-900 rounded-3xl border-2 border-amber-300/80 dark:border-amber-600/40 shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh] animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div className="p-4 sm:p-6 pb-4 [@media(max-height:500px)]:p-2.5 bg-gradient-to-b from-amber-100/90 via-amber-50/70 to-transparent dark:from-amber-950/40 dark:via-slate-900 border-b border-amber-200/60 dark:border-slate-800">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-100/90 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700/60 flex items-center justify-center shadow-xs shrink-0 p-1">
                <TrialCrownSticker className="w-full h-full object-contain drop-shadow-xs" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                    BeeYou Plus
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/90 text-amber-950 text-xs font-bold shrink-0">
                    15-Day Free Trial
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-0.5 leading-snug">
                  {reason || t('Unlock the complete neurodiversity-affirming toolkit for your child and family.')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              title={t('Close')}
              aria-label={t('Close')}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/90 hover:bg-white dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 border border-slate-200/90 dark:border-slate-700 shadow-2xs cursor-pointer transition active:scale-95 shrink-0 flex items-center justify-center"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1">
          
          {/* Plan Comparison: Free Basic vs BeeYou Plus */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Free Plan Card */}
            <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-black text-slate-700 dark:text-slate-200 text-xs sm:text-sm">
                    {t('BeeYou Basic')}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-700 px-2.5 py-0.5 rounded-full">
                    {t('Free Forever')}
                  </span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{t('Core AAC board & complete Mulberry Symbols library')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{t('All 20+ expressive neural & device voices')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{t('1 Active daily routine & 1 medication reminder')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{t('Today & 7-day check-in summary')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{t('Local storage on tablet (1 profile)')}</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Premium Plus Card */}
            <div className="p-3 rounded-2xl bg-linear-to-br from-amber-50 to-amber-100/60 dark:from-amber-950/30 dark:to-slate-800 border-2 border-amber-400 dark:border-amber-600/80 shadow-xs relative flex flex-col justify-between">
              <div className="absolute -top-2.5 right-3 px-2.5 py-0.5 rounded-full bg-linear-to-r from-amber-500 to-amber-600 text-white text-[10px] font-bold shadow-2xs">
                {t('All Features Included')}
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span className="font-black text-amber-950 dark:text-amber-100 text-xs sm:text-sm">
                    {t('BeeYou Plus')}
                  </span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-800 dark:text-slate-100">
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 stroke-[2.5]" />
                    <span><strong>{t('Custom AAC Tiles, Quick Chat & Caregiver Voice Recording')}</strong></span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 stroke-[2.5]" />
                    <span><strong>{t('Unlimited Routines & 1-Tap Routine Packs')}</strong></span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 stroke-[2.5]" />
                    <span><strong>{t('Doctor / IEP / Therapist Report Export')}</strong> {t('(30-day & 90-day trends)')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 stroke-[2.5]" />
                    <span><strong>{t('Unlimited Soundscape Mixer & All 35+ Calming Sounds')}</strong></span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 stroke-[2.5]" />
                    <span><strong>{t('Printable AAC Books, Visual Schedules & Health Charts')}</strong></span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 stroke-[2.5]" />
                    <span><strong>{t('Up to 5 Profiles, Caregiver Live Sync & Silent SOS')}</strong></span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 stroke-[2.5]" />
                    <span><strong>{t('Full Backup, Restore & QR Board Transfer')}</strong></span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Pricing Options Selector */}
          <div>
            <div className="grid grid-cols-2 gap-2.5">
              {/* Monthly */}
              <button
                type="button"
                onClick={() => {
                  setSelectedCycle('monthly');
                  playChime('tap');
                }}
                className={`p-2.5 rounded-xl border-2 text-left cursor-pointer transition-all flex items-center justify-between ${
                  selectedCycle === 'monthly'
                    ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/40 shadow-xs ring-1 ring-amber-400'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t('Monthly')}
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                    {rcPrices?.monthly || `$${SUBSCRIPTION_PRICES.monthly}`}
                    <span className="text-[10px] text-slate-500 font-normal"> /mo</span>
                  </div>
                </div>
              </button>

              {/* Yearly */}
              <button
                type="button"
                onClick={() => {
                  setSelectedCycle('yearly');
                  playChime('tap');
                }}
                className={`p-2.5 rounded-xl border-2 text-left cursor-pointer transition-all relative flex items-center justify-between ${
                  selectedCycle === 'yearly'
                    ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 shadow-xs ring-1 ring-emerald-400'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t('Yearly')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                      Save 25%
                    </span>
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                    {rcPrices?.annual || `$${SUBSCRIPTION_PRICES.yearly}`}
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold"> (~$7.50/mo)</span>
                  </div>
                </div>
              </button>

              {/* Lifetime — rendered only when the store offering provides a price */}
              {rcPrices?.lifetime && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCycle('lifetime');
                    playChime('tap');
                  }}
                  className={`col-span-2 p-2.5 rounded-xl border-2 text-left cursor-pointer transition-all ${
                    selectedCycle === 'lifetime'
                      ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40 shadow-xs ring-1 ring-indigo-400'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {t('Lifetime')}
                      </div>
                      <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                        {rcPrices.lifetime}
                        <span className="text-[10px] text-slate-500 font-normal"> {t('one-time')}</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                      {t('Pay once')}
                    </span>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Guarantees Banner */}
          <div className="py-2 px-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/50 flex items-center justify-around gap-2 text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{t('15 Days Free Trial')}</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{t('Cancel anytime in settings')}</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{t('Private & offline-ready')}</span>
            </span>
          </div>

          {restoreFeedback && (
            <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-bold text-center">
              {restoreFeedback}
            </div>
          )}
        </div>

        {/* Modal Action Footer */}
        <div className="p-4 sm:p-5 pt-3 bg-slate-50 dark:bg-slate-850 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2.5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleContinueFree}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 text-xs font-black cursor-pointer transition text-center"
            >
              {t('Continue with Free Basic Plan')}
            </button>

            <button
              type="button"
              onClick={handleStartTrial}
              disabled={isPurchasing}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer active:scale-95 transition"
            >
              <span>
                {isPurchasing 
                  ? t('Connecting to Store...') 
                  : (subscription.status === 'expired' || subscription.status === 'cancelled'
                      ? t('Subscribe Now')
                      : t('Start 15-Day Free Trial ($0 Today)')
                    )
                }
              </span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleRestore}
                disabled={isRestoring || isPurchasing}
                className="hover:text-slate-800 dark:hover:text-slate-200 font-bold underline cursor-pointer disabled:opacity-50"
              >
                {isRestoring ? t('Restoring purchases...') : t('Restore Purchases')}
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  openManageSubscriptions();
                }}
                className="hover:text-slate-800 dark:hover:text-slate-200 font-bold underline cursor-pointer"
              >
                {t('Manage Subscriptions')}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setLegalModalTab('terms');
                }}
                className="hover:text-slate-800 dark:hover:text-slate-200 font-bold underline cursor-pointer"
              >
                {t('Terms of Service (EULA)')}
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setLegalModalTab('privacy');
                }}
                className="hover:text-slate-800 dark:hover:text-slate-200 font-bold underline cursor-pointer"
              >
                {t('Privacy Policy')}
              </button>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center leading-tight">
            {t('Payment will be charged to your Apple ID or Google Play account at confirmation of purchase. Subscription automatically renews unless auto-renew is turned off at least 24 hours before the end of the current period. You can manage and cancel your subscriptions in your device account settings anytime.')}
          </p>
        </div>
      </div>

      {legalModalTab && (
        <LegalModal
          isOpen={Boolean(legalModalTab)}
          onClose={() => setLegalModalTab(null)}
          initialTab={legalModalTab}
        />
      )}
    </div>
  );
};
