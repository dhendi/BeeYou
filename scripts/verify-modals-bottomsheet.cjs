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

const PORT = 5301;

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

    // Setup initial state
    await page.goto(`http://localhost:${PORT}`);
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_child_profile', JSON.stringify({ name: 'Alex', age: 8 }));
      localStorage.setItem('beeyou_me_setup_completed', 'true');
      localStorage.setItem('beeyou_tools_setup_completed', 'true');
    });

    const testConfigurations = [
      {
        device: 'iphone_16pro_393',
        width: 393,
        height: 852,
        label: 'iPhone 16 Pro (Mobile Bottom Sheet Mode)'
      },
      {
        device: 'fold_cover_340',
        width: 340,
        height: 700,
        label: 'Galaxy Z Fold Outer Cover (Ultra Narrow 340px)'
      },
      {
        device: 'ipad_1024',
        width: 1024,
        height: 768,
        label: 'iPad 10.9" Landscape (Centered Dialog Mode)'
      }
    ];

    for (const config of testConfigurations) {
      console.log(`\nTesting ${config.label} [${config.width}x${config.height}]...`);
      await page.setViewport({ width: config.width, height: config.height, deviceScaleFactor: 2 });
      await page.goto(`http://localhost:${PORT}`);
      await new Promise((r) => setTimeout(r, 600));

      // Go to Me tab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const meBtn = buttons.find((b) => b.textContent && b.textContent.includes('Me'));
        if (meBtn) meBtn.click();
      });
      await new Promise((r) => setTimeout(r, 500));

      // 1. Open About Me ID Modal
      console.log('  -> Opening About Me ID Modal...');
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const idCardBtn = buttons.find((b) => b.textContent && (b.textContent.includes('Digital ID') || b.textContent.includes('About Me')));
        if (idCardBtn) idCardBtn.click();
      });
      await new Promise((r) => setTimeout(r, 500));
      const aboutMeShot = path.join(artifactDir, `modal_aboutme_${config.device}.png`);
      await page.screenshot({ path: aboutMeShot });
      console.log(`     Captured: modal_aboutme_${config.device}.png`);

      // Close modal
      await page.evaluate(() => {
        const closeBtn = document.querySelector('button[aria-label*="Close ID Card"]') || document.querySelector('button[aria-label*="Close About Me"]');
        if (closeBtn) closeBtn.click();
      });
      await new Promise((r) => setTimeout(r, 400));

      // 2. Open Medication Reminders Modal
      console.log('  -> Opening Medication Reminders Modal...');
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const medBtn = buttons.find((b) => b.textContent && b.textContent.includes('Medication'));
        if (medBtn) medBtn.click();
      });
      await new Promise((r) => setTimeout(r, 500));
      const medShot = path.join(artifactDir, `modal_medication_${config.device}.png`);
      await page.screenshot({ path: medShot });
      console.log(`     Captured: modal_medication_${config.device}.png`);

      // Close modal
      await page.evaluate(() => {
        const closeBtn = document.querySelector('button[title="Close"]');
        if (closeBtn) closeBtn.click();
      });
      await new Promise((r) => setTimeout(r, 400));

      // 3. Open 5-Point Scale Modal
      console.log('  -> Opening 5-Point Scale Modal...');
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const scaleBtn = buttons.find((b) => b.textContent && (b.textContent.includes('5-Point') || b.textContent.includes('Scale') || b.textContent.includes('Feelings')));
        if (scaleBtn) scaleBtn.click();
      });
      await new Promise((r) => setTimeout(r, 500));
      const scaleShot = path.join(artifactDir, `modal_5point_${config.device}.png`);
      await page.screenshot({ path: scaleShot });
      console.log(`     Captured: modal_5point_${config.device}.png`);

      // Close modal
      await page.evaluate(() => {
        const closeBtn = document.querySelector('button[aria-label*="Close emotional scale modal"]') || document.querySelector('button[title="Close"]');
        if (closeBtn) closeBtn.click();
      });
      await new Promise((r) => setTimeout(r, 400));

      // 4. Test Keep-Centered PIN / Parental Gate Modal on mobile
      if (config.device === 'iphone_16pro_393') {
        console.log('  -> Opening Parental Gate / PIN Modal...');
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const lockBtn = btns.find((b) => b.getAttribute('aria-label')?.includes('Parent') || b.getAttribute('aria-label')?.includes('Caregiver') || (b.textContent && b.textContent.includes('Caregiver')));
          if (lockBtn) lockBtn.click();
        });
        await new Promise((r) => setTimeout(r, 500));
        const pinShot = path.join(artifactDir, `modal_pin_centered_${config.device}.png`);
        await page.screenshot({ path: pinShot });
        console.log(`     Captured: modal_pin_centered_${config.device}.png`);

        // Close PIN
        await page.evaluate(() => {
          const closeBtn = document.querySelector('button[aria-label="Close"]') || document.querySelector('button[title="Close"]');
          if (closeBtn) closeBtn.click();
        });
        await new Promise((r) => setTimeout(r, 400));
      }
    }

    console.log('\nAll modal verification runs completed successfully!');
  } catch (err) {
    console.error('Puppeteer verification error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
    process.exit(0);
  }
});
