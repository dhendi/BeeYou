const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setContent(`
    <style>
      *, *::before, *::after { box-sizing: border-box; }
      input[type="time"]::-webkit-date-and-time-value { text-align: left; }
    </style>
    <div style="width: 300px; padding: 16px; border: 2px solid orange; box-sizing: border-box;">
      <input type="time" value="08:00" style="-webkit-appearance: none; appearance: none; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; height: 40px; padding: 0 12px; border: 1px solid amber; border-radius: 12px;" />
    </div>
  `);
  const rect = await page.evaluate(() => {
    const div = document.querySelector('div');
    const input = document.querySelector('input');
    return {
      divWidth: div.getBoundingClientRect().width,
      inputWidth: input.getBoundingClientRect().width,
      divRight: div.getBoundingClientRect().right,
      inputRight: input.getBoundingClientRect().right,
      innerDivWidth: div.clientWidth - 32 // 300 - 32 = 268 (excluding padding)
    };
  });
  console.log('Rects:', rect);
  await browser.close();
})();
