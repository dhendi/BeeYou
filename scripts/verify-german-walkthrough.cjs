const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runGermanWalkthrough() {
  console.log('Launching Chrome for Full German (de) Walkthrough...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    // Open with ?lang=de
    await page.goto('http://localhost:3000/?lang=de&role=child', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'de');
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

    // Wait until German dictionary is active in DOM
    await page.waitForFunction(() => {
      const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
      return navText.includes('Start') || navText.includes('UK');
    }, { timeout: 8000 });

    await new Promise(r => setTimeout(r, 800));

    // Screen 1: Home Dashboard in German
    const homePath = path.join(ARTIFACT_DIR, 'verify_de_01_home.png');
    await page.screenshot({ path: homePath });
    console.log('1. Saved German Home Dashboard:', homePath);

    // Screen 2: Dashboard Customizer in German
    console.log('2. Opening German Dashboard Customizer...');
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"]');
      if (editBtn) editBtn.click();
    });
    await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));

    const customizerPath = path.join(ARTIFACT_DIR, 'verify_de_02_customizer.png');
    await page.screenshot({ path: customizerPath });
    console.log('2. Saved German Dashboard Customizer:', customizerPath);

    // Close Customizer
    await page.evaluate(() => {
      const closeBtn = document.querySelector('.max-w-4xl button[aria-label="Close"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Screen 3: AAC Communication Board in German
    console.log('3. Navigating to German AAC Board (UK)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const aacBtn = btns.find(b => b.innerText && (b.innerText.includes('UK') || b.innerText.includes('AAC')));
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const aacPath = path.join(ARTIFACT_DIR, 'verify_de_03_aac.png');
    await page.screenshot({ path: aacPath });
    console.log('3. Saved German AAC Board:', aacPath);

    // Screen 4: Visual Schedule & Routines in German
    console.log('4. Navigating to German Schedule...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const schedBtn = btns.find(b => b.innerText && (b.innerText.includes('Tagesplan') || b.innerText.includes('Ablauf') || b.innerText.includes('Plan')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const schedPath = path.join(ARTIFACT_DIR, 'verify_de_04_schedule.png');
    await page.screenshot({ path: schedPath });
    console.log('4. Saved German Visual Schedule:', schedPath);

    // Screen 5: Sensory Toolkit in German
    console.log('5. Navigating to German Sensory Toolkit...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const toolBtn = btns.find(b => b.innerText && (b.innerText.includes('Werkzeuge') || b.innerText.includes('Sensorik') || b.innerText.includes('Tools')));
      if (toolBtn) toolBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const toolKitPath = path.join(ARTIFACT_DIR, 'verify_de_05_toolkit.png');
    await page.screenshot({ path: toolKitPath });
    console.log('5. Saved German Sensory Toolkit:', toolKitPath);

    // Screen 6: Me & Wellbeing Space in German
    console.log('6. Navigating to German Me & Wellbeing...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const meBtn = btns.find(b => b.innerText && (b.innerText.includes('Ich') || b.innerText.includes('Me') || b.innerText.includes('Moi')));
      if (meBtn) meBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const mePath = path.join(ARTIFACT_DIR, 'verify_de_06_me.png');
    await page.screenshot({ path: mePath });
    console.log('6. Saved German Me & Wellbeing:', mePath);

    // Screen 7: Caregiver Shield / Portal Access
    console.log('7. Triggering German Caregiver Shield...');
    await page.evaluate(() => {
      // Click Profiles in top header
      const topBtns = Array.from(document.querySelectorAll('header button'));
      const profilesBtn = topBtns.find(b => b.innerText && (b.innerText.includes('Profile') || b.innerText.includes('Profil') || b.innerText.includes('Perfiles')));
      if (profilesBtn) profilesBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const shieldPath = path.join(ARTIFACT_DIR, 'verify_de_07_caregiver.png');
    await page.screenshot({ path: shieldPath });
    console.log('7. Saved German Caregiver Shield / Profile Modal:', shieldPath);

    console.log('German walkthrough completed successfully!');
  } finally {
    await browser.close();
  }
}

runGermanWalkthrough().catch(console.error);
