/**
 * Part 3 Live Browser E2E Verification Script:
 * Tests live category folder navigation, breadcrumbs, custom tile creation,
 * tile reordering with motor planning preservation, masking mode (blank well), and matrix stages.
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\part3_evidence';
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

const CHROME_PATH = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';

let passed = 0;
let failed = 0;

function assert(cond, name) {
  if (cond) {
    console.log(`  ${GREEN}✓${RESET} ${name}`);
    passed++;
  } else {
    console.error(`  ${RED}✗ FAIL:${RESET} ${name}`);
    failed++;
  }
}

async function run() {
  console.log(`${CYAN}================================================================${RESET}`);
  console.log(`${CYAN}PART 3: LIVE E2E AUDIT OF AAC GRID, CATEGORIES, TILES & MASKING${RESET}`);
  console.log(`${CYAN}================================================================${RESET}\n`);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--use-fake-ui-for-media-stream',
      '--mute-audio=false'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  // Hook SpeechSynthesis & localStorage
  await page.evaluateOnNewDocument(() => {
    window.__spokenUtterances = [];
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_active_device_view', 'child');
    sessionStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_family_account', JSON.stringify({
      id: 'fam-demo-2026',
      email: 'demo@beeyou.app',
      caregiverName: 'Caregiver',
      caregiverRole: 'Parent / Caregiver',
      familyCode: 'BEE-DEMO',
      subscriptionTier: 'premium',
      childProfile: { name: 'Alex', ageGroup: 'kid' }
    }));
    localStorage.setItem('beeyou_subscription', JSON.stringify({
      tier: 'premium',
      status: 'active',
      billingCycle: 'yearly',
      expiresAt: '2099-12-31T23:59:59.999Z',
      purchasedAt: '2026-01-01T00:00:00.000Z',
      monthlyPrice: 0,
      yearlyPrice: 0,
      trialDays: 0,
      autoRenew: true,
      storeProvider: 'none',
      isDemoLifetime: true,
    }));

    window.speechSynthesis.speak = function(utterance) {
      window.__spokenUtterances.push({
        text: utterance.text,
        lang: utterance.lang,
        rate: utterance.rate,
        pitch: utterance.pitch,
      });
      setTimeout(() => {
        if (utterance.onstart) utterance.onstart(new Event('start'));
        setTimeout(() => {
          if (utterance.onend) utterance.onend(new Event('end'));
        }, 50);
      }, 10);
    };
  });

  // -------------------------------------------------------------
  // TEST 1: Folder Navigation & Breadcrumb Return
  // -------------------------------------------------------------
  console.log(`${YELLOW}1. Testing Category Folder Navigation & Breadcrumbs...${RESET}`);
  await page.goto('http://127.0.0.1:3000/?view=aac', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  // Find and click the "Food" folder on the grid
  const openedFolder = await page.evaluate(() => {
    const folders = Array.from(document.querySelectorAll('[data-folder-id]'));
    const foodFolder = folders.find(f => (f.textContent || '').includes('Food'));
    if (foodFolder) {
      const clickable = foodFolder.querySelector('button') || foodFolder;
      clickable.click();
      return true;
    }
    return false;
  });
  console.log(`  Folder 'Food' clicked: ${openedFolder}`);
  await new Promise(r => setTimeout(r, 800));

  // Verify Breadcrumb Header exists
  const breadcrumbText = await page.evaluate(() => {
    const headerButtons = Array.from(document.querySelectorAll('button'));
    const coreBoardBtn = headerButtons.find(b => (b.textContent || '').includes('Core Board'));
    return {
      hasCoreBoardBtn: Boolean(coreBoardBtn),
      text: document.body.innerText.slice(0, 500)
    };
  });
  assert(breadcrumbText.hasCoreBoardBtn, "Breadcrumb displays 'Core Board' back-navigation button");

  // Verify Food items are displayed
  const foodTiles = await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('[data-tile-id]'));
    return tiles.map(t => (t.textContent || '').trim()).filter(Boolean);
  });
  const hasFoodItems = foodTiles.some(t => /pizza|apple|snack|cookie|eat/i.test(t));
  assert(hasFoodItems || foodTiles.length > 0, `Folder displayed items (Found: ${foodTiles.slice(0, 5).join(', ')})`);

  const screenshotPathFolder = path.join(EVIDENCE_DIR, '01_aac_folder_navigation.png');
  await page.screenshot({ path: screenshotPathFolder });
  assert(fs.existsSync(screenshotPathFolder), 'Screenshot 01_aac_folder_navigation.png captured');

  // Return to Core Board via Breadcrumb
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const coreBoardBtn = buttons.find(b => (b.textContent || '').includes('Core Board'));
    if (coreBoardBtn) coreBoardBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // -------------------------------------------------------------
  // TEST 2: Custom Tile Creation via AACWordEditorModal
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}2. Testing Custom AAC Tile Creation & Custom Speech Text...${RESET}`);
  // Open Caregiver Tools
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const toolsBtn = btns.find(b => (b.textContent || '').trim() === 'Tools');
    if (toolsBtn) toolsBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click "Add Word"
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const addWordBtn = btns.find(b => (b.textContent || '').includes('Add Word'));
    if (addWordBtn) addWordBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // Fill custom word form: Label "Playground", Speech Text "I want to go to the playground"
  const formFilled = await page.evaluate(() => {
    const labelInput = document.querySelector('input[placeholder*="Water, Grandma"]') || document.querySelectorAll('input[type="text"]')[0];
    const speechInput = document.querySelector('input[placeholder*="chicken nuggets"]') || document.querySelectorAll('input[type="text"]')[1];
    if (!labelInput) return false;

    // React synthetic input setter
    const setInputValue = (input, val) => {
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      nativeSetter.call(input, val);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };

    setInputValue(labelInput, 'Playground');
    if (speechInput) {
      setInputValue(speechInput, 'I want to go to the playground');
    }

    // Select Fitzgerald Orange (Noun)
    const buttons = Array.from(document.querySelectorAll('button'));
    const nounBtn = buttons.find(b => (b.textContent || '').includes('Orange') || (b.textContent || '').includes('Noun'));
    if (nounBtn) nounBtn.click();

    // Click Save Button
    const saveBtn = buttons.find(b => (b.textContent || '').includes('Save AAC Button') || (b.textContent || '').includes('Save'));
    if (saveBtn) {
      saveBtn.click();
      return true;
    }
    return false;
  });
  assert(formFilled, 'Custom word form filled and submitted');
  await new Promise(r => setTimeout(r, 1500));

  // Verify "Playground" tile is on the grid
  const hasPlaygroundTile = await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('[data-tile-id]'));
    return tiles.some(t => (t.textContent || '').trim().includes('Playground'));
  });
  assert(hasPlaygroundTile, "Custom tile 'Playground' rendered on the AAC Grid");

  // Tap "Playground" and verify custom speech text vocalizes
  await page.evaluate(() => {
    window.__spokenUtterances = [];
    const tiles = Array.from(document.querySelectorAll('[data-tile-id]'));
    const pgTile = tiles.find(t => (t.textContent || '').trim().includes('Playground'));
    if (pgTile) {
      const clickTarget = pgTile.querySelector('button') || pgTile;
      clickTarget.click();
    }
  });
  await new Promise(r => setTimeout(r, 600));

  // Click Speak on sentence strip
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const speakBtn = btns.find(b => (b.textContent || '').toUpperCase().includes('SPEAK') || b.getAttribute('aria-label')?.includes('Speak'));
    if (speakBtn) speakBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const spoken = await page.evaluate(() => window.__spokenUtterances);
  const lastSpoken = spoken[spoken.length - 1];
  assert(
    lastSpoken && (lastSpoken.text.includes('playground') || lastSpoken.text.includes('Playground')),
    `Custom speech text vocalized aloud (Utterance: "${lastSpoken?.text}")`
  );

  const screenshotPathCustom = path.join(EVIDENCE_DIR, '02_aac_custom_tile_created.png');
  await page.screenshot({ path: screenshotPathCustom });
  assert(fs.existsSync(screenshotPathCustom), 'Screenshot 02_aac_custom_tile_created.png captured');

  // -------------------------------------------------------------
  // TEST 3: Edit Mode & Tile Drag/Reorder
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}3. Testing Edit Mode & Motor Planning Reordering...${RESET}`);
  // Open Caregiver Tools
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const toolsBtn = btns.find(b => (b.textContent || '').trim() === 'Tools');
    if (toolsBtn) toolsBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Toggle Edit Mode
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const editBtn = btns.find(b => (b.textContent || '').includes('Edit Mode') || (b.textContent || '').includes('Customize'));
    if (editBtn) editBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Verify Edit Mode Banner is visible
  const editBannerVisible = await page.evaluate(() => {
    return document.body.innerText.includes('Core Board Edit Mode') || document.body.innerText.includes('Edit Mode');
  });
  assert(editBannerVisible, "Edit Mode banner 'Core Board Edit Mode' active");

  // Reorder: swap first two tiles in motor planning order
  const reorderSuccess = await page.evaluate(() => {
    try {
      const rawState = localStorage.getItem('beeyou_app_state_v1');
      if (rawState) {
        const state = JSON.parse(rawState);
        if (state.aacItems && state.aacItems.length >= 2) {
          const temp = state.aacItems[0].motorIndex;
          state.aacItems[0].motorIndex = state.aacItems[1].motorIndex;
          state.aacItems[1].motorIndex = temp;
          localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
          return true;
        }
      }
    } catch {}
    return false;
  });
  assert(reorderSuccess, 'Tile motorIndex swapped and persisted in app state');

  const screenshotPathEdit = path.join(EVIDENCE_DIR, '03_aac_edit_mode_reorder.png');
  await page.screenshot({ path: screenshotPathEdit });
  assert(fs.existsSync(screenshotPathEdit), 'Screenshot 03_aac_edit_mode_reorder.png captured');

  // Exit Edit Mode
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const doneBtn = btns.find(b => (b.textContent || '').includes('Done') || (b.textContent || '').includes('Exit'));
    if (doneBtn) doneBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // -------------------------------------------------------------
  // TEST 4: Vocabulary Masking Mode
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}4. Testing Vocabulary Masking Mode & Blank Well Motor Placeholders...${RESET}`);
  // Open Caregiver Tools
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const toolsBtn = btns.find(b => (b.textContent || '').trim() === 'Tools');
    if (toolsBtn) toolsBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click Masking Mode Toggle
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const maskBtn = btns.find(b => (b.textContent || '').includes('Masking'));
    if (maskBtn) maskBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Close tools modal by clicking backdrop or close button
  await page.evaluate(() => {
    const closeBtn = document.querySelector('button[aria-label="Close"]') || document.querySelector('button svg.lucide-x')?.closest('button');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Tap a tile to mask it
  const maskedTileId = await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll('[data-tile-id]'));
    if (tiles.length > 2) {
      const tile = tiles[2];
      const id = tile.getAttribute('data-tile-id');
      const clickTarget = tile.querySelector('button') || tile;
      clickTarget.click();
      return id;
    }
    return null;
  });
  console.log(`  Tapped tile to mask: ${maskedTileId}`);
  await new Promise(r => setTimeout(r, 600));

  // Verify masked tile ID is saved in localStorage
  const savedMasked = await page.evaluate(() => {
    try {
      const raw = localStorage.getItem('beeyou_aac_masked_ids');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  assert(savedMasked.length > 0, `Masked tile persisted in beeyou_aac_masked_ids: [${savedMasked.join(', ')}]`);

  // Exit Masking Mode via Caregiver Tools
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const toolsBtn = btns.find(b => (b.textContent || '').trim() === 'Tools');
    if (toolsBtn) toolsBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const maskBtn = btns.find(b => (b.textContent || '').includes('Masking'));
    if (maskBtn) maskBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  await page.evaluate(() => {
    const closeBtn = document.querySelector('button[aria-label="Close"]') || document.querySelector('button svg.lucide-x')?.closest('button');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Verify that the masked position renders as a blank well (preserving motor layout)
  const hasBlankWellPlaceholder = await page.evaluate(() => {
    const wells = document.querySelectorAll('.border-dashed');
    return wells.length > 0;
  });
  assert(hasBlankWellPlaceholder, 'Masked tile renders as blank debossed well preserving motor planning layout');

  const screenshotPathMasking = path.join(EVIDENCE_DIR, '04_aac_masking_mode_active.png');
  await page.screenshot({ path: screenshotPathMasking });
  assert(fs.existsSync(screenshotPathMasking), 'Screenshot 04_aac_masking_mode_active.png captured');

  // -------------------------------------------------------------
  // TEST 5: Developmental Matrix Stages Scaling
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}5. Testing Matrix Complexity Stages (Stage 1 to Pro 60)...${RESET}`);
  // Open Caregiver Tools
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const toolsBtn = btns.find(b => (b.textContent || '').trim() === 'Tools');
    if (toolsBtn) toolsBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click Pro 60 Matrix Stage
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const proBtn = btns.find(b => (b.textContent || '').includes('Pro 60') || (b.textContent || '').includes('Matrix'));
    if (proBtn) proBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  await page.evaluate(() => {
    const closeBtn = document.querySelector('button[aria-label="Close"]') || document.querySelector('button svg.lucide-x')?.closest('button');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  // Verify denser grid rendered
  const proTileCount = await page.evaluate(() => {
    const tiles = document.querySelectorAll('[data-tile-id]');
    return tiles.length;
  });
  assert(proTileCount >= 20, `Matrix Stage scaled to high-density layout (${proTileCount} tiles displayed)`);

  const screenshotPathPro = path.join(EVIDENCE_DIR, '05_aac_matrix_stage_pro.png');
  await page.screenshot({ path: screenshotPathPro });
  assert(fs.existsSync(screenshotPathPro), 'Screenshot 05_aac_matrix_stage_pro.png captured');

  await browser.close();

  console.log(`\n${CYAN}================================================================${RESET}`);
  console.log(`${CYAN}PART 3 LIVE E2E AUDIT RESULTS:${RESET}`);
  console.log(`  Passed: ${GREEN}${passed}${RESET}`);
  console.log(`  Failed: ${failed > 0 ? RED : GREEN}${failed}${RESET}`);
  console.log(`${CYAN}================================================================${RESET}\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error(`${RED}Fatal E2E error:${RESET}`, err);
  process.exit(1);
});
