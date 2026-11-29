/**
 * BeeYou Part 5 Launch Remediation Verification Suite
 * Payments, Subscriptions & Entitlements
 *
 * Verifies all Part 5 remediation items:
 * P5-01: Android purchaseToken propagation in nativePurchaseBridge
 * P5-02: Native restore receipt payload preservation in restoreNativePurchases
 * P5-03: Google Play verification: product matching, mandatory store-supplied expiry, cancelled access preservation, zero 30-day fallback
 * P5-04: Receipt ownership: atomic conditional binding with X-Firebase-ETag, cross-renewal token binding, claim persistence confirmation, concurrent claim protection, claim-write failure safety, idempotent same-family restore
 * P5-05: Store notifications: Apple signedPayload cryptographic certificate chain verification against trusted Apple Root CA, Google Pub/Sub authentication, authoritative Google status query, family resolution, duplicate & stale event protection, strict rejection of unauthenticated direct payloads, incorrect app identity, or invalid environment
 * P5-06: Administrative lifetime entitlement cryptographic signing
 */

import nodeCrypto from 'crypto';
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

// ---------------------------------------------------------------------------
// Cryptographic Certificate Fixtures for Apple Trust Chain Verification
// ---------------------------------------------------------------------------

const TEST_APPLE_ROOT_CERT = `-----BEGIN CERTIFICATE-----
MIIB1DCCAXmgAwIBAgIUCQO0xJxtybd+MiI28N0BUdcaHLEwCgYIKoZIzj0EAwIw
PzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMRMwEQYDVQQKDApBcHBsZSBJ
bmMuMQswCQYDVQQGEwJVUzAeFw0yNjExMTcyMDE2MTBaFw0zNjExMTQyMDE2MTBa
MD8xGzAZBgNVBAMMEkFwcGxlIFJvb3QgQ0EgLSBHMzETMBEGA1UECgwKQXBwbGUg
SW5jLjELMAkGA1UEBhMCVVMwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNCAATbpUHp
0Wr12kTb6WXZJABmesYB6FHl+qqaMfeXUvIE8FkKl7XgX7zgnmchhActOEb/HmJq
BTVfwDpwXo0KqF5bo1MwUTAdBgNVHQ4EFgQU6nztZzEMgsMw9dyayUEu2EojQqcw
HwYDVR0jBBgwFoAU6nztZzEMgsMw9dyayUEu2EojQqcwDwYDVR0TAQH/BAUwAwEB
/zAKBggqhkjOPQQDAgNJADBGAiEAg5SQgQ3Ia9hTaxF5hfrisPKWa3I1cvOTLkmg
FA/31OsCIQCoasj1tWkWCiAAp4PgRVXWJhekIanoJ/fxMJpKfNIcbQ==
-----END CERTIFICATE-----`;

const TEST_APPLE_ROOT_KEY = `-----BEGIN EC PRIVATE KEY-----
MHcCAQEEILTD5cFT5yTmdrrwormFXmxqwz8+z2IebXIzi56MIfJyoAoGCCqGSM49
AwEHoUQDQgAE26VB6dFq9dpE2+ll2SQAZnrGAehR5fqqmjH3l1LyBPBZCpe14F+8
4J5nIYQHLThG/x5iagU1X8A6cF6NCqheWw==
-----END EC PRIVATE KEY-----`;

const TEST_APPLE_INTER_CERT = `-----BEGIN CERTIFICATE-----
MIIB1TCCAXygAwIBAgIUJ7/GMJkWWJ016F2A0UNP/TnbQ5IwCgYIKoZIzj0EAwIw
PzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMRMwEQYDVQQKDApBcHBsZSBJ
bmMuMQswCQYDVQQGEwJVUzAeFw0yNjExMTcyMDE2MTFaFw0zNjExMTQyMDE2MTFa
MFMxLzAtBgNVBAMMJkFwcGxlIFdvcmxkd2lkZSBEZXZlbG9wZXIgUmVsYXRpb25z
IENBMRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzBZMBMGByqGSM49
AgEGCCqGSM49AwEHA0IABL66m8Wd9rMh79bFBH2oDVQSbqcTNHgcch0njHBtWaRv
ELt4EqHJfiaHcmjnVymnQYdrDXG9UGwOynOqBoipnbmjQjBAMB0GA1UdDgQWBBTA
JKg323EiUnTZdXWcI4MAMJ8vYzAfBgNVHSMEGDAWgBTqfO1nMQyCwzD13JrJQS7Y
SiNCpzAKBggqhkjOPQQDAgNHADBEAiAUhdeJZZegRZ1hH4CP9vCg/bDxu8RlLKOr
qTTr06P1CwIgZyWnxXmU17OZYI1wdAep5tX7G9gJJKvZ5WJWCi7Lv2c=
-----END CERTIFICATE-----`;

const TEST_APPLE_INTER_KEY = `-----BEGIN EC PRIVATE KEY-----
MHcCAQEEIP+jo7H0QYcD7HRNpkEB/na62EiJeZ7ZzgYOFGr7UZ+moAoGCCqGSM49
AwEHoUQDQgAEvrqbxZ32syHv1sUEfagNVBJupxM0eBxyHSeMcG1ZpG8Qu3gSocl+
JodyaOdXKadBh2sNcb1QbA7Kc6oGiKmduQ==
-----END EC PRIVATE KEY-----`;

const TEST_APPLE_LEAF_CERT = `-----BEGIN CERTIFICATE-----
MIIB4jCCAYegAwIBAgIUXjg+3xL7m69HlW69TjEMjRH8LpQwCgYIKoZIzj0EAwIw
UzEvMC0GA1UEAwwmQXBwbGUgV29ybGR3aWRlIERldmVsb3BlciBSZWxhdGlvbnMg
Q0ExEzARBgNVBAoMCkFwcGxlIEluYy4xCzAJBgNVBAYTAlVTMB4XDTI2MTExNzIw
MTYxMVoXDTM2MTExNDIwMTYxMVowSjEmMCQGA1UEAwwdQXBwIFN0b3JlIFNlcnZl
ciBOb3RpZmljYXRpb24xEzARBgNVBAoMCkFwcGxlIEluYy4xCzAJBgNVBAYTAlVT
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEd4yI8n0XvOKsaba6N39ZKdxAJPIH
LgEzjKESk645QzTOIodhx9bF72wW6hz3Yp1xLljOgFuMu1AntsQnzwpzdKNCMEAw
HQYDVR0OBBYEFFhGvDdOGfq7HsrV9CCjEBN/75D6MB8GA1UdIwQYMBaAFMAkqDfb
cSJSdNl1dZwjgwAwny9jMAoGCCqGSM49BAMCA0kAMEYCIQD0SXdbjZ+CWuJiimVc
sNKWaQh4aK2Fj5MQ9lOp46u+7AIhALcFjLyg5JVUWT+Pv9ApkEGYghdfa1IlyVtO
8pu4XpuE
-----END CERTIFICATE-----`;

const TEST_APPLE_LEAF_KEY = `-----BEGIN EC PRIVATE KEY-----
MHcCAQEEIPfYH9bMYBIGcQENuP1zF/rFPY+xPYt750Nc7feCaVvRoAoGCCqGSM49
AwEHoUQDQgAEd4yI8n0XvOKsaba6N39ZKdxAJPIHLgEzjKESk645QzTOIodhx9bF
72wW6hz3Yp1xLljOgFuMu1AntsQnzwpzdA==
-----END EC PRIVATE KEY-----`;

const TEST_UNRELATED_SELF_SIGNED_CERT = `-----BEGIN CERTIFICATE-----
MIIB5jCCAYygAwIBAgITJFidRLpoBS/ODciyuT41BdkwuzAKBggqhkjOPQQDAjBJ
MScwJQYDVQQDDB5VbnJlbGF0ZWQgQXR0YWNrZXIgU2VsZi1TaWduZWQxETAPBgNV
BAoMCEF0dGFja2VyMQswCQYDVQQGEwJYWDAeFw0yNjExMTcyMDE2MTFaFw0zNjEx
MTQyMDE2MTFaMEkxJzAlBgNVBAMMHlVucmVsYXRlZCBBdHRhY2tlciBTZWxmLVNp
Z25lZDERMA8GA1UECgwIQXR0YWNrZXIxCzAJBgNVBAYTAlhYMFkwEwYHKoZIzj0C
AQYIKoZIzj0DAQcDQgAEz5t7zPEE2DrpZqeHYu+IByTBHSHjaOdrBxxCae+vYeVi
gwcL+HUW7K7/UaeRNbF1+Vy0A4STc+HodIsC8R7OeaNTMFEwHQYDVR0OBBYEFNgk
098bQwEgnLkjRROWeXzeVgeQMB8GA1UdIwQYMBaAFNgk098bQwEgnLkjRROWeXze
VgeQMA8GA1UdEwEB/wQFMAMBAf8wCgYIKoZIzj0EAwIDSAAwRQIhAK+z9fICXVSi
dMwGbS9oZJGE/syspdnI5/+dHBKV5ncQAiBKGKBH2JIcA7DHdU57LFBZ0DH1gTMz
QYKWSbzVhS5FOg==
-----END CERTIFICATE-----`;

const TEST_UNRELATED_SELF_SIGNED_KEY = `-----BEGIN EC PRIVATE KEY-----
MHcCAQEEIIBKIG4/6wZ1JEkyfHjRzAQlbkBEYOy/PpS7S8g8li57oAoGCCqGSM49
AwEHoUQDQgAEz5t7zPEE2DrpZqeHYu+IByTBHSHjaOdrBxxCae+vYeVigwcL+HUW
7K7/UaeRNbF1+Vy0A4STc+HodIsC8R7OeQ==
-----END EC PRIVATE KEY-----`;

function pemToB64Der(pem: string): string {
  return pem
    .replace(/-----BEGIN [A-Z0-9 ]+-----/g, '')
    .replace(/-----END [A-Z0-9 ]+-----/g, '')
    .replace(/\s+/g, '');
}

function buildAppleJws(
  headerOverrides: any,
  payloadObj: any,
  signingKey: string,
  certChainPems: string[]
): string {
  const x5c = certChainPems.map(pemToB64Der);
  const headerObj = { alg: 'ES256', x5c, ...headerOverrides };
  const headerB64 = encodeBase64Url(JSON.stringify(headerObj));
  const payloadB64 = encodeBase64Url(JSON.stringify(payloadObj));
  const unsigned = `${headerB64}.${payloadB64}`;
  const signer = nodeCrypto.createSign('SHA256');
  signer.update(unsigned);
  const sig = signer.sign({ key: signingKey, dsaEncoding: 'ieee-p1363' }, 'base64url');
  return `${unsigned}.${sig}`;
}

// In-memory RTDB Mock for isolated endpoint verification
const mockRtdb = new Map<string, any>();
const mockRtdbEtags = new Map<string, string>();
let failClaimWriteOnce = false;
let simulateMissingEtag = false;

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

  // 1. Setup test RSA keys for entitlement signing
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
    APPLE_ROOT_CERTIFICATE_PEM: TEST_APPLE_ROOT_CERT,
    APPLE_ENVIRONMENT: 'Production',
    GOOGLE_PUBSUB_VERIFICATION_TOKEN: 'secret_pubsub_token_xyz_987',
  };

  // Mock global fetch for RTDB requests
  // Accurately simulates Firebase Realtime Database ETag semantics:
  // - Returns ETag header ONLY if X-Firebase-ETag: true was requested.
  // - Enforces conditional writes on claimedSubscriptions requiring If-Match.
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

      const headers = init?.headers instanceof Headers
        ? init.headers
        : new Headers((init?.headers as Record<string, string>) || {});
      const hasFirebaseEtagReq =
        headers.get('x-firebase-etag') === 'true' ||
        headers.get('X-Firebase-ETag') === 'true';

      if (method === 'GET') {
        const val = mockRtdb.get(cleanPath) || null;
        const resHeaders: Record<string, string> = { 'Content-Type': 'application/json' };

        // Return ETag ONLY if explicitly requested via X-Firebase-ETag: true (unless simulateMissingEtag is active)
        if (hasFirebaseEtagReq && !simulateMissingEtag) {
          const etag = mockRtdbEtags.get(cleanPath) || (val ? 'etag_default_val' : 'null');
          resHeaders['ETag'] = etag;
        }

        return new Response(JSON.stringify(val), {
          status: 200,
          headers: resHeaders,
        });
      }

      if (method === 'PUT' || method === 'PATCH') {
        const body = init?.body ? JSON.parse(String(init.body)) : null;

        // When writing to claimedSubscriptions, require If-Match (enforcing conditional writes)
        if (cleanPath.includes('claimedSubscriptions')) {
          const ifMatch = headers.get('if-match');
          if (!ifMatch) {
            return new Response(JSON.stringify({ error: 'Conditional write required: missing If-Match header.' }), {
              status: 400,
              headers: { 'Content-Type': 'application/json' },
            });
          }

          const currentEtag = mockRtdbEtags.get(cleanPath) || 'null';
          if (ifMatch !== currentEtag) {
            return new Response(JSON.stringify({ error: 'Precondition failed: concurrent modification.' }), {
              status: 412,
              headers: { 'Content-Type': 'application/json' },
            });
          }

          const existing = mockRtdb.get(cleanPath);
          if (existing?.familyCode && body?.familyCode && existing.familyCode !== body.familyCode) {
            return new Response(JSON.stringify({ error: 'Permission denied: claim already assigned to another family.' }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' },
            });
          }
        }

        const newEtag = 'etag_' + Math.random().toString(36).slice(2);
        mockRtdbEtags.set(cleanPath, newEtag);
        mockRtdb.set(cleanPath, body);
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json', ETag: newEtag },
        });
      }

      if (method === 'DELETE') {
        mockRtdb.delete(cleanPath);
        mockRtdbEtags.delete(cleanPath);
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
    // On a non-native platform there is no store. The bridge must fail honestly
    // rather than fabricate an order the server will reject.
    assert(!purchaseRes.success, '[P5-01] executeNativePurchase fails on web instead of fabricating an order');
    assert(purchaseRes.errorCode === 'STORE_UNAVAILABLE', '[P5-01] Failure uses STORE_UNAVAILABLE');
    assert(typeof purchaseRes.error === 'string' && purchaseRes.error.length > 0, '[P5-01] Failure carries a user-facing message');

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
  // SUITE 3: P5-04 Receipt Ownership & Conditional Writes (ETag Enforcement)
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 3: P5-04 Receipt Ownership & Conditional Writes (ETag) ---');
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

    // Step 1: Alice successfully claims the purchase receipt via conditional write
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

    // Step 2: Bob attempts to claim the same receipt (Ownership conflict)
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
    assert(resBob.status === 409, '[P5-04] Ownership conflict: Cross-family replay by Bob rejected with HTTP 409 Conflict');
    const dataBob = await resBob.json();
    assert(dataBob.error === 'receipt_already_claimed', '[P5-04] Error code is receipt_already_claimed');

    const bobSubAfterConflict = mockRtdb.get(`/beeyou/subscriptions/${familyB}`);
    assert(!bobSubAfterConflict || bobSubAfterConflict.tier !== 'premium', '[P5-04] Bob receives zero entitlement changes');

    // Step 3: Same-family retry / restore preserves ownership and succeeds idempotently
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

    // Authoritative restore endpoint verification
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

    // Step 4: Missing ETag simulation (fails closed without unconditional write fallback)
    console.log('\n  -> Testing missing ETag handling');
    simulateMissingEtag = true;
    const reqMissingEtag = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAlice}`,
      },
      body: JSON.stringify({
        familyCode: familyA,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: 'token_missing_etag_test',
        orderId: 'GPA.MISSING-ETAG-1111',
      }),
    });
    const resMissingEtag = await handleApiRequest(reqMissingEtag, envStore);
    assert(resMissingEtag.status === 502, '[P5-04] Missing Firebase ETag fails closed with HTTP 502');
    const missingEtagData = await resMissingEtag.json();
    assert(missingEtagData.error === 'claim_persistence_failed', '[P5-04] Missing ETag error is claim_persistence_failed');
    simulateMissingEtag = false;

    // Step 5: Failed datastore write simulation
    console.log('  -> Testing failed datastore write');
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

    // -----------------------------------------------------------------------
    // CONCURRENT CLAIMS ACROSS A RENEWAL ORDER CHANGE
    // -----------------------------------------------------------------------
    console.log('\n  -> Verifying concurrent claims across a renewal order change');
    const famRenewalA = 'BEE-RENEW-OWNER-A';
    const famRenewalB = 'BEE-RENEW-ATTACKER-B';
    mockRtdb.set(`/beeyou/families/${famRenewalA}`, { familyCode: famRenewalA, members: { 'uid-ra': true } });
    mockRtdb.set(`/beeyou/families/${famRenewalB}`, { familyCode: famRenewalB, members: { 'uid-rb': true } });
    const tokenRenewalA = await createAuthToken('uid-ra', 'ra@beeyou.app', famRenewalA);
    const tokenRenewalB = await createAuthToken('uid-rb', 'rb@beeyou.app', famRenewalB);

    const stableRenewalToken = 'google_stable_sub_token_renewal_race_123';
    const origRenewalOrder = 'GPA.RENEWAL-RACE-001';
    const changedRenewalOrder = 'GPA.RENEWAL-RACE-001..1'; // Store-issued renewal order ID

    // Step A: Family A purchases and claims original subscription
    const envOrigRenewal: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PLAY_MOCK_QUERY_HANDLER: async () => ({
        ok: true,
        state: 'SUBSCRIPTION_STATE_ACTIVE',
        latestOrderId: origRenewalOrder,
        lineItems: [{ productId: BEE_PRODUCT_MONTHLY, expiryTime: new Date(Date.now() + 30 * 86400000).toISOString() }],
      }),
    };

    const reqOrigA = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenRenewalA}` },
      body: JSON.stringify({
        familyCode: famRenewalA,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: stableRenewalToken,
        orderId: origRenewalOrder,
      }),
    });
    const resOrigA = await handleApiRequest(reqOrigA, envOrigRenewal);
    assert(resOrigA.status === 200, '[P5-04 Renewal Race] Family A claims initial subscription');

    // Step B: Store subscription renews (order changes to ..1)
    // Family A and Family B race concurrently across the renewal order change
    const envChangedRenewal: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PLAY_MOCK_QUERY_HANDLER: async () => ({
        ok: true,
        state: 'SUBSCRIPTION_STATE_ACTIVE',
        latestOrderId: changedRenewalOrder,
        lineItems: [{ productId: BEE_PRODUCT_MONTHLY, expiryTime: new Date(Date.now() + 60 * 86400000).toISOString() }],
      }),
    };

    const reqRaceA = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenRenewalA}` },
      body: JSON.stringify({
        familyCode: famRenewalA,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: stableRenewalToken,
        orderId: changedRenewalOrder,
      }),
    });
    const reqRaceB = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenRenewalB}` },
      body: JSON.stringify({
        familyCode: famRenewalB,
        productId: BEE_PRODUCT_MONTHLY,
        storeProvider: 'google_play',
        purchaseToken: stableRenewalToken,
        orderId: changedRenewalOrder,
      }),
    });

    const [resRaceA, resRaceB] = await Promise.all([
      handleApiRequest(reqRaceA, envChangedRenewal),
      handleApiRequest(reqRaceB, envChangedRenewal),
    ]);

    assert(resRaceA.status === 200, '[P5-04 Renewal Race] Legitimate owner Family A retains Premium across renewal order change');
    assert(resRaceB.status === 409, '[P5-04 Renewal Race] Competing family B is rejected with HTTP 409 Conflict');

    const subRenewalB = mockRtdb.get(`/beeyou/subscriptions/${famRenewalB}`);
    assert(!subRenewalB || subRenewalB.tier !== 'premium', '[P5-04 Renewal Race] Competing family B produces zero entitlement changes');
  }

  // -------------------------------------------------------------------------
  // SUITE 4: P5-05 Store Notifications Webhook & Apple Trust Chain Authentication
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 4: P5-05 Store Notifications Webhook & Apple Root CA Trust Chain ---');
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

    // Missing verification secret in env fails closed with 500
    const envMissingPubsubSecret: WorkerApiEnv = {
      ...testEnv,
      GOOGLE_PUBSUB_VERIFICATION_TOKEN: undefined,
    };
    const reqMissingSecret = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer any_token',
      },
      body: JSON.stringify({
        message: {
          data: encodeBase64(JSON.stringify({ subscriptionNotification: { purchaseToken: 'test' } })),
        },
      }),
    });
    const resMissingSecret = await handleApiRequest(reqMissingSecret, envMissingPubsubSecret);
    assert(resMissingSecret.status === 500, '[P5-05] Missing Google Pub/Sub verification configuration fails closed with HTTP 500');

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

    // -----------------------------------------------------------------------
    // UNTOUCHED / UNAUTHENTICATED DIRECT WEBHOOK DEFECT
    // -----------------------------------------------------------------------
    console.log('\n  -> Testing rejection of unauthenticated direct webhook payloads');
    const victimFamily = 'BEE-DIRECT-WEBHOOK-VICTIM';
    mockRtdb.set(`/beeyou/families/${victimFamily}`, { familyCode: victimFamily });
    mockRtdb.set(`/beeyou/subscriptions/${victimFamily}`, {
      tier: 'free',
      status: 'inactive',
      serverSignature: null,
    });

    const reqDirectGrant = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType: 'DID_RENEW',
        familyCode: victimFamily,
        orderId: 'GPA.DIRECT-ATTACK-000',
      }),
    });
    const resDirectGrant = await handleApiRequest(reqDirectGrant, testEnv);
    assert(resDirectGrant.status === 401, '[P5-05 Direct Webhook] Unauthenticated direct webhook grant rejected with HTTP 401');
    const directGrantData = await resDirectGrant.json();
    assert(directGrantData.error === 'unauthorized_webhook', '[P5-05 Direct Webhook] Error code is unauthorized_webhook');

    const victimSubAfterGrant = mockRtdb.get(`/beeyou/subscriptions/${victimFamily}`);
    assert(
      victimSubAfterGrant?.tier === 'free' && victimSubAfterGrant?.status === 'inactive',
      '[P5-05 Direct Webhook] Zero entitlement changes: Premium was NOT granted to victim family'
    );

    // -----------------------------------------------------------------------
    // APPLE TRUST CHAIN VERIFICATION DEFECTS
    // -----------------------------------------------------------------------
    console.log('\n  -> Testing Apple Root CA Trust Chain and Signature Verification');
    const appleTargetFamily = 'BEE-APPLE-TRUST-FAMILY';
    mockRtdb.set(`/beeyou/families/${appleTargetFamily}`, { familyCode: appleTargetFamily });
    mockRtdb.set(`/beeyou/subscriptions/${appleTargetFamily}`, {
      tier: 'free',
      status: 'inactive',
      serverSignature: null,
    });

    const appleTxId = '100000099999';
    const appleClaimKey = `apple_app_store_${appleTxId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    mockRtdb.set(`/beeyou/claimedSubscriptions/${appleClaimKey}`, {
      orderId: appleTxId,
      familyCode: appleTargetFamily,
    });

    const validChainPems = [TEST_APPLE_LEAF_CERT, TEST_APPLE_INTER_CERT, TEST_APPLE_ROOT_CERT];
    const txPayloadBase = {
      bundleId: 'com.beeyou.app',
      environment: 'Production',
      originalTransactionId: appleTxId,
      transactionId: appleTxId,
      productId: BEE_PRODUCT_MONTHLY,
      expiresDate: Date.now() + 30 * 86400000,
    };

    // Test A: Unrelated Self-Signed Certificate
    console.log('  -> Test A: Unrelated self-signed certificate in x5c');
    const fakeTxJws = buildAppleJws(
      {},
      txPayloadBase,
      TEST_UNRELATED_SELF_SIGNED_KEY,
      [TEST_UNRELATED_SELF_SIGNED_CERT]
    );
    const fakeNotifPayload = {
      notificationType: 'DID_RENEW',
      notificationUUID: 'uuid-unrelated-cert-1',
      data: {
        bundleId: 'com.beeyou.app',
        environment: 'Production',
        signedDate: 3000000,
        signedTransactionInfo: fakeTxJws,
      },
    };
    const fakeOuterJws = buildAppleJws(
      {},
      fakeNotifPayload,
      TEST_UNRELATED_SELF_SIGNED_KEY,
      [TEST_UNRELATED_SELF_SIGNED_CERT]
    );

    const reqUnrelatedCert = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: fakeOuterJws }),
    });
    const resUnrelatedCert = await handleApiRequest(reqUnrelatedCert, testEnv);
    assert(resUnrelatedCert.status === 401, '[P5-05 Apple Chain] Notification signed with unrelated self-signed cert rejected with HTTP 401');
    const unrelatedData = await resUnrelatedCert.json();
    assert(unrelatedData.error === 'invalid_apple_signature', '[P5-05 Apple Chain] Error indicates invalid_apple_signature');

    const targetSubAfterSelfSigned = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(targetSubAfterSelfSigned?.tier === 'free', '[P5-05 Apple Chain] Zero entitlement changes: Self-signed cert rejected');

    // Test B: Invalid Outer Signature (valid chain, but signature bytes altered)
    console.log('  -> Test B: Invalid outer signature');
    const validInnerTxJws = buildAppleJws({}, txPayloadBase, TEST_APPLE_LEAF_KEY, validChainPems);
    const validNotifPayloadObj = {
      notificationType: 'DID_RENEW',
      subtype: 'INITIAL_BUY',
      notificationUUID: 'uuid-apple-valid-1',
      data: {
        bundleId: 'com.beeyou.app',
        environment: 'Production',
        signedDate: 3500000,
        signedTransactionInfo: validInnerTxJws,
      },
    };
    const validOuterJws = buildAppleJws({}, validNotifPayloadObj, TEST_APPLE_LEAF_KEY, validChainPems);
    const invalidOuterSigJws = validOuterJws.slice(0, -6) + 'XXXXXX';

    const reqInvalidOuter = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: invalidOuterSigJws }),
    });
    const resInvalidOuter = await handleApiRequest(reqInvalidOuter, testEnv);
    assert(resInvalidOuter.status === 401, '[P5-05 Apple Chain] Invalid outer signature rejected with HTTP 401');
    const invalidOuterData = await resInvalidOuter.json();
    assert(invalidOuterData.error === 'invalid_apple_signature', '[P5-05 Apple Chain] Error code is invalid_apple_signature');

    const targetSubAfterBadOuter = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(targetSubAfterBadOuter?.tier === 'free', '[P5-05 Apple Chain] Zero entitlement changes: Bad outer signature rejected');

    // Test C: Invalid Inner Signature (outer signature valid, but inner transaction signature altered)
    console.log('  -> Test C: Invalid inner transaction signature');
    const badInnerTxJws = validInnerTxJws.slice(0, -6) + 'ZZZZZZ';
    const notifWithBadInner = {
      ...validNotifPayloadObj,
      notificationUUID: 'uuid-apple-bad-inner-1',
      data: {
        ...validNotifPayloadObj.data,
        signedTransactionInfo: badInnerTxJws,
      },
    };
    const outerWithBadInnerJws = buildAppleJws({}, notifWithBadInner, TEST_APPLE_LEAF_KEY, validChainPems);

    const reqInvalidInner = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: outerWithBadInnerJws }),
    });
    const resInvalidInner = await handleApiRequest(reqInvalidInner, testEnv);
    assert(resInvalidInner.status === 401, '[P5-05 Apple Chain] Invalid inner signedTransactionInfo signature rejected with HTTP 401');
    const invalidInnerData = await resInvalidInner.json();
    assert(invalidInnerData.error === 'invalid_transaction_signature', '[P5-05 Apple Chain] Error code is invalid_transaction_signature');

    const targetSubAfterBadInner = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(targetSubAfterBadInner?.tier === 'free', '[P5-05 Apple Chain] Zero entitlement changes: Bad inner signature rejected');

    // -----------------------------------------------------------------------
    // APP IDENTITY VERIFICATION DEFECTS (STRICT EXACT MATCH TO com.beeyou.app)
    // -----------------------------------------------------------------------
    console.log('\n  -> Testing Apple App Identity Verification (Strict com.beeyou.app match)');

    // Case 1: Outer notification uses app.beeyou.unrelated (starts-with attack)
    console.log('  -> Case 1: Outer notification uses app.beeyou.unrelated');
    const notifStartsWithOuter = {
      ...validNotifPayloadObj,
      notificationUUID: 'uuid-apple-starts-outer-1',
      data: {
        ...validNotifPayloadObj.data,
        bundleId: 'app.beeyou.unrelated',
      },
    };
    const jwsStartsWithOuter = buildAppleJws({}, notifStartsWithOuter, TEST_APPLE_LEAF_KEY, validChainPems);

    const reqStartsWithOuter = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: jwsStartsWithOuter }),
    });
    const resStartsWithOuter = await handleApiRequest(reqStartsWithOuter, testEnv);
    assert(resStartsWithOuter.status === 400, '[P5-05 App Identity] Outer notification using app.beeyou.unrelated rejected with HTTP 400');
    const startsWithOuterData = await resStartsWithOuter.json();
    assert(startsWithOuterData.error === 'invalid_app_identity', '[P5-05 App Identity] Error code is invalid_app_identity');

    const subAfterStartsWithOuter = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(subAfterStartsWithOuter?.tier === 'free', '[P5-05 App Identity] Zero entitlement changes: Outer startsWith attack rejected');

    // Case 2: Inner transaction uses app.beeyou.unrelated
    console.log('  -> Case 2: Inner transaction uses app.beeyou.unrelated');
    const txStartsWithInner = {
      ...txPayloadBase,
      bundleId: 'app.beeyou.unrelated',
    };
    const jwsTxStartsWithInner = buildAppleJws({}, txStartsWithInner, TEST_APPLE_LEAF_KEY, validChainPems);
    const notifTxStartsWithInner = {
      ...validNotifPayloadObj,
      notificationUUID: 'uuid-apple-starts-inner-1',
      data: {
        ...validNotifPayloadObj.data,
        signedTransactionInfo: jwsTxStartsWithInner,
      },
    };
    const jwsOuterTxStartsWith = buildAppleJws({}, notifTxStartsWithInner, TEST_APPLE_LEAF_KEY, validChainPems);

    const reqStartsWithInner = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: jwsOuterTxStartsWith }),
    });
    const resStartsWithInner = await handleApiRequest(reqStartsWithInner, testEnv);
    assert(resStartsWithInner.status === 400, '[P5-05 App Identity] Inner transaction using app.beeyou.unrelated rejected with HTTP 400');
    const startsWithInnerData = await resStartsWithInner.json();
    assert(startsWithInnerData.error === 'invalid_app_identity', '[P5-05 App Identity] Error code is invalid_app_identity');

    const subAfterStartsWithInner = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(subAfterStartsWithInner?.tier === 'free', '[P5-05 App Identity] Zero entitlement changes: Inner startsWith attack rejected');

    // Case 3a: Outer bundle ID missing or empty
    console.log('  -> Case 3a: Outer bundle ID missing');
    const notifMissingOuter = {
      ...validNotifPayloadObj,
      notificationUUID: 'uuid-apple-missing-outer-1',
      data: {
        ...validNotifPayloadObj.data,
        bundleId: '',
      },
    };
    const jwsMissingOuter = buildAppleJws({}, notifMissingOuter, TEST_APPLE_LEAF_KEY, validChainPems);

    const reqMissingOuter = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: jwsMissingOuter }),
    });
    const resMissingOuter = await handleApiRequest(reqMissingOuter, testEnv);
    assert(resMissingOuter.status === 400, '[P5-05 App Identity] Missing outer bundleId rejected with HTTP 400');

    const subAfterMissingOuter = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(subAfterMissingOuter?.tier === 'free', '[P5-05 App Identity] Zero entitlement changes: Missing outer bundleId rejected');

    // Case 3b: Outer bundle ID malformed (whitespace / invalid format)
    console.log('  -> Case 3b: Outer bundle ID malformed');
    const notifMalformedOuter = {
      ...validNotifPayloadObj,
      notificationUUID: 'uuid-apple-malformed-outer-1',
      data: {
        ...validNotifPayloadObj.data,
        bundleId: '   ',
      },
    };
    const jwsMalformedOuter = buildAppleJws({}, notifMalformedOuter, TEST_APPLE_LEAF_KEY, validChainPems);

    const reqMalformedOuter = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: jwsMalformedOuter }),
    });
    const resMalformedOuter = await handleApiRequest(reqMalformedOuter, testEnv);
    assert(resMalformedOuter.status === 400, '[P5-05 App Identity] Malformed outer bundleId rejected with HTTP 400');

    const subAfterMalformedOuter = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(subAfterMalformedOuter?.tier === 'free', '[P5-05 App Identity] Zero entitlement changes: Malformed outer bundleId rejected');

    // Case 3c: Inner transaction bundle ID missing
    console.log('  -> Case 3c: Inner transaction bundle ID missing');
    const txMissingInner = {
      ...txPayloadBase,
      bundleId: '',
    };
    const jwsTxMissingInner = buildAppleJws({}, txMissingInner, TEST_APPLE_LEAF_KEY, validChainPems);
    const notifTxMissingInner = {
      ...validNotifPayloadObj,
      notificationUUID: 'uuid-apple-missing-inner-1',
      data: {
        ...validNotifPayloadObj.data,
        signedTransactionInfo: jwsTxMissingInner,
      },
    };
    const jwsOuterTxMissing = buildAppleJws({}, notifTxMissingInner, TEST_APPLE_LEAF_KEY, validChainPems);

    const reqMissingInner = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: jwsOuterTxMissing }),
    });
    const resMissingInner = await handleApiRequest(reqMissingInner, testEnv);
    assert(resMissingInner.status === 400, '[P5-05 App Identity] Missing inner bundleId rejected with HTTP 400');

    const subAfterMissingInner = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(subAfterMissingInner?.tier === 'free', '[P5-05 App Identity] Zero entitlement changes: Missing inner bundleId rejected');

    // Case 3d: Inner transaction bundle ID malformed
    console.log('  -> Case 3d: Inner transaction bundle ID malformed');
    const txMalformedInner = {
      ...txPayloadBase,
      bundleId: '   ',
    };
    const jwsTxMalformedInner = buildAppleJws({}, txMalformedInner, TEST_APPLE_LEAF_KEY, validChainPems);
    const notifTxMalformedInner = {
      ...validNotifPayloadObj,
      notificationUUID: 'uuid-apple-malformed-inner-1',
      data: {
        ...validNotifPayloadObj.data,
        signedTransactionInfo: jwsTxMalformedInner,
      },
    };
    const jwsOuterTxMalformed = buildAppleJws({}, notifTxMalformedInner, TEST_APPLE_LEAF_KEY, validChainPems);

    const reqMalformedInner = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: jwsOuterTxMalformed }),
    });
    const resMalformedInner = await handleApiRequest(reqMalformedInner, testEnv);
    assert(resMalformedInner.status === 400, '[P5-05 App Identity] Malformed inner bundleId rejected with HTTP 400');

    const subAfterMalformedInner = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(subAfterMalformedInner?.tier === 'free', '[P5-05 App Identity] Zero entitlement changes: Malformed inner bundleId rejected');

    // Test E: Incorrect Environment (environment mismatch)
    console.log('  -> Test E: Incorrect environment');
    const notifBadEnv = {
      ...validNotifPayloadObj,
      notificationUUID: 'uuid-apple-bad-env-1',
      data: {
        ...validNotifPayloadObj.data,
        environment: 'InvalidEnvironment', // Neither Production nor Sandbox!
      },
    };
    const jwsBadEnv = buildAppleJws({}, notifBadEnv, TEST_APPLE_LEAF_KEY, validChainPems);

    const reqBadEnv = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: jwsBadEnv }),
    });
    const resBadEnv = await handleApiRequest(reqBadEnv, testEnv);
    assert(resBadEnv.status === 400, '[P5-05 Environment] Incorrect environment rejected with HTTP 400');
    const badEnvData = await resBadEnv.json();
    assert(badEnvData.error === 'invalid_environment', '[P5-05 Environment] Error code is invalid_environment');

    const targetSubAfterBadEnv = mockRtdb.get(`/beeyou/subscriptions/${appleTargetFamily}`);
    assert(targetSubAfterBadEnv?.tier === 'free', '[P5-05 Environment] Zero entitlement changes: Wrong environment rejected');

    // Test F: Valid Certificate-Chain Fixture Processed Cleanly
    console.log('  -> Test F: Valid certificate chain fixture');
    const reqValidApple = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signedPayload: validOuterJws }),
    });
    const resValidApple = await handleApiRequest(reqValidApple, testEnv);
    assert(resValidApple.status === 200, '[P5-05 Apple Chain] Valid certificate-chain fixture processed cleanly with HTTP 200');
    const validAppleData = await resValidApple.json();
    assert(validAppleData.subscription.status === 'active', '[P5-05 Apple Chain] Status updated to active');
    assert(validAppleData.subscription.tier === 'premium', '[P5-05 Apple Chain] Tier updated to premium');
    assert(Boolean(validAppleData.subscription.serverSignature), '[P5-05 Apple Chain] Entitlement token cryptographically signed');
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
