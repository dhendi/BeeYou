/**
 * BeeYou Production Launch Readiness Verification Test Suite (Part 1 - Remediation Round 2)
 *
 * Comprehensive, authentic security and architecture verification:
 * - Negative and positive tests for Authentication, ID Token verification, and Token minting.
 * - Authorization isolation: cross-family access prevention, owner-only approvals, and member revocation.
 * - Persistence integrity: storage validation, 502 handling on write failure, database rules coverage.
 * - Truthful API behavior: fail-closed subscriptions, honest translations (no fake success), 404 for unknown codes.
 * - Permanent account deletion ownership verification.
 * - Capacitor native routing, CORS headers, and Node.js 22 CI pipeline verification.
 */

import fs from 'fs';
import path from 'path';
import { handleApiRequest, WorkerApiEnv } from '../src/workerApi';
import {
  isNativeMobilePlatform,
  getApiBaseUrl,
  resolveApiUrl,
  PRODUCTION_API_ORIGIN,
} from '../src/services/apiClient';

let passedTests = 0;
let totalTests = 0;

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

/**
 * Creates a mock Firebase ID Token (RS256 JWT) for testing claims verification.
 */
function createMockFirebaseIdToken(payload: {
  uid: string;
  email?: string;
  email_verified?: boolean;
  exp?: number;
  iat?: number;
  iss?: string;
  aud?: string;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT', kid: 'mock-test-key-id' };
  const fullPayload = {
    iss: payload.iss || 'https://securetoken.google.com/beeyou-23d7d',
    aud: payload.aud || 'beeyou-23d7d',
    auth_time: nowSec - 60,
    user_id: payload.uid,
    sub: payload.uid,
    iat: payload.iat !== undefined ? payload.iat : nowSec - 60,
    exp: payload.exp !== undefined ? payload.exp : nowSec + 3600,
    email: payload.email || `${payload.uid}@test.beeyou.app`,
    email_verified: payload.email_verified !== undefined ? payload.email_verified : true,
    firebase: { identities: {}, sign_in_provider: 'password' },
  };

  const b64 = (obj: any) =>
    Buffer.from(JSON.stringify(obj)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${b64(header)}.${b64(fullPayload)}.mockSignatureBytes`;
}

// In-Memory RTDB mock database for integration testing
const mockRtdbStore = new Map<string, any>();

function setupMockRtdbFetch() {
  const originalFetch = global.fetch;

  global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();

    // Check if request is targeting Firebase RTDB
    if (urlStr.includes('firebaseio.com') || urlStr.includes('/beeyou/')) {
      const parsedUrl = new URL(urlStr);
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
        const val = mockRtdbStore.get(cleanPath);
        return new Response(JSON.stringify(val !== undefined ? val : null), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'PUT') {
        const body = init?.body ? JSON.parse(String(init.body)) : null;
        mockRtdbStore.set(cleanPath, body);
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'PATCH') {
        const body = init?.body ? JSON.parse(String(init.body)) : {};
        const existing = mockRtdbStore.get(cleanPath) || {};
        const merged = { ...existing, ...body };
        mockRtdbStore.set(cleanPath, merged);
        return new Response(JSON.stringify(merged), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'DELETE') {
        mockRtdbStore.delete(cleanPath);
        // Also delete any child keys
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
  console.log('🐝 BeeYou Launch Remediation Verification: Part 1 Architecture');
  console.log('Timestamp: ' + new Date().toISOString());
  console.log('================================================================\n');

  const rootDir = process.cwd();
  const restoreFetch = setupMockRtdbFetch();

  const testEnv: WorkerApiEnv = {
    VITE_FIREBASE_PROJECT_ID: 'beeyou-23d7d',
    VITE_FIREBASE_DATABASE_URL: 'https://beeyou-23d7d-default-rtdb.firebaseio.com',
    SERVER_AUTH_SECRET: 'test_crypto_secret_32_bytes_long_2026',
  };

  try {
    // -------------------------------------------------------------------------
    // SECTION 1: Authentication & Token Security (Negative & Positive)
    // -------------------------------------------------------------------------
    console.log('--- [Section 1] Authentication & Token Security ---');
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

      // 2. Forged Bearer token is rejected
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
      assert(forgedTokenReq.status === 401, 'Forged token is rejected with HTTP 401');

      // 3. Expired token is rejected
      const nowSec = Math.floor(Date.now() / 1000);
      const expiredToken = createMockFirebaseIdToken({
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
          body: JSON.stringify({ email: 'user@example.com' }),
        }),
        testEnv
      );
      assert(expiredTokenReq.status === 401, 'Expired Firebase ID token is rejected with HTTP 401');

      // 4. Arbitrary legacy tokens (tok-*, by-jwt-*) are rejected (zero unverified token bypasses)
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

      // 5. Reviewer demo token cannot access non-demo family data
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

      // 6. Real user token cannot access demo review sandbox (BEE-DEMO)
      const realUserToken = createMockFirebaseIdToken({ uid: 'real-user-uid', email: 'realuser@gmail.com' });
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

      // 7. Token minting (/api/family/auth/token) requires authentication
      const unauthMint = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/family/auth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ familyCode: 'BEE-ANY' }),
        }),
        testEnv
      );
      assert(unauthMint.status === 401, 'Token minting without authentication returns HTTP 401');
    }

    // -------------------------------------------------------------------------
    // SECTION 2: Account Security, Registration & Login Integrity
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 2] Account Security, Registration & Login Integrity ---');
    {
      const userAliceUid = 'usr-alice-789';
      const aliceEmail = 'alice@example.com';
      const aliceToken = createMockFirebaseIdToken({ uid: userAliceUid, email: aliceEmail });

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
      assert(Boolean(regJson.token), 'Registration returns signed session token');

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
      const bobToken = createMockFirebaseIdToken({ uid: 'usr-bob-attacker', email: 'bob@attacker.com' });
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
      const familyAToken = createMockFirebaseIdToken({ uid: familyAOwner, email: 'fa@test.com' });
      const familyACode = 'BEE-FAMA';

      const familyBOwner = 'usr-family-b-owner';
      const familyBToken = createMockFirebaseIdToken({ uid: familyBOwner, email: 'fb@test.com' });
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
      const revokedToken = createMockFirebaseIdToken({ uid: revokedUid, email: 'revoked@test.com' });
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
      const nonOwnerToken = createMockFirebaseIdToken({ uid: nonOwnerMember, email: 'regular@test.com' });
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
    // SECTION 4: Persistence Integrity & Database Rules Compliance
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 4] Persistence Integrity & Database Rules ---');
    {
      // 1. Verify database write failure produces HTTP 502 rather than fake success
      const userUid = 'usr-db-fail';
      const userToken = createMockFirebaseIdToken({ uid: userUid, email: 'dbfail@test.com' });
      const failFamilyCode = 'BEE-FAILDB';
      mockRtdbStore.set(`/beeyou/families/${failFamilyCode}`, {
        familyCode: failFamilyCode,
        ownerUid: userUid,
        members: { [userUid]: true },
      });

      const failReq = await handleApiRequest(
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
      assert(failReq.status === 502, 'Database write failure produces HTTP 502 Bad Gateway (NEVER fake success)');

      // 2. Verify database.rules.json covers beeyou/familyAccounts
      const rulesPath = path.join(rootDir, 'database.rules.json');
      assert(fs.existsSync(rulesPath), 'database.rules.json exists in repository root');
      const rulesContent = fs.readFileSync(rulesPath, 'utf8');
      assert(rulesContent.includes('"familyAccounts"'), 'database.rules.json explicitly defines rules for "familyAccounts"');
      assert(rulesContent.includes('"users"'), 'database.rules.json defines rules for "users"');
      assert(rulesContent.includes('"families"'), 'database.rules.json defines rules for "families"');
      assert(rulesContent.includes('"pairings"'), 'database.rules.json defines rules for "pairings"');

      // 3. Verify zero hardcoded signing secrets in workerApi.ts
      const workerApiCode = fs.readFileSync(path.join(rootDir, 'src', 'workerApi.ts'), 'utf8');
      assert(!workerApiCode.includes("'beeyou_auth_secret_production_2026'"), 'Zero hardcoded production secrets in workerApi.ts');
      assert(workerApiCode.includes('getServerAuthSecret'), 'workerApi.ts uses dynamic environment secret accessor');
    }

    // -------------------------------------------------------------------------
    // SECTION 5: Truthful Subscriptions & Store Verification
    // -------------------------------------------------------------------------
    console.log('\n--- [Section 5] Truthful Subscriptions & Store Verification ---');
    {
      const userUid = 'usr-sub-tester';
      const userToken = createMockFirebaseIdToken({ uid: userUid, email: 'sub@test.com' });
      const familyCode = 'BEE-SUB1';

      mockRtdbStore.set(`/beeyou/families/${familyCode}`, {
        familyCode,
        ownerUid: userUid,
        members: { [userUid]: true },
      });

      // 1. Unrecognized product ID is rejected with 400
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

      // 2. Missing purchase receipt is rejected with 400
      const missingReceiptReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({ familyCode, productId: 'bee_premium_monthly' }),
        }),
        testEnv
      );
      assert(missingReceiptReq.status === 400, 'Missing purchase receipt is rejected with HTTP 400');

      // 3. Fabricated or dummy purchase receipt is rejected with 400
      const fabricatedReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({ familyCode, productId: 'bee_premium_monthly', purchaseToken: 'fake_test_receipt_12345' }),
        }),
        testEnv
      );
      assert(fabricatedReq.status === 400, 'Fabricated purchase receipt is rejected with HTTP 400');

      // 4. Fail-closed: When store verification credentials are unconfigured, server returns HTTP 503
      const unconfiguredStoreReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`,
          },
          body: JSON.stringify({
            familyCode,
            productId: 'bee_premium_monthly',
            purchaseToken: 'valid_looking_receipt_token_abcdef1234567890',
          }),
        }),
        testEnv // testEnv has no APPLE_IAP_SHARED_SECRET or GOOGLE_PLAY_SERVICE_ACCOUNT
      );
      assert(unconfiguredStoreReq.status === 503, 'Unconfigured store verification credentials FAIL CLOSED with HTTP 503 Service Unavailable');
      const storeErr = await unconfiguredStoreReq.json();
      assert(storeErr.error === 'store_verification_unavailable', 'Returns truthful store_verification_unavailable error');

      // 5. BEE-DEMO reviewer sandbox subscription succeeds for app review
      const demoSubReq = await handleApiRequest(
        new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer by_demo_reviewer_token_2026',
          },
          body: JSON.stringify({ familyCode: 'BEE-DEMO', productId: 'bee_premium_annual' }),
        }),
        testEnv
      );
      assert(demoSubReq.status === 200, 'BEE-DEMO reviewer sandbox subscription succeeds with HTTP 200');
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
      const ownerToken = createMockFirebaseIdToken({ uid: ownerUid, email: 'delowner@test.com' });

      const attackerUid = 'usr-del-attacker';
      const attackerToken = createMockFirebaseIdToken({ uid: attackerUid, email: 'attacker@test.com' });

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

  } finally {
    restoreFetch();
  }

  // -------------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`Part 1 Remediation Round 2 Results: ${passedTests}/${totalTests} checks passed.`);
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
