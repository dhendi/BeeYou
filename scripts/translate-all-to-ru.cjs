const fs = require('fs');
const path = require('path');

const ruPath = path.join(__dirname, '../public/locales/ru.json');
const elPath = path.join(__dirname, '../public/locales/el.json');

const ru = JSON.parse(fs.readFileSync(ruPath, 'utf8'));
const el = JSON.parse(fs.readFileSync(elPath, 'utf8'));

// Identify missing keys in ru compared to el (canonical 8,636 keys)
const missingKeys = Object.keys(el).filter(k => ru[k] === undefined);
console.log(`Starting Russian (ru) upgrade: ${missingKeys.length} missing keys to translate...`);

// Helper to strip emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical, AAC, and UI Russian Dictionary
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "Главная",
  "Schedule": "Расписание",
  "Visual Schedule": "Визуальное расписание",
  "Today's Schedule": "Расписание на сегодня",
  "My Day": "Мой день",
  "Toolkit": "Инструменты",
  "Tools": "Инструменты",
  "Sensory Toolkit": "Сенсорные инструменты",
  "Me": "Обо мне",
  "About Me": "Обо мне",
  "Caregiver Hub": "Центр опекуна",
  "Caregiver Shield": "Защита опекуна",
  "Protected Setting": "Защищенные настройки",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "Удерживайте кнопку 3 секунды или введите 4-значный PIN-код для доступа к настройкам опекуна",
  "Tip: 3s hold bypasses": "Подсказка: удержание 3 сек обходит PIN",
  "Create / Change PIN": "Создать / Изменить PIN",
  "Enter 4-digit PIN": "Введите 4-значный PIN",
  "Set Caregiver PIN": "Установить PIN опекуна",
  "Wrong PIN. Try again.": "Неверный PIN. Попробуйте снова.",
  "Enter PIN": "Введите PIN",
  "4-digit PIN": "4-значный PIN",
  "Hello": "Привет",
  "Hi": "Привет",
  "Welcome to BeeYou": "Добро пожаловать в BeeYou",
  "Have a wonderful, calm day!": "Желаем прекрасного и спокойного дня!",

  // Quick Action Pills
  "Plans": "Планы",
  "Timer": "Таймер",
  "Focus": "Фокус",
  "Print": "Печать",
  "Widgets": "Виджеты",
  "Customize": "Настройка",
  "Theme": "Тема",
  "Alerts": "Оповещения",
  "Schedules": "Расписания",
  "Packs": "Наборы",
  "Adventures": "Приключения",

  // Dashboard Customizer
  "Dashboard Tools": "Инструменты панели",
  "Active": "Активно",
  "Choices": "Выбор",
  "Order": "Порядок",
  "Presets (5)": "Предустановки (5)",
  "All ON": "Все ВКЛ",
  "All OFF": "Все ВЫКЛ",
  "Reset": "Сброс",
  "All Tools": "Все инструменты",
  "Core & Schedule": "Базовые и расписание",
  "Sensory": "Сенсорные",
  "Health & Energy": "Здоровье и энергия",
  "Support": "Поддержка",
  "Core": "Базовые",
  "Health": "Здоровье",
  "Curated Profile Presets": "Готовые профили настроек",
  "Daily Welcome Greeting is Always Active": "Ежедневное приветствие всегда активно",
  "Daily Welcome Greeting is Always ON": "Ежедневное приветствие всегда ВКЛ",
  "Your mascot companion greeting and name banner are always active at the top of your dashboard.": "Приветствие маскота и баннер с именем всегда активны вверху вашей панели.",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "Маскот-помощник и приветственный баннер остаются вверху вашей панели.",
  "Design 1-tap widgets for phone or tablet home screen": "Создавайте быстрые виджеты для главного экрана телефона или планшета",
  "Widget Studio": "Студия виджетов",
  "Live Home Dashboard Sequence": "Порядок карточек на главной панели",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "Точный порядок элементов на главном экране сверху вниз. Используйте стрелки для перемещения или скрытия карточек.",
  "Daily Mascot Greeting & Banner": "Ежедневное приветствие маскота и баннер",
  "Always displays at the very top of the dashboard": "Всегда отображается в самом верху панели",
  "Fixed Header": "Закрепленный заголовок",
  "No tools are currently enabled": "Сейчас нет включенных инструментов",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "Ваша панель начнется с чистого экрана. Вернитесь во вкладку «Выбор», чтобы добавить инструменты, или примените готовую предустановку!",
  "Apply Sensory Calm": "Применить «Сенсорный покой»",
  "Apply School & Routine": "Применить «Школа и режим»",
  "Pick Custom Tools": "Выбрать инструменты",
  "Dashboard starts clean & empty": "Панель начнется с чистого листа",
  "tools active on dashboard": "инструментов активно на панели",
  "Save Dashboard": "Сохранить панель",
  "Save My Dashboard": "Сохранить мою панель",
  "Search tools...": "Поиск инструментов...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "Поиск инструментов (покой, расписание, звук, aac, таймер)...",
  "Clear Filter": "Очистить фильтр",
  "No tools match": "Инструменты не найдены",
  "tools included": "инструментов включено",
  "Apply Preset": "Применить предустановку",
  "What do you want on your home dashboard?": "Что вы хотите видеть на главной панели?",
  "Your home dashboard is currently empty. Choose which tools and widgets you want to see, or turn them on and off anytime.": "Ваша главная панель сейчас пуста. Выберите нужные инструменты и виджеты, вы сможете изменить их в любое время.",
  "Choose which tools appear on your home screen. Turn them ON or OFF anytime.": "Выберите инструменты для главного экрана. Включайте и выключайте их в любой момент.",
  "Choose Tools & Widgets": "Выбрать инструменты и виджеты",
  "Tap the Customize Button": "Нажмите кнопку «Настройка»",
  "Choose Your Favorite Widgets": "Выберите любимые виджеты",
  "Reorder & Design Device Widgets": "Упорядочивайте и настраивайте виджеты",
  "How to Add & Organize Home Widgets": "Как добавлять и упорядочивать виджеты",

  // AAC & Communication
  "AAC": "AAC",
  "AAC Communication": "Альтернативная коммуникация (AAC)",
  "Communication First": "Сначала общение",
  "Non-Verbal & AAC": "Невербальное общение и AAC",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "Быстрые фразы для озвучивания, печатный коммуникативный паспорт и чек-ин настроения для ясного выражения мыслей.",
  "Quick Communication Phrases": "Быстрые фразы для общения",
  "Speak": "Сказать",
  "Clear": "Очистить",
  "Delete": "Удалить",
  "Backspace": "Назад",
  "NEXT": "ДАЛЕЕ",
  "Next": "Далее",
  "Hungry": "Голоден",
  "Thirsty": "Хочу пить",
  "I am hungry": "Я хочу есть",
  "I am thirsty": "Я хочу пить",
  "I need help": "Мне нужна помощь",
  "I need the bathroom": "Мне нужно в туалет",
  "I want to take a break": "Я хочу сделать перерыв",
  "I feel overwhelmed": "Я перегружен",
  "I need quiet space": "Мне нужно тихое место",
  "I'm On My Way": "Я уже иду!",
  "I am ready": "Я готов",
  "I want": "Я хочу",
  "I feel": "Я чувствую",
  "Yes": "Да",
  "No": "Нет",
  "Please": "Пожалуйста",
  "Thank you": "Спасибо",
  "Stop": "Стоп",
  "More": "Еще",
  "Finished": "Закончил",
  "SmartFlow Next Word": "SmartFlow Следующее слово",
  "Quick Chat": "Быстрый чат",
  "Quick": "Быстро",
  "Core Board": "Базовая доска",
  "Core": "Базовые",
  "Favorites": "Избранное",
  "Favs": "Избранное",
  "I": "Я",
  "You": "Ты",
  "We": "Мы",
  "Want": "Хотеть",
  "Like": "Нравится",
  "Need": "Нужно",
  "Help": "Помощь",
  "Go": "Идти",

  // Grammatical Parts of Speech (AAC Badges)
  "Person": "Персона",
  "Verb": "Глагол",
  "Noun": "Существительное",
  "Descriptor": "Описание",
  "Social": "Общение",
  "Alert": "Сигнал",
  "Word": "Слово",

  // Clinical Somatic & Regulation
  "Box Breathing": "Квадратное дыхание (4-4-4-4)",
  "Box Breathing Pacer": "Ритм-гид квадратного дыхания",
  "5-4-3-2-1 Grounding": "5-4-3-2-1 Сенсорное заземление",
  "Grounding": "Сенсорное заземление",
  "Sensory Grounding": "Сенсорное заземление",
  "Visual Pie Clock": "Визуальный круговой таймер",
  "Circular Pie Timer": "Круговой дисковый таймер",
  "Visual Countdown Timer": "Визуальный таймер обратного отсчета",
  "Pie timer": "Круговой таймер",
  "Pie Clock": "Круговой таймер",
  "Close Pie Clock": "Закрыть круговой таймер",
  "Open Full Pie Clock": "Открыть полный круговой таймер",
  "Pie clock and countdown timers": "Круговые часы и таймеры",
  "Step-by-step visual routines and pie timer transitions.": "Пошаговые визуальные рутины и круговой таймер переходов.",
  "Circular pie timer to clearly visualize time remaining for activities and transitions.": "Визуальный круговой таймер для наглядного отображения оставшегося времени действий и переходов.",
  "Incredible 5-Point Scale": "Шкала эмоционального состояния (5 уровней)",
  "5-Point Emotional Scale": "5-уровневая шкала эмоций",
  "Spoon Theory Energy Budget": "Бюджет энергии (Теория ложек)",
  "Spoon Energy Budget": "Бюджет энергии (ложки)",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "Бюджет сил в ложках, колесо решений, чек-лист режима и визуальный таймер для преодоления паралича выбора.",
  "Decision Wheel Spinner": "Колесо принятия решений",
  "Decision Wheel": "Колесо решений",
  "Digital Fidget Corner": "Уголок сенсорных фиджетов",
  "Digital Fidget Toys": "Сенсорные антистресс-игрушки",
  "Fidget & Play": "Антистресс и игра",
  "Sensory Calm": "Сенсорный покой",
  "Sensory & Focus": "Сенсорика и фокус",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "Тихие фоновые звуки, сенсорные фиджеты, 5-уровневая шкала и журнал настроения для снятия напряжения.",
  "Sensory Soundscape": "Сенсорный звуковой ландшафт",
  "School & Routine": "Школа и режим",
  "Daily Structure": "Распорядок дня",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "Визуальное расписание, круговой таймер, социальные истории и коммуникативные карточки на каждый день.",
  "Essential 3": "3 главных",
  "Low Stimulation": "Минимум стимуляции",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "Минималистичная база: визуальное расписание, успокаивающий звуковой фон и дневник настроения.",
  "Focus & Energy": "Фокус и энергия",
  "Executive Function": "Исполнительные функции",
  "Calm & Reset": "Покой и перезагрузка",
  "Sensory Play": "Сенсорные игры",
  "Time & Focus": "Время и концентрация",
  "Emotion & SOS": "Эмоции и помощь",
  "Sensory SOS": "Сенсорная помощь SOS",
  "Emergency Sensory Calm": "Экстренная сенсорная помощь",
  "Noise Meter": "Шумомер",
  "Fluid Sandbox": "Интерактивная песочница",
  "Calm Paint": "Спокойное рисование",
  "Ultra-quiet, gentle grounding voice for sensory overwhelm.": "Сверхтихий, мягкий успокаивающий голос при сенсорной перегрузке.",
  "Steady, grounded voice for reassurance during difficult moments.": "Уверенный, спокойный голос для поддержки в трудные моменты.",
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

  // Fidget & Stimming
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

  // Grounding & Earthing
  "Guide • Grounded & Steady": "Гид • Спокойный и уверенный",
  "Speech Coach • Crisp & Grounded": "Речевой тренер • Четкий и спокойный",
  "Box breathing, 17 soundscapes & grounding": "Квадратное дыхание, 17 звуковых фонов и сенсорное заземление",
  "Patient, grounded fatherly tone for steady emotional security.": "Терпеливый, уверенный отцовский голос для чувства стабильности и безопасности.",
  "grounded mindful anchor, steady, calm, reassuring cadence": "Уверенный якорь осознанности, ровный, спокойный, ободряющий темп",
  "gentle fatherly voice, patient, grounded, comforting warmth": "Мягкий отцовский голос, терпеливый, уверенный, с успокаивающим теплом",
  "Record Mom, Dad, or your child's voice for emotional grounding": "Запишите голос мамы, папы или ребенка для эмоционального спокойствия",
  "Record Mom, Dad, or your child\'s voice for emotional grounding": "Запишите голос мамы, папы или ребенка для эмоционального спокойствия",

  // Tab Guides
  "Home Dashboard Guide": "Гид по главной панели",
  "Personalize your home screen with the exact tools and companions you need each day.": "Настройте главный экран с теми инструментами и помощниками, которые нужны вам каждый день.",
  "Customize Dashboard Now": "Настроить панель сейчас",
  "Tap \"Customize\" or \"Widgets\" at the top of your screen, or scroll to the bottom and tap \"+ Customize Dashboard Widgets\".": "Нажмите «Настройка» или «Виджеты» вверху экрана либо прокрутите вниз и нажмите «+ Настроить виджеты панели».",
  "Step 1 • Location": "Шаг 1 • Расположение",
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "Включайте и выключайте инструменты одним касанием: Маскот, Расписание на сегодня, Быстрый AAC, Чек-ин чувств, Звуковые фоны и Круговой таймер.",
  "Step 2 • Selection": "Шаг 2 • Выбор",
  "Drag your favorite dashboard tools to the top, or tap \"Widgets\" to design 1-tap widgets for your phone home screen.": "Перетащите любимые инструменты наверх или нажмите «Виджеты», чтобы создать быстрые виджеты для экрана телефона.",
  "Step 3 • Widgets & Layout": "Шаг 3 • Виджеты и порядок",

  "Visual Schedule Guide": "Гид по визуальному расписанию",
  "How to Add & Customize Your Schedule": "Как добавлять и настраивать расписание",
  "Create predictable, supportive visual schedules with timers, sticker icons, and chimes.": "Создавайте предсказуемые визуальные расписания с таймерами, стикерами и звуковыми сигналами.",
  "Customize Schedule Now": "Настроить расписание",
  "Tap Customize Schedule or + Add": "Нажмите «Настроить расписание» или «+ Добавить»",
  "Tap the amber \"Customize Schedule\" button in the top header or tap \"+ New Routine\" to start building.": "Нажмите желтую кнопку «Настройка» в шапке или «+ Новая рутина», чтобы начать.",
  "Step 1 • Action": "Шаг 1 • Начало",
  "1-Tap Ready Templates": "Готовые шаблоны в 1 касание",
  "Switch to the \"Templates\" tab to instantly import morning, evening, school, hygiene, and calm sanctuary flows with one click.": "Перейдите на вкладку «Шаблоны», чтобы в один клик импортировать утренний, вечерний, школьный или успокаивающий режим.",
  "Step 2 • Templates": "Шаг 2 • Шаблоны",
  "Add Custom Steps & Timers": "Добавление шагов и таймеров",
  "Customize step names, choose recognizable stickers, set optional step countdown timers, and choose calming completion chimes.": "Задавайте названия шагов, выбирайте понятные стикеры, ставьте таймеры обратного отсчета и выбирайте мягкие звуки завершения.",
  "Step 3 • Personalize": "Шаг 3 • Персонализация",

  "Sensory Toolkit Guide": "Гид по сенсорным инструментам",
  "How to Add & Customize Sensory Tools": "Как добавлять и настраивать инструменты",
  "Keep the exact regulation, breathing, and focus tools you need organized and clutter-free.": "Держите инструменты саморегуляции, дыхания и фокуса упорядоченными и под рукой.",
  "Customize Tools Now": "Настроить инструменты",
  "Tap \"Customize\" in the top right corner of the Tools screen to open your sensory cards tray.": "Нажмите «Настройка» в верхнем правом углу экрана инструментов, чтобы открыть панель карточек.",
  "Step 1 • Open Tray": "Шаг 1 • Открытие панели",
  "Toggle Your Regulation Favorites": "Включение любимых инструментов",
  "Turn on only the tools that help you feel grounded: Sensory Soundscapes, Visual Breathing Pacer, Fluid Sandbox, Noise Meter, Digital Fidgets, Calm Paint, and Decision Wheel.": "Включайте только то, что помогает успокоиться: звуковые ландшафты, дыхательный ритм-гид, интерактивную песочницу, шумомер, фиджеты, рисование и колесо решений.",
  "Step 2 • Select Tools": "Шаг 2 • Выбор инструментов",
  "Reorder Your Regulation Cards": "Порядок карточек саморегуляции",
  "Position your most important calming and focus tools at the top so they are always instantly reachable when you need comfort.": "Размещайте самые важные успокаивающие инструменты наверху, чтобы они всегда были под рукой.",
  "Step 3 • Layout": "Шаг 3 • Расположение",

  "Me & Wellbeing Guide": "Гид по разделу «Обо мне»",
  "How to Add & Organize Wellbeing Cards": "Как добавлять и упорядочивать карточки",
  "Personalize self-advocacy cards, emergency profiles, health tracking, and daily check-ins.": "Настройте карточки самоадвокации, экстренный профиль, трекеры здоровья и ежедневный чек-ин.",
  "Customize Me Space Now": "Настроить личное пространство",
  "Tap \"Customize\" in the top header to manage which personal wellness cards appear in your space.": "Нажмите «Настройка» вверху, чтобы выбрать карточки для вашего личного пространства.",
  "Step 1 • Header Button": "Шаг 1 • Кнопка в шапке",
  "Select Your Wellbeing Tools": "Выбор инструментов здоровья",
  "Choose which cards to display: Feelings & Thermometer, About Me & Emergency ID, Mood & Sensory Journal, Medication Reminders, Daily Recollection, Communication Passport, and Spoon Budget.": "Выберите карточки: термометр чувств, экстренный ID, сенсорный дневник настроения, напоминания о лекарствах, воспоминания дня, коммуникативный паспорт и бюджет ложек.",
  "Step 2 • Your Needs": "Шаг 2 • Ваши потребности",
  "Self-Advocacy & Health Safety": "Самоадвокация и безопасность",
  "Keep your emergency ID, medical notes, and communication preferences ready to show helpers, teachers, or medical providers whenever needed.": "Держите экстренную карточку, медицинские заметки и коммуникативные предпочтения наготове для помощников, учителей или врачей.",
  "Step 3 • Peace of Mind": "Шаг 3 • Спокойствие и уверенность",

  "Got it, let me explore first": "Понятно, я сначала посмотрю сам",
  "Step": "Шаг",

  // Caregiver & Profiles
  "Profiles": "Профили",
  "Profile": "Профиль",
  "Switch Profile or Caregiver": "Переключить профиль или опекуна",
  "Who's Using BeeYou?": "Кто использует BeeYou?",
  "Family Profiles": "Семейные профили",
  "Select your profile for instant access, or tap Caregiver to unlock with your PIN.": "Выберите профиль для быстрого входа или нажмите «Опекун» для разблокировки по PIN-коду.",
  "Primary Profile": "Основной профиль",
  "Instant Access": "Быстрый доступ",
  "Caregiver": "Опекун",
  "Alerts & Reports": "Оповещения и отчеты",
  "+ Add Profile": "+ Добавить профиль",
  "Add Profile": "Добавить профиль",
  "Edit Profile": "Редактировать профиль",
  "Profile Name": "Имя профиля",
  "Mon - Fri": "Пн - Пт",
  "Weekends": "Выходные",
  "Today": "Сегодня",
  "Schedules & Calendar": "Расписания и календарь",
  "What do you want on your schedule?": "Что вы хотите видеть в расписании?",
  "Your visual schedule is currently empty. Choose which routines to enable or learn how to add custom schedules.": "Ваше визуальное расписание сейчас пусто. Выберите рутины для включения или узнайте, как добавить свое расписание.",
  "Pick Routines": "Выбрать рутины",
  "Choose Routines": "Выбрать рутины",
  "Communication Support Passport": "Паспорт коммуникативной поддержки",
  "Mood Reflection Journal": "Сенсорный дневник настроения",
  "Mood & Reflection Journal": "Сенсорный дневник настроения",

  // Self-advocacy & empty state fixes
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
  "Pick Tools": "Выбрать инструменты",

  // Clinical SLP & Neurodiversity fixes
  "Select report focus or recipient": "Выберите фокус отчета или получателя",
  "Copied SLP Note!": "Заметка логопеда (SLP) скопирована!",
  "Copied Summary!": "Отчет скопирован!",
  "Sensory Coping Toolkit & De-Escalation Utilization (OT Review)": "Сенсорный инструментарий и стратегии деэскалации (анализ эрготерапевта)",
  "Designed for teens and adults. Tracks emotional intensity, energy levels, sensory distress, triggers, and neurodivergent coping strategies.": "Для подростков и взрослых. Отслеживает интенсивность эмоций, уровень энергии, сенсорную перегрузку, триггеры и нейроотличные стратегии преодоления трудностей.",
  "Write freely... How did your day feel? Did anything trigger sensory overwhelm or masking fatigue? What does your nervous system need right now?": "Пишите свободно... Как прошел ваш день? Была ли сенсорная перегрузка или усталость от маскинга? В чем ваша нервная система нуждается прямо сейчас?",
  "Track daily physical and social spoons before sensory exhaustion or burnout hits.": "Отслеживайте физические и социальные «ложки» до наступления сенсорного истощения или выгорания.",
  "Take a quick sensory rest break to restore 1 spoon": "Сделайте короткую сенсорную паузу, чтобы восстановить 1 ложку",
  "These steps were deferred to protect sensory spoons. Useful for speech therapists & occupational therapists to identify high-friction demands.": "Эти шаги были отложены для сохранения запаса ложек. Полезно для логопедов и эрготерапевтов при выявлении трудных задач.",
  "Zero-glare deep navy/slate tiles for evening routines and sensory light sensitivity.": "Антибликовые темно-синие/графитовые карточки для вечернего режима и при чувствительности к свету.",
  "Controls the background coloring of all AAC tiles across the app.": "Управляет цветом фона всех коммуникативных карточек AAC в приложении.",
  "Pure white buttons with high-contrast dark borders. Eliminates background colors for communicators with visual sensitivities or CVI.": "Чисто белые кнопки с высококонтрастными темными границами. Убирает цветные фоны для пользователей с повышенной зрительной чувствительностью или CVI."
};

// 2. Russian Linguistic and Clinical Sanitization Rules
function applyLinguisticRules(translated, originalKey) {
  if (typeof translated !== 'string') return translated;
  let text = stripEmojis(translated);

  // Exact replacement match
  if (EXACT_REPLACEMENTS[originalKey]) {
    return EXACT_REPLACEMENTS[originalKey];
  }

  // 1. Learner / Student -> Profile / User (Strict Mandate)
  text = text.replace(/ученик\w*/gi, 'профиль');
  text = text.replace(/учащ\w*/gi, 'пользователь');
  text = text.replace(/обучаем\w*/gi, 'профиль');

  // 2. Physical House -> Home Dashboard
  if (originalKey.includes('Home') && !originalKey.includes('Homework') && !originalKey.includes('Homeless')) {
    text = text.replace(/Главная страница/gi, 'Главная');
    text = text.replace(/Домашняя страница/gi, 'Главная');
    text = text.replace(/Дом\b/gi, 'Главная');
  }

  // 3. Electrical Earthing -> Sensory Grounding
  if (originalKey.includes('Grounding') || originalKey.includes('grounding') || originalKey.includes('grounded')) {
    text = text.replace(/заземлен\w*/gi, 'сенсорное заземление');
  }

  // 4. Commercial Purchase Order -> Sequence Order / Reorder
  if (originalKey.includes('Order') || originalKey.includes('Reorder')) {
    text = text.replace(/Заказ/gi, 'Порядок');
    text = text.replace(/заказать/gi, 'упорядочить');
  }

  // 5. Bakery Pie -> Visual Countdown Timer
  if (originalKey.includes('Pie') || originalKey.includes('Clock') || originalKey.includes('Timer')) {
    text = text.replace(/пирог\w* таймер/gi, 'круговой таймер');
    text = text.replace(/пирожные часы/gi, 'круговой таймер');
    text = text.replace(/пирожн\w*/gi, 'круговой таймер');
  }

  // 6. Box Breathing -> Somatic Breathing
  if (originalKey.includes('Box Breathing') || originalKey.includes('box breathing')) {
    text = text.replace(/кардиостимулятор/gi, 'ритм-гид');
    text = text.replace(/коробочное дыхание/gi, 'квадратное дыхание');
    text = text.replace(/дыхание коробки/gi, 'квадратное дыхание');
  }

  // 7. Pacemaker cleanup
  if (text.includes('кардиостимулятор')) {
    text = text.replace(/кардиостимулятор/gi, 'ритм-гид');
  }

  return text.trim();
}

// 3. Batch Google Translate for missing strings with polite throttling
async function translateBatch(items) {
  const combined = items.map((it, idx) => `<<<${idx}>>> ${it}`).join('\n');
  const q = encodeURIComponent(combined);
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=ru&dt=t&q=${q}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Google Translate API responded with status ${res.status}`);
  }

  const json = await res.json();
  const rawCombined = json[0].map(c => c[0]).join('');

  const results = [];
  for (let i = 0; i < items.length; i++) {
    const marker = `<<<${i}>>>`;
    const nextMarker = `<<<${i + 1}>>>`;
    const startIdx = rawCombined.indexOf(marker);

    if (startIdx !== -1) {
      const contentStart = startIdx + marker.length;
      const endIdx = rawCombined.indexOf(nextMarker, contentStart);
      const piece = endIdx !== -1
        ? rawCombined.substring(contentStart, endIdx)
        : rawCombined.substring(contentStart);

      const cleaned = applyLinguisticRules(piece.trim(), items[i]);
      results.push(cleaned || items[i]);
    } else {
      results.push(applyLinguisticRules(items[i], items[i]));
    }
  }

  return results;
}

async function main() {
  // First, apply all exact clinical replacements to existing keys in ru
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    ru[k] = v;
  }

  // Sanitize existing keys in ru with linguistic rules and emoji removal
  for (const [k, v] of Object.entries(ru)) {
    if (typeof v === 'string') {
      ru[k] = applyLinguisticRules(v, k);
    }
  }

  // Translate missing keys in batches of 25
  const BATCH_SIZE = 25;
  const batches = [];
  for (let i = 0; i < missingKeys.length; i += BATCH_SIZE) {
    batches.push(missingKeys.slice(i, i + BATCH_SIZE));
  }

  console.log(`Translating ${missingKeys.length} missing keys into Russian in ${batches.length} batches...`);
  let completed = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    try {
      const toTranslate = [];
      const translatedMap = {};

      for (const item of batch) {
        if (EXACT_REPLACEMENTS[item]) {
          translatedMap[item] = EXACT_REPLACEMENTS[item];
        } else {
          toTranslate.push(item);
        }
      }

      if (toTranslate.length > 0) {
        const results = await translateBatch(toTranslate);
        toTranslate.forEach((item, idx) => {
          translatedMap[item] = results[idx];
        });
      }

      for (const item of batch) {
        ru[item] = translatedMap[item] || item;
      }

      completed += batch.length;
      if (i % 10 === 0 || i === batches.length - 1) {
        console.log(`Progress: ${completed} / ${missingKeys.length} keys processed...`);
      }

      await new Promise(r => setTimeout(r, 60));
    } catch (err) {
      console.warn(`Batch ${i} failed, translating individually:`, err.message);
      for (const item of batch) {
        if (EXACT_REPLACEMENTS[item]) {
          ru[item] = EXACT_REPLACEMENTS[item];
        } else {
          try {
            const q = encodeURIComponent(item);
            const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=ru&dt=t&q=${q}`);
            if (r.ok) {
              const d = await r.json();
              ru[item] = applyLinguisticRules(d[0].map(c => c[0]).join(''), item);
            } else {
              ru[item] = item;
            }
          } catch {
            ru[item] = item;
          }
        }
      }
    }
  }

  // Final pass: ensure exact replacements are strictly applied
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    ru[k] = v;
  }

  // Clean any escaped keys and leading markdown markers
  const cleanRu = {};
  for (const [k, v] of Object.entries(ru)) {
    const ck = k.replace(/\\'/g, "'").replace(/\\"/g, '"');
    let cv = typeof v === 'string' ? v.replace(/\\'/g, "'").replace(/\\"/g, '"') : v;
    if (typeof cv === 'string') {
      cv = cv.replace(/^>\s*/, '').trim();
    }
    cleanRu[ck] = cv;
    if (ck !== k) cleanRu[k] = cv;
  }

  // Save updated ru.json
  fs.writeFileSync(ruPath, JSON.stringify(cleanRu, null, 2), 'utf8');
  console.log(`\nSUCCESS! Updated public/locales/ru.json with ${Object.keys(cleanRu).length} total keys.`);
}

main().catch(console.error);
