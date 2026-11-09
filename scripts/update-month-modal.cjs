const fs = require('fs');

const path = 'src/components/RoutineMonthCalendarModal.tsx';
let c = fs.readFileSync(path, 'utf8');

if (!c.includes('import { t, getLanguage }')) {
  c = c.replace("import { t } from '../services/translator';", "import { t, getLanguage } from '../services/translator';");
}

const targetBlock = `  // Month and Day names
  const dayNamesShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];`;

const replacementBlock = `  // Month and Day names localized dynamically
  const activeLang = (getLanguage() || 'en').replace('_', '-');
  const dayNamesShort = [0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
    const sampleDate = new Date(2026, 10, 1 + dayIdx);
    try {
      return new Intl.DateTimeFormat(activeLang, { weekday: 'short' })
        .format(sampleDate)
        .replace('.', '')
        .toUpperCase();
    } catch {
      return ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][dayIdx];
    }
  });

  const getMonthName = (monthIdx: number, year: number) => {
    try {
      return new Intl.DateTimeFormat(activeLang, { month: 'long' }).format(new Date(year, monthIdx, 1));
    } catch {
      const monthNamesFallback = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      return monthNamesFallback[monthIdx];
    }
  };

  const monthList = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => ({
    idx,
    name: getMonthName(idx, viewYear),
  }));`;

// Normalize line breaks for matching
const normC = c.replace(/\r\n/g, '\n');
const normTarget = targetBlock.replace(/\r\n/g, '\n');

if (normC.includes(normTarget)) {
  const updatedNorm = normC.replace(normTarget, replacementBlock.replace(/\r\n/g, '\n'));
  const finalUpdated = updatedNorm.replace(
    /\{monthNames\.map\(\(name, idx\) => \([\s\S]*?\}\)\)/,
    `{monthList.map((m) => (
                <option key={m.idx} value={m.idx}>
                  {m.name}
                </option>
              ))}`
  );
  fs.writeFileSync(path, finalUpdated, 'utf8');
  console.log('Successfully updated RoutineMonthCalendarModal.tsx');
} else {
  console.log('Target block not found in RoutineMonthCalendarModal.tsx');
}
