const puppeteer = require('puppeteer-core');

(async () => {
  console.log('--- Testing Piper TTS with onnxruntime-web@1.18.0 on jsdelivr ---');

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

  const result = await page.evaluate(async () => {
    try {
      // 1. Load ONNX 1.27.0
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/ort.min.js';
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
      console.log('ort loaded, version:', window.ort?.version || 'present');
      
      const ort = window.ort;
      if (ort?.env?.wasm) {
        ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/';
        ort.env.wasm.numThreads = 1;
      }

      // 2. Load piper
      const piper = await import('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm');
      console.log('Imported piper successfully');

      // 3. Create session with custom wasmPaths
      const session = new piper.TtsSession({
        voiceId: 'en_US-danny-low',
        wasmPaths: {
          onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',
          piperData: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.data',
          piperWasm: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.wasm'
        }
      });

      console.log('Calling session.predict...');
      const blob = await session.predict('Hello');
      console.log('Prediction blob success! Size:', blob ? blob.size : 0);
      return { success: true, size: blob ? blob.size : 0 };
    } catch (e) {
      console.error('Test error:', e.message, e.stack);
      return { success: false, error: e.message, stack: e.stack };
    }
  });

  console.log('Result:', result);
  await browser.close();
})().catch(console.error);
