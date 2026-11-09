const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1050, height: 1100, deviceScaleFactor: 2 });

  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await sleep(1000);

  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      subscriptionTier: 'premium',
      childProfile: { name: 'Dee', ageGroup: 'kid' }
    }));
    localStorage.setItem('beeyou_subscription', JSON.stringify({
      isDemoLifetime: true,
      tier: 'premium',
      status: 'active',
      expiresAt: '2099-12-31T23:59:59.999Z'
    }));
  });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // Navigate to schedule
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const schedBtn = navs.find(b => (b.textContent || '').includes('Schedule'));
    if (schedBtn) schedBtn.click();
  });
  await sleep(1000);

  // Click Print
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const pBtn = btns.find(b => (b.textContent || '').includes('Print'));
    if (pBtn) pBtn.click();
  });
  await sleep(1500);

  // Click First - Then Board tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const ftTab = btns.find(b => (b.textContent || '').includes('First - Then'));
    if (ftTab) ftTab.click();
  });
  await sleep(1200);

  // Click Token Board layout button
  const clickedToken = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const tb = btns.find(b => (b.textContent || '').includes('Token Board'));
    if (tb) { tb.click(); return true; }
    return false;
  });
  console.log('Clicked Token Board button:', clickedToken);
  await sleep(1000);

  // Tap 3 stars to demonstrate earned tokens
  await page.evaluate(() => {
    const stars = Array.from(document.querySelectorAll('button[title*="star token"]'));
    if (stars[2]) stars[2].click();
  });
  await sleep(600);

  // Scroll down a bit in modal main so the 5-Star token strip is prominently visible
  await page.evaluate(() => {
    const main = document.querySelector('.print-modal-main');
    if (main) main.scrollTop = 220;
  });
  await sleep(500);

  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_first_then_token_board.png` });
  console.log('Saved verify_first_then_token_board.png');

  await browser.close();
})();
