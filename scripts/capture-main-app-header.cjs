const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_active_device_view', 'caregiver');
    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
    sessionStorage.setItem('beeyou_user_role', 'caregiver');
    localStorage.setItem('beeyou_user_role', 'caregiver');
    localStorage.setItem('beeyou_child_profile', JSON.stringify({ name: 'poop', avatarEmoji: 'turtle' }));
  });

  await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));

  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));

  // Capture Header at mobile width
  const headerEl = await page.$('header');
  if (headerEl) {
    await headerEl.screenshot({ path: path.join(ARTIFACT_DIR, 'caregiver_header_main_app_mobile.png') });
  }

  // Also capture at tablet/desktop width (820px)
  await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 2 });
  await new Promise(r => setTimeout(r, 500));
  const tabletHeader = await page.$('header');
  if (tabletHeader) {
    await tabletHeader.screenshot({ path: path.join(ARTIFACT_DIR, 'caregiver_header_main_app_tablet.png') });
  }

  await browser.close();
  console.log('Captured Main App button in header!');
})();
