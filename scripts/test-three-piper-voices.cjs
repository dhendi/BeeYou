const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935';

(async () => {
  console.log('--- Generating real Piper voices for Danny, Amy, and Ryan ---');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security'
    ]
  });

  const page = await browser.newPage();
  page.on('console', msg => console.log('[BROWSER]', msg.text()));
  page.on('pageerror', err => console.log('[PAGE ERR]', err.message));

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

  // Initialize Piper engine in browser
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
    { id: 'danny', voiceId: 'en_US-danny-low', phrase: 'Want' },
    { id: 'amy', voiceId: 'en_US-amy-medium', phrase: 'Want' },
    { id: 'ryan', voiceId: 'en_US-ryan-medium', phrase: 'Want' },
  ];

  for (const { id, voiceId, phrase } of targets) {
    console.log(`\nSynthesizing "${phrase}" with ${id} (${voiceId})...`);
    const audioData = await page.evaluate(async (vId, text) => {
      const session = new window.__piperMod.TtsSession({
        voiceId: vId,
        wasmPaths: {
          onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',
          piperData: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.data',
          piperWasm: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.wasm'
        }
      });
      const blob = await session.predict(text);
      if (!blob) return null;
      const buf = await blob.arrayBuffer();
      return Array.from(new Uint8Array(buf));
    }, voiceId, phrase);

    if (audioData) {
      const buf = Buffer.from(audioData);
      const outPath = path.join(ARTIFACT_DIR, `piper_voice_${id}_${phrase.toLowerCase()}.wav`);
      fs.writeFileSync(outPath, buf);
      console.log(`Saved ${id} audio: ${outPath} (${buf.length} bytes)`);
    } else {
      console.warn(`Failed to synthesize for ${id}`);
    }
  }

  await browser.close();
  console.log('\nAll done synthesizing sample voices!');
})().catch(console.error);
