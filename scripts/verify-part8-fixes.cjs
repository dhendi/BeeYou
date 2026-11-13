const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part8_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('=== STARTING PART 8 VERIFICATION TEST SUITE ===');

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
    localStorage.setItem('beeyou_active_tab', 'me');
    localStorage.setItem('beeyou_user_persona', 'teen');
    localStorage.setItem('beeyou_me_customized', 'true');
    localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify([
      { id: 'about-me', enabled: true },
      { id: 'medications', enabled: true },
      { id: 'cycle-tracker', enabled: true },
      { id: 'evening-reflection', enabled: true },
      { id: 'spoon-budget', enabled: true }
    ]));
    localStorage.setItem('beeyou_medications', JSON.stringify([
      {
        id: 'med-user-daily',
        name: 'Methylphenidate ER',
        dosage: 18,
        unit: 'mg',
        times: ['08:00'],
        frequency: 'daily',
        totalQuantity: 28,
        refillThreshold: 5,
        instructions: 'Take with breakfast',
        active: true,
        takenTimesToday: []
      }
    ]));
    localStorage.setItem('beeyou_cycle_settings_v1', JSON.stringify({
      averageCycleLength: 28,
      averagePeriodLength: 5,
      lastPeriodStartDate: '2026-11-01',
      discreetMode: false,
      trackSensoryAmplification: true
    }));
    localStorage.setItem('beeyou_spoon_entries_v1', JSON.stringify([
      {
        id: 'spoon-today',
        date: new Date().toISOString().split('T')[0],
        totalSpoons: 10,
        usedSpoons: 3,
        activityLog: [
          { label: 'Morning routine & shower', cost: 2, emoji: '' }
        ]
      }
    ]));
  });

  await page.goto('http://127.0.0.1:3000/?view=me', { waitUntil: 'networkidle2' });
  await sleep(900);

  // Helper to click card by substring
  const clickCard = async (pattern) => {
    return await page.evaluate((pat) => {
      const regex = new RegExp(pat, 'i');
      const cards = Array.from(document.querySelectorAll('button')).filter(b => b.querySelector('h3'));
      const target = cards.find(c => regex.test(c.innerText));
      if (target) {
        target.click();
        return true;
      }
      return false;
    }, pattern);
  };

  // ----------------------------------------------------
  // TEST 1: Hardware Back Navigation on All Part 8 Modals
  // ----------------------------------------------------
  console.log('\n--- 1. Testing Hardware Back Navigation ---');

  // A. Medication Reminders Modal Back Handler
  console.log('A. Testing Medication Reminders Modal...');
  await clickCard('Medications');
  await sleep(600);
  const medOpenBefore = await page.evaluate(() => !!document.querySelector('[aria-label="Medication Reminders"]'));
  console.log('Medication Modal open before back:', medOpenBefore);
  if (!medOpenBefore) throw new Error('Medication modal failed to open');

  // Dispatch hardware back
  await page.keyboard.press('Escape');
  await sleep(400);
  const medOpenAfter = await page.evaluate(() => !!document.querySelector('[aria-label="Medication Reminders"]'));
  console.log('Medication Modal open after back:', medOpenAfter);
  if (medOpenAfter) throw new Error('Medication modal failed to close on back');

  // B. Spoon Theory Modal Back Handler
  console.log('\nB. Testing Spoon Theory Modal...');
  await clickCard('Spoon Theory');
  await sleep(600);
  const spoonOpenBefore = await page.evaluate(() => !!document.querySelector('[aria-label*="Energy Budget"]'));
  console.log('Spoon Modal open before back:', spoonOpenBefore);
  if (!spoonOpenBefore) throw new Error('Spoon modal failed to open');

  await page.keyboard.press('Escape');
  await sleep(400);
  const spoonOpenAfter = await page.evaluate(() => !!document.querySelector('[aria-label*="Energy Budget"]'));
  console.log('Spoon Modal open after back:', spoonOpenAfter);
  if (spoonOpenAfter) throw new Error('Spoon modal failed to close on back');

  // C. Cycle Tracker Modal Back Handler
  console.log('\nC. Testing Cycle Tracker Modal...');
  await clickCard('Cycle & Hormonal');
  await sleep(600);
  const cycleOpenBefore = await page.evaluate(() => !!document.querySelector('[aria-label*="Cycle Tracker"]'));
  console.log('Cycle Modal open before back:', cycleOpenBefore);
  if (!cycleOpenBefore) throw new Error('Cycle modal failed to open');

  await page.keyboard.press('Escape');
  await sleep(400);
  const cycleOpenAfter = await page.evaluate(() => !!document.querySelector('[aria-label*="Cycle Tracker"]'));
  console.log('Cycle Modal open after back:', cycleOpenAfter);
  if (cycleOpenAfter) throw new Error('Cycle modal failed to close on back');

  // D. Daily Recollection Modal Back Handler
  console.log('\nD. Testing Daily Recollection Modal...');
  await clickCard('Evening Reflection');
  await sleep(600);
  const recolOpenBefore = await page.evaluate(() => !!document.querySelector('[aria-label*="Daily Mood and Evening Reflection"]'));
  console.log('Recollection Modal open before back:', recolOpenBefore);
  if (!recolOpenBefore) throw new Error('Recollection modal failed to open');

  await page.keyboard.press('Escape');
  await sleep(400);
  const recolOpenAfter = await page.evaluate(() => !!document.querySelector('[aria-label*="Daily Mood and Evening Reflection"]'));
  console.log('Recollection Modal open after back:', recolOpenAfter);
  if (recolOpenAfter) throw new Error('Recollection modal failed to close on back');

  // E. About Me ID Modal Back Handler
  console.log('\nE. Testing About Me ID Modal...');
  await clickCard('Advocacy|About Me|Digital ID');
  await sleep(600);
  const aboutOpenBefore = await page.evaluate(() => !!document.querySelector('[aria-label*="Advocacy & Medical Passport"], [aria-label*="About Me ID Card"]'));
  console.log('About Me Modal open before back:', aboutOpenBefore);
  if (!aboutOpenBefore) throw new Error('About Me modal failed to open');

  await page.keyboard.press('Escape');
  await sleep(400);
  const aboutOpenAfter = await page.evaluate(() => !!document.querySelector('[aria-label*="Advocacy & Medical Passport"], [aria-label*="About Me ID Card"]'));
  console.log('About Me Modal open after back:', aboutOpenAfter);
  if (aboutOpenAfter) throw new Error('About Me modal failed to close on back');

  // ----------------------------------------------------
  // TEST 2: Landscape Phone Viewport (852x393)
  // ----------------------------------------------------
  console.log('\n--- 2. Testing Landscape Phone Viewport (852x393) ---');
  await page.setViewport({ width: 852, height: 393, isMobile: true, hasTouch: true });
  await sleep(400);

  // Check Medication in Landscape
  await clickCard('Medications');
  await sleep(600);

  const medGrabHidden = await page.evaluate(() => {
    const handle = document.querySelector('[role="dialog"] .w-10.h-1\\.5');
    if (!handle) return true;
    const style = window.getComputedStyle(handle);
    return style.display === 'none';
  });
  console.log('Medication Modal Grab Handle hidden in landscape:', medGrabHidden);
  if (!medGrabHidden) throw new Error('Grab handle should be hidden on landscape');

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_landscape_medication.png') });
  console.log('Saved post_fix_phone_landscape_medication.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // Check Spoon Budget in Landscape
  await clickCard('Spoon Theory');
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_landscape_spoon.png') });
  console.log('Saved post_fix_phone_landscape_spoon.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // ----------------------------------------------------
  // TEST 3: Compact Phone Viewport (360x780)
  // ----------------------------------------------------
  console.log('\n--- 3. Testing Compact Phone Viewport (360x780) ---');
  await page.setViewport({ width: 360, height: 780, isMobile: true, hasTouch: true });
  await sleep(400);

  // Check Cycle Tracker Flow Grid on Compact
  await clickCard('Cycle & Hormonal');
  await sleep(600);
  await page.evaluate(() => {
    const logTab = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Log Symptoms'));
    if (logTab) logTab.click();
  });
  await sleep(400);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_cycle_flow.png') });
  console.log('Saved post_fix_phone_compact_cycle_flow.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // ----------------------------------------------------
  // TEST 4: Medication Dose Taking & State Update
  // ----------------------------------------------------
  console.log('\n--- 4. Testing Medication Dose Taking & State Update ---');
  await clickCard('Medications');
  await sleep(600);

  const doseTaken = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Take Dose'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log('Take Dose clicked:', doseTaken);
  if (!doseTaken) throw new Error('Take Dose button was not found');

  await sleep(400);
  const isTakenBadge = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('span, div')).some(el => el.innerText === 'Taken');
  });
  console.log('Taken badge displayed:', isTakenBadge);
  if (!isTakenBadge) throw new Error('Dose was not marked Taken');

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_medication_taken.png') });
  console.log('Saved post_fix_phone_compact_medication_taken.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  await browser.close();
  console.log('\n=== ALL PART 8 VERIFICATION TESTS PASSED SUCCESSFULLY! ===');
}

run().catch(err => {
  console.error('\n*** PART 8 VERIFICATION FAILED ***\n', err);
  process.exit(1);
});
