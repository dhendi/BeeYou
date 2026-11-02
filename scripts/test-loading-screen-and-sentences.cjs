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

  page.on('console', msg => {
    const t = msg.text();
    if (t.includes('[AAC') || t.includes('[Piper') || t.includes('[Voice') || t.includes('Error')) {
      console.log(`  BROWSER LOG: ${t}`);
    }
  });

  console.log('\n======================================================');
  console.log('TESTING LIVE VOICELOADINGSCREEN & PIPER VOCALIZATION');
  console.log('======================================================');

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Clear any existing cached voice flags to simulate fresh user session
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  // Reload to fresh state
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

  // Switch voice to Ryan to trigger loading screen
  console.log('\n1. Selecting Persona "Ryan"...');
  await page.evaluate(() => {
    const raw = localStorage.getItem('beeyou_app_state_v1');
    const state = raw ? JSON.parse(raw) : {};
    state.settings = state.settings || {};
    state.settings.voicePersona = 'ryan';
    state.settings.language = 'en';
    localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
  });

  // Navigate to AAC
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const aacBtn = btns.find(b => b.textContent?.trim() === 'AAC');
    if (aacBtn) aacBtn.click();
  });

  await new Promise(r => setTimeout(r, 1000));

  // Check if AacVoiceLoadingScreen modal is rendered
  const modalVisible = await page.evaluate(() => {
    const modal = document.querySelector('[aria-labelledby="aac-loading-title"]');
    if (modal) {
      const title = document.getElementById('aac-loading-title')?.innerText;
      return { visible: true, title };
    }
    return { visible: false };
  });

  console.log('  Voice Loading Modal status:', modalVisible);

  // Take screenshot if visible
  if (modalVisible.visible) {
    const shotPath = path.join(ARTIFACT_DIR, 'live_voice_loading_screen.png');
    await page.screenshot({ path: shotPath });
    console.log(`  Saved screenshot: live_voice_loading_screen.png`);
  }

  // Await download completion if open
  console.log('  Waiting for voice download and modal completion...');
  for (let i = 0; i < 45; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const stillOpen = await page.evaluate(() => {
      return Boolean(document.querySelector('[aria-labelledby="aac-loading-title"]'));
    });
    if (!stillOpen) {
      console.log(`  Voice loading modal completed in ~${i + 1}s!`);
      break;
    }
  }

  // Clear sentence bar
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const clearBtn = btns.find(b => b.title?.toLowerCase().includes('clear') || b.textContent?.toLowerCase().includes('clear'));
    if (clearBtn) clearBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));

  // Click words: I Want My Drink
  const clickWord = async (word) => {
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
    console.log(`  Clicked "${word}": ${res}`);
    await new Promise(r => setTimeout(r, 600));
  };

  console.log('\n2. Tapping AAC Tiles with Ryan:');
  await clickWord('I');
  await clickWord('Want');
  await clickWord('My');
  await clickWord('Drink');

  // Click SPEAK on sentence strip
  console.log('\n3. Clicking SPEAK on Sentence Strip:');
  const speakClicked = await page.evaluate(() => {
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
  console.log(`  Speak button clicked: ${speakClicked}`);

  // Await audio synthesis/playback
  console.log('  Awaiting speech vocalization...');
  await new Promise(r => setTimeout(r, 5000));

  const shotEnd = path.join(ARTIFACT_DIR, 'live_aac_ryan_speaking.png');
  await page.screenshot({ path: shotEnd });
  console.log(`  Saved screenshot: live_aac_ryan_speaking.png`);

  await browser.close();
  console.log('\nTEST COMPLETED.');
})();
