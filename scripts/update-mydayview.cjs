const fs = require('fs');

const path = 'src/components/MyDayView.tsx';
let c = fs.readFileSync(path, 'utf8');

if (!c.includes('import { t, getLanguage }')) {
  c = c.replace("import { t } from '../services/translator';", "import { t, getLanguage } from '../services/translator';");
}

const targetBlock = `    const isWeekdays =
      assignedDays.length === 5 && [1, 2, 3, 4, 5].every((d) => assignedDays.includes(d));
    if (isWeekdays) return 'Mon - Fri';

    const isWeekends =
      assignedDays.length === 2 && [0, 6].every((d) => assignedDays.includes(d));
    if (isWeekends) return 'Weekends';

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return assignedDays.map((d) => dayNames[d]).join(', ');`;

const replacementBlock = `    const isWeekdays =
      assignedDays.length === 5 && [1, 2, 3, 4, 5].every((d) => assignedDays.includes(d));
    if (isWeekdays) return t('Mon - Fri');

    const isWeekends =
      assignedDays.length === 2 && [0, 6].every((d) => assignedDays.includes(d));
    if (isWeekends) return t('Weekends');

    const activeLang = (getLanguage() || 'en').replace('_', '-');
    const dayNames = [0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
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
    return assignedDays.map((d) => dayNames[d]).join(', ');`;

const normC = c.replace(/\r\n/g, '\n');
const normTarget = targetBlock.replace(/\r\n/g, '\n');

if (normC.includes(normTarget)) {
  const updatedNorm = normC.replace(normTarget, replacementBlock.replace(/\r\n/g, '\n'));
  fs.writeFileSync(path, updatedNorm, 'utf8');
  console.log('Successfully updated MyDayView.tsx');
} else {
  console.log('Target block not found in MyDayView.tsx');
}
