const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await page.goto('http://localhost:3000/?lang=es&role=child', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'es');
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
  });
  await page.reload({ waitUntil: 'networkidle2' });

  await page.waitForFunction(() => {
    const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
    return navText.includes('Inicio') || navText.includes('CAA');
  }, { timeout: 8000 });

  await new Promise(r => setTimeout(r, 600));

  const homeData = await page.evaluate(() => {
    return {
      navItems: Array.from(document.querySelectorAll('nav button, [role="navigation"] button')).map(b => b.innerText.trim().replace(/\n/g, ' ')),
      greeting: document.querySelector('h2')?.innerText,
      widgets: Array.from(document.querySelectorAll('h3, h4')).map(h => h.innerText).slice(0, 10)
    };
  });
  console.log('Spanish Home Data:', homeData);

  // Open customizer
  await page.evaluate(() => {
    const editBtn = document.querySelector('button[aria-label*="dashboard"], button[title*="dashboard"], button[aria-label*="panel"], button[title*="panel"]');
    if (editBtn) editBtn.click();
  });
  await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
  await new Promise(r => setTimeout(r, 600));

  const customizerData = await page.evaluate(() => {
    const modal = document.querySelector('.max-w-4xl');
    return {
      title: modal.querySelector('h2')?.innerText,
      tabs: Array.from(modal.querySelectorAll('button[data-view-tab]')).map(b => b.innerText.trim().replace(/\n/g, ' ')),
      categories: Array.from(modal.querySelectorAll('.overflow-x-auto button')).map(b => b.innerText.trim().replace(/\n/g, ' ')),
      firstThreeCards: Array.from(modal.querySelectorAll('[data-widget-id] h4')).map(h => h.innerText).slice(0, 5)
    };
  });
  console.log('Spanish Customizer Data:', customizerData);

  await browser.close();
})();
