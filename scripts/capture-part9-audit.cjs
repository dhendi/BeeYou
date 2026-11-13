const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part9_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING COMPREHENSIVE PART 9 AUDIT CAPTURE ===');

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
    console.log(`\n========================================`);
    console.log(` AUDITING VIEWPORT: ${vp.name} (${vp.width}x${vp.height})`);
    console.log(`========================================`);

    const page = await browser.newPage();
    await page.setViewport({
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });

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
    await sleep(900);

    // 1. Capture Child Home default theme
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_01_home_default_theme.png`) });
    console.log(`Saved ${vp.name}_01_home_default_theme.png`);

    // Helper to open Theme Customizer
    console.log('-> Opening Themes & Customizer Modal...');
    await page.evaluate(() => {
      // Find theme button in home view or trigger custom event
      const themeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('theme') || (b.getAttribute('title') || '').toLowerCase().includes('theme'));
      if (themeBtn) {
        themeBtn.click();
      } else {
        window.dispatchEvent(new CustomEvent('beeyou_open_theme_modal'));
      }
    });
    await sleep(700);

    // 2. Capture Themes Shop
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_02_themes_shop.png`) });
    console.log(`Saved ${vp.name}_02_themes_shop.png`);

    // 3. Switch to Theme Studio tab if available
    const studioClicked = await page.evaluate(() => {
      const studioTab = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('theme studio') || (b.innerText || '').toLowerCase().includes('studio'));
      if (studioTab) {
        studioTab.click();
        return true;
      }
      return false;
    });
    if (studioClicked) {
      await sleep(500);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_03_theme_studio.png`) });
      console.log(`Saved ${vp.name}_03_theme_studio.png`);
    }

    // Close Themes modal
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label*="Close themes modal"]');
      if (closeBtn) closeBtn.click();
    });
    await sleep(500);

    // 4. Open Accessibility & Sensory Preferences Modal
    console.log('-> Opening Accessibility & Sensory Preferences Modal...');
    await page.evaluate(() => {
      // Look for top bar Sensory button or dispatch event
      const sensoryBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('sensory') || (b.getAttribute('aria-label') || '').toLowerCase().includes('accessibility'));
      if (sensoryBtn) {
        sensoryBtn.click();
      } else {
        window.dispatchEvent(new CustomEvent('beeyou_open_accessibility_modal'));
      }
    });
    await sleep(700);

    // Capture Visuals tab
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_04_accessibility_visuals.png`) });
    console.log(`Saved ${vp.name}_04_accessibility_visuals.png`);

    // 5. Switch to Voice & Speech tab
    const voiceClicked = await page.evaluate(() => {
      const tab = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('voice') || (b.innerText || '').toLowerCase().includes('speech'));
      if (tab) {
        tab.click();
        return true;
      }
      return false;
    });
    if (voiceClicked) {
      await sleep(400);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_05_accessibility_voice.png`) });
      console.log(`Saved ${vp.name}_05_accessibility_voice.png`);
    }

    // 6. Switch to Audio & Haptics tab
    const audioClicked = await page.evaluate(() => {
      const tab = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('sound') || (b.innerText || '').toLowerCase().includes('audio') || (b.innerText || '').toLowerCase().includes('haptic'));
      if (tab) {
        tab.click();
        return true;
      }
      return false;
    });
    if (audioClicked) {
      await sleep(400);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_06_accessibility_audio.png`) });
      console.log(`Saved ${vp.name}_06_accessibility_audio.png`);
    }

    // Close Accessibility modal
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label*="Close"]') || document.querySelector('.fixed.inset-0 button');
      if (closeBtn) closeBtn.click();
    });
    await sleep(500);

    // 7. Equip Turtle theme and capture tactile sticker swaps on AAC board
    console.log('-> Equipping Turtle Theme & Checking Tactile Stickers on AAC...');
    await page.evaluate(() => {
      localStorage.setItem('beeyou_active_theme_id', 'theme-turtle');
    });
    await page.goto('http://127.0.0.1:3000/?view=aac', { waitUntil: 'networkidle2' });
    await sleep(900);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_07_aac_turtle_tactile_theme.png`) });
    console.log(`Saved ${vp.name}_07_aac_turtle_tactile_theme.png`);

    await page.close();
  }

  await browser.close();
  console.log('=== PART 9 AUDIT CAPTURE COMPLETE ===');
}

run().catch(err => {
  console.error('Audit Capture Error:', err);
  process.exit(1);
});
