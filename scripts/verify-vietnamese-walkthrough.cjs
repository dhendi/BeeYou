const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runVietnameseWalkthrough() {
  console.log('Launching Chrome for Full Vietnamese (vi) Walkthrough...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    // Open with ?lang=vi
    await page.goto('http://localhost:3000/?lang=vi&role=child', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'vi');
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

    // Wait until Vietnamese dictionary is active in DOM
    await page.waitForFunction(() => {
      const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
      return navText.includes('Trang chủ') || navText.includes('AAC');
    }, { timeout: 8000 });

    await new Promise(r => setTimeout(r, 800));

    // Screen 1: Home Dashboard in Vietnamese
    const homePath = path.join(ARTIFACT_DIR, 'verify_vi_01_home.png');
    await page.screenshot({ path: homePath });
    console.log('1. Saved Vietnamese Home Dashboard:', homePath);

    // Screen 2: Dashboard Customizer in Vietnamese
    console.log('2. Opening Vietnamese Dashboard Customizer...');
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label="Edit and customize dashboard layout"]');
      if (editBtn) editBtn.click();
    });
    await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));

    const customizerPath = path.join(ARTIFACT_DIR, 'verify_vi_02_customizer.png');
    await page.screenshot({ path: customizerPath });
    console.log('2. Saved Vietnamese Dashboard Customizer:', customizerPath);

    // Close Customizer
    await page.evaluate(() => {
      const closeBtn = document.querySelector('.max-w-4xl button[aria-label="Close"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Screen 3: AAC Communication Board in Vietnamese
    console.log('3. Navigating to Vietnamese AAC Board...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const aacBtn = btns.find(b => b.innerText && (b.innerText.includes('AAC') || b.innerText.includes('Giao tiếp')));
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const aacPath = path.join(ARTIFACT_DIR, 'verify_vi_03_aac.png');
    await page.screenshot({ path: aacPath });
    console.log('3. Saved Vietnamese AAC Board:', aacPath);

    // Screen 4: Visual Schedule & Routines in Vietnamese
    console.log('4. Navigating to Vietnamese Schedule...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const schedBtn = btns.find(b => b.innerText && (b.innerText.includes('Lịch trình') || b.innerText.includes('Schedule')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const schedulePath = path.join(ARTIFACT_DIR, 'verify_vi_04_schedule.png');
    await page.screenshot({ path: schedulePath });
    console.log('4. Saved Vietnamese Visual Schedule:', schedulePath);

    // Screen 5: Sensory Toolkit in Vietnamese
    console.log('5. Navigating to Vietnamese Sensory Toolkit...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const toolsBtn = btns.find(b => b.innerText && (b.innerText.includes('Công cụ') || b.innerText.includes('Toolkit') || b.innerText.includes('Tools')));
      if (toolsBtn) toolsBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const toolsPath = path.join(ARTIFACT_DIR, 'verify_vi_05_toolkit.png');
    await page.screenshot({ path: toolsPath });
    console.log('5. Saved Vietnamese Sensory Toolkit:', toolsPath);

    // Screen 6: Me & Wellbeing in Vietnamese
    console.log('6. Navigating to Vietnamese Me & Wellbeing...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const meBtn = btns.find(b => b.innerText && (b.innerText.includes('Tôi') || b.innerText.includes('Me')));
      if (meBtn) meBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const mePath = path.join(ARTIFACT_DIR, 'verify_vi_06_me.png');
    await page.screenshot({ path: mePath });
    console.log('6. Saved Vietnamese Me & Wellbeing:', mePath);

    // Screen 7: Caregiver Switcher / WhosUsingModal in Vietnamese
    console.log('7. Triggering Vietnamese Caregiver Shield...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const profileBtn = btns.find(b => b.innerText && (b.innerText.includes('Hồ sơ') || b.innerText.includes('Profile')));
      if (profileBtn) profileBtn.click();
    });
    await new Promise(r => setTimeout(r, 1200));

    const caregiverPath = path.join(ARTIFACT_DIR, 'verify_vi_07_caregiver.png');
    await page.screenshot({ path: caregiverPath });
    console.log('7. Saved Vietnamese Caregiver Shield / Profile Modal:', caregiverPath);

    console.log('Vietnamese walkthrough completed successfully!');
  } finally {
    await browser.close();
  }
}

runVietnameseWalkthrough().catch(err => {
  console.error('Error during Vietnamese walkthrough:', err);
  process.exit(1);
});
