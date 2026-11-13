const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part6_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_tools_setup_completed', 'true');
    localStorage.setItem('beeyou_parental_pin_v1', '1234');
    localStorage.setItem('beeyou_safe_sand_preset', 'river');
    localStorage.setItem('beeyou_safe_sand_screen', 'light');
    localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify([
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
    ]));
  });

  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
  await sleep(1000);

  // 1. Open Toolkit Customizer (with PIN already set)
  console.log('Capturing Toolkit Customizer...');
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Customize'));
    if (btn) btn.click();
  });
  await sleep(400);
  // Enter PIN "1234" if PIN prompt shows
  await page.evaluate(() => {
    const digits = ['1', '2', '3', '4'];
    digits.forEach(d => {
      const b = Array.from(document.querySelectorAll('button')).find(el => el.textContent?.trim() === d);
      if (b) b.click();
    });
  });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_phone_compact_toolkit_customizer.png') });
  console.log('Saved 03_phone_compact_toolkit_customizer.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // 2. Open Pocket Tilt Sand
  console.log('Capturing Pocket Tilt Sand...');
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-tilt-sand"]');
    if (card) card.click();
  });
  await sleep(1500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '11_phone_compact_tilt_sand.png') });
  console.log('Saved 11_phone_compact_tilt_sand.png');

  // Open Sand Menu
  await page.evaluate(() => {
    const menuBtn = document.querySelector('button[aria-label="Sand Menu"]');
    if (menuBtn) menuBtn.click();
  });
  await sleep(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '12_phone_compact_tilt_sand_menu.png') });
  console.log('Saved 12_phone_compact_tilt_sand_menu.png');
  await page.keyboard.press('Escape');
  await sleep(400);
  // Close tilt sand
  await page.evaluate(() => {
    const closeBtn = document.querySelector('button[aria-label="Close"]');
    if (closeBtn) closeBtn.click();
  });
  await sleep(600);

  // 3. Open Fluid Sandbox
  console.log('Capturing Fluid Sandbox...');
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-fluid-sandbox"]');
    if (card) card.click();
  });
  await sleep(1500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '13_phone_compact_fluid_sandbox.png') });
  console.log('Saved 13_phone_compact_fluid_sandbox.png');
  await page.keyboard.press('Escape');
  await sleep(600);

  // 4. Open Noise Meter
  console.log('Capturing Noise Meter...');
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-noise-meter"]');
    if (card) card.click();
  });
  await sleep(1200);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '14_phone_compact_noise_meter.png') });
  console.log('Saved 14_phone_compact_noise_meter.png');
  await page.keyboard.press('Escape');
  await sleep(600);

  // 5. Trigger Sensory Emergency / Safe Mode
  console.log('Capturing Sensory Safe Mode...');
  await page.evaluate(() => {
    const sosBtn = document.querySelector('button[aria-label*="Sensory Safe Mode"]');
    if (sosBtn) sosBtn.click();
  });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '15_phone_compact_sensory_safe_mode.png') });
  console.log('Saved 15_phone_compact_sensory_safe_mode.png');

  // 6. iPhone 16 Pro Landscape for Tilt Sand & Noise Meter
  console.log('Capturing Landscape Tilt Sand & Noise Meter...');
  await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.keyboard.press('Escape');
  await sleep(400);
  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
  await sleep(800);

  // Open Tilt Sand in Landscape
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-tilt-sand"]');
    if (card) card.click();
  });
  await sleep(1500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '22_phone_landscape_tilt_sand.png') });
  console.log('Saved 22_phone_landscape_tilt_sand.png');
  await page.keyboard.press('Escape');
  await sleep(500);

  // Open Noise Meter in Landscape
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="tool-card-noise-meter"]');
    if (card) card.click();
  });
  await sleep(1200);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '23_phone_landscape_noise_meter.png') });
  console.log('Saved 23_phone_landscape_noise_meter.png');

  console.log('Done capturing targeted modal screenshots!');
  await browser.close();
}

run().catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});
