const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const personaId = process.argv[2];
const voiceId = process.argv[3];

if (!personaId || !voiceId) {
  console.error('Usage: node scripts/generate-single-voice.cjs <personaId> <voiceId>');
  process.exit(1);
}

const VOCABULARY = [
  'Want',
  'Need',
  'Help',
  'Stop',
  'More',
  'All done',
  'Yes',
  'No',
  'Please',
  'Thank you',
  'Go',
  'See',
  'Like',
  "Don't",
  'Wait',
  'Break',
  'Water',
  'Food',
  'Bathroom',
  'Play',
  'Eat',
  'Drink',
  'Feel',
  'Happy',
  'Sad',
  'Tired',
  'Hello',
  'Good night',
  'Good morning',
  'I',
  'You',
  'We',
  'My',
  'What Next?',
  'I want food',
  'I want a drink',
  'I want to play',
  'Go somewhere',
  'How I feel',
  'I need a break',
  'I want this',
  'I need help',
  'Please stop',
  'I want dinner',
  'Quiet time please',
  'Read a story',
  'I feel sleepy',
  'Comfort hug',
  'Yes, thank you',
];

function getSlug(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
}

(async () => {
  console.log(`====================================================`);
  console.log(`[ISOLATED SYNTHESIS] Persona: ${personaId} (${voiceId})`);
  console.log(`====================================================`);

  const outDir = path.join(process.cwd(), 'public', 'assets', 'audio', 'aac', personaId);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security'
    ]
  });

  const page = await browser.newPage();
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

  console.log(`Initializing ONNX runtime and Piper model: ${voiceId}...`);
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
    // Prime the model
    await window.__session.predict('ready');
  }, voiceId);

  console.log(`Model primed. Beginning synthesis of ${VOCABULARY.length} vocabulary items...`);

  let successCount = 0;
  for (let i = 0; i < VOCABULARY.length; i++) {
    const text = VOCABULARY[i];
    const slug = getSlug(text);
    const destFile = path.join(outDir, `${slug}.mp3`);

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
    }, text);

    if (bytes && bytes.length > 500) {
      const buf = Buffer.from(bytes);
      fs.writeFileSync(destFile, buf);
      successCount++;
      const ms = Date.now() - t0;
      console.log(`  [${i + 1}/${VOCABULARY.length}] ${personaId}/${slug}.mp3 (${buf.length} bytes, ${ms}ms) -> "${text}"`);
    } else {
      console.error(`  [FAILED] ${personaId}/${slug}.mp3 -> "${text}"`);
    }
  }

  // Create standard phonetic aliases so lookups never 404
  const aliases = [
    { from: 'i.mp3', to: 'eye.mp3' },
    { from: 'help.mp3', to: 'helpme.mp3' },
    { from: 'help.mp3', to: 'pleasehelpme.mp3' },
    { from: 'help.mp3', to: 'ineedhelp.mp3' },
    { from: 'wait.mp3', to: 'waitplease.mp3' },
    { from: 'break.mp3', to: 'ineedabreak.mp3' },
    { from: 'stop.mp3', to: 'pleasestop.mp3' },
    { from: 'alldone.mp3', to: 'done.mp3' },
    { from: 'alldone.mp3', to: 'finished.mp3' },
    { from: 'alldone.mp3', to: 'allfinished.mp3' },
    { from: 'thankyou.mp3', to: 'thanks.mp3' },
    { from: 'thankyou.mp3', to: 'yesthankyou.mp3' },
    { from: 'dont.mp3', to: 'donot.mp3' },
    { from: 'comfort_hug.mp3', to: 'hug.mp3' },
    { from: 'quiettimeplease.mp3', to: 'quiettime.mp3' },
    { from: 'readastory.mp3', to: 'story.mp3' },
    { from: 'ifeelsleepy.mp3', to: 'tired.mp3' },
    { from: 'ifeelsleepy.mp3', to: 'sleepy.mp3' },
  ];

  for (const alias of aliases) {
    const src = path.join(outDir, alias.from);
    const dst = path.join(outDir, alias.to);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dst);
    }
  }

  await browser.close();
  console.log(`Finished ${personaId}: ${successCount}/${VOCABULARY.length} files written to ${outDir}.`);
})().catch(err => {
  console.error('Fatal generator error:', err);
  process.exit(1);
});
