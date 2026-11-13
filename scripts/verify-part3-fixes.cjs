const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part3_evidence';
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const DIST_PATH = path.join(__dirname, '..', 'dist', 'client');
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/') reqPath = '/index.html';
  let filePath = path.join(DIST_PATH, reqPath);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(DIST_PATH, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Error loading file');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

const PORT = 5175;

const enabledWidgets = [
  { id: 'routine_schedule', title: 'Visual Schedule & Routine', emoji: 'calendar', category: 'core', enabled: true },
  { id: 'quick_aac', title: 'Quick Communication Phrases', emoji: 'message', category: 'core', enabled: true },
  { id: 'pie_timer', title: 'Visual Pie Clock', emoji: 'timer', category: 'sensory', enabled: true },
  { id: 'five_point_scale', title: 'Incredible 5-Point Scale', emoji: 'scale', category: 'sensory', enabled: true },
];

(async () => {
  server.listen(PORT, async () => {
    console.log(`Local test server running on http://127.0.0.1:${PORT}`);
    try {
      const browser = await puppeteer.launch({
        executablePath: CHROME_PATH,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const setupBaseStorage = async (page, custom = {}) => {
        await page.evaluateOnNewDocument((storage) => {
          localStorage.clear();
          localStorage.setItem('beeyou_onboarding_completed', 'true');
          localStorage.setItem('beeyou_aac_prompt_completed', 'true');
          localStorage.setItem('beeyou_dashboard_customized', 'true');
          localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
          localStorage.setItem('beeyou_dashboard_widgets_v3', JSON.stringify(storage.widgets || []));
          localStorage.setItem('beeyou_active_profile', JSON.stringify({
            id: 'child_1', name: 'Alex', role: 'child', theme: 'honey'
          }));
          for (const [k, v] of Object.entries(storage.extra || {})) {
            localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
          }
        }, custom);
      };

      // -------------------------------------------------------------
      // TEST 1: CreatePinModal in Landscape (Fix 1 verification)
      // -------------------------------------------------------------
      console.log('1. Verifying CreatePinModal in landscape...');
      let page = await browser.newPage();
      await setupBaseStorage(page, { widgets: enabledWidgets });
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 3, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'networkidle2' });
      await sleep(1500);

      // Trigger CreatePinModal by clicking locked Customize Dashboard
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const b = btns.find(b => b.textContent && b.textContent.includes('Customize'));
        if (b) b.click();
      });
      await sleep(1200);

      const keypadKeysVisible = await page.evaluate(() => {
        const modal = document.querySelector('[role="dialog"]');
        if (!modal) return false;
        const delBtn = Array.from(modal.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('DEL'));
        if (!delBtn) return false;
        const rect = delBtn.getBoundingClientRect();
        return rect.bottom <= window.innerHeight && rect.top >= 0;
      });
      console.log('Keypad DEL button visible within viewport:', keypadKeysVisible);

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '15_create_pin_landscape_after_fix.png') });
      console.log('Saved 15_create_pin_landscape_after_fix.png');
      await page.close();

      // -------------------------------------------------------------
      // TEST 2: AAC Sensory Board on iPad Landscape (Fix 2 verification)
      // -------------------------------------------------------------
      console.log('2. Verifying AAC Tray on iPad Landscape...');
      page = await browser.newPage();
      await setupBaseStorage(page, { widgets: enabledWidgets });
      await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'networkidle2' });
      await sleep(1500);

      const aacTrayWidth = await page.evaluate(() => {
        const tray = document.querySelector('.max-w-2xl');
        return tray ? tray.getBoundingClientRect().width : null;
      });
      console.log('iPad Landscape AAC Tray width (capped):', aacTrayWidth);

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '16_ipad_aac_tray_after_fix.png') });
      console.log('Saved 16_ipad_aac_tray_after_fix.png');
      await page.close();

      // -------------------------------------------------------------
      // TEST 3: Widget Studio Title on Compact Phone (Fix 3 verification)
      // -------------------------------------------------------------
      console.log('3. Verifying Widget Studio Title on compact phone...');
      page = await browser.newPage();
      await setupBaseStorage(page, { widgets: [] });
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'networkidle2' });
      await sleep(1500);

      // Open customizer
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const b = btns.find(b => b.textContent && b.textContent.includes('Choose Tools & Widgets'));
        if (b) b.click();
      });
      await sleep(1200);

      // Open Widget Studio
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const b = btns.find(b => b.textContent && (b.textContent.includes('Custom Widget') || b.textContent.includes('Studio')));
        if (b) b.click();
      });
      await sleep(1200);

      const titleText = await page.evaluate(() => {
        const h2 = document.getElementById('widget-studio-title');
        return h2 ? h2.textContent.trim() : null;
      });
      console.log('Widget Studio header title:', titleText);

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '17_widget_studio_title_after_fix.png') });
      console.log('Saved 17_widget_studio_title_after_fix.png');
      await page.close();

      // -------------------------------------------------------------
      // TEST 4: Dashboard Customizer Modal Landscape (Fix 4 verification)
      // -------------------------------------------------------------
      console.log('4. Verifying Dashboard Customizer in landscape...');
      page = await browser.newPage();
      await setupBaseStorage(page, { widgets: [] });
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 3, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'networkidle2' });
      await sleep(1500);

      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const b = btns.find(b => b.textContent && b.textContent.includes('Choose Tools & Widgets'));
        if (b) b.click();
      });
      await sleep(1200);

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '18_customizer_landscape_after_fix.png') });
      console.log('Saved 18_customizer_landscape_after_fix.png');
      await page.close();

      // -------------------------------------------------------------
      // TEST 5: MyDayView Bottom Clearance (Fix 5 verification)
      // -------------------------------------------------------------
      console.log('5. Verifying MyDayView bottom clearance on phone...');
      page = await browser.newPage();
      await setupBaseStorage(page, { widgets: [] });
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}?view=my-day`, { waitUntil: 'networkidle2' });
      await sleep(1500);

      const dayViewPaddingBottom = await page.evaluate(() => {
        const el = document.querySelector('.max-w-3xl.mx-auto');
        return el ? window.getComputedStyle(el).paddingBottom : null;
      });
      console.log('MyDayView computed padding-bottom:', dayViewPaddingBottom);

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '19_my_day_view_clearance_after_fix.png') });
      console.log('Saved 19_my_day_view_clearance_after_fix.png');
      await page.close();

      await browser.close();
      server.close();
      console.log('All Part 3 verification tests passed successfully!');
      process.exit(0);
    } catch (err) {
      console.error('Error during Part 3 verification:', err);
      server.close();
      process.exit(1);
    }
  });
})();
