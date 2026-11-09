const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 2 });
  await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
  });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));

  await page.evaluate(() => {
    const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"], button[title="Edit & customize dashboard layout"]');
    if (editBtn) editBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const stats = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('[data-widget-id]'));
    const modal = document.querySelector('.max-w-4xl');
    const scrollContainer = modal ? modal.querySelector('.overflow-y-auto') : null;
    const scrollRect = scrollContainer ? scrollContainer.getBoundingClientRect() : null;

    return {
      totalCards: cards.length,
      scrollContainerHeight: scrollRect ? Math.round(scrollRect.height) : null,
      cards: cards.map(c => {
        const rect = c.getBoundingClientRect();
        return {
          title: c.querySelector('h4')?.innerText,
          top: Math.round(rect.top),
          bottom: Math.round(rect.bottom),
          height: Math.round(rect.height),
          fullyVisible: scrollRect ? (rect.top >= scrollRect.top && rect.bottom <= scrollRect.bottom) : false,
          partiallyVisible: scrollRect ? (rect.bottom > scrollRect.top && rect.top < scrollRect.bottom) : false
        };
      })
    };
  });

  console.log('Total choices cards on tablet:', stats.totalCards);
  console.log('Scroll container height for choices:', stats.scrollContainerHeight, 'px');
  const fullyVisible = stats.cards.filter(c => c.fullyVisible);
  console.log('Fully visible choices on tablet screen without scrolling:', fullyVisible.length);
  console.table(stats.cards);

  await browser.close();
})();
