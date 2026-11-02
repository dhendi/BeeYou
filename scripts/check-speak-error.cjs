const puppeteer = require('puppeteer-core');

const LIVE_URL = 'https://beeyou.dhendpanda.workers.dev';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => {
    errors.push({ type: 'pageerror', message: err.message, stack: err.stack });
    console.error('PAGE ERROR:', err.message);
  });
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push({ type: 'console.error', text: msg.text() });
      console.error('CONSOLE ERROR:', msg.text());
    }
  });

  await page.goto(LIVE_URL, { waitUntil: 'networkidle2' });

  // Navigate to AAC
  await page.evaluate(() => {
    const aac = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').includes('AAC'));
    if (aac) aac.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Find a tile on AAC board and click it
  const clickRes = await page.evaluate(() => {
    // Look for any button with Want or Help
    const buttons = Array.from(document.querySelectorAll('button, div[role="button"]'));
    const btn = buttons.find(b => (b.innerText || '').toLowerCase().includes('want'));
    if (btn) {
      try {
        btn.click();
        return { clicked: true, text: btn.innerText };
      } catch (e) {
        return { clicked: false, error: e.message };
      }
    }
    return { clicked: false, notFound: true };
  });

  console.log('Click res:', clickRes);
  await new Promise(r => setTimeout(r, 1000));

  console.log('Errors caught during click:', errors);
  await browser.close();
})().catch(console.error);
