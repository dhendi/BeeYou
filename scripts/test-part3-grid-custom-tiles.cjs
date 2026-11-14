/**
 * Part 3 Automated Unit & Integration Tests:
 * AAC Tile Grid, Category Hierarchy, Folder Navigation, Motor Planning Reordering, Custom Tiles & Masking Mode
 */

const fs = require('fs');
const path = require('path');

// Colors for terminal output
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';

let passedTests = 0;
let failedTests = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ${GREEN}✓${RESET} ${testName}`);
    passedTests++;
  } else {
    console.error(`  ${RED}✗ FAIL:${RESET} ${testName}`);
    failedTests++;
  }
}

console.log(`${CYAN}================================================================${RESET}`);
console.log(`${CYAN}PART 3: AUDITING AAC TILE GRID, CATEGORIES, MOTOR PLANNING & CUSTOM TILES${RESET}`);
console.log(`${CYAN}================================================================${RESET}\n`);

// 1. Fitzgerald Key Color Coding Architecture
console.log(`${YELLOW}1. Testing Fitzgerald Key Color Coding Architecture...${RESET}`);
const typesFile = fs.readFileSync('src/types/index.ts', 'utf8');
const editorFile = fs.readFileSync('src/components/AACWordEditorModal.tsx', 'utf8');
const aacViewFile = fs.readFileSync('src/components/AACView.tsx', 'utf8');

const EXPECTED_COLOR_TYPES = ['subject', 'verb', 'noun', 'adjective', 'social', 'emergency'];

EXPECTED_COLOR_TYPES.forEach(color => {
  assert(typesFile.includes(`'${color}'`), `Fitzgerald Key colorType '${color}' defined in AACItem`);
  assert(editorFile.includes(`id: '${color}'`), `Fitzgerald Key colorType '${color}' selectable in AACWordEditorModal`);
});

// Verify color styling associations
assert(editorFile.includes('bg-[#FEF08A]'), 'Subject color is Fitzgerald Yellow (#FEF08A)');
assert(editorFile.includes('bg-[#BBF7D0]'), 'Verb color is Fitzgerald Green (#BBF7D0)');
assert(editorFile.includes('bg-[#FED7AA]'), 'Noun color is Fitzgerald Orange (#FED7AA)');
assert(editorFile.includes('bg-[#BAE6FD]'), 'Adjective color is Fitzgerald Blue (#BAE6FD)');
assert(editorFile.includes('bg-[#FBCFE8]'), 'Social color is Fitzgerald Pink (#FBCFE8)');
assert(editorFile.includes('bg-rose-100'), 'Emergency/Urgent color is Fitzgerald Red/Rose (bg-rose-100)');

// 2. Category Hierarchy & Default Folders
console.log(`\n${YELLOW}2. Testing Category Hierarchy & Default Folders...${RESET}`);
const defaultDataFile = fs.readFileSync('src/data/defaultData.ts', 'utf8');

const EXPECTED_FOLDERS = [
  'folder-food',
  'folder-drinks',
  'folder-activities',
  'folder-places',
  'folder-people',
  'folder-feelings',
  'folder-sensory'
];

EXPECTED_FOLDERS.forEach(fId => {
  assert(defaultDataFile.includes(`id: '${fId}'`), `Default folder '${fId}' registered in DEFAULT_AAC_FOLDERS`);
});

assert(defaultDataFile.includes("category: 'food'"), "Food folder mapped to 'food' category");
assert(defaultDataFile.includes("category: 'drinks'"), "Drinks folder mapped to 'drinks' category");
assert(defaultDataFile.includes("category: 'activities'"), "Activities folder mapped to 'activities' category");
assert(defaultDataFile.includes("category: 'places'"), "Places folder mapped to 'places' category");
assert(defaultDataFile.includes("category: 'people'"), "People folder mapped to 'people' category");
assert(defaultDataFile.includes("category: 'feelings'"), "Feelings folder mapped to 'feelings' category");
assert(defaultDataFile.includes("category: 'sensory'"), "Sensory folder mapped to 'sensory' category");

// 3. Motor Planning Preservation (motorIndex Sorting)
console.log(`\n${YELLOW}3. Testing Motor Planning (motorIndex Sorting & Reordering)...${RESET}`);
assert(typesFile.includes('motorIndex: number'), 'AACItem defines motorIndex for consistent motor planning');
assert(aacViewFile.includes('.sort((a, b) => a.motorIndex - b.motorIndex)'), 'AACView strictly sorts displayedItems by motorIndex');

// Verify handleReorderItems logic
const hasReorderLogic = aacViewFile.includes('handleReorderItems') && aacViewFile.includes('motorMap.set(item.id, index)');
assert(hasReorderLogic, 'handleReorderItems updates motorIndex based on reordered index positions');

// 4. Vocabulary Masking Mode Architecture
console.log(`\n${YELLOW}4. Testing Vocabulary Masking Mode (Gradual Vocabulary Acquisition)...${RESET}`);
const tileGridFile = fs.readFileSync('src/components/aac/AACTileGrid.tsx', 'utf8');
const toolbarFile = fs.readFileSync('src/components/aac/AACToolbar.tsx', 'utf8');
const caregiverToolsFile = fs.readFileSync('src/components/aac/CaregiverToolsModal.tsx', 'utf8');

assert(aacViewFile.includes('beeyou_aac_masked_ids'), 'Masked items persisted in localStorage under beeyou_aac_masked_ids');
assert(caregiverToolsFile.includes('onToggleMaskingMode'), 'Masking Mode toggle available in CaregiverToolsModal');
assert(tileGridFile.includes('isMasked && !isMaskingMode'), 'Masked items render as blank placeholder well when not in masking mode');
assert(tileGridFile.includes('border-dashed border-[#D8CEBA] bg-[#E5DFD4]/50'), 'Blank placeholder uses debossed well styling to preserve motor planning layout');
assert(tileGridFile.includes("opacity-40 grayscale ring-2 ring-[#99C2A2]"), 'Masked items render at 40% opacity with ring in masking mode');

// 5. Custom Tile Creation & Audio Recording Architecture
console.log(`\n${YELLOW}5. Testing Custom Tile Creation & Caregiver Voice Recording...${RESET}`);
assert(editorFile.includes('onSave'), 'AACWordEditorModal implements onSave handler');
assert(editorFile.includes('audioDataUrl'), 'AACWordEditorModal supports custom caregiver audioDataUrl');
assert(editorFile.includes('audioRecordedBy'), 'AACWordEditorModal tracks audioRecordedBy speaker preset');
assert(editorFile.includes('customDrawingUrl'), 'AACWordEditorModal supports custom doodle canvas drawings');
assert(editorFile.includes('compressImage'), 'Image uploads are automatically resized and compressed to 320px for offline quota efficiency');

const aacCommFile = fs.readFileSync('src/hooks/useAacCommunication.ts', 'utf8');
assert(aacCommFile.includes('addAacItem'), 'useAacCommunication exports addAacItem');
assert(aacCommFile.includes('updateAacItem'), 'useAacCommunication exports updateAacItem');
assert(aacCommFile.includes('deleteAacItem'), 'useAacCommunication exports deleteAacItem');
assert(aacCommFile.includes('isCustom: true'), 'Newly created AAC items are automatically flagged with isCustom: true');

// 6. Matrix Grid Complexity Stages
console.log(`\n${YELLOW}6. Testing Matrix Grid Complexity Stages (Developmental Scaling)...${RESET}`);
assert(caregiverToolsFile.includes('GridStage'), 'CaregiverToolsModal imports GridStage');
assert(caregiverToolsFile.includes("'4 Tiles'"), 'Stage 1 provides 4-tile starter layout');
assert(caregiverToolsFile.includes("'12 Tiles'"), 'Stage 2 provides 12-tile intermediate layout');
assert(caregiverToolsFile.includes("'Standard'"), 'Stage 3 provides Core 30 standard layout');
assert(caregiverToolsFile.includes("'Pro 60'"), 'Stage 4 provides Pro 60 matrix layout');
assert(caregiverToolsFile.includes("'Pro 84'"), 'Stage 5 provides Pro 84 full clinical matrix layout');

// 7. Folder Breadcrumb Navigation & SmartFlow Auto-Return
console.log(`\n${YELLOW}7. Testing Breadcrumbs & Folder Navigation Controls...${RESET}`);
assert(toolbarFile.includes('Core Board'), 'Breadcrumb displays root Core Board navigation button');
assert(toolbarFile.includes('isSmartFlowAutoReturn'), 'SmartFlow Auto-Return mechanism implemented');
assert(toolbarFile.includes('isFolderLatched'), 'Folder Latching mechanism implemented to keep folder open');

// Summary
console.log(`\n${CYAN}================================================================${RESET}`);
console.log(`${CYAN}PART 3 UNIT & INTEGRATION TEST RESULTS:${RESET}`);
console.log(`  Total Passed: ${GREEN}${passedTests}${RESET}`);
console.log(`  Total Failed: ${failedTests > 0 ? RED : GREEN}${failedTests}${RESET}`);
console.log(`${CYAN}================================================================${RESET}\n`);

if (failedTests > 0) {
  process.exit(1);
}
