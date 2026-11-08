const fs = require('fs');
const path = require('path');

const viPath = path.join(__dirname, '../public/locales/vi.json');
const vi = JSON.parse(fs.readFileSync(viPath, 'utf8'));

console.log('====================================================');
console.log('VIETNAMESE (vi) LOCALIZATION AUDIT');
console.log('====================================================');

// 1. Emoji check
const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
const emojiViolations = [];
for (const [k, v] of Object.entries(vi)) {
  if (typeof v === 'string' && emojiRegex.test(v)) {
    emojiViolations.push({ key: k, value: v });
  }
}
console.log(`1. Emoji Violations: ${emojiViolations.length}`);
if (emojiViolations.length > 0) {
  console.log('Sample emoji violations:', emojiViolations.slice(0, 5));
}

// 2. Learner term check (Strict Mandate: No học sinh / người học / học viên)
const learnerViolations = [];
for (const [k, v] of Object.entries(vi)) {
  if (typeof v === 'string' && (v.includes('học sinh') || v.includes('người học') || v.includes('học viên'))) {
    // Check if it's legitimate (like school student in a story context vs app profile)
    learnerViolations.push({ key: k, value: v });
  }
}
console.log(`2. Learner Term Violations: ${learnerViolations.length}`);
if (learnerViolations.length > 0) {
  console.log('Sample learner violations:', learnerViolations.slice(0, 10));
}

// 3. Electrical grounding check
const groundingViolations = [];
for (const [k, v] of Object.entries(vi)) {
  if (typeof v === 'string' && (v.includes('nối đất') || v.includes('dây tiếp địa'))) {
    groundingViolations.push({ key: k, value: v });
  }
}
console.log(`3. Electrical Grounding Violations: ${groundingViolations.length}`);
if (groundingViolations.length > 0) {
  console.log('Sample grounding violations:', groundingViolations);
}

// 4. Bakery Pie Clock check
const pieViolations = [];
for (const [k, v] of Object.entries(vi)) {
  if (typeof v === 'string' && (v.includes('đồng hồ bánh') || v.includes('đồng hồ hình bánh'))) {
    pieViolations.push({ key: k, value: v });
  }
}
console.log(`4. Bakery Pie Clock Violations: ${pieViolations.length}`);
if (pieViolations.length > 0) {
  console.log('Sample pie violations:', pieViolations);
}

// 5. AAC Core & Quick Actions
const criticalKeys = ['Plans', 'Timer', 'Focus', 'Print', 'Widgets', 'Customize', 'Theme', 'Alerts', 'I', 'You', 'We', 'Want', 'Like', 'Need', 'Help', 'Stop', 'Go', 'NEXT', 'Person', 'Verb', 'Noun', 'Descriptor', 'Social', 'Alert', 'Word'];
console.log('\n5. Critical Keys Check:');
criticalKeys.forEach(k => {
  console.log(`  ${k} => ${vi[k]}`);
});

console.log(`\nTotal Keys in vi.json: ${Object.keys(vi).length}`);
console.log('====================================================');
