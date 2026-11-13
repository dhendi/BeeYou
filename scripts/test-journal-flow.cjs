const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'teen');
    localStorage.setItem('beeyou_enabled_features', JSON.stringify({ moodJournal: true }));
  });
  await page.goto('http://127.0.0.1:3000/?view=feelings', { waitUntil: 'networkidle2' });
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find(el => el.textContent.includes('Journal'));
    if (b) b.click();
  });
  await sleep(400);
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find(el => el.textContent.includes('New Entry'));
    if (b) b.click();
  });
  await page.waitForSelector('[role="dialog"]');
  const before = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  await page.keyboard.press('Escape');
  await sleep(400);
  const after = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log('JOURNAL BACK RESULT: before=' + before + ', after=' + after);
  await browser.close();
})();
