const fs = require('fs');
const path = require('path');

function updateFile(relPath, fn) {
  const fullPath = path.join(__dirname, '..', relPath);
  let content = fs.readFileSync(fullPath, 'utf8');
  content = fn(content);
  fs.writeFileSync(fullPath, content, 'utf8');
  console.log(`Updated ${relPath}`);
}

// 1. MoodJournalModal.tsx
updateFile('src/components/MoodJournalModal.tsx', (c) => {
  return c.replace(
    /\{\/\* Header \*\/\}\r?\n\s+<div className=\{`p-4 sm:p-5 text-white flex items-center justify-between shrink-0 \$\{/g,
    `{/* Header */}\n        <div className={\`p-4 pt-2.5 sm:p-5 text-white flex flex-col shrink-0 \${`
  ).replace(
    /<div className="flex items-center gap-3">\r?\n\s+<div className="w-11 h-11 rounded-2xl bg-white\/20 flex items-center justify-center text-2xl shadow-inner backdrop-blur-xs p-1">/g,
    `{/* Mobile Sheet Grab Handle */}\n          <div className="w-10 h-1.5 rounded-full bg-white/40 mx-auto mb-2 sm:hidden shrink-0" aria-hidden="true" />\n\n          <div className="flex items-center justify-between w-full">\n            <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">\n              <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center text-2xl shadow-inner backdrop-blur-xs p-1 shrink-0">`
  ).replace(
    /<h2 className="text-lg sm:text-xl font-black tracking-tight leading-tight">/g,
    `<h2 className="text-base sm:text-xl font-black tracking-tight leading-tight truncate mt-0.5">`
  ).replace(
    /(<button\r?\n\s+type="button"\r?\n\s+onClick=\{\(\) => \{\r?\n\s+setShowMoodJournalModal\(false\);[\s\S]*?className="w-9 h-9 rounded-full bg-white\/20 hover:bg-white\/30 text-white flex items-center justify-center cursor-pointer transition-all active:scale-95)(")/g,
    `$1 shrink-0"`
  ).replace(
    /(<\/button>\r?\n\s+<\/div>\r?\n\s+)(\{\/\* Tab Selector \*\/})/g,
    `</button>\n          </div>\n        </div>\n\n        $2`
  );
});

// 2. DailyRecollectionModal.tsx
updateFile('src/components/DailyRecollectionModal.tsx', (c) => {
  return c.replace(
    /<div className="shrink-0 p-4 sm:p-5 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 dark:from-slate-800 dark:to-slate-850 border-b-2 border-amber-200 flex items-center justify-between">/g,
    `<div className="shrink-0 p-4 pt-2.5 sm:p-5 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 dark:from-slate-800 dark:to-slate-850 border-b-2 border-amber-200 flex flex-col">\n          {/* Mobile Sheet Grab Handle */}\n          <div className="w-10 h-1.5 rounded-full bg-amber-400/70 dark:bg-slate-600 mx-auto mb-2 sm:hidden shrink-0" aria-hidden="true" />\n\n          <div className="flex items-center justify-between w-full">`
  ).replace(
    /<div className="flex items-center gap-3">\r?\n\s+<div>\r?\n\s+<div className="flex items-center gap-2">\r?\n\s+<span className="text-xs font-bold text-amber-800 bg-amber-200\/90 px-2.5 py-0.5 rounded-full">/g,
    `<div className="flex items-center gap-3 min-w-0 flex-1 pr-2">\n            <div className="min-w-0 flex-1">\n              <div className="flex items-center gap-2 flex-wrap">\n                <span className="text-xs font-bold text-amber-800 bg-amber-200/90 px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">`
  ).replace(
    /<h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">/g,
    `<h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white mt-0.5 truncate">`
  ).replace(
    /(<\/div>\r?\n\s+<\/div>\r?\n\s+)(\{\/\* SCROLLABLE FORM BODY \*\/})/g,
    `</div>\n          </div>\n        </div>\n\n        $2`
  );
});

// 3. CycleTrackerModal.tsx
updateFile('src/components/CycleTrackerModal.tsx', (c) => {
  return c.replace(
    /<div className="bg-gradient-to-r from-rose-600 via-pink-600 to-purple-700 p-4 sm:p-5 text-white flex items-center justify-between shrink-0">/g,
    `<div className="bg-gradient-to-r from-rose-600 via-pink-600 to-purple-700 p-4 pt-2.5 sm:p-5 text-white flex flex-col shrink-0">\n          {/* Mobile Sheet Grab Handle */}\n          <div className="w-10 h-1.5 rounded-full bg-white/40 mx-auto mb-2 sm:hidden shrink-0" aria-hidden="true" />\n\n          <div className="flex items-center justify-between w-full">`
  ).replace(
    /<div className="bg-gradient-to-r from-rose-600 via-pink-600 to-purple-700 p-4 pt-2.5 sm:p-5 text-white flex flex-col shrink-0">[\s\S]*?<div className="flex items-center justify-between w-full">\r?\n\s+<div>/g,
    `<div className="bg-gradient-to-r from-rose-600 via-pink-600 to-purple-700 p-4 pt-2.5 sm:p-5 text-white flex flex-col shrink-0">\n          {/* Mobile Sheet Grab Handle */}\n          <div className="w-10 h-1.5 rounded-full bg-white/40 mx-auto mb-2 sm:hidden shrink-0" aria-hidden="true" />\n\n          <div className="flex items-center justify-between w-full">\n            <div className="min-w-0 flex-1 pr-2">`
  ).replace(
    /<span className="text-\[10px\] font-black uppercase tracking-wider bg-white\/25 px-2 py-0.5 rounded-full text-white">/g,
    `<span className="text-[10px] font-black uppercase tracking-wider bg-white/25 px-2.5 py-0.5 rounded-full text-white whitespace-nowrap shrink-0">`
  ).replace(
    /<h2 className="text-lg sm:text-xl font-black tracking-tight leading-tight mt-0.5">/g,
    `<h2 className="text-base sm:text-xl font-black tracking-tight leading-tight mt-0.5 truncate">`
  ).replace(
    /(<\/button>\r?\n\s+<\/div>\r?\n\s+)(\{\/\* Phase Hero Banner \*\/})/g,
    `</button>\n          </div>\n        </div>\n\n        $2`
  );
});

// 4. CaregiverAlertModal.tsx
updateFile('src/components/CaregiverAlertModal.tsx', (c) => {
  return c.replace(
    /<div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-amber-200\/90 shrink-0">/g,
    `<div className="flex flex-col gap-2 pb-3 border-b-2 border-amber-200/90 shrink-0">\n          {/* Mobile Sheet Grab Handle */}\n          <div className="w-10 h-1.5 rounded-full bg-amber-300 dark:bg-amber-600 mx-auto mb-1 sm:hidden shrink-0" aria-hidden="true" />\n\n          <div className="flex items-center justify-between gap-2 w-full">`
  ).replace(
    /(<\/button>\r?\n\s+<\/div>\r?\n\s+)(\{\/\* Modal Body \*\/})/g,
    `</button>\n          </div>\n        </div>\n\n        $2`
  );
});

console.log('All modal polishes applied successfully.');
