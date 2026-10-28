const puppeteer = require('puppeteer-core');
const path = require('path');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('--- STARTING ME & WELLBEING SETUP POPUP & EMPTY STATE TEST ---');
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

  console.log('2. Setting fresh state: onboarding done, dashboard setup done, schedule done, tools done, ME setup NOT completed...');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    localStorage.setItem('beeyou_tools_setup_completed', 'true');
    localStorage.removeItem('beeyou_me_setup_completed');
    localStorage.removeItem('beeyou_me_cards_config_v1');
  });

  console.log('3. Reloading page and navigating to Me tab...');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // Navigate specifically to Me nav button
  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('nav button'));
    const meNav = navButtons.find((el) => el.innerText?.trim() === 'Me');
    if (meNav) {
      meNav.click();
    }
  });
  await sleep(1200);

  // Check if modal popped up automatically
  console.log('4. Checking if Me Setup Pop-up opened automatically...');
  const modalInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasTitle = text.includes('What do you want on your Me & Wellbeing tab?');
    const hasSubtitle = text.includes('Choose which cards appear in your Me & Wellbeing section');
    const hasTurnAllOff = text.includes('Turn All OFF');
    const hasTurnAllOn = text.includes('Turn All ON');
    const hasEssential = text.includes('Essential');
    const hasSave = text.includes('Save My Choices');
    const onOffButtons = Array.from(document.querySelectorAll('button')).filter(
      (b) => b.textContent?.trim() === 'ON' || b.textContent?.trim() === 'OFF'
    );
    return {
      hasTitle,
      hasSubtitle,
      hasTurnAllOff,
      hasTurnAllOn,
      hasEssential,
      hasSave,
      onOffCount: onOffButtons.length,
    };
  });

  console.log('Me setup modal verified:', modalInfo);
  if (!modalInfo.hasTitle || !modalInfo.hasSave) {
    throw new Error('Me Setup Pop-up modal did not open or is missing Save button!');
  }

  // Screenshot 1: Me setup pop-up modal
  const shot1 = path.join(artifactDir, 'me_setup_popup_modal.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Screenshot 1 captured:', shot1);

  // 5. Click "Turn All OFF" to test empty Me flow
  console.log('5. Clicking "Turn All OFF" to test empty Me section flow...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const turnOffBtn = buttons.find((b) => b.textContent?.includes('Turn All OFF'));
    if (turnOffBtn) turnOffBtn.click();
  });
  await sleep(400);

  // 6. Click "Save My Choices"
  console.log('6. Clicking "Save My Choices"...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find((b) => b.textContent?.includes('Save My Choices'));
    if (saveBtn) saveBtn.click();
  });
  await sleep(800);

  // 7. Verify empty Me view
  console.log('7. Verifying MeView is empty with calm setup card...');
  const emptyStateInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasEmptyTitle = text.includes('What do you want on your Me & Wellbeing tab?');
    const hasEmptyDesc = text.includes('Your Me & Wellbeing section is currently empty');
    const hasChooseCards = text.includes('Choose Cards');
    const hasTurnAllOn = text.includes('Turn All Cards ON');
    const cardButtons = Array.from(document.querySelectorAll('h3')).map((h) => h.innerText);
    return {
      hasEmptyTitle,
      hasEmptyDesc,
      hasChooseCards,
      hasTurnAllOn,
      cardsVisible: cardButtons,
    };
  });

  console.log('Empty Me state info:', emptyStateInfo);
  if (!emptyStateInfo.hasEmptyTitle || !emptyStateInfo.hasChooseCards) {
    throw new Error('Empty Me state card not found!');
  }

  // Screenshot 2: Empty Me state
  const shot2 = path.join(artifactDir, 'me_empty_initial_state.png');
  await page.screenshot({ path: shot2, fullPage: false });
  console.log('Screenshot 2 captured:', shot2);

  // 8. Click "Choose Cards" from the empty state card
  console.log('8. Clicking "Choose Cards" to open customizer and pick cards...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const chooseBtn = buttons.find((b) => b.textContent?.includes('Choose Cards'));
    if (chooseBtn) chooseBtn.click();
  });
  await sleep(600);

  // 9. Click "Essential" preset (enables feelings, medications, spoon-budget)
  console.log('9. Clicking "Essential" preset in customizer modal...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const essentialBtn = buttons.find((b) => b.textContent?.includes('Essential'));
    if (essentialBtn) essentialBtn.click();
  });
  await sleep(400);

  // 10. Click "Save My Choices"
  console.log('10. Saving chosen cards...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find((b) => b.textContent?.includes('Save My Choices'));
    if (saveBtn) saveBtn.click();
  });
  await sleep(800);

  // 11. Verify customized cards are now visible
  console.log('11. Verifying chosen cards are rendered...');
  const customizedInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasFeelings = text.includes('Feelings & Thermometer');
    const hasMedications = text.includes('Medications & Health');
    const hasSpoons = text.includes('Spoon Theory Stamina Budget');
    return {
      hasFeelings,
      hasMedications,
      hasSpoons,
    };
  });

  console.log('Customized Me view:', customizedInfo);
  if (!customizedInfo.hasFeelings || !customizedInfo.hasMedications || !customizedInfo.hasSpoons) {
    throw new Error('Customized cards not visible in view!');
  }

  // Screenshot 3: Customized Me view
  const shot3 = path.join(artifactDir, 'me_customized_with_cards.png');
  await page.screenshot({ path: shot3, fullPage: false });
  console.log('Screenshot 3 captured:', shot3);

  // 12. Test mobile viewport
  console.log('12. Testing mobile viewport (390 x 844)...');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await sleep(500);

  const shot4 = path.join(artifactDir, 'me_mobile_customized_view.png');
  await page.screenshot({ path: shot4, fullPage: false });
  console.log('Screenshot 4 captured:', shot4);

  await browser.close();
  console.log('--- ALL ME & WELLBEING TESTS PASSED PERFECTLY ---');
}

run().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
