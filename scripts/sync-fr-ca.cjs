const fs = require('fs');
const path = require('path');

const frPath = path.join(__dirname, '../public/locales/fr.json');
const frCaPath = path.join(__dirname, '../public/locales/fr_ca.json');

const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));
const frCa = JSON.parse(fs.readFileSync(frCaPath, 'utf8'));

let added = 0;
for (const [k, v] of Object.entries(fr)) {
  if (!frCa[k]) {
    frCa[k] = v;
    added++;
  }
}

fs.writeFileSync(frCaPath, JSON.stringify(frCa, null, 2), 'utf8');
console.log(`Synced fr_ca.json! Added ${added} keys. Total keys now: ${Object.keys(frCa).length}`);
