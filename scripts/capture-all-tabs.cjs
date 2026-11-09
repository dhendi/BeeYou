const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 900, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1500);

  const tabs = [
    { label: 'Schedule', file: 'audit_tab_schedule.png' },
    { label: 'Toolkit', file: 'audit_tab_toolkit.png' },
    { label: 'AAC', file: 'audit_tab_aac.png' },
    { label: 'Me', file: 'audit_tab_me.png' }
  ];

  for (const t of tabs) {
    console.log(`Clicking tab ${t.label}...`);
    await page.evaluate((label) => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const found = btns.find((b) => b.textContent && b.textContent.includes(label));
      if (found) found.click();
    }, t.label);
    await sleep(1000);
    const p = path.join(ARTIFACT_DIR, t.file);
    await page.screenshot({ path: p });
    console.log(`Saved ${t.label} to ${p}`);
  }

  // Also test Caregiver Mode URL
  console.log('Navigating to Caregiver Hub: http://localhost:3000/?role=caregiver ...');
  await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'networkidle2' });
  await sleep(1500);
  const careP = path.join(ARTIFACT_DIR, 'audit_caregiver_hub.png');
  await page.screenshot({ path: careP });
  console.log('Saved Caregiver Hub to', careP);

  await browser.close();
})();
