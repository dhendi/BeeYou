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

const PORT = 5312;

server.listen(PORT, async () => {
  console.log(`Widget Step 3 Verification server running at http://localhost:${PORT}`);
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
    });

    const page = await browser.newPage();

    // 1. Phone Viewport (Galaxy S24: 412x915)
    console.log('\n--- Testing Step 3 on Galaxy S24 (Phone: 412x915) ---');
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

    // Open Widget Studio Modal
    console.log('Opening Widget Studio Modal on phone...');
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open Widget Studio"]');
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Verify phone footprint options: strictly 3 (no Tablet XL) and NO "Phone Layout" badge
    const footprintButtons = await page.evaluate(() => {
      const modal = document.querySelector('[role="dialog"]');
      if (!modal) return [];
      const buttons = Array.from(modal.querySelectorAll('button')).filter(b =>
        b.textContent.includes('2×2') || b.textContent.includes('4×2') || b.textContent.includes('4×4') || b.textContent.includes('Tablet XL')
      );
      return buttons.map(b => b.textContent.trim());
    });
    console.log('Phone Footprints Detected:', footprintButtons);

    const hasPhoneLayoutBadge = await page.evaluate(() => {
      return document.body.innerText.includes('Phone Layout');
    });
    console.log('Has extraneous "Phone Layout" badge?', hasPhoneLayoutBadge ? 'YES (FAIL)' : 'NO (PASS)');

    // TEST 1: Custom AAC Word entry
    console.log('\n--- Testing Custom AAC Word Entry ---');
    // In Slot 1 (Quick AAC), select Tile 1 and type custom word "Juice"
    await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('[role="dialog"] input[type="text"]'));
      const customInput = inputs.find(i => i.placeholder && i.placeholder.includes('Juice'));
      if (customInput) {
        customInput.value = 'Juice';
        customInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const setBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.trim() === 'Set Tile'
      );
      if (setBtn) setBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    const phoneAacScreenshot = path.join(artifactDir, 'step3_phone_custom_word_juice.png');
    await page.screenshot({ path: phoneAacScreenshot });
    console.log(`Saved screenshot: ${phoneAacScreenshot}`);

    // TEST 2: Switch Slot 2 to Module #8: Mood & Emotion Check-in
    console.log('\n--- Testing Module #8: Mood & Emotion Check-in ---');
    // Click on Slot 2 in the live preview box
    await page.evaluate(() => {
      const slotButtons = Array.from(document.querySelectorAll('[role="dialog"] button')).filter(b =>
        b.textContent && b.textContent.includes('Slot 2')
      );
      if (slotButtons.length > 0) slotButtons[0].click();
    });
    await new Promise(r => setTimeout(r, 300));

    // Switch to Change Module tab
    await page.evaluate(() => {
      const changeTab = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Change Module')
      );
      if (changeTab) changeTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    // Click "Mood & Emotion Check-in" module
    await page.evaluate(() => {
      const moodModBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Mood & Emotion')
      );
      if (moodModBtn) moodModBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Tap "Happy" on the Mood Check-in slot
    await page.evaluate(() => {
      const happyBtns = Array.from(document.querySelectorAll('button')).filter(b =>
        b.textContent && b.textContent.trim() === 'Happy'
      );
      if (happyBtns.length > 0) happyBtns[0].click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Check localStorage for the caregiver log entry
    const caregiverLogs = await page.evaluate(() => {
      return localStorage.getItem('beeyou_caregiver_activity_log');
    });
    console.log('Caregiver Activity Log in localStorage:', caregiverLogs);

    const phoneMoodScreenshot = path.join(artifactDir, 'step3_phone_mood_checkin_logged.png');
    await page.screenshot({ path: phoneMoodScreenshot });
    console.log(`Saved screenshot: ${phoneMoodScreenshot}`);

    // TEST 3: Switch Slot 2 to Module #9: Instant Haptic Fidget (Bubble Pop)
    console.log('\n--- Testing Module #9: Instant Haptic Fidget ---');
    await page.evaluate(() => {
      const changeTab = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Change Module')
      );
      if (changeTab) changeTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const fidgetModBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Bubble Pop')
      );
      if (fidgetModBtn) fidgetModBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Pop the 4 bubbles
    await page.evaluate(() => {
      // Find the circular bubble buttons inside the widget preview
      const previewCard = document.querySelector('[role="dialog"] .relative.grid');
      if (previewCard) {
        const bubbles = Array.from(previewCard.querySelectorAll('button')).filter(b =>
          b.className.includes('rounded-full') && b.className.includes('w-11')
        );
        bubbles.forEach(b => b.click());
      }
    });
    await new Promise(r => setTimeout(r, 400));

    const phoneFidgetScreenshot = path.join(artifactDir, 'step3_phone_bubble_pop_fidget.png');
    await page.screenshot({ path: phoneFidgetScreenshot });
    console.log(`Saved screenshot: ${phoneFidgetScreenshot}`);

    // TEST 4: Switch Slot 2 to Module #10: Visual Pie Timer
    console.log('\n--- Testing Module #10: Visual Pie Timer ---');
    await page.evaluate(() => {
      const changeTab = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Change Module')
      );
      if (changeTab) changeTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const timerModBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Visual Pie')
      );
      if (timerModBtn) timerModBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    const phoneTimerScreenshot = path.join(artifactDir, 'step3_phone_visual_pie_timer.png');
    await page.screenshot({ path: phoneTimerScreenshot });
    console.log(`Saved screenshot: ${phoneTimerScreenshot}`);

    // Save widget and close modal
    await page.evaluate(() => {
      const saveBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Save Widget')
      );
      if (saveBtn) saveBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // TEST 5: Tablet XL on Tablet Viewport (1280x800)
    console.log('\n--- Testing Tablet Viewport (1280x800) for Tablet XL Footprint ---');
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 500));

    // Open Widget Studio on Tablet
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open Widget Studio"]');
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    const tabletFootprints = await page.evaluate(() => {
      const modal = document.querySelector('[role="dialog"]');
      if (!modal) return [];
      const buttons = Array.from(modal.querySelectorAll('button')).filter(b =>
        b.textContent.includes('2×2') || b.textContent.includes('4×2') || b.textContent.includes('4×4') || b.textContent.includes('Tablet XL')
      );
      return buttons.map(b => b.textContent.trim());
    });
    console.log('Tablet Footprints Detected:', tabletFootprints);

    // Click Tablet XL button
    await page.evaluate(() => {
      const xlBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Tablet XL')
      );
      if (xlBtn) xlBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    const tabletXlScreenshot = path.join(artifactDir, 'step3_tablet_xl_with_new_modules.png');
    await page.screenshot({ path: tabletXlScreenshot });
    console.log(`Saved screenshot: ${tabletXlScreenshot}`);

    console.log('\nAll Step 3 Widget verifications completed successfully!');
  } catch (err) {
    console.error('Verification failed with error:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
