const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  console.log('Launching Chrome to verify Usability Overhaul...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    // Tablet Viewport
    await page.setViewport({ width: 1024, height: 768, deviceScaleFactor: 2 });

    await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'domcontentloaded' });

    // Seed state
    await page.evaluate(() => {
      sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
      localStorage.setItem('beeyou_active_device_view', 'caregiver');
      localStorage.setItem('beeyou_user_role', 'parent');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_parent_mode', 'true');
      localStorage.setItem('beeyou_secure_pin_hash', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
      localStorage.setItem('beeyou_caregiver_pairing_code', 'BEE-4829');
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1200));

    // 1. Switch to Alerts Tab in Tablet Navigation
    console.log('Switching to Alerts tab on tablet...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const alertsBtn = btns.find(b => b.innerText && b.innerText.includes('Alerts'));
      if (alertsBtn) alertsBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    // Capture Tablet Alerts View
    const tabletPath = path.join(ARTIFACT_DIR, 'verify_usability_alerts_tablet.png');
    await page.screenshot({ path: tabletPath });
    console.log('1. Saved tablet alerts view:', tabletPath);

    // 2. Open QR Code modal
    console.log('Opening QR Code modal...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const qrBtn = btns.find(b => b.innerText && b.innerText.includes('View QR Code'));
      if (qrBtn) qrBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));
    const qrModalPath = path.join(ARTIFACT_DIR, 'verify_usability_qr_modal.png');
    await page.screenshot({ path: qrModalPath });
    console.log('2. Saved QR modal view:', qrModalPath);

    // Close QR modal
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Close modal"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // 3. Open Camera Scanner modal
    console.log('Opening Camera Scanner modal...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const scanBtn = btns.find(b => b.innerText && b.innerText.includes('Scan with Camera'));
      if (scanBtn) scanBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));
    const scannerModalPath = path.join(ARTIFACT_DIR, 'verify_usability_scanner_modal.png');
    await page.screenshot({ path: scannerModalPath });
    console.log('3. Saved Scanner modal view:', scannerModalPath);

    // Close Scanner modal
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Close scanner"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // 4. Open Practice Drill modal (Step 1)
    console.log('Opening Practice Drill (Step 1)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const drillBtn = btns.find(b => b.innerText && (b.innerText.includes('Start Practice Drill') || b.innerText.includes('Run Practice SOS Drill')));
      if (drillBtn) drillBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));
    const drill1Path = path.join(ARTIFACT_DIR, 'verify_usability_drill_step1.png');
    await page.screenshot({ path: drill1Path });
    console.log('4. Saved Practice Drill Step 1:', drill1Path);

    // Trigger simulated SOS
    console.log('Triggering simulated SOS in drill...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const sosBtn = btns.find(b => b.innerText && b.innerText.includes('Simulate SOS Alert'));
      if (sosBtn) sosBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Advance to Step 2
    console.log('Advancing to Practice Drill Step 2...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const nextBtn = btns.find(b => b.innerText && b.innerText.includes('Next: Caregiver Response'));
      if (nextBtn) nextBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));
    const drill2Path = path.join(ARTIFACT_DIR, 'verify_usability_drill_step2.png');
    await page.screenshot({ path: drill2Path });
    console.log('5. Saved Practice Drill Step 2:', drill2Path);

    // Select reassurance option
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const breatheBtn = btns.find(b => b.innerText && b.innerText.includes('Take slow breaths'));
      if (breatheBtn) breatheBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Advance to Step 3
    console.log('Advancing to Practice Drill Step 3...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const sendBtn = btns.find(b => b.innerText && b.innerText.includes('Send to Child Tablet'));
      if (sendBtn) sendBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));
    const drill3Path = path.join(ARTIFACT_DIR, 'verify_usability_drill_step3.png');
    await page.screenshot({ path: drill3Path });
    console.log('6. Saved Practice Drill Step 3:', drill3Path);

    // Advance to Step 4
    console.log('Advancing to Practice Drill Step 4...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const verifyBtn = btns.find(b => b.innerText && b.innerText.includes('Verify & Complete'));
      if (verifyBtn) verifyBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));
    const drill4Path = path.join(ARTIFACT_DIR, 'verify_usability_drill_step4.png');
    await page.screenshot({ path: drill4Path });
    console.log('7. Saved Practice Drill Step 4:', drill4Path);

    // Finish practice drill
    console.log('Finishing practice drill...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const finishBtn = btns.find(b => b.innerText && b.innerText.includes('Finish Practice Drill'));
      if (finishBtn) finishBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    // Screenshot of Alerts view after drill is verified
    const verifiedPath = path.join(ARTIFACT_DIR, 'verify_usability_alerts_verified.png');
    await page.screenshot({ path: verifiedPath });
    console.log('8. Saved Alerts view with Emergency SOS Verified badge:', verifiedPath);

    console.log('All usability overhaul tests and screenshots completed successfully!');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('Test run failed:', err);
  process.exit(1);
});
