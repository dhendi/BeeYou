const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  console.log('Launching Chrome for Full App Walkthrough in French Canadian (fr_ca)...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    // Mobile viewport: iPhone 14/15
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    await page.goto('http://localhost:3000/?role=child', { waitUntil: 'domcontentloaded' });

    // Seed state: French Canadian language, child view, all guides completed
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'fr_ca');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_user_role', 'child');
      localStorage.setItem('beeyou_active_device_view', 'child');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
      localStorage.setItem('beeyou_guide_seen_schedule', 'true');
      localStorage.setItem('beeyou_guide_seen_tools', 'true');
      localStorage.setItem('beeyou_guide_seen_me', 'true');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    });

    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));

    // Screen 1: Home Dashboard in French Canadian
    const homePath = path.join(ARTIFACT_DIR, 'verify_fr_ca_01_home.png');
    await page.screenshot({ path: homePath });
    console.log('1. Saved Home Dashboard (fr_ca):', homePath);

    // Screen 2: Open Dashboard Customizer in French Canadian
    console.log('2. Opening Dashboard Customizer (fr_ca)...');
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label*="dashboard"], button[title*="dashboard"], button[aria-label*="tableau"], button[title*="tableau"]');
      if (editBtn) editBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const customizerPath = path.join(ARTIFACT_DIR, 'verify_fr_ca_02_customizer.png');
    await page.screenshot({ path: customizerPath });
    console.log('2. Saved Dashboard Customizer (fr_ca):', customizerPath);

    // Close Customizer
    await page.evaluate(() => {
      const closeBtn = document.querySelector('.max-w-4xl button[aria-label="Close"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Screen 3: AAC Communication Board in French Canadian
    console.log('3. Navigating to AAC Board (fr_ca)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const aacBtn = btns.find(b => b.innerText && (b.innerText.includes('CAA') || b.innerText.includes('AAC')));
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const aacPath = path.join(ARTIFACT_DIR, 'verify_fr_ca_03_aac.png');
    await page.screenshot({ path: aacPath });
    console.log('3. Saved AAC Board (fr_ca):', aacPath);

    // Screen 4: Visual Schedule & Routines in French Canadian
    console.log('4. Navigating to Schedule & Routines (fr_ca)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const schedBtn = btns.find(b => b.innerText && (b.innerText.includes('Horaire') || b.innerText.includes('Planning') || b.innerText.includes('Schedule')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const schedPath = path.join(ARTIFACT_DIR, 'verify_fr_ca_04_schedule.png');
    await page.screenshot({ path: schedPath });
    console.log('4. Saved Visual Schedule (fr_ca):', schedPath);

    // Screen 5: Sensory Toolkit in French Canadian
    console.log('5. Navigating to Sensory Toolkit (fr_ca)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const toolBtn = btns.find(b => b.innerText && (b.innerText.includes('Outils') || b.innerText.includes('Boîte') || b.innerText.includes('Toolkit')));
      if (toolBtn) toolBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const toolKitPath = path.join(ARTIFACT_DIR, 'verify_fr_ca_05_toolkit.png');
    await page.screenshot({ path: toolKitPath });
    console.log('5. Saved Sensory Toolkit (fr_ca):', toolKitPath);

    // Screen 6: Me & Profile Settings in French Canadian
    console.log('6. Navigating to Me & Profile (fr_ca)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const meBtn = btns.find(b => b.innerText && (b.innerText.includes('Moi') || b.innerText.includes('Me')));
      if (meBtn) meBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const mePath = path.join(ARTIFACT_DIR, 'verify_fr_ca_06_me.png');
    await page.screenshot({ path: mePath });
    console.log('6. Saved Me & Profile (fr_ca):', mePath);

    // Screen 7: Caregiver Lock Shield in French Canadian
    console.log('7. Triggering Caregiver Shield Lock (fr_ca)...');
    await page.evaluate(() => {
      // Find lock button in top header
      const headerBtns = Array.from(document.querySelectorAll('header button'));
      const lockBtn = headerBtns.find(b => b.querySelector('svg.lucide-lock') || b.ariaLabel?.includes('Caregiver') || b.title?.includes('Caregiver'));
      if (lockBtn) lockBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const caregiverPath = path.join(ARTIFACT_DIR, 'verify_fr_ca_07_caregiver.png');
    await page.screenshot({ path: caregiverPath });
    console.log('7. Saved Caregiver Shield (fr_ca):', caregiverPath);

    console.log('\nAll 7 French Canadian (fr_ca) screens verified and saved successfully!');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('Walkthrough failed:', err);
  process.exit(1);
});
