import { useState, useEffect, useCallback, useRef } from 'react';
import { SubscriptionInfo, SubscriptionTier, BillingCycle } from '../types';
import {
  loadSecureSubscription,
  saveSecureSubscription,
  signSubscriptionEntitlement,
  getDefaultBasicSubscription,
  getForeverPremiumDemoSubscription,
  getPermanentPremiumSubscription,
  subscribeToCloudSubscription,
  executePurchase,
  restoreStorePurchases,
  validateSubscriptionLifecycle,
  SUBSCRIPTION_PRICES,
  DEFAULT_TRIAL_DAYS,
  verifyEntitlementSignature,
  isPremiumSubscription,
  BEE_PRODUCT_MONTHLY,
  BEE_PRODUCT_ANNUAL,
} from '../services/subscriptionService';
import { getStoredFamilyAccount } from '../services/authService';
import { configureRevenueCat } from '../services/revenueCatService';

export function useSubscriptionState() {
  const [subscription, setSubscription] = useState<SubscriptionInfo>(() => {
    // Synchronous initial check with signature validation
    if (typeof localStorage !== 'undefined') {
      try {
        const storedAccount = getStoredFamilyAccount();
        if (storedAccount?.email === 'demo@beeyou.app' || storedAccount?.familyCode === 'BEE-DEMO') {
          return getForeverPremiumDemoSubscription();
        }
        const saved = localStorage.getItem('beeyou_subscription');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            // Anti-tamper verification on initial synchronous load
            if (parsed.tier === 'premium' || parsed.status === 'active' || parsed.status === 'trial') {
              if (verifyEntitlementSignature(parsed as SubscriptionInfo) && isPremiumSubscription(parsed as SubscriptionInfo)) {
                return validateSubscriptionLifecycle(parsed as SubscriptionInfo);
              }
              // Signature mismatch or expired! Tampering detected. Return Basic.
              console.warn('[Security] Entitlement invalid on initial load. Defaulting to Basic.');
              return getDefaultBasicSubscription();
            }
            return validateSubscriptionLifecycle(parsed as SubscriptionInfo);
          }
        }
      } catch (e) {
        console.error('Failed to parse initial beeyou_subscription:', e);
      }
    }
    return getDefaultBasicSubscription();
  });

  const [showPaywallModal, setShowPaywallModal] = useState<boolean>(false);
  const [showParentalGateForPaywall, setShowParentalGateForPaywall] = useState<boolean>(false);
  const [paywallTriggerReason, setPaywallTriggerReason] = useState<string>(
    'Unlock all BeeYou Premium features'
  );
  const [isRestoring, setIsRestoring] = useState<boolean>(false);
  const [isPurchasing, setIsPurchasing] = useState<boolean>(false);
  const purchasingInFlightRef = useRef(false);

  // Identify the RevenueCat customer by Firebase UID. Must happen before any
  // purchase so the webhook can resolve the family later. No-op off-device.
  useEffect(() => {
    const identify = () => {
      const account = getStoredFamilyAccount();
      if (account?.id) {
        configureRevenueCat(account.id).catch(() => {});
      }
    };
    identify();
    window.addEventListener('beeyou_family_account_changed', identify);
    return () => window.removeEventListener('beeyou_family_account_changed', identify);
  }, []);

  // Asynchronous load and validation from secure sandboxed storage on mount
  useEffect(() => {
    let isMounted = true;
    loadSecureSubscription().then((verified) => {
      if (isMounted) {
        setSubscription(verified);
      }
    });

    // Real-time Cloud Database Entitlement Sync (Industry Standard)
    const fam = getStoredFamilyAccount();
    let unsubCloud: (() => void) | null = null;

    const bindCloudListener = (familyCode?: string) => {
      if (unsubCloud) {
        unsubCloud();
        unsubCloud = null;
      }
      if (familyCode) {
        unsubCloud = subscribeToCloudSubscription(familyCode, (cloudSub) => {
          if (isMounted) {
            if (isPremiumSubscription(cloudSub)) {
              setSubscription(cloudSub);
            } else {
              setSubscription(getDefaultBasicSubscription());
            }
          }
        });
      }
    };

    if (fam?.familyCode) {
      bindCloudListener(fam.familyCode);
    }

    // Check lifecycle on focus/resume (e.g. app returning from background)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadSecureSubscription().then((verified) => {
          if (isMounted) {
            setSubscription(verified);
          }
        });
      }
    };

    // Re-check when subscription or family account is updated
    const handleSubscriptionRefresh = () => {
      const storedAccount = getStoredFamilyAccount();
      if (storedAccount?.email === 'demo@beeyou.app' || storedAccount?.familyCode === 'BEE-DEMO') {
        if (isMounted) setSubscription(getForeverPremiumDemoSubscription());
        return;
      }
      loadSecureSubscription().then((verified) => {
        if (isMounted) {
          setSubscription(verified);
        }
      });
    };

    const handleAccountChanged = () => {
      // Critical: Immediately discard previous account's Premium state
      if (isMounted) {
        setSubscription(getDefaultBasicSubscription());
      }
      const newFam = getStoredFamilyAccount();
      if (newFam?.email === 'demo@beeyou.app' || newFam?.familyCode === 'BEE-DEMO') {
        if (isMounted) setSubscription(getForeverPremiumDemoSubscription());
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.removeItem('beeyou_reopen_paywall_after_auth');
            sessionStorage.removeItem('beeyou_paywall_selected_cycle');
          }
        } catch {}
        return;
      }
      bindCloudListener(newFam?.familyCode);
      loadSecureSubscription().then((verified) => {
        if (isMounted) {
          setSubscription(verified);
          try {
            if (typeof sessionStorage !== 'undefined' && newFam?.familyCode) {
              const pendingTs = sessionStorage.getItem('beeyou_reopen_paywall_after_auth');
              if (pendingTs) {
                sessionStorage.removeItem('beeyou_reopen_paywall_after_auth');
                const isRecent = Date.now() - Number(pendingTs) < 5 * 60 * 1000;
                if (isRecent && !isPremiumSubscription(verified)) {
                  setShowPaywallModal(true);
                } else {
                  sessionStorage.removeItem('beeyou_paywall_selected_cycle');
                }
              }
            }
          } catch {}
        }
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beeyou_subscription_updated', handleSubscriptionRefresh);
    window.addEventListener('beeyou_family_account_changed', handleAccountChanged);
    return () => {
      isMounted = false;
      if (unsubCloud) unsubCloud();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beeyou_subscription_updated', handleSubscriptionRefresh);
      window.removeEventListener('beeyou_family_account_changed', handleAccountChanged);
    };
  }, []);

  // Save changes to signed storage
  const updateAndSaveSubscription = useCallback(async (newSub: SubscriptionInfo) => {
    // Prohibit elevating access using a locally constructed entitlement
    if (newSub.tier === 'premium') {
      if (!isPremiumSubscription(newSub)) {
        console.warn('[Security] Refusing to elevate to Premium from local update.');
        const basic = getDefaultBasicSubscription();
        setSubscription(basic);
        await saveSecureSubscription(basic);
        return;
      }
    }
    const signed = signSubscriptionEntitlement(newSub);
    setSubscription(signed);
    await saveSecureSubscription(signed);
  }, []);

  const activateForeverDemo = useCallback(async () => {
    const fam = getStoredFamilyAccount();
    if (fam?.email === 'demo@beeyou.app' || fam?.familyCode === 'BEE-DEMO') {
      const demoSub = getForeverPremiumDemoSubscription();
      setSubscription(demoSub);
      try {
        localStorage.setItem('beeyou_subscription', JSON.stringify(demoSub));
        await saveSecureSubscription(demoSub);
        window.dispatchEvent(new Event('beeyou_subscription_updated'));
      } catch {}
    }
    setShowPaywallModal(false);
  }, []);

  // Entitlement verification helper:
  // Must be premium tier or active trial, non-expired status, AND have a valid cryptographic signature
  const isPremium = Boolean(isPremiumSubscription(subscription));

  const triggerUpgrade = (reason?: string) => {
    if (reason) setPaywallTriggerReason(reason);
    setShowPaywallModal(true);
  };

  const startFreeTrial = async (
    cycle?: BillingCycle,
    simulateScenario?: 'success' | 'payment_declined' | 'user_cancelled' | 'network_interrupted' | 'parental_approval_pending'
  ): Promise<{ success: boolean; subscription: SubscriptionInfo; error?: string; errorCode?: string }> => {
    const chosenCycle = cycle || subscription.billingCycle || 'monthly';
    return await purchaseSubscription(chosenCycle, simulateScenario);
  };

  const activateSubscription = async (
    cycle?: BillingCycle,
    simulateScenario?: 'success' | 'payment_declined' | 'user_cancelled' | 'network_interrupted' | 'parental_approval_pending'
  ): Promise<{ success: boolean; subscription: SubscriptionInfo; error?: string; errorCode?: string }> => {
    const chosenCycle = cycle || subscription.billingCycle || 'monthly';
    return await purchaseSubscription(chosenCycle, simulateScenario);
  };

  const cancelSubscription = () => {
    // If user has an active paid billing period, preserve Pro until period end
    if (subscription.status === 'active' && subscription.expiresAt && new Date(subscription.expiresAt).getTime() > Date.now()) {
      const cancelledSub: SubscriptionInfo = {
        ...subscription,
        status: 'cancelled',
        autoRenew: false,
        cancellationReason: 'Cancelled by user. Access continues until end of billing period.',
      };
      updateAndSaveSubscription(cancelledSub);
      return;
    }

    // Otherwise, downgrade immediately to basic
    const downgraded = getDefaultBasicSubscription();
    downgraded.cancellationReason = 'Subscription cancelled.';
    updateAndSaveSubscription(downgraded);
  };

  const restorePurchases = async (): Promise<{ success: boolean; restored: boolean; message: string }> => {
    setIsRestoring(true);
    try {
      const result = await restoreStorePurchases();
      if (result.success && result.subscription) {
        setSubscription(result.subscription);
      }
      return result;
    } finally {
      setIsRestoring(false);
    }
  };

  const purchaseSubscription = async (
    cycle: BillingCycle,
    simulateScenario?: 'success' | 'payment_declined' | 'user_cancelled' | 'network_interrupted' | 'parental_approval_pending'
  ): Promise<{ success: boolean; subscription: SubscriptionInfo; error?: string; errorCode?: string }> => {
    if (purchasingInFlightRef.current || isPurchasing) {
      return {
        success: false,
        subscription,
        error: 'Purchase in progress. Please wait.',
        errorCode: 'CONCURRENT_REQUEST',
      };
    }
    purchasingInFlightRef.current = true;
    setIsPurchasing(true);
    try {
      const res = await executePurchase(cycle, simulateScenario);
      if (res.success && res.subscription) {
        setSubscription(res.subscription);
        setShowPaywallModal(false);
      }
      return res;
    } finally {
      purchasingInFlightRef.current = false;
      setIsPurchasing(false);
    }
  };

  const setBillingCycle = (cycle: BillingCycle) => {
    const updated: SubscriptionInfo = {
      ...subscription,
      billingCycle: cycle,
    };
    updateAndSaveSubscription(updated);
  };

  const setSubscriptionTier = (tier: SubscriptionTier) => {
    if (tier === 'premium') {
      triggerUpgrade('Unlock BeeYou Premium');
    } else {
      try {
        localStorage.removeItem('beeyou_free_trial_activated');
      } catch {}
      const basicSub = getDefaultBasicSubscription();
      updateAndSaveSubscription(basicSub);
    }
  };

  const getTrialDaysRemaining = (): number => {
    if (subscription.status !== 'trial' || !subscription.trialEndDate) return 0;
    const diff = new Date(subscription.trialEndDate).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  return {
    subscription,
    isPremium,
    isRestoring,
    isPurchasing,
    showPaywallModal,
    setShowPaywallModal,
    showParentalGateForPaywall,
    setShowParentalGateForPaywall,
    paywallTriggerReason,
    triggerUpgrade,
    startFreeTrial,
    activateSubscription,
    cancelSubscription,
    restorePurchases,
    purchaseSubscription,
    setBillingCycle,
    setSubscriptionTier,
    getTrialDaysRemaining,
    activateForeverDemo,
  };
}
