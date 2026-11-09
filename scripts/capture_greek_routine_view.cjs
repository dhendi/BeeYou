const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = path.resolve('C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 850 });

  await page.goto('http://localhost:3000/?lang=el', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.removeItem('beeyou_active_device_view');
    sessionStorage.removeItem('beeyou_active_device_view');
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_welcome_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule_default', 'true');
    localStorage.setItem('beeyou_lang', 'el');
  });

  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));

  // Click on "Πρόγραμμα" nav button at bottom
  await page.evaluate(() => {
    const navBtns = Array.from(document.querySelectorAll('nav button, button'));
    const progBtn = navBtns.find(b => b.textContent && b.textContent.includes('Πρόγραμμα'));
    if (progBtn) progBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  const mobileScreen = path.join(ARTIFACT_DIR, 'greek_routine_view_mobile_fixed.png');
  await page.screenshot({ path: mobileScreen, fullPage: false });
  console.log('Saved mobile routine:', mobileScreen);

  // Click on "Προφίλ" button at top right to open WhosUsingModal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const profBtn = btns.find(b => b.textContent && b.textContent.includes('Προφίλ'));
    if (profBtn) profBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const modalScreen = path.join(ARTIFACT_DIR, 'child_app_whos_using_support_hub_tile.png');
  await page.screenshot({ path: modalScreen, fullPage: false });
  console.log('Saved modal:', modalScreen);

  await browser.close();
  console.log('Done!');
})();
