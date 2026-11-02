const puppeteer = require('puppeteer-core');
const path = require('path');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runTest() {
  console.log('[TEST] Launching Chrome via puppeteer-core...');
  const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log('[PAGE ERROR]', msg.text());
    }
  });

  try {
    // TEST 1: Fresh clean profile -> Me Tab must be completely EMPTY (0 cards)
    console.log('\n--- TEST 1: Fresh Profile Initialization ---');
    await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await sleep(1000);

    // Set clean storage
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_user_persona', 'adult');
      localStorage.setItem('beeyou_user_role', 'caregiver');
      localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
      localStorage.setItem('beeyou_tools_setup_completed', 'true');
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await sleep(1200);

    // Navigate to "Me" tab
    console.log('[TEST] Clicking "Me" tab in bottom navigation...');
    await page.evaluate(() => {
      const navButtons = Array.from(document.querySelectorAll('nav button, div[role="navigation"] button, footer button, button'));
      const meBtn = navButtons.find(b => b.textContent && b.textContent.trim().includes('Me'));
      if (meBtn) meBtn.click();
      else throw new Error('Me navigation button not found');
    });

    await sleep(1200);

    // Check count badge and empty state
    const test1Result = await page.evaluate(() => {
      const heading = document.querySelector('h1');
      const badge = heading?.parentElement?.querySelector('span');
      const badgeCount = badge ? badge.textContent.trim() : null;
      
      const emptyTitle = Array.from(document.querySelectorAll('h2')).find(h => 
        h.textContent.includes('What do you want on your Me & Wellbeing tab?')
      );
      
      // Count feature action cards (should be 0)
      const actionCards = document.querySelectorAll('div.grid > button');

      return {
        headingText: heading?.textContent?.trim(),
        badgeCount,
        hasEmptyState: !!emptyTitle,
        actionCardCount: actionCards.length
      };
    });

    console.log('[TEST 1 RESULTS]', test1Result);
    if (test1Result.badgeCount !== '0') throw new Error(`Expected badge count '0', got '${test1Result.badgeCount}'`);
    if (!test1Result.hasEmptyState) throw new Error('Expected empty state container to be visible');
    if (test1Result.actionCardCount !== 0) throw new Error(`Expected 0 action cards, got ${test1Result.actionCardCount}`);
    console.log('✅ TEST 1 PASSED: Me tab starts 100% empty with 0 cards and clean empty state UI.');

    // Screenshot of the clean empty state
    const artifactDir = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';
    const shot1 = path.join(artifactDir, 'me_clean_empty_state.png');
    await page.screenshot({ path: shot1, fullPage: false });
    console.log('📸 Empty state screenshot saved:', shot1);

    // TEST 2: Legacy purge test (simulate a user who previously loaded the app when all 8 were default enabled)
    console.log('\n--- TEST 2: Legacy 8-Card Auto-Purge Test ---');
    await page.evaluate(() => {
      const legacyAllCards = [
        { id: 'about-me', enabled: true },
        { id: 'communication-passport', enabled: true },
        { id: 'feelings', enabled: true },
        { id: 'medications', enabled: true },
        { id: 'evening-reflection', enabled: true },
        { id: 'cycle-tracker', enabled: true },
        { id: 'mood-journal', enabled: true },
        { id: 'spoon-budget', enabled: true },
      ];
      localStorage.setItem('beeyou_me_cards_config_v1', JSON.stringify(legacyAllCards));
      localStorage.removeItem('beeyou_me_customized');
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await sleep(1200);

    // Navigate to "Me" tab
    await page.evaluate(() => {
      const navButtons = Array.from(document.querySelectorAll('nav button, button'));
      const meBtn = navButtons.find(b => b.textContent && b.textContent.trim().includes('Me'));
      if (meBtn) meBtn.click();
    });
    await sleep(1200);

    const test2Result = await page.evaluate(() => {
      const heading = document.querySelector('h1');
      const badge = heading?.parentElement?.querySelector('span');
      const emptyTitle = Array.from(document.querySelectorAll('h2')).find(h => 
        h.textContent.includes('What do you want on your Me & Wellbeing tab?')
      );
      const actionCards = document.querySelectorAll('div.grid > button');

      return {
        badgeCount: badge?.textContent?.trim(),
        hasEmptyState: !!emptyTitle,
        actionCardCount: actionCards.length
      };
    });

    console.log('[TEST 2 RESULTS]', test2Result);
    if (test2Result.badgeCount !== '0') throw new Error(`Expected badge count '0' after purge, got '${test2Result.badgeCount}'`);
    if (!test2Result.hasEmptyState) throw new Error('Expected empty state to be rendered after legacy purge');
    if (test2Result.actionCardCount !== 0) throw new Error(`Expected 0 action cards after legacy purge, got ${test2Result.actionCardCount}`);
    console.log('✅ TEST 2 PASSED: Legacy 8-card config is automatically purged to pristine empty state.');

    // TEST 3: User customizes cards -> Selects 2 cards
    console.log('\n--- TEST 3: User Customization (Enabling 2 cards) ---');
    // Click "Choose Cards" button in empty state
    await page.evaluate(() => {
      const chooseBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Choose Cards'));
      if (chooseBtn) chooseBtn.click();
      else throw new Error('Choose Cards button not found');
    });
    await sleep(800);

    // In modal, toggle 2 cards: "About Me" and "Feelings & Thermometer" with render gap
    await page.evaluate(() => {
      const modal = document.querySelector('div[role="dialog"]');
      if (!modal) throw new Error('Customizer modal not open');
      const aboutMe = modal.querySelector('div[data-card-id="about-me"]');
      if (!aboutMe) throw new Error('Could not find about-me row');
      aboutMe.click();
    });
    await sleep(400);

    await page.evaluate(() => {
      const modal = document.querySelector('div[role="dialog"]');
      if (!modal) throw new Error('Customizer modal not open');
      const feelings = modal.querySelector('div[data-card-id="feelings"]');
      if (!feelings) throw new Error('Could not find feelings row');
      feelings.click();
    });
    await sleep(400);
    await sleep(400);

    // Save choices
    await page.evaluate(() => {
      const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Save My Choices'));
      if (saveBtn) saveBtn.click();
      else throw new Error('Save My Choices button not found');
    });
    await sleep(800);

    const test3Result = await page.evaluate(() => {
      const heading = document.querySelector('h1');
      const badge = heading?.parentElement?.querySelector('span');
      const actionCards = document.querySelectorAll('div.grid > button');

      return {
        badgeCount: badge?.textContent?.trim(),
        actionCardCount: actionCards.length
      };
    });

    console.log('[TEST 3 RESULTS]', test3Result);
    if (test3Result.badgeCount !== '2') throw new Error(`Expected badge count '2', got '${test3Result.badgeCount}'`);
    if (test3Result.actionCardCount !== 2) throw new Error(`Expected 2 action cards, got ${test3Result.actionCardCount}`);
    console.log('✅ TEST 3 PASSED: Customizer enabled exactly 2 cards, displaying badge 2 and 2 cards.');

    // TEST 4: "Turn All Cards ON" from customizer or banner
    console.log('\n--- TEST 4: Turn All Cards ON & Turn All OFF ---');
    // Open customizer
    await page.evaluate(() => {
      const customizeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Customize'));
      if (customizeBtn) customizeBtn.click();
    });
    await sleep(600);

    // Click "Turn All ON"
    await page.evaluate(() => {
      const turnAllOnBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Turn All ON'));
      if (turnAllOnBtn) turnAllOnBtn.click();
      else throw new Error('Turn All ON button not found');
    });
    await sleep(400);

    // Click "Save My Choices"
    await page.evaluate(() => {
      const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Save My Choices'));
      if (saveBtn) saveBtn.click();
      else throw new Error('Save My Choices button not found');
    });
    await sleep(1000);

    const allOnResult = await page.evaluate(() => {
      const heading = document.querySelector('h1');
      const badge = heading?.parentElement?.querySelector('span');
      const actionCards = document.querySelectorAll('div.grid > button');
      return {
        badgeCount: badge?.textContent?.trim(),
        actionCardCount: actionCards.length
      };
    });
    console.log('[ALL ON RESULT]', allOnResult);
    if (allOnResult.badgeCount !== '8') throw new Error(`Expected badge '8', got '${allOnResult.badgeCount}'`);
    if (allOnResult.actionCardCount !== 8) throw new Error(`Expected 8 action cards, got ${allOnResult.actionCardCount}`);

    // Now open customizer again and click "Turn All OFF"
    await page.evaluate(() => {
      const customizeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Customize'));
      if (customizeBtn) customizeBtn.click();
    });
    await sleep(600);

    await page.evaluate(() => {
      const turnAllOffBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Turn All OFF'));
      if (turnAllOffBtn) turnAllOffBtn.click();
      else throw new Error('Turn All OFF button not found');
    });
    await sleep(400);

    await page.evaluate(() => {
      const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Save My Choices'));
      if (saveBtn) saveBtn.click();
      else throw new Error('Save My Choices button not found');
    });
    await sleep(1000);

    const allOffResult = await page.evaluate(() => {
      const heading = document.querySelector('h1');
      const badge = heading?.parentElement?.querySelector('span');
      const emptyTitle = Array.from(document.querySelectorAll('h2')).find(h => 
        h.textContent.includes('What do you want on your Me & Wellbeing tab?')
      );
      const actionCards = document.querySelectorAll('div.grid > button');
      return {
        badgeCount: badge?.textContent?.trim(),
        hasEmptyState: !!emptyTitle,
        actionCardCount: actionCards.length
      };
    });
    console.log('[ALL OFF RESULT]', allOffResult);
    if (allOffResult.badgeCount !== '0') throw new Error(`Expected badge '0', got '${allOffResult.badgeCount}'`);
    if (!allOffResult.hasEmptyState) throw new Error('Expected empty state after turning all off');
    if (allOffResult.actionCardCount !== 0) throw new Error(`Expected 0 action cards after turning all off, got ${allOffResult.actionCardCount}`);

    console.log('✅ TEST 4 PASSED: Turn All ON (8 cards) and Turn All OFF (0 cards empty state) verified.');

    console.log('\n=============================================');
    console.log('🏆 ALL AUTOMATED TESTS PASSED WITH 100% SUCCESS!');
    console.log('=============================================');

  } catch (err) {
    console.error('[TEST FAILED]', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runTest();
