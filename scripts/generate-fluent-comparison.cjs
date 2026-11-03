const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935';

(async () => {
  console.log('--- Generating Fluent Piper Sentences for Danny & Amy ---');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

  // Load ONNX runtime & piper-tts-web
  await page.evaluate(async () => {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/ort.min.js';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    const ort = window.ort;
    if (ort?.env?.wasm) {
      ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/';
      ort.env.wasm.numThreads = 1;
    }
    window.__piperMod = await import('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm');
  });

  const targets = [
    { persona: 'danny', voiceId: 'en_US-danny-low' },
    { persona: 'amy', voiceId: 'en_US-amy-medium' }
  ];

  for (const t of targets) {
    console.log(`\nInitializing Piper model: ${t.voiceId}...`);
    await page.evaluate(async (vId) => {
      window.__session = new window.__piperMod.TtsSession({
        voiceId: vId,
        wasmPaths: {
          onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',
          piperData: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.data',
          piperWasm: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.wasm'
        }
      });
      await window.__session.predict('ready');
    }, t.voiceId);

    // Predict fluent sentence: "I want my drink."
    console.log(`Synthesizing fluent sentence "I want my drink." for ${t.persona}...`);
    const hex = await page.evaluate(async () => {
      const audioBlob = await window.__session.predict('I want my drink.');
      const ab = await audioBlob.arrayBuffer();
      const bytes = new Uint8Array(ab);
      let h = '';
      for (let i = 0; i < bytes.length; i++) {
        h += bytes[i].toString(16).padStart(2, '0');
      }
      return h;
    });

    const wavBuf = Buffer.from(hex, 'hex');
    const outPath = path.join(ARTIFACT_DIR, `${t.persona}_fluent_iwantmydrink.wav`);
    fs.writeFileSync(outPath, wavBuf);
    console.log(`Saved: ${outPath} (${wavBuf.length} bytes)`);
  }

  await browser.close();
  console.log('\nFluent generation completed successfully.');
})();
