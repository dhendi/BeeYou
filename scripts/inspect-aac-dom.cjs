const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle0' });

  // Click AAC tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const b = btns.find(x => x.textContent.includes('AAC'));
    if (b) b.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  const tiles = await page.evaluate(() => {
    const elts = Array.from(document.querySelectorAll('button, [role="button"], [data-tile-id]'));
    return elts.map(e => ({
      text: e.innerText ? e.innerText.trim().replace(/\n/g, ' ') : '',
      aria: e.getAttribute('aria-label') || ''
    })).filter(x => x.text || x.aria).slice(0, 40);
  });
  console.log('Sample AAC buttons/tiles:', JSON.stringify(tiles, null, 2));
  await browser.close();
})();
