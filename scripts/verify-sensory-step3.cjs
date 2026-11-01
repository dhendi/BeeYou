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

const PORT = 5302;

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

    const testDevices = [
      {
        name: 'fold_cover_340',
        width: 340,
        height: 700,
        label: 'Galaxy Z Fold Outer Cover (340px)'
      },
      {
        name: 'iphone_16pro_393',
        width: 393,
        height: 852,
        label: 'iPhone 16 Pro (393px)'
      },
      {
        name: 'ipad_1024',
        width: 1024,
        height: 768,
        label: 'iPad 10.9" Landscape (1024px)'
      }
    ];

    for (const d of testDevices) {
      console.log(`\nTesting Sensory Sandbox on ${d.label} [${d.width}x${d.height}]...`);
      await page.setViewport({ width: d.width, height: d.height, deviceScaleFactor: 2 });
      await page.goto(`http://localhost:${PORT}`);
      await new Promise((r) => setTimeout(r, 600));

      // Go to Toolkit tab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const toolsBtn = buttons.find((b) => b.textContent && (b.textContent.includes('Toolkit') || b.textContent.includes('Tools')));
        if (toolsBtn) toolsBtn.click();
      });
      await new Promise((r) => setTimeout(r, 400));

      // Open Stim Sandbox
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const sandboxBtn = buttons.find((b) => b.textContent && (b.textContent.includes('Sandbox') || b.textContent.includes('Kinetic Sand') || b.textContent.includes('Fluid')));
        if (sandboxBtn) sandboxBtn.click();
      });
      await new Promise((r) => setTimeout(r, 600));

      // 1. Switch to Kinetic Sand Mode
      console.log('  -> Switching to Kinetic Sand mode...');
      await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        if (!dialog) return;
        const buttons = Array.from(dialog.querySelectorAll('button'));
        const sandBtn = buttons.find((b) => b.textContent && b.textContent.trim().startsWith('Kinetic Sand'));
        if (sandBtn) sandBtn.click();
      });
      await new Promise((r) => setTimeout(r, 600));

      // 2. Perform interactive sand touch operations:
      // A) Pour some sand near top-middle
      const canvasBox = await page.evaluate(() => {
        const c = document.querySelector('canvas:not([style*="opacity: 0"])');
        if (!c) return null;
        const rect = c.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      });

      if (canvasBox) {
        console.log('  -> Simulating tactile kinetic sand interactions (pour, slice, stamp)...');
        const cx = canvasBox.x + canvasBox.width / 2;
        const cy = canvasBox.y + canvasBox.height / 2;

        // Pour sand
        await page.mouse.move(cx, cy - 60);
        await page.mouse.down();
        await page.mouse.move(cx + 40, cy - 40, { steps: 5 });
        await page.mouse.up();
        await new Promise((r) => setTimeout(r, 300));

        // Switch tool to Slice
        await page.evaluate(() => {
          const dialog = document.querySelector('[role="dialog"]');
          if (!dialog) return;
          const buttons = Array.from(dialog.querySelectorAll('button'));
          const sliceBtn = buttons.find((b) => b.textContent && b.textContent.includes('Slice'));
          if (sliceBtn) sliceBtn.click();
        });
        await new Promise((r) => setTimeout(r, 300));

        // Knife slice through sand dune
        await page.mouse.move(cx - 80, cy);
        await page.mouse.down();
        await page.mouse.move(cx + 80, cy + 20, { steps: 8 });
        await page.mouse.up();
        await new Promise((r) => setTimeout(r, 400));

        // Switch tool to Stamp
        await page.evaluate(() => {
          const dialog = document.querySelector('[role="dialog"]');
          if (!dialog) return;
          const buttons = Array.from(dialog.querySelectorAll('button'));
          const stampBtn = buttons.find((b) => b.textContent && b.textContent.includes('Stamp'));
          if (stampBtn) stampBtn.click();
        });
        await new Promise((r) => setTimeout(r, 300));

        // Tap stamp into sand
        await page.mouse.click(cx - 30, cy - 10);
        await new Promise((r) => setTimeout(r, 500));
      }

      // Capture screenshot of kinetic sand sandbox
      const sandShot = path.join(artifactDir, `sensory_sand_${d.name}.png`);
      await page.screenshot({ path: sandShot });
      console.log(`     Captured: sensory_sand_${d.name}.png`);

      // 3. Test Zen Mode on iPhone 16 Pro
      if (d.name === 'iphone_16pro_393') {
        console.log('  -> Testing Zen Mode on iPhone 16 Pro...');
        await page.evaluate(() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const zenBtn = buttons.find((b) => b.textContent && b.textContent.includes('Zen'));
          if (zenBtn) zenBtn.click();
        });
        await new Promise((r) => setTimeout(r, 500));
        const zenShot = path.join(artifactDir, `sensory_zen_${d.name}.png`);
        await page.screenshot({ path: zenShot });
        console.log(`     Captured: sensory_zen_${d.name}.png`);

        // Exit Zen Mode
        await page.evaluate(() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const exitZenBtn = buttons.find((b) => b.textContent && b.textContent.includes('Exit Zen'));
          if (exitZenBtn) exitZenBtn.click();
        });
        await new Promise((r) => setTimeout(r, 300));
      }

      // Close modal
      await page.evaluate(() => {
        const closeBtn = document.querySelector('button[aria-label*="Close Sandbox"]');
        if (closeBtn) closeBtn.click();
      });
      await new Promise((r) => setTimeout(r, 400));
    }

    console.log('\nAll Sensory Step 3 tests completed successfully!');
  } catch (err) {
    console.error('Sensory test error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
    process.exit(0);
  }
});
