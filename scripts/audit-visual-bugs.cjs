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
  await page.setViewport({ width: 440, height: 900, deviceScaleFactor: 2 });

  const consoleErrors = [];
  const networkErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('requestfailed', (req) => {
    networkErrors.push({ url: req.url(), failure: req.failure()?.errorText });
  });

  await page.evaluateOnNewDocument(() => {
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

  console.log('Navigating to http://localhost:3000/...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1500);

  // Check 1: Home View screenshot
  const homePath = path.join(ARTIFACT_DIR, 'audit_home_view.png');
  await page.screenshot({ path: homePath });
  console.log('Home view captured to:', homePath);

  // Check 2: Check for horizontal overflow (common mobile layout bug)
  const hasHorizontalScroll = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  console.log('Horizontal overflow on Home View:', hasHorizontalScroll);

  // Check 3: Broken image elements (naturalWidth === 0)
  const brokenImages = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs
      .filter((img) => img.complete && img.naturalWidth === 0 && img.src && !img.src.startsWith('data:'))
      .map((img) => ({ src: img.src, alt: img.alt, outer: img.outerHTML.slice(0, 100) }));
  });
  console.log('Broken images on Home View:', brokenImages);

  // Check 4: Check Tools View
  console.log('Navigating to Tools View...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button, [role="tab"]'));
    const toolsBtn = buttons.find((b) => b.textContent && b.textContent.includes('Tools'));
    if (toolsBtn) toolsBtn.click();
  });
  await sleep(1000);
  const toolsPath = path.join(ARTIFACT_DIR, 'audit_tools_view.png');
  await page.screenshot({ path: toolsPath });

  // Check 5: Check AAC View
  console.log('Navigating to AAC View...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button, [role="tab"]'));
    const aacBtn = buttons.find((b) => b.textContent && (b.textContent.includes('AAC') || b.textContent.includes('Talk')));
    if (aacBtn) aacBtn.click();
  });
  await sleep(1000);
  const aacPath = path.join(ARTIFACT_DIR, 'audit_aac_view.png');
  await page.screenshot({ path: aacPath });

  // Check 6: Check Feelings View
  console.log('Navigating to Feelings View...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button, [role="tab"]'));
    const feelingsBtn = buttons.find((b) => b.textContent && b.textContent.includes('Feelings'));
    if (feelingsBtn) feelingsBtn.click();
  });
  await sleep(1000);
  const feelingsPath = path.join(ARTIFACT_DIR, 'audit_feelings_view.png');
  await page.screenshot({ path: feelingsPath });

  // Check 7: Check Caregiver Hub / Mode
  console.log('Testing Caregiver Switch...');
  await page.evaluate(() => {
    localStorage.setItem('beeyou_user_persona', 'adult');
  });
  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(1500);
  const caregiverPath = path.join(ARTIFACT_DIR, 'audit_caregiver_view.png');
  await page.screenshot({ path: caregiverPath });

  // Check 8: Open Month Calendar Modal if exists
  console.log('Testing Month Calendar event...');
  try {
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_month_calendar'));
    });
    await sleep(800);
    const calPath = path.join(ARTIFACT_DIR, 'audit_month_calendar.png');
    await page.screenshot({ path: calPath });
  } catch (err) {
    console.log('Month calendar error:', err.message);
  }

  console.log('Summary of Console Errors:', consoleErrors);
  console.log('Summary of Network Errors:', networkErrors);

  await browser.close();
})();
