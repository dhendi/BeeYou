const fs = require('fs');
const path = require('path');

const ruPath = path.join(__dirname, '../public/locales/ru.json');
const elPath = path.join(__dirname, '../public/locales/el.json');

const ru = JSON.parse(fs.readFileSync(ruPath, 'utf8'));
const el = JSON.parse(fs.readFileSync(elPath, 'utf8'));

console.log('=== Russian (ru) Locale Audit ===');
const ruKeys = Object.keys(ru);
const elKeys = Object.keys(el);
console.log(`Total Keys: ${ruKeys.length} (Canonical: ${elKeys.length})`);

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
let emojiCount = 0;
let learnerCount = 0;
let pacemakerCount = 0;
let pieTimerCount = 0;

for (const [key, val] of Object.entries(ru)) {
  if (typeof val !== 'string') continue;

  if (emojiRegex.test(val)) {
    emojiCount++;
  }

  // Check for learner
  if (/\b(ученик\w*|обучаем\w*)\b/i.test(val) && !key.toLowerCase().includes('pupil') && !key.toLowerCase().includes('school')) {
    learnerCount++;
    console.warn(`[Learner detected] ${key} -> ${val}`);
  }

  // Check for pacemaker
  if (val.toLowerCase().includes('кардиостимулятор')) {
    pacemakerCount++;
    console.warn(`[Pacemaker detected] ${key} -> ${val}`);
  }

  // Check for pie timer
  if ((val.toLowerCase().includes('пирог') || val.toLowerCase().includes('пирожн')) && (key.toLowerCase().includes('timer') || key.toLowerCase().includes('clock') || key.toLowerCase().includes('countdown') || key.toLowerCase().includes('routine'))) {
    pieTimerCount++;
    console.warn(`[Pie timer detected] ${key} -> ${val}`);
  }
}

console.log(`\nAudit Findings:`);
console.log(`- Emoji count: ${emojiCount}`);
console.log(`- "Learner/Student" terms count: ${learnerCount}`);
console.log(`- Cardiac pacemaker count: ${pacemakerCount}`);
console.log(`- Bakery pie timer count: ${pieTimerCount}`);

if (emojiCount === 0 && learnerCount === 0 && pacemakerCount === 0 && pieTimerCount === 0 && ruKeys.length >= elKeys.length) {
  console.log('\nAll checks PASSED! Russian locale is 100% clean and compliant.');
} else {
  console.log('\nAction required to resolve flagged issues.');
}
