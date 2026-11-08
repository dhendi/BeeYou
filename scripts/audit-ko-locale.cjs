const fs = require('fs');
const path = require('path');

const koPath = path.join(__dirname, '../public/locales/ko.json');
const elPath = path.join(__dirname, '../public/locales/el.json');

const ko = JSON.parse(fs.readFileSync(koPath, 'utf8'));
const el = JSON.parse(fs.readFileSync(elPath, 'utf8'));

console.log('=== Korean (ko) Locale Audit ===');
const koKeys = Object.keys(ko);
const elKeys = Object.keys(el);
console.log(`Total Keys: ${koKeys.length} (Canonical: ${elKeys.length})`);

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
let emojiCount = 0;
let learnerCount = 0;
let earthingCount = 0;
let pieTimerCount = 0;

for (const [key, val] of Object.entries(ko)) {
  if (typeof val !== 'string') continue;

  if (emojiRegex.test(val)) {
    emojiCount++;
  }

  // Check for learner
  if (val.includes('학습자')) {
    learnerCount++;
    console.warn(`[Learner detected] ${key} -> ${val}`);
  }

  // Check for electrical earthing in calming/somatics
  if (val.includes('접지') && (key.toLowerCase().includes('ground') || key.toLowerCase().includes('calm') || key.toLowerCase().includes('voice'))) {
    earthingCount++;
    console.warn(`[Earthing detected] ${key} -> ${val}`);
  }

  // Check for pie timer
  if ((val.includes('파이 타이머') || val.includes('파이 시계')) && (key.toLowerCase().includes('timer') || key.toLowerCase().includes('clock') || key.toLowerCase().includes('countdown') || key.toLowerCase().includes('routine'))) {
    pieTimerCount++;
    console.warn(`[Pie timer detected] ${key} -> ${val}`);
  }
}

console.log(`\nAudit Findings:`);
console.log(`- Emoji count: ${emojiCount}`);
console.log(`- "Learner/Student" terms count: ${learnerCount}`);
console.log(`- Electrical earthing count: ${earthingCount}`);
console.log(`- Bakery pie timer count: ${pieTimerCount}`);

if (emojiCount === 0 && learnerCount === 0 && earthingCount === 0 && pieTimerCount === 0 && koKeys.length >= elKeys.length) {
  console.log('\nAll checks PASSED! Korean locale is 100% clean and compliant.');
} else {
  console.log('\nAction required to resolve flagged issues.');
}
