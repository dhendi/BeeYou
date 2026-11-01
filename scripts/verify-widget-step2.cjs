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

const PORT = 5309;

server.listen(PORT, async () => {
  console.log(`Widget Step 2 server running at http://localhost:${PORT}`);
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
    });

    const page = await browser.newPage();

    // 1. Phone Viewport (Galaxy S24: 412x915)
    console.log('\n--- Testing Step 2 on Galaxy S24 (Phone) ---');
    await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2 });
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

    // Open Widget Studio
    console.log('  -> Opening Widget Studio...');
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open Widget Studio"]');
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Screenshot 1: Phone Default View (Slot 1 AAC Customizer Active)
    console.log('  -> Capturing step2_phone_slot1_aac_customizer.png...');
    await page.screenshot({ path: path.join(artifactDir, 'step2_phone_slot1_aac_customizer.png') });

    // Scroll down to show the AAC tile drawer
    await page.evaluate(() => {
      const modalScroll = document.querySelector('[role="dialog"] .overflow-y-auto');
      if (modalScroll) modalScroll.scrollTop = 500;
    });
    await new Promise(r => setTimeout(r, 400));
    console.log('  -> Capturing step2_drawer_aac_words.png...');
    await page.screenshot({ path: path.join(artifactDir, 'step2_drawer_aac_words.png') });

    // Click 'Snack' to replace Tile 1 in Quick AAC
    console.log('  -> Replacing Tile 1 with "Snack"...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const snackBtn = buttons.find(b => b.textContent && b.textContent.includes('Snack'));
      if (snackBtn) snackBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Scroll back to top to show preview updated
    await page.evaluate(() => {
      const preview = document.querySelector('#widget-studio-title');
      if (preview) preview.scrollIntoView({ behavior: 'instant' });
    });
    await new Promise(r => setTimeout(r, 300));
    console.log('  -> Capturing step2_phone_aac_tile_swapped_snack.png...');
    await page.screenshot({ path: path.join(artifactDir, 'step2_phone_aac_tile_swapped_snack.png') });

    // Switch to Slot 2 (Next Routine)
    console.log('  -> Switching to Slot 2 (Next Routine)...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const slot2Btn = buttons.find(b => b.textContent && b.textContent.includes('Slot 2'));
      if (slot2Btn) slot2Btn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Scroll to routine customizer
    await page.evaluate(() => {
      const modalScroll = document.querySelector('[role="dialog"] .overflow-y-auto');
      if (modalScroll) modalScroll.scrollTop = 500;
    });
    await new Promise(r => setTimeout(r, 400));
    console.log('  -> Capturing step2_drawer_routine_options.png...');
    await page.screenshot({ path: path.join(artifactDir, 'step2_drawer_routine_options.png') });

    // Switch to Theme Palette Tab
    console.log('  -> Switching to Theme Palette tab...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const themeTabBtn = buttons.find(b => b.textContent && b.textContent.includes('Theme Palette'));
      if (themeTabBtn) themeTabBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.evaluate(() => {
      const modalScroll = document.querySelector('[role="dialog"] .overflow-y-auto');
      if (modalScroll) modalScroll.scrollTop = 500;
    });
    await new Promise(r => setTimeout(r, 400));
    console.log('  -> Capturing step2_drawer_theme_palettes.png...');
    await page.screenshot({ path: path.join(artifactDir, 'step2_drawer_theme_palettes.png') });

    // Click 'Turtle Calm' theme
    console.log('  -> Selecting Turtle Calm theme...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const turtleBtn = buttons.find(b => b.textContent && b.textContent.includes('Turtle Calm'));
      if (turtleBtn) turtleBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Screenshot 4: Phone View with Turtle Calm Theme Applied
    console.log('  -> Capturing step2_phone_theme_turtle_calm.png...');
    await page.screenshot({ path: path.join(artifactDir, 'step2_phone_theme_turtle_calm.png') });

    // 2. Tablet Viewport (Galaxy Tab S9: 1280x800)
    console.log('\n--- Testing Step 2 on Galaxy Tab S9 (Tablet) ---');
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1.5 });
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

    // Open Widget Studio
    console.log('  -> Opening Widget Studio on Tablet...');
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open Widget Studio"]');
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Switch to Tablet XL footprint
    console.log('  -> Selecting Tablet XL footprint...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const xlBtn = buttons.find(b => b.textContent && b.textContent.includes('Tablet XL'));
      if (xlBtn) xlBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // Screenshot 5: Tablet XL with Step 2 Deep Customizer
    console.log('  -> Capturing step2_tablet_xl_customizer.png...');
    await page.screenshot({ path: path.join(artifactDir, 'step2_tablet_xl_customizer.png') });

    console.log('\nStep 2 Verification completed successfully!');
  } catch (err) {
    console.error('Audit failed with error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
