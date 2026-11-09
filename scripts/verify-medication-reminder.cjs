const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  console.log('Testing Mobile Viewport (390x844)...');
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1500);

  console.log('Dispatching beeyou_open_medication_modal...');
  await page.evaluate(() => {
    sessionStorage.setItem('beeyou_medication_modal_auto_add', 'true');
    window.dispatchEvent(new CustomEvent('beeyou_open_medication_modal'));
  });
  await sleep(2000);

  // If form not open yet, also try clicking + Add Medication button
  await page.evaluate(() => {
    const form = document.querySelector('form');
    if (!form) {
      const btns = Array.from(document.querySelectorAll('button'));
      const addBtn = btns.find(b => b.textContent.includes('Add Medication') || b.textContent.includes('Add First Medication'));
      if (addBtn) addBtn.click();
    }
  });
  await sleep(1000);

  const rects = await page.evaluate(() => {
    const form = document.querySelector('form');
    const timeInput = document.querySelector('input[type="time"]');
    const numberInput = document.querySelector('input[placeholder="e.g. 30"]');
    const unitSelect = document.querySelector('select');
    if (!form || !timeInput) return null;
    return {
      form: { left: form.getBoundingClientRect().left, right: form.getBoundingClientRect().right, width: form.getBoundingClientRect().width },
      timeInput: { left: timeInput.getBoundingClientRect().left, right: timeInput.getBoundingClientRect().right, width: timeInput.getBoundingClientRect().width },
      numberInput: numberInput ? { left: numberInput.getBoundingClientRect().left, right: numberInput.getBoundingClientRect().right, width: numberInput.getBoundingClientRect().width } : null,
      unitSelect: unitSelect ? { left: unitSelect.getBoundingClientRect().left, right: unitSelect.getBoundingClientRect().right, width: unitSelect.getBoundingClientRect().width } : null,
    };
  });
  console.log('Element rects on mobile:', JSON.stringify(rects, null, 2));

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_medication_fixed_mobile.png') });
  console.log('Saved verify_medication_fixed_mobile.png');

  // TEST 2: Desktop Viewport (1000x800)
  console.log('Testing Desktop Viewport (1000x800)...');
  const pageDesktop = await browser.newPage();
  await pageDesktop.setViewport({ width: 1000, height: 800, deviceScaleFactor: 1.5 });

  await pageDesktop.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_theme', 'theme-bee');
  });

  await pageDesktop.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await sleep(1500);

  await pageDesktop.evaluate(() => {
    sessionStorage.setItem('beeyou_medication_modal_auto_add', 'true');
    window.dispatchEvent(new CustomEvent('beeyou_open_medication_modal'));
  });
  await sleep(2000);

  await pageDesktop.evaluate(() => {
    const form = document.querySelector('form');
    if (!form) {
      const btns = Array.from(document.querySelectorAll('button'));
      const addBtn = btns.find(b => b.textContent.includes('Add Medication') || b.textContent.includes('Add First Medication'));
      if (addBtn) addBtn.click();
    }
  });
  await sleep(1000);

  await pageDesktop.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_medication_fixed_desktop.png') });
  console.log('Saved verify_medication_fixed_desktop.png');

  await browser.close();
  console.log('Done.');
})();
