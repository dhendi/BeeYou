const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
  });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));

  // Find edit button or trigger modal
  const clicked = await page.evaluate(() => {
    const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"], button[title="Edit & customize dashboard layout"]');
    if (editBtn) {
      editBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked editBtn:', clicked);
  await new Promise(r => setTimeout(r, 1000));

  const modalInfo = await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h2, h3, h4')).map(h => h.innerText);
    const dataWidgets = Array.from(document.querySelectorAll('[data-widget-id]')).map(el => el.getAttribute('data-widget-id'));
    return { headings, dataWidgets };
  });

  console.log('Headings:', modalInfo.headings);
  console.log('Data widgets:', modalInfo.dataWidgets);

  await browser.close();
})();
