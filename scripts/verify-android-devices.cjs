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

const PORT = 5304;

server.listen(PORT, async () => {
  console.log(`Android verification server running at http://localhost:${PORT}`);
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
    });

    const page = await browser.newPage();

    await page.goto(`http://localhost:${PORT}`);
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_child_profile', JSON.stringify({ name: 'Alex', age: 8 }));
      localStorage.setItem('beeyou_me_setup_completed', 'true');
      localStorage.setItem('beeyou_tools_setup_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    });

    const androidDevices = [
      {
        id: 'galaxy_s24',
        name: 'Samsung Galaxy S24 / S24 Ultra (412x915)',
        width: 412,
        height: 915,
        scale: 2
      },
      {
        id: 'pixel_9',
        name: 'Google Pixel 9 (412x924)',
        width: 412,
        height: 924,
        scale: 2
      },
      {
        id: 'budget_galaxy_a',
        name: 'Budget Samsung Galaxy A15 / A54 (360x800)',
        width: 360,
        height: 800,
        scale: 2
      },
      {
        id: 'fold_inner_tablet',
        name: 'Galaxy Z Fold Unfolded Inner Tablet (768x1072)',
        width: 768,
        height: 1072,
        scale: 2
      },
      {
        id: 'surface_duo_dual',
        name: 'Surface Duo Dual-Screen Unfolded (1114x701)',
        width: 1114,
        height: 701,
        scale: 1.5
      },
      {
        id: 'galaxy_tab_s9',
        name: 'Samsung Galaxy Tab S9 11" Landscape (1280x800)',
        width: 1280,
        height: 800,
        scale: 1.5
      }
    ];

    for (const d of androidDevices) {
      console.log(`\n========================================`);
      console.log(`Testing Android Device: ${d.name}`);
      console.log(`========================================`);
      await page.setViewport({ width: d.width, height: d.height, deviceScaleFactor: d.scale });
      await page.goto(`http://localhost:${PORT}`);
      await new Promise(r => setTimeout(r, 600));

      // 1. Home View
      console.log(`  -> Capturing Home View on ${d.id}...`);
      await page.screenshot({ path: path.join(artifactDir, `android_${d.id}_home.png`) });

      // 2. Schedule View
      console.log(`  -> Navigating to Schedule View on ${d.id}...`);
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.includes('Schedule'));
        if (btn) btn.click();
      });
      await new Promise(r => setTimeout(r, 600));
      await page.screenshot({ path: path.join(artifactDir, `android_${d.id}_schedule.png`) });

      // 3. AAC View
      console.log(`  -> Navigating to AAC Board on ${d.id}...`);
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.includes('AAC'));
        if (btn) btn.click();
      });
      await new Promise(r => setTimeout(r, 600));
      await page.screenshot({ path: path.join(artifactDir, `android_${d.id}_aac.png`) });

      // 4. Tools View
      console.log(`  -> Navigating to Tools View on ${d.id}...`);
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && (b.textContent.includes('Toolkit') || b.textContent.includes('Tools')));
        if (btn) btn.click();
      });
      await new Promise(r => setTimeout(r, 600));
      await page.screenshot({ path: path.join(artifactDir, `android_${d.id}_tools.png`) });
    }

    console.log('\nAll Android device tests completed successfully!');
  } catch (err) {
    console.error('Android test error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
    process.exit(0);
  }
});
