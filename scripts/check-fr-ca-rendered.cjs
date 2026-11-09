const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'fr_ca');
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
  });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));

  const homeData = await page.evaluate(() => {
    return {
      navItems: Array.from(document.querySelectorAll('nav button, [role="navigation"] button')).map(b => b.innerText.trim().replace(/\n/g, ' ')),
      greeting: document.querySelector('h2')?.innerText,
      widgetTitles: Array.from(document.querySelectorAll('h3, h4')).map(h => h.innerText).slice(0, 8)
    };
  });
  console.log('Home Data (fr_ca):', homeData);

  await browser.close();
})();
