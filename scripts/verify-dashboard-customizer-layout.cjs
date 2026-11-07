const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  console.log('Launching Chrome to verify Dashboard Customizer Layout...');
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

    // If "Customize Dashboard Now" is displayed, click it to open the real customizer modal
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const nowBtn = btns.find(b => b.innerText && b.innerText.includes('Customize Dashboard Now'));
      if (nowBtn) nowBtn.click();
    });

    await new Promise(r => setTimeout(r, 1000));

    // Capture phone view of the new layout
    const phonePath = path.join(ARTIFACT_DIR, 'verify_dashboard_customizer_phone_new.png');
    await page.screenshot({ path: phonePath });
    console.log('Saved phone dashboard customizer view:', phonePath);

    // Scroll down inside choices list
    await page.evaluate(() => {
      const list = document.querySelector('[data-widget-id]')?.parentElement;
      if (list) list.scrollTop = 280;
    });
    await new Promise(r => setTimeout(r, 500));
    const phoneScrollPath = path.join(ARTIFACT_DIR, 'verify_dashboard_customizer_phone_scrolled.png');
    await page.screenshot({ path: phoneScrollPath });
    console.log('Saved phone scrolled choices view:', phoneScrollPath);

    // Tablet View
    await page.setViewport({ width: 1024, height: 768, deviceScaleFactor: 2, isMobile: false });
    await new Promise(r => setTimeout(r, 800));
    const tabletPath = path.join(ARTIFACT_DIR, 'verify_dashboard_customizer_tablet_new.png');
    await page.screenshot({ path: tabletPath });
    console.log('Saved tablet dashboard customizer view:', tabletPath);

    console.log('Verification finished successfully!');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('Test run failed:', err);
  process.exit(1);
});
