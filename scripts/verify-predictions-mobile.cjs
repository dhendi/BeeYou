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
  // iPhone 14 / modern phone viewport
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_aac_experience_known', 'yes');
    localStorage.setItem('beeyou_grid_stage', '3');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  console.log('Navigating to app on mobile...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1000);

  // Switch to AAC tab
  await page.evaluate(() => {
    const aacNav = Array.from(document.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === 'AAC' || b.getAttribute('aria-label') === 'AAC'
    );
    if (aacNav) aacNav.click();
  });
  await sleep(1000);

  // Add "I" to sentence
  await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('button'));
    const iTile = tiles.find((b) => {
      const text = b.textContent?.trim();
      return text === 'I' || text === 'I / Me' || text?.startsWith('I\n');
    });
    if (iTile) iTile.click();
  });
  await sleep(800);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_predictions_mobile_initial.png') });
  console.log('Saved verify_predictions_mobile_initial.png');

  // Click right chevron
  await page.evaluate(() => {
    const rightChevron = document.querySelector('button[aria-label="Scroll right"]');
    if (rightChevron) rightChevron.click();
  });
  await sleep(600);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_predictions_mobile_scrolled.png') });
  console.log('Saved verify_predictions_mobile_scrolled.png');

  await browser.close();
  console.log('Mobile verification done!');
})();
