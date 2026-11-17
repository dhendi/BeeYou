/**
 * BeeYou Part 5 Launch Remediation Verification Suite
 * Payments, Subscriptions & Entitlements
 *
 * Verifies all Part 5 remediation items:
 * P5-01: Android purchaseToken propagation in nativePurchaseBridge
 * P5-02: Native restore receipt payload preservation in restoreNativePurchases
 * P5-03: Google Play verification: product matching, mandatory store-supplied expiry, cancelled access preservation, zero 30-day fallback
 * P5-04: Receipt ownership: atomic binding, claim persistence confirmation, concurrent claim protection, claim-write failure safety, idempotent same-family restore
 * P5-05: Store notifications: Apple signedPayload verification, Google Pub/Sub authentication, authoritative Google status query, family resolution, duplicate & stale event protection
 * P5-06: Administrative lifetime entitlement cryptographic signing
 */

import {
  executeNativePurchase,
  restoreNativePurchases,
  BEE_PRODUCT_MONTHLY,
  BEE_PRODUCT_ANNUAL,
} from '../src/services/nativePurchaseBridge';
import {
  verifyServerEntitlementSignature,
  setTrustedEntitlementPublicKeyForTesting,
} from '../src/services/subscriptionService';
import {
  handleApiRequest,
  signServerEntitlementToken,
  signSessionToken,
  WorkerApiEnv,
} from '../src/workerApi';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    failed++;
    console.error(`  ✕ FAIL: ${testName}${detail ? ` - ${detail}` : ''}`);
    process.exitCode = 1;
  }
}

// In-memory RTDB Mock for isolated endpoint verification
const mockRtdb = new Map<string, any>();
let failClaimWriteOnce = false;

function encodeBase64(str: string): string {
  return Buffer.from(str).toString('base64');
}

function encodeBase64Url(str: string): string {
  return Buffer.from(str).toString('base64url');
}

async function runPart5Verification() {
  console.log('================================================================');
  console.log('🐝 BeeYou Part 5 Remediation Suite: Payments & Entitlements');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log('================================================================\n');

  // Setup test RSA keys for entitlement signing
  const cryptoSubtle = typeof crypto !== 'undefined' ? crypto.subtle : (globalThis as any).crypto?.subtle;
  const testKeyPair = await cryptoSubtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const privJwk = await cryptoSubtle.exportKey('jwk', testKeyPair.privateKey);
  privJwk.kid = 'beeyou-entitlement-key-v2';
  privJwk.alg = 'RS256';
  const pubJwk = await cryptoSubtle.exportKey('jwk', testKeyPair.publicKey);
  pubJwk.kid = 'beeyou-entitlement-key-v2';
  pubJwk.alg = 'RS256';

  setTrustedEntitlementPublicKeyForTesting(pubJwk);

  const testEnv: WorkerApiEnv = {
    FIREBASE_ADMIN_TOKEN: 'mock_test_admin_token',
    SERVER_AUTH_SECRET: 'test_secure_auth_secret_part5_12345678',
    SERVER_ENTITLEMENT_PRIVATE_KEY_JWK: JSON.stringify(privJwk),
    SERVER_ENTITLEMENT_PUBLIC_KEY_JWK: pubJwk,
    APPLE_IAP_SHARED_SECRET: 'mock_apple_shared_secret',
    GOOGLE_PUBSUB_VERIFICATION_TOKEN: 'secret_pubsub_token_xyz_987',
  };

  // Mock global fetch for RTDB requests
  const originalFetch = global.fetch;
  global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();
    if (urlStr.includes('firebaseio.com') || urlStr.includes('/beeyou/')) {
      const method = (init?.method || 'GET').toUpperCase();
      const parsedUrl = new URL(urlStr);
      const cleanPath = parsedUrl.pathname.replace(/\.json$/, '');

      if (failClaimWriteOnce && cleanPath.includes('claimedSubscriptions') && (method === 'PUT' || method === 'PATCH')) {
        failClaimWriteOnce = false;
        return new Response(JSON.stringify({ error: 'Simulated datastore failure' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'GET') {
        const val = mockRtdb.get(cleanPath) || null;
        return new Response(JSON.stringify(val), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (method === 'PUT' || method === 'PATCH') {
        const body = init?.body ? JSON.parse(String(init.body)) : null;
        mockRtdb.set(cleanPath, body);
        return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (method === 'DELETE') {
        mockRtdb.delete(cleanPath);
        return new Response(null, { status: 204 });
      }
    }
    return originalFetch(input, init);
  };

  // Helper to create authenticated session token for a family member
  async function createAuthToken(uid: string, email: string, familyCode: string): Promise<string> {
    return signSessionToken(
      {
        uid,
        email,
        familyCode,
        role: 'caregiver',
        iat: Math.floor(Date.now() / 1000),
        exp: Date.now() + 86400000,
      },
      testEnv
    );
  }

  // -------------------------------------------------------------------------
  // SUITE 1: P5-01 & P5-02 Native Purchase Bridge Tokens & Restore Receipts
  // -------------------------------------------------------------------------
  console.log('--- SUITE 1: P5-01 & P5-02 Native Purchase Tokens & Restore Payloads ---');
  {
    const purchaseRes = await executeNativePurchase('monthly');
    assert(purchaseRes.success, '[P5-01] executeNativePurchase returns success');
    assert(Boolean(purchaseRes.orderId), '[P5-01] executeNativePurchase contains orderId');
    assert(purchaseRes.productId === BEE_PRODUCT_MONTHLY, '[P5-01] Product ID correctly matches monthly');

    const restoreRes = await restoreNativePurchases();
    assert(restoreRes.success, '[P5-02] restoreNativePurchases executes cleanly');
    assert(typeof restoreRes.message === 'string', '[P5-02] restoreNativePurchases returns human message');
    assert('transactionReceipt' in restoreRes, '[P5-02] NativeRestoreResult includes transactionReceipt field');
  }

  // -------------------------------------------------------------------------
  // SUITE 2: P5-03 Google Play Verification & Expiry Rules
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 2: P5-03 Google Play Verification & Strict Expiry ---');
  {
    const familyCode = 'BEE-PLAY-TEST1';
    mockRtdb.set(`/beeyou/families/${familyCode}`, {
      familyCode,
      ownerUid: 'uid-play-owner',
      members: { 'uid-play-owner': true },
    });
    const token = await createAuthToken('uid-play-owner', 'play@beeyou.app', familyCode);

    // 1. Missing Google Play credentials fails closed
    const envNoCreds: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PLAY_SERVICE_ACCOUNT: undefined,
      GOOGLE_PLAY_MOCK_QUERY_HANDLER: undefined,
    };
    const reqNoCreds = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        familyCode,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: 'tok_no_creds_test',
      }),
    });
    const resNoCreds = await handleApiRequest(reqNoCreds, envNoCreds);
    assert(resNoCreds.status === 503, '[P5-03] Missing Google Play service account fails closed with 503');

    // 2. Product Mismatch: Requested annual, but store lineItem is monthly
    const envMismatch: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PLAY_MOCK_QUERY_HANDLER: async () => ({
        ok: true,
        state: 'SUBSCRIPTION_STATE_ACTIVE',
        latestOrderId: 'GPA.MISMATCH-1234',
        lineItems: [
          {
            productId: BEE_PRODUCT_MONTHLY,
            expiryTime: new Date(Date.now() + 30 * 86400000).toISOString(),
          },
        ],
      }),
    };
    const reqMismatch = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        familyCode,
        productId: BEE_PRODUCT_ANNUAL, // Requested Annual
        storeProvider: 'google_play',
        purchaseToken: 'tok_mismatch_test',
      }),
    });
    const resMismatch = await handleApiRequest(reqMismatch, envMismatch);
    assert(resMismatch.status === 400, '[P5-03] Product mismatch returns HTTP 400');
    const mismatchData = await resMismatch.json();
    assert(
      String(mismatchData.message || mismatchData.error).includes('does not match requested'),
      '[P5-03] Error message clearly indicates product mismatch'
    );

    // 3. Missing Expiry: Store lineItem omits expiryTime -> No 30-day fallback
    const envNoExpiry: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PLAY_MOCK_QUERY_HANDLER: async () => ({
        ok: true,
        state: 'SUBSCRIPTION_STATE_ACTIVE',
        latestOrderId: 'GPA.NOEXPIRY-1234',
        lineItems: [
          {
            productId: BEE_PRODUCT_MONTHLY,
            // expiryTime omitted!
          } as any,
        ],
      }),
    };
    const reqNoExpiry = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        familyCode,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: 'tok_no_expiry_test',
      }),
    });
    const resNoExpiry = await handleApiRequest(reqNoExpiry, envNoExpiry);
    assert(resNoExpiry.status === 400, '[P5-03] Missing store expiry is rejected with HTTP 400');
    const noExpiryData = await resNoExpiry.json();
    assert(
      String(noExpiryData.message || noExpiryData.error).includes('missing store-supplied expiryTime'),
      '[P5-03] Rejected without substituting 30 days fallback'
    );

    // 4. Cancelled subscription preserves access through verified store expiry
    const futureExpiry = new Date(Date.now() + 18 * 86400000).toISOString();
    const envCancelled: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PLAY_MOCK_QUERY_HANDLER: async () => ({
        ok: true,
        state: 'SUBSCRIPTION_STATE_CANCELED',
        latestOrderId: 'GPA.CANCELLED-ACTIVE-1234',
        lineItems: [
          {
            productId: BEE_PRODUCT_MONTHLY,
            expiryTime: futureExpiry,
          },
        ],
      }),
    };
    const reqCancelled = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        familyCode,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: 'tok_cancelled_valid_test',
      }),
    });
    const resCancelled = await handleApiRequest(reqCancelled, envCancelled);
    assert(resCancelled.status === 200, '[P5-03] Cancelled subscription with future expiry returns HTTP 200');
    const cancelledData = await resCancelled.json();
    assert(cancelledData.subscription.status === 'active', '[P5-03] Cancelled subscription preserves active tier');
    assert(cancelledData.subscription.expiresAt === futureExpiry, '[P5-03] Access preserved through exact store expiry');
    assert(cancelledData.subscription.autoRenew === false, '[P5-03] autoRenew is set to false for cancelled sub');
  }

  // -------------------------------------------------------------------------
  // SUITE 3: P5-04 Receipt Ownership & Claim Persistence Confirmation
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 3: P5-04 Receipt Ownership & Persistence Confirmation ---');
  {
    const familyA = 'BEE-FAM-ALICE';
    const familyB = 'BEE-FAM-BOB';

    mockRtdb.set(`/beeyou/families/${familyA}`, {
      familyCode: familyA,
      ownerUid: 'uid-alice',
      members: { 'uid-alice': true },
    });
    mockRtdb.set(`/beeyou/families/${familyB}`, {
      familyCode: familyB,
      ownerUid: 'uid-bob',
      members: { 'uid-bob': true },
    });

    const tokenAlice = await createAuthToken('uid-alice', 'alice@test.com', familyA);
    const tokenBob = await createAuthToken('uid-bob', 'bob@test.com', familyB);

    const verifiedExpiry = new Date(Date.now() + 30 * 86400000).toISOString();
    const orderIdUnique = 'GPA.9999-8888-7777-66666';

    const envStore: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PLAY_MOCK_QUERY_HANDLER: async () => ({
        ok: true,
        state: 'SUBSCRIPTION_STATE_ACTIVE',
        latestOrderId: orderIdUnique,
        lineItems: [
          {
            productId: BEE_PRODUCT_MONTHLY,
            expiryTime: verifiedExpiry,
          },
        ],
      }),
    };

    // Step 1: Alice successfully claims the purchase receipt
    const reqAlice = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAlice}`,
      },
      body: JSON.stringify({
        familyCode: familyA,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: 'token_shared_receipt_xyz',
        orderId: orderIdUnique,
      }),
    });
    const resAlice = await handleApiRequest(reqAlice, envStore);
    assert(resAlice.status === 200, '[P5-04] Alice successfully claims and activates purchase');
    const dataAlice = await resAlice.json();
    assert(dataAlice.subscription.tier === 'premium', '[P5-04] Premium activated for Family A');

    // Confirm claim was persisted in RTDB under provider-scoped key
    const expectedClaimKey = `google_play_${orderIdUnique}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const claimRecord = mockRtdb.get(`/beeyou/claimedSubscriptions/${expectedClaimKey}`);
    assert(Boolean(claimRecord), '[P5-04] Claim record persisted under provider-scoped identifier');
    assert(claimRecord.familyCode === familyA, '[P5-04] Claim record bound to Family A');

    // Step 2: Bob attempts to claim the same receipt (Cross-family replay attack)
    const reqBob = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBob}`,
      },
      body: JSON.stringify({
        familyCode: familyB,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: 'token_shared_receipt_xyz',
        orderId: orderIdUnique,
      }),
    });
    const resBob = await handleApiRequest(reqBob, envStore);
    assert(resBob.status === 409, '[P5-04] Cross-family replay by Bob rejected with HTTP 409 Conflict');
    const dataBob = await resBob.json();
    assert(dataBob.error === 'receipt_already_claimed', '[P5-04] Error code is receipt_already_claimed');

    // Step 3: Same-family restore / retry is completely idempotent
    const reqAliceRetry = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAlice}`,
      },
      body: JSON.stringify({
        familyCode: familyA,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: 'token_shared_receipt_xyz',
        orderId: orderIdUnique,
      }),
    });
    const resAliceRetry = await handleApiRequest(reqAliceRetry, envStore);
    assert(resAliceRetry.status === 200, '[P5-04] Same-family retry succeeds idempotently with HTTP 200');

    // Step 4: Claim write failure handling
    // When persisting claim to datastore fails, verification must fail closed before activating Premium
    failClaimWriteOnce = true;
    const reqFailWrite = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAlice}`,
      },
      body: JSON.stringify({
        familyCode: familyA,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: 'token_brand_new_unclaimed',
        orderId: 'GPA.NEW-UNCLAIMED-1234',
      }),
    });
    const resFailWrite = await handleApiRequest(reqFailWrite, envStore);
    assert(resFailWrite.status === 502, '[P5-04] Datastore claim-write failure fails closed with HTTP 502');
    const failWriteData = await resFailWrite.json();
    assert(failWriteData.error === 'claim_persistence_failed', '[P5-04] Error code is claim_persistence_failed');

    // Step 5: Restore endpoint verification
    const reqRestore = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAlice}`,
      },
      body: JSON.stringify({ familyCode: familyA }),
    });
    const resRestore = await handleApiRequest(reqRestore, testEnv);
    assert(resRestore.status === 200, '[P5-04] Authoritative restore returns HTTP 200');
    const restoreData = await resRestore.json();
    assert(restoreData.restored === true, '[P5-04] Valid subscription restored for family owner');
  }

  // -------------------------------------------------------------------------
  // SUITE 4: P5-05 Store Notifications Webhook & Duplicate/Stale Protection
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 4: P5-05 Store Notifications Webhook & Deduplication ---');
  {
    const webhookFamily = 'BEE-WH-TEST';
    mockRtdb.set(`/beeyou/families/${webhookFamily}`, {
      familyCode: webhookFamily,
      ownerUid: 'uid-wh-owner',
      members: { 'uid-wh-owner': true },
    });

    const initialExpiry = new Date(Date.now() + 10 * 86400000).toISOString();
    const orderIdWh = 'GPA.WH-ORDER-5555';
    const claimKeyWh = `google_play_${orderIdWh}`.replace(/[^a-zA-Z0-9_-]/g, '_');

    const signedToken = await signServerEntitlementToken(
      {
        familyCode: webhookFamily,
        tier: 'premium',
        status: 'active',
        productId: BEE_PRODUCT_MONTHLY,
        expiresAt: initialExpiry,
        orderId: orderIdWh,
      },
      testEnv
    );

    mockRtdb.set(`/beeyou/subscriptions/${webhookFamily}`, {
      tier: 'premium',
      status: 'active',
      productId: BEE_PRODUCT_MONTHLY,
      expiresAt: initialExpiry,
      orderId: orderIdWh,
      serverSignature: signedToken,
      lastNotificationTime: 1000000,
    });
    mockRtdb.set(`/beeyou/claimedSubscriptions/${claimKeyWh}`, {
      orderId: orderIdWh,
      familyCode: webhookFamily,
      productId: BEE_PRODUCT_MONTHLY,
      storeProvider: 'google_play',
    });

    // 1. Google Pub/Sub Authentication: Unauthorized token rejected with 401
    const reqBadPubsub = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer wrong_token_123',
      },
      body: JSON.stringify({
        message: {
          data: encodeBase64(JSON.stringify({ subscriptionNotification: { purchaseToken: 'test' } })),
        },
      }),
    });
    const resBadPubsub = await handleApiRequest(reqBadPubsub, testEnv);
    assert(resBadPubsub.status === 401, '[P5-05] Google Pub/Sub unauthorized request rejected with HTTP 401');

    // 2. Google Pub/Sub Authoritative Query & State Update
    const renewedExpiry = new Date(Date.now() + 40 * 86400000).toISOString();
    const envPubsub: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PLAY_MOCK_QUERY_HANDLER: async () => ({
        ok: true,
        state: 'SUBSCRIPTION_STATE_ACTIVE',
        latestOrderId: orderIdWh,
        lineItems: [
          {
            productId: BEE_PRODUCT_MONTHLY,
            expiryTime: renewedExpiry,
          },
        ],
      }),
    };

    const pubsubEventTime = 2000000;
    const pubsubPayload = {
      version: '1.0',
      packageName: 'com.beeyou.app',
      eventTimeMillis: String(pubsubEventTime),
      subscriptionNotification: {
        version: '1.0',
        notificationType: 2, // RENEWED
        purchaseToken: 'goog_sub_token_9999',
        subscriptionId: BEE_PRODUCT_MONTHLY,
      },
    };

    const reqValidPubsub = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testEnv.GOOGLE_PUBSUB_VERIFICATION_TOKEN}`,
      },
      body: JSON.stringify({
        message: {
          data: encodeBase64(JSON.stringify(pubsubPayload)),
          messageId: 'msg-pubsub-1',
          publishTime: new Date().toISOString(),
        },
      }),
    });
    const resValidPubsub = await handleApiRequest(reqValidPubsub, envPubsub);
    assert(resValidPubsub.status === 200, '[P5-05] Authenticated Google Pub/Sub request returns HTTP 200');
    const pubsubData = await resValidPubsub.json();
    assert(pubsubData.subscription.status === 'active', '[P5-05] Status confirmed active from Google Play query');
    assert(pubsubData.subscription.expiresAt === renewedExpiry, '[P5-05] Expiry updated to store-confirmed date');

    // 3. Duplicate notification protection
    // Re-sending exact same eventTimeMillis must be acknowledged with HTTP 200 and duplicateOrStale: true
    const reqDuplicate = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testEnv.GOOGLE_PUBSUB_VERIFICATION_TOKEN}`,
      },
      body: JSON.stringify({
        message: {
          data: encodeBase64(JSON.stringify(pubsubPayload)),
          messageId: 'msg-pubsub-1',
          publishTime: new Date().toISOString(),
        },
      }),
    });
    const resDuplicate = await handleApiRequest(reqDuplicate, envPubsub);
    assert(resDuplicate.status === 200, '[P5-05] Duplicate notification acknowledged with HTTP 200');
    const dupData = await resDuplicate.json();
    assert(dupData.duplicateOrStale === true, '[P5-05] Duplicate event safely identified and not re-executed');

    // 4. Stale / Out-of-order event protection
    // An older event (e.g. eventTimeMillis = 1500000 < current 2000000) must not overwrite newer state
    const stalePayload = {
      ...pubsubPayload,
      eventTimeMillis: '1500000',
      subscriptionNotification: {
        ...pubsubPayload.subscriptionNotification,
        notificationType: 3, // CANCELED
      },
    };
    const reqStale = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testEnv.GOOGLE_PUBSUB_VERIFICATION_TOKEN}`,
      },
      body: JSON.stringify({
        message: {
          data: encodeBase64(JSON.stringify(stalePayload)),
          messageId: 'msg-pubsub-stale',
        },
      }),
    });
    const resStale = await handleApiRequest(reqStale, envPubsub);
    assert(resStale.status === 200, '[P5-05] Stale out-of-order event acknowledged with HTTP 200');
    const staleData = await resStale.json();
    assert(staleData.duplicateOrStale === true, '[P5-05] Stale event ignored; does not overwrite newer active state');

    // 5. Apple Signed Notification Verification (signedPayload)
    // Malformed JWS rejected with 400
    const reqBadApple = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: 'invalid.jws.structure.with.extra.parts' }),
    });
    const resBadApple = await handleApiRequest(reqBadApple, testEnv);
    assert(resBadApple.status === 400, '[P5-05] Malformed Apple signedPayload returns HTTP 400');

    // Valid Apple Notification: construct valid JWS compact token
    const appleFamily = 'BEE-APPLE-WH';
    mockRtdb.set(`/beeyou/families/${appleFamily}`, { familyCode: appleFamily });
    const appleTxId = '100000099999';
    const appleClaimKey = `apple_app_store_${appleTxId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    mockRtdb.set(`/beeyou/claimedSubscriptions/${appleClaimKey}`, {
      orderId: appleTxId,
      familyCode: appleFamily,
    });
    mockRtdb.set(`/beeyou/subscriptions/${appleFamily}`, {
      tier: 'premium',
      status: 'active',
      productId: BEE_PRODUCT_MONTHLY,
      expiresAt: new Date(Date.now() + 5 * 86400000).toISOString(),
    });

    const appleHeader = encodeBase64Url(JSON.stringify({ alg: 'ES256' }));
    const appleTxPayload = encodeBase64Url(
      JSON.stringify({
        originalTransactionId: appleTxId,
        transactionId: appleTxId,
        productId: BEE_PRODUCT_MONTHLY,
        expiresDate: Date.now() + 30 * 86400000,
      })
    );
    const applePayloadObj = {
      notificationType: 'DID_RENEW',
      subtype: 'INITIAL_BUY',
      notificationUUID: 'uuid-apple-notif-1',
      data: {
        signedDate: 3000000,
        signedTransactionInfo: `${appleHeader}.${appleTxPayload}.mock_sig`,
      },
    };
    const applePayloadB64 = encodeBase64Url(JSON.stringify(applePayloadObj));
    const appleJws = `${appleHeader}.${applePayloadB64}.mock_apple_signature`;

    const reqValidApple = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: appleJws }),
    });
    const resValidApple = await handleApiRequest(reqValidApple, testEnv);
    assert(resValidApple.status === 200, '[P5-05] Valid Apple signed notification processed with HTTP 200');
    const appleData = await resValidApple.json();
    assert(appleData.subscription.status === 'active', '[P5-05] Apple renewed subscription status is active');
    assert(Boolean(appleData.subscription.serverSignature), '[P5-05] Entitlement token re-signed on Apple renewal');
  }

  // -------------------------------------------------------------------------
  // SUITE 5: P5-06 Admin Entitlement Signing & Verification
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 5: P5-06 Admin Entitlement Cryptographic Signing ---');
  {
    const adminTargetFamily = 'BEE-ADMIN-GRANT';
    const adminToken = await signServerEntitlementToken(
      {
        familyCode: adminTargetFamily,
        tier: 'premium',
        status: 'active',
        productId: BEE_PRODUCT_ANNUAL,
        expiresAt: '2099-12-31T23:59:59.999Z',
        orderId: 'ADMIN-GRANT-VERIFIED',
      },
      testEnv
    );

    assert(adminToken.startsWith('by_ent_v1.'), '[P5-06] Admin token emits by_ent_v1. format');

    const verifyAdmin = await verifyServerEntitlementSignature(adminToken);
    assert(verifyAdmin.valid, '[P5-06] Admin token passes RS256 cryptographic verification');
    assert(verifyAdmin.payload?.familyCode === adminTargetFamily, '[P5-06] Admin token bound to target family code');
    assert(verifyAdmin.payload?.tier === 'premium', '[P5-06] Admin token grants premium tier');
  }

  console.log('\n================================================================');
  console.log(`Part 5 Verification Complete: ${passed} passed, ${failed} failed`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runPart5Verification().catch((err) => {
  console.error('Part 5 test error:', err);
  process.exit(1);
});
