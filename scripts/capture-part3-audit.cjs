const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part3_evidence';
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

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

    // Helper to setup page with common storage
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

    // 1. iPhone SE (375x667) - Home Dashboard (Empty state)
    console.log('1. Capturing iPhone SE Empty Dashboard...');
    let page = await browser.newPage();
    await setupPage(page);
    await page.setViewport({ width: 375, height: 667, deviceScaleFactor: 2 });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(1500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_iphone_se_home_empty.png') });
    await page.close();

    // 2. iPhone 16 Pro (393x852) - Home Dashboard with Active Widgets
    console.log('2. Capturing iPhone 16 Pro with Active Widgets...');
    page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_iphone_16pro_home_widgets.png') });
    await page.close();

    // 3. iPhone 16 Pro Landscape (852x393) - Home Dashboard with Active Widgets
    console.log('3. Capturing iPhone 16 Pro Landscape with Active Widgets...');
    page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 3, isLandscape: true });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_iphone_landscape_widgets.png') });
    await page.close();

    // 4. iPad Portrait (820x1180) - Home Dashboard with Widgets
    console.log('4. Capturing iPad Portrait with Active Widgets...');
    page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 2 });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '04_ipad_portrait_widgets.png') });
    await page.close();

    // 5. iPad Landscape (1180x820) - Home Dashboard with Widgets
    console.log('5. Capturing iPad Landscape with Active Widgets...');
    page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isLandscape: true });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '05_ipad_landscape_widgets.png') });
    await page.close();

    // 6. Dashboard Customizer Modal (iPhone 16 Pro)
    console.log('6. Capturing Dashboard Customizer Modal...');
    page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(1500);
    // Click Customize Dashboard button
    const customizeBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => b.textContent && b.textContent.includes('Customize'));
    });
    if (customizeBtn) {
      await customizeBtn.click();
      await sleep(1200);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '06_dashboard_customizer_modal.png') });
    }
    await page.close();

    // 7. Dashboard Customizer Modal Landscape (852x393)
    console.log('7. Capturing Dashboard Customizer Modal Landscape...');
    page = await browser.newPage();
    await setupPage(page, {
      beeyou_dashboard_widgets: enabledWidgets
    });
    await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 3, isLandscape: true });
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await sleep(1500);
    const customizeBtnLand = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => b.textContent && b.textContent.includes('Customize'));
    });
    if (customizeBtnLand) {
      await customizeBtnLand.click();
      await sleep(1200);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '07_dashboard_customizer_landscape.png') });
    }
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
    // Click Schedule tab
    const schedBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      return btns.find(b => b.textContent && b.textContent.includes('Schedule'));
    });
    if (schedBtn) {
      await schedBtn.click();
      await sleep(1500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '08_my_day_view_phone.png') });
    }
    await page.close();

    await browser.close();
    console.log('All Part 3 audit screenshots captured successfully!');
  } catch (err) {
    console.error('Error during Part 3 capture:', err);
    process.exit(1);
  }
})();
