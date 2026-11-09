const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1050, height: 900, deviceScaleFactor: 2 });

  console.log('1. Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await sleep(1000);

  // Set up local storage for clean, direct testing
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_aac_experience_known', 'yes');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule_default', 'true');
    localStorage.setItem('beeyou_guide_seen_tools', 'true');
    localStorage.setItem('beeyou_guide_seen_tools_default', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      caregiverName: 'Caregiver',
      caregiverRole: 'Parent / Caregiver',
      subscriptionTier: 'premium',
      isDemoAccount: true,
      emailVerified: true,
      childProfile: { name: 'Dee', ageGroup: 'kid', interests: [], pronouns: '', pin: '' }
    }));
    localStorage.setItem('beeyou_subscription', JSON.stringify({
      isDemoLifetime: true,
      tier: 'premium',
      status: 'active',
      expiresAt: '2099-12-31T23:59:59.999Z'
    }));
    localStorage.setItem('beeyou_adventures', JSON.stringify([
      {
        id: 'adv-dentist-test',
        title: 'Visiting the Dentist',
        category: 'Health & Care',
        emoji: 'tooth',
        summary: 'See what happens during a regular dental check-up, practice what to say, and know what to expect.',
        steps: [
          { order: 1, title: 'Drive there & park', description: 'We ride in the car and arrive.', emoji: 'car' },
          { order: 2, title: 'Check in at reception', description: 'Mom or Dad tells receptionist.', emoji: 'clipboard' },
          { order: 3, title: 'Wait in waiting room', description: 'We sit and listen to music.', emoji: 'headphones' },
          { order: 4, title: 'Meet the dentist', description: 'A friendly helper waves.', emoji: 'smile' },
          { order: 5, title: 'Sit in big chair', description: 'Chair leans back.', emoji: 'star' },
          { order: 6, title: 'Open mouth wide', description: 'Dentist counts teeth.', emoji: 'tooth' },
          { order: 7, title: 'Brushing teeth', description: 'Soft toothbrush cleans.', emoji: 'sparkles' },
          { order: 8, title: 'Rinse with water', description: 'Swish and spit.', emoji: 'cup' },
          { order: 9, title: 'Treasure box prize', description: 'Pick a cool sticker.', emoji: 'gift' },
          { order: 10, title: 'Head home feeling fresh', description: 'Walk back to car.', emoji: 'home' }
        ]
      }
    ]));
  });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // PART A: TEST AAC WORD PREDICTIONS SCROLLING
  console.log('Testing Part A: AAC Word Predictions Scrolling...');
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const aacBtn = navs.find(b => (b.textContent || '').includes('AAC'));
    if (aacBtn) aacBtn.click();
  });
  await sleep(1200);

  // Click "I" tile to populate word predictions
  await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('button'));
    const iTile = tiles.find(b => b.innerText && (b.innerText.trim().startsWith('I\nPERSON') || b.innerText.trim() === 'I'));
    if (iTile) iTile.click();
  });
  await sleep(1000);

  // Check scroll right chevron button and click it to scroll
  console.log('Clicking right scroll chevron on word predictions...');
  const scrolledViaChevron = await page.evaluate(() => {
    const rBtn = document.querySelector('button[aria-label="Scroll right"]');
    if (rBtn) {
      rBtn.click();
      return true;
    }
    return false;
  });
  console.log('Scrolled via chevron:', scrolledViaChevron);
  await sleep(600);

  // Also test mouse wheel / programmatic horizontal scroll
  const scrollPosAfter = await page.evaluate(() => {
    const track = document.querySelector('[class*="touch-pan-x"]');
    if (track) {
      track.scrollLeft += 180;
      return track.scrollLeft;
    }
    return 0;
  });
  console.log('Word predictions scrollLeft:', scrollPosAfter);
  await sleep(500);

  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_word_predictions_scrolled.png` });
  console.log('Saved verify_word_predictions_scrolled.png');

  // PART B: TEST STEP PACER NUMBER ALIGNMENT IN ADVENTURES
  console.log('Testing Part B: Step Pacer Number Alignment...');
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const schedBtn = navs.find(b => (b.textContent || '').includes('Schedule') || (b.textContent || '').includes('Routine'));
    if (schedBtn) schedBtn.click();
  });
  await sleep(1200);

  // Click Adventures subtab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const advBtn = btns.find(b => (b.textContent || '').includes('Adventures'));
    if (advBtn) advBtn.click();
  });
  await sleep(2500);

  // Click on "Visiting the Dentist" adventure card
  await page.evaluate(() => {
    const advCard = document.querySelector('button[aria-label*="Dentist"]');
    if (advCard) {
      advCard.click();
    } else {
      const anyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').includes('Dentist'));
      if (anyBtn) anyBtn.click();
    }
  });
  await sleep(1500);

  // Switch to Step Pacer if needed
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const pacerBtn = btns.find(b => (b.textContent || '').includes('Step Pacer'));
    if (pacerBtn) pacerBtn.click();
  });
  await sleep(1000);

  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_step_pacer_aligned.png` });
  console.log('Saved verify_step_pacer_aligned.png');

  // PART C: TEST FULLY EDITABLE FIRST -> THEN VISUAL GUIDE IN PRINT MODAL
  console.log('Testing Part C: Fully Editable FIRST -> THEN Visual Guide...');
  // Open Schedule view & click "Schedules" subtab
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const schedBtn = navs.find(b => (b.textContent || '').includes('Schedule') || (b.textContent || '').includes('Routine'));
    if (schedBtn) schedBtn.click();
  });
  await sleep(1000);

  // Click "Schedules" subtab to ensure we are on routines page
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const schedSubtab = btns.find(b => b.innerText && b.innerText.trim() === 'Schedules');
    if (schedSubtab) schedSubtab.click();
  });
  await sleep(1000);

  // Click Print button
  const printClicked = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const pBtn = btns.find(b => (b.textContent || '').includes('Print'));
    if (pBtn) { pBtn.click(); return true; }
    return false;
  });
  console.log('Print button clicked:', printClicked);
  await sleep(1500);

  // Switch to FIRST - THEN tab in modal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const ftTab = btns.find(b => (b.textContent || '').includes('First - Then') || (b.textContent || '').includes('First - Then Board'));
    if (ftTab) ftTab.click();
  });
  await sleep(1200);

  // Verify Side-by-Side layout & capture
  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_first_then_side_by_side.png` });
  console.log('Saved verify_first_then_side_by_side.png');

  // Test In-Place Editing: Edit Title, Badge, and Card Content
  console.log('Testing in-place direct editing...');
  await page.evaluate(() => {
    const titleInput = document.querySelector('input[placeholder*="FIRST → THEN"]');
    if (titleInput) {
      titleInput.value = "Dee's Morning Win Guide";
      titleInput.dispatchEvent(new Event('input', { bubbles: true }));
      titleInput.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const firstCardTitle = document.querySelector('input[placeholder="Activity Title"]');
    if (firstCardTitle) {
      firstCardTitle.value = "Brush Teeth & Comb Hair";
      firstCardTitle.dispatchEvent(new Event('input', { bubbles: true }));
      firstCardTitle.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await sleep(500);

  // Test Layout 2: 3-Step (First -> Then -> Next)
  console.log('Testing 3-Step layout...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const threeBtn = btns.find(b => b.innerText && b.innerText.trim() === '3-Step');
    if (threeBtn) threeBtn.click();
  });
  await sleep(800);
  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_first_then_three_step.png` });
  console.log('Saved verify_first_then_three_step.png');

  // Test Layout 3: Vertical
  console.log('Testing Vertical layout...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const vertBtn = btns.find(b => b.innerText && b.innerText.trim() === 'Vertical');
    if (vertBtn) vertBtn.click();
  });
  await sleep(800);
  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_first_then_vertical.png` });
  console.log('Saved verify_first_then_vertical.png');

  // Test Layout 4: Token Board with star taps!
  console.log('Testing Token Board layout & clicking stars...');
  const clickedTB = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const tb = btns.find(b => (b.textContent || '').includes('Token Board'));
    if (tb) {
      tb.click();
      return true;
    }
    return false;
  });
  console.log('Clicked Token Board layout button:', clickedTB);
  await sleep(1000);

  // Click star 3 to earn 3 stars
  const clickedStar = await page.evaluate(() => {
    const starBtns = Array.from(document.querySelectorAll('button')).filter(b => (b.title || '').toLowerCase().includes('star token') || (b.innerText || '').includes('★'));
    // Find the 3rd star slot button
    const slot3 = starBtns.find(b => (b.innerText || '').includes('★ 3') || (b.innerText || '').includes('3'));
    if (slot3) {
      slot3.click();
      return true;
    } else if (starBtns[2]) {
      starBtns[2].click();
      return true;
    }
    return false;
  });
  console.log('Clicked Star Token:', clickedStar);
  await sleep(600);

  // Scroll down so the Token Board track is prominently visible
  await page.evaluate(() => {
    const main = document.querySelector('.print-modal-main');
    if (main) main.scrollTop = 200;
  });
  await sleep(400);

  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_first_then_token_board.png` });
  console.log('Saved verify_first_then_token_board.png');

  // Switch back to side-by-side and capture mobile viewport (390 x 844)
  console.log('Testing Mobile Viewport...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const sbsBtn = btns.find(b => b.innerText && b.innerText.trim() === 'Side-by-Side');
    if (sbsBtn) sbsBtn.click();
  });
  await sleep(500);

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await sleep(1000);
  await page.screenshot({ path: `${ARTIFACT_DIR}/verify_first_then_mobile.png` });
  console.log('Saved verify_first_then_mobile.png');

  await browser.close();
  console.log('All verifications completed successfully!');
})();
