const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  await page.goto('http://localhost:3000/?lang=el', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_language', 'el');
    localStorage.setItem('beeyou_dashboard_guide_dismissed', 'true');
    localStorage.setItem('beeyou_schedule_guide_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_guide_seen_dashboard', 'true');
    localStorage.setItem('beeyou_guide_seen_aac', 'true');
    localStorage.setItem('beeyou_guide_seen_tools', 'true');
    localStorage.setItem('beeyou_guide_seen_me', 'true');
  });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1000));
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 500));

  // Find and click the Schedule nav button in bottom dock
  await page.evaluate(() => {
    const allButtons = Array.from(document.querySelectorAll('button'));
    const progBtn = allButtons.find(b => b.textContent && b.textContent.trim().startsWith('Πρόγραμμα'));
    if (progBtn) progBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  await page.screenshot({ path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/test_greek_routine_current.png' });
  await browser.close();
  console.log('Done capturing Greek routine view');
})();
