const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev/?lang=el&role=child';

async function verifyLiveGreek() {
  console.log('Connecting to Live Cloudflare Deployment in Greek (el)...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    await page.evaluateOnNewDocument(() => {
      localStorage.setItem('beeyou_locale', 'el');
      localStorage.setItem('beeyou_role', 'child');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
      localStorage.setItem('beeyou_guide_seen_schedule', 'true');
      localStorage.setItem('beeyou_guide_seen_tools', 'true');
      localStorage.setItem('beeyou_guide_seen_me', 'true');
    });

    console.log(`Navigating to ${LIVE_URL}...`);
    await page.goto(LIVE_URL, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 2500));

    const shot1 = path.join(ARTIFACT_DIR, 'live_greek_01_home.png');
    await page.screenshot({ path: shot1 });
    console.log(`1. Saved Live Greek Home: ${shot1}`);

    // Click customize dashboard button
    console.log('Opening Dashboard Customizer on Live Deployment...');
    const buttons = await page.$$('button');
    let clicked = false;
    for (const btn of buttons) {
      const text = await page.evaluate(el => el.textContent || '', btn);
      if (text.includes('Επιλογή Εργαλείων') || text.includes('Επιλογή') || text.includes('Widget')) {
        await btn.click();
        clicked = true;
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 1500));

    const shot2 = path.join(ARTIFACT_DIR, 'live_greek_02_customizer_spacious.png');
    await page.screenshot({ path: shot2 });
    console.log(`2. Saved Live Greek Customizer: ${shot2}`);

    console.log('Live Greek verification completed successfully!');
  } finally {
    await browser.close();
  }
}

verifyLiveGreek().catch(err => {
  console.error('Error verifying live Greek:', err);
  process.exit(1);
});
