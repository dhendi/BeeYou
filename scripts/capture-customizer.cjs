const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await page.goto('http://localhost:3000/?role=child', { waitUntil: 'networkidle2' });

  await page.evaluate(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
  });

  // Open customizer
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const customizeBtn = buttons.find(b => 
      b.textContent.includes('Customize') || 
      b.textContent.includes('Personnaliser') ||
      b.getAttribute('aria-label')?.includes('Customize') ||
      b.getAttribute('title')?.includes('Customize')
    );
    if (customizeBtn) customizeBtn.click();
  });

  await new Promise(r => setTimeout(r, 1000));

  await page.screenshot({ 
    path: 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/current_customizer_mobile.png' 
  });
  console.log('Saved current_customizer_mobile.png');
  await browser.close();
})();
