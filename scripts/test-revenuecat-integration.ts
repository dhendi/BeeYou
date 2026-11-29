/**
 * RevenueCat integration, recovery security and caregiver relay tests.
 * Runs entirely against the Worker handler with an in-memory RTDB mock —
 * no network, no credentials, no production state.
 *
 * Run: npx tsx scripts/test-revenuecat-integration.ts
 */

import { handleApiRequest, signSessionToken } from '../src/workerApi';

let passed = 0;
let failed = 0;
const failures: string[] = [];

function assert(condition: boolean, name: string, detail?: string) {
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${name}`);
  } else {
    failed++;
    failures.push(name);
    console.log(`  ✗ FAIL: ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

// ---------------------------------------------------------------------------
// In-memory RTDB mock (supports nested paths + ETag)
// ---------------------------------------------------------------------------
let root: any = {};
const seg = (p: string) => p.split('/').filter(Boolean);
const getPath = (path: string) => {
  let cur = root;
  for (const s of seg(path)) { if (cur == null) return null; cur = cur[s]; }
  return cur === undefined ? null : cur;
};
function setPath(path: string, value: any) {
  const parts = seg(path);
  if (!parts.length) { root = value; return; }
  let cur = root;
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}
function patchPath(path: string, patch: any) {
  const parts = seg(path);
  if (!parts.length) { root = { ...root, ...patch }; return; }
  let cur = root;
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  const last = parts[parts.length - 1];
  cur[last] = { ...(cur[last] || {}), ...(patch || {}) };
}

const identityCalls: any[] = [];
(globalThis as any).fetch = async (input: any, init: any = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (url.includes('identitytoolkit')) {
    identityCalls.push(JSON.parse(String(init.body || '{}')));
    return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (!/firebase/.test(url)) return new Response('{}', { status: 200 });
  const u = new URL(url);
  const path = decodeURIComponent(u.pathname).replace(/\.json$/, '');
  const method = (init.method || 'GET').toUpperCase();
  if (method === 'GET') {
    return new Response(JSON.stringify(getPath(path)), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ETag: `"etag-${path.length}"` },
    });
  }
  const body = init.body ? JSON.parse(init.body) : null;
  if (method === 'PUT') { setPath(path, body); return new Response(JSON.stringify(body), { status: 200 }); }
  if (method === 'PATCH') { patchPath(path, body); return new Response(JSON.stringify(getPath(path)), { status: 200 }); }
  return new Response('{}', { status: 200 });
};

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
async function makeEnv() {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify']
  );
  const privJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  return {
    VITE_FIREBASE_DATABASE_URL: 'https://beeyou-test-default-rtdb.firebaseio.com',
    SERVER_AUTH_SECRET: 'test_crypto_secret_32_bytes_long_2026',
    FIREBASE_ADMIN_TOKEN: 'test_crypto_admin_token_2026',
    SERVER_ENTITLEMENT_PRIVATE_KEY_JWK: JSON.stringify(privJwk),
    REVENUECAT_WEBHOOK_SECRET: 'rc_webhook_test_secret',
    FIREBASE_WEB_API_KEY: 'test_web_api_key',
    REVENUECAT_MOCK_SUBSCRIBER: async (uid: string) => {
      if (uid === 'uid-active') {
        return {
          subscriber: {
            entitlements: {
              beeyou_pro: { expires_date: new Date(Date.now() + 20 * 86400000).toISOString(), product_identifier: 'app.beeyou.subscription.annual' },
            },
            subscriptions: { 'app.beeyou.subscription.annual': { store: 'play_store' } },
            original_app_user_id: 'uid-active',
          },
        };
      }
      if (uid === 'uid-lifetime') {
        return {
          subscriber: {
            entitlements: { beeyou_pro: { expires_date: null, product_identifier: 'lifetime' } },
            subscriptions: { lifetime: { store: 'app_store' } },
          },
        };
      }
      if (uid === 'uid-inactive') {
        return {
          subscriber: {
            entitlements: { beeyou_pro: { expires_date: new Date(Date.now() - 86400000).toISOString(), product_identifier: 'app.beeyou.subscription.monthly' } },
            subscriptions: { 'app.beeyou.subscription.monthly': { store: 'app_store' } },
          },
        };
      }
      return null;
    },
  } as any;
}

const WEBHOOK_URL = 'https://beeyou.dhendpanda.workers.dev/api/subscription/rc-webhook';
const SYNC_URL = 'https://beeyou.dhendpanda.workers.dev/api/subscription/sync';
const RECOVER_URL = 'https://beeyou.dhendpanda.workers.dev/api/family/recover-email';
const EVENT_URL = 'https://beeyou.dhendpanda.workers.dev/api/caregiver/event';

function post(url: string, body: any, headers: Record<string, string> = {}) {
  return new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function event(overrides: Record<string, any>) {
  return {
    event: {
      id: `evt_${Math.random().toString(36).slice(2, 9)}`,
      type: 'INITIAL_PURCHASE',
      app_user_id: 'uid-active',
      product_id: 'app.beeyou.subscription.annual',
      store: 'PLAY_STORE',
      event_timestamp_ms: Date.now(),
      expiration_at_ms: Date.now() + 30 * 86400000,
      ...overrides,
    },
  };
}

async function main() {
  const env = await makeEnv();

  // Seed a family + user mapping.
  setPath('/beeyou/users/uid-active', { uid: 'uid-active', email: 'parent@example.com', familyCode: 'BEE-RC001' });
  setPath('/beeyou/users/uid-inactive', { uid: 'uid-inactive', email: 'second@example.com', familyCode: 'BEE-RC002' });
  setPath('/beeyou/families/BEE-RC001', { familyCode: 'BEE-RC001', ownerUid: 'uid-active', email: 'parent@example.com', members: { 'uid-active': true } });
  setPath('/beeyou/users/uid-lifetime', { uid: 'uid-lifetime', email: 'life@example.com', familyCode: 'BEE-RC003' });
  setPath('/beeyou/families/BEE-RC003', { familyCode: 'BEE-RC003', ownerUid: 'uid-lifetime', email: 'life@example.com', members: { 'uid-lifetime': true } });
  setPath('/beeyou/families/BEE-RC002', { familyCode: 'BEE-RC002', ownerUid: 'uid-inactive', email: 'second@example.com', members: { 'uid-inactive': true } });

  console.log('\n--- Webhook authentication ---');
  {
    const noSecret = await handleApiRequest(post(WEBHOOK_URL, event({})), { ...env, REVENUECAT_WEBHOOK_SECRET: undefined } as any);
    assert(noSecret.status === 503, 'Webhook without configured secret returns 503');

    const badAuth = await handleApiRequest(post(WEBHOOK_URL, event({}), { Authorization: 'Bearer wrong' }), env);
    assert(badAuth.status === 401, 'Webhook with wrong secret returns 401');

    const noAuth = await handleApiRequest(post(WEBHOOK_URL, event({})), env);
    assert(noAuth.status === 401, 'Webhook without Authorization returns 401');

    const badBody = await handleApiRequest(post(WEBHOOK_URL, { event: { id: 'x' } }, { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    assert(badBody.status === 400, 'Malformed event returns 400');
  }

  console.log('\n--- Webhook entitlement handling ---');
  {
    const purchaseEvent = event({ id: 'evt_purchase_1', type: 'INITIAL_PURCHASE' });
    const res = await handleApiRequest(post(WEBHOOK_URL, purchaseEvent, { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    assert(res.status === 200, 'INITIAL_PURCHASE returns 200');

    const record = getPath('/beeyou/subscriptions/BEE-RC001');
    assert(record?.tier === 'premium', 'INITIAL_PURCHASE writes premium tier');
    assert(record?.status === 'active', 'INITIAL_PURCHASE writes active status');
    assert(typeof record?.serverSignature === 'string' && record.serverSignature.startsWith('by_ent_v1.'), 'Record carries a by_ent_v1 signature');
    assert(record?.storeProvider === 'google_play', 'Store is mapped to google_play');

    const dup = await handleApiRequest(post(WEBHOOK_URL, purchaseEvent, { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    const dupJson = await dup.json();
    assert(dup.status === 200 && dupJson.duplicate === true, 'Duplicate event is acknowledged as duplicate');

    const staleEvent = event({ id: 'evt_stale_1', type: 'EXPIRATION', event_timestamp_ms: Date.now() - 3600000, expiration_at_ms: Date.now() - 1800000 });
    const stale = await handleApiRequest(post(WEBHOOK_URL, staleEvent, { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    const staleJson = await stale.json();
    assert(stale.status === 200 && staleJson.stale === true, 'Out-of-order event is rejected as stale');
    assert(getPath('/beeyou/subscriptions/BEE-RC001')?.status === 'active', 'Stale event did not overwrite active state');

    const unknown = await handleApiRequest(post(WEBHOOK_URL, event({ id: 'evt_unknown_1', app_user_id: 'uid-missing' }), { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    const unknownJson = await unknown.json();
    assert(unknown.status === 200 && unknownJson.ignored === 'unknown_user', 'Unknown user is acknowledged and ignored');

    const cancel = await handleApiRequest(post(WEBHOOK_URL, event({ id: 'evt_cancel_1', type: 'CANCELLATION', event_timestamp_ms: Date.now() + 1000 }), { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    assert(cancel.status === 200, 'CANCELLATION returns 200');
    const cancelled = getPath('/beeyou/subscriptions/BEE-RC001');
    assert(cancelled?.status === 'cancelled', 'CANCELLATION sets cancelled status');
    assert(cancelled?.tier === 'premium', 'CANCELLATION keeps premium tier until expiry');

    const expire = await handleApiRequest(post(WEBHOOK_URL, event({ id: 'evt_expire_1', type: 'EXPIRATION', event_timestamp_ms: Date.now() + 2000, expiration_at_ms: Date.now() - 1000 }), { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    assert(expire.status === 200, 'EXPIRATION returns 200');
    const expired = getPath('/beeyou/subscriptions/BEE-RC001');
    assert(expired?.tier === 'basic' && expired?.status === 'expired', 'EXPIRATION downgrades to basic/expired');

    const billing = await handleApiRequest(post(WEBHOOK_URL, event({
      id: 'evt_billing_1', type: 'BILLING_ISSUE', event_timestamp_ms: Date.now() + 3000,
      expiration_at_ms: Date.now() + 86400000, grace_period_expiration_at_ms: Date.now() + 3 * 86400000,
    }), { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    assert(billing.status === 200, 'BILLING_ISSUE returns 200');
    const grace = getPath('/beeyou/subscriptions/BEE-RC001');
    assert(grace?.status === 'grace_period', 'BILLING_ISSUE sets grace_period');
    assert(Boolean(grace?.gracePeriodEndDate), 'Grace period end date is recorded');

    const refund = await handleApiRequest(post(WEBHOOK_URL, event({ id: 'evt_refund_1', type: 'REFUND', event_timestamp_ms: Date.now() + 4000 }), { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    assert(refund.status === 200, 'REFUND returns 200');
    const refunded = getPath('/beeyou/subscriptions/BEE-RC001');
    assert(refunded?.status === 'refunded', 'REFUND sets refunded status');

    const renew = await handleApiRequest(post(WEBHOOK_URL, event({ id: 'evt_renew_1', type: 'RENEWAL', event_timestamp_ms: Date.now() + 5000 }), { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    assert(renew.status === 200, 'RENEWAL returns 200');
    assert(getPath('/beeyou/subscriptions/BEE-RC001')?.status === 'active', 'RENEWAL restores active status');

    const lifetimeEvent = await handleApiRequest(post(WEBHOOK_URL, event({
      id: 'evt_lifetime_1', type: 'INITIAL_PURCHASE', app_user_id: 'uid-lifetime',
      product_id: 'lifetime', expiration_at_ms: null, event_timestamp_ms: Date.now(),
    }), { Authorization: `Bearer ${env.REVENUECAT_WEBHOOK_SECRET}` }), env);
    assert(lifetimeEvent.status === 200, 'Lifetime purchase webhook returns 200');
    const lifetimeRecord = getPath('/beeyou/subscriptions/BEE-RC003');
    assert(lifetimeRecord?.status === 'active', 'Lifetime purchase sets active status');
    assert(String(lifetimeRecord?.expiresAt || '').startsWith('2099-'), 'Lifetime purchase uses the non-expiring sentinel');
  }

  console.log('\n--- Sync endpoint ---');
  {
    const token = await signSessionToken({ familyCode: 'BEE-RC001', uid: 'uid-active', role: 'caregiver', iat: Date.now(), exp: Date.now() + 3600000 }, env);
    const sync = await handleApiRequest(post(SYNC_URL, { familyCode: 'BEE-RC001' }, { Authorization: `Bearer ${token}` }), env);
    assert(sync.status === 200, 'Sync returns 200 for an active subscriber');
    const syncJson = await sync.json();
    assert(syncJson.active === true, 'Sync reports active entitlement');
    assert(String(syncJson.subscription?.serverSignature || '').startsWith('by_ent_v1.'), 'Sync returns a signed entitlement');

    const inactiveToken = await signSessionToken({ familyCode: 'BEE-RC002', uid: 'uid-inactive', role: 'caregiver', iat: Date.now(), exp: Date.now() + 3600000 }, env);
    const inactive = await handleApiRequest(post(SYNC_URL, { familyCode: 'BEE-RC002' }, { Authorization: `Bearer ${inactiveToken}` }), env);
    const inactiveJson = await inactive.json();
    assert(inactive.status === 200 && inactiveJson.active === false, 'Sync reports inactive for an expired entitlement');
    assert(getPath('/beeyou/subscriptions/BEE-RC002') == null, 'Sync does not write a record for an inactive entitlement');

    const lifetimeToken = await signSessionToken({ familyCode: 'BEE-RC003', uid: 'uid-lifetime', role: 'caregiver', iat: Date.now(), exp: Date.now() + 3600000 }, env);
    const lifetime = await handleApiRequest(post(SYNC_URL, { familyCode: 'BEE-RC003' }, { Authorization: `Bearer ${lifetimeToken}` }), env);
    const lifetimeJson = await lifetime.json();
    assert(lifetime.status === 200 && lifetimeJson.active === true, 'Sync treats a null-expiry lifetime entitlement as active');
    assert(String(lifetimeJson.subscription?.expiresAt || '').startsWith('2099-'), 'Lifetime entitlement uses the non-expiring sentinel');

    const anon = await handleApiRequest(post(SYNC_URL, { familyCode: 'BEE-RC001' }), env);
    assert(anon.status === 401, 'Sync requires authentication');

    const wrongFamily = await handleApiRequest(post(SYNC_URL, { familyCode: 'BEE-RC002' }, { Authorization: `Bearer ${token}` }), env);
    assert(wrongFamily.status === 403, 'Sync rejects cross-family access');

    const demoEnv = { ...env, REVENUECAT_MOCK_SUBSCRIBER: undefined } as any;
    // Reviewer tokens are the only credential that carries the demo flag.
    const demoTok = 'by_demo_reviewer_token_2026';
    setPath('/beeyou/families/BEE-DEMO', { familyCode: 'BEE-DEMO', ownerUid: 'demo-reviewer-uid', members: { 'demo-reviewer-uid': true } });
    const demo = await handleApiRequest(post(SYNC_URL, { familyCode: 'BEE-DEMO' }, { Authorization: `Bearer ${demoTok}` }), demoEnv);
    const demoJson = await demo.json();
    assert(demo.status === 200 && demoJson.demo === true, 'Demo account bypasses RevenueCat');

    const unconfigured = await handleApiRequest(post(SYNC_URL, { familyCode: 'BEE-RC001' }, { Authorization: `Bearer ${token}` }), { ...env, REVENUECAT_MOCK_SUBSCRIBER: undefined, REVENUECAT_SECRET_KEY: undefined } as any);
    assert(unconfigured.status === 503, 'Sync fails closed when RevenueCat is not configured');
  }

  console.log('\n--- Recovery enumeration resistance ---');
  {
    setPath('/beeyou/familyAccounts/parent_at_example_dot_com', { email: 'parent@example.com', familyCode: 'BEE-RC001' });
    setPath('/beeyou/backupEmailIndex/backup_at_example_dot_com', { familyCode: 'BEE-RC001' });

    const known = await handleApiRequest(post(RECOVER_URL, { lookupEmail: 'parent@example.com' }), env);
    const knownJson = await known.json();
    const unknown = await handleApiRequest(post(RECOVER_URL, { lookupEmail: 'nobody@example.com' }), env);
    const unknownJson = await unknown.json();

    assert(known.status === 200 && unknown.status === 200, 'Recovery returns 200 for both known and unknown addresses');
    assert(JSON.stringify(knownJson) === JSON.stringify(unknownJson), 'Recovery responses are byte-identical (no enumeration)');
    assert(!('primaryEmail' in knownJson) && !('found' in knownJson), 'Recovery never returns the primary address or existence flag');
    assert(identityCalls.length >= 1 && identityCalls[0].email === 'parent@example.com', 'Server dispatches the reset for a known address');

    const backup = await handleApiRequest(post(RECOVER_URL, { lookupEmail: 'backup@example.com' }), env);
    const backupJson = await backup.json();
    assert(JSON.stringify(backupJson) === JSON.stringify(unknownJson), 'Backup address response is identical to unknown');

    const invalid = await handleApiRequest(post(RECOVER_URL, { lookupEmail: 'not-an-email' }), env);
    assert(invalid.status === 400, 'Malformed input still returns 400');
  }

  console.log('\n--- Caregiver relay + session consistency ---');
  {
    const token = await signSessionToken({ familyCode: 'BEE-RC001', uid: 'uid-active', role: 'caregiver', iat: Date.now(), exp: Date.now() + 3600000 }, env);
    const headers = { Authorization: `Bearer ${token}` };

    const alert = await handleApiRequest(post(EVENT_URL, { pairingCode: 'BEE-RC001', type: 'CAREGIVER_ALERT', alert: { id: 'a1', label: 'Needs Space' } }, headers), env);
    assert(alert.status === 200, 'Alert relay returns 200');
    assert(getPath('/beeyou/sessions/BEE-RC001/activeAlert')?.id === 'a1', 'Alert is written to the session node (poll source)');
    assert(getPath('/beeyou/families/BEE-RC001/activeAlert')?.id === 'a1', 'Alert is written to the family node');
    assert(Boolean(getPath('/beeyou/sessions/BEE-RC001/alertHistory/a1')), 'Alert history is recorded');

    const ack = await handleApiRequest(post(EVENT_URL, { pairingCode: 'BEE-RC001', type: 'CAREGIVER_ALERT_ACK', ack: { by: 'cg', responseMessage: 'On my way' } }, headers), env);
    assert(ack.status === 200, 'Ack relay returns 200');
    assert(getPath('/beeyou/sessions/BEE-RC001/activeAlert')?.status === 'acknowledged', 'Ack updates the session alert status');

    const hb = await handleApiRequest(post(EVENT_URL, { pairingCode: 'BEE-RC001', type: 'CHILD_HEARTBEAT' }, headers), env);
    assert(hb.status === 200, 'Heartbeat relay returns 200');
    assert(Boolean(getPath('/beeyou/sessions/BEE-RC001')?.lastChildActiveTime), 'Heartbeat updates session timestamps');

    const resolve = await handleApiRequest(post(EVENT_URL, { pairingCode: 'BEE-RC001', type: 'ALERT_RESOLVED' }, headers), env);
    assert(resolve.status === 200, 'Resolve relay returns 200');
    assert(getPath('/beeyou/sessions/BEE-RC001/activeAlert') == null, 'Resolve clears the session alert');
    assert(getPath('/beeyou/families/BEE-RC001/activeAlert') == null, 'Resolve clears the family alert');

    const unauthed = await handleApiRequest(post(EVENT_URL, { pairingCode: 'BEE-RC001', type: 'CHILD_HEARTBEAT' }), env);
    assert(unauthed.status === 401, 'Relay requires authentication');

    const crossFamily = await handleApiRequest(post(EVENT_URL, { pairingCode: 'BEE-RC002', type: 'CHILD_HEARTBEAT' }, headers), env);
    assert(crossFamily.status === 403, 'Relay rejects cross-family access');
  }

  console.log('\n================================================================');
  console.log(`RevenueCat Integration: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.log('Failures:');
    failures.forEach((f) => console.log(`  - ${f}`));
    process.exit(1);
  }
  console.log('✅ ALL REVENUECAT / RECOVERY / CAREGIVER CHECKS PASSED');
  console.log('================================================================');
}

main().catch((err) => {
  console.error('Fatal error running RevenueCat integration suite:', err);
  process.exit(1);
});
