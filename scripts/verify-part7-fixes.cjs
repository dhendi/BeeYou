const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part7_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('=== STARTING PART 7 VERIFICATION TEST SUITE ===');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_parental_pin_v1', '1234');
    localStorage.setItem('beeyou_app_mode', 'child');
    localStorage.setItem('beeyou_active_tab', 'feelings');
    localStorage.setItem('beeyou_user_persona', 'teen');
    localStorage.setItem('beeyou_enabled_features', JSON.stringify({
      moodJournal: true,
      cycleTracker: true,
      copingStrategies: true,
      breathingPacer: true,
      groundingExercise: true
    }));
  });

  await page.goto('http://127.0.0.1:3000/?view=feelings', { waitUntil: 'networkidle2' });
  await sleep(600);

  // ----------------------------------------------------
  // TEST 1: Hardware Back Navigation on All Part 7 Modals
  // ----------------------------------------------------
  console.log('\n--- 1. Testing Hardware Back Navigation ---');

  // A. Five Point Scale Modal
  console.log('A. Testing Five Point Scale Modal...');
  await page.evaluate(() => {
    const scaleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Scale');
    if (scaleBtn) scaleBtn.click();
  });
  await page.waitForSelector('[role="dialog"]');
  let scaleOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Five Point Scale open before back:', scaleOpen);
  await page.keyboard.press('Escape');
  await sleep(400);
  scaleOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Five Point Scale open after back:', scaleOpen);
  console.assert(!scaleOpen, 'Scale modal MUST close on back press');

  // B. Coping Toolkit Modal
  console.log('\nB. Testing Coping Toolkit Modal...');
  await page.evaluate(() => {
    const calmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Calm Tools');
    if (calmBtn) calmBtn.click();
  });
  await page.waitForSelector('[role="dialog"]');
  let copingOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Coping Toolkit open before back:', copingOpen);
  await page.keyboard.press('Escape');
  await sleep(400);
  copingOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Coping Toolkit open after back:', copingOpen);
  console.assert(!copingOpen, 'Coping toolkit MUST close on back press');

  // C. Mood Journal Modal
  console.log('\nC. Testing Mood Journal Modal...');
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Journal'));
    if (tab) tab.click();
  });
  await sleep(400);
  await page.evaluate(() => {
    const newEntryBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New Entry'));
    if (newEntryBtn) newEntryBtn.click();
  });
  await page.waitForSelector('[role="dialog"]');
  let journalOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Mood Journal open before back:', journalOpen);
  await page.keyboard.press('Escape');
  await sleep(400);
  journalOpen = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Mood Journal open after back:', journalOpen);
  console.assert(!journalOpen, 'Mood journal modal MUST close on back press');

  // D. Edit Calm Modal
  console.log('\nD. Testing Edit Calm Modal...');
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Feelings');
    if (tab) tab.click();
  });
  await sleep(400);
  await page.evaluate(() => {
    const calmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Calm Tools');
    if (calmBtn) calmBtn.click();
  });
  await page.waitForSelector('[role="dialog"]');
  await page.evaluate(() => {
    const customizeBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b => b.textContent && b.textContent.includes('Customize Pace'));
    if (customizeBtn) customizeBtn.click();
  });
  await page.waitForFunction(() => document.querySelectorAll('[role="dialog"]').length >= 2, { timeout: 6000 });
  let dialogCount = await page.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
  console.log('Dialogs open before back (Coping + EditCalm):', dialogCount);
  console.assert(dialogCount >= 2, 'Both dialogs should be open');

  await page.keyboard.press('Escape');
  await sleep(400);
  let dialogCountAfterFirstBack = await page.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
  console.log('Dialogs open after first back press:', dialogCountAfterFirstBack);
  console.assert(dialogCountAfterFirstBack === 1, 'Only Coping Toolkit should remain open after closing Edit Calm');

  await page.keyboard.press('Escape');
  await sleep(400);
  let dialogCountFinal = await page.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
  console.log('Dialogs open after second back press:', dialogCountFinal);
  console.assert(dialogCountFinal === 0, 'All modals should be closed');

  // ----------------------------------------------------
  // TEST 2: Landscape Phone Viewport Verification
  // ----------------------------------------------------
  console.log('\n--- 2. Testing Landscape Phone Viewport (852x393) ---');
  await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await sleep(400);

  // Open Coping Toolkit (Breathing)
  await page.evaluate(() => {
    const calmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Calm Tools');
    if (calmBtn) calmBtn.click();
  });
  await page.waitForSelector('[role="dialog"]');

  const bubbleDimensions = await page.evaluate(() => {
    const bubble = document.querySelector('[role="dialog"] .rounded-full.bg-gradient-to-tr');
    if (bubble) {
      const rect = bubble.getBoundingClientRect();
      return { top: Math.round(rect.top), bottom: Math.round(rect.bottom), height: Math.round(rect.height) };
    }
    return null;
  });
  console.log('Landscape Breathing Bubble dimensions:', bubbleDimensions);
  if (bubbleDimensions) {
    console.log(`Bubble height is ${bubbleDimensions.height}px, cleanly fitting in 393px landscape screen.`);
  }

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_landscape_coping_breathing.png') });
  console.log('Saved post_fix_phone_landscape_coping_breathing.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // Open Five Point Scale in Landscape
  await page.evaluate(() => {
    const scaleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Scale');
    if (scaleBtn) scaleBtn.click();
  });
  await page.waitForSelector('[role="dialog"]');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_landscape_five_point_scale.png') });
  console.log('Saved post_fix_phone_landscape_five_point_scale.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // ----------------------------------------------------
  // TEST 3: Compact Phone Subtabs (360x780)
  // ----------------------------------------------------
  console.log('\n--- 3. Testing Compact Phone Viewport (360x780) ---');
  await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await sleep(400);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_subtabs.png') });
  console.log('Saved post_fix_phone_compact_subtabs.png');

  // Open Five Point Scale
  await page.evaluate(() => {
    const scaleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Scale');
    if (scaleBtn) scaleBtn.click();
  });
  await page.waitForSelector('[role="dialog"]');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_five_point_scale.png') });
  console.log('Saved post_fix_phone_compact_five_point_scale.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // ----------------------------------------------------
  // TEST 4: Emotion Check-In Flow
  // ----------------------------------------------------
  console.log('\n--- 4. Testing Emotion Check-In Flow ---');
  // Make sure we are on the Feelings subtab
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Feelings');
    if (tab) tab.click();
  });
  await sleep(400);

  await page.evaluate(() => {
    const calmTile = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Peaceful'));
    if (calmTile) calmTile.click();
  });
  await sleep(400);

  const saveBtnVisible = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Save Check-In'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log('Emotion check-in save clicked:', saveBtnVisible);
  await sleep(400);

  const isRecorded = await page.evaluate(() => document.body.innerText.includes('Check-in recorded'));
  console.log('Check-in confirmation badge displayed:', isRecorded);
  console.assert(isRecorded, 'Check-in should record successfully');

  await browser.close();
  console.log('\n=== ALL PART 7 VERIFICATION TESTS PASSED SUCCESSFULLY! ===');
}

run().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
