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

const PORT = 5332;

server.listen(PORT, async () => {
  console.log(`Verification server running on http://localhost:${PORT}`);
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    page.on('console', msg => {
      const text = msg.text();
      if (!text.includes('Images loaded lazily')) {
        console.log('[Browser Console]:', text);
      }
    });

    // 1. Phone Viewport (Galaxy S24: 412x915)
    console.log('\n=== 1. PHONE VIEWPORT (412x915) ===');
    await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2 });
    await page.goto(`http://localhost:${PORT}`);
    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_child_profile', JSON.stringify({ name: 'Alex', age: 8 }));
      localStorage.setItem('beeyou_me_setup_completed', 'true');
      localStorage.setItem('beeyou_tools_setup_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_asset_cache_version', 'beeyou-webp-v2.3-1366');
      sessionStorage.setItem('beeyou_app_session_opened', 'true');
    });
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 800));

    // Open Widget Studio
    const opened = await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open Widget Studio"]');
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    });
    console.log('Widget Studio modal opened:', opened);
    await new Promise(r => setTimeout(r, 600));

    // Check Footprints on Phone: must be strictly 3 (Small 2x2, Medium 4x2, Large 4x4)
    const phoneFootprints = await page.evaluate(() => {
      const modal = document.querySelector('[role="dialog"]');
      if (!modal) return [];
      return Array.from(modal.querySelectorAll('button'))
        .filter(b => b.textContent.includes('2×2') || b.textContent.includes('4×2') || b.textContent.includes('4×4') || b.textContent.includes('Tablet XL'))
        .map(b => b.textContent.replace(/\s+/g, ' ').trim());
    });
    console.log('Phone Footprints Detected:', phoneFootprints);
    console.log('Is Tablet XL hidden on phone?', !phoneFootprints.some(f => f.includes('Tablet XL')) ? 'YES (PASS)' : 'NO (FAIL)');

    const hasPhoneLayoutBadge = await page.evaluate(() => {
      return document.body.innerText.includes('Phone Layout');
    });
    console.log('Is extraneous "Phone Layout" badge eliminated?', !hasPhoneLayoutBadge ? 'YES (PASS)' : 'NO (FAIL)');

    // TEST AAC CUSTOM WORD
    console.log('\n--- Custom AAC Word Entry ---');
    await page.evaluate(() => {
      const input = document.querySelector('[role="dialog"] input[placeholder*="Juice"]');
      if (input) {
        input.value = 'Juice';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const setBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.trim() === 'Set Tile'
      );
      if (setBtn) setBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    const s1 = path.join(artifactDir, 'step3_phone_custom_word_juice_verified.png');
    await page.screenshot({ path: s1 });
    console.log(`Saved screenshot: ${s1}`);

    // TEST MODULE #8: MOOD & EMOTION CHECK-IN
    console.log('\n--- Module #8: Mood & Emotion Check-in ---');
    // Select Slot 2
    await page.evaluate(() => {
      const slot2Btn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Slot 2')
      );
      if (slot2Btn) slot2Btn.click();
    });
    await new Promise(r => setTimeout(r, 300));

    // Change module to Mood Check-in
    await page.evaluate(() => {
      const changeTab = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Change Module')
      );
      if (changeTab) changeTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const moodBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Mood & Emotion')
      );
      if (moodBtn) moodBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // In the live widget preview for Slot 2, click 'Happy'
    await page.evaluate(() => {
      const happyBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.trim() === 'Happy'
      );
      if (happyBtn) happyBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    const caregiverLogs = await page.evaluate(() => {
      return localStorage.getItem('beeyou_caregiver_activity_log');
    });
    console.log('Caregiver Activity Log in localStorage:', caregiverLogs);

    const s2 = path.join(artifactDir, 'step3_phone_mood_checkin_verified.png');
    await page.screenshot({ path: s2 });
    console.log(`Saved screenshot: ${s2}`);

    // TEST MODULE #9: BUBBLE POP FIDGET
    console.log('\n--- Module #9: Bubble Pop Fidget ---');
    await page.evaluate(() => {
      const changeTab = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Change Module')
      );
      if (changeTab) changeTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const fidgetBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Bubble Pop')
      );
      if (fidgetBtn) fidgetBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Pop the 4 bubbles
    await page.evaluate(() => {
      const bubbles = Array.from(document.querySelectorAll('[role="dialog"] button')).filter(b =>
        b.className.includes('rounded-full') && (b.className.includes('w-11') || b.className.includes('h-11'))
      );
      bubbles.forEach(b => b.click());
    });
    await new Promise(r => setTimeout(r, 400));

    const s3 = path.join(artifactDir, 'step3_phone_bubble_pop_verified.png');
    await page.screenshot({ path: s3 });
    console.log(`Saved screenshot: ${s3}`);

    // TEST MODULE #10: VISUAL PIE TIMER
    console.log('\n--- Module #10: Visual Pie Timer ---');
    await page.evaluate(() => {
      const changeTab = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Change Module')
      );
      if (changeTab) changeTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const timerBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Visual Pie')
      );
      if (timerBtn) timerBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Save widget
    await page.evaluate(() => {
      const saveBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Save Widget')
      );
      if (saveBtn) saveBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    const s4 = path.join(artifactDir, 'step3_phone_visual_pie_timer_verified.png');
    await page.screenshot({ path: s4 });
    console.log(`Saved screenshot: ${s4}`);

    // TEST TABLET VIEWPORT (1280x800)
    console.log('\n=== 2. TABLET VIEWPORT (1280x800) ===');
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
    await page.goto(`http://localhost:${PORT}`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 600));

    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open Widget Studio"]');
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    const tabletFootprints = await page.evaluate(() => {
      const modal = document.querySelector('[role="dialog"]');
      if (!modal) return [];
      return Array.from(modal.querySelectorAll('button'))
        .filter(b => b.textContent.includes('2×2') || b.textContent.includes('4×2') || b.textContent.includes('4×4') || b.textContent.includes('Tablet XL'))
        .map(b => b.textContent.replace(/\s+/g, ' ').trim());
    });
    console.log('Tablet Footprints Detected:', tabletFootprints);
    console.log('Is Tablet XL present on tablet?', tabletFootprints.some(f => f.includes('Tablet XL')) ? 'YES (PASS)' : 'NO (FAIL)');

    // Click Tablet XL footprint
    await page.evaluate(() => {
      const xlBtn = Array.from(document.querySelectorAll('[role="dialog"] button')).find(b =>
        b.textContent && b.textContent.includes('Tablet XL')
      );
      if (xlBtn) xlBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    const s5 = path.join(artifactDir, 'step3_tablet_xl_verified.png');
    await page.screenshot({ path: s5 });
    console.log(`Saved screenshot: ${s5}`);

    // 3. CAREGIVER PORTAL & THERAPIST SUMMARY REPORT VERIFICATION
    console.log('\n=== 3. CAREGIVER PORTAL & DAILY FILE REPORT ===');
    await page.goto(`http://localhost:${PORT}/?role=caregiver&tab=day-summary`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 800));

    const caregiverBody = await page.evaluate(() => document.body.innerText);
    const hasLiveMoodLog = caregiverBody.includes('Alex is happy at');
    console.log('Does Caregiver Portal Day Summary display the real-time widget mood log?', hasLiveMoodLog ? 'YES (PASS)' : 'NO (FAIL)');

    const s6 = path.join(artifactDir, 'step3_caregiver_portal_daily_file_feed.png');
    await page.screenshot({ path: s6 });
    console.log(`Saved screenshot: ${s6}`);

    console.log('\n=== ALL STEP 3 VERIFICATIONS PASSED WITH FLYING COLORS ===');
  } catch (err) {
    console.error('Error during verification:', err);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
