const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  console.log('Verifying Caregiver Chat Widget with instant 1-tap alerts...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_theme', 'theme-bee');
    localStorage.setItem('beeyou_dashboard_customized', 'true');
    localStorage.setItem('beeyou_dashboard_widgets_v3', JSON.stringify([
      { id: 'caregiver_communication', enabled: true, isFullWidth: true }
    ]));
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      plan: 'lifetime',
      status: 'active'
    }));
  });

  try {
    await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await sleep(2500);

    // Locate the Caregiver Chat widget
    const widgetHandle = await page.evaluateHandle(() => {
      const headings = Array.from(document.querySelectorAll('h3, h2, div'));
      const found = headings.find(el => el.textContent && el.textContent.includes('Caregiver Chat'));
      return found ? found.closest('div[class*="rounded-3xl"]') : null;
    });

    if (widgetHandle) {
      await page.evaluate((el) => {
        if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
      }, widgetHandle);
      await sleep(600);
    }

    // 1. Capture initial state
    const initialPath = path.join(ARTIFACT_DIR, 'verify_caregiver_chat_initial.png');
    await page.screenshot({ path: initialPath });
    console.log('Captured initial chat widget to:', initialPath);

    // 2. Click instant 1-tap alert "Need Break"
    console.log('Tapping "Need Break" instant alert...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const breakBtn = buttons.find(b => b.textContent && b.textContent.includes('Need Break'));
      if (breakBtn) breakBtn.click();
    });
    await sleep(800);

    const alertSentPath = path.join(ARTIFACT_DIR, 'verify_caregiver_chat_alert_sent.png');
    await page.screenshot({ path: alertSentPath });
    console.log('Captured chat alert sent to:', alertSentPath);

    // 3. Type custom message and send
    console.log('Typing custom chat message...');
    await page.evaluate(() => {
      const input = document.querySelector('input[placeholder*="Type a quick message"]');
      if (input) {
        input.value = "I am ready for dinner!";
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await sleep(300);

    await page.evaluate(() => {
      const form = document.querySelector('form');
      if (form) {
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }
    });
    await sleep(800);

    const customSentPath = path.join(ARTIFACT_DIR, 'verify_caregiver_chat_custom_sent.png');
    await page.screenshot({ path: customSentPath });
    console.log('Captured custom message sent to:', customSentPath);

    console.log('ALL CHAT WIDGET VERIFICATIONS COMPLETE!');
  } catch (err) {
    console.error('Error verifying chat widget:', err);
  } finally {
    await browser.close();
  }
})();
