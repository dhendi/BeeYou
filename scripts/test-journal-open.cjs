const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_parental_pin_v1', '1234');
    localStorage.setItem('beeyou_app_mode', 'child');
    localStorage.setItem('beeyou_active_tab', 'feelings');
    localStorage.setItem('beeyou_user_age_group', 'teen');
  });
  await page.goto('http://127.0.0.1:3000/?view=feelings', { waitUntil: 'networkidle2' });
  await sleep(600);

  console.log('1. Page loaded, clicking Journal tab...');
  const clickedTab = await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Journal'));
    if (tab) {
      tab.click();
      return tab.textContent.trim();
    }
    return null;
  });
  console.log('Clicked tab:', clickedTab);
  await sleep(500);

  const btnsInJournal = await page.evaluate(() => Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim()).filter(Boolean));
  console.log('Buttons visible in Journal tab:', btnsInJournal);

  console.log('2. Clicking New Entry button...');
  const clickedNew = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('New Entry'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked New Entry:', clickedNew);

  await page.waitForSelector('[role="dialog"]', { timeout: 4000 });
  const dialogLabel = await page.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    return d ? d.getAttribute('aria-label') : null;
  });
  console.log('Dialog opened with aria-label:', dialogLabel);

  console.log('3. Pressing Escape to test back handler...');
  await page.keyboard.press('Escape');
  await sleep(400);

  const dialogAfter = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Dialog still open after Escape:', dialogAfter);

  await browser.close();
})();
