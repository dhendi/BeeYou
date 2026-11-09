const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 750, height: 950, deviceScaleFactor: 2 });

  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 1500));

  // Navigate to AAC
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_aac_experience_known', 'yes');
    localStorage.setItem('beeyou_user_persona', 'child');
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 1500));

  // Click AAC tab
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const aacBtn = navs.find(b => (b.textContent || '').includes('AAC'));
    if (aacBtn) aacBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // Click "I" tile to trigger sentence predictions
  await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('button'));
    const iTile = tiles.find(b => b.innerText && b.innerText.trim().startsWith('I\nPERSON') || b.innerText.trim() === 'I');
    if (iTile) iTile.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const info = await page.evaluate(() => {
    const track = document.querySelector('[class*="touch-pan-x"]');
    if (!track) return { found: false };
    return {
      found: true,
      scrollWidth: track.scrollWidth,
      clientWidth: track.clientWidth,
      scrollLeft: track.scrollLeft,
      childrenCount: track.children.length,
      hasLeftChevron: !!document.querySelector('button[aria-label="Scroll left"]'),
      hasRightChevron: !!document.querySelector('button[aria-label="Scroll right"]'),
    };
  });
  console.log('Track info:', JSON.stringify(info, null, 2));

  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/verify_aac_predictions_current.png' });
  await browser.close();
})();
