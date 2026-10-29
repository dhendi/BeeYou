const fs = require('fs');
const path = require('path');

const journalPath = path.join(__dirname, '../src/components/icons/JournalStickers.tsx');
let journal = fs.readFileSync(journalPath, 'utf8');

// 1. Add to TRAIN_STICKER_SWAPS
const trainTarget = `  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/train_broom_dustpan.webp',`;
const trainAddition = [
  trainTarget,
  `  '/assets/stickers/weighted_blanket.webp': '/assets/stickers/train_weighted_blanket.webp',`,
  `  '/assets/stickers/calming_sensory_tent.webp': '/assets/stickers/train_calming_sensory_tent.webp',`,
  `  '/assets/stickers/sensory_chew_necklace.webp': '/assets/stickers/train_sensory_chew_necklace.webp',`,
  `  '/assets/stickers/sensory_squeeze_ball.webp': '/assets/stickers/train_sensory_squeeze_ball.webp',`,
].join('\r\n');

const trainIdx = journal.indexOf(trainTarget);
if (trainIdx !== -1) {
  journal = journal.substring(0, trainIdx) + trainAddition + journal.substring(trainIdx + trainTarget.length);
  console.log('Added Batch C to TRAIN_STICKER_SWAPS!');
} else {
  console.error('trainTarget not found');
}

// 2. Add to OCEAN_STICKER_SWAPS
const oceanTarget = `  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/ocean_broom_dustpan.webp',`;
const oceanAddition = [
  oceanTarget,
  `  '/assets/stickers/weighted_blanket.webp': '/assets/stickers/ocean_weighted_blanket.webp',`,
  `  '/assets/stickers/calming_sensory_tent.webp': '/assets/stickers/ocean_calming_sensory_tent.webp',`,
  `  '/assets/stickers/sensory_chew_necklace.webp': '/assets/stickers/ocean_sensory_chew_necklace.webp',`,
  `  '/assets/stickers/sensory_squeeze_ball.webp': '/assets/stickers/ocean_sensory_squeeze_ball.webp',`,
].join('\r\n');

const oceanIdx = journal.indexOf(oceanTarget);
if (oceanIdx !== -1) {
  journal = journal.substring(0, oceanIdx) + oceanAddition + journal.substring(oceanIdx + oceanTarget.length);
  console.log('Added Batch C to OCEAN_STICKER_SWAPS!');
} else {
  console.error('oceanTarget not found');
}

fs.writeFileSync(journalPath, journal, 'utf8');
console.log('Successfully saved JournalStickers.tsx');
