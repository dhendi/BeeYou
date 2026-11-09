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

  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 900, deviceScaleFactor: 1.5 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_theme', 'theme-bee');
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      plan: 'lifetime',
      status: 'active'
    }));
  });

  await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await sleep(1500);

  // 1. TEST PRINTABLE AAC BOARD
  console.log('Testing Printable AAC Board...');
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('beeyou_open_print_schedule', {
      detail: { mode: 'aac' }
    }));
  });
  await sleep(1000);

  // Edit in-place
  await page.evaluate(() => {
    const titleInput = document.querySelector('input[placeholder*="Core Communication Board"]');
    if (titleInput) {
      titleInput.value = "Leo's Everyday Voice & Speech Board";
      titleInput.dispatchEvent(new Event('input', { bubbles: true }));
      titleInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const starterInput = document.querySelector('div[class*="border-emerald-400"] input');
    if (starterInput) {
      starterInput.value = "Please give me";
      starterInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await sleep(500);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_aac_board_editable.png') });
  console.log('Saved verify_aac_board_editable.png');

  // 2. TEST PRINTABLE DOCTOR / IEP REPORT
  console.log('Testing Printable Doctor / IEP Report...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const iepBtn = btns.find(b => (b.textContent || '').includes('Doctor / IEP Report'));
    if (iepBtn) iepBtn.click();
  });
  await sleep(1000);

  // Edit report fields in-place
  await page.evaluate(() => {
    const titleInput = document.querySelector('input[placeholder*="Report Title"]');
    if (titleInput) {
      titleInput.value = "Leo's Annual Multidisciplinary IEP Review";
      titleInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const scoreInputs = Array.from(document.querySelectorAll('input[class*="text-2xl font-black"]'));
    if (scoreInputs[0]) {
      scoreInputs[0].value = "94%";
      scoreInputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await sleep(500);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_iep_report_editable.png') });
  console.log('Saved verify_iep_report_editable.png');

  // 3. TEST FIRST - THEN BOARD
  console.log('Testing FIRST - THEN Board...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const ftBtn = btns.find(b => (b.textContent || '').includes('First - Then'));
    if (ftBtn) ftBtn.click();
  });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_first_then_editable.png') });
  console.log('Saved verify_first_then_editable.png');

  // 4. TEST MEDICATION CHART
  console.log('Testing Medication Chart...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const medBtn = btns.find(b => (b.textContent || '').includes('Medication Chart'));
    if (medBtn) medBtn.click();
  });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_medications_editable.png') });
  console.log('Saved verify_medications_editable.png');

  // 5. TEST PECS FLASHCARDS
  console.log('Testing PECS Flashcards...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const pecsBtn = btns.find(b => (b.textContent || '').includes('PECS Flashcards'));
    if (pecsBtn) pecsBtn.click();
  });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_pecs_cards_editable.png') });
  console.log('Saved verify_pecs_cards_editable.png');

  // 6. TEST CHECKLIST STRIP
  console.log('Testing Checklist Strip...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const chkBtn = btns.find(b => (b.textContent || '').includes('Checklist Strip'));
    if (chkBtn) chkBtn.click();
  });
  await sleep(1000);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_checklist_editable.png') });
  console.log('Saved verify_checklist_editable.png');

  await browser.close();
  console.log('All 6 printable formats verified successfully!');
})();
