const fs = require('fs');
const path = require('path');

const journalPath = path.join(__dirname, '../src/components/icons/JournalStickers.tsx');
let journal = fs.readFileSync(journalPath, 'utf8');

// 1. Add to FROG_STICKER_SWAPS
const frogTarget = `  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/frog_broom_dustpan.webp',`;
const frogAddition = [
  frogTarget,
  `  '/assets/stickers/weighted_blanket.webp': '/assets/stickers/frog_weighted_blanket.webp',`,
  `  '/assets/stickers/calming_sensory_tent.webp': '/assets/stickers/frog_calming_sensory_tent.webp',`,
  `  '/assets/stickers/sensory_chew_necklace.webp': '/assets/stickers/frog_sensory_chew_necklace.webp',`,
  `  '/assets/stickers/sensory_squeeze_ball.webp': '/assets/stickers/frog_sensory_squeeze_ball.webp',`,
].join('\r\n');

const frogIdx = journal.indexOf(frogTarget);
if (frogIdx !== -1) {
  journal = journal.substring(0, frogIdx) + frogAddition + journal.substring(frogIdx + frogTarget.length);
  console.log('Added Batch B to FROG_STICKER_SWAPS!');
} else {
  console.error('frogTarget not found');
}

// 2. Add to SPACE_STICKER_SWAPS
const spaceTarget = `  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/space_broom_dustpan.webp',`;
const spaceAddition = [
  spaceTarget,
  `  '/assets/stickers/weighted_blanket.webp': '/assets/stickers/space_weighted_blanket.webp',`,
  `  '/assets/stickers/calming_sensory_tent.webp': '/assets/stickers/space_calming_sensory_tent.webp',`,
  `  '/assets/stickers/sensory_chew_necklace.webp': '/assets/stickers/space_sensory_chew_necklace.webp',`,
  `  '/assets/stickers/sensory_squeeze_ball.webp': '/assets/stickers/space_sensory_squeeze_ball.webp',`,
].join('\r\n');

const spaceIdx = journal.indexOf(spaceTarget);
if (spaceIdx !== -1) {
  journal = journal.substring(0, spaceIdx) + spaceAddition + journal.substring(spaceIdx + spaceTarget.length);
  console.log('Added Batch B to SPACE_STICKER_SWAPS!');
} else {
  console.error('spaceTarget not found');
}

fs.writeFileSync(journalPath, journal, 'utf8');
console.log('Successfully saved JournalStickers.tsx');
