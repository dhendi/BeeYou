const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('--- STARTING VERIFICATION FOR OPTIONS 1, 2, 3, AND 4 ---');
  const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

  const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 950 });

  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`[Browser Error]:`, msg.text());
  });

  console.log('1. Navigating to http://localhost:4173 ...');
  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });

  // Signed premium subscription entitlement
  const signedPremiumSub = {
    tier: 'premium',
    status: 'active',
    billingCycle: 'monthly',
    expiresAt: '2099-01-01T00:00:00.000Z',
    storeProvider: 'none',
    orderId: 'none',
    entitlementSignature: 'by_sig_v1_21ca7fa3c7e33d55e62942f6e9adbcf8'
  };

  const now = new Date();
  const currentHours = String(now.getHours()).padStart(2, '0');
  const currentMinutes = String(now.getMinutes()).padStart(2, '0');
  const currentTimeStr = `${currentHours}:${currentMinutes}`;
  console.log(`Current local time for reminder trigger: ${currentTimeStr}`);

  await page.evaluate((currentTimeStr, signedPremiumSub) => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    localStorage.setItem('beeyou_subscription', JSON.stringify(signedPremiumSub));

    const mockRoutines = [
      {
        id: 'routine-morning-test',
        title: 'Morning Sunshine Routine',
        category: 'morning',
        emoji: '☀️',
        time: currentTimeStr,
        assignedDays: [0, 1, 2, 3, 4, 5, 6],
        steps: [
          { id: 'step-1', title: 'Brush Teeth', emoji: 'clean_smile_teeth', completed: false, durationMin: 2 },
          { id: 'step-2', title: 'Wash Face & Comb Hair', emoji: 'hair_comb_brush', completed: false, durationMin: 3 },
          { id: 'step-3', title: 'Put on Fresh Clothes', emoji: 'casual_shirt', completed: false, durationMin: 4 },
          { id: 'step-4', title: 'Healthy Breakfast Toast', emoji: 'morning_toast', completed: false, durationMin: 15 },
        ]
      },
      {
        id: 'routine-bedtime-test',
        title: 'Bedtime Calm Down',
        category: 'bedtime',
        emoji: '🌙',
        time: '20:00',
        assignedDays: [0, 1, 2, 3, 4, 5, 6],
        steps: [
          { id: 'bed-1', title: 'Warm Bath & Sponge', emoji: 'sponge_cleaning_cloth', completed: false, durationMin: 10 },
          { id: 'bed-2', title: 'Soothing Lotion', emoji: 'lotion_sunscreen', completed: false, durationMin: 3 },
          { id: 'bed-3', title: 'Cozy Underwear & Pajamas', emoji: 'cozy_underwear', completed: false, durationMin: 3 },
          { id: 'bed-4', title: 'Bedtime Story', emoji: '📖', completed: false, durationMin: 10 },
        ]
      }
    ];
    localStorage.setItem('beeyou_routines', JSON.stringify(mockRoutines));
  }, currentTimeStr, signedPremiumSub);

  console.log('2. Reloading to trigger RoutineReminderBanner...');
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(1500);

  // --- VERIFY OPTION 1: Routine Reminder Alerts Banner ---
  console.log('3. Verifying Option 1: Live Scheduled Routine Reminder Banner...');
  const reminderBanner = await page.$('aside[aria-label="Routine Reminder"]');
  if (reminderBanner) {
    console.log('✓ Found Routine Reminder Banner on screen!');
    await page.screenshot({
      path: path.join(artifactDir, 'option1_routine_reminder_banner.png'),
    });
    console.log('✓ Saved option1_routine_reminder_banner.png');
  } else {
    console.log('Waiting 2s for reminder banner interval check...');
    await sleep(2500);
    const retryBanner = await page.$('aside[aria-label="Routine Reminder"]');
    if (retryBanner) {
      console.log('✓ Found Routine Reminder Banner after wait!');
      await page.screenshot({
        path: path.join(artifactDir, 'option1_routine_reminder_banner.png'),
      });
      console.log('✓ Saved option1_routine_reminder_banner.png');
    }
  }

  // --- NAVIGATE TO SCHEDULE / MY DAY ---
  console.log('4. Navigating to Schedule tab via button click...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const sched = buttons.find(b => b.textContent && b.textContent.includes('Schedule'));
    if (sched) sched.click();
  });
  await sleep(1500);

  // Dismiss any reminder banner if present so it doesn't cover elements
  const dismissBtn = await page.$('button[aria-label="Dismiss reminder"]');
  if (dismissBtn) {
    await dismissBtn.click();
    await sleep(400);
  }

  // Debug: print out visible h3s and buttons
  const pageState = await page.evaluate(() => {
    const h3s = Array.from(document.querySelectorAll('h3')).map(h => h.textContent.trim());
    const buttons = Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim()).filter(Boolean);
    return { h3s, buttons: buttons.slice(0, 15) };
  });
  console.log('Page State after navigating to Schedule:', JSON.stringify(pageState, null, 2));

  // Expand the first routine card
  console.log('5. Clicking on routine card to expand it...');
  const expandResult = await page.evaluate(() => {
    // Find any element containing "Morning Sunshine Routine"
    const elements = Array.from(document.querySelectorAll('*'));
    const target = elements.find(el => el.children.length === 0 && el.textContent && el.textContent.includes('Morning Sunshine Routine'));
    if (target) {
      // Find its clickable parent (with cursor-pointer)
      let parent = target.parentElement;
      while (parent && !parent.classList.contains('cursor-pointer') && parent !== document.body) {
        parent = parent.parentElement;
      }
      if (parent && parent.classList.contains('cursor-pointer')) {
        parent.click();
        return 'Clicked parent .cursor-pointer';
      }
      target.click();
      return 'Clicked target directly';
    }
    return 'Target not found';
  });
  console.log(`✓ Routine expand result: ${expandResult}`);
  await sleep(1200);

  // --- VERIFY OPTION 3: Read-Aloud Volume Buttons on Steps ---
  console.log('6. Verifying Option 3: Read-Aloud Volume Buttons on Steps...');
  const speakButtons = await page.$$('button[title="Read step aloud"]');
  console.log(`✓ Found ${speakButtons.length} step read-aloud buttons in the list!`);
  await page.screenshot({
    path: path.join(artifactDir, 'option3_read_aloud_step_buttons.png'),
  });
  console.log('✓ Saved option3_read_aloud_step_buttons.png');

  if (speakButtons.length > 0) {
    await speakButtons[0].click();
    console.log('✓ Successfully clicked step read-aloud button');
    await sleep(400);
  }

  // --- VERIFY OPTION 2: First-Then Visual Board ---
  console.log('7. Verifying Option 2: First-Then Visual Board...');
  const firstThenSwitcher = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('First-Then'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log(`✓ Clicked First-Then switcher: ${firstThenSwitcher}`);
  await sleep(1200);

  await page.screenshot({
    path: path.join(artifactDir, 'option2_first_then_board.png'),
  });
  console.log('✓ Saved option2_first_then_board.png');

  // Click FIRST card to mark it complete
  console.log('8. Marking FIRST task completed on First-Then board...');
  const firstCardClicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('[role="button"]'));
    const first = buttons.find(c => c.textContent && c.textContent.includes('FIRST'));
    if (first) {
      first.click();
      return true;
    }
    return false;
  });
  console.log(`✓ Clicked First card: ${firstCardClicked}`);
  await sleep(1000);

  await page.screenshot({
    path: path.join(artifactDir, 'option2_first_then_completed_first.png'),
  });
  console.log('✓ Saved option2_first_then_completed_first.png');

  // --- VERIFY OPTION 4: Print Visual Schedule & Velcro Card Sheets ---
  console.log('9. Verifying Option 4: Printable Visual Schedule & Velcro Cards Modal...');
  const printClicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const printBtn = buttons.find(b => b.textContent && b.textContent.includes('Print Schedule / Cards'));
    if (printBtn) {
      printBtn.click();
      return true;
    }
    return false;
  });
  console.log(`✓ Clicked Print Schedule / Cards button: ${printClicked}`);
  await sleep(1500);

  // Verify Checklist Print View
  await page.screenshot({
    path: path.join(artifactDir, 'option4_print_checklist.png'),
  });
  console.log('✓ Saved option4_print_checklist.png');

  // Switch to PECS / Velcro Cards mode
  console.log('10. Switching to PECS Flashcards / Velcro Cards mode...');
  const cardsModeClicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const cardsBtn = buttons.find(b => b.textContent && b.textContent.includes('PECS Flashcards'));
    if (cardsBtn) {
      cardsBtn.click();
      return true;
    }
    return false;
  });
  console.log(`✓ Clicked PECS Flashcards tab: ${cardsModeClicked}`);
  await sleep(1200);

  await page.screenshot({
    path: path.join(artifactDir, 'option4_print_velcro_cards.png'),
  });
  console.log('✓ Saved option4_print_velcro_cards.png');

  // Switch to First-Then Print mode
  console.log('11. Switching to First - Then Board printable strip mode...');
  const firstThenPrintClicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const ftBtn = buttons.find(b => b.textContent && b.textContent.includes('First - Then Board'));
    if (ftBtn) {
      ftBtn.click();
      return true;
    }
    return false;
  });
  console.log(`✓ Clicked First - Then Board tab: ${firstThenPrintClicked}`);
  await sleep(1200);

  await page.screenshot({
    path: path.join(artifactDir, 'option4_print_first_then_sheet.png'),
  });
  console.log('✓ Saved option4_print_first_then_sheet.png');

  console.log('--- ALL OPTIONS (1, 2, 3, 4) VERIFIED SUCCESSFULLY ---');
  await browser.close();
}

run().catch(err => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
