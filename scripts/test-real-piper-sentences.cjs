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

  // Expose binding to save audio buffers directly from the browser
  await page.exposeFunction('saveBrowserAudio', (name, base64) => {
    const buf = Buffer.from(base64, 'base64');
    const outPath = path.join(ARTIFACT_DIR, name);
    fs.writeFileSync(outPath, buf);
    console.log(`[CAPTURED LIVE AUDIO] Saved: ${name} (${buf.length} bytes)`);
  });

  // Intercept all AudioContext buffer playbacks to capture any buffer sent to speakers
  await page.evaluateOnNewDocument(() => {
    function audioBufferToWav(buffer) {
      const numChannels = buffer.numberOfChannels;
      const sampleRate = buffer.sampleRate;
      const format = 1; // PCM
      const bitDepth = 16;
      const bytesPerSample = bitDepth / 8;
      const blockAlign = numChannels * bytesPerSample;
      const data = buffer.getChannelData(0);
      const dataLength = data.length * bytesPerSample;
      const bufferLength = 44 + dataLength;
      const arrayBuffer = new ArrayBuffer(bufferLength);
      const view = new DataView(arrayBuffer);
      function writeString(offset, string) {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i));
        }
      }
      writeString(0, 'RIFF');
      view.setUint32(4, 36 + dataLength, true);
      writeString(8, 'WAVE');
      writeString(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, format, true);
      view.setUint16(22, numChannels, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * blockAlign, true);
      view.setUint16(32, blockAlign, true);
      view.setUint16(34, bitDepth, true);
      writeString(36, 'data');
      view.setUint32(40, dataLength, true);
      let offset = 44;
      for (let i = 0; i < data.length; i++, offset += 2) {
        const s = Math.max(-1, Math.min(1, data[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      }
      return arrayBuffer;
    }

    const origStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function() {
      try {
        if (window.__currentStepTag && this.buffer) {
          const wavBuf = audioBufferToWav(this.buffer);
          const bytes = new Uint8Array(wavBuf);
          let bin = '';
          for (let i = 0; i < bytes.length; i++) {
            bin += String.fromCharCode(bytes[i]);
          }
          window.saveBrowserAudio(window.__currentStepTag + '.wav', btoa(bin));
        }
      } catch (e) {
        console.error('Audio capture error in start():', e);
      }
      return origStart.apply(this, arguments);
    };
  });

  const personas = ['danny', 'amy'];

  for (const persona of personas) {
    console.log(`\n========================================================`);
    console.log(`TESTING LIVE DYNAMIC PIPER SYNTHESIS: ${persona.toUpperCase()}`);
    console.log(`========================================================`);

    const pageLogs = [];
    const logHandler = msg => {
      const t = msg.text();
      pageLogs.push(t);
      if (t.includes('[AAC Speech]') || t.includes('[Piper TTS]') || t.includes('Error')) {
        console.log(`  LOG: ${t}`);
      }
    };
    page.on('console', logHandler);

    // Load page and set persona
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

    // Clear sentence bar
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const clearBtn = btns.find(b => b.title?.toLowerCase().includes('clear') || b.textContent?.toLowerCase().includes('clear'));
      if (clearBtn) clearBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // Helper to click word
    const clickWord = async (word) => {
      await page.evaluate((tag) => { window.__currentStepTag = tag; }, `${persona}_word_${word.toLowerCase()}`);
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

    await clickWord('I');
    await clickWord('Want');
    await clickWord('My');
    await clickWord('Drink');

    const stripText = await page.evaluate(() => {
      const strip = document.querySelector('[data-tour="aac-sentence-strip"]');
      return strip ? strip.innerText.replace(/\n+/g, ' ') : '';
    });
    console.log(`  Sentence Strip: "${stripText}"`);

    // Pre-warm / ensure the Piper model download has finished before clicking SPEAK, or wait for synthesis
    console.log(`  Triggering and awaiting Piper voice preload for ${persona}...`);
    const preloaded = await page.evaluate(async (p) => {
      // Use the exposed helper or preload function
      if (window.__beeyouPreloadPiperVoice) {
        return await window.__beeyouPreloadPiperVoice(p, 'en');
      }
      return false;
    }, persona);
    console.log(`  Preload completed for ${persona}: ${preloaded}`);

    // Wait a brief moment for session warming
    await new Promise(r => setTimeout(r, 1000));

    // Click SPEAK to trigger dynamic sentence synthesis
    console.log(`  Clicking SPEAK button on "${stripText}"...`);
    await page.evaluate((tag) => { window.__currentStepTag = tag; }, `${persona}_dynamic_sentence_live`);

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

    // Poll until Piper finishes synthesizing or timeout after 25s
    console.log(`  Awaiting dynamic Piper neural synthesis...`);
    let completed = false;
    for (let sec = 0; sec < 30; sec++) {
      await new Promise(r => setTimeout(r, 1000));
      if (pageLogs.some(l => l.includes('Piper sentence ready') || l.includes('Playing via Piper neural engine'))) {
        completed = true;
        console.log(`  Piper synthesis completed in ~${sec + 1}s!`);
        break;
      }
    }

    // Audit logs
    const usedPiper = pageLogs.some(l => l.includes('Piper sentence ready') || l.includes('Playing via Piper neural engine'));
    const usedSystem = pageLogs.some(l => l.includes('system_speech') || l.includes('speakWithBrowserSpeechSynthesis'));
    const usedStitch = pageLogs.some(l => l.includes('stitched neural sentence'));

    console.log(`\n  --- AUDIT FOR ${persona.toUpperCase()} ---`);
    console.log(`  Used Dynamic Piper Neural Engine: ${usedPiper}`);
    console.log(`  Used System Voice (David/Samantha): ${usedSystem}`);
    console.log(`  Used Word Stitching: ${usedStitch}`);

    page.off('console', logHandler);
  }

  await browser.close();
  console.log(`\nTEST COMPLETED.`);
})();
