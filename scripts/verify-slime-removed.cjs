const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(1000);
  await page.keyboard.press('Escape');
  await sleep(300);

  console.log('Dispatching beeyou_open_fidget_modal...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_fidget_modal'));
  });
  await sleep(1500);

  // Check toys in dock
  const dockLabels = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Sensory toys selector"]');
    if (!nav) return [];
    return Array.from(nav.querySelectorAll('button')).map(b => b.textContent.trim());
  });
  console.log('Dock labels:', dockLabels);

  const outPath = path.join(ARTIFACT_DIR, 'verify_fidget_no_slime.png');
  await page.screenshot({ path: outPath });
  console.log('Saved screenshot to:', outPath);

  await browser.close();
})();
