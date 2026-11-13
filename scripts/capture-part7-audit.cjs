const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/part7_evidence';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING PART 7 AUDIT SCREENSHOT CAPTURE ===');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const page = await browser.newPage();

  // Helper setup
  const setupStorage = async (pageInstance, extra = {}) => {
    await pageInstance.evaluateOnNewDocument((extraData) => {
      localStorage.setItem('beeyou_onboarding_completed', 'true');
      localStorage.setItem('beeyou_aac_prompt_completed', 'true');
      localStorage.setItem('beeyou_parental_pin_v1', '1234');
      localStorage.setItem('beeyou_app_mode', 'child');
      localStorage.setItem('beeyou_active_tab', 'feelings');
      localStorage.setItem('beeyou_user_age_group', 'child');
      localStorage.setItem('beeyou_enabled_features_v1', JSON.stringify({
        moodJournal: true,
        cycleTracker: true,
        copingStrategies: true,
        breathingPacer: true,
        groundingExercise: true
      }));
      // Add a dummy mood journal entry
      localStorage.setItem('beeyou_mood_journal_entries', JSON.stringify([
        {
          id: 'test-1',
          timestamp: Date.now() - 3600000,
          primaryMood: 'calm',
          moodIntensity: 7,
          energyLevel: 6,
          notes: 'Felt peaceful listening to rainfall after lunchtime.',
          triggers: ['sensory_noise'],
          copingUsed: ['breathing']
        }
      ]));
      if (extraData) {
        Object.entries(extraData).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
      }
    }, extra);
  };

  // ==========================================
  // VIEWPORT 1: Compact Phone (360 x 780)
  // ==========================================
  console.log('\n--- Viewport 1: Compact Phone (360x780) ---');
  await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await setupStorage(page);
  await page.goto('http://127.0.0.1:3000/?view=feelings', { waitUntil: 'networkidle2' });
  await sleep(1000);

  // 1. Feelings Hub Top / Core Emo Tiles
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_phone_compact_feelings_hub.png') });
  console.log('Saved 01_phone_compact_feelings_hub.png');

  // 2. Select an Emotion ("Anxious" / "Worried") to reveal follow-up "What happened?" and "What do I need?"
  await page.evaluate(() => {
    const worriedBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Anxious'));
    if (worriedBtn) worriedBtn.click();
  });
  await sleep(600);
  await page.evaluate(() => window.scrollTo(0, 300));
  await sleep(300);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_phone_compact_feelings_followup.png') });
  console.log('Saved 02_phone_compact_feelings_followup.png');

  // 3. Select "Other" feeling to reveal custom feeling input & suggestions
  await page.evaluate(() => {
    const otherBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Other'));
    if (otherBtn) otherBtn.click();
  });
  await sleep(600);
  await page.evaluate(() => window.scrollTo(0, 300));
  await sleep(300);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_phone_compact_feelings_other_input.png') });
  console.log('Saved 03_phone_compact_feelings_other_input.png');

  // 4. Subtab: Mood Journal
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Journal'));
    if (tab) tab.click();
  });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '04_phone_compact_journal_tab.png') });
  console.log('Saved 04_phone_compact_journal_tab.png');

  // 5. Open Five-Point Scale Modal
  await page.evaluate(() => {
    const scaleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Scale'));
    if (scaleBtn) scaleBtn.click();
  });
  await sleep(800);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '05_phone_compact_five_point_scale.png') });
  console.log('Saved 05_phone_compact_five_point_scale.png');

  // Select Level 4 (Losing Control)
  await page.evaluate(() => {
    const l4 = document.querySelector('button[aria-label*="Level 4"]');
    if (l4) l4.click();
  });
  await sleep(400);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '06_phone_compact_five_point_level4.png') });
  console.log('Saved 06_phone_compact_five_point_level4.png');

  // Close Five-Point Scale
  await page.keyboard.press('Escape');
  await sleep(400);

  // 6. Open Coping Toolkit Modal (Breathing)
  await page.evaluate(() => {
    const calmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Calm Tools'));
    if (calmBtn) calmBtn.click();
  });
  await sleep(800);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '07_phone_compact_coping_breathing.png') });
  console.log('Saved 07_phone_compact_coping_breathing.png');

  // Switch to Calm Tools Tab inside Coping Toolkit
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Calm Tools'));
    if (tab) tab.click();
  });
  await sleep(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '08_phone_compact_coping_tools.png') });
  console.log('Saved 08_phone_compact_coping_tools.png');

  // Switch to Break Timer Tab
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Break Timer'));
    if (tab) tab.click();
  });
  await sleep(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '09_phone_compact_coping_timer.png') });
  console.log('Saved 09_phone_compact_coping_timer.png');

  // Switch to 5-4-3-2-1 Grounding Tab
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('5-4-3-2-1'));
    if (tab) tab.click();
  });
  await sleep(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '10_phone_compact_coping_grounding.png') });
  console.log('Saved 10_phone_compact_coping_grounding.png');

  // Close Coping Toolkit
  await page.keyboard.press('Escape');
  await sleep(400);

  // 7. Open Mood Journal Modal (New Entry)
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Journal'));
    if (tab) tab.click();
  });
  await sleep(400);
  await page.evaluate(() => {
    const newEntryBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('New Entry'));
    if (newEntryBtn) newEntryBtn.click();
  });
  await sleep(800);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '11_phone_compact_mood_journal_modal.png') });
  console.log('Saved 11_phone_compact_mood_journal_modal.png');

  // Scroll down in Mood Journal Modal
  await page.evaluate(() => {
    const modalBody = document.querySelector('[role="dialog"] .overflow-y-auto');
    if (modalBody) modalBody.scrollTop = 350;
  });
  await sleep(400);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '12_phone_compact_mood_journal_body.png') });
  console.log('Saved 12_phone_compact_mood_journal_body.png');

  // Close Mood Journal Modal
  await page.keyboard.press('Escape');
  await sleep(400);

  // ==========================================
  // VIEWPORT 2: iPhone 16 Pro Portrait (393 x 852)
  // ==========================================
  console.log('\n--- Viewport 2: iPhone 16 Pro Portrait (393x852) ---');
  await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.goto('http://127.0.0.1:3000/?view=feelings', { waitUntil: 'networkidle2' });
  await sleep(800);

  // 13. iPhone 16 Pro Feelings Hub
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '13_iphone_portrait_feelings_hub.png') });
  console.log('Saved 13_iphone_portrait_feelings_hub.png');

  // 14. iPhone 16 Pro Five Point Scale
  await page.evaluate(() => {
    const scaleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Scale'));
    if (scaleBtn) scaleBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '14_iphone_portrait_five_point_scale.png') });
  console.log('Saved 14_iphone_portrait_five_point_scale.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // 15. iPhone 16 Pro Coping Toolkit
  await page.evaluate(() => {
    const calmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Calm Tools'));
    if (calmBtn) calmBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '15_iphone_portrait_coping_toolkit.png') });
  console.log('Saved 15_iphone_portrait_coping_toolkit.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // ==========================================
  // VIEWPORT 3: Phone Landscape (852 x 393)
  // ==========================================
  console.log('\n--- Viewport 3: Phone Landscape (852x393) ---');
  await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto('http://127.0.0.1:3000/?view=feelings', { waitUntil: 'networkidle2' });
  await sleep(800);

  // 16. Landscape Feelings Hub
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '16_phone_landscape_feelings_hub.png') });
  console.log('Saved 16_phone_landscape_feelings_hub.png');

  // 17. Landscape Five Point Scale
  await page.evaluate(() => {
    const scaleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Scale'));
    if (scaleBtn) scaleBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '17_phone_landscape_five_point_scale.png') });
  console.log('Saved 17_phone_landscape_five_point_scale.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // 18. Landscape Coping Toolkit (Breathing)
  await page.evaluate(() => {
    const calmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Calm Tools'));
    if (calmBtn) calmBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '18_phone_landscape_coping_breathing.png') });
  console.log('Saved 18_phone_landscape_coping_breathing.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // 19. Landscape Mood Journal Modal
  await page.evaluate(() => {
    const tab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Journal'));
    if (tab) tab.click();
  });
  await sleep(400);
  await page.evaluate(() => {
    const newEntryBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('New Entry'));
    if (newEntryBtn) newEntryBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '19_phone_landscape_mood_journal.png') });
  console.log('Saved 19_phone_landscape_mood_journal.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // ==========================================
  // VIEWPORT 4: iPad Portrait (820 x 1180) & Landscape (1180 x 820)
  // ==========================================
  console.log('\n--- Viewport 4: iPad (820x1180 & 1180x820) ---');
  await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 2, isMobile: false });
  await page.goto('http://127.0.0.1:3000/?view=feelings', { waitUntil: 'networkidle2' });
  await sleep(800);

  // 20. iPad Portrait Feelings Hub
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '20_ipad_portrait_feelings_hub.png') });
  console.log('Saved 20_ipad_portrait_feelings_hub.png');

  // 21. iPad Portrait Five Point Scale
  await page.evaluate(() => {
    const scaleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Scale'));
    if (scaleBtn) scaleBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '21_ipad_portrait_five_point_scale.png') });
  console.log('Saved 21_ipad_portrait_five_point_scale.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // 22. iPad Portrait Coping Toolkit
  await page.evaluate(() => {
    const calmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Calm Tools'));
    if (calmBtn) calmBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '22_ipad_portrait_coping_toolkit.png') });
  console.log('Saved 22_ipad_portrait_coping_toolkit.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // 23. iPad Landscape (1180x820) Feelings Hub
  await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isMobile: false });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '23_ipad_landscape_feelings_hub.png') });
  console.log('Saved 23_ipad_landscape_feelings_hub.png');

  // 24. iPad Landscape Coping Toolkit
  await page.evaluate(() => {
    const calmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Calm Tools'));
    if (calmBtn) calmBtn.click();
  });
  await sleep(700);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '24_ipad_landscape_coping_toolkit.png') });
  console.log('Saved 24_ipad_landscape_coping_toolkit.png');
  await page.keyboard.press('Escape');

  await browser.close();
  console.log('\n=== PART 7 AUDIT SCREENSHOTS COMPLETED! ===');
}

run().catch((err) => {
  console.error('Audit capture failed:', err);
  process.exit(1);
});
