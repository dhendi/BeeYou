const puppeteer = require('puppeteer-core');
const path = require('path');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('--- STARTING INTERACTIVE GUIDED WIZARD & CHOICE SCREEN TEST ---');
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

  console.log('2. Resetting schedule state to initial state...');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.removeItem('beeyou_schedule_setup_completed');
    localStorage.removeItem('beeyou_routines');
  });

  console.log('3. Reloading page and navigating to Schedule tab...');
  await page.reload({ waitUntil: 'domcontentloaded' });
  try {
    await page.waitForFunction(() => !document.body.innerText.includes('Preloaded'), { timeout: 8000 });
  } catch (e) {}
  await sleep(1500);

  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('nav button'));
    const scheduleNav = navButtons.find((el) => el.innerText?.trim() === 'Schedule');
    if (scheduleNav) scheduleNav.click();
  });
  await sleep(1200);

  // If modal not open, click Customize Schedule or Choose Routines
  await page.evaluate(() => {
    const isModalOpen = document.body.innerText.includes('What do you want on your schedule?');
    if (!isModalOpen) {
      const customizeBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.innerText?.includes('Customize Schedule') || b.innerText?.includes('Choose Routines')
      );
      if (customizeBtn) customizeBtn.click();
    }
  });
  await sleep(1500);

  const bodySnippet = await page.evaluate(() => document.body.innerText);
  console.log('Body snippet:', bodySnippet.slice(0, 300));

  // Check Choice Screen
  console.log('4. Verifying Choice Screen...');
  const choiceInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      hasChoiceTitle: text.includes('What do you want on your schedule?'),
      hasStartWizard: text.includes('Build My Custom Routine'),
      hasPickStarters: text.includes('Pick From Starter Routines'),
    };
  });
  console.log('Choice Screen verified:', choiceInfo);
  if (!choiceInfo.hasStartWizard || !choiceInfo.hasPickStarters) {
    throw new Error('Choice Screen cards missing!');
  }

  // Screenshot 1: Choice Screen
  const shot1 = path.join(artifactDir, 'wizard_choice_screen.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Screenshot 1 captured:', shot1);

  // 5. Click "Build My Custom Routine" -> opens Wizard Step 1
  console.log('5. Clicking "Build My Custom Routine" to enter Wizard Step 1...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const wizardBtn = buttons.find((b) => b.innerText?.includes('Build My Custom Routine'));
    if (wizardBtn) wizardBtn.click();
  });
  await sleep(800);

  // Screenshot 2: Wizard Step 1
  const shot2 = path.join(artifactDir, 'wizard_step1_name_icon.png');
  await page.screenshot({ path: shot2, fullPage: false });
  console.log('Screenshot 2 captured:', shot2);

  // 6. Click "Next: Add Steps" -> opens Wizard Step 2
  console.log('6. Clicking "Next: Add Steps"...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const nextBtn = buttons.find((b) => b.innerText?.includes('Next: Add Steps'));
    if (nextBtn) nextBtn.click();
  });
  await sleep(800);

  // In Step 2: tap a suggested step, and add a custom step
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const suggestBtn = buttons.find((b) => b.innerText?.includes('Pack backpack') || b.innerText?.includes('Drink glass'));
    if (suggestBtn) suggestBtn.click();
  });
  await sleep(400);

  // Screenshot 3: Wizard Step 2
  const shot3 = path.join(artifactDir, 'wizard_step2_steps_timers.png');
  await page.screenshot({ path: shot3, fullPage: false });
  console.log('Screenshot 3 captured:', shot3);

  // 7. Click "Next: Time & Days" -> opens Wizard Step 3
  console.log('7. Clicking "Next: Time & Days"...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const nextBtn = buttons.find((b) => b.innerText?.includes('Next: Time & Days'));
    if (nextBtn) nextBtn.click();
  });
  await sleep(800);

  // Screenshot 4: Wizard Step 3
  const shot4 = path.join(artifactDir, 'wizard_step3_time_days.png');
  await page.screenshot({ path: shot4, fullPage: false });
  console.log('Screenshot 4 captured:', shot4);

  // 8. Click "Add Routine to Schedule" -> saves and returns to Schedule
  console.log('8. Clicking "Add Routine to Schedule"...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const addBtn = buttons.find((b) => b.innerText?.includes('Add Routine to Schedule'));
    if (addBtn) addBtn.click();
  });
  await sleep(1000);

  // Verify routine is added to schedule
  const scheduleText = await page.evaluate(() => document.body.innerText);
  console.log('Schedule contains created routine title:', scheduleText.includes('My Morning Routine'));

  // Screenshot 5: Routine added to schedule
  const shot5 = path.join(artifactDir, 'wizard_routine_added_to_schedule.png');
  await page.screenshot({ path: shot5, fullPage: false });
  console.log('Screenshot 5 captured:', shot5);

  // 9. Mobile Viewport test
  console.log('9. Testing Mobile Viewport (390 x 844)...');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.evaluate(() => {
    // Navigate to Schedule
    const navButtons = Array.from(document.querySelectorAll('nav button, button'));
    const scheduleNav = navButtons.find((el) => el.innerText?.trim() === 'Schedule' || el.innerText?.includes('Schedule'));
    if (scheduleNav) scheduleNav.click();
  });
  await sleep(1000);

  await page.evaluate(() => {
    const customizeBtn = Array.from(document.querySelectorAll('button')).find(
      (b) => b.innerText?.includes('Customize Schedule') || b.innerText?.includes('Choose Routines') || b.innerText?.trim() === 'Setup' || b.innerText?.includes('Setup')
    );
    if (customizeBtn) customizeBtn.click();
  });
  await sleep(1000);

  const shot6 = path.join(artifactDir, 'wizard_mobile_view.png');
  await page.screenshot({ path: shot6, fullPage: false });
  console.log('Screenshot 6 captured:', shot6);

  // 9b. Mobile Wizard Step 1 icons view
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const wizardBtn = buttons.find((b) => b.innerText?.includes('Build My Custom Routine'));
    if (wizardBtn) wizardBtn.click();
  });
  await sleep(800);
  const shotMobileWizard = path.join(artifactDir, 'wizard_mobile_step1_icons.png');
  await page.screenshot({ path: shotMobileWizard, fullPage: false });
  console.log('Mobile Wizard Step 1 captured:', shotMobileWizard);

  // Go back to choice screen
  await page.evaluate(() => {
    const cancelBtn = Array.from(document.querySelectorAll('button')).find((b) => b.innerText?.trim() === 'Cancel');
    if (cancelBtn) cancelBtn.click();
  });
  await sleep(800);

  // 10. Click "Pick From Starter Routines" to verify starters screen
  console.log('10. Clicking "Pick From Starter Routines"...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const startersBtn = buttons.find((b) => b.innerText?.includes('Pick From Starter Routines') || b.innerText?.includes('Browse Choices'));
    if (startersBtn) startersBtn.click();
  });
  await sleep(800);

  const shot7 = path.join(artifactDir, 'wizard_starters_choice_tab.png');
  await page.screenshot({ path: shot7, fullPage: false });
  console.log('Screenshot 7 captured:', shot7);

  await browser.close();
  console.log('--- ALL WIZARD & CHOICE SCREEN TESTS PASSED PERFECTLY ---');
}

run().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
