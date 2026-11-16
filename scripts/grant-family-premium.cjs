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
