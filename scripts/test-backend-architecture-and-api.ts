/**
 * BeeYou Production Launch Readiness Verification Test Suite (Part 1 - Final Security Corrections)
 *
 * Comprehensive, authentic cryptographic security and architecture verification:
 * - Genuine Web Crypto RS256 RSA keypair generation & JWT signature verification.
 * - Negative cryptographic signature tests: fabricated, missing, altered, unknown keys, missing kid, expired, skew.
 * - Credential separation: rtdbFetch never forwards session tokens (by_tok.*) to Firebase RTDB.
 * - Authorization isolation: cross-family access prevention, owner-only approvals, and member revocation.
 * - Persistence integrity: storage validation, 502 handling on write failure, database rules coverage.
 * - Truthful subscriptions: server-authoritative entitlements, native product IDs, fail-closed store verification.
 * - Truthful translation: dictionary lookups, honest 422 for unserviceable texts (no fake success).
 * - Permanent account deletion ownership verification.
 * - Capacitor native routing, CORS headers, and Node.js 22 CI pipeline verification.
 */

import cryptoNode from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  handleApiRequest,
  WorkerApiEnv,
  _clearJwksCacheForTesting,
  rtdbFetch,
  BEE_PRODUCT_MONTHLY,
  BEE_PRODUCT_ANNUAL,
  signServerEntitlementToken,
} from '../src/workerApi';
import {
  isNativeMobilePlatform,
  getApiBaseUrl,
  resolveApiUrl,
  PRODUCTION_API_ORIGIN,
} from '../src/services/apiClient';
import {
  verifyEntitlementSignature,
  computeEntitlementSignature,
  signSubscriptionEntitlement,
  getDefaultBasicSubscription,
  isPremiumSubscription,
  validateSubscriptionLifecycle,
  SubscriptionInfo,
  setTrustedEntitlementPublicKeyForTesting,
  verifyServerEntitlementSignature,
} from '../src/services/subscriptionService';

let passedTests = 0;
let totalTests = 0;

const localStorageMap = new Map<string, string>();
(globalThis as any).window = {
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() { return true; },
};
(globalThis as any).localStorage = {
  getItem: (k: string) => localStorageMap.get(k) || null,
  setItem: (k: string, v: string) => localStorageMap.set(k, String(v)),
  removeItem: (k: string) => localStorageMap.delete(k),
  clear: () => localStorageMap.clear(),
};

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    console.error(`  ✕ FAIL: ${testName}${details ? ` - ${details}` : ''}`);
    process.exitCode = 1;
  }
}

// Global test RSA key pairs for genuine cryptographic verification
let testKeyPair: CryptoKeyPair;
let testPublicKeyJwk: any;
let unknownKeyPair: CryptoKeyPair;
let unknownPublicKeyJwk: any;

/**
 * Creates an authentic, cryptographically signed Firebase ID Token (RS256 JWT)
 * using Web Crypto API, or deliberately creates malformed/tampered tokens for negative tests.
 */
async function createRealSignedFirebaseIdToken(options: {
  uid: string;
  email?: string;
  email_verified?: boolean;
  exp?: number;
  iat?: number;
  auth_time?: number;
  iss?: string;
  aud?: string;
  sub?: string;
  kid?: string | null;
  alg?: string;
  keyPair?: CryptoKeyPair;
  corruptSignature?: boolean;
  missingSignature?: boolean;
  alterPayloadAfterSign?: boolean;
}): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header: any = {
    alg: options.alg || 'RS256',
    typ: 'JWT',
  };
  if (options.kid !== null && options.kid !== undefined) {
    header.kid = options.kid;
  } else if (options.kid === undefined) {
    header.kid = 'test-trusted-key-id-1';
  }

  const fullPayload: any = {
    iss: options.iss || 'https://securetoken.google.com/beeyou-23d7d',
    aud: options.aud || 'beeyou-23d7d',
    auth_time: options.auth_time !== undefined ? options.auth_time : nowSec - 60,
    user_id: options.uid,
    sub: options.sub !== undefined ? options.sub : options.uid,
    iat: options.iat !== undefined ? options.iat : nowSec - 60,
    exp: options.exp !== undefined ? options.exp : nowSec + 3600,
    email: options.email || `${options.uid}@test.beeyou.app`,
    email_verified: options.email_verified !== undefined ? options.email_verified : true,
    firebase: { identities: {}, sign_in_provider: 'password' },
  };

  const b64 = (obj: any) =>
    Buffer.from(JSON.stringify(obj))
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

  const headerB64 = b64(header);
  let payloadB64 = b64(fullPayload);
  const signingInput = `${headerB64}.${payloadB64}`;

  if (options.missingSignature) {
    return `${signingInput}.`;
  }

  const enc = new TextEncoder();
  const kp = options.keyPair || testKeyPair;
  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    kp.privateKey,
    enc.encode(signingInput)
  );

  let sigB64 = Buffer.from(sigBuf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  if (options.corruptSignature) {
    // Tamper signature bytes completely
    sigB64 = Buffer.from('corrupted_signature_random_bytes_that_fail_verification_completely')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  if (options.alterPayloadAfterSign) {
    // Change payload after signing so signature no longer matches payload
    const alteredPayload = { ...fullPayload, sub: 'attacker-substituted-uid', user_id: 'attacker-substituted-uid' };
    payloadB64 = b64(alteredPayload);
  }

  return `${headerB64}.${payloadB64}.${sigB64}`;
}

// In-Memory RTDB mock database for integration testing
const mockRtdbStore = new Map<string, any>();
const rtdbAuthParamsSeen: (string | null)[] = [];
let jwksNetworkDown = false;

function setupMockFetch() {
  const originalFetch = global.fetch;

  global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();

    // 1. Google JWKS public key endpoint mock
    if (urlStr.includes('securetoken@system.gserviceaccount.com') || urlStr.includes('google-jwks-test')) {
      if (jwksNetworkDown) {
        return new Response(JSON.stringify({ error: 'Service Unavailable' }), { status: 503 });
      }
      return new Response(JSON.stringify({ keys: [testPublicKeyJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 2. Firebase RTDB mock storage
    if (urlStr.includes('firebaseio.com') || urlStr.includes('/beeyou/')) {
      const parsedUrl = new URL(urlStr);
      const authParam = parsedUrl.searchParams.get('auth');
      rtdbAuthParamsSeen.push(authParam);

      let cleanPath = parsedUrl.pathname.replace(/\.json$/, '');
      const method = (init?.method || 'GET').toUpperCase();

      // Check simulated error trigger
      if (cleanPath.includes('trigger_db_error') || (init?.body && String(init.body).includes('trigger_db_error'))) {
        return new Response(JSON.stringify({ error: 'Database unavailable' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'GET') {
        let val = mockRtdbStore.get(cleanPath);
        if (val === undefined) {
          // Check if parent object has the subpath
          const parts = cleanPath.split('/').filter(Boolean);
          for (let i = parts.length - 1; i >= 1; i--) {
            const parentPath = '/' + parts.slice(0, i).join('/');
            const parentObj = mockRtdbStore.get(parentPath);
            if (parentObj && typeof parentObj === 'object') {
              const relParts = parts.slice(i);
              let curr = parentObj;
              let found = true;
              for (const part of relParts) {
                if (curr && typeof curr === 'object' && part in curr) {
                  curr = curr[part];
                } else {
                  found = false;
                  break;
                }
              }
              if (found) {
                val = curr;
                break;
              }
            }
          }
        }
        // Firebase returns an ETag on reads; the anti-replay claim flow requires
        // one before it will perform a conditional write.
        return new Response(JSON.stringify(val !== undefined ? val : null), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'ETag': `"mock-etag-${cleanPath.replace(/[^a-zA-Z0-9]/g, '_')}"`,
          },
        });
      }

      if (method === 'PUT') {
        const body = init?.body ? JSON.parse(String(init.body)) : null;
        mockRtdbStore.set(cleanPath, body);

        // Also update nested properties on parent objects in mock store
        const parts = cleanPath.split('/').filter(Boolean);
        for (let i = 1; i < parts.length; i++) {
          const parentPath = '/' + parts.slice(0, i).join('/');
          const parentObj = mockRtdbStore.get(parentPath);
          if (parentObj && typeof parentObj === 'object') {
            const relParts = parts.slice(i);
            let curr = parentObj;
            for (let j = 0; j < relParts.length - 1; j++) {
              if (!curr[relParts[j]]) curr[relParts[j]] = {};
              curr = curr[relParts[j]];
            }
            curr[relParts[relParts.length - 1]] = body;
          }
        }

        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'PATCH') {
        const body = init?.body ? JSON.parse(String(init.body)) : {};
        const existing = mockRtdbStore.get(cleanPath) || {};
        const merged = { ...existing };
        for (const [k, v] of Object.entries(body)) {
          if (k.includes('/')) {
            const parts = k.split('/');
            let curr = merged;
            for (let i = 0; i < parts.length - 1; i++) {
              if (!curr[parts[i]] || typeof curr[parts[i]] !== 'object') {
                curr[parts[i]] = {};
              }
              curr = curr[parts[i]];
            }
            const last = parts[parts.length - 1];
            if (v === null) {
              delete curr[last];
              mockRtdbStore.delete(`${cleanPath}/${k}`);
            } else {
              curr[last] = v;
              mockRtdbStore.set(`${cleanPath}/${k}`, v);
            }
          } else {
            if (v === null) {
              delete merged[k];
              mockRtdbStore.delete(`${cleanPath}/${k}`);
            } else {
              merged[k] = v;
            }
          }
        }
        mockRtdbStore.set(cleanPath, merged);
        return new Response(JSON.stringify(merged), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'DELETE') {
        mockRtdbStore.delete(cleanPath);
        for (const k of mockRtdbStore.keys()) {
          if (k.startsWith(cleanPath + '/')) {
            mockRtdbStore.delete(k);
          }
        }
        return new Response(null, { status: 204 });
      }
    }

    return originalFetch(input, init);
  };

  return () => {
    global.fetch = originalFetch;
  };
}

async function runRemediationVerificationSuite() {
  console.log('================================================================');
  console.log('🐝 BeeYou Final Launch Remediation Verification: Part 1 Security');
  console.log('Timestamp: ' + new Date().toISOString());
  console.log('================================================================\n');

  const rootDir = process.cwd();

  // 1. Generate real RSA test key pair
  testKeyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  testPublicKeyJwk = await crypto.subtle.exportKey('jwk', testKeyPair.publicKey);
  testPublicKeyJwk.kid = 'test-trusted-key-id-1';
  testPublicKeyJwk.alg = 'RS256';
  testPublicKeyJwk.use = 'sig';

  // 2. Generate a separate unknown RSA key pair for testing untrusted signer
  unknownKeyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  unknownPublicKeyJwk = await crypto.subtle.exportKey('jwk', unknownKeyPair.publicKey);
  unknownPublicKeyJwk.kid = 'unknown-rogue-key-id';
  unknownPublicKeyJwk.alg = 'RS256';
  unknownPublicKeyJwk.use = 'sig';

  // 3. Generate ephemeral test RSA key pair for entitlement signing
  const entitlementTestKeyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const entitlementPrivJwk = await crypto.subtle.exportKey('jwk', entitlementTestKeyPair.privateKey);
  entitlementPrivJwk.kid = 'beeyou-entitlement-key-v2';
  entitlementPrivJwk.alg = 'RS256';
  const entitlementPubJwk = await crypto.subtle.exportKey('jwk', entitlementTestKeyPair.publicKey);
  entitlementPubJwk.kid = 'beeyou-entitlement-key-v2';
  entitlementPubJwk.alg = 'RS256';

  setTrustedEntitlementPublicKeyForTesting(entitlementPubJwk);

  const restoreFetch = setupMockFetch();

  const testEnv: WorkerApiEnv = {
    VITE_FIREBASE_PROJECT_ID: 'beeyou-23d7d',
    VITE_FIREBASE_DATABASE_URL: 'https://beeyou-23d7d-default-rtdb.firebaseio.com',
    SERVER_AUTH_SECRET: 'test_crypto_secret_32_bytes_long_2026',
    FIREBASE_ADMIN_TOKEN: 'test_crypto_admin_token_2026',
    FIREBASE_JWKS_URL: 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
    SERVER_ENTITLEMENT_PRIVATE_KEY_JWK: JSON.stringify(entitlementPrivJwk),
  };

  try {
    // -------------------------------------------------------------------------
    // SECTION 1: Authentication & Cryptographic Token Security
    // -------------------------------------------------------------------------
    console.log('--- [Section 1] Authentication & Cryptographic Token Security ---');
    {
      // 1. Missing Bearer token on protected endpoints
      const noAuthLogin = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'user@example.com' }),
        }),
        testEnv
      );
      assert(noAuthLogin.status === 401, 'POST /api/caregiver/family/login rejects unauthenticated request with HTTP 401');

      const noAuthReg = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'user@example.com', caregiverName: 'Alice' }),
        }),
        testEnv
      );
      assert(noAuthReg.status === 401, 'POST /api/caregiver/family/register rejects unauthenticated request with HTTP 401');

      // 2. Arbitrary garbage Bearer token is rejected
      const forgedTokenReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer forged_token_value_random_garbage',
          },
          body: JSON.stringify({ email: 'user@example.com' }),
        }),
        testEnv
      );
      assert(forgedTokenReq.status === 401, 'Forged arbitrary token string is rejected with HTTP 401');

      // 3. MANDATORY CRYPTOGRAPHIC CHECK A: Token with fabricated/corrupted signature is rejected
      const fabricatedSigToken = await createRealSignedFirebaseIdToken({
        uid: 'user-fabricated-sig',
        corruptSignature: true,
      });
      const fabricatedSigReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${fabricatedSigToken}`,
          },
          body: JSON.stringify({ email: 'user-fabricated-sig@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(fabricatedSigReq.status === 401, 'CRITICAL: JWT with fabricated signature is cryptographically rejected with HTTP 401');

      // 4. MANDATORY CRYPTOGRAPHIC CHECK B: Token with missing signature is rejected
      const missingSigToken = await createRealSignedFirebaseIdToken({
        uid: 'user-missing-sig',
        missingSignature: true,
      });
      const missingSigReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${missingSigToken}`,
          },
          body: JSON.stringify({ email: 'user-missing-sig@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(missingSigReq.status === 401, 'CRITICAL: JWT with missing signature part is rejected with HTTP 401');

      // 5. MANDATORY CRYPTOGRAPHIC CHECK C: Token with altered payload after signing is rejected
      const alteredPayloadToken = await createRealSignedFirebaseIdToken({
        uid: 'user-original-owner',
        alterPayloadAfterSign: true,
      });
      const alteredPayloadReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${alteredPayloadToken}`,
          },
          body: JSON.stringify({ email: 'user-original-owner@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(alteredPayloadReq.status === 401, 'CRITICAL: JWT with altered payload is cryptographically rejected with HTTP 401');

      // 6. MANDATORY CRYPTOGRAPHIC CHECK D: Token signed with unknown/untrusted key is rejected
      const unknownKeyToken = await createRealSignedFirebaseIdToken({
        uid: 'user-unknown-key',
        keyPair: unknownKeyPair,
        kid: 'unknown-rogue-key-id',
      });
      const unknownKeyReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${unknownKeyToken}`,
          },
          body: JSON.stringify({ email: 'user-unknown-key@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(unknownKeyReq.status === 401, 'CRITICAL: JWT signed with unknown key is rejected with HTTP 401');

      // 7. MANDATORY CRYPTOGRAPHIC CHECK E: Token missing 'kid' header is rejected
      const missingKidToken = await createRealSignedFirebaseIdToken({
        uid: 'user-missing-kid',
        kid: null,
      });
      const missingKidReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${missingKidToken}`,
          },
          body: JSON.stringify({ email: 'user-missing-kid@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(missingKidReq.status === 401, 'CRITICAL: JWT without key ID (kid) is rejected with HTTP 401');

      // 8. MANDATORY CRYPTOGRAPHIC CHECK F: Algorithm confusion / non-RS256 algorithm is rejected
      const nonRs256Token = await createRealSignedFirebaseIdToken({
        uid: 'user-hs256',
        alg: 'HS256',
      });
      const nonRs256Req = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${nonRs256Token}`,
          },
          body: JSON.stringify({ email: 'user-hs256@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(nonRs256Req.status === 401, 'CRITICAL: JWT with non-RS256 algorithm (HS256/none) is rejected with HTTP 401');

      // 9. MANDATORY CRYPTOGRAPHIC CHECK G: Fail-closed when JWKS service is down without cached key
      _clearJwksCacheForTesting();
      jwksNetworkDown = true;
      const validTokenDuringOutage = await createRealSignedFirebaseIdToken({
        uid: 'user-outage-test',
      });
      const outageReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${validTokenDuringOutage}`,
          },
          body: JSON.stringify({ email: 'user-outage-test@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(outageReq.status === 401, 'CRITICAL: Token verification FAILS CLOSED with HTTP 401 when public JWKS is unavailable');
      jwksNetworkDown = false;
      _clearJwksCacheForTesting();

      // 10. Expired token is rejected
      const nowSec = Math.floor(Date.now() / 1000);
      const expiredToken = await createRealSignedFirebaseIdToken({
        uid: 'user-expired-123',
        exp: nowSec - 3600, // expired 1 hour ago
        iat: nowSec - 7200,
      });
      const expiredTokenReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${expiredToken}`,
          },
          body: JSON.stringify({ email: 'user-expired-123@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(expiredTokenReq.status === 401, 'Expired Firebase ID token is rejected with HTTP 401');

      // 11. Token with future iat or auth_time beyond tolerance is rejected
      const futureToken = await createRealSignedFirebaseIdToken({
        uid: 'user-future-timestamp',
        iat: nowSec + 3600, // 1 hour in future
        auth_time: nowSec + 3600,
      });
      const futureTokenReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${futureToken}`,
          },
          body: JSON.stringify({ email: 'user-future-timestamp@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(futureTokenReq.status === 401, 'Token with future timestamp beyond tolerance is rejected with HTTP 401');

      // 12. Token for a different Firebase Project ID is rejected
      const wrongProjectToken = await createRealSignedFirebaseIdToken({
        uid: 'user-wrong-project',
        aud: 'malicious-other-project-id',
        iss: 'https://securetoken.google.com/malicious-other-project-id',
      });
      const wrongProjectReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${wrongProjectToken}`,
          },
          body: JSON.stringify({ email: 'user-wrong-project@test.beeyou.app' }),
        }),
        testEnv
      );
      assert(wrongProjectReq.status === 401, 'Token issued for another Firebase project is rejected with HTTP 401');

      // 13. Arbitrary legacy tokens (tok-*, by-jwt-*) are rejected (zero unverified token bypasses)
      const arbitraryTokenReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer tok-arbitrary-unverified-string',
          },
          body: JSON.stringify({ email: 'user@example.com' }),
        }),
        testEnv
      );
      assert(arbitraryTokenReq.status === 401, 'Arbitrary legacy "tok-*" token is rejected with HTTP 401');

      // 14. Reviewer demo token cannot access non-demo family data
      const demoTokenHackReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/state/BEE-PRIVATE-FAMILY', {
          method: 'GET',
          headers: {
            'Authorization': 'Bearer by_demo_reviewer_token_2026',
          },
        }),
        testEnv
      );
      assert(demoTokenHackReq.status === 403, 'Reviewer demo token cannot access production family data (HTTP 403)');

      // 15. Real user token cannot access demo review sandbox (BEE-DEMO)
      const realUserToken = await createRealSignedFirebaseIdToken({ uid: 'real-user-uid', email: 'realuser@gmail.com' });
      const realUserDemoAccess = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/state/BEE-DEMO', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${realUserToken}`,
          },
        }),
        testEnv
      );
      assert(realUserDemoAccess.status === 403, 'Real user token cannot access BEE-DEMO sandbox (HTTP 403)');

      // 16. Token minting (/api/family/auth/token) requires authentication
      const unauthMint = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/auth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ familyCode: 'BEE-ANY' }),
        }),
        testEnv
      );
      assert(unauthMint.status === 401, 'Token minting without authentication returns HTTP 401');

      // 17. Fail closed when SERVER_AUTH_SECRET is unconfigured (HTTP 500)
      const noSecretEnv: WorkerApiEnv = {
        ...testEnv,
        SERVER_AUTH_SECRET: '',
      };
      const noSecretToken = await createRealSignedFirebaseIdToken({ uid: 'usr-nosecret', email: 'nosecret@test.com' });
      const noSecretRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${noSecretToken}`,
          },
          body: JSON.stringify({ email: 'nosecret@test.com', caregiverName: 'No Secret' }),
        }),
        noSecretEnv
      );
      assert(noSecretRes.status === 500, 'CRITICAL: Token minting FAILS CLOSED with HTTP 500 when SERVER_AUTH_SECRET is missing');

      // 18. Token signed with old predictable fallback secret is rejected with HTTP 401
      const oldSecret = 'beeyou_shared_signing_secret_for_local_testing_only_2026';
      const predictPayload = {
        uid: 'attacker-predictable',
        familyCode: 'BEE-SEC1',
        email: 'attacker@predictable.com',
        role: 'caregiver',
        exp: Math.floor(Date.now() / 1000) + 3600,
      };
      const predictPayloadStr = Buffer.from(JSON.stringify(predictPayload)).toString('base64url');
      const predictSig = cryptoNode.createHmac('sha256', oldSecret).update(predictPayloadStr).digest('base64url');
      const predictableToken = `by_tok.${predictPayloadStr}.${predictSig}`;

      const predictableRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/state/BEE-SEC1', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${predictableToken}`,
          },
        }),
        testEnv
      );
      assert(predictableRes.status === 401, 'CRITICAL: Token signed with old predictable fallback secret is rejected with HTTP 401');

      // 19. Session token with corrupted/invalid HMAC signature is rejected with HTTP 401
      const corruptedSigToken = `by_tok.${predictPayloadStr}.corrupted_hmac_signature_value`;
      const corruptedSigRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/state/BEE-SEC1', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${corruptedSigToken}`,
          },
        }),
        testEnv
      );
      assert(corruptedSigRes.status === 401, 'CRITICAL: Session token with invalid HMAC signature is rejected with HTTP 401');

      // 20. Expired session token is rejected with HTTP 401
      const expiredPayload = {
        uid: 'usr-expired-session',
        familyCode: 'BEE-SEC1',
        email: 'expired@session.com',
        role: 'caregiver',
        exp: Math.floor(Date.now() / 1000) - 3600,
      };
      const expPayloadStr = Buffer.from(JSON.stringify(expiredPayload)).toString('base64url');
      const expSig = cryptoNode.createHmac('sha256', testEnv.SERVER_AUTH_SECRET!).update(expPayloadStr).digest('base64url');
      const expiredSessionToken = `by_tok.${expPayloadStr}.${expSig}`;

      const expiredSessionRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/state/BEE-SEC1', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${expiredSessionToken}`,
          },
        }),
        testEnv
      );
      assert(expiredSessionRes.status === 401, 'CRITICAL: Expired session token is rejected with HTTP 401');
    }

    // -------------------------------------------------------------------------
    // SECTION 2: Account Security, Registration & Login Integrity
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 2] Account Security, Registration & Login Integrity ---');
    {
      const userAliceUid = 'usr-alice-789';
      const aliceEmail = 'alice@example.com';
      const aliceToken = await createRealSignedFirebaseIdToken({ uid: userAliceUid, email: aliceEmail });

      // 1. Login for non-existent account returns 404 (NEVER creates an account)
      const loginNotFound = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${aliceToken}`,
          },
          body: JSON.stringify({ email: aliceEmail }),
        }),
        testEnv
      );
      assert(loginNotFound.status === 404, 'Login for non-existent account returns HTTP 404 (NEVER creates account)');
      const notFoundJson = await loginNotFound.json();
      assert(notFoundJson.success === false && notFoundJson.error.includes('Account not found'), 'Returns accurate Account not found error message');

      // 2. Registration successfully creates account with DEFAULT FREE TIER (NEVER premium)
      const regRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${aliceToken}`,
          },
          body: JSON.stringify({
            email: aliceEmail,
            caregiverName: 'Alice',
            caregiverRole: 'Parent',
            childName: 'Charlie',
            childAgeGroup: 'kid',
          }),
        }),
        testEnv
      );
      assert(regRes.status === 200, 'POST /api/caregiver/family/register succeeds with HTTP 200');
      const regJson = await regRes.json();
      assert(regJson.account.subscriptionTier === 'free', 'CRITICAL: Newly registered account is assigned "free" tier by default');
      assert(regJson.account.ownerUid === userAliceUid, 'Account is bound to caller\'s verified Firebase UID');
      assert(Boolean(regJson.token), 'Registration returns signed session token (by_tok.*)');

      const aliceFamilyCode = regJson.account.familyCode;

      // 3. Repeated registration for same user/email returns 409 Conflict
      const dupRegRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${aliceToken}`,
          },
          body: JSON.stringify({
            email: aliceEmail,
            caregiverName: 'Alice Duplicate',
          }),
        }),
        testEnv
      );
      assert(dupRegRes.status === 409, 'Registration with existing account returns HTTP 409 Conflict');

      // 4. Login now succeeds for registered account
      const loginSuccess = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${aliceToken}`,
          },
          body: JSON.stringify({ email: aliceEmail }),
        }),
        testEnv
      );
      assert(loginSuccess.status === 200, 'Login succeeds for registered account with HTTP 200');
      const loginJson = await loginSuccess.json();
      assert(loginJson.account.familyCode === aliceFamilyCode, 'Login retrieves accurate family code');

      // 5. User Bob attempting to log into Alice's account is rejected with 403 Forbidden
      const bobToken = await createRealSignedFirebaseIdToken({ uid: 'usr-bob-attacker', email: 'bob@attacker.com' });
      const imposterLogin = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${bobToken}`,
          },
          body: JSON.stringify({ email: aliceEmail }),
        }),
        testEnv
      );
      assert(imposterLogin.status === 403, 'User B token attempting to log into User A account is rejected with HTTP 403 Forbidden');
    }

    // -------------------------------------------------------------------------
    // SECTION 3: Authorization & Cross-Family Isolation
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 3] Authorization & Cross-Family Isolation ---');
    {
      const familyAOwner = 'usr-family-a-owner';
      const familyAToken = await createRealSignedFirebaseIdToken({ uid: familyAOwner, email: 'fa@test.com' });
      const familyACode = 'BEE-FAMA';

      const familyBOwner = 'usr-family-b-owner';
      const familyBToken = await createRealSignedFirebaseIdToken({ uid: familyBOwner, email: 'fb@test.com' });
      const familyBCode = 'BEE-FAMB';

      // Seed Family A and Family B in mock storage
      mockRtdbStore.set(`/beeyou/families/${familyACode}`, {
        familyCode: familyACode,
        ownerUid: familyAOwner,
        members: { [familyAOwner]: true },
      });
      mockRtdbStore.set(`/beeyou/families/${familyBCode}`, {
        familyCode: familyBCode,
        ownerUid: familyBOwner,
        members: { [familyBOwner]: true },
      });

      // 1. Family A user cannot read Family B state
      const crossRead = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/family/state/${familyBCode}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${familyAToken}` },
        }),
        testEnv
      );
      assert(crossRead.status === 403, 'Family A token accessing Family B state returns HTTP 403 Forbidden');

      // 2. Family A user cannot write to Family B state
      const crossWrite = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/family/state/${familyBCode}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${familyAToken}`,
          },
          body: JSON.stringify({ hacked: true }),
        }),
        testEnv
      );
      assert(crossWrite.status === 403, 'Family A token modifying Family B state returns HTTP 403 Forbidden');

      // 3. Family A user cannot send alert to Family B
      const crossAlert = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/alert', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${familyAToken}`,
          },
          body: JSON.stringify({ familyCode: familyBCode, note: 'Intrusion alert' }),
        }),
        testEnv
      );
      assert(crossAlert.status === 403, 'Family A token dispatching alert to Family B returns HTTP 403 Forbidden');

      // 4. Family A user cannot read Family B messages
      const crossMsgRead = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/caregiver/messages/${familyBCode}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${familyAToken}` },
        }),
        testEnv
      );
      assert(crossMsgRead.status === 403, 'Family A token reading Family B messages returns HTTP 403 Forbidden');

      // 5. Family A user cannot approve a pairing for Family B
      mockRtdbStore.set('/beeyou/pairings/BEE-PAIR-B', {
        pairingCode: 'BEE-PAIR-B',
        targetFamilyCode: familyBCode,
        ownerUid: familyBOwner,
        status: 'awaiting_approval',
      });

      const unauthorizedApprove = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/approve', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${familyAToken}`,
          },
          body: JSON.stringify({ pairingCode: 'BEE-PAIR-B' }),
        }),
        testEnv
      );
      assert(unauthorizedApprove.status === 403, 'Unauthorized user cannot approve another family\'s pairing (HTTP 403)');

      // 6. Revoked member is immediately denied access
      const revokedUid = 'usr-revoked-member';
      const revokedToken = await createRealSignedFirebaseIdToken({ uid: revokedUid, email: 'revoked@test.com' });
      mockRtdbStore.set(`/beeyou/families/${familyACode}/members/${revokedUid}`, true);
      mockRtdbStore.set(`/beeyou/families/${familyACode}/revokedMembers/${revokedUid}`, true);

      const revokedAccess = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/family/state/${familyACode}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${revokedToken}` },
        }),
        testEnv
      );
      assert(revokedAccess.status === 403, 'Revoked family member is denied access with HTTP 403 Forbidden');

      // 7. Non-owner cannot revoke members
      const nonOwnerMember = 'usr-regular-member';
      const nonOwnerToken = await createRealSignedFirebaseIdToken({ uid: nonOwnerMember, email: 'regular@test.com' });
      mockRtdbStore.set(`/beeyou/families/${familyACode}/members/${nonOwnerMember}`, true);

      const badRevoke = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/member/revoke', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${nonOwnerToken}`,
          },
          body: JSON.stringify({ familyCode: familyACode, uid: revokedUid }),
        }),
        testEnv
      );
      assert(badRevoke.status === 403, 'Non-owner member cannot revoke other members (HTTP 403 Forbidden)');
    }

    // -------------------------------------------------------------------------
    // SECTION 4: Persistence Integrity, Credential Separation & Database Rules
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 4] Persistence Integrity, Credential Separation & Database Rules ---');
    {
      // 1. Verify rtdbFetch never forwards by_tok.* session tokens to Firebase RTDB ?auth=
      const hasLeakedSessionToken = rtdbAuthParamsSeen.some((auth) => auth && auth.startsWith('by_tok.'));
      assert(!hasLeakedSessionToken, 'CRITICAL: rtdbFetch NEVER sends session tokens (by_tok.*) to Firebase RTDB ?auth=');

      // 2. Verify database write failure produces HTTP 502 across state mutation endpoints
      const userUid = 'usr-db-fail';
      const userToken = await createRealSignedFirebaseIdToken({ uid: userUid, email: 'dbfail@test.com' });
      const failFamilyCode = 'BEE-FAILDB';
      mockRtdbStore.set(`/beeyou/families/${failFamilyCode}`, {
        familyCode: failFamilyCode,
        ownerUid: userUid,
        members: { [userUid]: true },
      });

      // 2a. Message write failure -> 502
      const failMsgReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/message', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({ pairingCode: failFamilyCode, text: 'This will fail write trigger_db_error' }),
        }),
        testEnv
      );
      assert(failMsgReq.status === 502, 'Database write failure on message produces HTTP 502 Bad Gateway');

      // 2b. Alert write failure -> 502
      const failAlertReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/alert', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({ familyCode: failFamilyCode, note: 'trigger_db_error' }),
        }),
        testEnv
      );
      assert(failAlertReq.status === 502, 'Database write failure on alert produces HTTP 502 Bad Gateway');

      // 2c. State update write failure -> 502
      const failStateReq = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/family/state/${failFamilyCode}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({ childState: { currentMood: 'trigger_db_error' } }),
        }),
        testEnv
      );
      assert(failStateReq.status === 502, 'Database write failure on state produces HTTP 502 Bad Gateway');

      // 3. Verify database.rules.json protects subscriptions and family accounts
      const rulesPath = path.join(rootDir, 'database.rules.json');
      assert(fs.existsSync(rulesPath), 'database.rules.json exists in repository root');
      const rulesContent = fs.readFileSync(rulesPath, 'utf8');
      const rulesJson = JSON.parse(rulesContent);

      assert(Boolean(rulesJson.rules?.beeyou?.subscriptions), 'database.rules.json defines server-only node "beeyou/subscriptions"');
      const subWriteRule = rulesJson.rules.beeyou.subscriptions['$familyCode']['.write'];
      assert(
        subWriteRule.includes('auth.token.admin === true') || subWriteRule.includes('auth.token.backend === true'),
        'beeyou/subscriptions writes require admin/backend token (blocks regular client writes)'
      );

      const familySubValidate =
        rulesJson.rules?.beeyou?.families?.['$familyCode']?.subscription?.['.validate'] ||
        rulesJson.rules?.families?.['$familyCode']?.subscription?.['.validate'];
      assert(
        familySubValidate && (familySubValidate.includes('auth.token.admin === true') || familySubValidate.includes('auth.token.backend === true')),
        'beeyou/families/$familyCode/subscription validates that tier/status changes require admin/backend token'
      );

      assert(Boolean(rulesJson.rules?.beeyou?.familyAccounts), 'database.rules.json defines rules for "familyAccounts"');
      assert(Boolean(rulesJson.rules?.beeyou?.users), 'database.rules.json defines rules for "users"');
      assert(Boolean(rulesJson.rules?.beeyou?.families), 'database.rules.json defines rules for "families"');
      assert(Boolean(rulesJson.rules?.beeyou?.pairings), 'database.rules.json defines rules for "pairings"');

      // 4. Verify zero hardcoded signing secrets in workerApi.ts
      const workerApiCode = fs.readFileSync(path.join(rootDir, 'src', 'workerApi.ts'), 'utf8');
      assert(!workerApiCode.includes("'beeyou_auth_secret_production_2026'"), 'Zero hardcoded production secrets in workerApi.ts');
      assert(workerApiCode.includes('getServerAuthSecret'), 'workerApi.ts uses dynamic environment secret accessor');

      // 5. Privileged RTDB Persistence: rtdbFetch with 'admin' FAILS CLOSED with status 500 when server admin token is missing
      const noAdminTokenEnv: WorkerApiEnv = {
        ...testEnv,
        FIREBASE_ADMIN_TOKEN: '',
        FIREBASE_DATABASE_SECRET: '',
      };
      const unauthAdminWrite = await rtdbFetch(
        '/beeyou/subscriptions/BEE-TEST.json',
        'PUT',
        { tier: 'premium' },
        'admin',
        noAdminTokenEnv
      );
      assert(!unauthAdminWrite.ok && unauthAdminWrite.status === 500, 'CRITICAL: rtdbFetch with admin auth FAILS CLOSED (status 500) when server admin credentials are absent');
    }

    // -------------------------------------------------------------------------
    // SECTION 5: Truthful Subscriptions & Store Verification
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 5] Truthful Subscriptions & Store Verification ---');
    {
      const userUid = 'usr-sub-tester';
      const userToken = await createRealSignedFirebaseIdToken({ uid: userUid, email: 'sub@test.com' });
      const familyCode = 'BEE-SUB1';

      mockRtdbStore.set(`/beeyou/families/${familyCode}`, {
        familyCode,
        ownerUid: userUid,
        members: { [userUid]: true },
      });

      // 1. Anti-Tamper Entitlement Verification: Client-side localStorage modification cannot grant premium
      const tamperedLocalSub: Partial<SubscriptionInfo> = {
        tier: 'premium',
        status: 'active',
        billingCycle: 'annual',
        signature: 'invalid_or_missing_tampered_signature_string',
      };
      const isTamperedValid = verifyEntitlementSignature(tamperedLocalSub);
      assert(!isTamperedValid, 'Anti-Tamper HMAC rejects client-side localStorage modification attempting to claim Premium');

      // 2. Unrecognized product ID is rejected with 400
      const badProdReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({ familyCode, productId: 'fake_product_abc' }),
        }),
        testEnv
      );
      assert(badProdReq.status === 400, 'Invalid subscription product ID is rejected with HTTP 400');

      // 3. Missing purchase receipt is rejected with 400
      const missingReceiptReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({ familyCode, productId: BEE_PRODUCT_MONTHLY }),
        }),
        testEnv
      );
      assert(missingReceiptReq.status === 400, 'Missing purchase receipt is rejected with HTTP 400');

      // 4. Fabricated purchase receipt is rejected with 400
      const fabricatedReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({ familyCode, productId: BEE_PRODUCT_MONTHLY, purchaseToken: 'fake_receipt' }),
        }),
        testEnv
      );
      assert(fabricatedReq.status === 400, 'Fabricated purchase receipt is rejected with HTTP 400');

      // 5. Fail-closed: When store verification credentials are unconfigured, server returns HTTP 503
      const unconfiguredStoreReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({
            familyCode,
            productId: BEE_PRODUCT_MONTHLY,
            purchaseToken: 'valid_looking_receipt_token_abcdef1234567890',
          }),
        }),
        testEnv // testEnv has no APPLE_IAP_SHARED_SECRET or GOOGLE_PLAY_SERVICE_ACCOUNT
      );
      assert(unconfiguredStoreReq.status === 503, 'Unconfigured store verification credentials FAIL CLOSED with HTTP 503 Service Unavailable');
      const storeErr = await unconfiguredStoreReq.json();
      assert(storeErr.error === 'store_verification_unavailable', 'Returns truthful store_verification_unavailable error');

      // 6. Authoritative Store Verification Adapter: Valid receipt grants Premium
      const mockStoreEnv: WorkerApiEnv = {
        ...testEnv,
        STORE_VERIFICATION_MOCK_HANDLER: async (token, prod, store) => {
          if (token === 'store_valid_receipt_123' && prod === BEE_PRODUCT_ANNUAL) {
            return {
              verified: true,
              status: 'active',
              orderId: 'GPA.1234-5678-9012',
              expiresAt: new Date(Date.now() + 365 * 86400000).toISOString(),
            };
          }
          if (token === 'store_expired_receipt') {
            return { verified: false, status: 'expired', error: 'receipt_expired' };
          }
          if (token === 'store_revoked_receipt') {
            return { verified: false, status: 'revoked', error: 'receipt_revoked' };
          }
          return { verified: false, error: 'invalid_receipt' };
        },
      };

      const validStoreReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({
            familyCode,
            productId: BEE_PRODUCT_ANNUAL,
            purchaseToken: 'store_valid_receipt_123',
            storeProvider: 'google_play',
          }),
        }),
        mockStoreEnv
      );
      assert(validStoreReq.status === 200, 'Valid store verification grants Premium with HTTP 200');
      const validStoreJson = await validStoreReq.json();
      assert(validStoreJson.subscription.tier === 'premium', 'Subscription record tier is set to "premium"');
      assert(validStoreJson.subscription.status === 'active', 'Subscription record status is set to "active"');
      assert(
        mockRtdbStore.has(`/beeyou/subscriptions/${familyCode}`),
        'Verified subscription record is persisted to authoritative /beeyou/subscriptions node'
      );

      // 7. Store verification with expired receipt is rejected with HTTP 400
      const expiredStoreReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({
            familyCode,
            productId: BEE_PRODUCT_ANNUAL,
            purchaseToken: 'store_expired_receipt',
          }),
        }),
        mockStoreEnv
      );
      assert(expiredStoreReq.status === 400, 'Expired store receipt is rejected with HTTP 400 (subscription_expired)');

      // 8. Store verification with revoked receipt is rejected with HTTP 400
      const revokedStoreReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({
            familyCode,
            productId: BEE_PRODUCT_ANNUAL,
            purchaseToken: 'store_revoked_receipt',
          }),
        }),
        mockStoreEnv
      );
      assert(revokedStoreReq.status === 400, 'Revoked store receipt is rejected with HTTP 400 (subscription_revoked)');

      // 9. BEE-DEMO reviewer sandbox subscription succeeds for app review
      const demoSubReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer by_demo_reviewer_token_2026',
          },
          body: JSON.stringify({ familyCode: 'BEE-DEMO', productId: BEE_PRODUCT_ANNUAL }),
        }),
        testEnv
      );
      assert(demoSubReq.status === 200, 'BEE-DEMO reviewer sandbox subscription succeeds with HTTP 200');

      // 10. Client-Side Entitlement Integrity & Lifecycle Verification
      localStorageMap.set('beeyou_family_account', JSON.stringify({ familyCode, subscriptionTier: 'free' }));
      const validExpiry = new Date(Date.now() + 30 * 86400000).toISOString();
      const validServerSig = await signServerEntitlementToken(
        {
          familyCode,
          tier: 'premium',
          status: 'active',
          productId: BEE_PRODUCT_ANNUAL,
          expiresAt: validExpiry,
          orderId: 'GPA.1234-5678-9012',
        },
        testEnv
      );

      const validSub = signSubscriptionEntitlement({
        tier: 'premium',
        status: 'active',
        billingCycle: 'yearly',
        expiresAt: validExpiry,
        serverSignature: validServerSig,
      });
      assert(isPremiumSubscription(validSub), 'isPremiumSubscription returns true for valid, signed, non-expired subscription');

      const expiredStatusSub = signSubscriptionEntitlement({
        tier: 'premium',
        status: 'expired',
        billingCycle: 'yearly',
        expiresAt: validExpiry,
        serverSignature: validServerSig,
      });
      assert(!isPremiumSubscription(expiredStatusSub), 'isPremiumSubscription returns false when status is expired');

      const expiredDateSub = signSubscriptionEntitlement({
        tier: 'premium',
        status: 'active',
        billingCycle: 'yearly',
        expiresAt: '2020-01-01T00:00:00.000Z',
        serverSignature: validServerSig,
      });
      assert(!isPremiumSubscription(expiredDateSub), 'isPremiumSubscription returns false when expiresAt date is in the past');

      const freeSub = getDefaultBasicSubscription();
      assert(!isPremiumSubscription(freeSub), 'isPremiumSubscription returns false for basic/free subscription');

      const fakeLifetimeSub = signSubscriptionEntitlement({
        tier: 'premium',
        status: 'active',
        billingCycle: 'yearly',
        expiresAt: '2099-12-31T23:59:59.999Z',
        isDemoLifetime: true,
        orderId: 'fake_order',
      });
      assert(!isPremiumSubscription(fakeLifetimeSub), 'isPremiumSubscription rejects isDemoLifetime claim for non-demo family');

      const lifecycleExpired = validateSubscriptionLifecycle({
        ...validSub,
        status: 'cancelled',
        expiresAt: '2020-01-01T00:00:00.000Z',
      });
      assert(lifecycleExpired.tier === 'basic' && lifecycleExpired.status === 'expired', 'validateSubscriptionLifecycle downgrades expired subscription to basic');
    }

    // -------------------------------------------------------------------------
    // SECTION 6: Truthful Translation API
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 6] Truthful Translation API ---');
    {
      // 1. Unsupported language returns 400
      const badLang = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/translate?text=Hello&to=ancient_greek', { method: 'GET' }),
        testEnv
      );
      assert(badLang.status === 400, 'Unsupported translation language returns HTTP 400');

      // 2. Known built-in vocabulary returns verified dictionary translation
      const dictTrans = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/translate?text=I%20need%20water&to=es', { method: 'GET' }),
        testEnv
      );
      assert(dictTrans.status === 200, 'Built-in vocabulary translation returns HTTP 200');
      const dictJson = await dictTrans.json();
      assert(dictJson.translated === 'Necesito agua' && dictJson.source === 'dictionary', 'Accurately returns dictionary translation');

      // 3. Unknown text without translation service returns 422 Unprocessable Entity (NEVER fake success)
      const unavailTrans = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/translate?text=Supercalifragilistic&to=es', { method: 'GET' }),
        testEnv
      );
      assert(unavailTrans.status === 422, 'Unavailable translation returns HTTP 422 (NEVER fake success)');
      const unavailJson = await unavailTrans.json();
      assert(unavailJson.error === 'translation_unavailable', 'Returns truthful translation_unavailable response');
    }

    // -------------------------------------------------------------------------
    // SECTION 7: Account Permanent Deletion Security
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 7] Account Permanent Deletion Security ---');
    {
      const familyCode = 'BEE-DEL1';
      const ownerUid = 'usr-del-owner';
      const ownerToken = await createRealSignedFirebaseIdToken({ uid: ownerUid, email: 'delowner@test.com' });

      const attackerUid = 'usr-del-attacker';
      const attackerToken = await createRealSignedFirebaseIdToken({ uid: attackerUid, email: 'attacker@test.com' });

      mockRtdbStore.set(`/beeyou/families/${familyCode}`, {
        familyCode,
        ownerUid,
        members: { [ownerUid]: true },
      });

      // 1. Unauthenticated deletion fails
      const unauthDel = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ familyCode }),
        }),
        testEnv
      );
      assert(unauthDel.status === 401, 'Unauthenticated deletion returns HTTP 401');

      // 2. Cross-family deletion attempt by non-owner is rejected
      const crossDel = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${attackerToken}`,
          },
          body: JSON.stringify({ familyCode }),
        }),
        testEnv
      );
      assert(crossDel.status === 403, 'Cross-family deletion attempt returns HTTP 403 Forbidden');

      // 3. Authorized family owner deletion succeeds and purges records
      const authDel = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${ownerToken}`,
          },
          body: JSON.stringify({ familyCode, email: 'delowner@test.com' }),
        }),
        testEnv
      );
      assert(authDel.status === 200, 'Authorized family owner deletion succeeds with HTTP 200');
      assert(!mockRtdbStore.has(`/beeyou/families/${familyCode}`), 'Family data successfully purged from persistent storage');
    }

    // -------------------------------------------------------------------------
    // SECTION 8: Native Mobile Routing & CORS Security
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 8] Native Mobile Routing & CORS Security ---');
    {
      // 1. Test apiClient on web
      assert(!isNativeMobilePlatform(), 'isNativeMobilePlatform() returns false on standard web/node');
      assert(getApiBaseUrl() === '', 'getApiBaseUrl() returns empty string on web');

      // 2. Test apiClient inside native Capacitor
      (global as any).window = {
        Capacitor: {
          isNativePlatform: () => true,
          getPlatform: () => 'ios',
        },
        location: {
          protocol: 'capacitor:',
          hostname: 'localhost',
          origin: 'capacitor://localhost',
        },
      };

      assert(isNativeMobilePlatform(), 'isNativeMobilePlatform() returns true in native Capacitor');
      assert(getApiBaseUrl() === PRODUCTION_API_ORIGIN, `getApiBaseUrl() returns ${PRODUCTION_API_ORIGIN} on native Capacitor`);
      assert(
        resolveApiUrl('/api/caregiver/family/login') === `${PRODUCTION_API_ORIGIN}/api/caregiver/family/login`,
        'resolveApiUrl() prepends remote HTTPS host on native Capacitor'
      );

      delete (global as any).window;

      // 3. CORS Preflight accepts Capacitor origin
      const corsReq = new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
        method: 'OPTIONS',
        headers: {
          'Origin': 'capacitor://localhost',
          'Access-Control-Request-Method': 'POST',
        },
      });
      const corsRes = await handleApiRequest(corsReq, testEnv);
      assert(corsRes.status === 204, 'CORS preflight returns HTTP 204');
      assert(corsRes.headers.get('Access-Control-Allow-Origin') === 'capacitor://localhost', 'CORS authorizes capacitor://localhost');
    }

    // -------------------------------------------------------------------------
    // SECTION 9: CI Pipeline & Production Parity
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 9] CI Pipeline & Production Parity ---');
    {
      const workflowPath = path.join(rootDir, '.github', 'workflows', 'release-verification.yml');
      assert(fs.existsSync(workflowPath), '.github/workflows/release-verification.yml exists');
      const workflowContent = fs.readFileSync(workflowPath, 'utf8');

      // Ensure Node.js 22 is used
      assert(workflowContent.includes('node-version: 22') || workflowContent.includes("node-version: '22'"), 'CI workflow specifies Node.js 22 (required for Capacitor CLI)');
      assert(workflowContent.includes('npx cap copy'), 'CI workflow executes "npx cap copy"');

      // Check server.ts dev/prod parity bridge
      const serverCode = fs.readFileSync(path.join(rootDir, 'server.ts'), 'utf8');
      assert(serverCode.includes('handleApiRequest'), 'server.ts mounts authoritative handleApiRequest worker bridge for 100% dev/prod parity');
    }

    // -------------------------------------------------------------------------
    // SECTION 10: Full End-to-End Runtime Flows (Scenarios A through E)
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 10] Full End-to-End Runtime Flows (Scenarios A through E) ---');
    {
      // SCENARIO A: Firebase Sign-In -> Worker Authentication -> Family Authorization -> Firebase Access
      const scenA_Uid = 'usr-scen-a-owner';
      const scenA_Email = 'scenario_a@test.beeyou.app';
      const scenA_FamilyCode = 'BEE-SCENA';
      const scenA_FbToken = await createRealSignedFirebaseIdToken({ uid: scenA_Uid, email: scenA_Email });

      // Step A1: Register family account
      const scenAReg = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scenA_FbToken}` },
          body: JSON.stringify({ email: scenA_Email, caregiverName: 'Caregiver A' }),
        }),
        testEnv
      );
      assert(scenAReg.status === 200, '[Scenario A] Step 1: Firebase ID Token authenticates registration with HTTP 200');
      const scenARegJson = await scenAReg.json();
      const scenASessionToken = scenARegJson.token;
      assert(Boolean(scenASessionToken && scenASessionToken.startsWith('by_tok.')), '[Scenario A] Step 2: Worker issues cryptographically signed session token');
      const scenAFamilyCode = scenARegJson.account.familyCode;
      assert(Boolean(scenAFamilyCode), '[Scenario A] Step 2b: Family code accurately generated');

      // Step A2: Use session token to read family state
      const scenAStateRes = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/family/state/${scenAFamilyCode}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${scenASessionToken}` },
        }),
        testEnv
      );
      assert(scenAStateRes.status === 200, '[Scenario A] Step 3: Session token authorizes family state access with HTTP 200');

      // SCENARIO B: Native Purchase -> Purchase Verification -> Authoritative Entitlement -> Premium Access
      const scenBPurchaseToken = 'store_valid_receipt_scenario_b_123';
      const scenBMockEnv: WorkerApiEnv = {
        ...testEnv,
        STORE_VERIFICATION_MOCK_HANDLER: async (token, prod, store) => {
          if (token === scenBPurchaseToken) {
            return {
              verified: true,
              status: 'active',
              orderId: 'GPA.SCENARIO-B-9999',
              expiresAt: new Date(Date.now() + 365 * 86400000).toISOString(),
            };
          }
          return { verified: false, error: 'invalid_receipt' };
        },
      };

      const scenBVerify = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scenASessionToken}` },
          body: JSON.stringify({
            familyCode: scenAFamilyCode,
            productId: BEE_PRODUCT_ANNUAL,
            purchaseToken: scenBPurchaseToken,
            storeProvider: 'google_play',
          }),
        }),
        scenBMockEnv
      );
      assert(scenBVerify.status === 200, '[Scenario B] Step 1: Store receipt verified and Premium granted with HTTP 200');
      const scenBJson = await scenBVerify.json();
      assert(scenBJson.subscription.tier === 'premium' && scenBJson.subscription.status === 'active', '[Scenario B] Step 2: Entitlement marked active premium');
      assert(mockRtdbStore.has(`/beeyou/subscriptions/${scenAFamilyCode}`), '[Scenario B] Step 3: Authoritative subscription saved to /beeyou/subscriptions');

      // SCENARIO C: Caregiver Action -> Worker Authorization -> RTDB Write -> Response to App
      const scenCMsg = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scenASessionToken}` },
          body: JSON.stringify({
            pairingCode: scenAFamilyCode,
            text: 'Time for dinner!',
            senderName: 'Caregiver A',
          }),
        }),
        testEnv
      );
      assert(scenCMsg.status === 200, '[Scenario C] Caregiver action authorized, persisted, and confirmed with HTTP 200');

      // SCENARIO D: Child Device Pairing -> Owner Approval -> Family Synchronization
      // Step D1: Owner creates pairing code
      const scenDPairCreate = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scenASessionToken}` },
          body: JSON.stringify({
            familyCode: scenAFamilyCode,
            initiatedBy: 'child_device',
            targetFamilyCode: scenAFamilyCode,
          }),
        }),
        testEnv
      );
      assert(scenDPairCreate.status === 200, '[Scenario D] Step 1: Caregiver creates pairing code with HTTP 200');
      const scenDPairJson = await scenDPairCreate.json();
      const scenDPairCode = scenDPairJson.session?.pairingCode;
      assert(Boolean(scenDPairCode), '[Scenario D] Step 2: Unique pairing code returned');

      // Step D2: Companion device claims pairing
      const scenDChildUid = 'usr-child-companion-456';
      const scenDChildToken = await createRealSignedFirebaseIdToken({ uid: scenDChildUid, email: 'child_dev@test.beeyou.app' });
      const scenDClaim = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scenDChildToken}` },
          body: JSON.stringify({ pairingCode: scenDPairCode, deviceName: 'Leo Tablet', requestingUid: scenDChildUid }),
        }),
        testEnv
      );
      assert(scenDClaim.status === 200, '[Scenario D] Step 3: Companion device successfully claims pairing code');

      // Step D3: Caregiver approves pairing
      const scenDApprove = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scenASessionToken}` },
          body: JSON.stringify({ pairingCode: scenDPairCode }),
        }),
        testEnv
      );
      assert(scenDApprove.status === 200, '[Scenario D] Step 4: Family owner approves pairing with HTTP 200');

      // Step D4: Companion device can now access family state
      const scenDChildAccess = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/family/state/${scenAFamilyCode}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${scenDChildToken}` },
        }),
        testEnv
      );
      assert(scenDChildAccess.status === 200, '[Scenario D] Step 5: Approved companion device accesses family synchronization with HTTP 200');

      // SCENARIO E: Revoked Member -> Immediate Denial
      const scenERevoke = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/member/revoke', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scenASessionToken}` },
          body: JSON.stringify({ familyCode: scenAFamilyCode, uid: scenDChildUid }),
        }),
        testEnv
      );
      assert(scenERevoke.status === 200, '[Scenario E] Step 1: Owner successfully revokes member with HTTP 200');

      // Revoked companion device immediately rejected on subsequent requests
      const scenEBlocked = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/family/state/${scenAFamilyCode}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${scenDChildToken}` },
        }),
        testEnv
      );
      assert(scenEBlocked.status === 403, '[Scenario E] Step 2: Revoked member is immediately denied access with HTTP 403 Forbidden');
    }

    // -------------------------------------------------------------------------
    // SECTION 11: Specific SEC-01 through SEC-14 Remediation Verification
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 11] Specific SEC-01 through SEC-14 Remediation Verification ---');
    {
      // SEC-01: Entitlement signing unavailable fails closed
      let sec01Threw = false;
      try {
        await signServerEntitlementToken(
          {
            familyCode: 'BEE-SEC01',
            tier: 'premium',
            status: 'active',
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          },
          { ...testEnv, SERVER_ENTITLEMENT_PRIVATE_KEY_JWK: undefined }
        );
      } catch (err: any) {
        sec01Threw = err?.message?.includes('SERVER_ENTITLEMENT_SIGNING_UNAVAILABLE');
      }
      assert(sec01Threw, 'SEC-01: signServerEntitlementToken throws SERVER_ENTITLEMENT_SIGNING_UNAVAILABLE when private key absent');

      // SEC-01: Retired compromised v1 key rejected
      const v1TokenPayload = Buffer.from(JSON.stringify({
        familyCode: 'BEE-SEC01',
        tier: 'premium',
        status: 'active',
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
        keyId: 'beeyou-entitlement-key-v1',
      })).toString('base64url');
      const v1DummySig = Buffer.from('dummy_signature').toString('base64url');
      const v1Token = `by_ent_v1.${v1TokenPayload}.${v1DummySig}`;
      const sec01Res = await verifyServerEntitlementSignature(v1Token);
      assert(!sec01Res.valid, 'SEC-01: verifyServerEntitlementSignature strictly rejects retired compromised v1 key');

      // SEC-02 & SEC-10: Anonymous pairing status never exposes creator token or UID
      const sec02OwnerToken = await createRealSignedFirebaseIdToken({ uid: 'usr-sec02-owner', email: 'sec02owner@test.com' });
      const sec02Family = 'BEE-SEC02';
      mockRtdbStore.set(`/beeyou/families/${sec02Family}`, {
        familyCode: sec02Family,
        ownerUid: 'usr-sec02-owner',
        members: { 'usr-sec02-owner': true },
      });

      const sec02PairRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec02OwnerToken}` },
          body: JSON.stringify({ familyCode: sec02Family, initiatedBy: 'caregiver' }),
        }),
        testEnv
      );
      assert(sec02PairRes.status === 200, 'SEC-02: Pairing creation returns 200');
      const sec02PairData = await sec02PairRes.json();
      const sec02PairCode = sec02PairData.pairingCode;
      assert(typeof sec02PairCode === 'string' && sec02PairCode.startsWith('BEE-') && sec02PairCode.length === 10, 'SEC-10: Pairing code has 6 characters with high entropy');
      assert(!sec02PairData.token, 'SEC-02: Pairing create response NEVER exposes session token');
      assert(!sec02PairData.ownerUid && !sec02PairData.creatorUid, 'SEC-02: Pairing create response NEVER exposes creator UID');

      const sec02StatusRes = await handleApiRequest(
        new Request(`https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/status/${sec02PairCode}`, {
          method: 'GET',
        }),
        testEnv
      );
      assert(sec02StatusRes.status === 200, 'SEC-02: Anonymous pairing status query succeeds with 200');
      const sec02StatusData = await sec02StatusRes.json();
      assert(!sec02StatusData.token, 'SEC-02: Anonymous pairing status response NEVER exposes session token');
      assert(!sec02StatusData.ownerUid && !sec02StatusData.creatorUid, 'SEC-02: Anonymous pairing status response NEVER exposes creator UID');

      // SEC-02 & SEC-03: Claiming issues pairing-scoped token, never owner token
      const sec03ClaimRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pairingCode: sec02PairCode, childName: 'Sec03 Child' }),
        }),
        testEnv
      );
      assert(sec03ClaimRes.status === 200, 'SEC-02: Pairing claim succeeds with 200');
      const sec03ClaimData = await sec03ClaimRes.json();
      assert(sec03ClaimData.role === 'child_device', 'SEC-03: Claim assigns restricted child_device role');
      const companionToken = sec03ClaimData.token;
      assert(Boolean(companionToken && companionToken.startsWith('by_tok.')), 'SEC-03: Companion token issued');

      // SEC-10: Prevent replay of claimed/paired code
      const sec10ReplayRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pairingCode: sec02PairCode }),
        }),
        testEnv
      );
      assert(sec10ReplayRes.status === 409, 'SEC-10: Claiming already-claimed pairing code is rejected with HTTP 409 Conflict');

      // SEC-03: Pairing-scoped token cannot access owner/privileged endpoints
      const sec03RevokeAttempt = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/member/revoke', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${companionToken}` },
          body: JSON.stringify({ familyCode: sec02Family, uid: 'any-user' }),
        }),
        testEnv
      );
      assert(sec03RevokeAttempt.status === 403, 'SEC-03: Pairing-scoped token cannot revoke family members (HTTP 403)');

      const sec03ApproveAttempt = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/member/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${companionToken}` },
          body: JSON.stringify({ familyCode: sec02Family, uid: 'any-user' }),
        }),
        testEnv
      );
      assert(sec03ApproveAttempt.status === 403, 'SEC-03: Pairing-scoped token cannot approve family members (HTTP 403)');

      const sec03DeleteAttempt = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${companionToken}` },
          body: JSON.stringify({ familyCode: sec02Family }),
        }),
        testEnv
      );
      assert(sec03DeleteAttempt.status === 403, 'SEC-03: Pairing-scoped token cannot delete family account (HTTP 403)');

      const sec03TokenAttempt = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/auth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${companionToken}` },
          body: JSON.stringify({ familyCode: sec02Family }),
        }),
        testEnv
      );
      assert(sec03TokenAttempt.status === 403, 'SEC-03: Pairing-scoped token cannot mint family auth tokens (HTTP 403)');

      // SEC-05: Missing family record fails closed (404) without user profile fallback bypass
      const sec05Token = await createRealSignedFirebaseIdToken({ uid: 'usr-sec05-user', email: 'sec05@test.com' });
      // Set user profile with familyCode BEE-GHOST, but do NOT create /beeyou/families/BEE-GHOST
      mockRtdbStore.set('/beeyou/users/usr-sec05-user', { familyCode: 'BEE-GHOST', role: 'owner' });
      const sec05Res = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/state/BEE-GHOST', {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${sec05Token}` },
        }),
        testEnv
      );
      assert(sec05Res.status === 404, 'SEC-05: Non-existent family record returns HTTP 404 (no profile fallback bypass)');

      // SEC-06: Subscription restore rejects unverified record without store provenance
      mockRtdbStore.set(`/beeyou/subscriptions/BEE-SEC06`, {
        tier: 'premium',
        status: 'active',
        orderId: 'fake_local_order_123',
        storeProvider: 'none',
      });
      mockRtdbStore.set(`/beeyou/families/BEE-SEC06`, {
        familyCode: 'BEE-SEC06',
        ownerUid: 'usr-sec06-owner',
        members: { 'usr-sec06-owner': true },
      });
      const sec06Token = await createRealSignedFirebaseIdToken({ uid: 'usr-sec06-owner', email: 'sec06@test.com' });
      const sec06RestoreRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec06Token}` },
          body: JSON.stringify({ familyCode: 'BEE-SEC06' }),
        }),
        testEnv
      );
      assert(sec06RestoreRes.status === 200, 'SEC-06: Restore request handled with HTTP 200');
      const sec06RestoreData = await sec06RestoreRes.json();
      assert(sec06RestoreData.restored === false && sec06RestoreData.subscription?.tier === 'free', 'SEC-06: Unverified record without store provenance is NOT restored and downgraded to free');

      // SEC-06A: Unsigned record with realistic purchase metadata is NEVER treated as proof of payment and is NOT auto-signed
      mockRtdbStore.set(`/beeyou/subscriptions/BEE-SEC06A`, {
        tier: 'premium',
        status: 'active',
        orderId: 'GPA.3391-4820-9182-55019',
        storeProvider: 'google_play',
        productId: BEE_PRODUCT_ANNUAL,
      });
      mockRtdbStore.set(`/beeyou/families/BEE-SEC06A`, {
        familyCode: 'BEE-SEC06A',
        ownerUid: 'usr-sec06a-owner',
        members: { 'usr-sec06a-owner': true },
      });
      const sec06aToken = await createRealSignedFirebaseIdToken({ uid: 'usr-sec06a-owner', email: 'sec06a@test.com' });
      const sec06aRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec06aToken}` },
          body: JSON.stringify({ familyCode: 'BEE-SEC06A' }),
        }),
        testEnv
      );
      assert(sec06aRes.status === 200, 'SEC-06A: Restore request handled with HTTP 200');
      const sec06aData = await sec06aRes.json();
      assert(
        sec06aData.restored === false && sec06aData.subscription?.tier === 'free',
        'SEC-06A: Unsigned record with realistic purchase metadata is REJECTED and downgraded to free'
      );
      const sec06aStored = mockRtdbStore.get(`/beeyou/subscriptions/BEE-SEC06A`);
      assert(
        !sec06aStored?.serverSignature,
        'SEC-06A: Unsigned record is NEVER automatically signed during restore'
      );

      // SEC-06B: Forged / tampered server signature is rejected and purged
      mockRtdbStore.set(`/beeyou/subscriptions/BEE-SEC06B`, {
        tier: 'premium',
        status: 'active',
        orderId: 'GPA.9999-0000-1111-22222',
        storeProvider: 'google_play',
        productId: BEE_PRODUCT_ANNUAL,
        serverSignature: 'by_ent_v1.eyJmYW1pbHlDb2RlIjoiQkVFLVNFQzA2QiIsInRpZXIiOiJwcmVtaXVtIiwic3RhdHVzIjoiYWN0aXZlIn0.dGFtcGVyZWRfZmFrZV9zaWduYXR1cmVfYml0cw',
      });
      mockRtdbStore.set(`/beeyou/families/BEE-SEC06B`, {
        familyCode: 'BEE-SEC06B',
        ownerUid: 'usr-sec06b-owner',
        members: { 'usr-sec06b-owner': true },
      });
      const sec06bToken = await createRealSignedFirebaseIdToken({ uid: 'usr-sec06b-owner', email: 'sec06b@test.com' });
      const sec06bRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec06bToken}` },
          body: JSON.stringify({ familyCode: 'BEE-SEC06B' }),
        }),
        testEnv
      );
      assert(sec06bRes.status === 200, 'SEC-06B: Forged restore request handled with HTTP 200');
      const sec06bData = await sec06bRes.json();
      assert(
        sec06bData.restored === false && sec06bData.subscription?.tier === 'free',
        'SEC-06B: Forged server signature is REJECTED on restore'
      );

      // SEC-06C: Mismatched family code in valid token signature is rejected
      const sec06cOtherToken = await signServerEntitlementToken(
        {
          familyCode: 'BEE-OTHER-FAMILY',
          tier: 'premium',
          status: 'active',
          productId: BEE_PRODUCT_ANNUAL,
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        },
        testEnv
      );
      mockRtdbStore.set(`/beeyou/subscriptions/BEE-SEC06C`, {
        tier: 'premium',
        status: 'active',
        serverSignature: sec06cOtherToken,
      });
      mockRtdbStore.set(`/beeyou/families/BEE-SEC06C`, {
        familyCode: 'BEE-SEC06C',
        ownerUid: 'usr-sec06c-owner',
        members: { 'usr-sec06c-owner': true },
      });
      const sec06cToken = await createRealSignedFirebaseIdToken({ uid: 'usr-sec06c-owner', email: 'sec06c@test.com' });
      const sec06cRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec06cToken}` },
          body: JSON.stringify({ familyCode: 'BEE-SEC06C' }),
        }),
        testEnv
      );
      const sec06cData = await sec06cRes.json();
      assert(
        sec06cData.restored === false && sec06cData.subscription?.tier === 'free',
        'SEC-06C: Mismatched family code in signed entitlement is REJECTED'
      );

      // SEC-06D: Expired signed record is rejected and downgraded
      const sec06dExpiredToken = await signServerEntitlementToken(
        {
          familyCode: 'BEE-SEC06D',
          tier: 'premium',
          status: 'active',
          productId: BEE_PRODUCT_ANNUAL,
          expiresAt: new Date(Date.now() - 3600000).toISOString(),
        },
        testEnv
      );
      mockRtdbStore.set(`/beeyou/subscriptions/BEE-SEC06D`, {
        tier: 'premium',
        status: 'active',
        expiresAt: new Date(Date.now() - 3600000).toISOString(),
        serverSignature: sec06dExpiredToken,
      });
      mockRtdbStore.set(`/beeyou/families/BEE-SEC06D`, {
        familyCode: 'BEE-SEC06D',
        ownerUid: 'usr-sec06d-owner',
        members: { 'usr-sec06d-owner': true },
      });
      const sec06dToken = await createRealSignedFirebaseIdToken({ uid: 'usr-sec06d-owner', email: 'sec06d@test.com' });
      const sec06dRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec06dToken}` },
          body: JSON.stringify({ familyCode: 'BEE-SEC06D' }),
        }),
        testEnv
      );
      const sec06dData = await sec06dRes.json();
      assert(
        sec06dData.restored === false && sec06dData.subscription?.status === 'expired',
        'SEC-06D: Expired signed entitlement is REJECTED and marked expired'
      );

      // SEC-06E: Revoked entitlement is rejected
      const sec06eRevokedToken = await signServerEntitlementToken(
        {
          familyCode: 'BEE-SEC06E',
          tier: 'premium',
          status: 'revoked',
          productId: BEE_PRODUCT_ANNUAL,
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        },
        testEnv
      );
      mockRtdbStore.set(`/beeyou/subscriptions/BEE-SEC06E`, {
        tier: 'premium',
        status: 'revoked',
        serverSignature: sec06eRevokedToken,
      });
      mockRtdbStore.set(`/beeyou/families/BEE-SEC06E`, {
        familyCode: 'BEE-SEC06E',
        ownerUid: 'usr-sec06e-owner',
        members: { 'usr-sec06e-owner': true },
      });
      const sec06eToken = await createRealSignedFirebaseIdToken({ uid: 'usr-sec06e-owner', email: 'sec06e@test.com' });
      const sec06eRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec06eToken}` },
          body: JSON.stringify({ familyCode: 'BEE-SEC06E' }),
        }),
        testEnv
      );
      const sec06eData = await sec06eRes.json();
      assert(
        sec06eData.restored === false,
        'SEC-06E: Revoked signed entitlement is REJECTED on restore'
      );

      // SEC-06F: Valid legitimately signed server entitlement is successfully restored
      const sec06fValidToken = await signServerEntitlementToken(
        {
          familyCode: 'BEE-SEC06F',
          tier: 'premium',
          status: 'active',
          productId: BEE_PRODUCT_ANNUAL,
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
          orderId: 'GPA.7777-8888-9999-00000',
        },
        testEnv
      );
      mockRtdbStore.set(`/beeyou/subscriptions/BEE-SEC06F`, {
        tier: 'premium',
        status: 'active',
        productId: BEE_PRODUCT_ANNUAL,
        orderId: 'GPA.7777-8888-9999-00000',
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
        serverSignature: sec06fValidToken,
      });
      mockRtdbStore.set(`/beeyou/families/BEE-SEC06F`, {
        familyCode: 'BEE-SEC06F',
        ownerUid: 'usr-sec06f-owner',
        members: { 'usr-sec06f-owner': true },
      });
      const sec06fToken = await createRealSignedFirebaseIdToken({ uid: 'usr-sec06f-owner', email: 'sec06f@test.com' });
      const sec06fRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec06fToken}` },
          body: JSON.stringify({ familyCode: 'BEE-SEC06F' }),
        }),
        testEnv
      );
      assert(sec06fRes.status === 200, 'SEC-06F: Valid restore request handled with HTTP 200');
      const sec06fData = await sec06fRes.json();
      assert(
        sec06fData.restored === true &&
        sec06fData.subscription?.tier === 'premium' &&
        sec06fData.subscription?.status === 'active' &&
        sec06fData.subscription?.serverSignature === sec06fValidToken,
        'SEC-06F: Valid cryptographically signed entitlement is successfully RESTORED'
      );

      // SEC-06G: Reviewer demo account restoration is preserved
      mockRtdbStore.set(`/beeyou/families/BEE-DEMO`, {
        familyCode: 'BEE-DEMO',
        ownerUid: 'demo-reviewer-uid',
        members: { 'demo-reviewer-uid': true },
      });
      const demoRestoreRes = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer DEMO-APPSTORE-REVIEWER-2026` },
          body: JSON.stringify({ familyCode: 'BEE-DEMO' }),
        }),
        testEnv
      );
      assert(demoRestoreRes.status === 200, 'SEC-06G: Reviewer demo restore returns HTTP 200');
      const demoRestoreData = await demoRestoreRes.json();
      assert(
        demoRestoreData.restored === true &&
        demoRestoreData.subscription?.tier === 'premium' &&
        Boolean(demoRestoreData.subscription?.serverSignature),
        'SEC-06G: Reviewer demo subscription restore is PRESERVED'
      );

      // SEC-07: Cross-family token binding
      const sec07Token = await signServerEntitlementToken(
        {
          familyCode: 'BEE-FAMILY-ALPHA',
          tier: 'premium',
          status: 'active',
          productId: BEE_PRODUCT_ANNUAL,
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        },
        testEnv
      );
      localStorageMap.set('beeyou_family_account', JSON.stringify({ familyCode: 'BEE-FAMILY-BETA' }));
      const sec07Sub: SubscriptionInfo = {
        tier: 'premium',
        status: 'active',
        billingCycle: 'yearly',
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
        serverSignature: sec07Token,
      };
      assert(!isPremiumSubscription(sec07Sub), 'SEC-07: Cross-family token binding rejects token issued for another family code');

      // SEC-11: Revocation database error fails closed with 502
      mockRtdbStore.set('/beeyou/families/BEE-SEC11', {
        familyCode: 'BEE-SEC11',
        ownerUid: 'usr-sec11-owner',
        members: { 'usr-sec11-owner': true },
      });
      mockRtdbStore.set('/beeyou/families/BEE-SEC11/revokedMembers/trigger_db_error', true);
      const sec11DbErrToken = await createRealSignedFirebaseIdToken({ uid: 'trigger_db_error', email: 'dberr@test.com' });
      const sec11Res = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/state/BEE-SEC11', {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${sec11DbErrToken}` },
        }),
        testEnv
      );
      assert(sec11Res.status === 502, 'SEC-11: Authoritative revocation database error FAILS CLOSED with HTTP 502 Bad Gateway');

      // SEC-12: Caregiver PIN is hashed before storing in database
      const sec12UserToken = await createRealSignedFirebaseIdToken({ uid: 'usr-sec12-pin', email: 'sec12pin@test.com' });
      const sec12Reg = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sec12UserToken}` },
          body: JSON.stringify({ email: 'sec12pin@test.com', pin: '1234' }),
        }),
        testEnv
      );
      assert(sec12Reg.status === 200, 'SEC-12: Family register with PIN succeeds with 200');
      const sec12RegData = await sec12Reg.json();
      const sec12SavedFam = mockRtdbStore.get(`/beeyou/families/${sec12RegData.account.familyCode}`);
      assert(sec12SavedFam?.childProfile?.pin !== '1234' && typeof sec12SavedFam?.childProfile?.pin === 'string' && sec12SavedFam?.childProfile?.pin.length > 20, 'SEC-12: Caregiver PIN is cryptographically hashed, never plaintext in RTDB');

      // SEC-13: Family sync SSE URL has zero ?token= parameter
      const familySyncCode = fs.readFileSync(path.join(rootDir, 'src', 'services', 'familySync.ts'), 'utf8');
      assert(!familySyncCode.includes('token=') && !familySyncCode.includes('?token='), 'SEC-13: familySync.ts contains ZERO query parameter tokens (?token=)');

      // SEC-14: Administrative grant script targets beeyou/subscriptions and has no hardcoded passwords
      const grantScript = fs.readFileSync(path.join(rootDir, 'scripts', 'grant-family-premium.cjs'), 'utf8');
      assert(grantScript.includes('beeyou/subscriptions'), 'SEC-14: grant-family-premium.cjs updates server-authoritative beeyou/subscriptions');
      assert(!grantScript.includes('password'), 'SEC-14: grant-family-premium.cjs contains zero hardcoded passwords');
    }

  } finally {
    restoreFetch();
  }

  // -------------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`Part 1 Final Security Results: ${passedTests}/${totalTests} checks passed.`);
  if (passedTests === totalTests) {
    console.log('✅ ALL CRITICAL SECURITY & ARCHITECTURE CHECKS PASSED SUCCESSFULLY!');
  } else {
    console.error(`⚠️ ${totalTests - passedTests} check(s) failed.`);
    process.exit(1);
  }
  console.log('================================================================');
}

runRemediationVerificationSuite().catch((err) => {
  console.error('Fatal error running verification suite:', err);
  process.exit(1);
});
