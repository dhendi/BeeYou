const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const personaId = process.argv[2];
const voiceId = process.argv[3];

if (!personaId || !voiceId) {
  console.error('Usage: node scripts/generate-missing-words.cjs <personaId> <voiceId>');
  process.exit(1);
}

const EXTRA_CORE_WORDS = [
  'He', 'She', 'They', 'It', 'That', 'Who', 'What', 'Come', 'Look', 'Get',
  'Make', 'Do', 'Have', 'Can', 'Turn', 'In', 'Out', 'On', 'Off', 'Up',
  'Down', 'To', 'With', 'Good', 'Bad', 'Big', 'Little', 'Hot', 'Cold',
  'Same', 'Different', 'And', 'Because', 'Not', 'This', 'Where', 'When',
  'Why', 'Open', 'Close', 'Put', 'Take', 'Give', 'Say', 'For', 'Here',
  'There', 'Under', 'Fast', 'Slow', 'Again', 'Now', 'But', 'Sorry'
];

function getSlug(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
}

(async () => {
  console.log(`[GENERATING EXTRA WORDS] Persona: ${personaId} (${voiceId})`);

  const outDir = path.join(process.cwd(), 'public', 'assets', 'audio', 'aac', personaId);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

  await page.evaluate(async (vId) => {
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
    const piperMod = await import('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm');
    window.__session = new piperMod.TtsSession({
      voiceId: vId,
      wasmPaths: {
        onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',
        piperData: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.data',
        piperWasm: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.wasm'
      }
    });
    await window.__session.predict('ready');
  }, voiceId);

  let successCount = 0;
  for (let i = 0; i < EXTRA_CORE_WORDS.length; i++) {
    const word = EXTRA_CORE_WORDS[i];
    const slug = getSlug(word);
    const destFile = path.join(outDir, `${slug}.mp3`);

    // Add trailing period for phrase-final lengthening so isolated words don't sound rushed
    const phraseToSynthesize = `${word}.`;
    const t0 = Date.now();
    const bytes = await page.evaluate(async (phrase) => {
      try {
        const blob = await window.__session.predict(phrase);
        if (!blob) return null;
        const ab = await blob.arrayBuffer();
        return Array.from(new Uint8Array(ab));
      } catch (err) {
        return null;
      }
    }, phraseToSynthesize);

    if (bytes && bytes.length > 500) {
      const buf = Buffer.from(bytes);
      fs.writeFileSync(destFile, buf);
      successCount++;
      const ms = Date.now() - t0;
      console.log(`  [${i + 1}/${EXTRA_CORE_WORDS.length}] ${personaId}/${slug}.mp3 (${buf.length} bytes, ${ms}ms)`);
    } else {
      console.error(`  [FAILED] ${personaId}/${slug}.mp3`);
    }
  }

  await browser.close();
  console.log(`[DONE] ${personaId}: Generated ${successCount}/${EXTRA_CORE_WORDS.length} extra core words.`);
})().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
