const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  // Viewport matching tablet/desktop
  await page.setViewport({ width: 950, height: 850 });

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await sleep(1000);

  // Set demo forever premium account & bypass all onboarding
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_toolkit_customized', 'true');
    localStorage.setItem('beeyou_toolkit_cards_config_v1', JSON.stringify([
      { id: 'calm-paint', enabled: true, order: 0 },
      { id: 'fidgets', enabled: true, order: 1 }
    ]));
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_guide_seen_tools', 'true');
    localStorage.setItem('beeyou_guide_seen_tools_default', 'true');
    localStorage.setItem('beeyou_guide_seen_tools_fam-demo-2026', 'true');
    localStorage.setItem('beeyou_guide_seen_tools_Lucas', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      subscriptionTier: 'premium',
      childProfile: { name: 'Lucas', ageGroup: 'kid', interests: [], pronouns: '', pin: '' }
    }));
  });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);
  await page.keyboard.press('Escape');
  await sleep(300);

  // Navigate to Toolkit tab
  console.log('Navigating to Toolkit tab...');
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const t = navs.find(b => (b.textContent || '').includes('Toolkit'));
    if (t) t.click();
  });
  await sleep(1200);

  // Click Calm Paint card
  console.log('Clicking Calm Paint & Doodle card...');
  const cardClicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const card = buttons.find(b => (b.textContent || '').includes('Calm Paint') || (b.textContent || '').includes('Sensory Art'));
    if (card) { card.click(); return true; }
    return false;
  });
  console.log('Calm Paint card clicked:', cardClicked);
  await sleep(1500);

  // Check if modal is visible
  const modalVisible = await page.evaluate(() => {
    const header = document.querySelector('header');
    return header && header.innerText.includes('Calm Paint');
  });
  console.log('Calm Paint modal visible:', modalVisible);

  // Capture Screenshot 1: Default state (Sky Blue selected, concentric ring, clickable brush sizes)
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_calm_paint_initial.png') });
  console.log('Saved verify_calm_paint_initial.png');

  // Click on a different color (Ocean Cyan or Lavender Dream)
  console.log('Clicking Lavender Dream color swatch...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('footer button'));
    const target = buttons.find(b => (b.getAttribute('title') || '').includes('Lavender') || (b.getAttribute('title') || '').includes('Purple'));
    if (target) target.click();
  });
  await sleep(500);

  // Capture Screenshot 2: Lavender selected (checking concentric ring alignment)
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_calm_paint_lavender.png') });
  console.log('Saved verify_calm_paint_lavender.png');

  // Click on Bold (24px) preset
  console.log('Clicking Bold brush preset...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('footer button'));
    const boldBtn = buttons.find(b => (b.getAttribute('title') || '').includes('Bold'));
    if (boldBtn) boldBtn.click();
  });
  await sleep(400);

  // Click on Brush Size Popover / Slider Toggle
  console.log('Opening Brush Size Popover...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('footer button'));
    const popoverBtn = buttons.find(b => (b.getAttribute('title') || '').includes('Adjust Brush Size') || (b.textContent || '').includes('px'));
    if (popoverBtn) popoverBtn.click();
  });
  await sleep(500);

  // Capture Screenshot 3: Popover open with 4 cards, slider, plus/minus, live preview dot
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_calm_paint_brush_popover.png') });
  console.log('Saved verify_calm_paint_brush_popover.png');

  // Click Jumbo preset in popover
  console.log('Clicking Jumbo preset card inside popover...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('div button'));
    const jumboCard = buttons.find(b => (b.textContent || '').includes('Jumbo'));
    if (jumboCard) jumboCard.click();
  });
  await sleep(400);

  // Capture Screenshot 4: Jumbo selected in popover
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_calm_paint_jumbo.png') });
  console.log('Saved verify_calm_paint_jumbo.png');

  await browser.close();
  console.log('All verification screenshots captured successfully!');
})();
