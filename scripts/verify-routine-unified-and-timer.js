import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

async function run() {
  console.log('[Verification] Launching non-headless Chrome...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: false,
    defaultViewport: null,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1200,900'
    ]
  });

  const page = await browser.newPage();

  // Handle dialogs
  page.on('dialog', async (d) => {
    console.log('[Dialog]', d.message());
    await d.dismiss();
  });

  // Seed localStorage for child mode
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
  });

  // ==========================================
  // PART 1: MOBILE VIEWPORT TEST
  // ==========================================
  console.log('\n==========================================');
  console.log('PART 1: Testing Mobile Viewport (412 x 892)');
  console.log('==========================================');
  await page.setViewport({ width: 412, height: 892 });
  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));

  // Find "Today's routine" header
  const mobileHeadersCount = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('h2')).filter(h => h.textContent.includes("Today's routine")).length;
  });
  console.log("Mobile 'Today's routine' header count:", mobileHeadersCount);
  if (mobileHeadersCount === 0) {
    throw new Error("Mobile 'Today's routine' header not found!");
  }

  // Find step rows
  let stepRows = await page.$$("div[role='button'][title*='step timer']");
  console.log('Mobile step rows count:', stepRows.length);
  if (stepRows.length === 0) {
    throw new Error('No step rows found on mobile!');
  }

  // Check state before click
  let checkButtons = await page.$$("button[aria-label^='Mark ']");
  let initialCheckTitle = await page.evaluate((el) => el.getAttribute('title'), checkButtons[0]);
  console.log('Check button title before row click:', initialCheckTitle);

  const mobileInitialShot = path.join(ARTIFACT_DIR, 'verify_mobile_initial.png');
  await page.screenshot({ path: mobileInitialShot });
  console.log('Saved screenshot:', mobileInitialShot);

  // CLICK STEP ROW 1 (Timer should start, NOT complete!)
  console.log('Clicking step row 1 on mobile to start timer...');
  await stepRows[0].click();
  await new Promise((r) => setTimeout(r, 1500));

  // Check FloatingRoutineTimerBar
  const timerBar = await page.$("[aria-label='Active Routine Timer']");
  console.log('Is FloatingRoutineTimerBar present on mobile?', timerBar !== null);
  if (!timerBar) {
    throw new Error('FloatingRoutineTimerBar did not appear after step row was clicked!');
  }

  // Check that check button did NOT get toggled to completed
  checkButtons = await page.$$("button[aria-label^='Mark ']");
  let postClickCheckTitle = await page.evaluate((el) => el.getAttribute('title'), checkButtons[0]);
  console.log('Check button title after row click (must still be Mark complete):', postClickCheckTitle);

  if (postClickCheckTitle === 'Mark incomplete') {
    throw new Error('CRITICAL BUG: Step was marked complete immediately upon row click!');
  }
  console.log('SUCCESS: Step row click started timer and did NOT complete the step!');

  const mobileTimerShot = path.join(ARTIFACT_DIR, 'verify_mobile_timer_running.png');
  await page.screenshot({ path: mobileTimerShot });
  console.log('Saved screenshot:', mobileTimerShot);

  // Click check button to complete the step
  console.log('Now clicking the check button to mark step complete...');
  await checkButtons[0].click();
  await new Promise((r) => setTimeout(r, 1200));

  const mobileCompletedShot = path.join(ARTIFACT_DIR, 'verify_mobile_step_completed.png');
  await page.screenshot({ path: mobileCompletedShot });
  console.log('Saved screenshot:', mobileCompletedShot);

  // ==========================================
  // PART 2: TABLET / DESKTOP VIEWPORT TEST
  // ==========================================
  console.log('\n==========================================');
  console.log('PART 2: Testing Tablet / Desktop Viewport (1024 x 768)');
  console.log('==========================================');
  await page.setViewport({ width: 1024, height: 768 });
  await new Promise((r) => setTimeout(r, 1200));

  // Check that desktop/tablet also renders "Today's routine"
  const tabletHeadersCount = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('h2')).filter(h => h.textContent.includes("Today's routine")).length;
  });
  console.log("Tablet 'Today's routine' header count:", tabletHeadersCount);
  if (tabletHeadersCount === 0) {
    throw new Error("Tablet 'Today's routine' header not found!");
  }

  // Verify the First/Then legacy header is GONE
  const legacyHeadersCount = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('span')).filter(s => s.textContent.includes("TODAY'S SCHEDULE")).length;
  });
  console.log("Legacy First/Then header count (should be 0):", legacyHeadersCount);
  if (legacyHeadersCount > 0) {
    throw new Error("Legacy First/Then schedule card is still present on tablet!");
  }
  console.log("SUCCESS: Mobile and Tablet layouts are UNIFIED with 'Today's routine'!");

  // Find step rows on tablet
  stepRows = await page.$$("div[role='button'][title*='step timer']");
  console.log('Tablet step rows count:', stepRows.length);
  if (stepRows.length === 0) {
    throw new Error('No step rows found on tablet!');
  }

  const tabletInitialShot = path.join(ARTIFACT_DIR, 'verify_tablet_initial.png');
  await page.screenshot({ path: tabletInitialShot });
  console.log('Saved screenshot:', tabletInitialShot);

  // Click visible step row on tablet (Timer should start, NOT complete!)
  console.log('Clicking visible step row on tablet to start timer...');
  const visibleStepRow = await page.evaluateHandle(() => {
    const rows = Array.from(document.querySelectorAll("div[role='button'][title*='step timer']"));
    return rows.find(el => el.offsetParent !== null);
  });
  await visibleStepRow.asElement().click();
  await new Promise((r) => setTimeout(r, 1500));

  const tabletTimerBar = await page.$("[aria-label='Active Routine Timer']");
  console.log('Is FloatingRoutineTimerBar present on tablet?', tabletTimerBar !== null);
  if (!tabletTimerBar) {
    throw new Error('FloatingRoutineTimerBar did not appear after tablet step row was clicked!');
  }

  const visibleCheckBtn = await page.evaluateHandle(() => {
    const btns = Array.from(document.querySelectorAll("button[aria-label^='Mark ']"));
    return btns.find(el => el.offsetParent !== null);
  });
  const tabletCheckTitle = await page.evaluate((el) => el.getAttribute('title'), visibleCheckBtn);
  console.log('Tablet check button title after row click (must still be Mark complete):', tabletCheckTitle);
  if (tabletCheckTitle === 'Mark incomplete') {
    throw new Error('CRITICAL BUG: Step was marked complete immediately upon row click on tablet!');
  }
  console.log('SUCCESS: Tablet step row click started timer and did NOT complete the step!');

  const tabletTimerShot = path.join(ARTIFACT_DIR, 'verify_tablet_timer_running.png');
  await page.screenshot({ path: tabletTimerShot });
  console.log('Saved screenshot:', tabletTimerShot);

  console.log('\n==========================================');
  console.log('VERIFICATION COMPLETE: ALL CHECKS PASSED 100%!');
  console.log('==========================================');

  await browser.close();
  process.exit(0);
}

run().catch((err) => {
  console.error('[Verification Failed]', err);
  process.exit(1);
});
