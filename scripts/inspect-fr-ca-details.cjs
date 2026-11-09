const frCa = require('../public/locales/fr_ca.json');

const checks = [
  'pin', 'caregiver', 'shield', 'schedule', 'routine', 'timer', 'grounding', 'breathing', 
  'motor', 'spoon', 'mood', 'passport', 'fidget', 'sensory', 'breakfast', 'lunch', 'dinner'
];

for (const word of checks) {
  const matches = Object.entries(frCa)
    .filter(([k]) => k.toLowerCase().includes(word))
    .slice(0, 3);
  console.log(`=== Matches for "${word}" (sample 3 of ${matches.length}) ===`);
  matches.forEach(([k, v]) => console.log(`  "${k}": "${v}"`));
}
