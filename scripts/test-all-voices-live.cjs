const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

(async () => {
  console.log('===============================================================');
  console.log('TESTING EVERY VOICE LINE & WORD PRONUNCIATION IN EDGE PUPPETEER');
  console.log('===============================================================');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--enable-features=AudioServiceOutOfProcess'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC') || t.includes('[Piper') || t.includes('[Speech') || t.includes('speechSynthesis') || t.includes('Error')) {
      console.log(`  BROWSER: ${t}`);
    }
  });

  // Setup interception on every page load
  await page.evaluateOnNewDocument(() => {
    window.__testAudioLogs = [];

    // Intercept AudioContext
    const origDecode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = async function(buf, success, error) {
      const copy = buf.slice(0);
      return origDecode.call(this, buf, (audioBuf) => {
        window.__testAudioLogs.push({
          type: 'webaudio_decoded',
          durationSec: Math.round(audioBuf.duration * 1000) / 1000,
          sampleRate: audioBuf.sampleRate,
          byteLength: copy.byteLength,
          channels: audioBuf.numberOfChannels,
          timestamp: Date.now()
        });
        if (success) success(audioBuf);
      }, error);
    };

    // Intercept Web Speech API
    const origSpeak = window.speechSynthesis.speak;
    window.speechSynthesis.speak = function(utterance) {
      window.__testAudioLogs.push({
        type: 'system_speech',
        text: utterance.text,
        lang: utterance.lang,
        voice: utterance.voice ? utterance.voice.name : 'default',
        pitch: utterance.pitch,
        rate: utterance.rate,
        timestamp: Date.now()
      });
      return origSpeak.call(this, utterance);
    };
  });

  const setVoiceAndOpenAAC = async (personaId, lang = 'en') => {
    console.log(`\n>>> Configuring Voice: ${personaId.toUpperCase()} (lang: ${lang}) <<<`);
    // Seed localStorage
    await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });
    await page.evaluate((p, l) => {
      const raw = localStorage.getItem('beeyou_app_state_v1');
      const state = raw ? JSON.parse(raw) : {};
      state.settings = state.settings || {};
      state.settings.voicePersona = p;
      state.settings.language = l;
      state.settings.soundEffects = false; // silence chimes so only voice logs record
      localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
    }, personaId, lang);

    // Reload with ?view=aac
    await page.goto('https://beeyou.dhendpanda.workers.dev/?view=aac', { waitUntil: 'networkidle2' });

    // Wait for voice loading modal if present
    for (let i = 0; i < 45; i++) {
      const modal = await page.evaluate(() => {
        const m = document.querySelector('[aria-labelledby="aac-loading-title"]');
        return m ? m.textContent : null;
      });
      if (modal) {
        if (i === 0) console.log('  Voice loading modal active. Waiting for download...');
        await new Promise(r => setTimeout(r, 1000));
      } else {
        break;
      }
    }
    await new Promise(r => setTimeout(r, 1000));
  };

  const clickWord = async (word) => {
    await page.evaluate(() => { window.__testAudioLogs = []; });
    const res = await page.evaluate((w) => {
      const all = Array.from(document.querySelectorAll('*'));
      const target = all.find(el => el.children.length === 0 && el.textContent?.trim().toLowerCase() === w.toLowerCase());
      const btn = target ? target.closest('button') : null;
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    }, word);

    await new Promise(r => setTimeout(r, 1200));
    const logs = await page.evaluate(() => window.__testAudioLogs);
    console.log(`  Word [${word}]: clicked=${res}, logs:`, JSON.stringify(logs));
    return { word, res, logs };
  };

  const clickSpeakSentence = async () => {
    await page.evaluate(() => { window.__testAudioLogs = []; });
    const res = await page.evaluate(() => {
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

    await new Promise(r => setTimeout(r, 2500));
    const logs = await page.evaluate(() => window.__testAudioLogs);
    console.log(`  Sentence SPEAK: clicked=${res}, logs:`, JSON.stringify(logs));
    return { res, logs };
  };

  const clearSentence = async () => {
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const clearBtn = btns.find(b => b.title?.toLowerCase().includes('clear') || b.textContent?.toLowerCase().includes('clear'));
      if (clearBtn) clearBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));
  };

  // -------------------------------------------------------------
  // TEST 1: Default Native Voice (System Speech)
  // -------------------------------------------------------------
  console.log('\n======================================================');
  console.log('TEST 1: DEFAULT NATIVE VOICE (SYSTEM SPEECH)');
  console.log('======================================================');
  await setVoiceAndOpenAAC('system', 'en');
  await clearSentence();
  await clickWord('I');
  await clickWord('Want');
  await clickWord('My');
  await clickWord('Drink');
  await clickSpeakSentence();

  // -------------------------------------------------------------
  // TEST 2: Ryan Voice (Teen Neural WASM)
  // -------------------------------------------------------------
  console.log('\n======================================================');
  console.log('TEST 2: RYAN VOICE (TEEN NEURAL PIPER)');
  console.log('======================================================');
  await setVoiceAndOpenAAC('ryan', 'en');
  await clearSentence();
  await clickWord('I');
  await clickWord('Want');
  await clickWord('My');
  await clickWord('Drink');
  await clickSpeakSentence();

  // -------------------------------------------------------------
  // TEST 3: Danny Voice (Youth Neural)
  // -------------------------------------------------------------
  console.log('\n======================================================');
  console.log('TEST 3: DANNY VOICE (TESTING "DRINK" ARTICULATION)');
  console.log('======================================================');
  await setVoiceAndOpenAAC('danny', 'en');
  await clearSentence();
  await clickWord('Drink');
  await clickSpeakSentence();

  // -------------------------------------------------------------
  // TEST 4: Amy Voice (Kid Neural)
  // -------------------------------------------------------------
  console.log('\n======================================================');
  console.log('TEST 4: AMY VOICE (TESTING FLUENT SENTENCE)');
  console.log('======================================================');
  await setVoiceAndOpenAAC('amy', 'en');
  await clearSentence();
  await clickWord('I');
  await clickWord('Want');
  await clickWord('Drink');
  await clickSpeakSentence();

  // -------------------------------------------------------------
  // TEST 5: Bryce Voice (Gentle Boy Neural)
  // -------------------------------------------------------------
  console.log('\n======================================================');
  console.log('TEST 5: BRYCE VOICE');
  console.log('======================================================');
  await setVoiceAndOpenAAC('bryce', 'en');
  await clearSentence();
  await clickWord('Drink');
  await clickSpeakSentence();

  const finalShot = path.join(ARTIFACT_DIR, 'live_multi_voice_aac_verified.png');
  await page.screenshot({ path: finalShot });
  console.log(`\nScreenshot saved: ${finalShot}`);

  await browser.close();
  console.log('\nALL VERIFICATION TESTS COMPLETE.');
})();
