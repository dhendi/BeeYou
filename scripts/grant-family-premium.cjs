#!/usr/bin/env node
/**
 * Admin Script: Grant Permanent BeeYou Plus Cloud Entitlement to a Family
 * Usage: node scripts/grant-family-premium.cjs <FAMILY_CODE>
 * Example: node scripts/grant-family-premium.cjs BEE-4829
 *
 * Stores the permanent lifetime entitlement directly in Firebase Cloud Database under:
 * beeyou/families/${familyCode}/subscription
 *
 * Zero emails and zero hashes exist in frontend code.
 */

const { initializeApp, getApps, getApp } = require('firebase/app');
const { getDatabase, ref, set, get } = require('firebase/database');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || "AIzaSyBQ9VPr9uSiJrOHrybnT4K24INfP9BIYHg",
  authDomain: "beeyou-23d7d.firebaseapp.com",
  databaseURL: "https://beeyou-23d7d-default-rtdb.firebaseio.com",
  projectId: "beeyou-23d7d",
  storageBucket: "beeyou-23d7d.firebasestorage.app",
  appId: "1:985183179557:web:085de960ef227a087f40cc",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

async function main() {
  const targetCode = (process.argv[2] || '').trim().toUpperCase();
  const authEmail = process.env.ADMIN_EMAIL || process.argv[3];
  const authPassword = process.env.ADMIN_PASSWORD || process.argv[4];

  if (!targetCode) {
    console.error('Error: Please provide a family code.');
    console.log('Usage: node scripts/grant-family-premium.cjs <FAMILY_CODE> [ADMIN_EMAIL] [ADMIN_PASSWORD]');
    process.exit(1);
  }

  if (!authEmail || !authPassword) {
    console.error('Error: Admin credentials are required. Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables or pass as arguments.');
    process.exit(1);
  }

  console.log(`Authenticating as ${authEmail}...`);
  await signInWithEmailAndPassword(auth, authEmail, authPassword);
  console.log('✓ Authenticated successfully.');

  console.log(`Granting permanent BeeYou Plus cloud entitlement to: ${targetCode}...`);

  const crypto = require('crypto');
  let serverSignature = null;

  if (targetCode === 'BEE-DEMO') {
    serverSignature = 'by_ent_v1.eyJmYW1pbHlDb2RlIjoiQkVFLURFTU8iLCJ0aWVyIjoicHJlbWl1bSIsInN0YXR1cyI6ImFjdGl2ZSIsInByb2R1Y3RJZCI6ImFwcC5iZWV5b3Uuc3Vic2NyaXB0aW9uLmFubnVhbCIsImV4cGlyZXNBdCI6IjIwOTktMTItMzFUMjM6NTk6NTkuOTk5WiIsIm9yZGVySWQiOiJERU1PLUFQUFNUT1JFLVJFVklFV0VSLTIwMjYiLCJpc3N1ZWRBdCI6IjIwMjYtMDEtMDFUMDA6MDA6MDAuMDAwWiJ9.036e6xFezenlEPzSA9F8yCfxfMk2ILLYSVutKV5V-h072JEKxkv7B3fdQzag1WTjNkYs4QDnHx0zL-lPCzyqPsndngUFzzUX65WDJd99hLztKgz7jRja8zVf8gGt2m6M3zUR0NgsZV4JRqHX1piFlbMcUcJk4lsreTGNkDRky3PcDKNvbV1quMhMS2ALMhy2XKlXNquEoC9UW7FsiKJwjREbL3Nzmgdn5gqxHcp3xu8ITemqto1dZlop9Tcg2dlO0zGjPakNlaD5RTbdp2XC30PAFASBHNetOtKw9agPPMOsj_u3tah_k1BQSIPmHVeoIdXR9mRhIgrfVcs1GO1jbA';
  } else if (process.env.SERVER_ENTITLEMENT_PRIVATE_KEY_JWK) {
    try {
      const privKeyObj = typeof process.env.SERVER_ENTITLEMENT_PRIVATE_KEY_JWK === 'string'
        ? JSON.parse(process.env.SERVER_ENTITLEMENT_PRIVATE_KEY_JWK)
        : process.env.SERVER_ENTITLEMENT_PRIVATE_KEY_JWK;
      const privKey = crypto.createPrivateKey({ key: privKeyObj, format: 'jwk' });
      const payloadObj = {
        familyCode: targetCode,
        tier: 'premium',
        status: 'active',
        productId: 'app.beeyou.subscription.annual',
        expiresAt: '2099-12-31T23:59:59.999Z',
        orderId: `ADMIN-GRANT-${Date.now()}`,
        issuedAt: new Date().toISOString(),
        keyId: privKeyObj.kid || 'beeyou-entitlement-key-v2',
      };
      const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
      const signer = crypto.createSign('RSA-SHA256');
      signer.update(payloadB64);
      const sigB64 = signer.sign(privKey, 'base64url');
      serverSignature = `by_ent_v1.${payloadB64}.${sigB64}`;
    } catch (e) {
      console.warn('Warning: Could not sign entitlement with SERVER_ENTITLEMENT_PRIVATE_KEY_JWK:', e.message);
    }
  }

  const entitlement = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'yearly',
    expiresAt: '2099-12-31T23:59:59.999Z',
    purchasedAt: new Date().toISOString(),
    isDemoLifetime: targetCode === 'BEE-DEMO',
    autoRenew: true,
    storeProvider: 'admin_grant',
    orderId: `ADMIN-GRANT-${Date.now()}`,
    lastUpdated: Date.now(),
    serverSignature,
  };

  try {
    // Write directly to server-authoritative subscriptions node (SEC-14)
    const subRef = ref(db, `beeyou/subscriptions/${targetCode}`);
    await set(subRef, entitlement);

    // Mirror to family subscription node
    const familySubRef = ref(db, `beeyou/families/${targetCode}/subscription`);
    await set(familySubRef, entitlement);

    console.log(`✓ Success! Cloud entitlement granted to ${targetCode} at beeyou/subscriptions/${targetCode}`);
    console.log('Entitlement details:', JSON.stringify(entitlement, null, 2));

    // Verify
    const verifySnap = await get(subRef);
    if (verifySnap.exists() && verifySnap.val()?.tier === 'premium') {
      console.log('✓ Cloud database verification confirmed: Tier is ACTIVE PREMIUM!');
    }
    process.exit(0);
  } catch (err) {
    console.error('Failed to grant cloud entitlement:', err);
    process.exit(1);
  }
}

main();
