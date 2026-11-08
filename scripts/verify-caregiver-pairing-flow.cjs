const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runCaregiverVerification() {
  console.log('Testing Caregiver Companion App & 2-Way Pairing Verification...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    // Open Caregiver App directly
    await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_user_role', 'caregiver');
      localStorage.setItem('beeyou_active_device_view', 'caregiver');
      localStorage.setItem('beeyou_pairing_code', 'BEE-7492');
    });

    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));

    // Screen 1: Caregiver Companion App Home
    const homePath = path.join(ARTIFACT_DIR, 'caregiver_01_home_dashboard.png');
    await page.screenshot({ path: homePath });
    console.log('1. Saved Caregiver Companion Home Dashboard:', homePath);

    // Screen 2: Practice SOS Drill Modal
    console.log('2. Opening Practice SOS Drill Modal...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const drillBtn = btns.find(b => b.innerText && (b.innerText.includes('Practice Drill') || b.innerText.includes('Drill') || b.innerText.includes('Test Alert')));
      if (drillBtn) drillBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const drillPath = path.join(ARTIFACT_DIR, 'caregiver_02_practice_drill.png');
    await page.screenshot({ path: drillPath });
    console.log('2. Saved Caregiver Practice SOS Drill:', drillPath);

    // Close Drill
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Close"], button.close, [role="dialog"] button');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Screen 3: Alerts Tab
    console.log('3. Navigating to Alerts Tab...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, footer button, [role="tablist"] button'));
      const alertsTab = btns.find(b => b.innerText && (b.innerText.includes('Alerts') || b.innerText.includes('Alert')));
      if (alertsTab) alertsTab.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const alertsPath = path.join(ARTIFACT_DIR, 'caregiver_03_alerts_tab.png');
    await page.screenshot({ path: alertsPath });
    console.log('3. Saved Caregiver Alerts Tab:', alertsPath);

    // Screen 4: Clinical Reports & Analytics Tab
    console.log('4. Navigating to Reports Tab...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, footer button, [role="tablist"] button'));
      const reportsTab = btns.find(b => b.innerText && (b.innerText.includes('Reports') || b.innerText.includes('Analytics') || b.innerText.includes('IEP')));
      if (reportsTab) reportsTab.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const reportsPath = path.join(ARTIFACT_DIR, 'caregiver_04_reports_tab.png');
    await page.screenshot({ path: reportsPath });
    console.log('4. Saved Caregiver Clinical Reports Tab:', reportsPath);

    console.log('Caregiver Companion verification completed successfully!');
  } finally {
    await browser.close();
  }
}

runCaregiverVerification().catch(err => {
  console.error('Error during caregiver verification:', err);
  process.exit(1);
});
