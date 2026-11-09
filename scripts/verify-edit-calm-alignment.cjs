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

  // TEST 1: Mobile Phone (390x844) - exactly matching user's phone screenshot
  console.log('Testing Mobile Viewport (390x844)...');
  const pageMobile = await browser.newPage();
  pageMobile.on('console', msg => console.log('PAGE LOG:', msg.text()));
  pageMobile.on('pageerror', err => console.log('PAGE ERR:', err.message));
  await pageMobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await pageMobile.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await pageMobile.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(2000);

  console.log('Dispatching beeyou_open_edit_calm on mobile...');
  await pageMobile.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_edit_calm'));
  });
  await sleep(2000);

  const modalFound = await pageMobile.evaluate(() => {
    return document.body.innerText.includes('Customize Calm Down Tools');
  });
  console.log('Modal found on mobile:', modalFound);

  await pageMobile.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_edit_calm_mobile_tab1.png') });
  console.log('Saved verify_edit_calm_mobile_tab1.png');

  // Switch to Tab 2 (Coping Strategies)
  console.log('Switching to Coping Strategies tab on mobile...');
  await pageMobile.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('button'));
    const stratTab = tabs.find(b => b.textContent.includes('Coping Strategies'));
    if (stratTab) stratTab.click();
  });
  await sleep(600);

  await pageMobile.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_edit_calm_mobile_tab2.png') });
  console.log('Saved verify_edit_calm_mobile_tab2.png');

  // TEST 2: Desktop Viewport (1000x800)
  console.log('Testing Desktop Viewport (1000x800)...');
  const pageDesktop = await browser.newPage();
  await pageDesktop.setViewport({ width: 1000, height: 800, deviceScaleFactor: 1.5 });

  await pageDesktop.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await pageDesktop.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1000);

  await pageDesktop.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_edit_calm'));
  });
  await sleep(800);

  await pageDesktop.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_edit_calm_desktop_tab1.png') });
  console.log('Saved verify_edit_calm_desktop_tab1.png');

  await browser.close();
  console.log('Verification finished successfully!');
})();
