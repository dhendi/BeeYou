const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev/?lang=vi&role=child';

async function checkLiveVietnamese() {
  console.log('Connecting to Live Cloudflare Deployment in Vietnamese (vi)...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    await page.evaluateOnNewDocument(() => {
      localStorage.setItem('beeyou_locale', 'vi');
      localStorage.setItem('beeyou_role', 'child');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
      localStorage.setItem('beeyou_guide_seen_schedule', 'true');
      localStorage.setItem('beeyou_guide_seen_tools', 'true');
      localStorage.setItem('beeyou_guide_seen_me', 'true');
    });

    console.log(`Navigating to ${LIVE_URL}...`);
    await page.goto(LIVE_URL, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 2000));

    const shot1 = path.join(ARTIFACT_DIR, 'live_vietnamese_01_home.png');
    await page.screenshot({ path: shot1 });
    console.log(`Saved Live Vietnamese Home: ${shot1}`);

    // Click on Schedule tab (index 2 in bottom dock)
    console.log('Clicking Schedule tab in dock...');
    const navButtons = await page.$$('nav button');
    if (navButtons.length >= 3) {
      await navButtons[2].click();
      await new Promise((r) => setTimeout(r, 1500));
    }

    const shot2 = path.join(ARTIFACT_DIR, 'live_vietnamese_04_schedule.png');
    await page.screenshot({ path: shot2 });
    console.log(`Saved Live Vietnamese Schedule: ${shot2}`);
  } finally {
    await browser.close();
  }
}

checkLiveVietnamese().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
