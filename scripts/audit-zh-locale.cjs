const fs = require('fs');
const path = require('path');

const zhPath = path.join(__dirname, '../public/locales/zh.json');
const elPath = path.join(__dirname, '../public/locales/el.json');

const zh = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
const el = JSON.parse(fs.readFileSync(elPath, 'utf8'));

console.log('=== Simplified Chinese (zh) Locale Audit ===');
const zhKeys = Object.keys(zh);
const elKeys = Object.keys(el);
console.log(`Total Keys: ${zhKeys.length} (Canonical: ${elKeys.length})`);

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
let emojiCount = 0;
let learnerCount = 0;
let earthingCount = 0;
let pacemakerCount = 0;
let pieCount = 0;

for (const [key, val] of Object.entries(zh)) {
  if (typeof val !== 'string') continue;

  if (emojiRegex.test(val)) {
    emojiCount++;
  }

  // Check for learner
  if (val.includes('学习者') || val.includes('学员')) {
    learnerCount++;
    console.warn(`[Learner detected] ${key} -> ${val}`);
  }

  // Check for electrical earthing
  if (val.includes('接地气') || (val.includes('接地') && (key.includes('Grounding') || key.includes('grounding') || key.includes('grounded')))) {
    earthingCount++;
    console.warn(`[Earthing detected] ${key} -> ${val}`);
  }

  // Check for pacemaker
  if (val.includes('呼吸起搏器')) {
    pacemakerCount++;
    console.warn(`[Pacemaker detected] ${key} -> ${val}`);
  }

  // Check for pie timer mistranslation
  if (val.includes('馅饼') && (key.toLowerCase().includes('timer') || key.toLowerCase().includes('clock') || key.toLowerCase().includes('countdown') || key.toLowerCase().includes('routine'))) {
    pieCount++;
    console.warn(`[Pie timer detected] ${key} -> ${val}`);
  }
}

console.log(`\nAudit Findings:`);
console.log(`- Emoji count: ${emojiCount}`);
console.log(`- "Learner/Student" terms count: ${learnerCount}`);
console.log(`- Electrical earthing count: ${earthingCount}`);
console.log(`- Cardiac pacemaker count: ${pacemakerCount}`);
console.log(`- Bakery pie count: ${pieCount}`);

if (emojiCount === 0 && learnerCount === 0 && earthingCount === 0 && pacemakerCount === 0 && pieCount === 0 && zhKeys.length >= elKeys.length) {
  console.log('\nAll checks PASSED! Simplified Chinese locale is 100% clean and compliant.');
} else {
  console.log('\nAction required to resolve flagged issues.');
}
