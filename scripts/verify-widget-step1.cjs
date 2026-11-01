const fs = require('fs');
const http = require('http');
const path = require('path');
const puppeteer = require('puppeteer-core');

const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.woff': 'application/font-woff',
  '.ttf': 'application/font-ttf',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp'
};

const server = http.createServer((req, res) => {
  let filePath = path.join(__dirname, '..', 'dist', req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(__dirname, '..', 'dist', 'index.html');
  }
  const extname = String(path.extname(filePath)).toLowerCase();
  const contentType = mimeTypes[extname] || 'application/octet-stream';
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Error loading ' + req.url);
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

const PORT = 5308;

server.listen(PORT, async () => {
  console.log(`Widget audit server running at http://localhost:${PORT}`);
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
    });

    const page = await browser.newPage();

    const testDevices = [
      { id: 'fold_340', name: 'Galaxy Z Fold Cover (340x700)', width: 340, height: 700, scale: 2 },
      { id: 'galaxy_s24', name: 'Galaxy S24 (412x915)', width: 412, height: 915, scale: 2 },
      { id: 'tab_1280', name: 'Galaxy Tab S9 (1280x800)', width: 1280, height: 800, scale: 1.5 }
    ];

    for (const d of testDevices) {
      console.log(`\nTesting Widget Studio on ${d.name}...`);
      await page.setViewport({ width: d.width, height: d.height, deviceScaleFactor: d.scale });
      await page.goto(`http://localhost:${PORT}`);
      await page.evaluate(() => {
        localStorage.setItem('beeyou_onboarding_completed', 'true');
        localStorage.setItem('beeyou_child_profile', JSON.stringify({ name: 'Alex', age: 8 }));
        localStorage.setItem('beeyou_me_setup_completed', 'true');
        localStorage.setItem('beeyou_tools_setup_completed', 'true');
        localStorage.setItem('beeyou_aac_prompt_completed', 'true');
        sessionStorage.setItem('beeyou_app_session_opened', 'true');
      });
      await page.goto(`http://localhost:${PORT}`, { waitUntil: 'domcontentloaded' });
      await new Promise(r => setTimeout(r, 600));

      // Click the Widget Studio button in header
      console.log(`  -> Opening Widget Studio on ${d.id}...`);
      await page.evaluate(() => {
        const btn = document.querySelector('button[aria-label="Open Widget Studio"]');
        if (btn) btn.click();
      });
      await new Promise(r => setTimeout(r, 600));

      // 1. Capture Medium 4x2 Dual Split (default)
      console.log(`  -> Capturing Medium 4x2 Dual-Slot on ${d.id}...`);
      await page.screenshot({ path: path.join(artifactDir, `widget_studio_medium_${d.id}.png`) });
      if (d.id === 'galaxy_s24') {
        await page.screenshot({ path: path.join(artifactDir, 'widget_studio_phone_clean_no_pill.png') });
      }

      // 2. Click Large 4x4
      console.log(`  -> Switching to Large 4x4 on ${d.id}...`);
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const largeBtn = btns.find(b => b.textContent && b.textContent.includes('Large 4×4'));
        if (largeBtn) largeBtn.click();
      });
      await new Promise(r => setTimeout(r, 400));
      await page.screenshot({ path: path.join(artifactDir, `widget_studio_large_${d.id}.png`) });

      // 3. Click Small 2x2
      console.log(`  -> Switching to Small 2x2 on ${d.id}...`);
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const smallBtn = btns.find(b => b.textContent && b.textContent.includes('Small 2×2'));
        if (smallBtn) smallBtn.click();
      });
      await new Promise(r => setTimeout(r, 400));
      await page.screenshot({ path: path.join(artifactDir, `widget_studio_small_${d.id}.png`) });

      // 4. If Tablet, also capture Tablet XL
      if (d.id === 'tab_1280') {
        console.log(`  -> Switching to Tablet XL on ${d.id}...`);
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const xlBtn = btns.find(b => b.textContent && b.textContent.includes('Tablet XL'));
          if (xlBtn) xlBtn.click();
        });
        await new Promise(r => setTimeout(r, 400));
        await page.screenshot({ path: path.join(artifactDir, `widget_studio_tablet_xl_${d.id}.png`) });
      }
    }

    console.log('\nWidget Studio Audit completed successfully!');
  } catch (err) {
    console.error('Audit failed with error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
