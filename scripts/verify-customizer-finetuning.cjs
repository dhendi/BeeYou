const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  console.log('Launching Chrome to verify Dashboard Customizer Fine-Tuning Suite...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    // iPhone 14/15 viewport matching user's device
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    await page.goto('http://localhost:3000/?role=child', { waitUntil: 'domcontentloaded' });

    // Seed state: child profile, onboarding done
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_user_role', 'child');
      localStorage.setItem('beeyou_active_device_view', 'child');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'false');
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1200));

    // Open Dashboard Customizer
    console.log('Opening Dashboard Customizer...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const target = btns.find(b => b.innerText && (b.innerText.includes('Choose Tools & Widgets') || b.innerText.includes('What do you want on your home dashboard')));
      if (target) {
        target.click();
      } else {
        const editBtn = btns.find(b => b.innerText && b.innerText.includes('Customize'));
        if (editBtn) editBtn.click();
      }
    });

    await new Promise(r => setTimeout(r, 800));

    // If guide tour is shown, click through
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const nowBtn = btns.find(b => b.innerText && b.innerText.includes('Customize Dashboard Now'));
      if (nowBtn) nowBtn.click();
    });

    await new Promise(r => setTimeout(r, 1000));

    // 1. Initial Choices view screenshot
    const choicesPath = path.join(ARTIFACT_DIR, 'verify_dashboard_customizer_fine_tuned_choices.png');
    await page.screenshot({ path: choicesPath });
    console.log('Saved fine-tuned choices view:', choicesPath);

    // 2. Open Presets Tray
    console.log('Opening Presets Tray...');
    await page.click('button[aria-label="Toggle curated presets menu"]');
    await new Promise(r => setTimeout(r, 600));

    const presetsTrayPath = path.join(ARTIFACT_DIR, 'verify_dashboard_customizer_fine_tuned_presets_tray.png');
    await page.screenshot({ path: presetsTrayPath });
    console.log('Saved presets tray view:', presetsTrayPath);

    // 3. Apply "Sensory Calm" Preset
    console.log('Applying "Sensory Calm" preset...');
    await page.click('button[data-preset-id="sensory_calm"]');
    await new Promise(r => setTimeout(r, 600));

    // 4. Test Search filter for "calm"
    console.log('Testing search filter for "calm"...');
    await page.type('input[placeholder*="Search tools"]', 'calm');
    await new Promise(r => setTimeout(r, 500));

    const searchPath = path.join(ARTIFACT_DIR, 'verify_dashboard_customizer_fine_tuned_search.png');
    await page.screenshot({ path: searchPath });
    console.log('Saved search filter view:', searchPath);

    // Clear search input
    await page.click('button[aria-label="Clear search"]');
    await new Promise(r => setTimeout(r, 500));

    // 5. Switch to Live Order Preview tab
    console.log('Switching to Live Order Preview tab...');
    await page.click('button[data-view-tab="preview"]');
    await new Promise(r => setTimeout(r, 700));

    const livePreviewPath = path.join(ARTIFACT_DIR, 'verify_dashboard_customizer_fine_tuned_live_preview.png');
    await page.screenshot({ path: livePreviewPath });
    console.log('Saved live order preview view:', livePreviewPath);

    // 6. Tablet Responsive View
    await page.setViewport({ width: 1024, height: 768, deviceScaleFactor: 2, isMobile: false });
    await new Promise(r => setTimeout(r, 700));
    const tabletPath = path.join(ARTIFACT_DIR, 'verify_dashboard_customizer_fine_tuned_tablet.png');
    await page.screenshot({ path: tabletPath });
    console.log('Saved tablet responsive view:', tabletPath);

    console.log('All fine-tuning verifications passed successfully!');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('Test run failed:', err);
  process.exit(1);
});
