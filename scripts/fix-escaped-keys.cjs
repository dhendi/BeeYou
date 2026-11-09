const fs = require('fs');

const locales = ['de', 'es', 'fr', 'fr_ca'];

for (const loc of locales) {
  const filePath = `public/locales/${loc}.json`;
  if (!fs.existsSync(filePath)) continue;
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let changed = 0;

  const newData = {};
  for (const [key, value] of Object.entries(data)) {
    // If key contains escaped apostrophe \' or \"
    const cleanKey = key.replace(/\\'/g, "'").replace(/\\"/g, '"');
    const cleanValue = typeof value === 'string' ? value.replace(/\\'/g, "'").replace(/\\"/g, '"') : value;
    
    if (cleanKey !== key) {
      changed++;
    }
    // Keep clean key
    newData[cleanKey] = cleanValue;
    // Also keep original key if different just in case
    if (cleanKey !== key) {
      newData[key] = cleanValue;
    }
  }

  if (changed > 0) {
    fs.writeFileSync(filePath, JSON.stringify(newData, null, 2), 'utf8');
    console.log(`Cleaned ${changed} escaped keys in ${loc}.json`);
  } else {
    console.log(`No escaped keys found in ${loc}.json`);
  }
}
