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

const PORT = 5307;

server.listen(PORT, async () => {
  console.log(`Onboarding audit server running at http://localhost:${PORT}`);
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
      console.log(`\nTesting Onboarding on ${d.name}...`);
      await page.setViewport({ width: d.width, height: d.height, deviceScaleFactor: d.scale });
      
      // Clear localStorage before visiting, but keep session opened to bypass preloader screen
      await page.goto(`http://localhost:${PORT}`);
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.setItem('beeyou_app_session_opened', 'true');
      });
      await page.goto(`http://localhost:${PORT}`, { waitUntil: 'domcontentloaded' });
      await new Promise(r => setTimeout(r, 600));

      // Capture Step 1
      console.log(`  -> Capturing Onboarding Step 1 on ${d.id}...`);
      await page.screenshot({ path: path.join(artifactDir, `audit_onboarding_step1_${d.id}.png`) });

      // Click "Get Started" to advance to Step 2
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const nextBtn = btns.find(b => b.textContent && (b.textContent.includes('Get Started') || b.textContent.includes('Continue')));
        if (nextBtn) nextBtn.click();
      });
      await new Promise(r => setTimeout(r, 600));

      // Capture Step 2 (Persona selection)
      console.log(`  -> Capturing Onboarding Step 2 on ${d.id}...`);
      await page.screenshot({ path: path.join(artifactDir, `audit_onboarding_step2_${d.id}.png`) });

      // Click "Continue" to advance to Step 3
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const nextBtn = btns.find(b => b.textContent && b.textContent.includes('Continue'));
        if (nextBtn) nextBtn.click();
      });
      await new Promise(r => setTimeout(r, 600));

      // Capture Step 3 (Trial / Plans)
      console.log(`  -> Capturing Onboarding Step 3 on ${d.id}...`);
      await page.screenshot({ path: path.join(artifactDir, `audit_onboarding_step3_${d.id}.png`) });
    }

    console.log('\nOnboarding Audit completed successfully!');
  } catch (err) {
    console.error('Audit failed with error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
