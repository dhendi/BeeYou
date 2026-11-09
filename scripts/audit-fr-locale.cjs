const fs = require('fs');
const fr = require('../public/locales/fr.json');

console.log('=== All entries with tarte ===');
for (const [k, v] of Object.entries(fr)) {
  if (v.toLowerCase().includes('tarte')) {
    console.log('  KEY:', k);
    console.log('  VAL:', v);
  }
}

console.log('\n=== All entries with en boîte ===');
for (const [k, v] of Object.entries(fr)) {
  if (v.toLowerCase().includes('en boîte') || v.toLowerCase().includes('en boite')) {
    console.log('  KEY:', k);
    console.log('  VAL:', v);
  }
}

console.log('\n=== All entries with respectueux ===');
for (const [k, v] of Object.entries(fr)) {
  if (v.toLowerCase().includes('respectueux')) {
    console.log('  KEY:', k);
    console.log('  VAL:', v);
  }
}
