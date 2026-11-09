const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev';

async function captureLiveJapanese() {
  console.log('Capturing Live Cloudflare Worker in Japanese (ja)...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    // Open live site with ?lang=ja
    await page.goto(`${LIVE_URL}/?lang=ja&role=child`, { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'ja');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
      localStorage.setItem('beeyou_guide_seen_schedule', 'true');
      localStorage.setItem('beeyou_guide_seen_tools', 'true');
      localStorage.setItem('beeyou_guide_seen_me', 'true');
      localStorage.setItem('beeyou_user_role', 'child');
      localStorage.setItem('beeyou_active_device_view', 'child');
    });

    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));

    // Screen 1: Live Japanese Home Dashboard
    const liveHome = path.join(ARTIFACT_DIR, 'live_japanese_01_home.png');
    await page.screenshot({ path: liveHome });
    console.log('Saved Live Japanese Home Dashboard to:', liveHome);

    // Screen 2: Live Japanese Dashboard Customizer (Spacious layout)
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"]');
      if (editBtn) editBtn.click();
    });
    await page.waitForSelector('.max-w-4xl', { timeout: 6000 });
    await new Promise(r => setTimeout(r, 800));

    const liveCustomizer = path.join(ARTIFACT_DIR, 'live_japanese_02_customizer_spacious.png');
    await page.screenshot({ path: liveCustomizer });
    console.log('Saved Live Japanese Customizer (Spacious) to:', liveCustomizer);
  } finally {
    await browser.close();
  }
}

captureLiveJapanese().catch(console.error);
