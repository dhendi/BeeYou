const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  console.log('Launching Chrome for Full App Walkthrough in French (fr)...');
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

    // Seed state: French language, onboarding completed, child view, guides seen
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'fr');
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

    // Screen 1: Home Dashboard in French
    const homePath = path.join(ARTIFACT_DIR, 'verify_fr_01_home.png');
    await page.screenshot({ path: homePath });
    console.log('1. Saved Home Dashboard in French:', homePath);

    // Screen 2: Open Dashboard Customizer in French
    console.log('Opening Dashboard Customizer in French...');
    await page.evaluate(() => {
      // Simulate adult or click unlock
      const btns = Array.from(document.querySelectorAll('button'));
      const editBtn = btns.find(b => b.innerText && (b.innerText.includes('Customize') || b.innerText.includes('Personnaliser') || b.innerText.includes('Outils') || b.title?.includes('Tableau de bord') || b.innerText.includes('Tableau de bord')));
      if (editBtn) editBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // If caregiver shield PIN popped up, enter PIN or bypass
    await page.evaluate(() => {
      const shieldModal = document.querySelector('h3');
      if (shieldModal && (shieldModal.innerText.includes('Caregiver') || shieldModal.innerText.includes('Aidant') || shieldModal.innerText.includes('Shield'))) {
        // click numeric buttons: default PIN or close
        const btns = Array.from(document.querySelectorAll('button'));
        const closeBtn = btns.find(b => b.querySelector('svg.lucide-x') || b.ariaLabel === 'Close');
        if (closeBtn) closeBtn.click();
      }
    });

    // Also click "+ Personnaliser" or open customizer directly
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('beeyou_open_dashboard_customizer'));
    });
    await new Promise(r => setTimeout(r, 800));

    // If guide tour is shown, click through
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const nowBtn = btns.find(b => b.innerText && (b.innerText.includes('Customize Dashboard Now') || b.innerText.includes('Personnaliser maintenant')));
      if (nowBtn) nowBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const customizerPath = path.join(ARTIFACT_DIR, 'verify_fr_02_customizer.png');
    await page.screenshot({ path: customizerPath });
    console.log('2. Saved Dashboard Customizer in French:', customizerPath);

    // Close Customizer
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Close"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // Screen 3: AAC Communication Board in French
    console.log('Navigating to AAC in French...');
    await page.evaluate(() => {
      const navBtns = Array.from(document.querySelectorAll('nav button'));
      const aacBtn = navBtns.find(b => b.innerText && (b.innerText.includes('CAA') || b.innerText.includes('AAC')));
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1200));

    // If AAC prompt pops up, click "Open Full AAC Board"
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const fullBtn = btns.find(b => b.innerText && (b.innerText.includes('Full AAC Board') || b.innerText.includes('Tableau complet')));
      if (fullBtn) fullBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const aacPath = path.join(ARTIFACT_DIR, 'verify_fr_03_aac.png');
    await page.screenshot({ path: aacPath });
    console.log('3. Saved AAC in French:', aacPath);

    // Screen 4: Schedule / Routines in French
    console.log('Navigating to Schedule / Routines in French...');
    await page.evaluate(() => {
      const navBtns = Array.from(document.querySelectorAll('nav button'));
      const schedBtn = navBtns.find(b => b.innerText && (b.innerText.includes('Calendrier') || b.innerText.includes('Planning') || b.innerText.includes('Schedule')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));
    const schedPath = path.join(ARTIFACT_DIR, 'verify_fr_04_schedule.png');
    await page.screenshot({ path: schedPath });
    console.log('4. Saved Schedule in French:', schedPath);

    // Screen 5: Sensory Toolkit in French
    console.log('Navigating to Toolkit in French...');
    await page.evaluate(() => {
      const navBtns = Array.from(document.querySelectorAll('nav button'));
      const toolBtn = navBtns.find(b => b.innerText && (b.innerText.includes('Boîte à outils') || b.innerText.includes('Toolkit')));
      if (toolBtn) toolBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));
    const toolKitPath = path.join(ARTIFACT_DIR, 'verify_fr_05_toolkit.png');
    await page.screenshot({ path: toolKitPath });
    console.log('5. Saved Toolkit in French:', toolKitPath);

    // Screen 6: Me / Profile & Settings in French
    console.log('Navigating to Me in French...');
    await page.evaluate(() => {
      const navBtns = Array.from(document.querySelectorAll('nav button'));
      const meBtn = navBtns.find(b => b.innerText && (b.innerText.includes('Moi') || b.innerText.includes('Me')));
      if (meBtn) meBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));
    const mePath = path.join(ARTIFACT_DIR, 'verify_fr_06_me.png');
    await page.screenshot({ path: mePath });
    console.log('6. Saved Me in French:', mePath);

    // Screen 7: Caregiver Portal in French
    console.log('Switching to Caregiver Portal in French...');
    await page.goto('http://localhost:3000/?role=caregiver', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('beeyou_lang', 'fr');
      localStorage.setItem('beeyou_user_role', 'caregiver');
      localStorage.setItem('beeyou_active_device_view', 'caregiver');
    });
    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));

    const caregiverPath = path.join(ARTIFACT_DIR, 'verify_fr_07_caregiver.png');
    await page.screenshot({ path: caregiverPath });
    console.log('7. Saved Caregiver Portal in French:', caregiverPath);

    console.log('Full French walkthrough completed successfully!');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('Walkthrough failed:', err);
  process.exit(1);
});
