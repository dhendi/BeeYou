/**
 * RevenueCat configuration checker.
 *
 * Validates the values you control without ever printing a secret:
 *   - client SDK keys from .env (public — these ship in the app)
 *   - server secret + webhook secret from the process environment (never printed)
 *   - live connectivity to the RevenueCat REST API
 *
 * Usage:
 *   npm run check:revenuecat
 *
 * For the server-side checks, export the secrets in the current shell first:
 *   PowerShell:  $env:REVENUECAT_SECRET_KEY="sk_..."; $env:REVENUECAT_WEBHOOK_SECRET="..."
 *   bash:        export REVENUECAT_SECRET_KEY="sk_..."; export REVENUECAT_WEBHOOK_SECRET="..."
 *
 * Nothing is written anywhere.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const results: { name: string; status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP'; detail: string }[] = [];

function record(name: string, status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP', detail: string) {
  results.push({ name, status, detail });
  const icon = status === 'PASS' ? '✓' : status === 'FAIL' ? '✗' : status === 'WARN' ? '!' : '-';
  console.log(`  ${icon} ${name.padEnd(38)} ${detail}`);
}

function readEnvFile(file: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!fs.existsSync(file)) return out;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const mask = (v: string) => (v.length <= 8 ? '***' : `${v.slice(0, 4)}…${v.slice(-2)} (${v.length} chars)`);

async function main() {
  console.log('\nRevenueCat configuration check\n');

  const envFile = readEnvFile(path.join(ROOT, '.env'));
  const hasEnvFile = fs.existsSync(path.join(ROOT, '.env'));

  record('.env file present', hasEnvFile ? 'PASS' : 'FAIL', hasEnvFile ? 'found' : 'missing — copy .env.example to .env');

  // ---- Client SDK keys (public) ----
  const iosKey = envFile.VITE_REVENUECAT_IOS_KEY || '';
  const androidKey = envFile.VITE_REVENUECAT_ANDROID_KEY || '';
  const testKey = envFile.VITE_REVENUECAT_TEST_KEY || '';
  const hasTestKey = testKey.startsWith('test_');
  const missingStatus: 'FAIL' | 'WARN' = hasTestKey ? 'WARN' : 'FAIL';
  const missingDetail = hasTestKey ? 'not set — Test Store key will be used instead' : 'not set';

  if (!iosKey || /your_ios_public_sdk_key/i.test(iosKey)) {
    record('VITE_REVENUECAT_IOS_KEY', missingStatus, missingDetail);
  } else if (iosKey.startsWith('test_')) {
    record('VITE_REVENUECAT_IOS_KEY', 'PASS', `${mask(iosKey)} — Test Store key, not for release builds`);
  } else if (!iosKey.startsWith('appl_')) {
    record('VITE_REVENUECAT_IOS_KEY', 'WARN', `set, but does not start with appl_ — ${mask(iosKey)}`);
  } else {
    record('VITE_REVENUECAT_IOS_KEY', 'PASS', mask(iosKey));
  }

  if (!androidKey || /your_android_public_sdk_key/i.test(androidKey)) {
    record('VITE_REVENUECAT_ANDROID_KEY', missingStatus, missingDetail);
  } else if (androidKey.startsWith('test_')) {
    record('VITE_REVENUECAT_ANDROID_KEY', 'PASS', `${mask(androidKey)} — Test Store key, not for release builds`);
  } else if (!androidKey.startsWith('goog_')) {
    record('VITE_REVENUECAT_ANDROID_KEY', 'WARN', `set, but does not start with goog_ — ${mask(androidKey)}`);
  } else {
    record('VITE_REVENUECAT_ANDROID_KEY', 'PASS', mask(androidKey));
  }

  if (!testKey || /your_/i.test(testKey)) {
    record('VITE_REVENUECAT_TEST_KEY', 'SKIP', 'not set — only needed for Test Store builds');
  } else if (!testKey.startsWith('test_')) {
    record('VITE_REVENUECAT_TEST_KEY', 'WARN', `set, but does not start with test_ — ${mask(testKey)}`);
  } else {
    record('VITE_REVENUECAT_TEST_KEY', 'PASS', `${mask(testKey)} — Test Store only, not for release builds`);
  }

  // ---- Server secrets (from process env only) ----
  const secretKey = process.env.REVENUECAT_SECRET_KEY || '';
  const webhookSecret = process.env.REVENUECAT_WEBHOOK_SECRET || '';
  const firebaseKey = process.env.FIREBASE_WEB_API_KEY || '';

  if (!secretKey) {
    record('REVENUECAT_SECRET_KEY', 'SKIP', 'not in this shell — expected in the Worker, not in .env');
  } else if (!secretKey.startsWith('sk_')) {
    record('REVENUECAT_SECRET_KEY', 'WARN', `set, but does not start with sk_ — ${mask(secretKey)}`);
  } else {
    record('REVENUECAT_SECRET_KEY', 'PASS', `${mask(secretKey)} (not printed in full)`);
  }

  if (!webhookSecret) {
    record('REVENUECAT_WEBHOOK_SECRET', 'SKIP', 'not in this shell — expected in the Worker');
  } else if (webhookSecret.length < 16) {
    record('REVENUECAT_WEBHOOK_SECRET', 'WARN', 'shorter than 16 characters — use a longer random value');
  } else {
    record('REVENUECAT_WEBHOOK_SECRET', 'PASS', `${webhookSecret.length} chars`);
  }

  record('FIREBASE_WEB_API_KEY', firebaseKey ? 'PASS' : 'SKIP', firebaseKey ? 'present' : 'not in this shell — expected in the Worker');

  // ---- Live API connectivity ----
  if (!secretKey) {
    record('RevenueCat API reachability', 'SKIP', 'needs REVENUECAT_SECRET_KEY in this shell');
  } else {
    try {
      const res = await fetch('https://api.revenuecat.com/v1/subscribers/__beeyou_config_check__', {
        headers: { Authorization: `Bearer ${secretKey}` },
      });
      if (res.status === 200) {
        record('RevenueCat API reachability', 'PASS', 'secret key accepted');
      } else if (res.status === 401 || res.status === 403) {
        record('RevenueCat API reachability', 'FAIL', `key rejected (HTTP ${res.status})`);
      } else if (res.status === 404) {
        record('RevenueCat API reachability', 'PASS', 'key accepted (no such subscriber)');
      } else {
        record('RevenueCat API reachability', 'WARN', `unexpected HTTP ${res.status}`);
      }
    } catch (err: any) {
      record('RevenueCat API reachability', 'FAIL', err?.message || 'network error');
    }
  }

  const hasAnyClientKey = Boolean(
    (iosKey && !/your_/i.test(iosKey)) ||
    (androidKey && !/your_/i.test(androidKey)) ||
    (testKey && testKey.startsWith('test_'))
  );

  const failures = results.filter((r) => r.status === 'FAIL').length;
  const warnings = results.filter((r) => r.status === 'WARN').length;

  console.log(`\n${results.length} checks · ${failures} failed · ${warnings} warnings`);
  if (!hasAnyClientKey) {
    console.log('\nNo usable client key: purchases will return STORE_UNAVAILABLE.\n');
    process.exit(1);
  }
  if (failures > 0) {
    console.log('\nConfiguration is incomplete — see the failures above.\n');
    process.exit(1);
  }
  console.log('\nClient configuration looks usable. Remember: Worker secrets are verified separately by the Worker itself.\n');
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
