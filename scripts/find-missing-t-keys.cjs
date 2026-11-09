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
const tRegex = /\bt\(\s*['"`]([^'"`]+)['"`]\s*\)/g;
const missingKeys = new Map();

files.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = tRegex.exec(content)) !== null) {
    const key = match[1].trim();
    if (key.length > 2 && !fr[key] && !fr[key.toLowerCase()]) {
      if (!missingKeys.has(key)) {
        missingKeys.set(key, []);
      }
      missingKeys.get(key).push(path.relative('.', file));
    }
  }
});

console.log('Total unique t(...) calls missing from fr.json:', missingKeys.size);

const sorted = Array.from(missingKeys.entries()).sort((a, b) => b[1].length - a[1].length);
console.log('\nTop 40 missing keys:');
sorted.slice(0, 40).forEach(([k, files]) => {
  console.log(`  "${k}" (used in ${files.length} files, e.g. ${files[0]})`);
});
