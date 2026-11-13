const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part9_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const viewports = [
    { name: 'phone_compact', width: 360, height: 780, isMobile: true, hasTouch: true },
    { name: 'iphone_portrait', width: 393, height: 852, isMobile: true, hasTouch: true },
    { name: 'phone_landscape', width: 852, height: 393, isMobile: true, hasTouch: true },
    { name: 'ipad_portrait', width: 820, height: 1180, isMobile: false, hasTouch: true },
    { name: 'ipad_landscape', width: 1180, height: 820, isMobile: false, hasTouch: true },
  ];

  for (const vp of viewports) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 2, isMobile: vp.isMobile, hasTouch: vp.hasTouch });

    await page.evaluateOnNewDocument(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_parental_pin_v1', '1234');
      localStorage.setItem('beeyou_app_mode', 'child');
      localStorage.setItem('beeyou_active_tab', 'home');
      localStorage.setItem('beeyou_user_persona', 'child');
      localStorage.setItem('beeyou_is_premium', 'true');
    });

    await page.goto('http://127.0.0.1:3000/?view=home', { waitUntil: 'networkidle2' });
    await sleep(600);

    // Open Theme Customizer
    await page.evaluate(() => {
      const themeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('theme'));
      if (themeBtn) themeBtn.click();
    });
    await sleep(700);

    // Click Create Custom Theme / Studio
    await page.evaluate(() => {
      const studioBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('create custom theme') || (b.innerText || '').toLowerCase().includes('custom theme'));
      if (studioBtn) studioBtn.click();
    });
    await sleep(600);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_03_theme_studio.png`) });
    console.log(`Saved ${vp.name}_03_theme_studio.png`);

    await page.close();
  }

  await browser.close();
  console.log('Studio screenshots captured successfully.');
}

run().catch(console.error);
