const fs = require('fs');

const ja = JSON.parse(fs.readFileSync('public/locales/ja.json', 'utf8'));

console.log('--- Japanese (ja) Locale Audit ---');
console.log(`Total Keys: ${Object.keys(ja).length}`);

let emojiCount = 0;
let learnerCount = 0;
let groundingIssueCount = 0;
let pieIssueCount = 0;
let boxBreathingIssueCount = 0;
let orderIssueCount = 0;

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

for (const [key, value] of Object.entries(ja)) {
  if (typeof value !== 'string') continue;

  if (emojiRegex.test(value)) {
    emojiCount++;
  }

  if (value.includes('学習者') || value.includes('生徒')) {
    learnerCount++;
    console.log(`[Learner Match] ${key} -> ${value}`);
  }

  if ((key.includes('Grounding') || key.includes('grounding')) && (value.includes('接地') || value.includes('アース'))) {
    groundingIssueCount++;
    console.log(`[Grounding Issue] ${key} -> ${value}`);
  }

  if ((key.includes('Pie') || key.includes('Timer')) && (value.includes('パイ時計') || value.includes('ケーキ'))) {
    pieIssueCount++;
    console.log(`[Pie/Cake Issue] ${key} -> ${value}`);
  }

  if (key.includes('Box Breathing') && value.includes('箱')) {
    boxBreathingIssueCount++;
    console.log(`[Box Breathing Issue] ${key} -> ${value}`);
  }

  if ((key.includes('Reorder') || key.includes('Order')) && value.includes('注文')) {
    orderIssueCount++;
    console.log(`[Order/Reorder Issue] ${key} -> ${value}`);
  }
}

console.log(`\nEmoji Count: ${emojiCount}`);
console.log(`Learner/Pupil Count: ${learnerCount}`);
console.log(`Grounding Electrical Issue Count: ${groundingIssueCount}`);
console.log(`Pie/Cake Timer Issue Count: ${pieIssueCount}`);
console.log(`Box Breathing Issue Count: ${boxBreathingIssueCount}`);
console.log(`Order/Reorder Commercial Purchase Count: ${orderIssueCount}`);
