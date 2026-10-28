const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const http = require('http');

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.mjs': 'application/javascript',
};

function startServer(port = 5123) {
  return new Promise((resolve) => {
    const distDir = path.join(__dirname, '..', 'dist');
    const server = http.createServer((req, res) => {
      let reqPath = req.url.split('?')[0];
      if (reqPath === '/') reqPath = '/index.html';
      let filePath = path.join(distDir, reqPath);
      if (!fs.existsSync(filePath)) {
        filePath = path.join(distDir, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, {
        'Content-Type': mimeTypes[ext] || 'application/octet-stream',
        'Access-Control-Allow-Origin': '*',
      });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(port, '127.0.0.1', () => {
      console.log(`Local test server listening on http://127.0.0.1:${port}`);
      resolve(server);
    });
  });
}

async function run() {
  const port = 5123;
  const server = await startServer(port);

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const outDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

  console.log('Launching headless Chrome...');
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,800'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', (msg) => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', (err) => console.error('PAGE ERROR:', err.message));

  console.log('Navigating to caregiver resources tab...');
  await page.goto(`http://127.0.0.1:${port}/?mode=caregiver&tab=resources`, {
    waitUntil: 'networkidle2',
    timeout: 30000,
  });

  // Take screenshot of resources page
  const resScreenshot = path.join(outDir, 'doom_test_1_resources_bottom.png');
  await page.screenshot({ path: resScreenshot });
  console.log('Screenshot 1 taken (resources page):', resScreenshot);

  // Find the BeeYou button at the bottom
  console.log('Finding BeeYou easter egg button...');
  const beeBtnSelector = 'button[title="BeeYou"]';
  await page.waitForSelector(beeBtnSelector, { visible: true, timeout: 10000 });

  // Scroll button into view
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) {
      el.scrollIntoView({ behavior: 'instant', block: 'center' });
      console.log('Bee button scrolled into view. Bounding box:', JSON.stringify(el.getBoundingClientRect()));
    }
  }, beeBtnSelector);

  await new Promise((r) => setTimeout(r, 600));

  // Check what element is at button's center
  const elementAtPoint = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return 'Element not found';
    const rect = el.getBoundingClientRect();
    const topEl = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      topTag: topEl?.tagName,
      topClass: topEl?.className,
      topText: topEl?.textContent?.slice(0, 50),
      isSame: topEl === el || el.contains(topEl),
    };
  }, beeBtnSelector);
  console.log('Element at point check:', JSON.stringify(elementAtPoint));

  console.log('Clicking BeeYou button 3 times via page.evaluate dispatching click...');
  const clickResult = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return 'No element';
    el.click();
    el.click();
    el.click();
    return 'Clicked 3 times directly';
  }, beeBtnSelector);
  console.log('Click result:', clickResult);

  // Take screenshot immediately after 3 clicks
  const postClickScreenshot = path.join(outDir, 'doom_test_after_clicks.png');
  await page.screenshot({ path: postClickScreenshot });
  console.log('Screenshot post clicks taken:', postClickScreenshot);

  console.log('Waiting for DOOM pop up to appear in DOM...');
  await page.waitForSelector('div[aria-label="DOOM 1993 Fullscreen Pop-up"]', {
    visible: true,
    timeout: 10000,
  });
  console.log('SUCCESS: DOOM pop up detected in DOM!');

  // Wait 4 seconds for canvas & engine to render frames
  console.log('Waiting for DOOM engine to render frames...');
  await new Promise((r) => setTimeout(r, 4000));

  const screenshotPath = path.join(outDir, 'doom_fullscreen_popup_working.png');
  await page.screenshot({ path: screenshotPath });
  console.log('Screenshot 2 taken (DOOM popup):', screenshotPath);

  await browser.close();
  server.close();
  console.log('All tests passed successfully!');
}

run().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
