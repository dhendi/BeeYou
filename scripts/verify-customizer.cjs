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
  await page.setViewport({ width: 1100, height: 950, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_user_persona', 'adult');
    localStorage.setItem('beeyou_user_role', 'caregiver');
    localStorage.setItem('beeyou_dashboard_customized', 'true');
  });

  await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1000));

  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));

  // Open Dashboard Customizer modal directly
  await page.evaluate(() => {
    const custBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Customize Dashboard'));
    if (custBtn) custBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dashboard_customizer_widget_options.png') });
  console.log('Saved dashboard_customizer_widget_options.png');

  await browser.close();
})();
