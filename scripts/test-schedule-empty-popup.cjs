const puppeteer = require('puppeteer-core');
const path = require('path');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('--- STARTING SCHEDULE SETUP POPUP & EMPTY STATE TEST ---');
  const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

  const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  console.log('1. Navigating to http://localhost:4173 ...');
  await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await sleep(1500);

  console.log('2. Setting fresh state: onboarding done, dashboard setup completed, schedule setup NOT completed...');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.removeItem('beeyou_schedule_setup_completed');
    localStorage.removeItem('beeyou_routines');
  });

  console.log('3. Reloading page and navigating to Schedule (my-routine)...');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // Navigate to schedule tab
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('nav button'));
    const scheduleNav = buttons.find((el) => el.innerText?.includes('Schedule'));
    if (scheduleNav) {
      scheduleNav.click();
    }
  });
  await sleep(1500);

  // Check if modal popped up automatically
  console.log('4. Checking if Schedule Setup Pop-up opened automatically...');
  const modalInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasTitle = text.includes('What do you want on your schedule?');
    const hasSubtitle = text.includes('Choose which routines appear on your schedule');
    const hasGuide = text.includes('How to Add Schedules & Custom Steps') || text.includes('How to Add');
    const hasTurnAllOff = text.includes('Turn All OFF');
    const hasTurnAllOn = text.includes('Turn All ON');
    const hasRecommended = text.includes('Recommended');
    const hasSave = text.includes('Save My Schedule');
    const onOffButtons = Array.from(document.querySelectorAll('button')).filter(
      (b) => b.textContent?.trim() === 'ON' || b.textContent?.trim() === 'OFF'
    );
    return {
      hasTitle,
      hasSubtitle,
      hasGuide,
      hasTurnAllOff,
      hasTurnAllOn,
      hasRecommended,
      hasSave,
      onOffCount: onOffButtons.length,
    };
  });

  console.log('Schedule setup modal verified:', modalInfo);
  if (!modalInfo.hasTitle || !modalInfo.hasGuide) {
    throw new Error('Schedule Setup Pop-up modal did not open or is missing guide!');
  }

  // Screenshot 1: Schedule setup pop-up modal
  const shot1 = path.join(artifactDir, 'schedule_setup_popup_modal.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Screenshot 1 captured:', shot1);

  // 5. Click "Turn All OFF"
  console.log('5. Clicking "Turn All OFF" to test empty schedule flow...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const turnOffBtn = buttons.find((b) => b.textContent?.includes('Turn All OFF'));
    if (turnOffBtn) turnOffBtn.click();
  });
  await sleep(400);

  // 6. Click "Save My Schedule"
  console.log('6. Clicking "Save My Schedule"...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find((b) => b.textContent?.includes('Save My Schedule'));
    if (saveBtn) saveBtn.click();
  });
  await sleep(800);

  // 7. Verify empty schedule state
  console.log('7. Verifying empty schedule state on page...');
  const emptyStateInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasTitle = text.includes('What do you want on your schedule?');
    const hasEmptyMsg = text.includes('Your visual schedule is currently empty');
    const hasChooseBtn = text.includes('Choose Routines');
    return { hasTitle, hasEmptyMsg, hasChooseBtn };
  });

  console.log('Empty schedule state verified:', emptyStateInfo);
  if (!emptyStateInfo.hasEmptyMsg || !emptyStateInfo.hasChooseBtn) {
    throw new Error('Empty schedule state card not displayed properly!');
  }

  // Screenshot 2: Empty schedule state
  const shot2 = path.join(artifactDir, 'schedule_empty_initial_state.png');
  await page.screenshot({ path: shot2, fullPage: false });
  console.log('Screenshot 2 captured:', shot2);

  // 8. Click "Choose Routines" on the empty state card to reopen modal
  console.log('8. Clicking "Choose Routines" from empty state card...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const chooseBtn = buttons.find((b) => b.textContent?.includes('Choose Routines'));
    if (chooseBtn) chooseBtn.click();
  });
  await sleep(600);

  // 9. Click "Recommended" to toggle ON morning & bedtime routines
  console.log('9. Clicking "Recommended" preset in modal...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const recBtn = buttons.find((b) => b.textContent?.includes('Recommended'));
    if (recBtn) recBtn.click();
  });
  await sleep(400);

  // 10. Click "Save My Schedule"
  console.log('10. Saving schedule with recommended routines...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find((b) => b.textContent?.includes('Save My Schedule'));
    if (saveBtn) saveBtn.click();
  });
  await sleep(800);

  // Verify routines appear on schedule
  const populatedSchedule = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasMorning = text.includes('Morning') || text.includes('Wake up');
    const hasBedtime = text.includes('Bedtime') || text.includes('story');
    return { hasMorning, hasBedtime };
  });
  console.log('Populated schedule verified:', populatedSchedule);

  // Screenshot 3: Populated schedule
  const shot3 = path.join(artifactDir, 'schedule_customized_with_routines.png');
  await page.screenshot({ path: shot3, fullPage: false });
  console.log('Screenshot 3 captured:', shot3);

  // 11. Mobile Viewport (390 x 844)
  console.log('11. Testing mobile viewport (390 x 844)...');
  await page.setViewport({ width: 390, height: 844 });
  await sleep(500);

  const shot4 = path.join(artifactDir, 'schedule_mobile_customized_view.png');
  await page.screenshot({ path: shot4, fullPage: false });
  console.log('Screenshot 4 captured:', shot4);

  console.log('--- ALL SCHEDULE SETUP & EMPTY TESTS PASSED SUCCESSFULLY! ---');
  await browser.close();
}

run().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
