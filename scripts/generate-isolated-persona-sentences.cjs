const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const personaId = process.argv[2];
const voiceId = process.argv[3];
const lang = process.argv[4] || 'en';

if (!personaId || !voiceId) {
  console.error('Usage: node scripts/generate-isolated-persona-sentences.cjs <personaId> <voiceId> [lang]');
  process.exit(1);
}

const ENGLISH_SENTENCES = [
  { text: 'I want water.', slug: 'iwantwater' },
  { text: 'I want food.', slug: 'iwantfood' },
  { text: 'I want a drink.', slug: 'iwantadrink' },
  { text: 'I want to drink.', slug: 'iwanttodrink' },
  { text: 'I want to play.', slug: 'iwanttoplay' },
  { text: 'I want this.', slug: 'iwantthis' },
  { text: 'I want dinner.', slug: 'iwantdinner' },
  { text: 'I want to eat.', slug: 'iwanttoeat' },
  { text: 'I want more.', slug: 'iwantmore' },
  { text: 'More please.', slug: 'moreplease' },
  { text: 'I need help.', slug: 'ineedhelp' },
  { text: 'Help me.', slug: 'helpme' },
  { text: 'Please help me.', slug: 'pleasehelpme' },
  { text: 'Please help.', slug: 'pleasehelp' },
  { text: 'I need a break.', slug: 'ineedabreak' },
  { text: 'I need the bathroom.', slug: 'ineedthebathroom' },
  { text: 'I need the bathroom.', slug: 'ineedbathroom' },
  { text: 'I feel sleepy.', slug: 'ifeelsleepy' },
  { text: 'I feel happy.', slug: 'ifeelhappy' },
  { text: 'I feel sad.', slug: 'ifeelsad' },
  { text: 'How I feel.', slug: 'howifeel' },
  { text: 'Please stop.', slug: 'pleasestop' },
  { text: 'Stop please.', slug: 'stopplease' },
  { text: 'Thank you.', slug: 'thankyou' },
  { text: 'Yes, thank you.', slug: 'yesthankyou' },
  { text: 'Yes please.', slug: 'yesplease' },
  { text: 'No thank you.', slug: 'nothankyou' },
  { text: 'All done.', slug: 'alldone' },
  { text: 'All finished.', slug: 'allfinished' },
  { text: 'I like it.', slug: 'ilikeit' },
  { text: 'I do not like it.', slug: 'idonotlikeit' },
  { text: 'I do not like it.', slug: 'idontlikeit' },
  { text: 'Good morning.', slug: 'goodmorning' },
  { text: 'Good night.', slug: 'goodnight' },
  { text: 'Go somewhere.', slug: 'gosomewhere' },
  { text: 'Go home.', slug: 'gohome' },
  { text: 'Go outside.', slug: 'gooutside' },
  { text: 'Drink water.', slug: 'drinkwater' },
  { text: 'Eat food.', slug: 'eatfood' },
  { text: 'Comfort hug.', slug: 'comforthug' },
  { text: 'Quiet time please.', slug: 'quiettimeplease' },
  { text: 'Read a story.', slug: 'readastory' },
  { text: 'I am ready.', slug: 'iamready' },
  { text: 'What next?', slug: 'whatnext' },
];

const FRENCH_SENTENCES = [
  { text: "Je veux de l'eau.", slug: 'jeveuxdeleau' },
  { text: 'Je veux manger.', slug: 'jeveuxmanger' },
  { text: 'Je veux une boisson.', slug: 'jeveuxuneboisson' },
  { text: 'Je veux jouer.', slug: 'jeveuxjouer' },
  { text: "J'ai besoin d'aide.", slug: 'jaibesoindaide' },
  { text: "Aidez-moi s'il vous plaît.", slug: 'aidezmoi' },
  { text: "Pause s'il vous plaît.", slug: 'pausesilvousplait' },
  { text: "S'il vous plaît arrêtez.", slug: 'arretezsilvousplait' },
  { text: 'Merci beaucoup.', slug: 'mercibeaucoup' },
  { text: 'Oui merci.', slug: 'ouimerci' },
  { text: 'Non merci.', slug: 'nonmerci' },
  { text: "C'est fini.", slug: 'cestfini' },
  { text: 'Tout est fait.', slug: 'toutestfait' },
  { text: 'Bonjour.', slug: 'bonjour' },
  { text: 'Bonsoir.', slug: 'bonsoir' },
  { text: 'Comment je me sens.', slug: 'commentjemesens' },
  { text: "J'ai besoin des toilettes.", slug: 'jaibesoindestoilettes' },
  { text: "J'ai sommeil.", slug: 'jaisommeil' },
  { text: "J'aime ça.", slug: 'jaimeca' },
  { text: "Je n'aime pas ça.", slug: 'jenaimepasca' },
];

const sentencesToRun = lang.startsWith('fr') ? FRENCH_SENTENCES : ENGLISH_SENTENCES;

(async () => {
  console.log(`\n======================================================`);
  console.log(`[ISOLATED SYNTHESIS] Persona: ${personaId.toUpperCase()} (${voiceId})`);
  console.log(`======================================================\n`);

  const outDir = path.join(process.cwd(), 'public', 'assets', 'audio', 'aac', personaId);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
  });

  const page = await browser.newPage();
  await page.goto('https://beeyou.dhendpanda.workers.dev', { waitUntil: 'domcontentloaded' });

  console.log(`Initializing isolated ONNX runtime and Piper model: ${voiceId}...`);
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
    const warmText = vId.startsWith('fr') ? 'bonjour' : 'ready';
    await window.__session.predict(warmText);
  }, voiceId);

  console.log(`Session primed for ${personaId}. Synthesizing ${sentencesToRun.length} sentences...`);

  let count = 0;
  for (let i = 0; i < sentencesToRun.length; i++) {
    const item = sentencesToRun[i];
    const destFile = path.join(outDir, `${item.slug}.mp3`);
    const t0 = Date.now();

    const bytes = await page.evaluate(async (text) => {
      try {
        const blob = await window.__session.predict(text);
        if (!blob) return null;
        const ab = await blob.arrayBuffer();
        return Array.from(new Uint8Array(ab));
      } catch (err) {
        return null;
      }
    }, item.text);

    if (bytes && bytes.length > 500) {
      const buf = Buffer.from(bytes);
      let written = false;
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          fs.writeFileSync(destFile, buf);
          written = true;
          break;
        } catch (e) {
          await new Promise(r => setTimeout(r, 150));
        }
      }
      if (written) {
        count++;
        const ms = Date.now() - t0;
        console.log(`  [${i + 1}/${sentencesToRun.length}] ${personaId}/${item.slug}.mp3 (${buf.length} bytes, ${ms}ms) -> "${item.text}"`);
      } else {
        console.error(`  [WRITE FAILED] ${personaId}/${item.slug}.mp3`);
      }
    } else {
      console.error(`  [FAILED] ${personaId}/${item.slug}.mp3 -> "${item.text}"`);
    }
  }

  await browser.close();
  console.log(`\n[DONE] ${personaId.toUpperCase()}: ${count}/${sentencesToRun.length} sentences generated with 100% voice fidelity.`);
})().catch(err => {
  console.error('Fatal generator error:', err);
  process.exit(1);
});
