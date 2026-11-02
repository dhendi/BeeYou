const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CORE_VOCABULARY = [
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

const PERSONAS = [
  { id: 'danny', voiceId: 'en_US-danny-low' },
  { id: 'amy', voiceId: 'en_US-amy-medium' },
  { id: 'ryan', voiceId: 'en_US-ryan-medium' },
];

(async () => {
  console.log('--- Starting Batch Generation of True Piper Neural Audio ---');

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

  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

  // Initialize ONNX 1.27.0 & Piper in Edge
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

  for (const persona of PERSONAS) {
    const dir = path.join(process.cwd(), 'public', 'assets', 'audio', 'aac', persona.id);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    console.log(`\n=== Initializing Persona Session: ${persona.id} (${persona.voiceId}) ===`);
    
    // Create session in browser
    await page.evaluate(async (vId) => {
      window.__activeSession = new window.__piperMod.TtsSession({
        voiceId: vId,
        wasmPaths: {
          onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',
          piperData: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.data',
          piperWasm: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.wasm'
        }
      });
      // Warm up
      await window.__activeSession.predict('ready');
    }, persona.voiceId);

    console.log(`Session primed for ${persona.id}. Synthesizing 49 phrases...`);

    let count = 0;
    for (const phrase of CORE_VOCABULARY) {
      const slug = getSlug(phrase);
      const filePath = path.join(dir, `${slug}.mp3`);

      const t0 = Date.now();
      const audioBytes = await page.evaluate(async (text) => {
        try {
          const blob = await window.__activeSession.predict(text);
          if (!blob) return null;
          const ab = await blob.arrayBuffer();
          return Array.from(new Uint8Array(ab));
        } catch (e) {
          return null;
        }
      }, phrase);

      if (audioBytes && audioBytes.length > 100) {
        const buf = Buffer.from(audioBytes);
        fs.writeFileSync(filePath, buf);
        count++;
        const elapsed = Date.now() - t0;
        console.log(`  [${count}/${CORE_VOCABULARY.length}] ${persona.id}/${slug}.mp3 (${buf.length} B, ${elapsed}ms) -> "${phrase}"`);
      } else {
        console.error(`  [FAILED] ${persona.id}/${slug} -> "${phrase}"`);
      }
    }
    console.log(`Completed ${persona.id}: ${count}/${CORE_VOCABULARY.length} generated.`);
  }

  await browser.close();
  console.log('\n--- ALL PIPER VOICES BATCH GENERATED SUCCESSFULLY ---');
})().catch(console.error);
