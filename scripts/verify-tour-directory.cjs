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

  // TEST 1: Mobile Phone (390x844) - Exactly matching user screenshot
  console.log('Testing Mobile Viewport (390x844)...');
  const pageMobile = await browser.newPage();
  await pageMobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await pageMobile.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_user_role', 'caregiver');
    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
  });

  await pageMobile.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
  await pageMobile.waitForSelector('header', { timeout: 8000 }).catch(() => {});
  await sleep(1500);

  // Trigger Tour Directory Modal via button or event
  console.log('Opening Interactive Feature Guides modal on mobile...');
  await pageMobile.evaluate(() => {
    const guidesBtn = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent.includes('Guides') || b.getAttribute('title')?.includes('Guides')
    );
    if (guidesBtn) guidesBtn.click();
    else window.dispatchEvent(new CustomEvent('beeyou_open_tour_directory'));
  });
  await sleep(1000);

  await pageMobile.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_tour_directory_mobile.png') });
  console.log('Saved verify_tour_directory_mobile.png');

  // Verify badge alignment & geometry on mobile
  const badgeMetricsMobile = await pageMobile.evaluate(() => {
    const badge = Array.from(document.querySelectorAll('span')).find(s => s.textContent.includes('Guides Available'));
    const title = Array.from(document.querySelectorAll('h2')).find(h => h.textContent.includes('Interactive Feature Guides'));
    const closeBtn = document.querySelector('button[aria-label="Close"], button[title="Close"]');
    if (!badge) return null;
    const badgeRect = badge.getBoundingClientRect();
    const titleRect = title ? title.getBoundingClientRect() : null;
    const closeRect = closeBtn ? closeBtn.getBoundingClientRect() : null;
    return {
      badgeText: badge.textContent,
      badgeWidth: badgeRect.width,
      badgeHeight: badgeRect.height,
      badgeTop: badgeRect.top,
      badgeLeft: badgeRect.left,
      titleWidth: titleRect?.width,
      titleHeight: titleRect?.height,
      titleTop: titleRect?.top,
      closeLeft: closeRect?.left,
      closeTop: closeRect?.top,
      isBadgeMultiLine: badgeRect.height > 28
    };
  });
  console.log('Mobile badge metrics:', badgeMetricsMobile);

  // TEST 2: Desktop Viewport (1000x800)
  console.log('Testing Desktop Viewport (1000x800)...');
  const pageDesktop = await browser.newPage();
  await pageDesktop.setViewport({ width: 1000, height: 800, deviceScaleFactor: 1.5 });

  await pageDesktop.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_user_role', 'caregiver');
    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
  });

  await pageDesktop.goto('http://localhost:3000/?view=caregiver', { waitUntil: 'networkidle2' });
  await sleep(1000);

  console.log('Opening Interactive Feature Guides modal on desktop via Guides button...');
  await pageDesktop.evaluate(() => {
    const guidesBtn = Array.from(document.querySelectorAll('button')).find(b => 
      b.textContent.includes('Guides') || b.getAttribute('title')?.includes('Guides')
    );
    if (guidesBtn) guidesBtn.click();
    else window.dispatchEvent(new CustomEvent('beeyou_open_tour_directory'));
  });
  await sleep(800);

  await pageDesktop.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_tour_directory_desktop.png') });
  console.log('Saved verify_tour_directory_desktop.png');

  const badgeMetricsDesktop = await pageDesktop.evaluate(() => {
    const badge = Array.from(document.querySelectorAll('span')).find(s => s.textContent.includes('Guides Available'));
    if (!badge) return null;
    const rect = badge.getBoundingClientRect();
    return {
      badgeText: badge.textContent,
      badgeWidth: rect.width,
      badgeHeight: rect.height,
      isBadgeMultiLine: rect.height > 28
    };
  });
  console.log('Desktop badge metrics:', badgeMetricsDesktop);

  await browser.close();
  console.log('Tour directory verification complete!');
})();
