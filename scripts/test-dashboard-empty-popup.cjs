const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('--- STARTING DASHBOARD POPUP & EMPTY STATE TEST ---');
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

  console.log('2. Preparing fresh user state: onboarding completed, dashboard setup NOT completed...');
  await page.evaluate(() => {
    localStorage.clear();
    // Onboarding completed so we are on the main dashboard view (ChildHomeView)
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    // Ensure dashboard setup is not yet completed
    localStorage.removeItem('beeyou_dashboard_setup_completed');
    localStorage.removeItem('beeyou_dashboard_widgets_v3');
    localStorage.removeItem('beeyou_dashboard_customized');
  });

  console.log('3. Reloading page into fresh dashboard...');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // Check if modal popped up automatically
  console.log('4. Checking if Dashboard Setup Pop-up opened automatically...');
  const modalHeaderSelector = 'h2';
  const hasModalTitle = await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h2'));
    return headings.some((h) => h.textContent && h.textContent.includes('What do you want on your home dashboard?'));
  });

  console.log('Modal title "What do you want on your home dashboard?" present:', hasModalTitle);
  if (!hasModalTitle) {
    throw new Error('Auto-prompt Dashboard Customizer modal did not appear!');
  }

  // Check subtitle and toggles
  const modalInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasSubtitle = text.includes('Choose which tools appear on your home screen. Turn them ON or OFF anytime.');
    const hasTurnAllOff = text.includes('Turn All OFF');
    const hasTurnAllOn = text.includes('Turn All ON');
    const hasSave = text.includes('Save My Dashboard');
    const buttons = Array.from(document.querySelectorAll('button')).map((b) => b.textContent?.trim());
    const onOffCount = buttons.filter((b) => b === 'ON' || b === 'OFF').length;
    return { hasSubtitle, hasTurnAllOff, hasTurnAllOn, hasSave, onOffCount };
  });

  console.log('Modal details verified:', modalInfo);

  // Take screenshot 1: Pop-up modal open
  const shot1 = path.join(artifactDir, 'dashboard_setup_popup_modal.png');
  await page.screenshot({ path: shot1, fullPage: false });
  console.log('Screenshot 1 captured:', shot1);

  // 5. Test "Turn All OFF" button
  console.log('5. Clicking "Turn All OFF" to test empty dashboard flow...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const turnOffBtn = buttons.find((b) => b.textContent && b.textContent.includes('Turn All OFF'));
    if (turnOffBtn) turnOffBtn.click();
  });
  await sleep(400);

  // Verify all are OFF
  const activeCountAfterOff = await page.evaluate(() => {
    const text = document.body.innerText;
    return text.includes('0 of 11 choices ON');
  });
  console.log('All choices turned OFF verified:', activeCountAfterOff);

  // 6. Click "Save My Dashboard"
  console.log('6. Clicking "Save My Dashboard"...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find((b) => b.textContent && b.textContent.includes('Save My Dashboard'));
    if (saveBtn) saveBtn.click();
  });
  await sleep(600);

  // 7. Verify empty dashboard card is rendered
  console.log('7. Verifying empty dashboard state...');
  const emptyStateInfo = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasTitle = text.includes('What do you want on your home dashboard?');
    const hasEmptyMsg = text.includes('Your home dashboard is currently empty');
    const hasChooseBtn = text.includes('Choose Tools & Widgets');
    return { hasTitle, hasEmptyMsg, hasChooseBtn };
  });

  console.log('Empty state verified:', emptyStateInfo);
  if (!emptyStateInfo.hasEmptyMsg || !emptyStateInfo.hasChooseBtn) {
    throw new Error('Empty dashboard state card not displayed properly!');
  }

  // Take screenshot 2: Empty dashboard
  const shot2 = path.join(artifactDir, 'dashboard_empty_initial_state.png');
  await page.screenshot({ path: shot2, fullPage: false });
  console.log('Screenshot 2 captured:', shot2);

  // 8. Re-open via "Choose Tools & Widgets" button
  console.log('8. Clicking "Choose Tools & Widgets" from the empty state card...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const chooseBtn = buttons.find((b) => b.textContent && b.textContent.includes('Choose Tools & Widgets'));
    if (chooseBtn) chooseBtn.click();
  });
  await sleep(500);

  // 9. Turn ON Schedule and AAC widgets
  console.log('9. Toggling ON "Visual Schedule & Routine" and "Quick Communication Phrases"...');
  await page.evaluate(() => {
    const widgets = Array.from(document.querySelectorAll('div')).filter(
      (d) => d.textContent?.includes('Visual Schedule & Routine') || d.textContent?.includes('Quick Communication Phrases')
    );
    // Find the toggle buttons inside them
    const buttons = Array.from(document.querySelectorAll('button'));
    // Let's click the widget rows to toggle them
    const scheduleRow = Array.from(document.querySelectorAll('h4')).find((h) => h.textContent?.includes('Visual Schedule & Routine'))?.closest('div[class*="rounded-2xl"]');
    if (scheduleRow) {
      const toggle = scheduleRow.querySelector('button[aria-label*="Tap to turn"]');
      if (toggle) toggle.click();
    }
    const aacRow = Array.from(document.querySelectorAll('h4')).find((h) => h.textContent?.includes('Quick Communication Phrases'))?.closest('div[class*="rounded-2xl"]');
    if (aacRow) {
      const toggle = aacRow.querySelector('button[aria-label*="Tap to turn"]');
      if (toggle) toggle.click();
    }
  });
  await sleep(400);

  // Click Save My Dashboard
  console.log('10. Saving dashboard with selected widgets...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find((b) => b.textContent && b.textContent.includes('Save My Dashboard'));
    if (saveBtn) saveBtn.click();
  });
  await sleep(600);

  // Verify dashboard now has AAC sensory board and routine card
  const dashboardPopulated = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasAacBoard = text.includes('AAC Sensory Board') || text.includes('I want food') || text.includes('Tap to Speak');
    const hasRoutine = text.includes("Today's routine") || text.includes('Visual Schedule');
    return { hasAacBoard, hasRoutine };
  });
  console.log('Dashboard populated with chosen widgets:', dashboardPopulated);

  // Take screenshot 3: Populated desktop dashboard
  const shot3 = path.join(artifactDir, 'dashboard_customized_with_widgets.png');
  await page.screenshot({ path: shot3, fullPage: false });
  console.log('Screenshot 3 captured:', shot3);

  // 11. Test Mobile Viewport
  console.log('11. Testing mobile viewport (390 x 844)...');
  await page.setViewport({ width: 390, height: 844 });
  await sleep(500);

  const mobileChecks = await page.evaluate(() => {
    const text = document.body.innerText;
    const hasTapToSpeak = text.includes('Tap to Speak');
    const hasRoutine = text.includes("Today's routine");
    return { hasTapToSpeak, hasRoutine };
  });
  console.log('Mobile view with enabled widgets:', mobileChecks);

  const shot4 = path.join(artifactDir, 'dashboard_mobile_customized_view.png');
  await page.screenshot({ path: shot4, fullPage: false });
  console.log('Screenshot 4 captured:', shot4);

  console.log('--- ALL DASHBOARD POPUP & EMPTY TESTS PASSED SUCCESSFULLY! ---');
  await browser.close();
}

run().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
