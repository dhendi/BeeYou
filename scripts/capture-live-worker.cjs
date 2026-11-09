const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await page.goto('https://beeyou.dhendpanda.workers.dev/?role=child', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
  });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));

  await page.evaluate(() => {
    const editBtn = document.querySelector('button[aria-label*="dashboard"], button[title*="dashboard"]');
    if (editBtn) editBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_live_worker_customizer_spacious.png` });
  console.log('Saved verify_live_worker_customizer_spacious.png');

  await browser.close();
})();
