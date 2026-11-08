const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runGreekWalkthrough() {
  console.log('Launching Chrome for Full Greek (el) Walkthrough...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    // Open with ?lang=el
    await page.goto('http://localhost:3000/?lang=el&role=child', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'el');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
      localStorage.setItem('beeyou_guide_seen_schedule', 'true');
      localStorage.setItem('beeyou_guide_seen_tools', 'true');
      localStorage.setItem('beeyou_guide_seen_me', 'true');
      localStorage.setItem('beeyou_user_role', 'child');
      localStorage.setItem('beeyou_active_device_view', 'child');
    });

    await page.reload({ waitUntil: 'networkidle2' });

    // Wait until Greek dictionary is active in DOM
    await page.waitForFunction(() => {
      const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
      return navText.includes('Αρχική') || navText.includes('AAC');
    }, { timeout: 8000 });

    await new Promise(r => setTimeout(r, 800));

    // Screen 1: Home Dashboard in Greek
    const homePath = path.join(ARTIFACT_DIR, 'verify_el_01_home.png');
    await page.screenshot({ path: homePath });
    console.log('1. Saved Greek Home Dashboard:', homePath);

    // Screen 2: Dashboard Customizer in Greek
    console.log('2. Opening Greek Dashboard Customizer...');
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"]');
      if (editBtn) editBtn.click();
    });
    await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));

    const customizerPath = path.join(ARTIFACT_DIR, 'verify_el_02_customizer.png');
    await page.screenshot({ path: customizerPath });
    console.log('2. Saved Greek Dashboard Customizer:', customizerPath);

    // Close Customizer
    await page.evaluate(() => {
      const closeBtn = document.querySelector('.max-w-4xl button[aria-label="Close"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Screen 3: AAC Communication Board in Greek
    console.log('3. Navigating to Greek AAC Board...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const aacBtn = btns.find(b => b.innerText && (b.innerText.includes('AAC') || b.innerText.includes('Επικοινωνία')));
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const aacPath = path.join(ARTIFACT_DIR, 'verify_el_03_aac.png');
    await page.screenshot({ path: aacPath });
    console.log('3. Saved Greek AAC Board:', aacPath);

    // Screen 4: Visual Schedule & Routines in Greek
    console.log('4. Navigating to Greek Schedule...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const schedBtn = btns.find(b => b.innerText && (b.innerText.includes('Πρόγραμμα') || b.innerText.includes('Ρουτίνα')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const schedPath = path.join(ARTIFACT_DIR, 'verify_el_04_schedule.png');
    await page.screenshot({ path: schedPath });
    console.log('4. Saved Greek Visual Schedule:', schedPath);

    // Screen 5: Sensory Toolkit in Greek
    console.log('5. Navigating to Greek Sensory Toolkit...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const toolBtn = btns.find(b => b.innerText && (b.innerText.includes('Εργαλεία') || b.innerText.includes('Αισθητηριακά')));
      if (toolBtn) toolBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const toolKitPath = path.join(ARTIFACT_DIR, 'verify_el_05_toolkit.png');
    await page.screenshot({ path: toolKitPath });
    console.log('5. Saved Greek Sensory Toolkit:', toolKitPath);

    // Screen 6: Me & Wellbeing Space in Greek
    console.log('6. Navigating to Greek Me & Wellbeing...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const meBtn = btns.find(b => b.innerText && (b.innerText.includes('Εγώ') || b.innerText.includes('Me')));
      if (meBtn) meBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const mePath = path.join(ARTIFACT_DIR, 'verify_el_06_me.png');
    await page.screenshot({ path: mePath });
    console.log('6. Saved Greek Me & Wellbeing:', mePath);

    // Screen 7: Caregiver Shield / Profile Modal in Greek
    console.log('7. Triggering Greek Caregiver Shield...');
    await page.evaluate(() => {
      // Click Profiles in top header
      const topBtns = Array.from(document.querySelectorAll('header button'));
      const profilesBtn = topBtns.find(b => b.innerText && (b.innerText.includes('Προφίλ') || b.innerText.includes('Profile')));
      if (profilesBtn) profilesBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const shieldPath = path.join(ARTIFACT_DIR, 'verify_el_07_caregiver.png');
    await page.screenshot({ path: shieldPath });
    console.log('7. Saved Greek Caregiver Shield / Profile Modal:', shieldPath);

    console.log('Greek walkthrough completed successfully!');
  } finally {
    await browser.close();
  }
}

runGreekWalkthrough().catch(console.error);
