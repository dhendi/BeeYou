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

const PORT = 5306;

server.listen(PORT, async () => {
  console.log(`Customizers audit server running at http://localhost:${PORT}`);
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

    const testDevices = [
      { id: 'fold_340', name: 'Galaxy Z Fold Cover (340x700)', width: 340, height: 700, scale: 2 },
      { id: 'galaxy_s24', name: 'Galaxy S24 (412x915)', width: 412, height: 915, scale: 2 },
      { id: 'tab_1280', name: 'Galaxy Tab S9 (1280x800)', width: 1280, height: 800, scale: 1.5 }
    ];

    for (const d of testDevices) {
      console.log(`\nTesting Customizers on ${d.name}...`);
      await page.setViewport({ width: d.width, height: d.height, deviceScaleFactor: d.scale });
      await page.goto(`http://localhost:${PORT}`);
      await new Promise(r => setTimeout(r, 600));

      // 1. Theme Customizer Modal (Click Theme button on Home)
      console.log(`  -> Opening Theme Customizer on ${d.id}...`);
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const themeBtn = buttons.find(b => b.textContent && b.textContent.includes('Theme'));
        if (themeBtn) themeBtn.click();
      });
      await new Promise(r => setTimeout(r, 600));
      await page.screenshot({ path: path.join(artifactDir, `audit_theme_modal_${d.id}.png`) });

      // Close Theme modal
      await page.evaluate(() => {
        const closeBtn = document.querySelector('button[aria-label*="Close"]') || 
                         Array.from(document.querySelectorAll('button')).find(b => b.textContent && (b.textContent.includes('Done') || b.textContent.includes('Save')));
        if (closeBtn) closeBtn.click();
      });
      await new Promise(r => setTimeout(r, 400));

      // 2. Me Customizer Modal (Go to Me tab, click Customize)
      console.log(`  -> Navigating to Me View and opening Customizer on ${d.id}...`);
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const meBtn = buttons.find(b => b.textContent && b.textContent.includes('Me'));
        if (meBtn) meBtn.click();
      });
      await new Promise(r => setTimeout(r, 500));

      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const custBtn = buttons.find(b => b.textContent && b.textContent.includes('Customize'));
        if (custBtn) custBtn.click();
      });
      await new Promise(r => setTimeout(r, 600));
      await page.screenshot({ path: path.join(artifactDir, `audit_me_customizer_${d.id}.png`) });

      // Close Me Customizer modal
      await page.evaluate(() => {
        const closeBtn = document.querySelector('button[aria-label*="Close"]') || 
                         Array.from(document.querySelectorAll('button')).find(b => b.textContent && (b.textContent.includes('Done') || b.textContent.includes('Save')));
        if (closeBtn) closeBtn.click();
      });
      await new Promise(r => setTimeout(r, 400));
    }

    console.log('\nCustomizers Audit completed successfully!');
  } catch (err) {
    console.error('Customizers Audit error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
    process.exit(0);
  }
});
