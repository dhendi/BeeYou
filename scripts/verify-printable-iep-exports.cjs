const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runPrintableVerification() {
  console.log('Testing Printable IEP / SLP Clinical PDF Exports & Visual Schedules...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1024, height: 1100, deviceScaleFactor: 2 });

    await page.goto('http://localhost:3000/?role=child', { waitUntil: 'domcontentloaded' });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
      localStorage.setItem('beeyou_guide_seen_home', 'true');
      localStorage.setItem('beeyou_guide_seen_schedule', 'true');
      localStorage.setItem('beeyou_guide_seen_tools', 'true');
      localStorage.setItem('beeyou_guide_seen_me', 'true');
      localStorage.setItem('beeyou_dashboard_tour_seen', 'true');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_family_account', JSON.stringify({ email: 'demo@beeyou.app', familyCode: 'BEE-DEMO' }));
      localStorage.setItem('beeyou_subscription', JSON.stringify({ isDemoLifetime: true, tier: 'premium', status: 'active', expiresAt: '2099-12-31T23:59:59.999Z' }));

      const demoRoutines = [
        {
          id: 'routine-morning',
          title: 'Morning Routine',
          category: 'morning',
          emoji: 'sun',
          time: '08:00 AM',
          steps: [
            { id: 's1', title: 'Wake up gently', emoji: 'sun', durationMin: 5, instruction: 'Stretch and take 3 deep breaths' },
            { id: 's2', title: 'Drink warm water', emoji: 'water', durationMin: 3, instruction: 'Sip slowly and hydrate' },
            { id: 's3', title: 'Brush teeth & wash face', emoji: 'sparkles', durationMin: 4, instruction: '2 minutes brushing' },
            { id: 's4', title: 'Put on cozy clothes', emoji: 'shirt', durationMin: 5, instruction: 'Pick soft comfortable clothes' },
            { id: 's5', title: 'Healthy breakfast', emoji: 'apple', durationMin: 20, instruction: 'Enjoy oatmeal and fruit' }
          ]
        }
      ];
      localStorage.setItem('beeyou_routines', JSON.stringify(demoRoutines));
      localStorage.setItem('beeyou_routines_customized', 'true');
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
      localStorage.setItem('beeyou_active_tab', 'schedule');
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1200));

    // Open Schedule tab and trigger print modal
    console.log('1. Opening Print Modal...');
    await page.evaluate(() => {
      const navBtns = Array.from(document.querySelectorAll('nav button, [role="navigation"] button, footer button'));
      const schedBtn = navBtns.find(b => b.innerText && (b.innerText.includes('Schedule') || b.innerText.includes('Routines')));
      if (schedBtn) schedBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    // Click Print button on schedule view
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const printBtn = buttons.find(b => b.innerText && b.innerText.includes('Print'));
      if (printBtn) {
        printBtn.click();
      }
    });

    await page.waitForSelector('.print-schedule-root', { timeout: 6000 });
    await new Promise(r => setTimeout(r, 800));

    // Screen 1: Default Checklist Mode
    const checklistPath = path.join(ARTIFACT_DIR, 'print_01_checklist_mode.png');
    await page.screenshot({ path: checklistPath });
    console.log('1. Saved Printable Checklist Mode:', checklistPath);

    // Screen 2: Switch to First-Then Board
    console.log('2. Switching to First-Then Board...');
    await page.evaluate(() => {
      const modeBtns = Array.from(document.querySelectorAll('.print-schedule-root button'));
      const firstThenBtn = modeBtns.find(b => b.innerText && b.innerText.includes('First'));
      if (firstThenBtn) firstThenBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const firstThenPath = path.join(ARTIFACT_DIR, 'print_02_first_then_board.png');
    await page.screenshot({ path: firstThenPath });
    console.log('2. Saved Printable First-Then Board:', firstThenPath);

    // Screen 3: Switch to PECS Flashcards
    console.log('3. Switching to PECS Flashcards...');
    await page.evaluate(() => {
      const modeBtns = Array.from(document.querySelectorAll('.print-schedule-root button'));
      const cardsBtn = modeBtns.find(b => b.innerText && (b.innerText.includes('Flashcards') || b.innerText.includes('PECS')));
      if (cardsBtn) cardsBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const pecsPath = path.join(ARTIFACT_DIR, 'print_03_pecs_flashcards.png');
    await page.screenshot({ path: pecsPath });
    console.log('3. Saved Printable PECS Flashcards:', pecsPath);

    // Screen 4: Switch to Clinical IEP & SLP Progress Documentation
    console.log('4. Switching to Clinical IEP Report...');
    await page.evaluate(() => {
      const modeBtns = Array.from(document.querySelectorAll('.print-schedule-root button'));
      const iepBtn = modeBtns.find(b => b.innerText && (b.innerText.includes('IEP') || b.innerText.includes('Doctor')));
      if (iepBtn) iepBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const iepPath = path.join(ARTIFACT_DIR, 'print_04_iep_clinical_report.png');
    await page.screenshot({ path: iepPath });
    console.log('4. Saved Printable IEP Clinical Report:', iepPath);

    console.log('Printable verification completed successfully!');
  } finally {
    await browser.close();
  }
}

runPrintableVerification().catch(err => {
  console.error('Error during printable verification:', err);
  process.exit(1);
});
