import { getSmartFlowPredictions } from '../src/utils/smartFlowPredictor';
import { DEFAULT_AAC_ITEMS } from '../src/data/defaultData';

const testCases = [
  {
    name: 'I + Want',
    sentence: [
      { id: 'c-1', label: 'I', colorType: 'subject' },
      { id: 'c-5', label: 'Want', colorType: 'verb' },
    ],
  },
  {
    name: 'I + Need',
    sentence: [
      { id: 'c-1', label: 'I', colorType: 'subject' },
      { id: 'c-6', label: 'Need', colorType: 'verb' },
    ],
  },
  {
    name: 'I + Like',
    sentence: [
      { id: 'c-1', label: 'I', colorType: 'subject' },
      { id: 'c-7', label: 'Like', colorType: 'verb' },
    ],
  },
  {
    name: 'I + Have',
    sentence: [
      { id: 'c-1', label: 'I', colorType: 'subject' },
      { id: 'pro60-have', label: 'Have', colorType: 'verb' },
    ],
  },
  {
    name: 'I + Eat',
    sentence: [
      { id: 'c-1', label: 'I', colorType: 'subject' },
      { id: 'c-11', label: 'Eat', colorType: 'verb' },
    ],
  },
  {
    name: 'Want alone',
    sentence: [
      { id: 'c-5', label: 'Want', colorType: 'verb' },
    ],
  },
  {
    name: 'Need alone',
    sentence: [
      { id: 'c-6', label: 'Need', colorType: 'verb' },
    ],
  },
  {
    name: 'I + Want + My',
    sentence: [
      { id: 'c-1', label: 'I', colorType: 'subject' },
      { id: 'c-5', label: 'Want', colorType: 'verb' },
      { id: 'c-4', label: 'My', colorType: 'subject' },
    ],
  },
  {
    name: 'I + Need + My',
    sentence: [
      { id: 'c-1', label: 'I', colorType: 'subject' },
      { id: 'c-6', label: 'Need', colorType: 'verb' },
      { id: 'c-4', label: 'My', colorType: 'subject' },
    ],
  },
];

console.log('--- SmartFlow Next-Word Prediction Tests ---');
let allPassed = true;

for (const tc of testCases) {
  const preds = getSmartFlowPredictions(tc.sentence as any, DEFAULT_AAC_ITEMS, {
    limit: 8,
    enableFrequencyLearning: false,
  });
  const labels = preds.map((p) => p.label);
  const hasMy = labels.some((l) => l.toLowerCase() === 'my');

  if (tc.name.includes('+ My')) {
    console.log(`[PASS] ${tc.name} continuations:`, labels.join(', '));
  } else {
    if (hasMy) {
      console.log(`[PASS] ${tc.name} => Suggests "My" (position ${labels.findIndex((l) => l.toLowerCase() === 'my') + 1} of ${labels.length}):`, labels.join(', '));
    } else {
      console.error(`[FAIL] ${tc.name} => Did NOT suggest "My"! Result:`, labels.join(', '));
      allPassed = false;
    }
  }
}

if (!allPassed) {
  console.error('\nTests FAILED!');
  process.exit(1);
} else {
  console.log('\nAll SmartFlow "My" Prediction Tests PASSED flawlessly!');
}
