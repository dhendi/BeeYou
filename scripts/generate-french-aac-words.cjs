const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const FRENCH_VOCABULARY = [
  // Pronouns
  { slug: 'je', text: 'Je', phrase: 'Je.' },
  { slug: 'moi', text: 'Moi', phrase: 'Moi.' },
  { slug: 'tu', text: 'Tu', phrase: 'Tu.' },
  { slug: 'toi', text: 'Toi', phrase: 'Toi.' },
  { slug: 'il', text: 'Il', phrase: 'Il.' },
  { slug: 'elle', text: 'Elle', phrase: 'Elle.' },
  { slug: 'nous', text: 'Nous', phrase: 'Nous.' },
  { slug: 'ils', text: 'Ils', phrase: 'Ils.' },
  { slug: 'ca', text: 'Ça', phrase: 'Ça.' },
  { slug: 'ceci', text: 'Ceci', phrase: 'Ceci.' },

  // Questions
  { slug: 'qui', text: 'Qui', phrase: 'Qui ?' },
  { slug: 'quoi', text: 'Quoi', phrase: 'Quoi ?' },
  { slug: 'ou', text: 'Où', phrase: 'Où ?' },
  { slug: 'quand', text: 'Quand', phrase: 'Quand ?' },
  { slug: 'pourquoi', text: 'Pourquoi', phrase: 'Pourquoi ?' },

  // Core Verbs
  { slug: 'veux', text: 'Veux', phrase: 'Veux.' },
  { slug: 'vouloir', text: 'Vouloir', phrase: 'Vouloir.' },
  { slug: 'besoin', text: 'Besoin', phrase: 'Besoin.' },
  { slug: 'aime', text: 'Aime', phrase: 'Aime.' },
  { slug: 'aimer', text: 'Aimer', phrase: 'Aimer.' },
  { slug: 'vais', text: 'Vais', phrase: 'Vais.' },
  { slug: 'aller', text: 'Aller', phrase: 'Aller.' },
  { slug: 'viens', text: 'Viens', phrase: 'Viens.' },
  { slug: 'venir', text: 'Venir', phrase: 'Venir.' },
  { slug: 'vois', text: 'Vois', phrase: 'Vois.' },
  { slug: 'voir', text: 'Voir', phrase: 'Voir.' },
  { slug: 'regarde', text: 'Regarde', phrase: 'Regarde.' },
  { slug: 'regarder', text: 'Regarder', phrase: 'Regarder.' },
  { slug: 'peux', text: 'Peux', phrase: 'Peux.' },
  { slug: 'pouvoir', text: 'Pouvoir', phrase: 'Pouvoir.' },
  { slug: 'fais', text: 'Fais', phrase: 'Fais.' },
  { slug: 'faire', text: 'Faire', phrase: 'Faire.' },
  { slug: 'mange', text: 'Mange', phrase: 'Mange.' },
  { slug: 'manger', text: 'Manger', phrase: 'Manger.' },
  { slug: 'bois', text: 'Bois', phrase: 'Bois.' },
  { slug: 'boire', text: 'Boire', phrase: 'Boire.' },
  { slug: 'joue', text: 'Joue', phrase: 'Joue.' },
  { slug: 'jouer', text: 'Jouer', phrase: 'Jouer.' },
  { slug: 'aide', text: 'Aide', phrase: 'Aide.' },
  { slug: 'aider', text: 'Aider', phrase: 'Aider.' },
  { slug: 'arrete', text: 'Arrête', phrase: 'Arrête.' },
  { slug: 'arreter', text: 'Arrêter', phrase: 'Arrêter.' },
  { slug: 'stop', text: 'Stop', phrase: 'Stop !' },
  { slug: 'attends', text: 'Attends', phrase: 'Attends.' },
  { slug: 'attendre', text: 'Attendre', phrase: 'Attendre.' },
  { slug: 'ouvre', text: 'Ouvre', phrase: 'Ouvre.' },
  { slug: 'ouvrir', text: 'Ouvrir', phrase: 'Ouvrir.' },
  { slug: 'ferme', text: 'Ferme', phrase: 'Ferme.' },
  { slug: 'fermer', text: 'Fermer', phrase: 'Fermer.' },
  { slug: 'mets', text: 'Mets', phrase: 'Mets.' },
  { slug: 'mettre', text: 'Mettre', phrase: 'Mettre.' },
  { slug: 'prends', text: 'Prends', phrase: 'Prends.' },
  { slug: 'prendre', text: 'Prendre', phrase: 'Prendre.' },
  { slug: 'donne', text: 'Donne', phrase: 'Donne.' },
  { slug: 'donner', text: 'Donner', phrase: 'Donner.' },
  { slug: 'dis', text: 'Dis', phrase: 'Dis.' },
  { slug: 'dire', text: 'Dire', phrase: 'Dire.' },
  { slug: 'tourne', text: 'Tourne', phrase: 'Tourne.' },
  { slug: 'tourner', text: 'Tourner', phrase: 'Tourner.' },

  // Essentials
  { slug: 'eau', text: 'Eau', phrase: 'De l\'eau.' },
  { slug: 'deleau', text: 'De l\'eau', phrase: 'De l\'eau.' },
  { slug: 'nourriture', text: 'Nourriture', phrase: 'Nourriture.' },
  { slug: 'toilettes', text: 'Toilettes', phrase: 'Toilettes.' },
  { slug: 'pause', text: 'Pause', phrase: 'Une pause.' },

  // Social & Politeness
  { slug: 'oui', text: 'Oui', phrase: 'Oui.' },
  { slug: 'non', text: 'Non', phrase: 'Non.' },
  { slug: 'silteplait', text: "S'il te plaît", phrase: "S'il te plaît." },
  { slug: 'merci', text: 'Merci', phrase: 'Merci.' },
  { slug: 'bonjour', text: 'Bonjour', phrase: 'Bonjour.' },
  { slug: 'bonsoir', text: 'Bonsoir', phrase: 'Bonsoir.' },
  { slug: 'bonnenuit', text: 'Bonne nuit', phrase: 'Bonne nuit.' },
  { slug: 'pardon', text: 'Pardon', phrase: 'Pardon.' },
  { slug: 'desole', text: 'Désolé', phrase: 'Désolé.' },

  // Descriptors
  { slug: 'encore', text: 'Encore', phrase: 'Encore.' },
  { slug: 'plus', text: 'Plus', phrase: 'Plus.' },
  { slug: 'fini', text: 'Fini', phrase: 'C\'est fini.' },
  { slug: 'termine', text: 'Terminé', phrase: 'Terminé.' },
  { slug: 'toutestfait', text: 'Tout est fait', phrase: 'Tout est fait.' },
  { slug: 'content', text: 'Content', phrase: 'Content.' },
  { slug: 'heureux', text: 'Heureux', phrase: 'Heureux.' },
  { slug: 'triste', text: 'Triste', phrase: 'Triste.' },
  { slug: 'fatigue', text: 'Fatigué', phrase: 'Fatigué.' },
  { slug: 'bien', text: 'Bien', phrase: 'Bien.' },
  { slug: 'bon', text: 'Bon', phrase: 'Bon.' },
  { slug: 'mauvais', text: 'Mauvais', phrase: 'Mauvais.' },
  { slug: 'grand', text: 'Grand', phrase: 'Grand.' },
  { slug: 'petit', text: 'Petit', phrase: 'Petit.' },
  { slug: 'chaud', text: 'Chaud', phrase: 'Chaud.' },
  { slug: 'froid', text: 'Froid', phrase: 'Froid.' },
  { slug: 'meme', text: 'Même', phrase: 'Même.' },
  { slug: 'different', text: 'Différent', phrase: 'Différent.' },

  // Prepositions & Connectors
  { slug: 'et', text: 'Et', phrase: 'Et.' },
  { slug: 'parceque', text: 'Parce que', phrase: 'Parce que.' },
  { slug: 'pas', text: 'Pas', phrase: 'Pas.' },
  { slug: 'pour', text: 'Pour', phrase: 'Pour.' },
  { slug: 'ici', text: 'Ici', phrase: 'Ici.' },
  { slug: 'labas', text: 'Là-bas', phrase: 'Là-bas.' },
  { slug: 'sous', text: 'Sous', phrase: 'Sous.' },
  { slug: 'dans', text: 'Dans', phrase: 'Dans.' },
  { slug: 'sur', text: 'Sur', phrase: 'Sur.' },
  { slug: 'avec', text: 'Avec', phrase: 'Avec.' },
  { slug: 'vite', text: 'Vite', phrase: 'Vite.' },
  { slug: 'lent', text: 'Lent', phrase: 'Lent.' },
  { slug: 'maintenant', text: 'Maintenant', phrase: 'Maintenant.' },
  { slug: 'mais', text: 'Mais', phrase: 'Mais.' },
  { slug: 'a', text: 'À', phrase: 'À.' },
  { slug: 'dehors', text: 'Dehors', phrase: 'Dehors.' },
  { slug: 'enhaut', text: 'En haut', phrase: 'En haut.' },
  { slug: 'enbas', text: 'En bas', phrase: 'En bas.' },
  { slug: 'eteint', text: 'Éteint', phrase: 'Éteint.' },

  // Common AAC Phrases
  { slug: 'jeveuxmanger', text: 'Je veux manger', phrase: 'Je veux manger.' },
  { slug: 'jeveuxboire', text: 'Je veux boire', phrase: 'Je veux boire.' },
  { slug: 'jeveuxdeleau', text: "Je veux de l'eau", phrase: "Je veux de l'eau." },
  { slug: 'jeveuxjouer', text: 'Je veux jouer', phrase: 'Je veux jouer.' },
  { slug: 'jaibesoinaide', text: "J'ai besoin d'aide", phrase: "J'ai besoin d'aide." },
  { slug: 'jaibesoinpause', text: "J'ai besoin d'une pause", phrase: "J'ai besoin d'une pause." },
  { slug: 'jesuisfatigue', text: 'Je suis fatigué', phrase: 'Je suis fatigué.' },
  { slug: 'toutvabien', text: 'Tout va bien', phrase: 'Tout va bien.' },
  { slug: 'questcequonsfait', text: "Qu'est-ce qu'on fait ?", phrase: "Qu'est-ce qu'on fait ?" },
  { slug: 'ouimerci', text: 'Oui, merci', phrase: 'Oui, merci.' },
  { slug: 'nonmerci', text: 'Non, merci', phrase: 'Non, merci.' },
  { slug: 'alecole', text: 'À l\'école', phrase: 'À l\'école.' },
  { slug: 'alamaison', text: 'À la maison', phrase: 'À la maison.' },
  { slug: 'jadore', text: 'J\'adore', phrase: 'J\'adore.' },
  { slug: 'jenaimepas', text: 'Je n\'aime pas', phrase: 'Je n\'aime pas.' },
];

(async () => {
  console.log(`[SYNTHESIS] Generating French AAC Vocabulary for UPMC (fr_FR-upmc-medium)...`);
  const outDir = path.join(process.cwd(), 'public', 'assets', 'audio', 'aac', 'upmc');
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

  let count = 0;
  for (let i = 0; i < FRENCH_VOCABULARY.length; i++) {
    const item = FRENCH_VOCABULARY[i];
    const destFile = path.join(outDir, `${item.slug}.mp3`);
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
    }, item.phrase);

    if (bytes && bytes.length > 500) {
      fs.writeFileSync(destFile, Buffer.from(bytes));
      count++;
      const ms = Date.now() - t0;
      console.log(`  [${i + 1}/${FRENCH_VOCABULARY.length}] upmc/${item.slug}.mp3 (${bytes.length} bytes, ${ms}ms)`);
    } else {
      console.error(`  [FAILED] upmc/${item.slug}.mp3`);
    }
  }

  await browser.close();
  console.log(`[DONE] Generated ${count}/${FRENCH_VOCABULARY.length} French AAC files for UPMC.`);
})();
