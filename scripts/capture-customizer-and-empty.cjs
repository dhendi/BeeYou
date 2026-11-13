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
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_tools_setup_completed', 'true');
    localStorage.setItem('beeyou_parental_pin_v1', '1234');
  });

  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
  await sleep(600);

  // Click Customize button
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Customize'));
    if (btn) btn.click();
  });
  await sleep(400);

  // Enter PIN: '1', '2', '3', '4'
  for (const digit of ['1', '2', '3', '4']) {
    await page.evaluate((d) => {
      const b = Array.from(document.querySelectorAll('button')).find(el => el.textContent?.trim() === d);
      if (b) b.click();
    }, digit);
    await sleep(150);
  }

  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_phone_compact_toolkit_customizer.png') });
  console.log('Saved unlocked 03_phone_compact_toolkit_customizer.png');

  // Also test empty state screenshot
  await page.keyboard.press('Escape');
  await sleep(300);
  await page.evaluate(() => {
    // Reset cards to empty
    localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify([
      { id: 'fidgets', enabled: false },
      { id: 'calm-paint', enabled: false },
      { id: 'breathing', enabled: false },
      { id: 'pie-timer', enabled: false },
      { id: 'noise-meter', enabled: false },
      { id: 'fluid-sandbox', enabled: false },
      { id: 'tilt-sand', enabled: false },
      { id: 'grounding', enabled: false },
      { id: 'ambient-sounds', enabled: false },
      { id: 'decision-wheel', enabled: false },
    ]));
  });
  await page.goto('http://127.0.0.1:3000/?view=tools', { waitUntil: 'networkidle2' });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_phone_compact_tools_empty.png') });
  console.log('Saved true 02_phone_compact_tools_empty.png');

  await browser.close();
}

run().catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});
