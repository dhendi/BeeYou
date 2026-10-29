const fs = require('fs');
const path = require('path');

const journalPath = path.join(__dirname, '../src/components/icons/JournalStickers.tsx');
let journal = fs.readFileSync(journalPath, 'utf8');

// 1. Update export definitions
const oldDef = `export const WeightedBlanketSticker = renderStickerPng('/assets/stickers/weighted_blanket.webp', 'Weighted Blanket & Deep Pressure');
export const SensorySqueezeBallSticker = renderStickerPng('/assets/stickers/sensory_squeeze_ball.webp', 'Sensory Squeeze Stress Ball');
export const CalmingSensoryTentSticker = renderThemedStickerPng(
  '/assets/stickers/calming_sensory_tent.webp',
  '/assets/stickers/turtle_canopy_reed_tent.webp',
  'Calming Sensory Pod Tent'
);
export const SensoryChewNecklaceSticker = renderStickerPng('/assets/stickers/sensory_chew_necklace.webp', 'Sensory Chew Necklace Pendant');`;

const newDef = `export const WeightedBlanketSticker = renderThemedStickerPng(
  '/assets/stickers/weighted_blanket.webp',
  '/assets/stickers/turtle_weighted_blanket.webp',
  'Weighted Blanket & Deep Pressure',
  '/assets/stickers/dino_weighted_blanket.webp'
);
export const SensorySqueezeBallSticker = renderThemedStickerPng(
  '/assets/stickers/sensory_squeeze_ball.webp',
  '/assets/stickers/turtle_sensory_squeeze_ball.webp',
  'Sensory Squeeze Stress Ball',
  '/assets/stickers/dino_sensory_squeeze_ball.webp'
);
export const CalmingSensoryTentSticker = renderThemedStickerPng(
  '/assets/stickers/calming_sensory_tent.webp',
  '/assets/stickers/turtle_calming_sensory_tent.webp',
  'Calming Sensory Pod Tent',
  '/assets/stickers/dino_calming_sensory_tent.webp'
);
export const SensoryChewNecklaceSticker = renderThemedStickerPng(
  '/assets/stickers/sensory_chew_necklace.webp',
  '/assets/stickers/turtle_sensory_chew_necklace.webp',
  'Sensory Chew Necklace Pendant',
  '/assets/stickers/dino_sensory_chew_necklace.webp'
);`;

const normOldDef = oldDef.replace(/\r?\n/g, '\r\n');
const normNewDef = newDef.replace(/\r?\n/g, '\r\n');

if (journal.includes(normOldDef)) {
  journal = journal.replace(normOldDef, normNewDef);
  console.log('Updated sticker definitions to renderThemedStickerPng!');
} else {
  console.log('Could not find oldDef');
}

// 2. Add to TURTLE_STICKER_SWAPS
const turtleTarget = `  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/turtle_broom_dustpan.webp',`;
const turtleAddition = [
  turtleTarget,
  `  '/assets/stickers/weighted_blanket.webp': '/assets/stickers/turtle_weighted_blanket.webp',`,
  `  '/assets/stickers/calming_sensory_tent.webp': '/assets/stickers/turtle_calming_sensory_tent.webp',`,
  `  '/assets/stickers/sensory_chew_necklace.webp': '/assets/stickers/turtle_sensory_chew_necklace.webp',`,
  `  '/assets/stickers/sensory_squeeze_ball.webp': '/assets/stickers/turtle_sensory_squeeze_ball.webp',`,
].join('\r\n');

const turtleIdx = journal.indexOf(turtleTarget);
if (turtleIdx !== -1) {
  journal = journal.substring(0, turtleIdx) + turtleAddition + journal.substring(turtleIdx + turtleTarget.length);
  console.log('Added Batch A to TURTLE_STICKER_SWAPS!');
} else {
  console.error('turtleTarget not found');
}

// 3. Add to DINO_STICKER_SWAPS
const dinoTarget = `  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/dino_broom_dustpan.webp',`;
const dinoAddition = [
  dinoTarget,
  `  '/assets/stickers/weighted_blanket.webp': '/assets/stickers/dino_weighted_blanket.webp',`,
  `  '/assets/stickers/calming_sensory_tent.webp': '/assets/stickers/dino_calming_sensory_tent.webp',`,
  `  '/assets/stickers/sensory_chew_necklace.webp': '/assets/stickers/dino_sensory_chew_necklace.webp',`,
  `  '/assets/stickers/sensory_squeeze_ball.webp': '/assets/stickers/dino_sensory_squeeze_ball.webp',`,
].join('\r\n');

const dinoIdx = journal.indexOf(dinoTarget);
if (dinoIdx !== -1) {
  journal = journal.substring(0, dinoIdx) + dinoAddition + journal.substring(dinoIdx + dinoTarget.length);
  console.log('Added Batch A to DINO_STICKER_SWAPS!');
} else {
  console.error('dinoTarget not found');
}

fs.writeFileSync(journalPath, journal, 'utf8');
console.log('Successfully saved JournalStickers.tsx');
