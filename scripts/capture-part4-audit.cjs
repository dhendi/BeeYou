const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part4_evidence';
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

const PORT = 5176;

(async () => {
  server.listen(PORT, async () => {
    console.log(`Audit test server running on http://127.0.0.1:${PORT}`);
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
          for (const [k, v] of Object.entries(storage)) {
            localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
          }
        }, customStorage);
      };

      // 1. Compact Phone Portrait (360x780) - AAC View empty sentence
      console.log('1. Capturing Compact Phone 360x780 AAC View (empty sentence)...');
      let page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_compact_phone_aac_empty.png') });
      await page.close();

      // 2. Compact Phone Portrait (360x780) - Sentence with words (audit buttons)
      console.log('2. Capturing Compact Phone 360x780 with multi-word sentence...');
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
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_compact_phone_aac_with_sentence.png') });
      await page.close();

      // 3. iPhone 16 Pro Portrait (393x852) - AAC View standard
      console.log('3. Capturing iPhone 16 Pro AAC View...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_iphone_16pro_aac_board.png') });
      await page.close();

      // 4. iPhone Landscape (852x393) - AAC Core Board View
      console.log('4. Capturing iPhone Landscape 852x393 AAC View...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '04_iphone_landscape_aac_board.png') });

      // 5. iPhone Landscape (852x393) - Open AAC Keyboard Modal
      console.log('5. Capturing iPhone Landscape AAC Keyboard Modal...');
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Open AAC Keyboard"]') ||
                    document.querySelector('button[title*="AAC Keyboard"]') ||
                    document.querySelector('button[title*="Type with"]');
        if (btn) btn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '05_iphone_landscape_aac_keyboard.png') });
      await page.close();

      // 6. iPhone Portrait (393x852) - Open AAC Keyboard Modal
      console.log('6. Capturing iPhone Portrait AAC Keyboard Modal...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Open AAC Keyboard"]') ||
                    document.querySelector('button[title*="AAC Keyboard"]') ||
                    document.querySelector('button[title*="Type with"]');
        if (btn) btn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '06_iphone_portrait_aac_keyboard.png') });
      await page.close();

      // 7. iPhone Landscape (852x393) - Open Caregiver Tools Modal
      console.log('7. Capturing iPhone Landscape Caregiver Tools Modal...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]') ||
                    document.querySelector('button[title*="Caregiver & Clinical Tools"]');
        if (btn) btn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '07_iphone_landscape_caregiver_tools.png') });
      await page.close();

      // 8. iPhone Portrait (393x852) - Open Caregiver Tools Modal
      console.log('8. Capturing iPhone Portrait Caregiver Tools Modal...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]') ||
                    document.querySelector('button[title*="Caregiver & Clinical Tools"]');
        if (btn) btn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '08_iphone_portrait_caregiver_tools.png') });
      await page.close();

      // 9. iPad Portrait (820x1180) - AAC Core Board View
      console.log('9. Capturing iPad Portrait AAC Core Board...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '09_ipad_portrait_aac_board.png') });
      await page.close();

      // 10. iPad Landscape (1180x820) - AAC Core Board View
      console.log('10. Capturing iPad Landscape AAC Core Board...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '10_ipad_landscape_aac_board.png') });

      // 11. Quick Chat Expressions Modal
      console.log('11. Capturing Quick Chat Modal...');
      await page.evaluate(() => {
        const btn = document.querySelector('button[data-tour="aac-quickchat"]') ||
                    document.querySelector('button[title*="Quick-Chat"]');
        if (btn) btn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '11_quick_chat_modal.png') });
      await page.close();

      // 12. Favorite Sentences View
      console.log('12. Capturing Favorite Sentences View on Phone...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const favBtn = buttons.find(b => b.textContent && (b.textContent.includes('Favorites') || b.textContent.includes('Favs')));
        if (favBtn) favBtn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '12_favorite_sentences_view.png') });
      await page.close();

      // 13. Word Finder Modal
      console.log('13. Capturing Word Finder Modal on Phone...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]');
        if (btn) btn.click();
      });
      await sleep(600);
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const wfBtn = buttons.find(b => b.textContent && b.textContent.includes('Word Finder'));
        if (wfBtn) wfBtn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '13_word_finder_modal.png') });
      await page.close();

      console.log('All Part 4 audit screenshots successfully captured!');
    } catch (err) {
      console.error('Error during Part 4 audit:', err);
    } finally {
      if (browser) await browser.close();
      server.close();
    }
  });
})();
