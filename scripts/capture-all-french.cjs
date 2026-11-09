const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

async function generateAllFrenchScreenshots() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

  // 1. Visit app and set language to 'fr' (French)
  await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });
  await page.evaluate(async () => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('beeyou_lang', 'fr');
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
  });
  await page.reload({ waitUntil: 'networkidle2' });

  // Wait until translator has loaded French ('Accueil' in nav)
  await page.waitForFunction(() => {
    const navText = document.querySelector('nav, [role="navigation"]')?.innerText || '';
    return navText.includes('Accueil');
  }, { timeout: 8000 });

  await new Promise(r => setTimeout(r, 600));

  // SCREEN 1: Home Dashboard in French
  await page.screenshot({ path: `${ARTIFACT_DIR}/french_01_home_dashboard.png` });
  console.log('Saved french_01_home_dashboard.png');

  // SCREEN 2: Dashboard Customizer in French (Spacious Layout)
  await page.evaluate(() => {
    const editBtn = document.querySelector('button[aria-label*="dashboard"], button[title*="dashboard"], button[aria-label*="tableau"], button[title*="tableau"]');
    if (editBtn) editBtn.click();
  });
  await page.waitForSelector('.max-w-4xl', { timeout: 5000 });
  await new Promise(r => setTimeout(r, 600));

  await page.screenshot({ path: `${ARTIFACT_DIR}/french_02_customizer_modal.png` });
  console.log('Saved french_02_customizer_modal.png');

  // Close Customizer
  await page.evaluate(() => {
    const closeBtn = document.querySelector('.max-w-4xl button[aria-label="Close"]');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // SCREEN 3: AAC Communication Board in French
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
    const aacBtn = btns.find(b => b.innerText && (b.innerText.includes('CAA') || b.innerText.includes('AAC')));
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: `${ARTIFACT_DIR}/french_03_aac_communication.png` });
  console.log('Saved french_03_aac_communication.png');

  // SCREEN 4: Visual Schedule & Routines in French
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
    const schedBtn = btns.find(b => b.innerText && (b.innerText.includes('Planning') || b.innerText.includes('Horaire') || b.innerText.includes('Calendrier')));
    if (schedBtn) schedBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: `${ARTIFACT_DIR}/french_04_visual_schedule.png` });
  console.log('Saved french_04_visual_schedule.png');

  // SCREEN 5: Sensory Toolkit in French
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
    const toolBtn = btns.find(b => b.innerText && (b.innerText.includes('Outils') || b.innerText.includes('Boîte')));
    if (toolBtn) toolBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: `${ARTIFACT_DIR}/french_05_sensory_toolkit.png` });
  console.log('Saved french_05_sensory_toolkit.png');

  // SCREEN 6: Caregiver Lock Shield in French
  await page.evaluate(() => {
    const headerBtns = Array.from(document.querySelectorAll('header button'));
    const lockBtn = headerBtns.find(b => b.querySelector('svg.lucide-lock') || b.ariaLabel?.includes('Caregiver') || b.title?.includes('Caregiver'));
    if (lockBtn) lockBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: `${ARTIFACT_DIR}/french_06_caregiver_shield.png` });
  console.log('Saved french_06_caregiver_shield.png');

  await browser.close();
  console.log('All French screenshots completed successfully!');
}

generateAllFrenchScreenshots().catch(console.error);
