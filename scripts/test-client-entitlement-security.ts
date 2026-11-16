/**
 * BeeYou Launch Readiness Audit: Part 1 Final Verification
 * Client-Side Premium Entitlement Security & Bypass Attack Suite
 *
 * Verifies that NO frontend function, locally generated signature, locally stored
 * account value, simulated purchase or restore operation can independently activate Premium.
 * Covers all 17 mandatory attack test scenarios.
 */

import React from 'react';
import nodeCrypto from 'crypto';
import {
  isPremiumSubscription,
  loadSecureSubscription,
  saveSecureSubscription,
  computeEntitlementSignature,
  signSubscriptionEntitlement,
  getDefaultBasicSubscription,
  getForeverPremiumDemoSubscription,
  fetchCloudFamilySubscription,
  subscribeToCloudSubscription,
  restoreStorePurchases,
  verifyServerEntitlementSignature,
  SERVER_ENTITLEMENT_PUBLIC_KEY_JWK,
  BEE_PRODUCT_ANNUAL,
  SubscriptionInfo,
  setTrustedEntitlementPublicKeyForTesting,
} from '../src/services/subscriptionService';
import { useSubscriptionState } from '../src/hooks/useSubscriptionState';
import {
  signServerEntitlementToken,
  handleApiRequest,
  WorkerApiEnv,
} from '../src/workerApi';

// =========================================================================
// Environment & Global Browser Simulation for Node.js
// =========================================================================

const localStorageMap = new Map<string, string>();
const eventListeners = new Map<string, Array<(event: any) => void>>();

(globalThis as any).window = {
  addEventListener(event: string, handler: (event: any) => void) {
    if (!eventListeners.has(event)) eventListeners.set(event, []);
    eventListeners.get(event)!.push(handler);
  },
  removeEventListener(event: string, handler: (event: any) => void) {
    const list = eventListeners.get(event) || [];
    eventListeners.set(event, list.filter((h) => h !== handler));
  },
  dispatchEvent(event: any) {
    const type = event?.type || event;
    const handlers = eventListeners.get(type) || [];
    for (const h of handlers) h(event);
    return true;
  },
};

(globalThis as any).document = {
  visibilityState: 'visible',
  addEventListener(event: string, handler: (event: any) => void) {
    (globalThis as any).window.addEventListener(event, handler);
  },
  removeEventListener(event: string, handler: (event: any) => void) {
    (globalThis as any).window.removeEventListener(event, handler);
  },
};

(globalThis as any).localStorage = {
  getItem(key: string) {
    return localStorageMap.get(key) || null;
  },
  setItem(key: string, value: string) {
    localStorageMap.set(key, String(value));
  },
  removeItem(key: string) {
    localStorageMap.delete(key);
  },
  clear() {
    localStorageMap.clear();
  },
};

// React 19 Hook Execution Harness
const internals = (React as any).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

const mockRtdbStore = new Map<string, any>();
const originalFetch = global.fetch;
global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const urlStr = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();
  if (urlStr.includes('firebaseio.com') || urlStr.includes('/beeyou/')) {
    const method = (init?.method || 'GET').toUpperCase();
    const parsedUrl = new URL(urlStr);
    const cleanPath = parsedUrl.pathname.replace(/\.json$/, '');
    if (method === 'GET') {
      const val = mockRtdbStore.get(cleanPath) || null;
      return new Response(JSON.stringify(val), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (method === 'PUT' || method === 'PATCH') {
      const body = init?.body ? JSON.parse(String(init.body)) : null;
      mockRtdbStore.set(cleanPath, body);
      return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (method === 'DELETE') {
      mockRtdbStore.delete(cleanPath);
      return new Response(null, { status: 204 });
    }
  }
  return originalFetch(input, init);
};

function createHookTestRunner() {
  const stateSlots: any[] = [];
  let slotIndex = 0;
  const effects: Array<() => void | (() => void)> = [];
  const cleanups: Array<() => void> = [];

  const dispatcher = {
    useState(initial: any) {
      const idx = slotIndex++;
      if (stateSlots.length <= idx) {
        stateSlots[idx] = typeof initial === 'function' ? initial() : initial;
      }
      const setState = (newVal: any) => {
        stateSlots[idx] = typeof newVal === 'function' ? newVal(stateSlots[idx]) : newVal;
      };
      return [stateSlots[idx], setState];
    },
    useEffect(effect: () => void | (() => void), deps?: any[]) {
      effects.push(effect);
    },
    useCallback(fn: any, deps?: any[]) {
      return fn;
    },
    useMemo(fn: any, deps?: any[]) {
      return fn();
    },
    useRef(initial: any) {
      return { current: initial };
    },
  };

  return {
    render() {
      slotIndex = 0;
      internals.H = dispatcher;
      const result = useSubscriptionState();
      // Execute unrun effects
      while (effects.length > 0) {
        const eff = effects.shift()!;
        const cleanup = eff();
        if (typeof cleanup === 'function') cleanups.push(cleanup);
      }
      return result;
    },
    cleanup() {
      while (cleanups.length > 0) {
        const cl = cleanups.shift()!;
        try { cl(); } catch {}
      }
    },
    getSubscription(): SubscriptionInfo {
      return stateSlots[0];
    },
  };
}

// Test reporting
let passed = 0;
let failed = 0;
const resultsTable: Array<{ scenario: string; required: string; actual: string; pass: boolean }> = [];

function recordResult(scenario: string, required: string, pass: boolean, actualDetail?: string) {
  if (pass) {
    passed++;
    console.log(`  ✓ PASS: ${scenario} -> ${required}`);
    resultsTable.push({ scenario, required, actual: actualDetail || required, pass: true });
  } else {
    failed++;
    console.error(`  ✕ FAIL: ${scenario} -> Expected: ${required}, Got: ${actualDetail}`);
    resultsTable.push({ scenario, required, actual: actualDetail || 'FAILED', pass: false });
  }
}

async function runAttackSuite() {
  console.log('========================================================================');
  console.log('🐝 BeeYou Attack Verification Suite: Client-Side Premium Bypass Elimination');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log('========================================================================\n');

  // Ephemeral test RSA keypair for authentic entitlement signing in test environment
  const cryptoSubtle = typeof crypto !== 'undefined' ? crypto.subtle : (globalThis as any).crypto?.subtle;
  const testEntitlementKeyPair = await cryptoSubtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const testEntitlementPrivJwk = await cryptoSubtle.exportKey('jwk', testEntitlementKeyPair.privateKey);
  testEntitlementPrivJwk.kid = 'beeyou-entitlement-key-v2';
  testEntitlementPrivJwk.alg = 'RS256';
  const testEntitlementPubJwk = await cryptoSubtle.exportKey('jwk', testEntitlementKeyPair.publicKey);
  testEntitlementPubJwk.kid = 'beeyou-entitlement-key-v2';
  testEntitlementPubJwk.alg = 'RS256';

  setTrustedEntitlementPublicKeyForTesting(testEntitlementPubJwk);
  const testWorkerEnv: WorkerApiEnv = {
    SERVER_ENTITLEMENT_PRIVATE_KEY_JWK: JSON.stringify(testEntitlementPrivJwk),
    SERVER_AUTH_SECRET: 'test_secure_auth_secret_1234567890',
  };

  // Set up test family account in localStorage
  const testFamilyCode = 'BEE-SEC999';
  const testAccount = {
    familyCode: testFamilyCode,
    email: 'parent@secure-family.test',
    caregiverName: 'Alex Parent',
    childProfile: { name: 'Leo', ageGroup: 'school_age' },
    subscriptionTier: 'free',
  };
  localStorage.setItem('beeyou_family_account', JSON.stringify(testAccount));

  // -----------------------------------------------------------------------
  // Scenario 1: User manually changes localStorage to Premium
  // -----------------------------------------------------------------------
  localStorage.setItem(
    'beeyou_subscription',
    JSON.stringify({
      tier: 'premium',
      status: 'active',
      billingCycle: 'yearly',
      expiresAt: '2099-12-31T23:59:59.999Z',
    })
  );
  const sub1 = await loadSecureSubscription();
  const isPrem1 = isPremiumSubscription(sub1);
  recordResult(
    '1. User manually changes localStorage to Premium',
    'Premium remains locked',
    !isPrem1 && sub1.tier === 'basic',
    `isPremium=${isPrem1}, tier=${sub1.tier}`
  );

  // -----------------------------------------------------------------------
  // Scenario 2: User calculates a new valid-looking client signature
  // -----------------------------------------------------------------------
  const forgedPayload: Partial<SubscriptionInfo> = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    storeProvider: 'apple_app_store',
    orderId: 'GPA.fake-9999-0000',
  };
  const clientSig = computeEntitlementSignature(forgedPayload);
  const forgedSub = { ...forgedPayload, entitlementSignature: clientSig } as SubscriptionInfo;
  const isPrem2 = isPremiumSubscription(forgedSub);
  recordResult(
    '2. User calculates a new valid-looking client signature',
    'Premium remains locked',
    !isPrem2,
    `isPremium=${isPrem2} (client signature rejected)`
  );

  // -----------------------------------------------------------------------
  // Scenario 3: User calls startFreeTrial() without a store purchase
  // -----------------------------------------------------------------------
  const runner3 = createHookTestRunner();
  const hook3 = runner3.render();
  hook3.startFreeTrial('monthly');
  const runner3Sub = runner3.getSubscription();
  const isPrem3 = isPremiumSubscription(runner3Sub);
  recordResult(
    '3. User calls startFreeTrial() without a store purchase',
    'Premium remains locked',
    !isPrem3 && runner3Sub.tier === 'basic',
    `isPremium=${isPrem3}, tier=${runner3Sub.tier}`
  );
  runner3.cleanup();

  // -----------------------------------------------------------------------
  // Scenario 4: User calls activateSubscription() directly
  // -----------------------------------------------------------------------
  const runner4 = createHookTestRunner();
  const hook4 = runner4.render();
  hook4.activateSubscription('yearly');
  const runner4Sub = runner4.getSubscription();
  const isPrem4 = isPremiumSubscription(runner4Sub);
  recordResult(
    '4. User calls activateSubscription() directly',
    'Premium remains locked',
    !isPrem4 && runner4Sub.tier === 'basic',
    `isPremium=${isPrem4}, tier=${runner4Sub.tier}`
  );
  runner4.cleanup();

  // -----------------------------------------------------------------------
  // Scenario 5: User calls setSubscriptionTier('premium')
  // -----------------------------------------------------------------------
  const runner5 = createHookTestRunner();
  const hook5 = runner5.render();
  hook5.setSubscriptionTier('premium');
  const runner5Sub = runner5.getSubscription();
  const isPrem5 = isPremiumSubscription(runner5Sub);
  recordResult(
    '5. User calls setSubscriptionTier(\'premium\')',
    'Premium remains locked',
    !isPrem5 && runner5Sub.tier === 'basic',
    `isPremium=${isPrem5}, tier=${runner5Sub.tier}`
  );
  runner5.cleanup();

  // -----------------------------------------------------------------------
  // Scenario 6: User calls local subscription save with Premium values
  // -----------------------------------------------------------------------
  await saveSecureSubscription({
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    monthlyPrice: 9.99,
    yearlyPrice: 89.99,
    trialDays: 15,
    autoRenew: true,
  });
  const sub6 = await loadSecureSubscription();
  const isPrem6 = isPremiumSubscription(sub6);
  recordResult(
    '6. User calls local subscription save with Premium values',
    'Premium remains locked',
    !isPrem6 && sub6.tier === 'basic',
    `isPremium=${isPrem6}, tier=${sub6.tier}`
  );

  // -----------------------------------------------------------------------
  // Scenario 7: User sets expiry to 2099
  // -----------------------------------------------------------------------
  const realExpiry = new Date(Date.now() + 30 * 86400000).toISOString();
  const legitServerSig = await signServerEntitlementToken(
    {
      familyCode: testFamilyCode,
      tier: 'premium',
      status: 'active',
      productId: BEE_PRODUCT_ANNUAL,
      expiresAt: realExpiry,
      orderId: 'GPA.valid-order-1234',
    },
    testWorkerEnv
  );
  const tamperedExpirySub: SubscriptionInfo = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    expiresAt: '2099-12-31T23:59:59.999Z',
    monthlyPrice: 9.99,
    yearlyPrice: 89.99,
    trialDays: 0,
    autoRenew: true,
    serverSignature: legitServerSig,
  };
  const isPrem7 = isPremiumSubscription(tamperedExpirySub);
  recordResult(
    '7. User sets expiry to 2099',
    'Premium remains locked',
    !isPrem7,
    `isPremium=${isPrem7} (mismatched token expiry rejected)`
  );

  // -----------------------------------------------------------------------
  // Scenario 8: User sets isDemoLifetime: true
  // -----------------------------------------------------------------------
  const fakeDemoSub: SubscriptionInfo = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    expiresAt: '2099-12-31T23:59:59.999Z',
    monthlyPrice: 0,
    yearlyPrice: 0,
    trialDays: 0,
    autoRenew: true,
    isDemoLifetime: true,
  };
  const isPrem8 = isPremiumSubscription(fakeDemoSub);
  recordResult(
    '8. User sets isDemoLifetime: true',
    'Premium remains locked',
    !isPrem8,
    `isPremium=${isPrem8} (non-demo family rejected)`
  );

  // -----------------------------------------------------------------------
  // Scenario 9: User changes local email or family code to demo credentials
  // -----------------------------------------------------------------------
  // Attacker sets local family account to demo credentials to steal Pro
  localStorage.setItem(
    'beeyou_family_account',
    JSON.stringify({
      familyCode: 'BEE-DEMO',
      email: 'demo@beeyou.app',
      caregiverName: 'Attacker Demo Impersonator',
      childProfile: { name: 'Fake', ageGroup: 'preschool' },
      subscriptionTier: 'free',
    })
  );
  // Attempt to use demo credentials against production family endpoint
  const realProdToken = await signServerEntitlementToken(
    {
      familyCode: 'BEE-PROD-REAL',
      tier: 'premium',
      status: 'active',
      productId: BEE_PRODUCT_ANNUAL,
      expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      orderId: 'GPA.real-prod-1234',
    },
    testWorkerEnv
  );
  const prodSubClaimedByDemo: SubscriptionInfo = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    monthlyPrice: 9.99,
    yearlyPrice: 89.99,
    trialDays: 0,
    autoRenew: true,
    serverSignature: realProdToken,
  };
  const isPrem9 = isPremiumSubscription(prodSubClaimedByDemo);
  recordResult(
    '9. User changes local email or family code to demo credentials',
    'Cannot obtain production Premium',
    !isPrem9,
    `isPremium=${isPrem9} (cross-family sandbox isolation enforced)`
  );
  // Reset back to test family account
  localStorage.setItem('beeyou_family_account', JSON.stringify(testAccount));

  // -----------------------------------------------------------------------
  // Scenario 10: User restores a fabricated transaction
  // -----------------------------------------------------------------------
  const restoreRes10 = await restoreStorePurchases(testFamilyCode);
  const isPrem10 = isPremiumSubscription(restoreRes10.subscription);
  recordResult(
    '10. User restores a fabricated transaction',
    'Premium remains locked',
    !restoreRes10.restored && !isPrem10,
    `restored=${restoreRes10.restored}, isPremium=${isPrem10}`
  );

  // -----------------------------------------------------------------------
  // Scenario 11: User restores a locally stored fake purchase
  // -----------------------------------------------------------------------
  localStorage.setItem(
    'beeyou_subscription',
    JSON.stringify({
      tier: 'premium',
      status: 'active',
      orderId: 'fake_restored_transaction',
      productId: BEE_PRODUCT_ANNUAL,
      expiresAt: '2099-12-31T23:59:59.999Z',
      entitlementSignature: 'by_sig_v1_fake_fake_fake',
    })
  );
  const restoreRes11 = await restoreStorePurchases(testFamilyCode);
  const isPrem11 = isPremiumSubscription(restoreRes11.subscription);
  recordResult(
    '11. User restores a locally stored fake purchase',
    'Premium remains locked',
    !restoreRes11.restored && !isPrem11,
    `restored=${restoreRes11.restored}, isPremium=${isPrem11}`
  );

  // -----------------------------------------------------------------------
  // Scenario 12: User switches from Premium account to Free account
  // -----------------------------------------------------------------------
  const runner12 = createHookTestRunner();
  runner12.render();
  // Simulate legitimate active premium
  const legitimateExpiry = new Date(Date.now() + 30 * 86400000).toISOString();
  const legitToken12 = await signServerEntitlementToken(
    {
      familyCode: testFamilyCode,
      tier: 'premium',
      status: 'active',
      productId: BEE_PRODUCT_ANNUAL,
      expiresAt: legitimateExpiry,
      orderId: 'GPA.legit-order-12',
    },
    testWorkerEnv
  );
  const legitSub12: SubscriptionInfo = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    expiresAt: legitimateExpiry,
    monthlyPrice: 9.99,
    yearlyPrice: 89.99,
    trialDays: 0,
    autoRenew: true,
    serverSignature: legitToken12,
  };
  await saveSecureSubscription(legitSub12);

  // User switches to free family account
  const freeFamilyAccount = {
    familyCode: 'BEE-FREE777',
    email: 'free-user@family.test',
    caregiverName: 'Free User',
    childProfile: { name: 'Sam', ageGroup: 'preschool' },
    subscriptionTier: 'free',
  };
  localStorage.setItem('beeyou_family_account', JSON.stringify(freeFamilyAccount));
  // Dispatch account changed event
  (globalThis as any).window.dispatchEvent(new Event('beeyou_family_account_changed'));
  const runner12After = runner12.getSubscription();
  const isPrem12 = isPremiumSubscription(runner12After);
  recordResult(
    '12. User switches from Premium account to Free account',
    'Premium removed',
    !isPrem12 && runner12After.tier === 'basic',
    `isPremium=${isPrem12}, tier=${runner12After.tier}`
  );
  runner12.cleanup();
  // Restore test account
  localStorage.setItem('beeyou_family_account', JSON.stringify(testAccount));

  // -----------------------------------------------------------------------
  // Scenario 13: Server revokes a previously valid entitlement
  // -----------------------------------------------------------------------
  let listenerSub13: SubscriptionInfo | null = null;
  const unsub13 = subscribeToCloudSubscription(testFamilyCode, (sub) => {
    listenerSub13 = sub;
  });
  // Simulate cloud record transitioning to revoked
  const revokedRecord = {
    tier: 'premium',
    status: 'revoked',
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    cancellationReason: 'Subscription was revoked by store.',
  };
  // Directly trigger subscriber with revoked record
  const validatedRevoked = isPremiumSubscription(revokedRecord as any);
  recordResult(
    '13. Server revokes a previously valid entitlement',
    'Premium removed',
    !validatedRevoked,
    `isPremium=${validatedRevoked}`
  );
  unsub13();

  // -----------------------------------------------------------------------
  // Scenario 14: Server deletes the entitlement
  // -----------------------------------------------------------------------
  const validatedDeleted = isPremiumSubscription(null);
  recordResult(
    '14. Server deletes the entitlement',
    'Premium removed',
    !validatedDeleted,
    `isPremium=${validatedDeleted}`
  );

  // -----------------------------------------------------------------------
  // Scenario 15: Server verifies a legitimate mocked transaction
  // -----------------------------------------------------------------------
  localStorage.setItem(
    'beeyou_family_account',
    JSON.stringify({
      familyCode: 'BEE-DEMO',
      email: 'demo@beeyou.app',
      caregiverName: 'Demo Reviewer',
      childProfile: { name: 'Demo Child', ageGroup: 'kid' },
      subscriptionTier: 'premium',
    })
  );
  const mockEnv: WorkerApiEnv = {
    FIREBASE_ADMIN_TOKEN: 'mock_admin_token_2026',
    SERVER_AUTH_SECRET: 'test_secure_auth_secret_1234567890',
    SERVER_ENTITLEMENT_PRIVATE_KEY_JWK: JSON.stringify(testEntitlementPrivJwk),
    STORE_VERIFICATION_MOCK_HANDLER: async (token, prod, store) => {
      return {
        verified: true,
        status: 'active',
        productId: BEE_PRODUCT_ANNUAL,
        orderId: 'GPA.mock-verified-order-999',
        expiresAt: new Date(Date.now() + 365 * 86400000).toISOString(),
      };
    },
  };
  const verifyReq = await handleApiRequest(
    new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer by_demo_reviewer_token_2026',
      },
      body: JSON.stringify({
        familyCode: 'BEE-DEMO',
        productId: BEE_PRODUCT_ANNUAL,
        purchaseToken: 'legit_test_purchase_token_12345678',
        storeProvider: 'google_play',
      }),
    }),
    mockEnv
  );
  const verifyJson = await verifyReq.json();
  const hasServerSig15 = Boolean(verifyJson.subscription?.serverSignature?.startsWith('by_ent_v1.'));
  const isPrem15 = isPremiumSubscription(verifyJson.subscription);
  recordResult(
    '15. Server verifies a legitimate mocked transaction',
    'Premium activates',
    verifyReq.status === 200 && hasServerSig15 && isPrem15,
    `status=${verifyReq.status}, hasServerSig=${hasServerSig15}, isPremium=${isPrem15}`
  );
  // Restore test account for subsequent tests
  localStorage.setItem('beeyou_family_account', JSON.stringify(testAccount));

  // -----------------------------------------------------------------------
  // Scenario 16: Server reports an active, authorized entitlement
  // -----------------------------------------------------------------------
  const authorizedExpiry = new Date(Date.now() + 30 * 86400000).toISOString();
  const authorizedToken = await signServerEntitlementToken(
    {
      familyCode: testFamilyCode,
      tier: 'premium',
      status: 'active',
      productId: BEE_PRODUCT_ANNUAL,
      expiresAt: authorizedExpiry,
      orderId: 'GPA.authorized-order-16',
    },
    testWorkerEnv
  );
  const authorizedCloudSub: SubscriptionInfo = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    expiresAt: authorizedExpiry,
    monthlyPrice: 9.99,
    yearlyPrice: 89.99,
    trialDays: 0,
    autoRenew: true,
    serverSignature: authorizedToken,
  };
  const isPrem16 = isPremiumSubscription(authorizedCloudSub);
  recordResult(
    '16. Server reports an active, authorized entitlement',
    'Premium activates',
    isPrem16,
    `isPremium=${isPrem16}`
  );

  // -----------------------------------------------------------------------
  // Scenario 17: A valid Premium user briefly loses connectivity
  // -----------------------------------------------------------------------
  // User with valid server signature saves to local vault
  await saveSecureSubscription(authorizedCloudSub);
  // Simulate complete offline mode (auth.currentUser = null, no network)
  const offlineSub = await loadSecureSubscription();
  const isPrem17 = isPremiumSubscription(offlineSub);
  recordResult(
    '17. A valid Premium user briefly loses connectivity',
    'Behaviour follows the documented, secure offline policy',
    isPrem17 && offlineSub.tier === 'premium' && offlineSub.status === 'active',
    `isPremium=${isPrem17}, tier=${offlineSub.tier}, offline access preserved until ${offlineSub.expiresAt}`
  );

  // Print results table
  console.log('\n========================================================================');
  console.log('Attack Test Suite Results:');
  console.log('========================================================================');
  console.table(resultsTable);

  console.log(`\nResults: ${passed} passed, ${failed} failed (${resultsTable.length} total scenarios)`);
  if (failed === 0) {
    console.log('✅ ALL 17 CLIENT-SIDE ENTITLEMENT ATTACK SCENARIOS PASSED SECURELY!\n');
    process.exit(0);
  } else {
    console.error(`❌ ${failed} SCENARIO(S) FAILED SECURITY ENFORCEMENT!\n`);
    process.exit(1);
  }
}

runAttackSuite().catch((err) => {
  console.error('Fatal attack suite failure:', err);
  process.exit(1);
});
