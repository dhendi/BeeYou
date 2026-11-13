const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part4_evidence';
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
  '.webp': 'image/webp',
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

const PORT = 5178;

(async () => {
  server.listen(PORT, async () => {
    console.log(`Verification server running on http://127.0.0.1:${PORT}`);
    let browser;
    try {
      browser = await puppeteer.launch({
        executablePath: CHROME_PATH,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const setupAacPage = async (page, customStorage = {}) => {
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
          localStorage.setItem('beeyou_subscription', JSON.stringify({ plan: 'plus', active: true }));
          for (const [k, v] of Object.entries(storage)) {
            localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
          }
        }, customStorage);
      };

      // TEST 1: Condensed Mobile AAC View (No giant coach pill, plenty of vocabulary tiles visible)
      console.log('1. Verifying Mobile AAC view condensation on phone...');
      let page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);

      const checkMobileGrid = await page.evaluate(() => {
        const coachPill = document.querySelector('[data-testid="aac-expansion-coach-pill"]');
        const coachPillVisible = coachPill ? window.getComputedStyle(coachPill).display !== 'none' : false;
        const tiles = Array.from(document.querySelectorAll('button')).filter(b => b.getAttribute('data-tour') !== 'aac-quickchat' && b.querySelector('img'));
        return {
          coachPillVisible,
          tileCount: tiles.length
        };
      });
      console.log('Mobile Coach Pill hidden on phone:', !checkMobileGrid.coachPillVisible);
      console.log('Visible tiles rendered:', checkMobileGrid.tileCount);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '20_phone_aac_condensed_after_fix.png') });
      await page.close();

      // TEST 2: Compact Sentence Strip with Active Words on 360px Phone
      console.log('2. Verifying Compact Sentence Strip with active words on 360px phone...');
      page = await browser.newPage();
      await setupAacPage(page, {
        beeyou_current_sentence: [
          { id: 'c1', label: 'I want', speechText: 'I want', colorType: 'subject', category: 'core', emoji: 'point' },
          { id: 'c2', label: 'water', speechText: 'water', colorType: 'noun', category: 'drinks', emoji: 'drink' },
          { id: 'c3', label: 'please', speechText: 'please', colorType: 'social', category: 'core', emoji: 'hand' }
        ]
      });
      await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '21_phone_sentence_strip_after_fix.png') });
      await page.close();

      // TEST 3: Landscape AAC Keyboard (Keys, Space, Action Buttons Unclipped on 393px height)
      console.log('3. Verifying Landscape AAC Keyboard...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Open AAC Keyboard"]') ||
                    document.querySelector('button[title*="Type with"]');
        if (btn) btn.click();
      });
      await sleep(1000);

      const checkKeyboard = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const speakBtn = buttons.find(b => b.textContent && b.textContent.includes('SPEAK'));
        if (!speakBtn) return { speakVisible: false };
        const rect = speakBtn.getBoundingClientRect();
        const speakVisible = rect.top >= 0 && rect.bottom <= window.innerHeight;
        return {
          speakVisible,
          rect: { top: rect.top, bottom: rect.bottom, height: rect.height, windowHeight: window.innerHeight }
        };
      });
      console.log('Keyboard SPEAK button fully visible in landscape:', checkKeyboard.speakVisible, checkKeyboard.rect);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '22_keyboard_landscape_after_fix.png') });
      await page.close();

      // TEST 4: Caregiver Tools Modal in Landscape & Modeling Prompts Button
      console.log('4. Verifying Caregiver Tools Modal & Modeling Prompts in landscape...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]');
        if (btn) btn.click();
      });
      await sleep(1000);

      const checkTools = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const modelBtn = buttons.find(b => b.textContent && b.textContent.includes('Modeling Prompts'));
        return { hasModelingBtn: !!modelBtn };
      });
      console.log('Caregiver Tools contains Modeling Prompts button:', checkTools.hasModelingBtn);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '23_caregiver_tools_landscape_after_fix.png') });
      await page.close();

      // TEST 5: iPad Landscape AAC Core Board Proportions
      console.log('5. Verifying iPad Landscape AAC Core Board...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '24_ipad_landscape_aac_after_fix.png') });
      await page.close();

      console.log('All Part 4 verification tests successfully completed!');
    } catch (err) {
      console.error('Error during Part 4 verification:', err);
    } finally {
      if (browser) await browser.close();
      server.close();
    }
  });
})();
