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

  await page.exposeFunction('saveBrowserAudio', (name, base64) => {
    const buf = Buffer.from(base64, 'base64');
    const outPath = path.join(ARTIFACT_DIR, name);
    fs.writeFileSync(outPath, buf);
    console.log(`[CAPTURED LIVE AUDIO] Saved: ${name} (${buf.length} bytes)`);
  });

  await page.evaluateOnNewDocument(() => {
    function audioBufferToWav(buffer) {
      const numChannels = buffer.numberOfChannels;
      const sampleRate = buffer.sampleRate;
      const format = 1;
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

  const testPhrases = [
    { persona: 'danny', text: 'I feel happy playing in the sunshine today' },
    { persona: 'amy', text: 'Can we please have some pizza for lunch' }
  ];

  for (const test of testPhrases) {
    console.log(`\n========================================================`);
    console.log(`TESTING ARBITRARY PHRASE: "${test.text}" (${test.persona.toUpperCase()})`);
    console.log(`========================================================`);

    const pageLogs = [];
    const logHandler = msg => {
      const t = msg.text();
      pageLogs.push(t);
      if (t.includes('[AAC Speech]') || t.includes('[Piper TTS]')) {
        console.log(`  LOG: ${t}`);
      }
    };
    page.on('console', logHandler);

    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

    // Set persona & language
    await page.evaluate((p) => {
      const raw = localStorage.getItem('beeyou_app_state_v1');
      const state = raw ? JSON.parse(raw) : {};
      state.settings = state.settings || {};
      state.settings.voicePersona = p;
      state.settings.language = 'en';
      localStorage.setItem('beeyou_app_state_v1', JSON.stringify(state));
    }, test.persona);

    await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'networkidle2' });

    // Directly test speakText on the arbitrary multi-word sentence
    await page.evaluate((tag) => { window.__currentStepTag = tag; }, `${test.persona}_arbitrary_sentence_live`);
    
    const speakResult = await page.evaluate(async (phrase, persona) => {
      if (window.__beeyouSpeakText) {
        await window.__beeyouSpeakText(phrase, { voicePersona: persona, lang: 'en' });
        return true;
      }
      return false;
    }, test.text, test.persona);

    console.log(`  speakText invoked: ${speakResult}`);

    // Wait for synthesis completion
    for (let sec = 0; sec < 15; sec++) {
      await new Promise(r => setTimeout(r, 1000));
      if (pageLogs.some(l => l.includes('Piper sentence ready'))) {
        console.log(`  Synthesis finished in ~${sec + 1}s!`);
        break;
      }
    }

    const usedPiper = pageLogs.some(l => l.includes('Piper sentence ready'));
    const usedSystem = pageLogs.some(l => l.includes('system_speech') || l.includes('speakWithBrowserSpeechSynthesis'));
    console.log(`  Audited Piper: ${usedPiper} | System Fallback: ${usedSystem}`);

    page.off('console', logHandler);
  }

  await browser.close();
  console.log(`\nALL ARBITRARY SENTENCE TESTS COMPLETED SUCCESSFULLY.`);
})();
