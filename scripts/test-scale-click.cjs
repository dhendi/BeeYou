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
  });
  await page.goto('http://127.0.0.1:3000/?view=feelings', { waitUntil: 'networkidle2' });
  await sleep(600);

  console.log('Clicking Scale button...');
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find(el => el.textContent.trim() === 'Scale');
    if (b) b.click();
  });

  const dialogEl = await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
  const label = await page.evaluate(el => el.getAttribute('aria-label'), dialogEl);
  console.log('Dialog found with aria-label:', label);

  console.log('Pressing Escape to trigger back handler...');
  await page.keyboard.press('Escape');
  await sleep(500);

  const stillThere = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('Dialog still present after Escape:', stillThere);

  await browser.close();
})();
