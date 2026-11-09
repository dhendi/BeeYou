const puppeteer = require('puppeteer-core');
const fs = require('fs');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

async function capture() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  // 1. Mobile Phone (iPhone 14: 390 x 844)
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
    await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
    });

    // Trigger open customizer
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"], button[title="Edit & customize dashboard layout"]');
      if (editBtn) editBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    await page.screenshot({ path: `${ARTIFACT_DIR}/verify_customizer_layout_phone_spacious.png` });
    console.log('Saved phone spacious screenshot');
    await page.close();
  }

  // 2. Tablet (iPad: 768 x 1024)
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 2 });
    await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
    });

    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"], button[title="Edit & customize dashboard layout"]');
      if (editBtn) editBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    await page.screenshot({ path: `${ARTIFACT_DIR}/verify_customizer_layout_tablet_spacious.png` });
    console.log('Saved tablet spacious screenshot');
    await page.close();
  }

  await browser.close();
}

capture().catch(console.error);
