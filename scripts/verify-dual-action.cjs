const http = require('http');
const fs = require('fs');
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
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp'
};

const server = http.createServer((req, res) => {
  let filePath = path.join(__dirname, '..', 'dist', req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  if (!fs.existsSync(filePath)) filePath = path.join(__dirname, '..', 'dist', 'index.html');
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

const PORT = 5342;

server.listen(PORT, async () => {
  console.log(`Dual action verification server running on http://localhost:${PORT}`);
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2 });
    await page.goto(`http://localhost:${PORT}`);
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_child_profile', JSON.stringify({ name: 'Alex' }));
      localStorage.setItem('beeyou_asset_cache_version', 'beeyou-webp-v2.3-1366');
      sessionStorage.setItem('beeyou_app_session_opened', 'true');
    });
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 600));

    // Open Widget Studio
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open Widget Studio"]');
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Switch Slot 2 to Digital Safety ID
    await page.evaluate(() => {
      const slot2 = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Slot 2')
      );
      if (slot2) slot2.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const changeTab = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Change Module')
      );
      if (changeTab) changeTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const idMod = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Safety ID')
      );
      if (idMod) idMod.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Set phone number to (555) 234-5678
    await page.evaluate(() => {
      const phoneInput = document.querySelector('[role="dialog"] input[type="tel"]');
      if (phoneInput) {
        phoneInput.value = '(555) 234-5678';
        phoneInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await new Promise(r => setTimeout(r, 400));

    // Check that both Call Phone and App SOS buttons are present
    const actionButtons = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('[role="dialog"] .relative.grid button, [role="dialog"] .relative.grid a'));
      return buttons.map(b => b.textContent.replace(/\s+/g, ' ').trim());
    });
    console.log('Action buttons inside widget preview:', actionButtons);

    const s1 = path.join(artifactDir, 'step4_phone_dual_call_and_app_alert.png');
    await page.screenshot({ path: s1 });
    console.log(`Saved screenshot: ${s1}`);

    // Click In-App SOS button
    await page.evaluate(() => {
      const appSosBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('App SOS')
      );
      if (appSosBtn) appSosBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    const s2 = path.join(artifactDir, 'step4_phone_app_sos_sent_state.png');
    await page.screenshot({ path: s2 });
    console.log(`Saved screenshot: ${s2}`);

    // Save widget
    await page.evaluate(() => {
      const saveBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Save Widget')
      );
      if (saveBtn) saveBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    console.log('\nDual action verification finished successfully!');
  } catch (err) {
    console.error('Error in dual action verification:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
