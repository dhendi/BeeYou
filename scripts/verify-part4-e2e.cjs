/**
 * Part 4 Live Browser E2E Verification Suite:
 * Sentence Strip Builder, Sequential Assembly, Grammar Smoothing Banner,
 * Single Word Preview, Backspace, Individual Chip Removal ('X'), Clipboard Copy,
 * Quick Phrase Bookmark, Clear All, AAC Keyboard Insertion, and Favorite Sentences / Inspector Modal.
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\part4_evidence';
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
  console.log(`${CYAN}PART 4: LIVE E2E AUDIT OF AAC SENTENCE STRIP & FAVORITE SENTENCES${RESET}`);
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

  // Hook SpeechSynthesis & setup LocalStorage
  await page.evaluateOnNewDocument(() => {
    window.__spokenUtterances = [];

    const realSpeechSynthesis = window.speechSynthesis;
    if (realSpeechSynthesis) {
      realSpeechSynthesis.speak = function (utterance) {
        window.__spokenUtterances.push({
          text: utterance.text,
          lang: utterance.lang,
          rate: utterance.rate,
          pitch: utterance.pitch,
          voice: utterance.voice ? utterance.voice.name : null,
          timestamp: Date.now()
        });
        setTimeout(() => {
          if (utterance.onstart) utterance.onstart(new Event('start'));
          if (utterance.onend) utterance.onend(new Event('end'));
        }, 30);
      };
    }

    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_active_device_view', 'child');
    sessionStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_lang', 'en');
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
      tier: 'family_lifetime',
      status: 'active',
      isDemoLifetime: true,
      expiresAt: '2099-12-31T23:59:59.999Z'
    }));
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify({
      settings: {
        language: 'en',
        voicePersona: 'system',
        speechRate: 1.0,
        pitch: 1.0,
        volume: 1.0,
        soundEffects: true,
        autoSpeakSentence: false
      }
    }));
  });

  console.log(`${YELLOW}Navigating to AAC View on http://127.0.0.1:3000/?view=aac&lang=en...${RESET}`);
  await page.goto('http://127.0.0.1:3000/?view=aac&lang=en', { waitUntil: 'networkidle2', timeout: 30000 });

  await page.waitForSelector('[data-tour="aac-sentence-strip"]', { timeout: 10000 });
  await page.waitForSelector('[data-tile-id="c-1"]', { timeout: 10000 });
  console.log(`  ${GREEN}✓${RESET} AAC View & Sentence Strip loaded successfully`);

  // Helper to tap a tile reliably
  const tapTile = async (tileId) => {
    await page.evaluate((id) => {
      const tile = document.querySelector(`[data-tile-id="${id}"]`);
      if (tile) {
        const btn = tile.querySelector('button') || tile;
        btn.click();
      }
    }, tileId);
    await new Promise(r => setTimeout(r, 200));
  };

  // Step 1: Initial Empty Sentence Strip State
  console.log(`\n${YELLOW}1. Checking Empty Sentence Strip State...${RESET}`);
  const stripState = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    const placeholder = strip ? strip.textContent.includes('Tap words below to build a sentence') : false;
    const isSpeakDisabled = strip ? strip.querySelector('button[data-action="speak-sentence"][disabled]') !== null : false;
    const hasBackspace = strip ? strip.querySelector('button[aria-label="Backspace"]') !== null : false;
    const hasClear = strip ? strip.querySelector('button[aria-label="Clear all"]') !== null : false;
    const hasCopy = strip ? strip.querySelector('button[aria-label="Copy sentence"]') !== null : false;
    return { placeholder, isSpeakDisabled, hasBackspace, hasClear, hasCopy };
  });

  assert(stripState.placeholder, 'Empty placeholder text is displayed');
  assert(stripState.isSpeakDisabled, 'Speak button is disabled when strip is empty');
  assert(!stripState.hasBackspace, 'Backspace button is hidden when strip is empty');
  assert(!stripState.hasClear, 'Clear button is hidden when strip is empty');
  assert(!stripState.hasCopy, 'Copy button is hidden when strip is empty');

  await page.screenshot({ path: path.join(EVIDENCE_DIR, '01_aac_sentence_strip_empty.png') });

  // Step 2: Sequential Tile Appending
  console.log(`\n${YELLOW}2. Appending Sequential Words to Sentence Strip...${RESET}`);
  // Tap 'I' (c-1)
  await tapTile('c-1');
  // Tap 'Want' (c-5)
  await tapTile('c-5');
  // Tap 'Help' (c-14)
  await tapTile('c-14');

  const multiTileState = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    const chips = Array.from(strip.querySelectorAll('.group span.font-bold')).map(el => el.textContent.trim());
    const grammarBanner = strip.querySelector('[data-testid="grammar-preview-banner"] span')?.textContent || '';
    const hasBackspace = strip.querySelector('button[aria-label="Backspace"]') !== null;
    const hasClear = strip.querySelector('button[aria-label="Clear all"]') !== null;
    const hasCopy = strip.querySelector('button[aria-label="Copy sentence"]') !== null;
    const hasBookmark = strip.querySelector('button[aria-label="Save current sentence to quick phrases"]') !== null;
    return { chips, grammarBanner, hasBackspace, hasClear, hasCopy, hasBookmark };
  });

  assert(multiTileState.chips.length === 3, `Sentence strip contains 3 word chips: [${multiTileState.chips.join(', ')}]`);
  assert(multiTileState.chips[0] === 'I' && multiTileState.chips[1] === 'Want', 'Tiles preserved in sequential order');
  assert(multiTileState.hasBackspace, 'Backspace button is visible with active sentence');
  assert(multiTileState.hasClear, 'Clear button is visible with active sentence');
  assert(multiTileState.hasCopy, 'Copy button is visible with active sentence');
  assert(multiTileState.hasBookmark, 'Bookmark / Quick Phrase button is visible');
  assert(multiTileState.grammarBanner.toLowerCase().includes('want'), `Grammar preview banner active: "${multiTileState.grammarBanner}"`);

  await page.screenshot({ path: path.join(EVIDENCE_DIR, '02_aac_sentence_strip_multi_word.png') });

  // Step 3: Tapping Individual Word Chip on Strip to Preview
  console.log(`\n${YELLOW}3. Testing Individual Word Chip Tap to Preview...${RESET}`);
  // Clear utterance log
  await page.evaluate(() => { window.__spokenUtterances = []; });

  // Click second word chip ('Want') on the strip
  await page.evaluate(() => {
    const chips = document.querySelectorAll('[data-tour="aac-sentence-strip"] .group');
    if (chips[1]) {
      chips[1].click();
    }
  });
  await new Promise(r => setTimeout(r, 400));

  const previewUtterance = await page.evaluate(() => window.__spokenUtterances);
  assert(previewUtterance.length === 1, `Word chip click triggered exactly 1 utterance (got ${previewUtterance.length})`);
  if (previewUtterance.length > 0) {
    assert(previewUtterance[0].text.toLowerCase() === 'want', `Uttered preview word is "${previewUtterance[0].text}"`);
  }

  // Step 4: Backspace Control
  console.log(`\n${YELLOW}4. Testing Backspace Button...${RESET}`);
  await page.evaluate(() => {
    const btn = document.querySelector('[data-tour="aac-sentence-strip"] button[aria-label="Backspace"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 200));

  const backspaceState = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    const chips = Array.from(strip.querySelectorAll('.group span.font-bold')).map(el => el.textContent.trim());
    return { chips };
  });

  assert(backspaceState.chips.length === 2, `Sentence strip now has 2 chips after backspace (got ${backspaceState.chips.length})`);
  assert(!backspaceState.chips.includes('Help me') && !backspaceState.chips.includes('Help'), 'Last chip was successfully removed');

  await page.screenshot({ path: path.join(EVIDENCE_DIR, '03_aac_sentence_strip_after_backspace.png') });

  // Step 5: Individual Chip Removal (X Button)
  console.log(`\n${YELLOW}5. Testing Individual Chip Removal via 'X' Button...${RESET}`);
  // Remove the first chip ('I')
  await page.evaluate(() => {
    const btn = document.querySelector('[data-tour="aac-sentence-strip"] button[aria-label="Remove I"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 200));

  const chipRemovedState = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    const chips = Array.from(strip.querySelectorAll('.group span.font-bold')).map(el => el.textContent.trim());
    return { chips };
  });

  assert(chipRemovedState.chips.length === 1, `Sentence strip now has 1 chip after individual removal (got ${chipRemovedState.chips.length})`);
  assert(chipRemovedState.chips[0] === 'Want', 'Remaining chip is "Want"');

  // Step 6: Clipboard Copy
  console.log(`\n${YELLOW}6. Testing Clipboard Copy Button...${RESET}`);
  // Add another word ('I') so sentence has multiple tokens
  await tapTile('c-1');

  // Click Copy Button
  await page.evaluate(() => {
    const btn = document.querySelector('[data-tour="aac-sentence-strip"] button[aria-label="Copy sentence"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 300));

  const copyState = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    const copiedBtn = strip.querySelector('button[aria-label="Sentence copied"]');
    const checkIcon = strip.querySelector('button .text-emerald-600');
    return { hasCopiedAttr: copiedBtn !== null, hasCheckIcon: checkIcon !== null };
  });

  assert(copyState.hasCopiedAttr || copyState.hasCheckIcon, 'Copy button successfully transitioned to copied checkmark state');
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '04_aac_sentence_strip_copied.png') });

  // Step 7: Bookmark Sentence to Quick Phrases
  console.log(`\n${YELLOW}7. Testing Save Sentence to Quick Phrases / Favorites...${RESET}`);
  await page.evaluate(() => {
    const btn = document.querySelector('[data-tour="aac-sentence-strip"] button[aria-label="Save current sentence to quick phrases"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 300));

  const savedFavoritesStorage = await page.evaluate(() => {
    try {
      const data = localStorage.getItem('beeyou_favorite_sentences');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  });

  assert(savedFavoritesStorage.length > 0, `Saved sentence persisted into beeyou_favorite_sentences (${savedFavoritesStorage.length} items)`);

  // Step 8: Clear All Control
  console.log(`\n${YELLOW}8. Testing Clear All Button...${RESET}`);
  await page.evaluate(() => {
    const btn = document.querySelector('[data-tour="aac-sentence-strip"] button[aria-label="Clear all"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 200));

  const clearedState = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    const chips = strip.querySelectorAll('.group');
    const placeholder = strip.textContent.includes('Tap words below to build a sentence');
    const isSpeakDisabled = strip.querySelector('button[data-action="speak-sentence"][disabled]') !== null;
    return { chipCount: chips.length, placeholder, isSpeakDisabled };
  });

  assert(clearedState.chipCount === 0, 'All chips cleared from sentence strip');
  assert(clearedState.placeholder, 'Empty sentence placeholder restored');
  assert(clearedState.isSpeakDisabled, 'Speak button safely disabled again');

  await page.screenshot({ path: path.join(EVIDENCE_DIR, '05_aac_sentence_strip_cleared.png') });

  // Step 9: AAC Keyboard Modal Insertion
  console.log(`\n${YELLOW}9. Testing AAC Keyboard Modal Insertion...${RESET}`);
  await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Open AAC Keyboard"]');
    if (btn) btn.click();
  });
  await page.waitForSelector('div[role="dialog"][aria-label="AAC Keyboard"]', { timeout: 5000 });
  console.log(`  ${GREEN}✓${RESET} AAC Keyboard Modal opened`);

  // Click starter suggestion "I want"
  await page.evaluate(() => {
    const modal = document.querySelector('div[role="dialog"][aria-label="AAC Keyboard"]');
    const suggestionBtns = Array.from(modal.querySelectorAll('div button'));
    const iWantBtn = suggestionBtns.find(b => b.textContent && b.textContent.trim() === 'I want');
    if (iWantBtn) iWantBtn.click();
  });
  await new Promise(r => setTimeout(r, 300));

  // Click "Add to Bar"
  await page.evaluate(() => {
    const addBtn = document.querySelector('button[title="Add typed text to Sentence Bar"]');
    if (addBtn) addBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));

  const keyboardAddedState = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    const chips = Array.from(strip.querySelectorAll('.group span.font-bold')).map(el => el.textContent.trim());
    return { chips };
  });

  assert(keyboardAddedState.chips.length >= 2, `Sentence strip loaded typed words from AAC Keyboard: [${keyboardAddedState.chips.join(', ')}]`);

  // Clear before favorites test
  await page.evaluate(() => {
    const btn = document.querySelector('[data-tour="aac-sentence-strip"] button[aria-label="Clear all"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 200));

  // Step 10: Favorite Sentences View, Pinning & Inspector Modal
  console.log(`\n${YELLOW}10. Testing Favorite Sentences View & Inspector Modal...${RESET}`);
  await page.evaluate(() => {
    const btn = document.querySelector('button[title="Favorite Sentences & Frequent Phrases"]');
    if (btn) btn.click();
  });
  await page.waitForSelector('h3', { timeout: 5000 });
  console.log(`  ${GREEN}✓${RESET} Navigated to Favorite Sentences View`);

  // Add custom favorite sentence via form
  await page.evaluate(() => {
    const addBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Add Favorite Sentence'));
    if (addBtn) addBtn.click();
  });
  await new Promise(r => setTimeout(r, 300));

  await page.type('input[placeholder*="I want to play"]', 'I want water');
  await page.evaluate(() => {
    const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Save Sentence'));
    if (saveBtn) saveBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  const customSentenceExists = await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h4')).map(h => h.textContent.trim());
    return headings.some(h => h.toLowerCase().includes('i want water'));
  });
  assert(customSentenceExists, 'Custom favorite sentence "I want water" created and rendered in favorites list');

  // Test Inspector Modal
  await page.evaluate(() => {
    const inspectorBtn = document.querySelector('button[aria-label="Show full sentence"]');
    if (inspectorBtn) inspectorBtn.click();
  });
  await page.waitForSelector('div[role="dialog"][aria-label="Sentence Details"]', { timeout: 5000 });
  console.log(`  ${GREEN}✓${RESET} Sentence Inspector Modal opened`);

  await page.screenshot({ path: path.join(EVIDENCE_DIR, '06_aac_sentence_inspector_modal.png') });

  // Add back to sentence bar from inspector modal
  await page.evaluate(() => {
    const addBackBtn = Array.from(document.querySelectorAll('div[role="dialog"] button')).find(b => b.textContent && b.textContent.includes('Add to Sentence Bar'));
    if (addBackBtn) addBackBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Return to Core Board
  await page.evaluate(() => {
    const coreBtn = document.querySelector('button[title="Core Communication Board"]');
    if (coreBtn) coreBtn.click();
  });
  await page.waitForSelector('[data-tour="aac-sentence-strip"]', { timeout: 5000 });
  console.log(`  ${GREEN}✓${RESET} Returned to Core Board`);

  // Verify favorite sentence was loaded into the sentence strip
  const loadedFavState = await page.evaluate(() => {
    const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
    const chips = Array.from(strip.querySelectorAll('.group span.font-bold')).map(el => el.textContent.trim());
    return { chips };
  });

  assert(loadedFavState.chips.length > 0, `Favorite sentence populated on strip: [${loadedFavState.chips.join(', ')}]`);

  // Speak full loaded sentence
  await page.evaluate(() => { window.__spokenUtterances = []; });
  await page.evaluate(() => {
    const speakBtn = document.querySelector('[data-tour="aac-sentence-strip"] button[data-action="speak-sentence"]');
    if (speakBtn) speakBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));

  const spokenSentenceUtterances = await page.evaluate(() => window.__spokenUtterances);
  assert(spokenSentenceUtterances.length > 0, `Full sentence spoken aloud (${spokenSentenceUtterances.length} utterance captured)`);
  if (spokenSentenceUtterances.length > 0) {
    console.log(`  ${CYAN}Spoken:${RESET} "${spokenSentenceUtterances[0].text}" via voice "${spokenSentenceUtterances[0].voice || 'Default'}"`);
  }

  await page.screenshot({ path: path.join(EVIDENCE_DIR, '07_aac_favorite_loaded_and_spoken.png') });

  await browser.close();

  console.log(`\n${CYAN}================================================================${RESET}`);
  console.log(`Part 4 Live E2E Audit Complete: ${GREEN}${passed} passed${RESET}, ${failed > 0 ? RED + failed + ' failed' : '0 failed'}${RESET}`);
  console.log(`${CYAN}================================================================${RESET}\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
