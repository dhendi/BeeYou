const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part10_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING COMPREHENSIVE PART 10 AUDIT CAPTURE ===');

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

    // --- 1. CAREGIVER CONTROLLER HUB (Home & Alerts) ---
    const pageCaregiver = await browser.newPage();
    await pageCaregiver.setViewport({
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });

    await pageCaregiver.evaluateOnNewDocument(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_parental_pin_v1', '1234');
      localStorage.setItem('beeyou_active_device_view', 'caregiver');
      localStorage.setItem('beeyou_user_role', 'caregiver');
      sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
    });

    await pageCaregiver.goto('http://127.0.0.1:3000/?role=caregiver', { waitUntil: 'networkidle2' });
    await sleep(800);

    // 01. Caregiver Hub Home
    await pageCaregiver.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_01_caregiver_hub_home.png`) });
    console.log(`Saved ${vp.name}_01_caregiver_hub_home.png`);

    // Switch to Alerts tab
    await pageCaregiver.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('alerts'));
      if (btn) btn.click();
    });
    await sleep(600);

    // 02. Caregiver Alerts Tab
    await pageCaregiver.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_02_caregiver_alerts_tab.png`) });
    console.log(`Saved ${vp.name}_02_caregiver_alerts_tab.png`);
    await pageCaregiver.close();

    // --- 2. CHILD APP MODALS (Alert Modal, Connect Modal, Pin Modal, Parental Gate, Paywall) ---
    const pageChild = await browser.newPage();
    await pageChild.setViewport({
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });

    await pageChild.evaluateOnNewDocument(() => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_parental_pin_v1', '1234');
      localStorage.setItem('beeyou_active_device_view', 'child');
      localStorage.setItem('beeyou_user_role', 'child');
      sessionStorage.setItem('beeyou_active_device_view', 'child');
    });

    await pageChild.goto('http://127.0.0.1:3000/?role=child', { waitUntil: 'networkidle2' });
    await sleep(800);

    // 03. Caregiver Alert Modal (SOS in child app)
    await pageChild.evaluate(() => {
      // Find SOS / Alert button or dispatch event
      const sosBtn = Array.from(document.querySelectorAll('button')).find(b => 
        (b.getAttribute('aria-label') || '').toLowerCase().includes('alert') ||
        (b.getAttribute('aria-label') || '').toLowerCase().includes('caregiver') ||
        (b.innerText || '').toLowerCase().includes('help') ||
        (b.innerText || '').toLowerCase().includes('sos')
      );
      if (sosBtn) {
        sosBtn.click();
      } else {
        window.dispatchEvent(new CustomEvent('beeyou_open_caregiver_alert_modal'));
      }
    });
    await sleep(600);
    await pageChild.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_03_caregiver_alert_modal_child.png`) });
    console.log(`Saved ${vp.name}_03_caregiver_alert_modal_child.png`);

    // Close Caregiver Alert Modal
    await pageChild.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Close"]') || 
                       document.querySelector('button[data-compact="true"]');
      if (closeBtn) closeBtn.click();
    });
    await sleep(400);

    // 04. Connect Caregiver Modal
    await pageChild.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_connect_caregiver_modal'));
    });
    await sleep(600);
    await pageChild.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_04_connect_caregiver_modal.png`) });
    console.log(`Saved ${vp.name}_04_connect_caregiver_modal.png`);

    // Close Connect Modal
    await pageChild.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Close caregiver connect modal"]');
      if (closeBtn) closeBtn.click();
    });
    await sleep(400);

    // 05. Caregiver PIN Security Modal
    await pageChild.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_pin_modal'));
    });
    await sleep(600);
    await pageChild.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_05_pin_modal.png`) });
    console.log(`Saved ${vp.name}_05_pin_modal.png`);

    // Close PIN Modal
    await pageChild.keyboard.press('Escape');
    await sleep(400);

    // 06. Parental Gate Modal
    await pageChild.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_parental_gate_modal', {
        detail: {
          targetUrlTitle: 'Apple App Store Subscriptions',
          targetUrl: 'https://apps.apple.com/account/subscriptions',
          actionType: 'external_link'
        }
      }));
    });
    await sleep(600);
    await pageChild.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_06_parental_gate_modal.png`) });
    console.log(`Saved ${vp.name}_06_parental_gate_modal.png`);

    // Close Parental Gate
    await pageChild.keyboard.press('Escape');
    await sleep(400);

    // 07. Paywall Modal (Subscription terms, trial, compliance)
    await pageChild.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_paywall', {
        detail: { reason: 'Unlock unlimited customized routines, voice design & cloud sync.' }
      }));
    });
    await sleep(600);
    await pageChild.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_07_paywall_modal.png`) });
    console.log(`Saved ${vp.name}_07_paywall_modal.png`);
    await pageChild.close();

    // --- 3. SMARTWATCH COMPANION SIMULATOR ---
    const pageWatch = await browser.newPage();
    await pageWatch.setViewport({
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch
    });

    await pageWatch.goto('http://127.0.0.1:3000/#/watch', { waitUntil: 'networkidle2' });
    await sleep(800);
    await pageWatch.screenshot({ path: path.join(ARTIFACT_DIR, `${vp.name}_08_smartwatch_companion.png`) });
    console.log(`Saved ${vp.name}_08_smartwatch_companion.png`);
    await pageWatch.close();
  }

  await browser.close();
  console.log('\n=== AUDIT CAPTURE COMPLETE! All 40 screenshots saved in part10_evidence/ ===');
}

run().catch((err) => {
  console.error('Error during Part 10 audit:', err);
  process.exit(1);
});
