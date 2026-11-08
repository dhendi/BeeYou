const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function testAllLanguages() {
  const languages = ['de', 'fr', 'es', 'ja', 'el'];
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    for (const lang of languages) {
      console.log(`Checking Schedule screen for language: ${lang}...`);
      const page = await browser.newPage();
      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

      await page.evaluateOnNewDocument((l) => {
        localStorage.setItem('beeyou_locale', l);
        localStorage.setItem('beeyou_role', 'child');
        localStorage.setItem('beeyou_onboarding_completed', 'true');
        localStorage.setItem('beeyou_guide_seen_home', 'true');
        localStorage.setItem('beeyou_guide_seen_schedule', 'true');
        localStorage.setItem('beeyou_guide_seen_tools', 'true');
        localStorage.setItem('beeyou_guide_seen_me', 'true');
      }, lang);

      await page.goto(`http://localhost:3000/?lang=${lang}&role=child`, { waitUntil: 'networkidle2' });
      await new Promise(r => setTimeout(r, 1000));

      // Click on Schedule tab
      const navButtons = await page.$$('nav button');
      if (navButtons.length >= 3) {
        await navButtons[2].click();
        await new Promise(r => setTimeout(r, 1200));
      }

      const shotPath = path.join(ARTIFACT_DIR, `verify_${lang}_04_schedule_fixed.png`);
      await page.screenshot({ path: shotPath });
      console.log(`Saved: ${shotPath}`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

testAllLanguages().catch(err => {
  console.error('Error verifying schedule for all languages:', err);
  process.exit(1);
});
