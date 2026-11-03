const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  // Expose binding to save stitched or synthesized audio buffers directly from browser
  await page.exposeFunction('saveBrowserAudioBuffer', (filename, base64Data) => {
    const buffer = Buffer.from(base64Data, 'base64');
    const outPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`[CAPTURED AUDIO] Saved: ${outPath} (${buffer.length} bytes)`);
  });

  let currentCapturedName = null;
  page.on('response', async (res) => {
    const url = res.url();
    if (url.includes('/assets/audio/aac/') && currentCapturedName) {
      try {
        const buf = await res.buffer();
        const ext = url.includes('.mp3') ? '.mp3' : '.wav';
        const filename = `${currentCapturedName}${ext}`;
        const outPath = path.join(ARTIFACT_DIR, filename);
        fs.writeFileSync(outPath, buf);
        console.log(`[NETWORK AUDIO] Captured ${url} -> ${filename} (${buf.length} bytes)`);
      } catch (err) {
        console.warn('Failed to capture response buffer:', err);
      }
    }
  });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC Speech]') || t.includes('speech') || t.includes('audio') || t.includes('Voice') || t.includes('Error')) {
      console.log('PAGE LOG:', t);
    }
  });

  // Inject hook to capture any ArrayBuffer passed to Web Audio or playAudioUrl
  await page.evaluateOnNewDocument(() => {
    const origPlay = window.Audio.prototype.play;
    // Also intercept AudioContext decodeAudioData
    const origDecode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function(audioData, success, error) {
      try {
        if (window.__currentTestStep && audioData instanceof ArrayBuffer) {
          const bytes = new Uint8Array(audioData.slice(0));
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const b64 = btoa(binary);
          const name = window.__currentTestStep + '_webAudio.wav';
          window.saveBrowserAudioBuffer(name, b64);
        }
      } catch (e) {
        console.error('Audio interception error:', e);
      }
      return origDecode.apply(this, arguments);
    };
  });

  const personas = ['danny', 'amy'];

  for (const persona of personas) {
    console.log(`\n======================================================`);
    console.log(`STARTING EXACT TEST RUN FOR PERSONA: ${persona.toUpperCase()}`);
    console.log(`======================================================`);

    // Step A: Load page & set persona
    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
    await page.evaluate((p) => {
      const raw = localStorage.getItem('beeyou_app_state_v1');
      const state = raw ? JSON.parse(raw) : {};
      state.settings = state.settings || {};
      state.settings.voicePersona = p;
      state.settings.language = 'en';
      localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
    }, persona);

    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

    // Navigate to AAC
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
      if (aacBtn) aacBtn.click();
    });
    await new Promise(r => setTimeout(r, 1200));

    // Clear any leftover sentence
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const clearBtn = btns.find(b => b.title?.toLowerCase().includes('clear') || b.textContent?.toLowerCase().includes('clear'));
      if (clearBtn) clearBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // Helper to click tile by word label
    const clickWord = async (word, stepName) => {
      console.log(`\n--- Clicking Word Tile: "${word}" ---`);
      currentCapturedName = `${persona}_${stepName}`;
      await page.evaluate((step) => { window.__currentTestStep = step; }, currentCapturedName);

      const found = await page.evaluate((w) => {
        const all = Array.from(document.querySelectorAll('*'));
        // Find element that has exact text
        const target = all.find(el => el.children.length === 0 && el.textContent?.trim().toLowerCase() === w.toLowerCase());
        const btn = target ? target.closest('button') : null;
        if (btn) {
          btn.click();
          return { clicked: true, text: target.textContent?.trim() };
        }
        return { clicked: false };
      }, word);

      console.log(`Tile "${word}" click status:`, found);
      await new Promise(r => setTimeout(r, 1500));
    };

    // 1. Click "I"
    await clickWord('I', 'step1_i');

    // 2. Click "Want"
    await clickWord('Want', 'step2_want');

    // 3. Click "My"
    await clickWord('My', 'step3_my');

    // 4. Click "Drink"
    await clickWord('Drink', 'step4_drink');

    // Step 5: Check sentence strip
    const sentenceState = await page.evaluate(() => {
      const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
      return strip ? strip.innerText.replace(/\n+/g, ' ') : 'NO STRIP';
    });
    console.log(`\nSentence strip before speaking: "${sentenceState}"`);

    // Step 6: Click SPEAK on full sentence
    console.log(`\n--- Clicking SPEAK on Full Sentence ---`);
    currentCapturedName = `${persona}_step5_full_sentence`;
    await page.evaluate((step) => { window.__currentTestStep = step; }, currentCapturedName);

    const clickedSpeak = await page.evaluate(() => {
      const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
      if (!strip) return false;
      const btns = Array.from(strip.querySelectorAll('button'));
      const speakBtn = btns.find(b => b.textContent?.includes('SPEAK') || b.title?.includes('SPEAK'));
      if (speakBtn && !speakBtn.disabled) {
        speakBtn.click();
        return true;
      }
      strip.click();
      return true;
    });
    console.log(`SPEAK button click status: ${clickedSpeak}`);
    await new Promise(r => setTimeout(r, 3500));

    // Also take a screenshot for visual proof
    const screenshotPath = path.join(ARTIFACT_DIR, `test_${persona}_sentence.png`);
    await page.screenshot({ path: screenshotPath });
    console.log(`Screenshot saved: ${screenshotPath}`);
  }

  await browser.close();
  console.log(`\nALL TESTS COMPLETED.`);
})();
