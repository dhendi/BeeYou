const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part3_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const enabledWidgets = [
  { id: 'routine_schedule', title: 'Visual Schedule & Routine', emoji: 'calendar', category: 'core', enabled: true },
  { id: 'quick_aac', title: 'Quick Communication Phrases', emoji: 'message', category: 'core', enabled: true },
  { id: 'pie_timer', title: 'Visual Pie Clock', emoji: 'timer', category: 'sensory', enabled: true },
  { id: 'five_point_scale', title: 'Incredible 5-Point Scale', emoji: 'scale', category: 'sensory', enabled: true },
  { id: 'spoon_budget', title: 'Spoon Theory Energy Budget', emoji: 'spoon', category: 'wellness', enabled: true }
];

(async () => {
  try {
    const browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const setupPage = async (page, customStorage = {}) => {
      await page.evaluateOnNewDocument((storage) => {
        localStorage.clear();
        localStorage.setItem('beeyou_onboarding_completed', 'true');
        localStorage.setItem('beeyou_aac_prompt_completed', 'true');
        localStorage.setItem('beeyou_active_profile', JSON.stringify({
          id: 'child_1',
          name: 'Alex',
          role: 'child',
          theme: 'honey'
        }));
        for (const [k, v] of Object.entries(storage)) {
          localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
        }
      }, customStorage);
    };

    // 7. Dashboard Customizer Modal Landscape (852x393)
    console.log('7. Capturing Dashboard Customizer Modal Landscape...');
    let page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 3, isLandscape: true });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(1500);
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(b => b.textContent && b.textContent.includes('Customize'));
      if (b) b.click();
    });
    await sleep(1500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '07_dashboard_customizer_landscape.png') });
    await page.close();

    // 8. MyDayView (iPhone 16 Pro)
    console.log('8. Capturing MyDayView on iPhone 16 Pro...');
    page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(1500);
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const b = btns.find(b => b.textContent && b.textContent.includes('Schedule'));
      if (b) b.click();
    });
    await sleep(1500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '08_my_day_view_phone.png') });
    await page.close();

    // 9. MyDayView (iPad Landscape 1180x820)
    console.log('9. Capturing MyDayView on iPad Landscape...');
    page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isLandscape: true });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(1500);
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const b = btns.find(b => b.textContent && b.textContent.includes('Schedule'));
      if (b) b.click();
    });
    await sleep(1500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '09_my_day_view_ipad_landscape.png') });
    await page.close();

    await browser.close();
    console.log('Completed capturing 7, 8, 9 successfully!');
  } catch (err) {
    console.error('Error during Part 3 capture 7-9:', err);
    process.exit(1);
  }
})();
