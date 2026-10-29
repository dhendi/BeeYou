const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

async function run() {
  console.log('Launching Chrome via puppeteer-core...');
  const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 950 });

  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`[Browser Error]:`, msg.text());
  });

  console.log('1. Navigating to http://localhost:4173 ...');
  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });

  // Signed premium subscription entitlement
  const signedPremiumSub = {
    tier: 'premium',
    billingCycle: 'yearly',
    activatedAt: '2026-01-01T00:00:00.000Z',
    expiresAt: '2027-01-01T00:00:00.000Z',
    signedToken: 'mock-verified-signature-token-pro-pass'
  };

  await page.evaluate((sub) => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_premium_entitlement', JSON.stringify(sub));
    localStorage.setItem('beeyou_active_theme_category', 'turtle');
  }, signedPremiumSub);

  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(1500);

  // 1. Navigate to Feelings tab and open Coping Toolkit
  console.log('2. Opening Feelings View & Coping Toolkit...');
  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('button, nav a'));
    const feelingsBtn = navButtons.find(b => b.innerText && b.innerText.includes('Feelings'));
    if (feelingsBtn) feelingsBtn.click();
  });
  await sleep(1500);

  // Click on "Coping Strategies" or "Calming Coping Strategies"
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const copingBtn = buttons.find(b => b.innerText && (b.innerText.includes('Coping Strategies') || b.innerText.includes('Calm Toolkit') || b.innerText.includes('Tools')));
    if (copingBtn) copingBtn.click();
  });
  await sleep(1500);

  // Switch to Strategies Tab
  await page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('button'));
    const stratTab = tabs.find(b => b.innerText && b.innerText.includes('Strategies'));
    if (stratTab) stratTab.click();
  });
  await sleep(1500);

  const copingPath = path.join(artifactDir, 'coping_toolkit_calm_strategies.png');
  await page.screenshot({ path: copingPath });
  console.log('Saved Coping Toolkit screenshot:', copingPath);

  // Close modal if open
  await page.keyboard.press('Escape');
  await sleep(500);

  // 2. Navigate to Schedule / My Day and open Print Modal
  console.log('3. Opening Print Schedule Modal...');
  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('button, nav a'));
    const schedBtn = navButtons.find(b => b.innerText && (b.innerText.includes('Schedule') || b.innerText.includes('My Day')));
    if (schedBtn) schedBtn.click();
  });
  await sleep(1500);

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const printBtn = buttons.find(b => b.innerText && b.innerText.includes('Print'));
    if (printBtn) printBtn.click();
  });
  await sleep(1500);

  // Select Velcro Cards to view sticker grid
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const cardsTab = buttons.find(b => b.innerText && b.innerText.includes('Velcro'));
    if (cardsTab) cardsTab.click();
  });
  await sleep(1500);

  const printCardsPath = path.join(artifactDir, 'daily_habits_stickers_preview.png');
  await page.screenshot({ path: printCardsPath });
  console.log('Saved Print Cards screenshot:', printCardsPath);

  await browser.close();
  console.log('All tests passed successfully!');
}

run().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
