const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const FRENCH_CORE_VOCAB = [
  // Pronouns
  { slug: 'je', text: 'Je', alt: ['moi'] },
  { slug: 'moi', text: 'Moi' },
  { slug: 'tu', text: 'Tu', alt: ['toi'] },
  { slug: 'il', text: 'Il' },
  { slug: 'elle', text: 'Elle' },
  { slug: 'nous', text: 'Nous' },
  { slug: 'ils', text: 'Ils' },
  { slug: 'ca', text: 'Ça', alt: ['ceci', 'cela'] },

  // Questions
  { slug: 'qui', text: 'Qui' },
  { slug: 'quoi', text: 'Quoi' },
  { slug: 'ou', text: 'Où' },
  { slug: 'quand', text: 'Quand' },
  { slug: 'pourquoi', text: 'Pourquoi' },

  // Core Verbs
  { slug: 'veux', text: 'Veux', alt: ['vouloir'] },
  { slug: 'vouloir', text: 'Vouloir' },
  { slug: 'besoin', text: 'Besoin' },
  { slug: 'aime', text: 'Aime', alt: ['aimer'] },
  { slug: 'aimer', text: 'Aimer' },
  { slug: 'vais', text: 'Vais', alt: ['aller'] },
  { slug: 'aller', text: 'Aller' },
  { slug: 'viens', text: 'Viens', alt: ['venir'] },
  { slug: 'venir', text: 'Venir' },
  { slug: 'vois', text: 'Vois', alt: ['voir'] },
  { slug: 'voir', text: 'Voir' },
  { slug: 'regarde', text: 'Regarde', alt: ['regarder'] },
  { slug: 'regarder', text: 'Regarder' },
  { slug: 'peux', text: 'Peux', alt: ['pouvoir'] },
  { slug: 'pouvoir', text: 'Pouvoir' },
  { slug: 'fais', text: 'Fais', alt: ['faire'] },
  { slug: 'faire', text: 'Faire' },
  { slug: 'mange', text: 'Mange', alt: ['manger'] },
  { slug: 'manger', text: 'Manger' },
  { slug: 'bois', text: 'Bois', alt: ['boire'] },
  { slug: 'boire', text: 'Boire' },
  { slug: 'joue', text: 'Joue', alt: ['jouer'] },
  { slug: 'jouer', text: 'Jouer' },
  { slug: 'aide', text: 'Aide', alt: ['aider'] },
  { slug: 'aider', text: 'Aider' },
  { slug: 'arrete', text: 'Arrête', alt: ['arreter', 'stop'] },
  { slug: 'arreter', text: 'Arrêter' },
  { slug: 'attends', text: 'Attends', alt: ['attendre'] },
  { slug: 'attendre', text: 'Attendre' },
  { slug: 'ouvre', text: 'Ouvre', alt: ['ouvrir'] },
  { slug: 'ouvrir', text: 'Ouvrir' },
  { slug: 'ferme', text: 'Ferme', alt: ['fermer'] },
  { slug: 'fermer', text: 'Fermer' },
  { slug: 'mets', text: 'Mets', alt: ['mettre'] },
  { slug: 'mettre', text: 'Mettre' },
  { slug: 'prends', text: 'Prends', alt: ['prendre'] },
  { slug: 'prendre', text: 'Prendre' },
  { slug: 'donne', text: 'Donne', alt: ['donner'] },
  { slug: 'donner', text: 'Donner' },
  { slug: 'dis', text: 'Dis', alt: ['dire'] },
  { slug: 'dire', text: 'Dire' },

  // Nouns / Essentials
  { slug: 'eau', text: 'Eau' },
  { slug: 'nourriture', text: 'Nourriture' },
  { slug: 'toilettes', text: 'Toilettes' },
  { slug: 'pause', text: 'Pause' },

  // Social / Politeness
  { slug: 'oui', text: 'Oui' },
  { slug: 'non', text: 'Non' },
  { slug: 'silteplait', text: "S'il te plaît" },
  { slug: 'merci', text: 'Merci' },
  { slug: 'bonjour', text: 'Bonjour' },
  { slug: 'bonnenuit', text: 'Bonne nuit' },
  { slug: 'pardon', text: 'Pardon', alt: ['desole'] },
  { slug: 'desole', text: 'Désolé' },

  // Descriptors & States
  { slug: 'encore', text: 'Encore', alt: ['plus'] },
  { slug: 'plus', text: 'Plus' },
  { slug: 'fini', text: 'Fini', alt: ['termine', 'toutestfait'] },
  { slug: 'termine', text: 'Terminé' },
  { slug: 'toutestfait', text: 'Tout est fait' },
  { slug: 'content', text: 'Content', alt: ['heureux'] },
  { slug: 'heureux', text: 'Heureux' },
  { slug: 'triste', text: 'Triste' },
  { slug: 'fatigue', text: 'Fatigué' },
  { slug: 'bien', text: 'Bien', alt: ['bon'] },
  { slug: 'bon', text: 'Bon' },
  { slug: 'mauvais', text: 'Mauvais' },
  { slug: 'grand', text: 'Grand' },
  { slug: 'petit', text: 'Petit' },
  { slug: 'chaud', text: 'Chaud' },
  { slug: 'froid', text: 'Froid' },
  { slug: 'meme', text: 'Même', alt: ['pareil'] },
  { slug: 'different', text: 'Différent' },

  // Prepositions & Connectors
  { slug: 'et', text: 'Et' },
  { slug: 'parceque', text: 'Parce que' },
  { slug: 'pas', text: 'Pas' },
  { slug: 'pour', text: 'Pour' },
  { slug: 'ici', text: 'Ici' },
  { slug: 'labas', text: 'Là-bas' },
  { slug: 'sous', text: 'Sous' },
  { slug: 'dans', text: 'Dans' },
  { slug: 'sur', text: 'Sur' },
  { slug: 'avec', text: 'Avec' },
  { slug: 'vite', text: 'Vite' },
  { slug: 'lent', text: 'Lent' },
  { slug: 'maintenant', text: 'Maintenant' },
  { slug: 'mais', text: 'Mais' },

  // Common AAC Phrases in French
  { slug: 'jeveuxmanger', text: 'Je veux manger' },
  { slug: 'jeveuxboire', text: 'Je veux boire' },
  { slug: 'jeveuxdeleau', text: "Je veux de l'eau" },
  { slug: 'jeveuxjouer', text: 'Je veux jouer' },
  { slug: 'jaibesoinaide', text: "J'ai besoin d'aide" },
  { slug: 'jaibesoinpause', text: "J'ai besoin d'une pause" },
  { slug: 'jesuisfatigue', text: 'Je suis fatigué' },
  { slug: 'toutvabien', text: 'Tout va bien' },
  { slug: 'questcequonsfait', text: "Qu'est-ce qu'on fait ?" },
];

(async () => {
  console.log(`[TEST] Testing French Core Vocabulary Synthesis (${FRENCH_CORE_VOCAB.length} items)...`);

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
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
    const piperMod = await import('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm');
    window.__session = new piperMod.TtsSession({
      voiceId: 'fr_FR-upmc-medium',
      wasmPaths: {
        onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',
        piperData: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.data',
        piperWasm: 'https://beeyou.dhendpanda.workers.dev/piper/piper_phonemize.wasm'
      }
    });
    await window.__session.predict('bonjour');
  });

  console.log('UPMC French Model loaded and primed. Testing synthesis of sample words...');

  const sampleWords = ['Je', 'Veux', 'Eau', 'Manger', 'Boire', 'Aide', 'Oui', 'Non', 'Merci', 'S\'il te plaît', 'Encore', 'Tout est fait'];
  for (const w of sampleWords) {
    const t0 = Date.now();
    const bytes = await page.evaluate(async (word) => {
      const blob = await window.__session.predict(`${word}.`);
      if (!blob) return null;
      const ab = await blob.arrayBuffer();
      return Array.from(new Uint8Array(ab));
    }, w);
    const ms = Date.now() - t0;
    if (bytes) {
      console.log(`  [OK] "${w}." -> ${bytes.length} bytes (${ms}ms)`);
    } else {
      console.error(`  [FAIL] "${w}."`);
    }
  }

  await browser.close();
  console.log('[DONE] French words synthesis test complete.');
})();
