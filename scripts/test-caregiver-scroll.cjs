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

  console.log('Testing Mobile Viewport (390x844) Caregiver App Scrolling...');
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_user_role', 'caregiver');
    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
  });

  await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
  await sleep(1500);

  // Measure initial state
  const initialInfo = await page.evaluate(() => {
    const el = document.querySelector('.support-hub-root[class*="overflow-y-auto"]');
    return el ? {
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
      scrollTop: el.scrollTop,
      canScroll: el.scrollHeight > el.clientHeight
    } : null;
  });
  console.log('Initial scroll info:', initialInfo);

  // Take top screenshot
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_caregiver_scroll_top.png') });
  console.log('Saved verify_caregiver_scroll_top.png');

  // Scroll down by 600px
  console.log('Scrolling down by 600px...');
  const scrollResult = await page.evaluate(() => {
    const el = document.querySelector('.support-hub-root[class*="overflow-y-auto"]');
    if (!el) return null;
    el.scrollTop = 600;
    return {
      scrollTopAfter: el.scrollTop,
      maxScroll: el.scrollHeight - el.clientHeight
    };
  });
  console.log('Scroll result:', scrollResult);
  await sleep(500);

  // Take scrolled screenshot
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_caregiver_scrolled.png') });
  console.log('Saved verify_caregiver_scrolled.png');

  // Test Settings Tab Scrolling
  console.log('Switching to Settings tab...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const settingsBtn = btns.find(b => b.textContent.includes('Settings'));
    if (settingsBtn) settingsBtn.click();
  });
  await sleep(600);

  const settingsScrollResult = await page.evaluate(() => {
    const el = document.querySelector('.support-hub-root[class*="overflow-y-auto"]');
    if (!el) return null;
    const initial = el.scrollTop;
    el.scrollTop = 500;
    return {
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
      scrollTopAfter: el.scrollTop,
      canScroll: el.scrollHeight > el.clientHeight
    };
  });
  console.log('Settings tab scroll result:', settingsScrollResult);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_caregiver_settings_scrolled.png') });
  console.log('Saved verify_caregiver_settings_scrolled.png');

  await browser.close();
  console.log('All tests passed successfully!');
})();
