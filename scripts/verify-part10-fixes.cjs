const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part10_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('=== STARTING PART 10 AUTOMATED VERIFICATION SUITE ===');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_parental_pin_v1', '1234');
    localStorage.setItem('beeyou_active_device_view', 'child');
    localStorage.setItem('beeyou_user_role', 'child');
    sessionStorage.setItem('beeyou_active_device_view', 'child');
  });

  await page.goto('http://127.0.0.1:3000/?view=home', { waitUntil: 'networkidle2' });
  await sleep(1000);

  // --- TEST 1: Caregiver Alert Modal Back Handler & Touch Target ---
  console.log('-> Test 1: Caregiver Alert Modal...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_caregiver_alert_modal'));
  });
  await page.waitForSelector('div[aria-label="Alert / Message Caregiver"]', { timeout: 5000 });
  await sleep(400);

  const alertCloseBtnRect = await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Close"]') ||
                document.querySelector('button[data-compact="true"]');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    return { width: r.width, height: r.height };
  });
  if (!alertCloseBtnRect || Math.round(alertCloseBtnRect.width) < 44 || Math.round(alertCloseBtnRect.height) < 44) {
    throw new Error(`Caregiver alert close button too small: ${JSON.stringify(alertCloseBtnRect)}`);
  }
  console.log(`  [PASS] Caregiver Alert Close Button: ${Math.round(alertCloseBtnRect.width)}x${Math.round(alertCloseBtnRect.height)}px (>=44px)`);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_caregiver_alert.png') });

  // Test back closes modal
  await page.keyboard.press('Escape');
  await sleep(500);

  const alertModalOpenAfter = await page.evaluate(() => {
    return Boolean(document.querySelector('div[aria-label="Alert / Message Caregiver"]'));
  });
  if (alertModalOpenAfter) throw new Error('Caregiver alert modal failed to close on back press');
  console.log('  [PASS] Caregiver Alert Modal Back Handler closed modal');

  // --- TEST 2: Connect Caregiver Modal Back Handler & Touch Target ---
  console.log('\n-> Test 2: Connect Caregiver Modal...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_connect_caregiver_modal'));
  });
  await page.waitForSelector('div[aria-label="Connect Caregiver"]', { timeout: 5000 });
  await sleep(400);

  const connectCloseBtnRect = await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Close caregiver connect modal"]');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    return { width: r.width, height: r.height };
  });
  if (!connectCloseBtnRect || Math.round(connectCloseBtnRect.width) < 44 || Math.round(connectCloseBtnRect.height) < 44) {
    throw new Error(`Connect Caregiver close button too small: ${JSON.stringify(connectCloseBtnRect)}`);
  }
  console.log(`  [PASS] Connect Caregiver Close Button: ${Math.round(connectCloseBtnRect.width)}x${Math.round(connectCloseBtnRect.height)}px (>=44px)`);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_connect_caregiver.png') });

  await page.keyboard.press('Escape');
  await sleep(500);
  const connectModalOpenAfter = await page.evaluate(() => {
    return Boolean(document.querySelector('div[aria-label="Connect Caregiver"]'));
  });
  if (connectModalOpenAfter) throw new Error('Connect Caregiver modal failed to close on back press');
  console.log('  [PASS] Connect Caregiver Modal Back Handler closed modal');

  // --- TEST 3: Family Auth Modal Header Close Button & LIFO Back Navigation ---
  console.log('\n-> Test 3: Family Auth Modal...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_login'));
  });
  await page.waitForSelector('div[aria-label="Shared Family Account"]', { timeout: 5000 });
  await sleep(400);

  const authCloseBtnRect = await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Close family account modal"]');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    return { width: r.width, height: r.height };
  });
  if (!authCloseBtnRect || Math.round(authCloseBtnRect.width) < 44 || Math.round(authCloseBtnRect.height) < 44) {
    throw new Error(`Family Auth close button too small: ${JSON.stringify(authCloseBtnRect)}`);
  }
  console.log(`  [PASS] Family Auth Close Button: ${Math.round(authCloseBtnRect.width)}x${Math.round(authCloseBtnRect.height)}px (>=44px)`);

  // Switch to register tab
  await page.evaluate(() => {
    const regTab = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('register') || (b.innerText || '').toLowerCase().includes('create'));
    if (regTab) regTab.click();
  });
  await sleep(500);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_family_auth.png') });

  // First back: should return to login tab
  await page.keyboard.press('Escape');
  await sleep(500);

  const authStillOpenAfterFirstBack = await page.evaluate(() => {
    const el = document.querySelector('div[aria-label="Shared Family Account"]');
    return Boolean(el);
  });
  if (!authStillOpenAfterFirstBack) throw new Error('Family auth modal prematurely exited instead of returning to login tab');
  console.log('  [PASS] Family Auth LIFO: Back returned to Login tab while keeping modal open');

  // Second back: should close modal
  await page.keyboard.press('Escape');
  await sleep(500);

  const authOpenAfterSecondBack = await page.evaluate(() => {
    return Boolean(document.querySelector('div[aria-label="Shared Family Account"]'));
  });
  if (authOpenAfterSecondBack) throw new Error('Family auth modal failed to close on second back press');
  console.log('  [PASS] Family Auth Modal Back Handler closed modal cleanly');

  // --- TEST 4: Paywall Modal & Touch Target ---
  console.log('\n-> Test 4: Paywall Modal...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_paywall_modal'));
  });
  await page.waitForSelector('#beeyou-paywall-modal', { timeout: 5000 });
  await sleep(400);

  const paywallCloseBtnRect = await page.evaluate(() => {
    const btn = document.querySelector('#beeyou-paywall-modal button[aria-label="Close"]');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    return { width: r.width, height: r.height };
  });
  if (!paywallCloseBtnRect || Math.round(paywallCloseBtnRect.width) < 44 || Math.round(paywallCloseBtnRect.height) < 44) {
    throw new Error(`Paywall close button too small: ${JSON.stringify(paywallCloseBtnRect)}`);
  }
  console.log(`  [PASS] Paywall Close Button: ${Math.round(paywallCloseBtnRect.width)}x${Math.round(paywallCloseBtnRect.height)}px (>=44px)`);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_paywall.png') });

  await page.keyboard.press('Escape');
  await sleep(500);
  const paywallOpenAfter = await page.evaluate(() => {
    return Boolean(document.querySelector('#beeyou-paywall-modal'));
  });
  if (paywallOpenAfter) throw new Error('Paywall modal failed to close on back press');
  console.log('  [PASS] Paywall Modal Back Handler closed modal');

  // --- TEST 5: Pin Modal & Touch Target ---
  console.log('\n-> Test 5: Pin Modal...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_pin_modal'));
  });
  await page.waitForSelector('div[aria-label="Caregiver PIN Access"]', { timeout: 5000 });
  await sleep(400);

  const pinCloseBtnRect = await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Close PIN modal"]');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    return { width: r.width, height: r.height };
  });
  if (!pinCloseBtnRect || Math.round(pinCloseBtnRect.width) < 44 || Math.round(pinCloseBtnRect.height) < 44) {
    throw new Error(`PIN close button too small: ${JSON.stringify(pinCloseBtnRect)}`);
  }
  console.log(`  [PASS] PIN Close Button: ${Math.round(pinCloseBtnRect.width)}x${Math.round(pinCloseBtnRect.height)}px (>=44px)`);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_pin_modal.png') });

  // Test forgot PIN view switch then LIFO back to keypad
  await page.evaluate(() => {
    const forgotBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('forgot pin'));
    if (forgotBtn) forgotBtn.click();
  });
  await sleep(400);

  // Back returns to keypad
  await page.keyboard.press('Escape');
  await sleep(400);

  const inKeypad = await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll('h3')).find(h => (h.innerText || '').includes('Caregiver Access'));
    return Boolean(el);
  });
  if (!inKeypad) throw new Error('PIN modal failed to return to keypad on back press');
  console.log('  [PASS] PIN Modal LIFO: Back returned to keypad');

  // Second back closes PIN modal
  await page.keyboard.press('Escape');
  await sleep(400);
  const pinOpenAfter = await page.evaluate(() => {
    return Boolean(document.querySelector('div[aria-label="Caregiver PIN Access"]'));
  });
  if (pinOpenAfter) throw new Error('PIN modal failed to close on second back press');
  console.log('  [PASS] PIN Modal Back Handler closed modal');

  // --- TEST 6: Landscape Phone Viewport Verification ---
  console.log('\n-> Test 6: Landscape Phone Viewport Verification...');
  await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_caregiver_alert_modal'));
  });
  await page.waitForSelector('div[aria-label="Alert / Message Caregiver"]', { timeout: 5000 });
  await sleep(400);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_landscape_caregiver_alert.png') });
  console.log('  [PASS] Landscape Caregiver Alert Modal captured');
  await page.keyboard.press('Escape');
  await sleep(400);

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_connect_caregiver_modal'));
  });
  await page.waitForSelector('div[aria-label="Connect Caregiver"]', { timeout: 5000 });
  await sleep(400);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_landscape_connect_caregiver.png') });
  console.log('  [PASS] Landscape Connect Caregiver Modal captured');
  await page.keyboard.press('Escape');
  await sleep(400);

  await browser.close();
  console.log('\n=== ALL PART 10 VERIFICATION TESTS PASSED SUCCESSFULLY! ===');
}

run().catch((err) => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
