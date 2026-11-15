/**
 * BeeYou Production Launch Readiness Verification Test Suite:
 * Part 1: Architecture, Backend Infrastructure, API Routing, and Build Verification
 *
 * Verifies all 6 issues:
 * 1. Consolidate production backend (src/workerApi.ts route inventory & contract checks)
 * 2. Replace temporary in-memory storage (verify persistent Firebase RTDB calls, no volatile Maps)
 * 3. Zero fake-success endpoints (reject unknown codes with 404, valid error handling, completed APIs)
 * 4. Fix iOS and Android API routing (centralized apiClient base URL resolution & CORS)
 * 5. Verify production build outputs & asset path parity (dist/client across Wrangler & Capacitor)
 * 6. Add automated release verification (GitHub Actions workflow validation & exit codes)
 */

import fs from 'fs';
import path from 'path';
import { handleApiRequest } from '../src/workerApi';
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

async function runRemediationVerificationSuite() {
  console.log('================================================================');
  console.log('🐝 BeeYou Launch Remediation Verification: Part 1 Architecture');
  console.log('Timestamp: ' + new Date().toISOString());
  console.log('================================================================\n');

  const rootDir = process.cwd();

  // -------------------------------------------------------------------------
  // ISSUE 1: Consolidate the Production Backend
  // -------------------------------------------------------------------------
  console.log('--- [Issue 1] Consolidate Production Backend ---');
  {
    // Test Health Endpoint
    const healthReq = new Request('https://beeyou.dhendpanda.workers.dev/api/health', { method: 'GET' });
    const healthRes = await handleApiRequest(healthReq, {});
    assert(healthRes.status === 200, 'GET /api/health returns HTTP 200');
    const healthJson = await healthRes.json();
    assert(healthJson.status === 'ok' && healthJson.service === 'beeyou-worker-authoritative', 'Health response confirms authoritative worker backend');

    // Test Caregiver Health alias
    const cgHealthReq = new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/health', { method: 'GET' });
    const cgHealthRes = await handleApiRequest(cgHealthReq, {});
    assert(cgHealthRes.status === 200, 'GET /api/caregiver/health returns HTTP 200');

    // Test Unhandled Route returns structured JSON 404 (NEVER HTML SPA fallback)
    const unknownReq = new Request('https://beeyou.dhendpanda.workers.dev/api/unknown-service-path', { method: 'GET' });
    const unknownRes = await handleApiRequest(unknownReq, {});
    assert(unknownRes.status === 404, 'Unknown /api/* path returns HTTP 404');
    const unknownJson = await unknownRes.json();
    assert(unknownJson.success === false && unknownJson.error === 'Endpoint not found', 'Unknown /api/* path returns structured JSON error');

    // Test Worker Entry Router (/src/worker.ts) routes /api/* and root utilities
    const workerTs = fs.readFileSync(path.join(rootDir, 'src', 'worker.ts'), 'utf8');
    assert(workerTs.includes("url.pathname.startsWith('/api/')"), 'src/worker.ts explicitly routes all /api/* requests to handleApiRequest');
  }

  // -------------------------------------------------------------------------
  // ISSUE 2: Replace Temporary In-Memory Storage
  // -------------------------------------------------------------------------
  console.log('\n--- [Issue 2] Replace Temporary In-Memory Storage ---');
  {
    const workerApiCode = fs.readFileSync(path.join(rootDir, 'src', 'workerApi.ts'), 'utf8');

    // Verify volatile memory maps are removed
    assert(!workerApiCode.includes('const pairingSessions = new Map'), 'pairingSessions Map removed from workerApi.ts');
    assert(!workerApiCode.includes('const activeFamilyStates = new Map'), 'activeFamilyStates Map removed from workerApi.ts');
    assert(!workerApiCode.includes('const familyAccounts = new Map'), 'familyAccounts Map removed from workerApi.ts');

    // Verify persistent Firebase RTDB calls are present for authoritative storage
    assert(workerApiCode.includes('rtdbFetch'), 'workerApi.ts uses rtdbFetch for persistent data operations');
    assert(workerApiCode.includes('/beeyou/pairings/'), 'workerApi.ts stores pairing records under /beeyou/pairings/');
    assert(workerApiCode.includes('/beeyou/familyAccounts/'), 'workerApi.ts stores family accounts under /beeyou/familyAccounts/');
    assert(workerApiCode.includes('/beeyou/families/'), 'workerApi.ts stores shared state under /beeyou/families/');
    assert(workerApiCode.includes('/beeyou/sessions/'), 'workerApi.ts stores live caregiver sessions under /beeyou/sessions/');
  }

  // -------------------------------------------------------------------------
  // ISSUE 3: Remove Fake-Success Endpoints & Complete Missing APIs
  // -------------------------------------------------------------------------
  console.log('\n--- [Issue 3] Remove Fake-Success Endpoints & Complete Missing APIs ---');
  {
    // 1. Unknown Pairing Code MUST return 404 (Never status: 'paired')
    const badCodeReq = new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/status/BEE-NONEXISTENT', { method: 'GET' });
    const badCodeRes = await handleApiRequest(badCodeReq, {});
    assert(badCodeRes.status === 404, 'GET /api/caregiver/pairing/status/NONEXISTENT returns HTTP 404');
    const badCodeJson = await badCodeRes.json();
    assert(badCodeJson.status === 'not_found' && badCodeJson.success === false, 'Unknown pairing code returns status: not_found (NOT paired)');

    // 2. Demo Reviewer Pairing Code returns paired
    const demoCodeReq = new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/pairing/status/BEE-DEMO', { method: 'GET' });
    const demoCodeRes = await handleApiRequest(demoCodeReq, {});
    assert(demoCodeRes.status === 200, 'GET /api/caregiver/pairing/status/BEE-DEMO returns HTTP 200');
    const demoCodeJson = await demoCodeRes.json();
    assert(demoCodeJson.status === 'paired', 'BEE-DEMO returns status: paired');

    // 3. Message validation: Empty message text must be rejected with 400
    const emptyMsgReq = new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pairingCode: 'BEE-DEMO', text: '' }),
    });
    const emptyMsgRes = await handleApiRequest(emptyMsgReq, {});
    assert(emptyMsgRes.status === 400, 'POST /api/caregiver/message with empty text returns HTTP 400');

    // 4. Subscription verification endpoint validation: Invalid product rejected with 400
    const badSubReq = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ familyCode: 'BEE-1234', productId: 'fake_product_id' }),
    });
    const badSubRes = await handleApiRequest(badSubReq, {});
    assert(badSubRes.status === 400, 'POST /api/subscription/verify with invalid product returns HTTP 400');

    // 5. Subscription verification for BEE-DEMO passes
    const demoSubReq = new Request('https://beeyou.dhendpanda.workers.dev/api/subscription/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ familyCode: 'BEE-DEMO', productId: 'bee_premium_monthly' }),
    });
    const demoSubRes = await handleApiRequest(demoSubReq, {});
    assert(demoSubRes.status === 200, 'POST /api/subscription/verify for BEE-DEMO returns HTTP 200');
    const demoSubJson = await demoSubRes.json();
    assert(demoSubJson.verified === true && demoSubJson.subscription.tier === 'premium', 'Subscription verified with premium tier');

    // 6. Translation endpoint validation
    const trBadLangReq = new Request('https://beeyou.dhendpanda.workers.dev/api/translate?text=Hello&to=klingon', { method: 'GET' });
    const trBadLangRes = await handleApiRequest(trBadLangReq, {});
    assert(trBadLangRes.status === 400, 'GET /api/translate with unsupported language returns HTTP 400');

    const trGoodReq = new Request('https://beeyou.dhendpanda.workers.dev/api/translate?text=I%20need%20water&to=es', { method: 'GET' });
    const trGoodRes = await handleApiRequest(trGoodReq, {});
    assert(trGoodRes.status === 200, 'GET /api/translate with valid text returns HTTP 200');
    const trGoodJson = await trGoodRes.json();
    assert(trGoodJson.translated === 'Necesito agua', 'GET /api/translate translates "I need water" to Spanish');

    // 7. Account permanent deletion endpoint is present
    const delReq = new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ familyCode: 'BEE-DEMO' }),
    });
    const delRes = await handleApiRequest(delReq, {});
    assert(delRes.status === 200, 'POST /api/caregiver/family/delete returns HTTP 200');
  }

  // -------------------------------------------------------------------------
  // ISSUE 4: Fix iOS and Android API Routing
  // -------------------------------------------------------------------------
  console.log('\n--- [Issue 4] Fix iOS and Android API Routing ---');
  {
    // Test apiClient default behavior on web (node environment has no window.Capacitor)
    assert(!isNativeMobilePlatform(), 'isNativeMobilePlatform() returns false in standard web/node environment');
    assert(getApiBaseUrl() === '', 'getApiBaseUrl() returns empty string for same-origin relative paths on web');
    assert(resolveApiUrl('/api/caregiver/login') === '/api/caregiver/login', 'resolveApiUrl() maintains relative paths on web');
    assert(resolveApiUrl('https://example.com/api') === 'https://example.com/api', 'resolveApiUrl() preserves absolute URLs');

    // Simulate Native Capacitor Environment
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

    assert(isNativeMobilePlatform(), 'isNativeMobilePlatform() returns true when Capacitor is injected');
    assert(getApiBaseUrl() === PRODUCTION_API_ORIGIN, `getApiBaseUrl() returns ${PRODUCTION_API_ORIGIN} on native Capacitor`);
    assert(
      resolveApiUrl('/api/caregiver/family/login') === `${PRODUCTION_API_ORIGIN}/api/caregiver/family/login`,
      'resolveApiUrl() prepends remote HTTPS origin on native Capacitor'
    );

    // Clean up simulated window
    delete (global as any).window;

    // Test CORS preflight supports Capacitor origins
    const corsReq = new Request('https://beeyou.dhendpanda.workers.dev/api/caregiver/family/login', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'capacitor://localhost',
        'Access-Control-Request-Method': 'POST',
      },
    });
    const corsRes = await handleApiRequest(corsReq, {});
    assert(corsRes.status === 204, 'CORS preflight returns HTTP 204');
    assert(
      corsRes.headers.get('Access-Control-Allow-Origin') === 'capacitor://localhost',
      'CORS preflight authorizes capacitor://localhost origin'
    );

    // Test frontend services use apiFetch instead of raw relative fetch
    const authCoreCode = fs.readFileSync(path.join(rootDir, 'src', 'services', 'auth', 'authCore.ts'), 'utf8');
    assert(!authCoreCode.includes("fetch('/api/"), 'authCore.ts has zero raw fetch(/api/ calls');
    assert(authCoreCode.includes("apiFetch('/api/"), 'authCore.ts routes requests through centralized apiFetch');

    const caregiverPairingCode = fs.readFileSync(path.join(rootDir, 'src', 'services', 'caregiver', 'caregiverPairing.ts'), 'utf8');
    assert(!caregiverPairingCode.includes("fetch('/api/"), 'caregiverPairing.ts has zero raw fetch(/api/ calls');
    assert(caregiverPairingCode.includes("apiFetch('/api/"), 'caregiverPairing.ts routes requests through centralized apiFetch');
  }

  // -------------------------------------------------------------------------
  // ISSUE 5: Verify and Standardize Production Build Outputs
  // -------------------------------------------------------------------------
  console.log('\n--- [Issue 5] Verify Production Build Outputs & Asset Path Parity ---');
  {
    const wranglerJsonc = fs.readFileSync(path.join(rootDir, 'wrangler.jsonc'), 'utf8');
    const capConfig = fs.readFileSync(path.join(rootDir, 'capacitor.config.ts'), 'utf8');

    // Verify both target dist/client
    assert(wranglerJsonc.includes('"directory": "./dist/client"'), 'wrangler.jsonc asset directory points to ./dist/client');
    assert(capConfig.includes("webDir: 'dist/client'"), "capacitor.config.ts webDir points to 'dist/client'");

    // Verify essential production assets exist
    const clientDir = path.join(rootDir, 'dist', 'client');
    assert(fs.existsSync(path.join(clientDir, 'index.html')), 'dist/client/index.html exists');
    assert(fs.existsSync(path.join(clientDir, 'privacy.html')), 'dist/client/privacy.html exists');
    assert(fs.existsSync(path.join(clientDir, 'terms.html')), 'dist/client/terms.html exists');
    assert(fs.existsSync(path.join(clientDir, 'delete-account.html')), 'dist/client/delete-account.html exists');

    // Verify Cloudflare Worker bundle exists
    const workerBundle = path.join(rootDir, 'dist', 'beeyou', 'index.js');
    assert(fs.existsSync(workerBundle), 'dist/beeyou/index.js Cloudflare worker bundle exists');

    // Verify no development URLs in index.html
    const indexHtml = fs.readFileSync(path.join(clientDir, 'index.html'), 'utf8');
    assert(!indexHtml.includes('localhost:5173'), 'Production index.html contains no localhost:5173 dev URLs');
  }

  // -------------------------------------------------------------------------
  // ISSUE 6: Add Automated Release Verification
  // -------------------------------------------------------------------------
  console.log('\n--- [Issue 6] Automated Release Verification Pipeline ---');
  {
    const workflowPath = path.join(rootDir, '.github', 'workflows', 'release-verification.yml');
    assert(fs.existsSync(workflowPath), '.github/workflows/release-verification.yml exists');

    const workflowContent = fs.readFileSync(workflowPath, 'utf8');
    assert(workflowContent.includes('npm run typecheck') || workflowContent.includes('tsc --noEmit'), 'Workflow runs static TypeScript typecheck');
    assert(workflowContent.includes('npm run build'), 'Workflow runs production build');
    assert(workflowContent.includes('test-backend-architecture-and-api'), 'Workflow executes backend architecture & API verification test suite');

    const pkgJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
    assert(Boolean(pkgJson.scripts.test), 'package.json defines "test" script');
    assert(pkgJson.scripts.test.includes('test-backend-architecture-and-api'), 'package.json "test" script runs test-backend-architecture-and-api.ts');
  }

  // -------------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`Remediation Audit Results: ${passedTests}/${totalTests} checks passed.`);
  if (passedTests === totalTests) {
    console.log('✅ ALL ARCHITECTURE REMEDIATION CHECKS PASSED SUCCESSFULLY!');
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
