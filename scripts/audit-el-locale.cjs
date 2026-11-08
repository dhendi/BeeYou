const fs = require('fs');

const el = JSON.parse(fs.readFileSync('public/locales/el.json', 'utf8'));

console.log('--- Greek (el) Locale Audit ---');
console.log(`Total Keys: ${Object.keys(el).length}`);

let emojiCount = 0;
let learnerCount = 0;
let groundingIssueCount = 0;
let pieIssueCount = 0;
let boxBreathingIssueCount = 0;
let orderIssueCount = 0;

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

for (const [key, value] of Object.entries(el)) {
  if (typeof value !== 'string') continue;

  if (emojiRegex.test(value)) {
    emojiCount++;
  }

  if (value.toLowerCase().includes('μαθητής') || value.toLowerCase().includes('εκπαιδευόμενος')) {
    learnerCount++;
    console.log(`[Learner Match] ${key} -> ${value}`);
  }

  if ((key.includes('Grounding') || key.includes('grounding')) && value.includes('ηλεκτρική')) {
    groundingIssueCount++;
    console.log(`[Grounding Issue] ${key} -> ${value}`);
  }

  if ((key.includes('Pie') || key.includes('Timer')) && value.includes('πίτα')) {
    pieIssueCount++;
    console.log(`[Pie Issue] ${key} -> ${value}`);
  }

  if (key.includes('Box Breathing') && value.includes('κουτί')) {
    boxBreathingIssueCount++;
    console.log(`[Box Breathing Issue] ${key} -> ${value}`);
  }

  if ((key.includes('Reorder') || key.includes('Order')) && value.toLowerCase().includes('παραγγελία')) {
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
