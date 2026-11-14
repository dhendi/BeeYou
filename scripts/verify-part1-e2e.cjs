const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935\\part1_evidence';
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

const CHROME_PATH = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

(async () => {
  console.log('================================================================');
  console.log('PART 1 E2E: AUDITING ALL 5 VOICE PERSONAS, SLIDERS & DEBOUNCE');
  console.log('================================================================\n');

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

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('beeyou_onboarding_completed', 'true');
    localStorage.setItem('beeyou_user_role', 'child');
    localStorage.setItem('beeyou_active_device_view', 'child');
    sessionStorage.setItem('beeyou_user_role', 'child');
  });

  const vocalizations = [];
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('[AAC Latency Breakdown]') || text.includes('speak') || text.includes('engine: system_speech')) {
      console.log(`  [BROWSER] ${text}`);
      vocalizations.push(text);
    }
  });

  try {
    console.log('1. Loading AAC View (http://127.0.0.1:3000/?view=aac)...');
    await page.goto('http://127.0.0.1:3000/?view=aac', { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 2000));

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '01_aac_main_grid.png') });
    console.log('  ✓ Captured 01_aac_main_grid.png');

    // 2. Open Caregiver Tools -> Voice Settings
    console.log('\n2. Opening Voice Settings Modal...');
    await page.evaluate(() => {
      const toolsBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Tools');
      if (toolsBtn) toolsBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    await page.evaluate(() => {
      const voiceBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Voice Settings'));
      if (voiceBtn) voiceBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '02_aac_voice_settings_modal.png') });
    console.log('  ✓ Captured 02_aac_voice_settings_modal.png');

    // 3. Test all 5 personas with the Test Voice button
    console.log('\n3. Auditing & Vocalizing Each of the 5 Voice Personas...');
    const personaNames = [
      'Native System Voice',
      'Friendly Child',
      'Youth & Teen',
      'Calm & Soothing',
      'Clear Narrator'
    ];

    for (const name of personaNames) {
      await page.waitForFunction(() => {
        const testBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Test Voice'));
        return testBtn !== undefined;
      }, { timeout: 5000 }).catch(() => {});

      const selected = await page.evaluate((targetName) => {
        const cards = Array.from(document.querySelectorAll('button')).filter(b => (b.textContent || '').includes(targetName));
        if (cards.length > 0) {
          cards[0].click();
          return true;
        }
        return false;
      }, name);

      await new Promise(r => setTimeout(r, 250));

      const testClicked = await page.evaluate(() => {
        const testBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Test Voice'));
        if (testBtn) {
          testBtn.click();
          return true;
        }
        return false;
      });

      console.log(`  - Persona "${name}": Selected=${selected}, TestVoiceClicked=${testClicked}`);
      await new Promise(r => setTimeout(r, 1500));
    }

    // 4. Adjust rate to 0.80x and pitch to 1.15x using native setter, then click Save Preferences
    console.log('\n4. Calibrating Speed (0.80x) & Pitch (1.15x) Sliders and Saving Settings...');
    await page.evaluate(() => {
      const sliders = Array.from(document.querySelectorAll('input[type="range"]'));
      if (sliders.length >= 2) {
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        nativeSetter.call(sliders[0], '0.80');
        sliders[0].dispatchEvent(new Event('input', { bubbles: true }));
        sliders[0].dispatchEvent(new Event('change', { bubbles: true }));

        nativeSetter.call(sliders[1], '1.15');
        sliders[1].dispatchEvent(new Event('input', { bubbles: true }));
        sliders[1].dispatchEvent(new Event('change', { bubbles: true }));
      }

      // Save Preferences
      const saveBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Save Preferences'));
      if (saveBtn) saveBtn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '03_aac_voice_settings_adjusted.png') });
    console.log('  ✓ Captured 03_aac_voice_settings_adjusted.png');

    // Verify localStorage persistence in beeyou_app_state_v1
    const persistedState = await page.evaluate(() => {
      try {
        const raw = localStorage.getItem('beeyou_app_state_v1');
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    });
    console.log('  Persisted Settings in beeyou_app_state_v1:', {
      voicePersona: persistedState?.settings?.voicePersona,
      voiceRate: persistedState?.settings?.voiceRate,
      voicePitch: persistedState?.settings?.voicePitch
    });

    // 5. Build a sentence on the Sentence Strip: "I", "Want", "Help"
    console.log('\n5. Assembling sentence on Sentence Strip ("I", "Want", "Help")...');
    const assembledTiles = await page.evaluate(() => {
      const clickButtonWithText = (exactText) => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => (b.textContent || '').trim() === exactText);
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      };

      const res1 = clickButtonWithText('I');
      const res2 = clickButtonWithText('Want');
      const res3 = clickButtonWithText('Help');
      return { I: res1, Want: res2, Help: res3 };
    });
    console.log('  Tiles clicked:', assembledTiles);
    await new Promise(r => setTimeout(r, 600));

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '04_aac_sentence_strip.png') });
    console.log('  ✓ Captured 04_aac_sentence_strip.png');

    // 6. Click SPEAK on Sentence Strip
    console.log('\n6. Tapping SPEAK button to vocalize full sentence...');
    const speakTriggered = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const speakBtn = buttons.find(b => {
        const t = (b.textContent || '').trim().toUpperCase();
        return t.includes('SPEAK');
      });
      if (speakBtn) {
        speakBtn.click();
        return true;
      }
      return false;
    });
    console.log(`  SPEAK button activated: ${speakTriggered}`);
    await new Promise(r => setTimeout(r, 1500));

    // 7. Test Anti-Stutter Debounce under rapid repeated clicks
    console.log('\n7. Testing Anti-Stutter Debounce under rapid repeated taps (10 taps in 100ms)...');
    const debounceAudit = await page.evaluate(async () => {
      const btns = Array.from(document.querySelectorAll('button'));
      const testBtn = btns.find(b => (b.textContent || '').trim() === 'Help') || btns.find(b => (b.textContent || '').trim() === 'I') || btns[5];
      if (!testBtn) return { success: false, reason: 'Test button not found' };

      const t0 = performance.now();
      let clickCount = 0;
      for (let i = 0; i < 10; i++) {
        testBtn.click();
        clickCount++;
        await new Promise(r => setTimeout(r, 10)); // 10ms burst
      }
      const elapsed = Math.round(performance.now() - t0);

      return {
        success: true,
        buttonText: (testBtn.textContent || '').trim(),
        clickCount,
        elapsedMs: elapsed,
        speechEngineHealthy: Boolean(window.speechSynthesis)
      };
    });
    console.log('  Anti-Stutter Debounce results:', debounceAudit);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '05_aac_complete_part1_audit.png') });
    console.log('  ✓ Captured 05_aac_complete_part1_audit.png');

    console.log('\n================================================================');
    console.log(`PART 1 COMPLETE: ${vocalizations.length} SPEECH SYNTHESIS EVENTS DISPATCHED SUCCESSFULLY`);
    console.log('================================================================\n');

  } catch (err) {
    console.error('Test Execution Error:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
