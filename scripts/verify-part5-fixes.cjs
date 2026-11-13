const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part5_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SAMPLE_ADVENTURE = {
  id: 'adv-user-dentist',
  title: 'Visiting the Dentist',
  category: 'Health & Care',
  emoji: 'tooth',
  stickerSrc: '/assets/stickers/adventure_dentist.webp',
  summary: 'See what happens during a regular dental check-up, practice what to say, and know what to expect.',
  steps: [
    { order: 1, title: 'Drive there & park', description: 'We ride in the car and arrive at the dentist building.', emoji: '/assets/stickers/car_ride.webp', completed: false },
    { order: 2, title: 'Check in at reception', description: 'Mom or Dad tells the receptionist we arrived.', emoji: '/assets/stickers/clipboard_shutdown.webp', completed: false },
  ],
  sensoryPreview: {
    sound: 'Dental polisher and suction tool make humming/whirring noises.',
    light: 'There is a round light overhead so the doctor can see.',
  },
  thingsICanSay: ['I need a quick break please.', 'Can I wear sunglasses?'],
  thingsICanAskFor: ['Noise-canceling headphones'],
  whatHappensAfter: 'We choose a prize sticker and head home!'
};

const SAMPLE_SKILL = {
  id: 'skill-user-teeth',
  title: 'Brushing Teeth',
  emoji: 'tooth',
  stickerSrc: '/assets/stickers/toothbrush.webp',
  category: 'hygiene',
  estimatedMin: 3,
  starsReward: 5,
  completedTimes: 0,
  steps: [
    { id: 1, title: 'Wet the toothbrush', instruction: 'Turn on tap and hold brush under water.', emoji: 'droplet', durationSec: 5, completed: false },
    { id: 2, title: 'Add toothpaste', instruction: 'Squeeze pea-sized amount onto bristles.', emoji: 'sparkles', durationSec: 10, completed: false }
  ]
};

const setupPageStorage = async (page, customStorage = {}) => {
  await page.evaluateOnNewDocument((storage, adv, sk) => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_aac_prompt_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_premium_unlocked', 'true');
    localStorage.setItem('beeyou_active_profile', JSON.stringify({
      id: 'child_1',
      name: 'Alex',
      role: 'child',
      theme: 'honey'
    }));
    localStorage.setItem('beeyou_adventures', JSON.stringify([adv]));
    localStorage.setItem('beeyou_skills', JSON.stringify([sk]));
    for (const [k, v] of Object.entries(storage)) {
      localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }
  }, customStorage, SAMPLE_ADVENTURE, SAMPLE_SKILL);
};

(async () => {
  let browser;
  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition, msg) => {
    totalTests++;
    if (condition) {
      console.log(`✓ [PASS] ${msg}`);
      passedTests++;
    } else {
      console.error(`✗ [FAIL] ${msg}`);
    }
  };

  try {
    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    console.log('--- Starting Part 5 Automated Verification Suite ---');

    // TEST 1: 4-Tab Segmented Bar in MyRoutineView
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1000);

      const tabTexts = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const segmented = buttons.filter(b => b.className && b.className.includes('min-h-[38px]'));
        return segmented.map(b => b.textContent.trim());
      });

      assert(tabTexts.some(t => t.includes('Schedules')), 'Schedules tab present in segmented bar');
      assert(tabTexts.some(t => t.includes('Packs')), 'Packs tab present in segmented bar');
      assert(tabTexts.some(t => t.includes('Adventures')), 'Adventures tab present in segmented bar');
      assert(tabTexts.some(t => t.includes('Skills')), 'Skills tab present in segmented bar');

      // Click Skills tab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const skillsBtn = buttons.find(b => b.textContent && b.textContent.includes('Skills') && b.className.includes('min-h-[38px]'));
        if (skillsBtn) skillsBtn.click();
      });
      await sleep(600);

      const hasSkillsBanner = await page.evaluate(() => document.body.innerText.includes('My Daily Skills'));
      assert(hasSkillsBanner, 'Clicking Skills tab switches to Daily Skills gallery');

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '23_phone_compact_my_routine_4tabs_after_fix.png') });
      console.log('Saved 23_phone_compact_my_routine_4tabs_after_fix.png');
      await page.close();
    }

    // TEST 2: Skills Step Checking & Persistence to localStorage
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=skills', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Open Brushing Teeth skill
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.includes('Brushing Teeth'));
        if (btn) btn.click();
      });
      await sleep(600);

      // Click on step 1 to check it off
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const stepBtn = buttons.find(b => b.getAttribute('aria-label') && b.getAttribute('aria-label').includes('Wet the toothbrush'));
        if (stepBtn) stepBtn.click();
      });
      await sleep(600);

      // Verify localStorage was updated
      const savedSkillsRaw = await page.evaluate(() => localStorage.getItem('beeyou_skills'));
      assert(Boolean(savedSkillsRaw), 'beeyou_skills was saved in localStorage');
      if (savedSkillsRaw) {
        const parsed = JSON.parse(savedSkillsRaw);
        const teeth = parsed.find(s => s.id === 'skill-user-teeth');
        assert(teeth && teeth.steps[0].completed === true, 'Step 1 completed state successfully persisted in localStorage');
      }

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '24_phone_portrait_skill_persistence_after_fix.png') });
      console.log('Saved 24_phone_portrait_skill_persistence_after_fix.png');

      // TEST 3: useModalBackHandler on Skill Detail (Escape key closes skill)
      await page.keyboard.press('Escape');
      await sleep(600);
      const isBackOnGallery = await page.evaluate(() => /Independence & Life Skills/i.test(document.body.innerText) || document.body.innerText.includes('My Daily Skills'));
      assert(isBackOnGallery, 'Back handler returns from active skill mission to gallery on Escape/Back');

      await page.close();
    }

    // TEST 4: Adventure Subtabs on Mobile & Back Handler
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=adventures', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Open Dentist adventure
      await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('button'));
        const dentistCard = cards.find(b => b.textContent && b.textContent.includes('Dentist'));
        if (dentistCard) dentistCard.click();
      });
      await sleep(800);

      // Verify subtabs fit and have mobile labels
      const subtabLabels = await page.evaluate(() => {
        const grid = document.querySelector('.grid.grid-cols-4');
        if (!grid) return [];
        return Array.from(grid.querySelectorAll('button')).map(b => b.textContent.trim());
      });

      assert(subtabLabels.length === 4, 'Adventure detail has exactly 4 responsive subtabs');
      assert(subtabLabels.some(l => l.includes('Pacer')), 'Subtab contains Pacer');
      assert(subtabLabels.some(l => l.includes('Sensory')), 'Subtab contains Sensory');
      assert(subtabLabels.some(l => l.includes('Say')), 'Subtab contains Say');
      assert(subtabLabels.some(l => l.includes('Practice')), 'Subtab contains Practice');

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '25_phone_compact_adventure_subtabs_after_fix.png') });
      console.log('Saved 25_phone_compact_adventure_subtabs_after_fix.png');

      // Test Escape/Back key closes adventure
      await page.keyboard.press('Escape');
      await sleep(600);
      const isBackOnAdvList = await page.evaluate(() => document.body.innerText.includes('Life Adventures'));
      assert(isBackOnAdvList, 'Back handler returns from active adventure to adventures gallery on Escape/Back');

      await page.close();
    }

    // TEST 5: Routine Customizer Modal Back Handler
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Open Routine Customizer
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const newRoutineBtn = buttons.find(b => b.textContent && (b.textContent.trim() === 'New Routine' || b.textContent.trim() === 'New'));
        if (newRoutineBtn) newRoutineBtn.click();
      });
      await sleep(800);

      const modalOpen = await page.evaluate(() => document.body.innerText.includes('Customize & Import Routine') || document.body.innerText.includes('Customize Active Routine'));
      assert(modalOpen, 'Routine Customizer Modal opens successfully');

      // Press Escape/Back
      await page.keyboard.press('Escape');
      await sleep(600);

      const modalClosed = await page.evaluate(() => !document.body.innerText.includes('Customize & Import Routine') && !document.body.innerText.includes('Customize Active Routine'));
      assert(modalClosed, 'Routine Customizer Modal cleanly closes on Escape/Back gesture');

      await page.close();
    }

    // TEST 6: Landscape Phone Compact Layout (852x393)
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=adventures', { waitUntil: 'networkidle2' });
      await sleep(1000);

      await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('button'));
        const dentistCard = cards.find(b => b.textContent && b.textContent.includes('Dentist'));
        if (dentistCard) dentistCard.click();
      });
      await sleep(800);

      // Check that Step 1 is visible in viewport without scrolling
      const step1Rect = await page.evaluate(() => {
        const step = Array.from(document.querySelectorAll('button, div')).find(el => el.textContent && el.textContent.includes('Drive there & park'));
        if (!step) return null;
        const rect = step.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, height: rect.height };
      });

      assert(step1Rect && step1Rect.top < 393, 'Step 1 of pacer is visible above the fold on landscape phone');

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '26_phone_landscape_adventure_compact_after_fix.png') });
      console.log('Saved 26_phone_landscape_adventure_compact_after_fix.png');
      await page.close();
    }

    // TEST 7: iPad Landscape Verification (1180x820)
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1000);

      await page.screenshot({ path: path.join(ARTIFACT_DIR, '27_ipad_landscape_routine_4tabs_after_fix.png') });
      console.log('Saved 27_ipad_landscape_routine_4tabs_after_fix.png');
      await page.close();
    }

    console.log(`\n========================================`);
    console.log(`Part 5 Test Results: ${passedTests}/${totalTests} Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log(`========================================\n`);

    if (passedTests !== totalTests) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Verification script error:', err);
    process.exit(1);
  } finally {
    if (browser) await browser.close();
  }
})();
