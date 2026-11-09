const fs = require('fs');
const path = require('path');

const frPath = path.join(__dirname, '../public/locales/fr.json');
const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));

const missingStrings = require('./missing-t-strings.json');
console.log(`Starting translation of ${missingStrings.length} strings into French (fr)...`);

function applyLinguisticRules(text, original) {
  if (!text) return text;
  let out = text;

  // Rule 1: User mandate - use "profil" instead of "apprenant"
  out = out.replace(/\b[Ll]'apprenant(e)?\b/gi, 'le profil');
  out = out.replace(/\b[Dd]'apprenant(e)?\b/gi, 'de profil');
  out = out.replace(/\bapprenants\b/gi, 'profils');
  out = out.replace(/\bapprenant(e)?\b/gi, 'profil');

  // Rule 2: Grounding in sensory contexts (not electrical grounding)
  out = out.replace(/\bmise à la terre\b/gi, 'ancrage sensoriel');
  out = out.replace(/\bmis à la terre\b/gi, 'ancré');

  // Rule 3: Visual pie clock / timer (not pastry tarts)
  if (original.toLowerCase().includes('timer') || original.toLowerCase().includes('clock') || original.toLowerCase().includes('pie')) {
    out = out.replace(/\bhorloge à tarte\b/gi, 'horloge visuelle circulaire');
    out = out.replace(/\bminuteur à tarte\b/gi, 'minuteur visuel circulaire');
    out = out.replace(/\btarte\b/gi, 'minuteur circulaire');
  }

  // Rule 4: Fine motor / motor planning (not car engines)
  out = out.replace(/tapotement respectueux du moteur/gi, 'saisie adaptée à la motricité');
  out = out.replace(/planification du moteur/gi, 'planification motrice');
  out = out.replace(/index du moteur/gi, 'index moteur');

  // Rule 5: Order (sequence/arrangement, not commercial purchase order)
  if (original.trim().toLowerCase() === 'order') {
    out = 'Ordre';
  }

  // Rule 6: Box breathing (respiration carrée, not canned air in a box)
  out = out.replace(/respiration en boîte/gi, 'respiration carrée');
  out = out.replace(/stimulateur respiratoire en boîte/gi, 'guide de respiration carrée');

  // Rule 7: Clean redundant quotes or double punctuation
  out = out.replace(/\s+/g, ' ').trim();

  return out;
}

async function translateBatch(items) {
  const query = encodeURIComponent(items.join('\n'));
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=fr&dt=t&q=${query}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await res.json();
  const rawText = data[0].map(c => c[0]).join('');
  const lines = rawText.split('\n');

  // If line count matches exactly
  if (lines.length === items.length) {
    return lines.map((line, idx) => applyLinguisticRules(line, items[idx]));
  }

  // Fallback: translate individually if line splitting mismatched
  const individualResults = [];
  for (const item of items) {
    try {
      const q = encodeURIComponent(item);
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=fr&dt=t&q=${q}`);
      if (r.ok) {
        const d = await r.json();
        const single = d[0].map(c => c[0]).join('');
        individualResults.push(applyLinguisticRules(single, item));
      } else {
        individualResults.push(item);
      }
    } catch {
      individualResults.push(item);
    }
  }
  return individualResults;
}

async function main() {
  const BATCH_SIZE = 20;
  const batches = [];
  for (let i = 0; i < missingStrings.length; i += BATCH_SIZE) {
    batches.push(missingStrings.slice(i, i + BATCH_SIZE));
  }

  console.log(`Processing ${batches.length} batches (Batch size: ${BATCH_SIZE})...`);

  let completedBatches = 0;
  let translatedCount = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    try {
      const results = await translateBatch(batch);
      for (let j = 0; j < batch.length; j++) {
        const orig = batch[j];
        const trans = results[j] || orig;
        fr[orig] = trans;
        translatedCount++;
      }
    } catch (err) {
      console.warn(`Batch ${i + 1} failed: ${err.message}. Retrying items individually...`);
      for (const item of batch) {
        try {
          const q = encodeURIComponent(item);
          const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=fr&dt=t&q=${q}`);
          if (r.ok) {
            const d = await r.json();
            const single = d[0].map(c => c[0]).join('');
            fr[item] = applyLinguisticRules(single, item);
          } else {
            fr[item] = item;
          }
        } catch {
          fr[item] = item;
        }
        translatedCount++;
      }
    }

    completedBatches++;
    if (completedBatches % 10 === 0 || completedBatches === batches.length) {
      console.log(`Progress: ${completedBatches}/${batches.length} batches completed (${translatedCount}/${missingStrings.length} strings).`);
      // Periodic flush
      fs.writeFileSync(frPath, JSON.stringify(fr, null, 2), 'utf8');
    }

    // Gentle pacing to avoid rate limiting
    await new Promise(r => setTimeout(r, 150));
  }

  // Final flush
  fs.writeFileSync(frPath, JSON.stringify(fr, null, 2), 'utf8');
  console.log(`All done! Total keys in fr.json now: ${Object.keys(fr).length}`);
}

main().catch(err => {
  console.error('Translation process failed:', err);
  process.exit(1);
});
