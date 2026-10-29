const fs = require('fs');
const path = require('path');

const defaultDataPath = path.join(__dirname, '../src/data/defaultData.ts');
let defaultData = fs.readFileSync(defaultDataPath, 'utf8');

const targetStr = `    id: 'cs-6',
    title: 'Digital Fidget & Bubble Pop',
    instruction: 'Interact with satisfying pop bubbles and tactile switches',
    emoji: '🫧',
    category: 'sensory',
    durationMin: 3,
  },`;

const addition = `    id: 'cs-6',
    title: 'Digital Fidget & Bubble Pop',
    instruction: 'Interact with satisfying pop bubbles and tactile switches',
    emoji: '🫧',
    category: 'sensory',
    durationMin: 3,
  },
  {
    id: 'cs-7',
    title: 'Squishy Sensory Squeeze Ball',
    instruction: 'Gently squeeze and release stress ball to release tension',
    emoji: '🟡',
    category: 'sensory',
    durationMin: 3,
  },
  {
    id: 'cs-8',
    title: 'Calming Sensory Tent Break',
    instruction: 'Rest inside cozy sensory nook with soft pillow and dim light',
    emoji: '⛺',
    category: 'comfort',
    durationMin: 5,
  },
  {
    id: 'cs-9',
    title: 'Sensory Chew Tool / Pendant',
    instruction: 'Oral sensory regulation with chewelry to calm your nervous system',
    emoji: '📿',
    category: 'sensory',
    durationMin: 3,
  },`;

// Normalize \r\n
const normalizedTarget = targetStr.replace(/\r?\n/g, '\r\n');
const normalizedAddition = addition.replace(/\r?\n/g, '\r\n');

if (defaultData.includes(normalizedTarget)) {
  defaultData = defaultData.replace(normalizedTarget, normalizedAddition);
  fs.writeFileSync(defaultDataPath, defaultData, 'utf8');
  console.log('Successfully added cs-7, cs-8, cs-9 to DEFAULT_CALM_STRATEGIES!');
} else {
  console.log('Target string not found in defaultData.ts');
}
