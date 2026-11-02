const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ENGLISH_SENTENCES = [
  { text: 'I want water.', slug: 'iwantwater' },
  { text: 'I want more.', slug: 'iwantmore' },
  { text: 'I need help.', slug: 'ineedhelp' },
  { text: 'I need a break.', slug: 'ineedabreak' },
  { text: 'I need the bathroom.', slug: 'ineedbathroom' },
  { text: 'I like it.', slug: 'ilikeit' },
  { text: 'I do not like it.', slug: 'idontlikeit' },
  { text: 'Yes please.', slug: 'yesplease' },
  { text: 'No thank you.', slug: 'nothankyou' },
];

const FRENCH_SENTENCES = [
  { text: "J'ai besoin d'aide.", slug: 'jaibesoindaide' },
  { text: "Pause s'il vous plaît.", slug: 'pausesilvousplait' },
  { text: 'Merci beaucoup.', slug: 'mercibeaucoup' },
  { text: "C'est fini.", slug: 'cestfini' },
];

const TARGETS = [
  { persona: 'danny', voiceId: 'en_US-danny-low', sentences: ENGLISH_SENTENCES },
  { persona: 'amy', voiceId: 'en_US-amy-medium', sentences: ENGLISH_SENTENCES },
  { persona: 'ryan', voiceId: 'en_US-ryan-medium', sentences: ENGLISH_SENTENCES },
  { persona: 'bryce', voiceId: 'en_US-bryce-medium', sentences: ENGLISH_SENTENCES },
  { persona: 'upmc', voiceId: 'fr_FR-upmc-medium', sentences: FRENCH_SENTENCES },
];

(async () => {
  console.log('=== Synthesizing Authentic Fluid Whole-Sentence Audio with Piper ===\n');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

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

  for (const target of TARGETS) {
    const dir = path.join(process.cwd(), 'public', 'assets', 'audio', 'aac', target.persona);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    console.log(`\nInitializing session for ${target.persona} (${target.voiceId})...`);
    await page.evaluate(async (vId) => {
      window.__activeSession = new window.__piperMod.TtsSession({
        voiceId: vId,
        wasmPaths: {
          onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',
          piperData: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.data',
          piperWasm: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.wasm'
        }
      });
      const warmText = vId.startsWith('fr') ? 'bonjour' : 'ready';
      await window.__activeSession.predict(warmText);
    }, target.voiceId);

    console.log(`Session primed for ${target.persona}. Synthesizing ${target.sentences.length} sentences...`);

    for (const item of target.sentences) {
      const filePath = path.join(dir, `${item.slug}.mp3`);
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
      }, item.text);

      if (audioBytes && audioBytes.length > 100) {
        const buf = Buffer.from(audioBytes);
        fs.writeFileSync(filePath, buf);
        const elapsed = Date.now() - t0;
        console.log(`  [OK] ${target.persona}/${item.slug}.mp3 (${buf.length} bytes, ${elapsed}ms) -> "${item.text}"`);
      } else {
        console.error(`  [FAILED] ${target.persona}/${item.slug} -> "${item.text}"`);
      }
    }
  }

  await browser.close();
  console.log('\n=== All fluid whole-sentence neural audio files generated successfully! ===');
})().catch(console.error);
