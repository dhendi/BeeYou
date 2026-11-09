const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const DENTIST_ADVENTURE = {
  id: 'my-dentist',
  title: 'Visiting the Dentist',
  category: 'Health & Care',
  emoji: 'tooth',
  stickerSrc: '/assets/stickers/adventure_dentist.webp',
  summary: 'See what happens during a regular dental check-up, practice what to say, and know what to expect.',
  steps: [
    { order: 1, title: 'Drive there & park', description: 'We ride in the car and arrive at the dentist building.', emoji: '/assets/stickers/car_ride.webp' },
    { order: 2, title: 'Check in at reception', description: 'Mom or Dad tells the receptionist we arrived. We get our name checked.', emoji: '/assets/stickers/clipboard_shutdown.webp' },
    { order: 3, title: 'Wait in the waiting room', description: 'We can sit, look at magazines, play with a fidget, or listen to headphones.', emoji: '/assets/stickers/waiting_room_couch.webp' },
    { order: 4, title: 'Meet the dentist & hygienist', description: 'A friendly helper calls your name with a warm smile.', emoji: '/assets/stickers/waving_hand_hello.webp' },
    { order: 5, title: 'Sit in the big recliner chair', description: 'The chair goes up and leans back like a spaceship! You can wear sunglasses for the overhead light.', emoji: '/assets/stickers/padded_recliner_chair.webp' },
    { order: 6, title: 'Open your mouth wide', description: 'The dentist counts your teeth with a tiny mirror on a little stick.', emoji: '/assets/stickers/open_mouth_wide.webp' },
    { order: 7, title: 'Dental tools & brushing', description: 'A soft electric toothbrush cleans your teeth with yummy berry toothpaste.', emoji: '/assets/stickers/toothbrush.webp' },
    { order: 8, title: 'Rinse with water', description: 'Sip water and swish, then spit into the little sink bowl.', emoji: '/assets/stickers/drink_water.webp' },
    { order: 9, title: 'All done & treasure box!', description: 'The dentist says great job! You pick a cool sticker or toy ring.', emoji: '/assets/stickers/toy_box.webp' },
    { order: 10, title: 'Head home feeling fresh', description: 'We walk back to the car and go home to celebrate.', emoji: '/assets/stickers/home_house.webp' },
  ],
  sensoryPreview: {
    sound: 'Dental polisher and suction tool make humming/whirring noises. You can wear your noise-canceling headphones!',
    sight: 'Bright examination light overhead. Wearing sunglasses helps!',
    touch: 'Soft cleaning paste and smooth mirror touching teeth.',
    smell: 'Minty or fruity toothpaste scents.'
  },
  relevantPhrases: [
    { id: 'dp-1', label: 'Need a break', speech: 'Can I please have a quick break?' },
    { id: 'dp-2', label: 'Rinse mouth', speech: 'I want to rinse my mouth.' }
  ],
  thingsICanSay: [
    'I need a quick break please.',
    'Can I wear my sunglasses?',
    'Can you tell me what tool this is?',
    'My tooth feels sensitive here.'
  ],
  thingsICanAskFor: [
    'Noise-canceling headphones',
    'Sunglasses for the light'
  ],
  whatHappensAfter: 'We choose a prize sticker from the treasure chest and head home!'
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 750, height: 950, deviceScaleFactor: 2 });

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await sleep(1000);

  // Set demo account, adventures list, and bypass all guides/onboarding
  await page.evaluate((dentistAdv) => {
    localStorage.clear();
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_adaptive_onboarding_completed', 'true');
    localStorage.setItem('beeyou_onboarding_welcomed', 'true');
    localStorage.setItem('beeyou_welcome_dismissed', 'true');
    localStorage.setItem('beeyou_dashboard_setup_completed', 'true');
    localStorage.setItem('beeyou_guide_seen_home', 'true');
    localStorage.setItem('beeyou_guide_seen_home_default', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule', 'true');
    localStorage.setItem('beeyou_guide_seen_schedule_default', 'true');
    localStorage.setItem('beeyou_guide_seen_adventures', 'true');
    localStorage.setItem('beeyou_guide_seen_adventures_default', 'true');
    localStorage.setItem('beeyou_guide_seen_tools', 'true');
    localStorage.setItem('beeyou_guide_seen_tools_default', 'true');
    localStorage.setItem('beeyou_user_persona', 'child');
    localStorage.setItem('beeyou_theme', 'theme-bee');
    localStorage.setItem('beeyou_adventures', JSON.stringify([dentistAdv]));
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      familyCode: 'BEE-DEMO',
      subscriptionTier: 'premium',
      childProfile: { name: 'Dee', ageGroup: 'kid', interests: [], pronouns: '', pin: '' }
    }));
  }, DENTIST_ADVENTURE);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // Click on Schedule tab in navigation
  console.log('Navigating to Schedule tab...');
  await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav button'));
    const target = navs.find(b => (b.textContent || '').includes('Schedule') || (b.textContent || '').includes('Routine'));
    if (target) target.click();
  });
  await sleep(1500);

  // Click on "Adventures" subtab in Schedule view
  console.log('Clicking Adventures subtab...');
  const clickedAdv = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const target = buttons.find(b => (b.textContent || '').includes('Adventures'));
    if (target) { target.click(); return true; }
    return false;
  });
  console.log('Clicked Adventures subtab:', clickedAdv);
  await sleep(2000);

  // Click on "Visiting the Dentist" card
  console.log('Clicking Visiting the Dentist card...');
  const clickedDentist = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('h3, h4, span, p, div'));
    const targetText = all.find(el => el.innerText && el.innerText.trim() === 'Visiting the Dentist');
    if (targetText) {
      const clickable = targetText.closest('button') || targetText.closest('div.group') || targetText;
      clickable.click();
      return true;
    }
    return false;
  });
  console.log('Clicked Dentist card:', clickedDentist);
  await sleep(2500);

  // Capture full view screenshot
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_adventure_dentist_live.png') });
  console.log('Saved verify_adventure_dentist_live.png');

  // Also crop the step numbers card
  const progressBox = await page.evaluate(() => {
    const allDivs = Array.from(document.querySelectorAll('div'));
    const target = allDivs.find(d => (d.textContent || '').includes('steps completed') && (d.textContent || '').includes('10'));
    if (!target) return null;
    const rect = target.getBoundingClientRect();
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  });

  if (progressBox) {
    console.log('Progress card box:', progressBox);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'verify_highlighted_number_aligned.png'),
      clip: {
        x: Math.max(0, progressBox.x - 10),
        y: Math.max(0, progressBox.y - 10),
        width: progressBox.width + 20,
        height: progressBox.height + 20
      }
    });
    console.log('Saved verify_highlighted_number_aligned.png');
  }

  // Click Step 2
  console.log('Clicking Step 2...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const step2 = buttons.find(b => (b.getAttribute('title') || '').includes('Step 2:'));
    if (step2) step2.click();
  });
  await sleep(600);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify_step_2_highlighted_live.png') });
  console.log('Saved verify_step_2_highlighted_live.png');

  await browser.close();
  console.log('All verification screenshots captured successfully!');
})();
