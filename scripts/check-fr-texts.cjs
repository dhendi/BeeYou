const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });
  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'fr');
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
  });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));
  await page.evaluate(() => {
    const editBtn = document.querySelector('button[aria-label*="dashboard"], button[title*="dashboard"], button[aria-label*="tableau"], button[title*="tableau"]');
    if (editBtn) editBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const textSnippets = await page.evaluate(() => {
    const modal = document.querySelector('.max-w-4xl');
    if (!modal) return 'Modal not found';
    return {
      title: modal.querySelector('h2')?.innerText,
      tabs: Array.from(modal.querySelectorAll('button[data-view-tab]')).map(b => b.innerText.trim().replace(/\n/g, ' ')),
      categoryPills: Array.from(modal.querySelectorAll('.overflow-x-auto button')).map(b => b.innerText.trim().replace(/\n/g, ' ')),
      cardTitles: Array.from(modal.querySelectorAll('[data-widget-id] h4')).map(h => h.innerText),
      footerSaveBtn: modal.querySelector('button:last-child')?.innerText?.trim()?.replace(/\n/g, ' ')
    };
  });
  console.log(JSON.stringify(textSnippets, null, 2));
  await browser.close();
})();
