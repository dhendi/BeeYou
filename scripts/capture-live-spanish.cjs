const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

async function captureLiveSpanish() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

  // 1. Live worker with ?lang=es
  await page.goto('https://beeyou.dhendpanda.workers.dev/?lang=es&role=child', { waitUntil: 'networkidle2' });
  await page.evaluate(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
  });
  await page.reload({ waitUntil: 'networkidle2' });

  // Wait for Spanish to render
  await page.waitForFunction(() => {
    const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
    return navText.includes('Inicio') || navText.includes('CAA');
  }, { timeout: 8000 });

  await new Promise(r => setTimeout(r, 800));

  // Live Screen 1: Home Dashboard in Spanish
  await page.screenshot({ path: `${ARTIFACT_DIR}/live_spanish_01_home.png` });
  console.log('Saved live_spanish_01_home.png');

  // Live Screen 2: Dashboard Customizer (Redesigned Spacious Layout) in Spanish
  await page.evaluate(() => {
    const editBtn = document.querySelector('button[aria-label*="dashboard"], button[title*="dashboard"], button[aria-label*="panel"], button[title*="panel"]');
    if (editBtn) editBtn.click();
  });
  await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
  await new Promise(r => setTimeout(r, 800));

  await page.screenshot({ path: `${ARTIFACT_DIR}/live_spanish_02_customizer_spacious.png` });
  console.log('Saved live_spanish_02_customizer_spacious.png');

  await browser.close();
  console.log('Live Spanish captures finished!');
}

captureLiveSpanish().catch(console.error);
