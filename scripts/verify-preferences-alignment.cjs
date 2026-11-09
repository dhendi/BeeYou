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
  // Exact iPhone screen size from user screenshot
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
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

  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(1000);
  await page.keyboard.press('Escape');
  await sleep(300);

  // Open Accessibility Preferences
  console.log('Opening Accessibility Preferences modal...');
  await page.evaluate(() => {
    const sensoryBtn = document.querySelector('button[aria-label="Sensory"]') || 
                       document.querySelector('button[title*="Sensory"]');
    if (sensoryBtn) sensoryBtn.click();
  });
  await sleep(1000);

  // Screen 1: Scroll to SmartFlow Phrase Learning card
  console.log('Capturing Screen 1 (SmartFlow, Auditory Scanning, AAC Backup)...');
  await page.evaluate(() => {
    const card = Array.from(document.querySelectorAll('h4')).find(h => h.textContent.includes('SmartFlow Personal Phrase'));
    if (card) {
      card.scrollIntoView({ behavior: 'instant', block: 'start' });
      // adjust slightly up
      const modalBody = card.closest('.overflow-y-auto');
      if (modalBody) modalBody.scrollBy(0, -20);
    }
  });
  await sleep(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_pref_align_screen1.png') });

  // Screen 2: Scroll to Touch Ergonomics card
  console.log('Capturing Screen 2 (Touch Ergonomics, Weather Unit)...');
  await page.evaluate(() => {
    const card = Array.from(document.querySelectorAll('h4')).find(h => h.textContent.includes('Touch Ergonomics'));
    if (card) {
      card.scrollIntoView({ behavior: 'instant', block: 'start' });
      const modalBody = card.closest('.overflow-y-auto');
      if (modalBody) modalBody.scrollBy(0, -20);
    }
  });
  await sleep(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_pref_align_screen2.png') });

  // Screen 3: Switch to Voice tab
  console.log('Capturing Screen 3 (Voice tab: Pitch, Dictionary)...');
  await page.evaluate(() => {
    const voiceTab = document.querySelector('button[data-tab="voice"]');
    if (voiceTab) voiceTab.click();
  });
  await sleep(600);
  await page.evaluate(() => {
    const dict = Array.from(document.querySelectorAll('h4, span')).find(h => h.textContent.includes('Phonetic Pronunciation'));
    if (dict) {
      dict.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  });
  await sleep(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_pref_align_screen3.png') });

  await browser.close();
  console.log('All 3 screens captured successfully!');
})();
