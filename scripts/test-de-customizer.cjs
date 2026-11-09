const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function testGermanCustomizer() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    await page.goto('http://localhost:3000/?lang=de&role=child', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'de');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
      localStorage.setItem('beeyou_user_role', 'child');
      localStorage.setItem('beeyou_active_device_view', 'child');
    });

    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));

    // Open actual customizer by clicking the mascot banner customize button
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"]');
      if (editBtn) editBtn.click();
    });

    await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));

    const customizerPath = path.join(ARTIFACT_DIR, 'verify_de_02_customizer.png');
    await page.screenshot({ path: customizerPath });
    console.log('Saved actual German customizer modal to:', customizerPath);
  } finally {
    await browser.close();
  }
}

testGermanCustomizer().catch(console.error);
