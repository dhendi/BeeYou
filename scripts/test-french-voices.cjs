const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const FRENCH_PERSONAS = [
  { id: 'upmc', voiceId: 'fr_FR-upmc-medium', previewText: 'Bonjour. Je suis prêt à communiquer avec BeeYou.' },
  { id: 'siwis', voiceId: 'fr_FR-siwis-medium', previewText: 'Bonjour à tous. Passons une très belle journée ensemble.' },
  { id: 'tom', voiceId: 'fr_FR-tom-medium', previewText: 'Salut ! Je suis prêt pour nos activités.' },
  { id: 'gilles', voiceId: 'fr_FR-gilles-low', previewText: "Bonjour ! C'est parti pour une excellente journée." },
];

(async () => {
  console.log('[TEST] Testing French Voice Personas with Piper...');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

  // Inject ONNX Runtime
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
  });

  for (const persona of FRENCH_PERSONAS) {
    console.log(`\n--- Testing ${persona.id} (${persona.voiceId}) ---`);
    const t0 = Date.now();

    const result = await page.evaluate(async (vId, text) => {
      try {
        const piperMod = await import('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm');
        const session = new piperMod.TtsSession({
          voiceId: vId,
          wasmPaths: {
            onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',
            piperData: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.data',
            piperWasm: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.wasm'
          }
        });
        const blob = await session.predict(text);
        if (!blob) return { success: false, error: 'null blob' };
        const ab = await blob.arrayBuffer();
        return {
          success: true,
          size: ab.byteLength,
          bytes: Array.from(new Uint8Array(ab))
        };
      } catch (err) {
        return { success: false, error: err.message || String(err) };
      }
    }, persona.voiceId, persona.previewText);

    if (result.success) {
      const ms = Date.now() - t0;
      console.log(`  [SUCCESS] Synthesized ${result.size} bytes in ${ms}ms`);

      // Save preview audio to brain directory for acoustic analysis
      const previewOut = path.join('C:\\Users\\dhenp\\.gemini\\antigravity\\brain\\74eea9cb-9d1e-45ad-af1c-852fac63e935', `french_${persona.id}_preview.wav`);
      fs.writeFileSync(previewOut, Buffer.from(result.bytes));
      console.log(`  Saved test audio to ${previewOut}`);
    } else {
      console.error(`  [FAILED] Could not synthesize: ${result.error}`);
    }
  }

  await browser.close();
  console.log('\n[DONE] French test batch completed.');
})();
