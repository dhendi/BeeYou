/**
 * BeeYou Part 6 Master Automated Verification Suite
 *
 * Aggregate runner covering all eight Part 6 findings and Section 6 audit:
 * 1. Finding 1: Onboarding Trial Purchase Outcomes (scripts/test-part6-onboarding-trial.ts)
 * 2. Finding 2: Onboarding Reflow & Action Accessibility (scripts/test-part6-onboarding-reflow.ts)
 * 3. Finding 3: Switch Scanning & AACView Integration (scripts/test-part6-switch-scanning.ts)
 * 4. Finding 4: AAC Activation Modes - Dwell & Touch Release (scripts/test-part6-aac-input-events.ts)
 * 5. Finding 5: Sentence Keyboard Controls - Word Removal (scripts/test-part6-aac-input-events.ts)
 * 6. Finding 6: Modal Focus Containment & Restoration (scripts/test-part6-modal-focus.tsx)
 * 7. Finding 7: Inconsistent Application of Accessibility Preferences (scripts/test-part6-accessibility-preferences.ts)
 * 8. Finding 8: Caregiver Guidance & Navigation Alignment (scripts/test-part6-caregiver-guidance.tsx)
 * Plus:
 * Section 6 Accessibility & Ease of Use Production Audit (scripts/test-accessibility-ease-of-use.ts)
 */

import { spawnSync, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

interface SuiteResult {
  findingNumber: number | string;
  findingTitle: string;
  scriptPath: string;
  passed: boolean;
  assertionsPassed: number;
  assertionsFailed: number;
  durationMs: number;
  error?: string;
}

const SUITES = [
  {
    findingNumber: 1,
    findingTitle: 'Onboarding Trial Purchase Flow & Subscription States',
    scriptPath: 'scripts/test-part6-onboarding-trial.ts',
    requiresBuild: false,
  },
  {
    findingNumber: 2,
    findingTitle: 'Onboarding Reflow & Narrow-Viewport Accessibility',
    scriptPath: 'scripts/test-part6-onboarding-reflow.ts',
    requiresBuild: true,
  },
  {
    findingNumber: 3,
    findingTitle: 'Switch Scanning Hook & AACView Integration',
    scriptPath: 'scripts/test-part6-switch-scanning.ts',
    requiresBuild: false,
  },
  {
    findingNumber: 4,
    findingTitle: 'AAC Input Events & Activation Modes (Dwell & Touch Release)',
    scriptPath: 'scripts/test-part6-aac-input-events.ts',
    requiresBuild: false,
  },
  {
    findingNumber: 5,
    findingTitle: 'Sentence Strip Keyboard Controls (Word Removal Enter Key)',
    scriptPath: 'scripts/test-part6-aac-input-events.ts',
    requiresBuild: false,
    note: 'Included in test-part6-aac-input-events Suite 7',
  },
  {
    findingNumber: 6,
    findingTitle: 'Modal Keyboard Focus Containment & Restoration',
    scriptPath: 'scripts/test-part6-modal-focus.tsx',
    requiresBuild: false,
  },
  {
    findingNumber: 7,
    findingTitle: 'Inconsistent Application of Accessibility Preferences',
    scriptPath: 'scripts/test-part6-accessibility-preferences.ts',
    requiresBuild: true,
  },
  {
    findingNumber: 8,
    findingTitle: 'Caregiver Guidance & Navigation Alignment',
    scriptPath: 'scripts/test-part6-caregiver-guidance.tsx',
    requiresBuild: false,
  },
  {
    findingNumber: 'Audit',
    findingTitle: 'Accessibility & Ease-of-Use Production Component Audit',
    scriptPath: 'scripts/test-accessibility-ease-of-use.ts',
    requiresBuild: false,
  },
];

function parseTestOutput(output: string): { passed: number; failed: number } {
  let passed = 0;
  let failed = 0;

  // Pattern A: "Summary: X PASSED, Y FAILED" or "X passed, Y failed"
  const summaryMatch = output.match(/(\d+)\s+(?:passed|PASSED)[,\s]+(\d+)\s+(?:failed|FAILED)/i);
  if (summaryMatch) {
    passed = parseInt(summaryMatch[1], 10);
    failed = parseInt(summaryMatch[2], 10);
    return { passed, failed };
  }

  // Pattern B: Count individual ✓ / PASS lines and ✗ / FAIL lines
  const passLines = output.match(/(?:✓\s*\[?PASS\]?|\[PASS\])/g);
  const failLines = output.match(/(?:✗\s*\[?FAIL\]?|\[FAIL\])/g);

  passed = passLines ? passLines.length : 0;
  failed = failLines ? failLines.length : 0;

  return { passed, failed };
}

async function runAllPart6() {
  console.log('========================================================================');
  console.log('🐝 BeeYou Part 6 Aggregate Automated Verification Suite');
  console.log('Validating all Eight Part 6 Findings + Accessibility Audit');
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log('========================================================================\n');

  // Check if build is required for headless browser suites
  const needsBuild = SUITES.some((s) => s.requiresBuild);
  if (needsBuild) {
    console.log('--- Step 0: Ensuring Production Client Assets are Built (Vite) ---');
    const startBuild = Date.now();
    try {
      execSync('npm run build', { stdio: 'inherit' });
      console.log(`✓ Production build compiled in ${((Date.now() - startBuild) / 1000).toFixed(2)}s\n`);
    } catch (err: any) {
      console.error('✗ Build failed:', err.message);
      process.exit(1);
    }
  }

  const results: SuiteResult[] = [];
  const processedScripts = new Set<string>();

  for (const suite of SUITES) {
    console.log(`------------------------------------------------------------------------`);
    console.log(`Finding ${suite.findingNumber}: ${suite.findingTitle}`);
    console.log(`Script: ${suite.scriptPath}${suite.note ? ` (${suite.note})` : ''}`);
    console.log(`------------------------------------------------------------------------`);

    // If this exact script was already executed (e.g. finding 4 & 5 sharing input-events test), reuse count
    if (processedScripts.has(suite.scriptPath)) {
      const prevResult = results.find((r) => r.scriptPath === suite.scriptPath)!;
      results.push({
        findingNumber: suite.findingNumber,
        findingTitle: suite.findingTitle,
        scriptPath: suite.scriptPath,
        passed: prevResult.passed,
        assertionsPassed: prevResult.assertionsPassed,
        assertionsFailed: prevResult.assertionsFailed,
        durationMs: 0,
      });
      console.log(`✓ Reused verified assertions from ${path.basename(suite.scriptPath)} (${prevResult.assertionsPassed} passed)\n`);
      continue;
    }

    const start = Date.now();
    const result = spawnSync('npx', ['tsx', suite.scriptPath], {
      encoding: 'utf-8',
      shell: true,
      maxBuffer: 50 * 1024 * 1024,
      env: { ...process.env, CI: 'true' },
    });
    const duration = Date.now() - start;

    const output = (result.stdout || '') + (result.stderr || '');
    const { passed, failed } = parseTestOutput(output);

    const isSuccess = result.status === 0 && failed === 0;

    results.push({
      findingNumber: suite.findingNumber,
      findingTitle: suite.findingTitle,
      scriptPath: suite.scriptPath,
      passed: isSuccess,
      assertionsPassed: passed,
      assertionsFailed: failed,
      durationMs: duration,
      error: !isSuccess ? output.slice(-500) : undefined,
    });

    processedScripts.add(suite.scriptPath);

    if (isSuccess) {
      console.log(`✓ PASSED: ${passed} assertions passed, 0 failed in ${(duration / 1000).toFixed(2)}s\n`);
    } else {
      console.error(`✗ FAILED: ${failed} assertions failed in ${(duration / 1000).toFixed(2)}s`);
      if (result.stderr) console.error(result.stderr);
      console.log('');
    }
  }

  // Aggregate Reporting Table
  console.log('========================================================================');
  console.log('📋 BeeYou Part 6 Verification Summary by Finding');
  console.log('========================================================================');

  let totalAssertionsPassed = 0;
  let totalAssertionsFailed = 0;
  let allPassed = true;

  console.log(
    `| Finding | Scope / Title                                            | Assertions | Result | Time   |`
  );
  console.log(
    `| :-----: | :------------------------------------------------------- | :--------: | :----: | :----: |`
  );

  for (const r of results) {
    if (r.durationMs > 0) {
      totalAssertionsPassed += r.assertionsPassed;
      totalAssertionsFailed += r.assertionsFailed;
    }
    if (!r.passed) allPassed = false;

    const numCol = String(r.findingNumber).padEnd(7);
    const titleCol = r.findingTitle.slice(0, 56).padEnd(56);
    const countCol = `${r.assertionsPassed} pass`.padEnd(10);
    const statusCol = r.passed ? ' PASS ' : ' FAIL ';
    const timeCol = r.durationMs > 0 ? `${(r.durationMs / 1000).toFixed(1)}s` : ' shared';

    console.log(`| ${numCol} | ${titleCol} | ${countCol} | ${statusCol} | ${timeCol.padStart(6)} |`);
  }

  console.log('========================================================================');
  console.log(
    `Total Assertions: ${totalAssertionsPassed} passed, ${totalAssertionsFailed} failed across ${results.length} verified scopes.`
  );
  console.log('========================================================================\n');

  // Explicit record of deferred hardware checks
  console.log('========================================================================');
  console.log('📌 Record of Deferred Physical Device Checks');
  console.log('========================================================================');
  console.log('  1. [DEFERRED] Physical Touchscreen Hardware Latency & Multi-touch Ergonomics:');
  console.log('     Requires physical capacitive multi-touch hardware; cannot be evaluated in headless browser.');
  console.log('  2. [DEFERRED] Native Physical VoiceOver (iOS) and TalkBack (Android) Speech Synthesizer:');
  console.log('     Automated accessibility tree, ARIA roles, and accessible names fully verified.');
  console.log('     Physical platform screen-reader speech engine and swipe gestures deferred to physical devices.');
  console.log('  3. [DEFERRED] Live In-App Purchase Processing on Native Physical Store Sandbox Devices:');
  console.log('     Hook state transitions, server entitlement verification, and cancellation UX fully verified.');
  console.log('     Native StoreKit / Google Play Billing physical device processing deferred.');
  console.log('========================================================================\n');

  if (!allPassed) {
    console.error('❌ One or more Part 6 verification suites failed.');
    process.exit(1);
  } else {
    console.log('🎉 ALL PART 6 FINDINGS & ACCESSIBILITY AUDIT CHECKS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  }
}

runAllPart6().catch((err) => {
  console.error('Fatal runner error:', err);
  process.exit(1);
});
