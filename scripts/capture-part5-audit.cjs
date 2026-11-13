const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part5_evidence';
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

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
    { order: 1, title: 'Drive there & park', description: 'We ride in the car and arrive at the dentist building.', emoji: '/assets/stickers/car_ride.webp', completed: true },
    { order: 2, title: 'Check in at reception', description: 'Mom or Dad tells the receptionist we arrived. We get our name checked.', emoji: '/assets/stickers/clipboard_shutdown.webp', completed: true },
    { order: 3, title: 'Wait in the waiting room', description: 'We can sit, look at magazines, play with a fidget, or listen to headphones.', emoji: '/assets/stickers/waiting_room_couch.webp', sensoryTip: 'Waiting room can have soft chatter. Headphones help!', completed: false },
    { order: 4, title: 'Meet the dentist & hygienist', description: 'A friendly helper calls your name with a warm smile.', emoji: '/assets/stickers/waving_hand_hello.webp', completed: false },
    { order: 5, title: 'Sit in the big recliner chair', description: 'The chair goes up and leans back like a spaceship! You can wear sunglasses for the overhead light.', emoji: '/assets/stickers/padded_recliner_chair.webp', completed: false },
    { order: 6, title: 'Open your mouth wide', description: 'The dentist counts your teeth with a tiny mirror on a little stick.', emoji: '/assets/stickers/open_mouth_wide.webp', completed: false },
  ],
  sensoryPreview: {
    sound: 'Dental polisher and suction tool make humming/whirring noises. You can wear your noise-canceling headphones!',
    light: 'There is a round light overhead so the doctor can see. Sunglasses protect your eyes.',
    people: 'The dentist wears a paper mask and gloves to keep teeth clean and safe.',
    touch: 'A small round mirror and soft spinning brush gently touch your teeth.',
    waiting: 'There may be 5 to 10 minutes in the waiting room before being called.',
  },
  thingsICanSay: [
    'I need a quick break please.',
    'Can I wear my sunglasses?',
    'Can you tell me what tool this is?',
    'My tooth feels sensitive here.'
  ],
  thingsICanAskFor: [
    'Noise-canceling headphones',
    'Sunglasses for the light',
    'Hold a fidget squeeze toy',
    'Count down 5 seconds for each tooth'
  ],
  whatHappensAfter: 'We choose a prize sticker or small toy from the treasure chest, get a new toothbrush, and head home!'
};

const SAMPLE_SKILL = {
  id: 'skill-user-teeth',
  title: 'Brushing Teeth',
  emoji: 'tooth',
  stickerSrc: '/assets/stickers/toothbrush.webp',
  category: 'hygiene',
  estimatedMin: 3,
  starsReward: 5,
  completedTimes: 2,
  steps: [
    { id: 1, title: 'Wet the toothbrush', instruction: 'Turn on the tap and hold your brush under cool water.', emoji: 'droplet', durationSec: 5, completed: true },
    { id: 2, title: 'Add toothpaste', instruction: 'Squeeze a pea-sized amount of toothpaste onto the bristles.', emoji: 'sparkles', durationSec: 10, completed: false },
    { id: 3, title: 'Brush top front teeth', instruction: 'Gently brush in small circles on your top teeth.', emoji: 'tooth', durationSec: 30, completed: false },
    { id: 4, title: 'Brush bottom front teeth', instruction: 'Gently brush in small circles on your bottom teeth.', emoji: 'tooth', durationSec: 30, completed: false },
    { id: 5, title: 'Rinse and spit', instruction: 'Sip fresh water, swish, spit in the sink, and rinse your brush.', emoji: 'smile', durationSec: 15, completed: false }
  ]
};

const SAMPLE_STORY = {
  id: 'story-user-plans-change',
  title: 'When Plans Change',
  category: 'Emotions & Flexibility',
  summary: 'Sometimes plans change and that is okay. We can take deep breaths and find a new fun thing to do.',
  emoji: 'calendar',
  pages: [
    { pageNumber: 1, text: 'Sometimes my family makes a plan for the day, like going to the park.', emoji: 'calendar' },
    { pageNumber: 2, text: 'Sometimes it rains, or someone gets sick, and our plan has to change.', emoji: 'cloud-rain' },
    { pageNumber: 3, text: 'When plans change, I might feel surprised, mad, or sad. That is okay.', emoji: 'frown' },
    { pageNumber: 4, text: 'I can take three slow deep breaths and squeeze a cozy pillow.', emoji: 'heart' },
    { pageNumber: 5, text: 'Then my family can help me choose a new fun activity, like building blocks or drawing!', emoji: 'smile' }
  ],
  keyTakeaways: ['Changes happen to everyone', 'My feelings are valid', 'Taking deep breaths helps my body feel calm'],
  suggestedPhrases: ['Can you tell me the new plan?', 'I need a few minutes to feel calm.', 'What can we do instead?']
};

const setupPageStorage = async (page, customStorage = {}) => {
  await page.evaluateOnNewDocument((storage, adv, sk, st) => {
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
    localStorage.setItem('beeyou_social_stories', JSON.stringify([st]));
    for (const [k, v] of Object.entries(storage)) {
      localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }
  }, customStorage, SAMPLE_ADVENTURE, SAMPLE_SKILL, SAMPLE_STORY);
};

(async () => {
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    console.log('Browser launched successfully. Beginning Part 5 rich screenshots capture...');

    // 1. Compact Phone Portrait (360x780) - Routine Schedule
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1200);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_phone_compact_my_routine.png') });
      console.log('Saved 01_phone_compact_my_routine.png');

      // Click Packs / Templates Tab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const packsBtn = buttons.find(b => b.textContent && b.textContent.includes('Packs'));
        if (packsBtn) packsBtn.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_phone_compact_routine_packs.png') });
      console.log('Saved 02_phone_compact_routine_packs.png');

      // Click Adventures Tab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const advBtn = buttons.find(b => b.textContent && b.textContent.includes('Adventures'));
        if (advBtn) advBtn.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_phone_compact_adventures.png') });
      console.log('Saved 03_phone_compact_adventures.png');
      await page.close();
    }

    // 2. Compact Phone Portrait (360x780) - Skills View Gallery
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=skills', { waitUntil: 'networkidle2' });
      await sleep(1200);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '04_phone_compact_skills.png') });
      console.log('Saved 04_phone_compact_skills.png');
      await page.close();
    }

    // 3. iPhone 16 Pro (393x852) - Adventure Detail & Subtabs (Visiting the Dentist)
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=adventures', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Click on Dentist adventure card
      await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('button'));
        const dentistCard = cards.find(b => b.textContent && b.textContent.includes('Dentist'));
        if (dentistCard) dentistCard.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '05_phone_portrait_adventure_detail_step_pacer.png') });
      console.log('Saved 05_phone_portrait_adventure_detail_step_pacer.png');

      // Click Sensory Preview Subtab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.trim() === 'Sensory Preview');
        if (btn) btn.click();
      });
      await sleep(600);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '06_phone_portrait_adventure_sensory_preview.png') });
      console.log('Saved 06_phone_portrait_adventure_sensory_preview.png');

      // Click Things I Can Say Subtab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.trim() === 'Things I Can Say');
        if (btn) btn.click();
      });
      await sleep(600);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '07_phone_portrait_adventure_things_i_can_say.png') });
      console.log('Saved 07_phone_portrait_adventure_things_i_can_say.png');

      // Click Practice Mode Subtab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent && b.textContent.trim() === 'Practice Mode');
        if (btn) btn.click();
      });
      await sleep(600);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '08_phone_portrait_adventure_practice_mode.png') });
      console.log('Saved 08_phone_portrait_adventure_practice_mode.png');
      await page.close();
    }

    // 4. iPhone 16 Pro (393x852) - Social Story Reader
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=adventures', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Switch to Stories tab
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const storiesTab = buttons.find(b => b.textContent && b.textContent.includes('Social Stories'));
        if (storiesTab) storiesTab.click();
      });
      await sleep(600);

      // Open first story
      await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('button'));
        const storyCard = cards.find(b => b.textContent && b.textContent.includes('When Plans Change'));
        if (storyCard) storyCard.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '09_phone_portrait_social_story_reader.png') });
      console.log('Saved 09_phone_portrait_social_story_reader.png');
      await page.close();
    }

    // 5. iPhone 16 Pro (393x852) - Step-by-Step Skill Mission (Brushing Teeth)
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=skills', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Click on Teeth skill
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const teethSkill = buttons.find(b => b.textContent && b.textContent.includes('Brushing Teeth'));
        if (teethSkill) teethSkill.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '10_phone_portrait_skill_mission_teeth.png') });
      console.log('Saved 10_phone_portrait_skill_mission_teeth.png');
      await page.close();
    }

    // 6. iPhone 16 Pro (393x852) - Routine Customizer Modal
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Click "New Routine" button to open RoutineCustomizerModal
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const newRoutineBtn = buttons.find(b => b.textContent && (b.textContent.trim() === 'New Routine' || b.textContent.trim() === 'New'));
        if (newRoutineBtn) newRoutineBtn.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '11_phone_portrait_routine_customizer_modal.png') });
      console.log('Saved 11_phone_portrait_routine_customizer_modal.png');
      await page.close();
    }

    // 7. iPhone 16 Pro (393x852) - Schedule Setup Modal
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Click Setup button in header banner
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const setupBtn = buttons.find(b => b.textContent && b.textContent.includes('Customize Schedule'));
        if (setupBtn) setupBtn.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '12_phone_portrait_schedule_setup_modal.png') });
      console.log('Saved 12_phone_portrait_schedule_setup_modal.png');
      await page.close();
    }

    // 8. iPhone 16 Pro (393x852) - Print Schedule PECS Modal
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1000);

      // Click Print button
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const printBtn = buttons.find(b => b.textContent && b.textContent.includes('Print'));
        if (printBtn) printBtn.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '13_phone_portrait_print_schedule_modal.png') });
      console.log('Saved 13_phone_portrait_print_schedule_modal.png');
      await page.close();
    }

    // 9. iPhone Landscape (852x393) - Routine Schedule
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1200);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '14_phone_landscape_my_routine.png') });
      console.log('Saved 14_phone_landscape_my_routine.png');

      // Click Print in landscape
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const printBtn = buttons.find(b => b.textContent && b.textContent.includes('Print'));
        if (printBtn) printBtn.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '18_phone_landscape_print_schedule.png') });
      console.log('Saved 18_phone_landscape_print_schedule.png');
      await page.close();
    }

    // 10. iPhone Landscape (852x393) - Adventure Detail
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
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '15_phone_landscape_adventure_pacer.png') });
      console.log('Saved 15_phone_landscape_adventure_pacer.png');
      await page.close();
    }

    // 11. iPhone Landscape (852x393) - Skill Step-by-Step
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=skills', { waitUntil: 'networkidle2' });
      await sleep(1000);
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const teethSkill = buttons.find(b => b.textContent && b.textContent.includes('Brushing Teeth'));
        if (teethSkill) teethSkill.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '16_phone_landscape_skill_mission.png') });
      console.log('Saved 16_phone_landscape_skill_mission.png');
      await page.close();
    }

    // 12. iPad Portrait (820x1180) - Routine Schedule & Calendar
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1200);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '19_ipad_portrait_my_routine.png') });
      console.log('Saved 19_ipad_portrait_my_routine.png');
      await page.close();
    }

    // 13. iPad Landscape (1180x820) - Routine Schedule & Calendar
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2 });
      await setupPageStorage(page);
      await page.goto('http://127.0.0.1:3000/?view=my-routine', { waitUntil: 'networkidle2' });
      await sleep(1200);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '20_ipad_landscape_my_routine.png') });
      console.log('Saved 20_ipad_landscape_my_routine.png');

      // Click Packs tab on iPad Landscape
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const packsBtn = buttons.find(b => b.textContent && b.textContent.includes('Packs'));
        if (packsBtn) packsBtn.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '22_ipad_landscape_routine_templates.png') });
      console.log('Saved 22_ipad_landscape_routine_templates.png');

      // Click Adventures tab on iPad Landscape
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const advBtn = buttons.find(b => b.textContent && b.textContent.includes('Adventures'));
        if (advBtn) advBtn.click();
      });
      await sleep(800);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '21_ipad_landscape_adventures_gallery.png') });
      console.log('Saved 21_ipad_landscape_adventures_gallery.png');
      await page.close();
    }

    console.log('All Part 5 rich screenshots captured successfully!');
  } catch (err) {
    console.error('Audit capture failed:', err);
  } finally {
    if (browser) await browser.close();
  }
})();
