const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const personasToTest = ['amy', 'bryce', 'ryan', 'danny'];

const sentenceTestCases = [
  { name: 'I Want Water', words: ['I', 'Want', 'Water'], expectedSlugContains: ['iwantwater', 'water'] },
  { name: 'I Want Drink', words: ['I', 'Want', 'Drink'], expectedSlugContains: ['iwanttodrink', 'iwantadrink', 'iwantwater', 'drink'] },
  { name: 'Need Bathroom', words: ['Need', 'Bathroom'], expectedSlugContains: ['ineedthebathroom', 'ineedbathroom', 'bathroom'] },
  { name: 'I Feel Sad', words: ['I', 'Feel', 'Sad'], expectedSlugContains: ['ifeelsad', 'sad'] },
  { name: 'Please Help', words: ['Please', 'Help'], expectedSlugContains: ['pleasehelp', 'help'] },
];

async function runTest() {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const allResults = [];

  for (const persona of personasToTest) {
    console.log(`\n======================================================`);
    console.log(`TESTING PERSONA: ${persona.toUpperCase()}`);
    console.log(`======================================================`);

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    const audioFetches = [];
    const speechLogs = [];
    const errors = [];

    page.on('console', msg => {
      const t = msg.text();
      if (t.includes('[AAC Speech]') || t.includes('[Audio]')) {
        speechLogs.push(t);
        console.log(`  [CONSOLE] ${t}`);
      }
      if (t.includes('speakWithBrowserSpeechSynthesis') || t.includes('system speech') || t.includes('Error')) {
        if (t.includes('system speech')) errors.push(`FALLBACK_TO_SYSTEM: ${t}`);
      }
    });

    page.on('response', res => {
      const u = res.url();
      if (u.includes('/assets/audio/aac/')) {
        audioFetches.push({ status: res.status(), url: u });
        console.log(`  [FETCH] ${res.status()} ${u}`);
      }
    });

    // Set voice in localStorage
    await page.evaluateOnNewDocument((p) => {
      localStorage.setItem('beeyou_app_state_v1', JSON.stringify({
        settings: {
          voicePersona: p,
          language: 'en'
        }
      }));
    }, persona);

    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

    // Open AAC
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1200));

    const clickTile = async (txt) => {
      return await page.evaluate((word) => {
        const all = Array.from(document.querySelectorAll('*'));
        const span = all.find(el => el.children.length === 0 && el.textContent?.trim().toLowerCase() === word.toLowerCase());
        const btn = span ? span.closest('button') : null;
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      }, txt);
    };

    const clearSentence = async () => {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const clearBtn = btns.find(b => b.title?.toLowerCase().includes('clear') || b.textContent?.toLowerCase().includes('clear'));
        if (clearBtn) clearBtn.click();
      });
      await new Promise(r => setTimeout(r, 400));
    };

    for (const testCase of sentenceTestCases) {
      console.log(`\n  --- Case: "${testCase.name}" (${persona}) ---`);
      await clearSentence();

      // Click each word
      for (const w of testCase.words) {
        const clicked = await clickTile(w);
        if (!clicked) console.log(`    WARNING: tile "${w}" not found or not clickable`);
        await new Promise(r => setTimeout(r, 600));
      }

      // Check sentence strip text
      const stripText = await page.evaluate(() => {
        const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
        return strip ? strip.innerText.replace(/\n+/g, ' ') : '';
      });
      console.log(`    Strip Text: "${stripText}"`);

      // Click SPEAK on sentence bar
      const fetchesBefore = audioFetches.length;
      const logsBefore = speechLogs.length;

      const clickedSpeak = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const speakBtn = btns.find(b => b.textContent?.includes('SPEAK') && !b.disabled);
        if (speakBtn) {
          speakBtn.click();
          return true;
        }
        return false;
      });
      console.log(`    Clicked SPEAK: ${clickedSpeak}`);

      // Wait for speech execution
      await new Promise(r => setTimeout(r, 1800));

      const newFetches = audioFetches.slice(fetchesBefore);
      const newLogs = speechLogs.slice(logsBefore);

      // Verify that newFetches contain the persona's sentence audio
      const personaFetches = newFetches.filter(f => f.url.includes(`/assets/audio/aac/${persona}/`));
      const alienFetches = newFetches.filter(f => f.url.includes('/assets/audio/aac/') && !f.url.includes(`/assets/audio/aac/${persona}/`));
      
      const passPersona = personaFetches.length > 0 && personaFetches.every(f => f.status === 200);
      const noAlien = alienFetches.length === 0;
      const noFallback = !newLogs.some(l => l.includes('system speech'));

      console.log(`    -> Persona Audio Fetched: ${personaFetches.length > 0 ? 'YES (200 OK)' : 'NO'}`);
      console.log(`    -> Wrong Persona Fetched: ${alienFetches.length > 0 ? 'FAIL: ' + JSON.stringify(alienFetches) : 'NONE (PASS)'}`);
      console.log(`    -> Fallback to System TTS: ${noFallback ? 'NONE (PASS)' : 'FAIL'}`);

      allResults.push({
        persona,
        case: testCase.name,
        pass: passPersona && noAlien && noFallback,
        fetches: newFetches.map(f => f.url.split('/').slice(-2).join('/')),
        logs: newLogs
      });
    }

    await page.close();
  }

  await browser.close();

  console.log('\n======================================================');
  console.log('SUMMARY RESULTS:');
  console.log('======================================================');
  let allPassed = true;
  for (const r of allResults) {
    const status = r.pass ? 'PASS' : 'FAIL';
    if (!r.pass) allPassed = false;
    console.log(`[${status}] [${r.persona.padEnd(5)}] ${r.case.padEnd(15)} => fetches: ${JSON.stringify(r.fetches)}`);
  }
  console.log(`\nOVERALL STATUS: ${allPassed ? 'ALL TESTS PASSED PERFECTLY' : 'SOME TESTS FAILED'}`);
}

runTest().catch(err => {
  console.error('Test runner fatal error:', err);
  process.exit(1);
});
