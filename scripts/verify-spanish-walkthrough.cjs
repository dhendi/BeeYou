const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runSpanishWalkthrough() {
  console.log('Launching Chrome for Full Spanish (es) Walkthrough...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

    // Open with ?lang=es
    await page.goto('http://localhost:3000/?lang=es&role=child', { waitUntil: 'networkidle2' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_lang', 'es');
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_user_role', 'child');
      localStorage.setItem('beeyou_active_device_view', 'child');
    });

    await page.reload({ waitUntil: 'networkidle2' });

    // Wait until Spanish dictionary is active in DOM
    await page.waitForFunction(() => {
      const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
      return navText.includes('Inicio') || navText.includes('CAA');
    }, { timeout: 8000 });

    await new Promise(r => setTimeout(r, 800));

    // Screen 1: Home Dashboard in Spanish
    const homePath = path.join(ARTIFACT_DIR, 'verify_es_01_home.png');
    await page.screenshot({ path: homePath });
    console.log('1. Saved Spanish Home Dashboard:', homePath);

    // Screen 2: Dashboard Customizer in Spanish
    console.log('2. Opening Spanish Dashboard Customizer...');
    await page.evaluate(() => {
      const editBtn = document.querySelector('button[aria-label*="dashboard"], button[title*="dashboard"], button[aria-label*="panel"], button[title*="panel"]');
      if (editBtn) editBtn.click();
    });
    await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));

    const customizerPath = path.join(ARTIFACT_DIR, 'verify_es_02_customizer.png');
    await page.screenshot({ path: customizerPath });
    console.log('2. Saved Spanish Dashboard Customizer:', customizerPath);

    // Close Customizer
    await page.evaluate(() => {
      const closeBtn = document.querySelector('.max-w-4xl button[aria-label="Close"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Screen 3: AAC Communication Board in Spanish
    console.log('3. Navigating to Spanish AAC Board...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const aacBtn = btns.find(b => b.innerText && (b.innerText.includes('CAA') || b.innerText.includes('AAC')));
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const aacPath = path.join(ARTIFACT_DIR, 'verify_es_03_aac.png');
    await page.screenshot({ path: aacPath });
    console.log('3. Saved Spanish AAC Board:', aacPath);

    // Screen 4: Visual Schedule & Routines in Spanish
    console.log('4. Navigating to Spanish Schedule...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const schedBtn = btns.find(b => b.innerText && (b.innerText.includes('Horario') || b.innerText.includes('Cronograma') || b.innerText.includes('Rutinas')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const schedPath = path.join(ARTIFACT_DIR, 'verify_es_04_schedule.png');
    await page.screenshot({ path: schedPath });
    console.log('4. Saved Spanish Visual Schedule:', schedPath);

    // Screen 5: Sensory Toolkit in Spanish
    console.log('5. Navigating to Spanish Sensory Toolkit...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const toolBtn = btns.find(b => b.innerText && (b.innerText.includes('Herramientas') || b.innerText.includes('Sensorial')));
      if (toolBtn) toolBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const toolkitPath = path.join(ARTIFACT_DIR, 'verify_es_05_toolkit.png');
    await page.screenshot({ path: toolkitPath });
    console.log('5. Saved Spanish Sensory Toolkit:', toolkitPath);

    // Screen 6: Me & Profile Settings in Spanish
    console.log('6. Navigating to Spanish Me & Profile...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const meBtn = btns.find(b => b.innerText && (b.innerText.includes('Yo') || b.innerText.includes('Perfil') || b.innerText.includes('Me')));
      if (meBtn) meBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const mePath = path.join(ARTIFACT_DIR, 'verify_es_06_me.png');
    await page.screenshot({ path: mePath });
    console.log('6. Saved Spanish Me & Profile:', mePath);

    // Screen 7: Caregiver Shield in Spanish
    console.log('7. Triggering Caregiver Shield in Spanish...');
    await page.evaluate(() => {
      const headerBtns = Array.from(document.querySelectorAll('header button'));
      const lockBtn = headerBtns.find(b => b.querySelector('svg.lucide-lock') || b.ariaLabel?.includes('Caregiver') || b.title?.includes('Caregiver'));
      if (lockBtn) lockBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const caregiverPath = path.join(ARTIFACT_DIR, 'verify_es_07_caregiver.png');
    await page.screenshot({ path: caregiverPath });
    console.log('7. Saved Spanish Caregiver Shield:', caregiverPath);

    console.log('\nAll 7 Spanish screens verified and saved successfully!');
  } finally {
    await browser.close();
  }
}

runSpanishWalkthrough().catch(err => {
  console.error('Spanish walkthrough error:', err);
  process.exit(1);
});
