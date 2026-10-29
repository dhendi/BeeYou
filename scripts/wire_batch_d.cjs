const fs = require('fs');
const path = require('path');

const journalPath = path.join(__dirname, '../src/components/icons/JournalStickers.tsx');
let journal = fs.readFileSync(journalPath, 'utf8');

// 1. Add to FAIRYTALE_STICKER_SWAPS
const fairytaleTarget = `  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/fairytale_broom_dustpan.webp',`;
const fairytaleAddition = [
  fairytaleTarget,
  `  '/assets/stickers/weighted_blanket.webp': '/assets/stickers/fairytale_weighted_blanket.webp',`,
  `  '/assets/stickers/calming_sensory_tent.webp': '/assets/stickers/fairytale_calming_sensory_tent.webp',`,
  `  '/assets/stickers/sensory_chew_necklace.webp': '/assets/stickers/fairytale_sensory_chew_necklace.webp',`,
  `  '/assets/stickers/sensory_squeeze_ball.webp': '/assets/stickers/fairytale_sensory_squeeze_ball.webp',`,
].join('\r\n');

const fairytaleIdx = journal.indexOf(fairytaleTarget);
if (fairytaleIdx !== -1) {
  journal = journal.substring(0, fairytaleIdx) + fairytaleAddition + journal.substring(fairytaleIdx + fairytaleTarget.length);
  console.log('Added Batch D to FAIRYTALE_STICKER_SWAPS!');
} else {
  console.error('fairytaleTarget not found');
}

// 2. Add to RACING_STICKER_SWAPS
const racingTarget = `  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/racing_broom_dustpan.webp',`;
const racingAddition = [
  racingTarget,
  `  '/assets/stickers/weighted_blanket.webp': '/assets/stickers/racing_weighted_blanket.webp',`,
  `  '/assets/stickers/calming_sensory_tent.webp': '/assets/stickers/racing_calming_sensory_tent.webp',`,
  `  '/assets/stickers/sensory_chew_necklace.webp': '/assets/stickers/racing_sensory_chew_necklace.webp',`,
  `  '/assets/stickers/sensory_squeeze_ball.webp': '/assets/stickers/racing_sensory_squeeze_ball.webp',`,
].join('\r\n');

const racingIdx = journal.indexOf(racingTarget);
if (racingIdx !== -1) {
  journal = journal.substring(0, racingIdx) + racingAddition + journal.substring(racingIdx + racingTarget.length);
  console.log('Added Batch D to RACING_STICKER_SWAPS!');
} else {
  console.error('racingTarget not found');
}

fs.writeFileSync(journalPath, journal, 'utf8');
console.log('Successfully saved JournalStickers.tsx');
