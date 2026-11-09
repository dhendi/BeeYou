const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('beeyou_lang', 'fr');
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
  });
  await page.reload({ waitUntil: 'networkidle2' });

  // Wait until translator dictionary has actually loaded!
  await page.waitForFunction(() => {
    const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
    return navText.includes('Accueil') || navText.includes('CAA');
  }, { timeout: 5000 }).catch(e => console.log('Timeout waiting for Accueil:', e.message));

  const navText = await page.evaluate(() => document.querySelector('nav, [role="navigation"]')?.innerText);
  console.log('Nav text after waiting:', navText?.replace(/\n/g, ' '));

  await browser.close();
})();
