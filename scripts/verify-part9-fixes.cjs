const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part9_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('=== STARTING PART 9 VERIFICATION TEST SUITE ===');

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
    localStorage.setItem('beeyou_active_tab', 'home');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_is_premium', 'true');
  });

  await page.goto('http://127.0.0.1:3000/?view=home', { waitUntil: 'networkidle2' });
  await sleep(900);

  // ----------------------------------------------------
  // TEST 1: Hardware Back Navigation on Theme Modal
  // ----------------------------------------------------
  console.log('\n--- 1. Testing Theme Customizer Modal Back Navigation ---');
  await page.evaluate(() => {
    const themeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('theme'));
    if (themeBtn) themeBtn.click();
  });
  await sleep(600);

  const themeOpenBefore = await page.evaluate(() => !!document.querySelector('[aria-label="BeeYou Themes & Customizer"]'));
  console.log('Theme Modal open before back:', themeOpenBefore);
  if (!themeOpenBefore) throw new Error('Theme modal failed to open');

  // Check Close Button Tap Target
  const themeCloseBox = await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Close themes modal"]');
    if (!btn) return null;
    const rect = btn.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });
  console.log('Theme Close Button dimensions:', themeCloseBox);
  if (!themeCloseBox || themeCloseBox.width < 44 || themeCloseBox.height < 44) {
    throw new Error(`Theme close button too small: ${JSON.stringify(themeCloseBox)}`);
  }

  // Dispatch hardware back
  await page.keyboard.press('Escape');
  await sleep(400);
  const themeOpenAfter = await page.evaluate(() => !!document.querySelector('[aria-label="BeeYou Themes & Customizer"]'));
  console.log('Theme Modal open after back:', themeOpenAfter);
  if (themeOpenAfter) throw new Error('Theme modal failed to close on back');

  // ----------------------------------------------------
  // TEST 2: LIFO Studio -> Shop Tab Back Navigation
  // ----------------------------------------------------
  console.log('\n--- 2. Testing LIFO Studio -> Shop Back Navigation ---');
  await page.evaluate(() => {
    const themeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('theme'));
    if (themeBtn) themeBtn.click();
  });
  await sleep(600);

  // Switch to Studio tab
  await page.evaluate(() => {
    const studioBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('create') && (b.innerText || '').toLowerCase().includes('theme'));
    if (studioBtn) studioBtn.click();
  });
  await sleep(500);

  const inStudioBefore = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('h3, h4, span')).some(el => (el.innerText || '').includes('Studio') || (el.innerText || '').includes('Palette'));
  });
  console.log('In Studio tab before first back:', inStudioBefore);

  // First back press: should return to Shop tab
  await page.keyboard.press('Escape');
  await sleep(400);

  const themeModalStillOpen = await page.evaluate(() => !!document.querySelector('[aria-label="BeeYou Themes & Customizer"]'));
  const inShopAfterFirstBack = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button')).some(el => (el.innerText || '').includes('Ready-Made Themes'));
  });
  console.log('Theme Modal still open after first back:', themeModalStillOpen);
  console.log('Returned to Shop tab after first back:', inShopAfterFirstBack);
  if (!themeModalStillOpen || !inShopAfterFirstBack) throw new Error('LIFO back should return to Shop tab without closing modal');

  // Second back press: should close the modal
  await page.keyboard.press('Escape');
  await sleep(400);
  const themeModalClosed = await page.evaluate(() => !document.querySelector('[aria-label="BeeYou Themes & Customizer"]'));
  console.log('Theme Modal closed after second back:', themeModalClosed);
  if (!themeModalClosed) throw new Error('Second back should close the modal');

  // ----------------------------------------------------
  // TEST 3: Hardware Back Navigation on Accessibility Modal
  // ----------------------------------------------------
  console.log('\n--- 3. Testing Accessibility Preferences Modal Back Navigation ---');
  await page.evaluate(() => {
    const sensoryBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('sensory'));
    if (sensoryBtn) sensoryBtn.click();
  });
  await sleep(600);

  const accessOpenBefore = await page.evaluate(() => !!document.querySelector('[aria-label="Accessibility & Sensory Preferences"]'));
  console.log('Accessibility Modal open before back:', accessOpenBefore);
  if (!accessOpenBefore) throw new Error('Accessibility modal failed to open');

  // Check Close Button Tap Target
  const accessCloseBox = await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Close modal"]');
    if (!btn) return null;
    const rect = btn.getBoundingClientRect();
    return { width: Math.round(rect.width), height: Math.round(rect.height) };
  });
  console.log('Accessibility Close Button dimensions:', accessCloseBox);
  if (!accessCloseBox || accessCloseBox.width < 44 || accessCloseBox.height < 44) {
    throw new Error(`Accessibility close button too small: ${JSON.stringify(accessCloseBox)}`);
  }

  // Dispatch hardware back
  await page.keyboard.press('Escape');
  await sleep(400);
  const accessOpenAfter = await page.evaluate(() => !!document.querySelector('[aria-label="Accessibility & Sensory Preferences"]'));
  console.log('Accessibility Modal open after back:', accessOpenAfter);
  if (accessOpenAfter) throw new Error('Accessibility modal failed to close on back');

  // ----------------------------------------------------
  // TEST 4: Landscape Phone Viewport (852x393)
  // ----------------------------------------------------
  console.log('\n--- 4. Testing Landscape Phone Viewport (852x393) ---');
  await page.setViewport({ width: 852, height: 393, isMobile: true, hasTouch: true });
  await sleep(400);

  // Open Themes in Landscape
  await page.evaluate(() => {
    const themeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('theme'));
    if (themeBtn) themeBtn.click();
  });
  await sleep(600);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_landscape_themes.png') });
  console.log('Saved post_fix_phone_landscape_themes.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // Open Accessibility in Landscape
  await page.evaluate(() => {
    const sensoryBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('sensory'));
    if (sensoryBtn) sensoryBtn.click();
  });
  await sleep(600);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_landscape_accessibility.png') });
  console.log('Saved post_fix_phone_landscape_accessibility.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // ----------------------------------------------------
  // TEST 5: Compact Phone (360x780) Theme Equipping & Tactile Swaps
  // ----------------------------------------------------
  console.log('\n--- 5. Testing Theme Equipping & Tactile Stickers ---');
  await page.setViewport({ width: 360, height: 780, isMobile: true, hasTouch: true });
  await sleep(400);

  await page.evaluate(() => {
    localStorage.setItem('beeyou_active_theme_id', 'theme-turtle');
  });
  await page.goto('http://127.0.0.1:3000/?view=aac', { waitUntil: 'networkidle2' });
  await sleep(800);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'post_fix_phone_compact_aac_turtle.png') });
  console.log('Saved post_fix_phone_compact_aac_turtle.png');

  await browser.close();
  console.log('\n=== ALL PART 9 VERIFICATION TESTS PASSED SUCCESSFULLY! ===');
}

run().catch(err => {
  console.error('\n*** PART 9 VERIFICATION FAILED ***\n', err);
  process.exit(1);
});
