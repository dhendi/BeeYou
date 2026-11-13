const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part6_evidence';
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ALL_CARDS = [
  { id: 'fidgets', enabled: true },
  { id: 'calm-paint', enabled: true },
  { id: 'breathing', enabled: true },
  { id: 'pie-timer', enabled: true },
  { id: 'noise-meter', enabled: true },
  { id: 'fluid-sandbox', enabled: true },
  { id: 'tilt-sand', enabled: true },
  { id: 'grounding', enabled: true },
  { id: 'ambient-sounds', enabled: true },
  { id: 'decision-wheel', enabled: true },
];

async function setupPage(page, storageOverrides = {}) {
  await page.evaluateOnNewDocument((overrides, cards) => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_tools_setup_completed', 'true');
    localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify(cards));
    localStorage.setItem('beeyou_safe_sand_preset', 'river');
    localStorage.setItem('beeyou_safe_sand_screen', 'light');

    if (overrides) {
      for (const [k, v] of Object.entries(overrides)) {
        if (v === null) {
          localStorage.removeItem(k);
        } else {
          localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
        }
      }
    }
  }, storageOverrides, ALL_CARDS);
}

async function run() {
  console.log('Launching browser for Part 6 Sensory Toolkit & Fidget Suite audit...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security', '--use-gl=angle', '--use-angle=swiftshader'],
  });

  try {
    const page = await browser.newPage();

    // 1. COMPACT PHONE (360x780)
    console.log('\n--- 1. Compact Phone (360x780) ---');
    await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await setupPage(page);
    await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
    await sleep(800);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_phone_compact_tools_hub.png') });
    console.log('Saved 01_phone_compact_tools_hub.png');

    // Empty state
    await page.evaluate(() => {
      localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify([]));
      localStorage.setItem('beeyou_toolkit_customized', 'false');
    });
    await page.reload({ waitUntil: 'networkidle2' });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_phone_compact_tools_empty.png') });
    console.log('Saved 02_phone_compact_tools_empty.png');

    // Restore cards & open Customizer Modal
    await page.evaluate((cards) => {
      localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify(cards));
      localStorage.setItem('beeyou_toolkit_customized', 'true');
    }, ALL_CARDS);
    await page.reload({ waitUntil: 'networkidle2' });
    await sleep(600);
    await page.evaluate(() => {
      // Click customize button
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Customize'));
      if (btn) btn.click();
    });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_phone_compact_toolkit_customizer.png') });
    console.log('Saved 03_phone_compact_toolkit_customizer.png');

    // Close customizer and open Digital Fidget Modal (Pop-It)
    await page.keyboard.press('Escape');
    await sleep(400);
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-fidgets"]');
      if (card) card.click();
    });
    await sleep(800);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '04_phone_compact_fidget_popit.png') });
    console.log('Saved 04_phone_compact_fidget_popit.png');

    // Switch to Bubble Wrap
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label') === 'Bubble Wrap' || (b.textContent && b.textContent.includes('Bubble Wrap')));
      if (btn) btn.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '05_phone_compact_fidget_bubblewrap.png') });
    console.log('Saved 05_phone_compact_fidget_bubblewrap.png');

    // Switch to Mechanical Clicker (Macro Pad)
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label') === 'Macro Pad' || (b.textContent && b.textContent.includes('Macro Pad')));
      if (btn) btn.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '06_phone_compact_fidget_clicker.png') });
    console.log('Saved 06_phone_compact_fidget_clicker.png');

    // Switch to Physics Spinner
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label') === 'Spinner' || (b.textContent && b.textContent.includes('Spinner')));
      if (btn) btn.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '07_phone_compact_fidget_spinner.png') });
    console.log('Saved 07_phone_compact_fidget_spinner.png');

    // Switch to Switches / Toggles
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label') === 'Switches' || (b.textContent && b.textContent.includes('Switches')));
      if (btn) btn.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '08_phone_compact_fidget_toggles.png') });
    console.log('Saved 08_phone_compact_fidget_toggles.png');

    // Switch to Calming Starlight
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label') === 'Starlight' || (b.textContent && b.textContent.includes('Starlight')));
      if (btn) btn.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '09_phone_compact_fidget_starlight.png') });
    console.log('Saved 09_phone_compact_fidget_starlight.png');

    // Switch to Worry Stone / Cube
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label') === 'Worry Stone' || (b.textContent && b.textContent.includes('Worry Stone')));
      if (btn) btn.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '10_phone_compact_fidget_cube.png') });
    console.log('Saved 10_phone_compact_fidget_cube.png');

    // Exit fidget room
    await page.evaluate(() => {
      const exitBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Exit'));
      if (exitBtn) exitBtn.click();
    });
    await sleep(500);

    // Open Pocket Tilt Sand
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-tilt-sand"]');
      if (card) card.click();
    });
    await sleep(1000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '11_phone_compact_tilt_sand.png') });
    console.log('Saved 11_phone_compact_tilt_sand.png');

    // Open Tilt Sand Menu
    await page.evaluate(() => {
      const menuBtn = document.querySelector('button[aria-label="Sand Menu"]');
      if (menuBtn) menuBtn.click();
    });
    await sleep(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '12_phone_compact_tilt_sand_menu.png') });
    console.log('Saved 12_phone_compact_tilt_sand_menu.png');

    // Close Tilt Sand
    await page.keyboard.press('Escape');
    await sleep(300);
    await page.keyboard.press('Escape');
    await sleep(500);

    // Open Fluid Sandbox
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-fluid-sandbox"]');
      if (card) card.click();
    });
    await sleep(1000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '13_phone_compact_fluid_sandbox.png') });
    console.log('Saved 13_phone_compact_fluid_sandbox.png');

    // Close Fluid Sandbox
    await page.keyboard.press('Escape');
    await sleep(500);

    // Open Noise Meter
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-noise-meter"]');
      if (card) card.click();
    });
    await sleep(800);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '14_phone_compact_noise_meter.png') });
    console.log('Saved 14_phone_compact_noise_meter.png');

    // Close Noise Meter
    await page.keyboard.press('Escape');
    await sleep(500);

    // Trigger Sensory Safe Mode Overlay
    await page.evaluate(() => {
      // Find emergency button if present, or trigger directly
      const sosBtn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label')?.includes('Sensory Safe Mode'));
      if (sosBtn) {
        sosBtn.click();
      } else {
        // Find safe mode through window/context
        window.dispatchEvent(new CustomEvent('beeyou_activate_safe_mode'));
      }
    });
    await sleep(800);
    // If not open via event, trigger through React context
    const hasSafeMode = await page.$('[data-testid="emergency-aac-grid"]') !== null;
    if (!hasSafeMode) {
      await page.evaluate(() => {
        // Activate via localStorage and reload
        localStorage.setItem('beeyou_emergency_mode', JSON.stringify({ isActive: true, preferredSoundscape: 'stream', preferredSoundscapeVolume: 0.65 }));
      });
      await page.reload({ waitUntil: 'networkidle2' });
      await sleep(600);
    }
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '15_phone_compact_sensory_safe_mode.png') });
    console.log('Saved 15_phone_compact_sensory_safe_mode.png');

    // Reset safe mode
    await page.evaluate(() => {
      localStorage.removeItem('beeyou_emergency_mode');
    });

    // 2. IPHONE 16 PRO (393x852)
    console.log('\n--- 2. iPhone 16 Pro (393x852) ---');
    await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '16_phone_portrait_tools_hub.png') });
    console.log('Saved 16_phone_portrait_tools_hub.png');

    // Pop-It with Unicorn palette
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-fidgets"]');
      if (card) card.click();
    });
    await sleep(700);
    await page.evaluate(() => {
      // Click unicorn palette button
      const btns = Array.from(document.querySelectorAll('button[aria-label="Unicorn Candy"]'));
      if (btns[0]) btns[0].click();
    });
    await sleep(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '17_phone_portrait_fidget_popit_unicorn.png') });
    console.log('Saved 17_phone_portrait_fidget_popit_unicorn.png');

    // Exit fidget & open Noise Meter
    await page.keyboard.press('Escape');
    await sleep(400);
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-noise-meter"]');
      if (card) card.click();
    });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '18_phone_portrait_noise_meter_listening.png') });
    console.log('Saved 18_phone_portrait_noise_meter_listening.png');
    await page.keyboard.press('Escape');
    await sleep(400);

    // 3. PHONE LANDSCAPE (852x393)
    console.log('\n--- 3. Phone Landscape (852x393) ---');
    await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '19_phone_landscape_tools_hub.png') });
    console.log('Saved 19_phone_landscape_tools_hub.png');

    // Pop-It in landscape
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-fidgets"]');
      if (card) card.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '20_phone_landscape_fidget_popit.png') });
    console.log('Saved 20_phone_landscape_fidget_popit.png');

    // Spinner in landscape
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label') === 'Spinner' || (b.textContent && b.textContent.includes('Spinner')));
      if (btn) btn.click();
    });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '21_phone_landscape_fidget_spinner.png') });
    console.log('Saved 21_phone_landscape_fidget_spinner.png');

    // Exit fidget and open Tilt Sand in landscape
    await page.keyboard.press('Escape');
    await sleep(400);
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-tilt-sand"]');
      if (card) card.click();
    });
    await sleep(800);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '22_phone_landscape_tilt_sand.png') });
    console.log('Saved 22_phone_landscape_tilt_sand.png');

    // Exit Tilt Sand and open Noise Meter in landscape
    await page.keyboard.press('Escape');
    await sleep(400);
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-noise-meter"]');
      if (card) card.click();
    });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '23_phone_landscape_noise_meter.png') });
    console.log('Saved 23_phone_landscape_noise_meter.png');
    await page.keyboard.press('Escape');
    await sleep(400);

    // 4. IPAD PORTRAIT (820x1180)
    console.log('\n--- 4. iPad Portrait (820x1180) ---');
    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 2, isMobile: false, hasTouch: true });
    await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '24_ipad_portrait_tools_hub.png') });
    console.log('Saved 24_ipad_portrait_tools_hub.png');

    // Pop-It on tablet
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-fidgets"]');
      if (card) card.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '25_ipad_portrait_fidget_popit.png') });
    console.log('Saved 25_ipad_portrait_fidget_popit.png');
    await page.keyboard.press('Escape');
    await sleep(400);

    // 5. IPAD LANDSCAPE (1180x820)
    console.log('\n--- 5. iPad Landscape (1180x820) ---');
    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isMobile: false, hasTouch: true });
    await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '26_ipad_landscape_tools_hub.png') });
    console.log('Saved 26_ipad_landscape_tools_hub.png');

    // Fidget on iPad landscape
    await page.evaluate(() => {
      const card = document.querySelector('[data-testid="tool-card-fidgets"]');
      if (card) card.click();
    });
    await sleep(700);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '27_ipad_landscape_fidget_dock.png') });
    console.log('Saved 27_ipad_landscape_fidget_dock.png');

    console.log('\nSuccessfully captured all Part 6 audit screenshots!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
