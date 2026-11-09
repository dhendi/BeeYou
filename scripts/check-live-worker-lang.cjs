const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  
  // Go to live worker
  await page.goto('https://beeyou.dhendpanda.workers.dev/?role=child', { waitUntil: 'networkidle2' });

  // Check initial state before setting lang
  const initialData = await page.evaluate(() => {
    return {
      langInStorage: localStorage.getItem('beeyou_lang'),
      h2: document.querySelector('h2')?.innerText,
      nav: document.querySelector('nav, [role="navigation"]')?.innerText?.replace(/\n/g, ' ')
    };
  });
  console.log('Live worker initial data:', initialData);

  // Now set lang via window translator setLanguage
  const afterSetLang = await page.evaluate(async () => {
    localStorage.setItem('beeyou_lang', 'fr');
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
    location.reload();
  });
  await page.waitForNavigation({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  const frenchData = await page.evaluate(() => {
    return {
      langInStorage: localStorage.getItem('beeyou_lang'),
      h2: document.querySelector('h2')?.innerText,
      nav: document.querySelector('nav, [role="navigation"]')?.innerText?.replace(/\n/g, ' ')
    };
  });
  console.log('Live worker after setting fr:', frenchData);

  await browser.close();
})();
