const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function debugWatch() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.error('PAGE ERROR:', err.message));

  await page.goto('http://localhost:3000/?role=watch', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  const content = await page.evaluate(() => document.body.innerText);
  console.log('BODY TEXT LENGTH:', content.length);
  console.log('BODY TEXT PREVIEW:', content.slice(0, 300));

  await browser.close();
}

debugWatch().catch(console.error);
