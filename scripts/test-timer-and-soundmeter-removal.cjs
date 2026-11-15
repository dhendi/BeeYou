/**
 * Test Suite: Timer Visibility, Caregiver PIN Protection & Sound Level Meter Removal
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';

let passed = 0;
let failed = 0;

function it(desc, fn) {
  try {
    fn();
    console.log(`  ${GREEN}✓${RESET} ${desc}`);
    passed++;
  } catch (err) {
    console.error(`  ${RED}✗${RESET} ${desc}`);
    console.error(`    ${RED}${err.message}${RESET}`);
    failed++;
  }
}

console.log(`${CYAN}================================================================${RESET}`);
console.log(`${CYAN}TEST SUITE: TIMER VISIBILITY, PIN LOCK & SOUND METER REMOVAL${RESET}`);
console.log(`${CYAN}================================================================${RESET}\n`);

// 1. SOUND LEVEL METER REMOVAL TESTS
console.log(`${CYAN}1. SENSORY SOUND LEVEL METER 100% PURGE${RESET}`);

it('SensoryNoiseMeterModal.tsx file must NOT exist', () => {
  const modalPath = path.join(__dirname, '..', 'src', 'components', 'SensoryNoiseMeterModal.tsx');
  assert.strictEqual(fs.existsSync(modalPath), false, 'SensoryNoiseMeterModal.tsx should be deleted');
});

it('ChildApp.tsx must not reference SensoryNoiseMeterModal or showNoiseMeterModal', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'ChildApp.tsx'), 'utf8');
  assert.strictEqual(content.includes('SensoryNoiseMeterModal'), false, 'ChildApp must not import SensoryNoiseMeterModal');
  assert.strictEqual(content.includes('showNoiseMeterModal'), false, 'ChildApp must not reference showNoiseMeterModal');
});

it('ToolkitCustomizerModal.tsx must not include noise-meter in types or card presets', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'ToolkitCustomizerModal.tsx'), 'utf8');
  assert.strictEqual(content.includes("'noise-meter'"), false, 'ToolkitCustomizerModal must not include noise-meter');
});

it('ToolsView.tsx must not include noise-meter in tool definitions or useApp', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'ToolsView.tsx'), 'utf8');
  assert.strictEqual(content.includes("'noise-meter':"), false, 'ToolsView must not define noise-meter tool card');
  assert.strictEqual(content.includes('setShowNoiseMeterModal'), false, 'ToolsView must not call setShowNoiseMeterModal');
});

it('AppContext and appContextTypes must not include showNoiseMeterModal', () => {
  const typesContent = fs.readFileSync(path.join(__dirname, '..', 'src', 'context', 'appContextTypes.ts'), 'utf8');
  const ctxContent = fs.readFileSync(path.join(__dirname, '..', 'src', 'context', 'AppContext.tsx'), 'utf8');
  assert.strictEqual(typesContent.includes('showNoiseMeterModal'), false, 'appContextTypes must not have showNoiseMeterModal');
  assert.strictEqual(ctxContent.includes('showNoiseMeterModal'), false, 'AppContext must not have showNoiseMeterModal');
});

// 2. TIMER VISIBILITY & DEFAULT TOOLKIT TESTS
console.log(`\n${CYAN}2. TIMER VISIBILITY & DEFAULT TOOLKIT CONFIGURATION${RESET}`);

it('DEFAULT_TOOLKIT_CARDS must have pie-timer enabled by default', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'ToolkitCustomizerModal.tsx'), 'utf8');
  assert(content.includes("{ id: 'pie-timer', enabled: true }"), 'pie-timer must be enabled: true in DEFAULT_TOOLKIT_CARDS');
});

it('ToolsView.tsx must initialize with DEFAULT_TOOLKIT_CARDS so timer is clearly seen', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'ToolsView.tsx'), 'utf8');
  assert(content.includes('return DEFAULT_TOOLKIT_CARDS;'), 'ToolsView must return DEFAULT_TOOLKIT_CARDS when not customized');
  assert(content.includes("id: 'pie-timer'"), 'ToolsView must define pie-timer tool');
  assert(content.includes("setShowPieTimerModal(true)"), 'ToolsView must launch Pie Timer on click');
});

// 3. PIE TIMER CAREGIVER PIN PROTECTION TESTS
console.log(`\n${CYAN}3. PIE TIMER CAREGIVER PIN LOCK (TEEN & CHILD PROFILES)${RESET}`);

it('PieTimerModal.tsx must check isAdultUser and protect duration edit with CaregiverLockShield', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'PieTimerModal.tsx'), 'utf8');
  assert(content.includes('isAdultUser'), 'PieTimerModal must import and call isAdultUser');
  assert(content.includes('CaregiverLockShield'), 'PieTimerModal must import and use CaregiverLockShield');
  assert(content.includes('isCaregiverUnlocked'), 'PieTimerModal must maintain isCaregiverUnlocked state');
  assert(content.includes('PIN to Edit'), 'PieTimerModal must show PIN to Edit button for child/teen');
});

it('PieTimerModal.tsx must guard Stepper (+/-) and Presets behind CaregiverLockShield when locked', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'PieTimerModal.tsx'), 'utf8');
  assert(content.includes('!isAdult && !isCaregiverUnlocked'), 'PieTimerModal must check !isAdult && !isCaregiverUnlocked');
  assert(content.includes('Select Preset Timer Duration'), 'Presets must be shielded when locked');
});

// 4. FIDGETS & TOOLS TIMERS TESTS
console.log(`\n${CYAN}4. TIMERS IN FIDGETS & SENSORY TOOLS${RESET}`);

it('DigitalFidgetModal.tsx must include useStimTimeLimit, countdown badge and CaregiverStimLimitPicker', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'DigitalFidgetModal.tsx'), 'utf8');
  assert(content.includes('useStimTimeLimit'), 'DigitalFidgetModal must use useStimTimeLimit');
  assert(content.includes('StimCountdownBadge'), 'DigitalFidgetModal must render StimCountdownBadge');
  assert(content.includes('CaregiverStimLimitPicker'), 'DigitalFidgetModal must render CaregiverStimLimitPicker');
  assert(content.includes('StimBreakFinishedOverlay'), 'DigitalFidgetModal must render StimBreakFinishedOverlay');
});

it('CalmPaintModal.tsx must include useStimTimeLimit, countdown badge and CaregiverStimLimitPicker', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'CalmPaintModal.tsx'), 'utf8');
  assert(content.includes('useStimTimeLimit'), 'CalmPaintModal must use useStimTimeLimit');
  assert(content.includes('StimCountdownBadge'), 'CalmPaintModal must render StimCountdownBadge');
  assert(content.includes('CaregiverStimLimitPicker'), 'CalmPaintModal must render CaregiverStimLimitPicker');
  assert(content.includes('StimBreakFinishedOverlay'), 'CalmPaintModal must render StimBreakFinishedOverlay');
});

it('SensoryFluidSandboxModal.tsx must have visible timer button and CaregiverStimLimitPicker', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'SensoryFluidSandboxModal.tsx'), 'utf8');
  assert(content.includes('CaregiverStimLimitPicker'), 'SensoryFluidSandboxModal must render CaregiverStimLimitPicker');
  assert(content.includes('StimCountdownBadge'), 'SensoryFluidSandboxModal must render StimCountdownBadge');
  assert(content.includes('StimBreakFinishedOverlay'), 'SensoryFluidSandboxModal must render StimBreakFinishedOverlay');
});

it('TiltSandModal.tsx must have visible timer button in top HUD and CaregiverStimLimitPicker', () => {
  const content = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'TiltSandModal.tsx'), 'utf8');
  assert(content.includes('CaregiverStimLimitPicker'), 'TiltSandModal must render CaregiverStimLimitPicker');
  assert(content.includes('StimCountdownBadge'), 'TiltSandModal must render StimCountdownBadge');
  assert(content.includes('StimBreakFinishedOverlay'), 'TiltSandModal must render StimBreakFinishedOverlay');
  assert(content.includes('tiltsand-timer-btn'), 'TiltSandModal must have top HUD timer button');
});

console.log(`\n${CYAN}================================================================${RESET}`);
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log(`${CYAN}================================================================${RESET}\n`);

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
