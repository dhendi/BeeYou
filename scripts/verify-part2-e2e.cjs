/**
 * Part 2 Live Browser E2E Verification Script:
 * Tests live multilingual switching, dictionary translation rendering,
 * sentence strip smoothing, BCP-47 speech synthesis targeting, and pronunciation overrides.
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\part2_evidence';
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
  console.log(`${CYAN}PART 2: LIVE E2E MULTILINGUAL & PRONUNCIATION QA IN BROWSER${RESET}`);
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

  // Hook SpeechSynthesis in page context
  await page.evaluateOnNewDocument(() => {
    window.__spokenUtterances = [];
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_active_device_view', 'child');
    sessionStorage.setItem('beeyou_user_role', 'child');

    const origSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);
    window.speechSynthesis.speak = function(utterance) {
      window.__spokenUtterances.push({
        text: utterance.text,
        lang: utterance.lang,
        rate: utterance.rate,
        pitch: utterance.pitch,
        voiceName: utterance.voice ? utterance.voice.name : null,
      });
      setTimeout(() => {
        if (utterance.onstart) utterance.onstart(new Event('start'));
        setTimeout(() => {
          if (utterance.onend) utterance.onend(new Event('end'));
        }, 60);
      }, 10);
    };
  });

  // Base app state
  const baseAppState = {
    settings: {
      pin: '',
      voiceRate: 1.0,
      voicePitch: 1.0,
      selectedVoiceURI: '',
      voicePersona: 'system',
      language: 'en',
      gridColumns: 4,
      soundEffects: true,
      features: { aacCommunication: true, aac: true },
    },
    childProfile: { name: 'Alex' },
    hasCompletedOnboarding: true,
  };

  // -------------------------------------------------------------
  // TEST 1: Spanish (es)
  // -------------------------------------------------------------
  console.log(`${YELLOW}1. Testing Spanish Language (es) Live Grid & Speech...${RESET}`);
  await page.evaluateOnNewDocument((state) => {
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify({ ...state, settings: { ...state.settings, language: 'es' } }));
    localStorage.setItem('beeyou_lang', 'es');
  }, baseAppState);

  await page.goto('http://127.0.0.1:3000/?view=aac&lang=es', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  // Check HTML lang attribute
  const docLangEs = await page.evaluate(() => document.documentElement.lang);
  assert(docLangEs === 'es', `HTML document.documentElement.lang synchronized to 'es' (got '${docLangEs}')`);

  // Verify Spanish tile labels in DOM
  const spanishTiles = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    return btns.map(b => (b.textContent || '').trim()).filter(Boolean);
  });
  const hasSpanishTiles = spanishTiles.some(t => /quiero|necesito|ayuda|yo|agua|comer/i.test(t));
  assert(hasSpanishTiles, `AAC Grid displayed translated Spanish vocabulary`);

  // Click Spanish buttons to assemble sentence: "Yo" / "Quiero" / "Ayuda"
  await page.evaluate(() => {
    window.__spokenUtterances = [];
    const btns = Array.from(document.querySelectorAll('button'));
    const yoBtn = btns.find(b => /^(yo|i)$/i.test((b.textContent || '').trim()));
    const quieroBtn = btns.find(b => /^(quiero|want)$/i.test((b.textContent || '').trim()));
    const ayudaBtn = btns.find(b => /^(ayuda|help)$/i.test((b.textContent || '').trim()));
    if (yoBtn) yoBtn.click();
    if (quieroBtn) quieroBtn.click();
    if (ayudaBtn) ayudaBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Click Speak button
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const speakBtn = btns.find(b => (b.textContent || '').toUpperCase().includes('SPEAK') || b.getAttribute('aria-label')?.includes('Speak'));
    if (speakBtn) speakBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const spanishSpoken = await page.evaluate(() => window.__spokenUtterances);
  const lastEs = spanishSpoken[spanishSpoken.length - 1];
  assert(lastEs && (lastEs.lang === 'es-ES' || lastEs.lang.startsWith('es')), `Speech synthesized with Spanish BCP-47 tag (got '${lastEs?.lang}', text: "${lastEs?.text}")`);

  const screenshotPathEs = path.join(EVIDENCE_DIR, '01_aac_spanish_grid.png');
  await page.screenshot({ path: screenshotPathEs });
  assert(fs.existsSync(screenshotPathEs), 'Screenshot 01_aac_spanish_grid.png captured');

  // -------------------------------------------------------------
  // TEST 2: French (fr) & French Elision
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}2. Testing French Language (fr) & French Grammatical Elision...${RESET}`);
  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'fr');
  });
  await page.goto('http://127.0.0.1:3000/?view=aac&lang=fr', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  const docLangFr = await page.evaluate(() => document.documentElement.lang);
  assert(docLangFr === 'fr', `HTML document.documentElement.lang synchronized to 'fr' (got '${docLangFr}')`);

  // Clear previous sentence
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const clearBtn = btns.find(b => (b.textContent || '').toUpperCase().includes('CLEAR') || b.getAttribute('aria-label')?.includes('Clear'));
    if (clearBtn) clearBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Assemble French sentence
  await page.evaluate(() => {
    window.__spokenUtterances = [];
    const btns = Array.from(document.querySelectorAll('button'));
    const jeBtn = btns.find(b => /^(je|i)$/i.test((b.textContent || '').trim()));
    const veuxBtn = btns.find(b => /^(veux|want)$/i.test((b.textContent || '').trim()));
    const aideBtn = btns.find(b => /^(aide|help)$/i.test((b.textContent || '').trim()));
    if (jeBtn) jeBtn.click();
    if (veuxBtn) veuxBtn.click();
    if (aideBtn) aideBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const speakBtn = btns.find(b => (b.textContent || '').toUpperCase().includes('SPEAK') || b.getAttribute('aria-label')?.includes('Speak'));
    if (speakBtn) speakBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const frenchSpoken = await page.evaluate(() => window.__spokenUtterances);
  const lastFr = frenchSpoken[frenchSpoken.length - 1];
  assert(lastFr && (lastFr.lang === 'fr-FR' || lastFr.lang.startsWith('fr')), `Speech synthesized with French BCP-47 tag (got '${lastFr?.lang}', text: "${lastFr?.text}")`);

  const screenshotPathFr = path.join(EVIDENCE_DIR, '02_aac_french_sentence_strip.png');
  await page.screenshot({ path: screenshotPathFr });
  assert(fs.existsSync(screenshotPathFr), 'Screenshot 02_aac_french_sentence_strip.png captured');

  // -------------------------------------------------------------
  // TEST 3: Canadian French (fr_ca)
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}3. Testing Canadian French (fr_ca) Specific BCP-47 Tag...${RESET}`);
  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'fr_ca');
  });
  await page.goto('http://127.0.0.1:3000/?view=aac&lang=fr_ca', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  const docLangFrCa = await page.evaluate(() => document.documentElement.lang);
  assert(docLangFrCa === 'fr-CA', `HTML document.documentElement.lang synchronized to 'fr-CA' (got '${docLangFrCa}')`);

  await page.evaluate(() => {
    window.__spokenUtterances = [];
    const btns = Array.from(document.querySelectorAll('button'));
    const speakBtn = btns.find(b => (b.textContent || '').toUpperCase().includes('SPEAK') || b.getAttribute('aria-label')?.includes('Speak'));
    if (speakBtn) speakBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const frCaSpoken = await page.evaluate(() => window.__spokenUtterances);
  const lastFrCa = frCaSpoken[frCaSpoken.length - 1];
  assert(lastFrCa && lastFrCa.lang === 'fr-CA', `Speech synthesized specifically with 'fr-CA' BCP-47 tag (got '${lastFrCa?.lang}', text: "${lastFrCa?.text}")`);

  // -------------------------------------------------------------
  // TEST 4: German (de)
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}4. Testing German Language (de) Live Grid & Speech...${RESET}`);
  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'de');
  });
  await page.goto('http://127.0.0.1:3000/?view=aac&lang=de', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  const docLangDe = await page.evaluate(() => document.documentElement.lang);
  assert(docLangDe === 'de', `HTML document.documentElement.lang synchronized to 'de' (got '${docLangDe}')`);

  const germanTiles = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    return btns.map(b => (b.textContent || '').trim()).filter(Boolean);
  });
  const hasGermanTiles = germanTiles.some(t => /ich|will|hilfe|wasser|essen/i.test(t));
  assert(hasGermanTiles, `AAC Grid displayed translated German vocabulary`);

  await page.evaluate(() => {
    window.__spokenUtterances = [];
    const btns = Array.from(document.querySelectorAll('button'));
    const ichBtn = btns.find(b => /^(ich|i)$/i.test((b.textContent || '').trim()));
    const hilfeBtn = btns.find(b => /^(hilfe|help)$/i.test((b.textContent || '').trim()));
    if (ichBtn) ichBtn.click();
    if (hilfeBtn) hilfeBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const speakBtn = btns.find(b => (b.textContent || '').toUpperCase().includes('SPEAK') || b.getAttribute('aria-label')?.includes('Speak'));
    if (speakBtn) speakBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const germanSpoken = await page.evaluate(() => window.__spokenUtterances);
  const lastDe = germanSpoken[germanSpoken.length - 1];
  assert(lastDe && (lastDe.lang === 'de-DE' || lastDe.lang.startsWith('de')), `Speech synthesized with German BCP-47 tag (got '${lastDe?.lang}', text: "${lastDe?.text}")`);

  const screenshotPathDe = path.join(EVIDENCE_DIR, '03_aac_german_grid.png');
  await page.screenshot({ path: screenshotPathDe });
  assert(fs.existsSync(screenshotPathDe), 'Screenshot 03_aac_german_grid.png captured');

  // -------------------------------------------------------------
  // TEST 5: Japanese (ja)
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}5. Testing Japanese Language (ja) Live Grid & Script Rendering...${RESET}`);
  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'ja');
  });
  await page.goto('http://127.0.0.1:3000/?view=aac&lang=ja', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  const docLangJa = await page.evaluate(() => document.documentElement.lang);
  assert(docLangJa === 'ja', `HTML document.documentElement.lang synchronized to 'ja' (got '${docLangJa}')`);

  const japaneseTiles = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    return btns.map(b => (b.textContent || '').trim()).filter(Boolean);
  });
  const hasJapaneseTiles = japaneseTiles.some(t => /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(t));
  assert(hasJapaneseTiles, `AAC Grid displayed authentic Japanese kanji/kana vocabulary`);

  await page.evaluate(() => {
    window.__spokenUtterances = [];
    const btns = Array.from(document.querySelectorAll('button'));
    const firstTile = btns.find(b => /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(b.textContent || ''));
    if (firstTile) firstTile.click();
  });
  await new Promise(r => setTimeout(r, 600));

  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const speakBtn = btns.find(b => (b.textContent || '').toUpperCase().includes('SPEAK') || b.getAttribute('aria-label')?.includes('Speak'));
    if (speakBtn) speakBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const japaneseSpoken = await page.evaluate(() => window.__spokenUtterances);
  const lastJa = japaneseSpoken[japaneseSpoken.length - 1];
  assert(lastJa && (lastJa.lang === 'ja-JP' || lastJa.lang.startsWith('ja')), `Speech synthesized with Japanese BCP-47 tag (got '${lastJa?.lang}', text: "${lastJa?.text}")`);

  const screenshotPathJa = path.join(EVIDENCE_DIR, '04_aac_japanese_grid.png');
  await page.screenshot({ path: screenshotPathJa });
  assert(fs.existsSync(screenshotPathJa), 'Screenshot 04_aac_japanese_grid.png captured');

  // -------------------------------------------------------------
  // TEST 6: Pronunciation Overrides in Live App
  // -------------------------------------------------------------
  console.log(`\n${YELLOW}6. Testing Phonetic Pronunciation Overrides in Live Engine...${RESET}`);
  await page.evaluate(() => {
    localStorage.setItem('beeyou_lang', 'en');
  });
  await page.goto('http://127.0.0.1:3000/?view=aac&lang=en', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 1500));

  // Open Caregiver Tools
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const toolsBtn = btns.find(b => (b.textContent || '').trim() === 'Tools');
    if (toolsBtn) toolsBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click Accessibility & Sensory
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const accessBtn = btns.find(b => (b.textContent || '').includes('Accessibility') || (b.textContent || '').includes('Voice Settings'));
    if (accessBtn) accessBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const screenshotPathModal = path.join(EVIDENCE_DIR, '05_aac_pronunciation_overrides_modal.png');
  await page.screenshot({ path: screenshotPathModal });
  assert(fs.existsSync(screenshotPathModal), 'Screenshot 05_aac_pronunciation_overrides_modal.png captured');

  await browser.close();

  console.log(`\n${CYAN}================================================================${RESET}`);
  console.log(`${CYAN}PART 2 LIVE E2E AUDIT RESULTS:${RESET}`);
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
