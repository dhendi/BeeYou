const puppeteer = require('puppeteer-core');
const path = require('path');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('--- STARTING ROUTINE ANIMATED WALKTHROUGH PREVIEW TEST ---');
  const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

  const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 850 });

  console.log('1. Navigating to http://localhost:4173 ...');
  await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await sleep(1500);

  console.log('2. Resetting schedule state to trigger setup modal...');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
  });

  console.log('3. Reloading page and navigating to Schedule tab...');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('nav button'));
    const scheduleNav = navButtons.find((el) => el.innerText?.trim() === 'Schedule');
    if (scheduleNav) scheduleNav.click();
  });
  await sleep(1200);

  // Ensure modal is opened
  await page.evaluate(() => {
    const isModalOpen = document.body.innerText.includes('How to Create Your Daily Schedule');
    if (!isModalOpen) {
      const customizeBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.innerText?.includes('Customize Schedule') || b.innerText?.includes('Choose Routines')
      );
      if (customizeBtn) customizeBtn.click();
    }
  });
  await sleep(1000);

  // Verify modal is open
  const modalText = await page.evaluate(() => document.body.innerText);
  console.log('Modal text includes How to Create Your Daily Schedule:', modalText.includes('How to Create Your Daily Schedule'));

  // 1. Capture Scene 1
  console.log('1. Capturing Scene 1 (Tap ＋ New Routine)...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find((b) => b.textContent?.includes('1. Tap ＋'));
    if (btn) btn.click();
  });
  await sleep(800);
  const shot1 = path.join(artifactDir, 'routine_walkthrough_scene1_tap_new.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Scene 1 captured:', shot1);

  // 2. Capture Scene 2
  console.log('2. Capturing Scene 2 (Name & Add Steps)...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find((b) => b.textContent?.includes('2. Add Steps'));
    if (btn) btn.click();
  });
  await sleep(2000); // let steps animate in
  const shot2 = path.join(artifactDir, 'routine_walkthrough_scene2_add_steps.png');
  await page.screenshot({ path: shot2, fullPage: false });
  console.log('Scene 2 captured:', shot2);

  // 3. Capture Scene 3
  console.log('3. Capturing Scene 3 (Set Time & Days)...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find((b) => b.textContent?.includes('3. Time & Save'));
    if (btn) btn.click();
  });
  await sleep(1000);
  const shot3 = path.join(artifactDir, 'routine_walkthrough_scene3_time_save.png');
  await page.screenshot({ path: shot3, fullPage: false });
  console.log('Scene 3 captured:', shot3);

  // 4. Capture Starter Choices tab
  console.log('4. Capturing Starter Choices Tab...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find((b) => b.textContent?.includes('Starter Choices'));
    if (btn) btn.click();
  });
  await sleep(800);
  const shot4 = path.join(artifactDir, 'routine_walkthrough_starter_choices_tab.png');
  await page.screenshot({ path: shot4, fullPage: false });
  console.log('Starter choices captured:', shot4);

  // 5. Mobile Viewport for Walkthrough
  console.log('5. Testing Mobile Viewport (390 x 844)...');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find((b) => b.textContent?.includes('Watch 15s Walkthrough'));
    if (btn) btn.click();
  });
  await sleep(800);
  const shot5 = path.join(artifactDir, 'routine_walkthrough_mobile_view.png');
  await page.screenshot({ path: shot5, fullPage: false });
  console.log('Mobile view captured:', shot5);

  await browser.close();
  console.log('--- ALL WALKTHROUGH SCREENSHOTS CAPTURED ---');
}

run().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
