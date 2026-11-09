const fs = require('fs');
const path = require('path');
const fr = require('../public/locales/fr.json');

function getFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat && stat.isDirectory()) results = results.concat(getFiles(full));
    else if (file.endsWith('.tsx') || file.endsWith('.ts')) results.push(full);
  });
  return results;
}

const files = getFiles('./src');
const tRegex = /\bt\(\s*(['"`])((?:\\.|(?!\1).)+)\1\s*\)/g;
const missing = new Set();

files.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = tRegex.exec(content)) !== null) {
    const raw = match[2];
    // skip dynamic interpolation or code variables
    if (raw.includes('${') || raw.length < 2) continue;
    const clean = raw.trim();
    if (!fr[clean] && !fr[clean.toLowerCase()]) {
      missing.add(clean);
    }
  }
});

const missingList = Array.from(missing).sort();
console.log('Total missing strings:', missingList.length);

fs.writeFileSync(
  path.join(__dirname, 'missing-t-strings.json'),
  JSON.stringify(missingList, null, 2),
  'utf8'
);
console.log('Saved to scripts/missing-t-strings.json');
