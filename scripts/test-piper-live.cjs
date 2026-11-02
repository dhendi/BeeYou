const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-web-security']
  });
  const page = await browser.newPage();
  page.on('console', msg => console.log('LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGEERR:', err.message));

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });
  
  // Inject and test piper
  const testRes = await page.evaluate(async () => {
    try {
      const mod = await import('/assets/piper-o91UDS6e-dmbC9lZh.js');
      return { loaded: true, keys: Object.keys(mod) };
    } catch (e) {
      return { error: e.message, stack: e.stack };
    }
  });
  console.log('Test res:', testRes);
  await browser.close();
})().catch(console.error);
