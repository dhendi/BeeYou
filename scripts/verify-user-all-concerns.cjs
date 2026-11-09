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
  await page.setViewport({ width: 1280, height: 850, deviceScaleFactor: 1.5 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  // 1. Child / Main App Homepage showing Caregiver Communication Widget & Device Widget
  console.log('Capturing Homepage with widgets...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_01_homepage_widgets.png') });

  // 2. Open Add Profile Modal to verify no names on icons
  console.log('Capturing Add Profile Studio...');
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent.includes('Switch') || b.getAttribute('title')?.includes('Switch') || b.textContent.includes('Profiles')
    );
    if (btn) btn.click();
  });
  await sleep(600);

  await page.evaluate(() => {
    const addBtn = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent.includes('Add Profile') || b.textContent.includes('+ Add')
    );
    if (addBtn) addBtn.click();
  });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_02_add_profile_clean_icons.png') });

  // 3. Navigate to Support Hub (Caregiver Portal)
  console.log('Capturing Support Hub Home & Messaging Inbox...');
  await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_03_support_hub_messaging_inbox.png') });

  // 4. Click Resources tab
  console.log('Capturing Support Hub Resources...');
  await page.evaluate(() => {
    const resBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Resources'));
    if (resBtn) resBtn.click();
  });
  await sleep(800);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_04_support_hub_resources_directory.png') });

  await browser.close();
  console.log('All verification screenshots captured successfully!');
})();
