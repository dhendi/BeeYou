const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const personasToTest = ['amy', 'bryce', 'ryan', 'danny'];

const testCases = [
  { name: 'I Want Water', words: ['I', 'Want', 'Water'] },
  { name: 'I Want Drink', words: ['I', 'Want', 'Drink'] },
  { name: 'Need Bathroom', words: ['Need', 'Bathroom'] },
  { name: 'Please Help', words: ['Please', 'Help'] },
  { name: 'More Please', words: ['More', 'Please'] },
];

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const summary = [];

  for (const persona of personasToTest) {
    console.log(`\n===============================================================`);
    console.log(`[TESTING PERSONA] ${persona.toUpperCase()}`);
    console.log(`===============================================================`);

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    const fetches = [];
    const logs = [];

    page.on('console', msg => {
      const txt = msg.text();
      if (txt.includes('[AAC Speech]') || txt.includes('[Audio]')) {
        logs.push(txt);
        console.log(`  [LOG] ${txt}`);
      }
    });

    page.on('response', res => {
      const u = res.url();
      if (u.includes('/assets/audio/aac/')) {
        fetches.push({ url: u, status: res.status() });
        console.log(`  [AUDIO FETCH] ${res.status()} ${u}`);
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

    // Open AAC tab
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1500));

    // Turn OFF instant speak mode so tapping words only adds them to sentence builder
    // without triggering background speech for each word!
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const instantBtn = btns.find(b => b.title?.includes('Instant Speak') || b.textContent?.includes('Instant'));
      // If active, toggle it off
      if (instantBtn && instantBtn.classList.contains('bg-amber-100')) {
        instantBtn.click();
      }
    });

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
      await new Promise(r => setTimeout(r, 300));
    };

    for (const tc of testCases) {
      console.log(`\n  --- Case: "${tc.name}" ---`);
      await clearSentence();

      for (const w of tc.words) {
        await clickTile(w);
        await new Promise(r => setTimeout(r, 400));
      }

      // Check sentence strip text
      const stripInfo = await page.evaluate(() => {
        const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
        return strip ? strip.innerText.replace(/\n+/g, ' ') : '';
      });
      console.log(`    Strip: "${stripInfo}"`);

      // Wait if still speaking
      await page.waitForFunction(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const stopBtn = btns.find(b => b.title?.includes('Stop') || b.textContent?.includes('STOP'));
        return !stopBtn;
      }, { timeout: 3000 }).catch(() => {});

      // Record count before clicking SPEAK
      const fCountBefore = fetches.length;
      const lCountBefore = logs.length;

      // Click SPEAK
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

      // Wait for speech to execute
      await new Promise(r => setTimeout(r, 2000));

      const newFetches = fetches.slice(fCountBefore);
      const newLogs = logs.slice(lCountBefore);

      const personaFetches = newFetches.filter(f => f.url.includes(`/assets/audio/aac/${persona}/`));
      const alienFetches = newFetches.filter(f => f.url.includes('/assets/audio/aac/') && !f.url.includes(`/assets/audio/aac/${persona}/`));
      const systemSpeechFallback = newLogs.some(l => l.includes('system speech') || l.includes('speakWithBrowserSpeechSynthesis'));

      const isPass = personaFetches.length > 0 && personaFetches.every(f => f.status === 200) && alienFetches.length === 0 && !systemSpeechFallback;

      console.log(`    -> Expected Persona Audio Fetched: ${personaFetches.length > 0 ? personaFetches.map(f => f.url.split('/').pop()).join(', ') : 'NONE'}`);
      console.log(`    -> Wrong Persona Contamination: ${alienFetches.length > 0 ? 'FAIL: ' + JSON.stringify(alienFetches) : 'NONE (PASS)'}`);
      console.log(`    -> Reverted to System Voice: ${systemSpeechFallback ? 'FAIL (YES)' : 'NONE (PASS)'}`);
      console.log(`    -> RESULT: ${isPass ? 'PASS' : 'FAIL'}`);

      summary.push({
        persona,
        case: tc.name,
        pass: isPass,
        fetched: personaFetches.map(f => f.url.split('/').pop()),
        alien: alienFetches.length,
        systemFallback: systemSpeechFallback
      });
    }

    if (persona === 'amy') {
      const snapPath = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/live_verified_amy_identical_voice.png';
      await page.screenshot({ path: snapPath });
      console.log(`\nScreenshot saved: ${snapPath}`);
    }

    await page.close();
  }

  await browser.close();

  console.log(`\n===============================================================`);
  console.log(`FULL MULTI-PERSONA VERIFICATION MATRIX`);
  console.log(`===============================================================`);
  let totalPass = 0;
  for (const s of summary) {
    const mark = s.pass ? '✓ PASS' : '✗ FAIL';
    if (s.pass) totalPass++;
    console.log(`${mark} [${s.persona.padEnd(5)}] ${s.case.padEnd(16)} -> Audio: ${s.fetched.join(', ')}`);
  }
  console.log(`\nTOTAL: ${totalPass}/${summary.length} PASSED (${Math.round((totalPass/summary.length)*100)}%)`);
})();
