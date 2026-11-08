const fs = require('fs');
const path = require('path');

const ruPath = path.join(__dirname, '../public/locales/ru.json');
const ru = JSON.parse(fs.readFileSync(ruPath, 'utf8'));

console.log('Polishing Russian (ru) Clinical, Somatic, and Neurodivergent terms...');

const REFINEMENTS = {
  // Pie timer fixes
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "Включайте и выключайте инструменты одним касанием: Маскот, Расписание на сегодня, Быстрый AAC, Чек-ин чувств, Звуковые фоны и Круговой таймер.",
  "Toggle tools on or off with a single tap: Mascot Companion, Today\'s Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "Включайте и выключайте инструменты одним касанием: Маскот, Расписание на сегодня, Быстрый AAC, Чек-ин чувств, Звуковые фоны и Круговой таймер.",
  "Circular pie timer to clearly visualize time remaining for activities and transitions.": "Визуальный круговой таймер для наглядного отображения оставшегося времени действий и переходов.",
  "Pie clock and countdown timers": "Круговой таймер и таймеры обратного отсчета",
  "Visual Pie Clock": "Визуальный круговой таймер",
  "Circular Pie Timer": "Круговой дисковый таймер",
  "Visual Countdown Timer": "Визуальный таймер обратного отсчета",
  "Pie timer": "Круговой таймер",
  "Pie Clock": "Круговой таймер",
  "Close Pie Clock": "Закрыть круговой таймер",
  "Open Full Pie Clock": "Открыть полный круговой таймер",
  "Choose the sound that plays when any visual pie clock or routine timer expires.": "Выберите звук, который играет при завершении кругового таймера или рутины.",

  // Grounding & Somatics
  "Guide • Grounded & Steady": "Гид • Спокойный и уверенный",
  "Speech Coach • Crisp & Grounded": "Речевой тренер • Четкий и спокойный",
  "Box breathing, 17 soundscapes & grounding": "Квадратное дыхание, 17 звуковых фонов и сенсорное заземление",
  "Patient, grounded fatherly tone for steady emotional security.": "Терпеливый, уверенный отцовский голос для чувства стабильности и безопасности.",
  "grounded mindful anchor, steady, calm, reassuring cadence": "Уверенный якорь осознанности, ровный, спокойный, ободряющий темп",
  "gentle fatherly voice, patient, grounded, comforting warmth": "Мягкий отцовский голос, терпеливый, уверенный, с успокаивающим теплом",
  "Record Mom, Dad, or your child's voice for emotional grounding": "Запишите голос мамы, папы или ребенка для эмоционального спокойствия",
  "Record Mom, Dad, or your child\'s voice for emotional grounding": "Запишите голос мамы, папы или ребенка для эмоционального спокойствия",
  "5-4-3-2-1 Grounding": "5-4-3-2-1 Сенсорное заземление",
  "Grounding": "Сенсорное заземление",
  "Sensory Grounding": "Сенсорное заземление",

  // Somatics & Breathing Pacer
  "Focus Pacer": "Ритм-гид концентрации",
  "Gentle Pacing Active": "Мягкий ритм-гид активен",
  "Step Pacer": "Гид по шагам",
  "Visual Breath Pacer": "Визуальный гид дыхания",
  "Calm Down Tools & Breathing Pacer": "Инструменты успокоения и дыхательный гид",
  "Calming Toolkit & Breathing Pacer": "Набор для успокоения и дыхательный гид",
  "Box breathing & flower pacer": "Квадратное дыхание и цветочное дыхание",
  "Fidgets & pacers": "Фиджеты и дыхательные гиды",
  "Visual step schedule pacer with customizable countdowns": "Визуальный ритм-гид расписания с настраиваемыми таймерами",
  "Fidget toys, calm breathing pacers, visual countdown timers, and decision tools.": "Сенсорные антистресс-игрушки, тренажеры спокойного дыхания, визуальные круговые таймеры и инструменты выбора.",
  "Visual breathing pacers (box breathing, flower breath) and soothing audio soundscapes.": "Визуальные дыхательные гиды (квадратное дыхание, цветок) и успокаивающие звуковые ландшафты.",
  "Box Breathing": "Квадратное дыхание (4-4-4-4)",
  "Box Breathing Pacer": "Ритм-гид квадратного дыхания",

  // Fidgets
  "Squishy Fidget": "Мягкий сквиш-антистресс",
  "Fidget Corner & Stimming": "Уголок фиджетов и саморегуляции",
  "I want my fidget toy": "Я хочу свою антистресс-игрушку",
  "Pack sunglasses & fidget": "Собрать солнцезащитные очки и фиджет",
  "Pack comfort fidget": "Собрать любимую антистресс-игрушку",
  "Digital Fidget & Bubble Pop": "Сенсорные фиджеты и лопание пузырьков",
  "We can sit, look at magazines, play with a fidget, or listen to headphones.": "Мы можем посидеть, посмотреть журналы, поиграть с фиджетом или послушать наушники.",
  "Stimming / Fidget Toy": "Саморегуляция / Антистресс-игрушка",
  "Digital Fidgets": "Сенсорные фиджеты",
  "Fidgets, breathing, and visual timer": "Фиджеты, дыхание и круговой таймер",
  "Switch to Digital Fidget Toys": "Переключиться на сенсорные фиджеты",
  "Fidgets • Calming • Timers • Coping": "Фиджеты • Покой • Таймеры • Саморегуляция",
  "Fidgets": "Фиджеты",

  // Self-Advocacy & AAC
  "Digital ID & Advocacy Badge": "Цифровой ID и карточка самоадвокации",
  "Your Me & Wellbeing section is currently empty. Choose which cards, logs, and self-advocacy tools you want to see, or turn them on and off anytime.": "Раздел «Обо мне» сейчас пуст. Выберите карточки, дневники и инструменты самоадвокации, вы сможете изменить их в любое время.",
  "Your tools library is currently empty. Choose which calming, sensory, and focus tools you want to see, or turn them on and off anytime.": "Библиотека инструментов сейчас пуста. Выберите нужные инструменты для успокоения, сенсорики и концентрации.",
  "What do you want on your Me & Wellbeing tab?": "Что вы хотите видеть на вкладке «Обо мне»?",
  "What do you want in your tools library?": "Что вы хотите видеть в инструментах?",
  "Turn All Tools ON": "Включить все инструменты",
  "Turn All Cards ON": "Включить все карточки",
  "Turn On All Tools": "Включить все инструменты",
  "Turn On All Cards": "Включить все карточки",
  "Pick Cards": "Выбрать карточки",
  "Pick Tools": "Выбрать инструменты"
};

let count = 0;
for (const [k, v] of Object.entries(REFINEMENTS)) {
  ru[k] = v;
  count++;
}

// Regex sweep for generic issues
for (const [k, v] of Object.entries(ru)) {
  if (typeof v !== 'string') continue;
  let text = v;

  if (text.includes('таймер пирога') || text.includes('пирожные часы')) {
    text = text.replace(/таймер пирога/gi, 'круговой таймер');
    text = text.replace(/пирожные часы/gi, 'круговой таймер');
  }

  if (text !== v) {
    ru[k] = text;
    count++;
  }
}

fs.writeFileSync(ruPath, JSON.stringify(ru, null, 2), 'utf8');
console.log(`Russian refinements applied: ${count} keys updated.`);
