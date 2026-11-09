const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runJapaneseWalkthrough() {
  console.log('Launching Chrome for Full Japanese (ja) Walkthrough...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    // Open with ?lang=ja
    await page.goto('http://localhost:3000/?lang=ja&role=child', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'ja');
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

    // Wait until Japanese dictionary is active in DOM
    await page.waitForFunction(() => {
      const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
      return navText.includes('ホーム') || navText.includes('AAC');
    }, { timeout: 8000 });

    await new Promise(r => setTimeout(r, 800));

    // Screen 1: Home Dashboard in Japanese
    const homePath = path.join(ARTIFACT_DIR, 'verify_ja_01_home.png');
    await page.screenshot({ path: homePath });
    console.log('1. Saved Japanese Home Dashboard:', homePath);

    // Screen 2: Dashboard Customizer in Japanese
    console.log('2. Opening Japanese Dashboard Customizer...');
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"]');
      if (editBtn) editBtn.click();
    });
    await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));

    const customizerPath = path.join(ARTIFACT_DIR, 'verify_ja_02_customizer.png');
    await page.screenshot({ path: customizerPath });
    console.log('2. Saved Japanese Dashboard Customizer:', customizerPath);

    // Close Customizer
    await page.evaluate(() => {
      const closeBtn = document.querySelector('.max-w-4xl button[aria-label="Close"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Screen 3: AAC Communication Board in Japanese
    console.log('3. Navigating to Japanese AAC Board...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const aacBtn = btns.find(b => b.innerText && (b.innerText.includes('AAC') || b.innerText.includes('会話')));
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const aacPath = path.join(ARTIFACT_DIR, 'verify_ja_03_aac.png');
    await page.screenshot({ path: aacPath });
    console.log('3. Saved Japanese AAC Board:', aacPath);

    // Screen 4: Visual Schedule & Routines in Japanese
    console.log('4. Navigating to Japanese Schedule...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const schedBtn = btns.find(b => b.innerText && (b.innerText.includes('日課') || b.innerText.includes('予定') || b.innerText.includes('スケジュール')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const schedPath = path.join(ARTIFACT_DIR, 'verify_ja_04_schedule.png');
    await page.screenshot({ path: schedPath });
    console.log('4. Saved Japanese Visual Schedule:', schedPath);

    // Screen 5: Sensory Toolkit in Japanese
    console.log('5. Navigating to Japanese Sensory Toolkit...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const toolBtn = btns.find(b => b.innerText && (b.innerText.includes('ツール') || b.innerText.includes('感覚')));
      if (toolBtn) toolBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const toolKitPath = path.join(ARTIFACT_DIR, 'verify_ja_05_toolkit.png');
    await page.screenshot({ path: toolKitPath });
    console.log('5. Saved Japanese Sensory Toolkit:', toolKitPath);

    // Screen 6: Me & Wellbeing Space in Japanese
    console.log('6. Navigating to Japanese Me & Wellbeing...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const meBtn = btns.find(b => b.innerText && (b.innerText.includes('わたし') || b.innerText.includes('自分') || b.innerText.includes('Me')));
      if (meBtn) meBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const mePath = path.join(ARTIFACT_DIR, 'verify_ja_06_me.png');
    await page.screenshot({ path: mePath });
    console.log('6. Saved Japanese Me & Wellbeing:', mePath);

    // Screen 7: Caregiver Shield / Profile Modal in Japanese
    console.log('7. Triggering Japanese Caregiver Shield...');
    await page.evaluate(() => {
      // Click Profiles in top header
      const topBtns = Array.from(document.querySelectorAll('header button'));
      const profilesBtn = topBtns.find(b => b.innerText && (b.innerText.includes('プロフィール') || b.innerText.includes('Profile')));
      if (profilesBtn) profilesBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const shieldPath = path.join(ARTIFACT_DIR, 'verify_ja_07_caregiver.png');
    await page.screenshot({ path: shieldPath });
    console.log('7. Saved Japanese Caregiver Shield / Profile Modal:', shieldPath);

    console.log('Japanese walkthrough completed successfully!');
  } finally {
    await browser.close();
  }
}

runJapaneseWalkthrough().catch(console.error);
