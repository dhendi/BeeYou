const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev/?lang=ru&role=child';

async function captureLiveRussian() {
  console.log('Capturing Live Cloudflare Worker in Russian (ru)...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    await page.goto(LIVE_URL, { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'ru');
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

    await page.waitForFunction(() => {
      const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
      return navText.includes('Главная') || navText.includes('Расписание') || navText.includes('AAC');
    }, { timeout: 10000 });

    await new Promise(r => setTimeout(r, 1000));

    // Live Home Dashboard
    const liveHome = path.join(ARTIFACT_DIR, 'live_russian_01_home.png');
    await page.screenshot({ path: liveHome });
    console.log('Saved Live Russian Home Dashboard:', liveHome);

    // Live Schedule View
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const schedBtn = btns.find(b => b.innerText && (b.innerText.includes('Расписание') || b.innerText.includes('Schedule')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 1200));

    const liveSchedule = path.join(ARTIFACT_DIR, 'live_russian_04_schedule.png');
    await page.screenshot({ path: liveSchedule });
    console.log('Saved Live Russian Schedule View:', liveSchedule);
  } finally {
    await browser.close();
  }
}

captureLiveRussian().catch(err => {
  console.error('Error capturing live Russian:', err);
  process.exit(1);
});
