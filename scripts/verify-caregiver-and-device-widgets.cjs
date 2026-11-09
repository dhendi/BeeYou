const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 900, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_dashboard_customized', 'true');

    const widgets = [
      { id: 'caregiver_communication', enabled: true },
      { id: 'device_widgets', enabled: true },
      { id: 'routine_schedule', enabled: true },
      { id: 'quick_aac', enabled: true }
    ];
    localStorage.setItem('beeyou_dashboard_widgets_v3', JSON.stringify(widgets));
  });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));

  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));

  // Screenshot homepage with caregiver communication & device widgets
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'homepage_caregiver_device_widgets_desktop.png') });
  console.log('Saved homepage_caregiver_device_widgets_desktop.png');

  // Check on mobile viewport as well
  await page.setViewport({ width: 420, height: 880, deviceScaleFactor: 2 });
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'homepage_caregiver_device_widgets_mobile.png') });
  console.log('Saved homepage_caregiver_device_widgets_mobile.png');

  // Open Dashboard Customizer modal
  await page.evaluate(() => {
    const custBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Customize Dashboard'));
    if (custBtn) custBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dashboard_customizer_widget_options.png') });
  console.log('Saved dashboard_customizer_widget_options.png');

  await browser.close();
})();
