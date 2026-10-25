import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

async function run() {
  console.log('[Verification] Launching non-headless Chrome...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: false,
    defaultViewport: null,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1200,900'
    ]
  });

  const page = await browser.newPage();

  page.on('dialog', async (d) => {
    console.log('[Dialog]', d.message());
    await d.dismiss();
  });

  // Seed localStorage for child mode
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
  });

  console.log('Navigating to http://localhost:4173/ ...');
  await page.setViewport({ width: 1024, height: 768 });
  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));

  // Find 5-point scale card or trigger
  console.log('Opening 5-point emotional scale modal...');
  const fivePointTrigger = await page.evaluateHandle(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    return buttons.find(b => b.textContent && b.textContent.includes('5-Point Emotional Scale'));
  });

  if (fivePointTrigger && fivePointTrigger.asElement()) {
    await fivePointTrigger.asElement().click();
  } else {
    // Fallback: trigger via window event or direct click on Quick Tools if mobile
    console.log('Triggering modal via custom event or state...');
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_five_point_scale'));
    });
  }

  await new Promise((r) => setTimeout(r, 1000));

  // Verify dialog is open
  const dialog = await page.$("div[role='dialog'][aria-label*='5-Point Scale']");
  if (!dialog) {
    throw new Error('5-Point Scale modal did not open!');
  }
  console.log('5-Point Scale modal opened successfully.');

  // Click Level 5 (to reproduce the user screenshot where Level 5 was selected)
  console.log('Clicking Level 5 in the 5-point scale...');
  const level5Btn = await page.evaluateHandle(() => {
    const buttons = Array.from(document.querySelectorAll("div[role='dialog'] button"));
    return buttons.find(b => b.getAttribute('aria-label') && b.getAttribute('aria-label').includes('Level 5'));
  });

  if (level5Btn && level5Btn.asElement()) {
    await level5Btn.asElement().click();
  } else {
    throw new Error('Could not find Level 5 button!');
  }

  await new Promise((r) => setTimeout(r, 1000));

  // Check if "Helpful right now at Level" exists
  const hasHelpfulSection = await page.evaluate(() => {
    const text = document.body.innerText;
    return text.includes('HELPFUL RIGHT NOW') || text.includes('Helpful right now');
  });

  const hasEmergencyBtn = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("div[role='dialog'] button"));
    return buttons.some(b => b.textContent && (b.textContent.includes('Press Emergency Button') || b.textContent.includes('Ask for help now')));
  });

  console.log('Is "Helpful right now" section present?', hasHelpfulSection);
  console.log('Are "Press Emergency Button" / "Ask for help now" buttons present?', hasEmergencyBtn);

  const screenshotPath = path.join(ARTIFACT_DIR, 'verify_5point_scale_no_actions.png');
  await page.screenshot({ path: screenshotPath });
  console.log('Saved screenshot:', screenshotPath);

  if (hasHelpfulSection || hasEmergencyBtn) {
    throw new Error('FAILURE: "Helpful right now" section or emergency action buttons are still present!');
  }

  console.log('SUCCESS: "Helpful right now" action section has been completely removed from 5-point scale!');

  await browser.close();
  process.exit(0);
}

run().catch((err) => {
  console.error('[Verification Failed]', err);
  process.exit(1);
});
