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
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_guide_seen_toolkit', 'true');
    localStorage.setItem('beeyou_guide_seen_tools', 'true');
    localStorage.setItem('beeyou_guide_seen_aac', 'true');
    localStorage.setItem('beeyou_guide_seen_me', 'true');
    localStorage.setItem('beeyou_guide_seen_feelings', 'true');
    localStorage.setItem('beeyou_guide_seen_adventures', 'true');
    localStorage.setItem('beeyou_aac_prompt_dismissed', 'true');
    localStorage.setItem('beeyou_aac_experience_level', 'intermediate');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1500);

  // Close any modal just in case
  await page.keyboard.press('Escape');
  await sleep(500);

  const views = [
    { label: 'Schedule', file: 'audit_clean_schedule.png' },
    { label: 'Toolkit', file: 'audit_clean_toolkit.png' },
    { label: 'AAC', file: 'audit_clean_aac.png' },
    { label: 'Me', file: 'audit_clean_me.png' }
  ];

  for (const v of views) {
    console.log(`Switching to ${v.label}...`);
    await page.evaluate((label) => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const found = btns.find((b) => b.textContent && b.textContent.includes(label));
      if (found) found.click();
    }, v.label);
    await sleep(1000);
    await page.keyboard.press('Escape');
    await sleep(400);
    const p = path.join(ARTIFACT_DIR, v.file);
    await page.screenshot({ path: p });
    console.log(`Captured ${v.label} to ${p}`);
  }

  // Also check Print Schedule Modal on Schedule tab
  console.log('Testing Print Schedule Modal...');
  try {
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_print_schedule'));
    });
    await sleep(1000);
    const printP = path.join(ARTIFACT_DIR, 'audit_clean_print_modal.png');
    await page.screenshot({ path: printP });
    console.log('Captured Print Modal to', printP);
  } catch (e) {
    console.error('Print modal error:', e.message);
  }

  await browser.close();
})();
