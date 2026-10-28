const puppeteer = require('puppeteer-core');
const path = require('path');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('--- STARTING TOOLS SETUP POPUP & EMPTY STATE TEST ---');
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

  console.log('2. Setting fresh state: onboarding done, dashboard setup done, schedule setup done, TOOLS setup NOT completed...');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    localStorage.removeItem('beeyou_tools_setup_completed');
    localStorage.removeItem('beeyou_toolkit_cards_config_v1');
  });

  console.log('3. Reloading page and navigating to Toolkit tab...');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // Navigate to toolkit tab
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('nav button, button'));
    const toolkitNav = buttons.find((el) => el.innerText?.trim() === 'Toolkit' || el.innerText?.includes('Toolkit'));
    if (toolkitNav) {
      toolkitNav.click();
    }
  });
  await sleep(1200);

  // Check if modal popped up automatically
  console.log('4. Checking if Tools Setup Pop-up opened automatically...');
  const modalInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasTitle = text.includes('What do you want on your tools?');
    const hasSubtitle = text.includes('Choose which tools appear in your toolkit');
    const hasTurnAllOff = text.includes('Turn All OFF');
    const hasTurnAllOn = text.includes('Turn All ON');
    const hasEssential = text.includes('Essential');
    const hasSave = text.includes('Save My Tools');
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

  console.log('Tools setup modal verified:', modalInfo);
  if (!modalInfo.hasTitle || !modalInfo.hasSave) {
    throw new Error('Tools Setup Pop-up modal did not open or is missing Save button!');
  }

  // Screenshot 1: Tools setup pop-up modal
  const shot1 = path.join(artifactDir, 'tools_setup_popup_modal.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Screenshot 1 captured:', shot1);

  // 5. Click "Turn All OFF" to test empty tools flow
  console.log('5. Clicking "Turn All OFF" to test empty tools flow...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const turnOffBtn = buttons.find((b) => b.textContent?.includes('Turn All OFF'));
    if (turnOffBtn) turnOffBtn.click();
  });
  await sleep(400);

  // 6. Click "Save My Tools"
  console.log('6. Clicking "Save My Tools"...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find((b) => b.textContent?.includes('Save My Tools'));
    if (saveBtn) saveBtn.click();
  });
  await sleep(800);

  // 7. Verify empty tools view
  console.log('7. Verifying ToolsView is empty with calm setup card...');
  const emptyStateInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasEmptyTitle = text.includes('What do you want on your tools?');
    const hasEmptyDesc = text.includes('Your tools library is currently empty');
    const hasChooseTools = text.includes('Choose Tools');
    const hasTurnAllOn = text.includes('Turn All Tools ON');
    const cardButtons = Array.from(document.querySelectorAll('h3')).map((h) => h.innerText);
    return {
      hasEmptyTitle,
      hasEmptyDesc,
      hasChooseTools,
      hasTurnAllOn,
      toolCardsVisible: cardButtons,
    };
  });

  console.log('Empty tools state info:', emptyStateInfo);
  if (!emptyStateInfo.hasEmptyTitle || !emptyStateInfo.hasChooseTools) {
    throw new Error('Empty Tools state card not found!');
  }

  // Screenshot 2: Empty Tools state
  const shot2 = path.join(artifactDir, 'tools_empty_initial_state.png');
  await page.screenshot({ path: shot2, fullPage: false });
  console.log('Screenshot 2 captured:', shot2);

  // 8. Click "Choose Tools" from the empty state card
  console.log('8. Clicking "Choose Tools" to open customizer and pick tools...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const chooseBtn = buttons.find((b) => b.textContent?.includes('Choose Tools'));
    if (chooseBtn) chooseBtn.click();
  });
  await sleep(600);

  // 9. Click "Essential" preset (enables Fidgets, Breathing, Visual Timer)
  console.log('9. Clicking "Essential" preset in customizer modal...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const essentialBtn = buttons.find((b) => b.textContent?.includes('Essential'));
    if (essentialBtn) essentialBtn.click();
  });
  await sleep(400);

  // 10. Click "Save My Tools"
  console.log('10. Saving chosen tools...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find((b) => b.textContent?.includes('Save My Tools'));
    if (saveBtn) saveBtn.click();
  });
  await sleep(800);

  // 11. Verify customized tools are now visible
  console.log('11. Verifying chosen tools are rendered...');
  const customizedInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasFidgets = text.includes('Digital Fidget Toys');
    const hasBreathing = text.includes('Deep Sensory Breathing');
    const hasTimer = text.includes('Visual Countdown Timer');
    return {
      hasFidgets,
      hasBreathing,
      hasTimer,
    };
  });

  console.log('Customized tools view:', customizedInfo);
  if (!customizedInfo.hasFidgets || !customizedInfo.hasBreathing || !customizedInfo.hasTimer) {
    throw new Error('Customized tools not visible in view!');
  }

  // Screenshot 3: Customized tools view
  const shot3 = path.join(artifactDir, 'tools_customized_with_cards.png');
  await page.screenshot({ path: shot3, fullPage: false });
  console.log('Screenshot 3 captured:', shot3);

  // 12. Test mobile viewport
  console.log('12. Testing mobile viewport (390 x 844)...');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await sleep(500);

  const shot4 = path.join(artifactDir, 'tools_mobile_customized_view.png');
  await page.screenshot({ path: shot4, fullPage: false });
  console.log('Screenshot 4 captured:', shot4);

  await browser.close();
  console.log('--- ALL TOOLS TESTS PASSED PERFECTLY ---');
}

run().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
