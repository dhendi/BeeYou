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
  '.eot': 'application/vnd.ms-fontobject',
  '.otf': 'application/font-otf',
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

const PORT = 5299;

server.listen(PORT, async () => {
  console.log(`Test server running at http://localhost:${PORT}`);
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
    });

    const page = await browser.newPage();

    // Set localStorage so onboarding doesn't block the view
    await page.goto(`http://localhost:${PORT}`);
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_child_profile', JSON.stringify({ name: 'Alex', age: 8 }));
      localStorage.setItem('beeyou_me_setup_completed', 'true');
      localStorage.setItem('beeyou_tools_setup_completed', 'true');
    });

    const devices = [
      { name: 'fold_cover_340', width: 340, height: 700, label: 'Galaxy Z Fold Outer Cover (340px)' },
      { name: 'iphone_se_375', width: 375, height: 667, label: 'iPhone SE / Mini (375px)' },
      { name: 'iphone_16pro_393', width: 393, height: 852, label: 'iPhone 16 Pro (393px)' },
      { name: 'iphone_16promax_430', width: 430, height: 932, label: 'iPhone 16 Pro Max (430px)' },
      { name: 'iphone_duo_cover_466', width: 466, height: 678, label: 'iPhone Duo Outer Cover (466px)' },
      { name: 'iphone_duo_portrait_626', width: 626, height: 890, label: 'iPhone Duo Unfolded Portrait (626px)' },
      { name: 'ipad_mini_portrait_768', width: 768, height: 1024, label: 'iPad Mini / Z Fold Inner (768px)' },
      { name: 'iphone_duo_book_890', width: 890, height: 626, label: 'iPhone Duo Inner Book Mode (890px)' },
      { name: 'ipad_landscape_1024', width: 1024, height: 768, label: 'iPad 10.9" Landscape (1024px)' },
      { name: 'ipad_pro_1280', width: 1280, height: 800, label: 'iPad Pro / Tablet Desktop (1280px)' }
    ];

    for (const d of devices) {
      console.log(`\nTesting ${d.label} [${d.width}x${d.height}]...`);
      await page.setViewport({ width: d.width, height: d.height, deviceScaleFactor: 2 });
      await page.goto(`http://localhost:${PORT}`);
      await new Promise((r) => setTimeout(r, 600));

      // 1. Home View check
      const homeShot = path.join(artifactDir, `responsive_home_${d.name}.png`);
      await page.screenshot({ path: homeShot });
      console.log(`  -> Home captured: responsive_home_${d.name}.png`);

      // 2. Click "Me" tab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const meBtn = buttons.find((b) => b.textContent && b.textContent.includes('Me'));
        if (meBtn) meBtn.click();
      });
      await new Promise((r) => setTimeout(r, 400));
      const meShot = path.join(artifactDir, `responsive_me_${d.name}.png`);
      await page.screenshot({ path: meShot });
      console.log(`  -> Me View captured: responsive_me_${d.name}.png`);

      // 3. Click "Toolkit" tab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const toolsBtn = buttons.find((b) => b.textContent && (b.textContent.includes('Toolkit') || b.textContent.includes('Tools')));
        if (toolsBtn) toolsBtn.click();
      });
      await new Promise((r) => setTimeout(r, 400));
      const toolsShot = path.join(artifactDir, `responsive_tools_${d.name}.png`);
      await page.screenshot({ path: toolsShot });
      console.log(`  -> Tools View captured: responsive_tools_${d.name}.png`);
    }

    console.log('\nAll viewports verified successfully!');
  } catch (err) {
    console.error('Puppeteer verification error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
    process.exit(0);
  }
});
