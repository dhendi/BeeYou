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

const PORT = 5177;

(async () => {
  server.listen(PORT, async () => {
    console.log(`Server on http://127.0.0.1:${PORT}`);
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

      // 14. Word Editor Modal Portrait
      console.log('14. Capturing Word Editor Modal Portrait...');
      let page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      // Open Tools -> Add Word
      await page.evaluate(() => {
        const toolsBtn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]');
        if (toolsBtn) toolsBtn.click();
      });
      await sleep(600);
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const addWordBtn = btns.find(b => b.textContent && b.textContent.includes('Add Word'));
        if (addWordBtn) addWordBtn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '14_word_editor_modal_portrait.png') });
      await page.close();

      // 15. Word Editor Modal Landscape
      console.log('15. Capturing Word Editor Modal Landscape...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const toolsBtn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]');
        if (toolsBtn) toolsBtn.click();
      });
      await sleep(600);
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const addWordBtn = btns.find(b => b.textContent && b.textContent.includes('Add Word'));
        if (addWordBtn) addWordBtn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '15_word_editor_modal_landscape.png') });
      await page.close();

      // 16. Symbol Picker Modal Portrait
      console.log('16. Capturing Symbol Picker Modal Portrait...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const toolsBtn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]');
        if (toolsBtn) toolsBtn.click();
      });
      await sleep(600);
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const symBtn = btns.find(b => b.textContent && b.textContent.includes('Symbols Studio'));
        if (symBtn) symBtn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '16_symbol_picker_modal_portrait.png') });
      await page.close();

      // 17. Symbol Picker Modal Landscape
      console.log('17. Capturing Symbol Picker Modal Landscape...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const toolsBtn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]');
        if (toolsBtn) toolsBtn.click();
      });
      await sleep(600);
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const symBtn = btns.find(b => b.textContent && b.textContent.includes('Symbols Studio'));
        if (symBtn) symBtn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '17_symbol_picker_modal_landscape.png') });
      await page.close();

      // 18. Voice Settings Modal Portrait
      console.log('18. Capturing Voice Settings Modal Portrait...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3 });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const toolsBtn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]');
        if (toolsBtn) toolsBtn.click();
      });
      await sleep(600);
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const vBtn = btns.find(b => b.textContent && b.textContent.includes('Voice & SmartFlow'));
        if (vBtn) vBtn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '18_voice_settings_modal_portrait.png') });
      await page.close();

      // 19. Voice Settings Modal Landscape
      console.log('19. Capturing Voice Settings Modal Landscape...');
      page = await browser.newPage();
      await setupAacPage(page);
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isLandscape: true });
      await page.goto(`http://127.0.0.1:${PORT}/?view=aac`, { waitUntil: 'networkidle2' });
      await sleep(1500);
      await page.evaluate(() => {
        const toolsBtn = document.querySelector('button[aria-label="Caregiver and SLP Tools"]');
        if (toolsBtn) toolsBtn.click();
      });
      await sleep(600);
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const vBtn = btns.find(b => b.textContent && b.textContent.includes('Voice & SmartFlow'));
        if (vBtn) vBtn.click();
      });
      await sleep(1000);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '19_voice_settings_modal_landscape.png') });
      await page.close();

      console.log('Part 4 Modal audit screenshots successfully captured!');
    } catch (err) {
      console.error('Error during Part 4 modal audit:', err);
    } finally {
      if (browser) await browser.close();
      server.close();
    }
  });
})();
