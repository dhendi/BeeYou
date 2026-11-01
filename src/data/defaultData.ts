import {
  AACItem,
  AACFolder,
  QuickPhrase,
  FavoriteSentence,
  Routine,
  LifeAdventure,
  LifeSkill,
  DailyHabit,
  SocialStory,
  ChildProfile,
  AppSettings,
  PlansChangedState,
  EmotionOption,
  MedicationReminder,
  MedicationDoseLog,
  MoodJournalEntry,
  MoodJournalEmotion,
  MoodTriggerCategory,
  CopingStrategyUsed,
  CycleDailyLog,
  CycleSettings,
  HelpAlertPreset,
  CaregiverResponsePreset,
  CalmCopingStrategy,
  BreathingPacerConfig,
} from '../types';

export const EMOTIONS: EmotionOption[] = [
  { id: 'happy', label: 'Happy', emoji: 'happy', color: '#16a34a', bgColor: '#dcfce7' },
  { id: 'calm', label: 'Calm', emoji: 'calm', color: '#0284c7', bgColor: '#e0f2fe' },
  { id: 'excited', label: 'Excited', emoji: 'excited', color: '#ea580c', bgColor: '#ffedd5' },
  { id: 'tired', label: 'Tired', emoji: 'tired', color: '#64748b', bgColor: '#f1f5f9' },
  { id: 'worried', label: 'Worried', emoji: 'worried', color: '#d97706', bgColor: '#fef3c7' },
  { id: 'sad', label: 'Sad', emoji: 'sad', color: '#2563eb', bgColor: '#dbeafe' },
  { id: 'angry', label: 'Angry', emoji: 'angry', color: '#dc2626', bgColor: '#fee2e2' },
  { id: 'frustrated', label: 'Frustrated', emoji: 'frustrated', color: '#c026d3', bgColor: '#fae8ff' },
  { id: 'overwhelmed', label: 'Overwhelmed', emoji: 'overwhelmed', color: '#7c3aed', bgColor: '#ede9fe' },
  { id: 'scared', label: 'Scared', emoji: 'scared', color: '#4f46e5', bgColor: '#e0e7ff' },
  { id: 'confused', label: 'Confused', emoji: 'confused', color: '#475569', bgColor: '#f8fafc' },
];

export const INITIAL_CHILD_PROFILE: ChildProfile = {
  name: '',
  characterGender: 'neutral',
  pronouns: '',
  interests: [],
  favoriteFoods: [],
  favoriteActivities: [],
  comfortItems: [],
  dislikes: [],
  sensoryNotes: {
    sound: '',
    light: '',
    touch: '',
    movement: '',
    waiting: '',
  },
  communicationPreference: '',
  aboutMe: {
    conditions: [],
    communicationTips: [],
    sensorySensitivities: [],
    comfortsAndLikes: [],
    allergiesOrMedical: [],
    bloodType: '',
    emergencyContacts: [],
    speechSummary: '',
  },
};

export const INITIAL_APP_SETTINGS: AppSettings = {
  pin: 'sha256:2ff234ff7ffc2e0d5fd76242632098701dede4e4d6b695a58e48cd8ce10d0c00', // Salted SHA-256 hash of '1234'
  voiceRate: 1.0,
  voicePitch: 1.0,
  selectedVoiceURI: '',
  voicePersona: 'system',
  language: 'en',
  gridColumns: 4,
  largeButtonMode: false,
  highContrast: false,
  touchHoldDelayMs: 0,
  reduceMotion: false,
  soundEffects: false,
  spokenAnnouncements: false,
  colorCodingEnabled: true,
  autoSpeakSentence: true,
  smartFlowAutoReturn: true,
  smartFlowDynamicConjugation: true,
  smartFlowFrequencyLearning: true,
  aacButtonColorMode: 'fitzgerald',
  colorCodedActionCards: false,
  visualAlerts: true,
  soundAlerts: true,
  timerAlertSound: 'gentle_chime',
  vibrationAlerts: true,
  hapticsEnabled: false,
  hapticIntensity: 'crisp',
  autoAdvanceRoutineSteps: false,
  spokenAlerts: false,
  temperatureUnit: 'F',
  textSize: 'standard',
  dyslexiaFont: false,
  dwellMode: 'direct',
  dwellDurationMs: 1000,
  dwellRestPauseMs: 400,
  aacKioskEnabled: false,
  aacKioskPin: '1234',
};

// Helper for official Mulberry Symbols CDN (CC BY-SA Straight Street / Paxtoncrafts Charitable Trust)
const mulberry = (filename: string) => `https://raw.githubusercontent.com/mulberrysymbols/mulberry-symbols/master/EN/${encodeURIComponent(filename)}.svg`;

export const DEFAULT_AAC_FOLDERS: AACFolder[] = [
  { id: 'folder-food', category: 'food', label: 'Food', stickerSrc: '/assets/stickers/aac_food.webp', symbolId: 'food', colorType: 'noun', description: 'Meals, snacks & treats' },
  { id: 'folder-drinks', category: 'drinks', label: 'Drinks', stickerSrc: '/assets/stickers/aac_drinks.webp', symbolId: 'drink', colorType: 'noun', description: 'Water, juice & milk' },
  { id: 'folder-activities', category: 'activities', label: 'Play & Fun', stickerSrc: '/assets/stickers/aac_activities.webp', symbolId: 'play_,_to', colorType: 'noun', description: 'Games, toys & hobbies' },
  { id: 'folder-places', category: 'places', label: 'Places', stickerSrc: '/assets/stickers/aac_places.webp', symbolId: 'house', colorType: 'noun', description: 'Home, school & park' },
  { id: 'folder-people', category: 'people', label: 'People', stickerSrc: '/assets/stickers/aac_people.webp', symbolId: 'good_person', colorType: 'subject', description: 'Family, friends & helpers' },
  { id: 'folder-feelings', category: 'feelings', label: 'Feelings', stickerSrc: '/assets/stickers/aac_feelings.webp', symbolId: 'happy_man', colorType: 'noun', description: 'Emotions & how I feel' },
  { id: 'folder-sensory', category: 'sensory', label: 'Sensory', stickerSrc: '/assets/stickers/aac_sensory.webp', symbolId: 'sensory_room', colorType: 'noun', description: 'Sensory needs & regulation' },
];

export const DEFAULT_AAC_ITEMS: AACItem[] = [
  // --- CORE SUBJECTS (Yellow/Amber) ---
  { id: 'c-1', label: 'I', speechText: 'I', emoji: 'i', symbolId: 'good_person', symbolSource: 'mulberry', photoUrl: mulberry('good_person'), category: 'core', colorType: 'subject', motorIndex: 0, isFavorite: true },
  { id: 'c-2', label: 'You', speechText: 'You', emoji: 'you', symbolId: 'good_person', symbolSource: 'mulberry', photoUrl: mulberry('good_person'), category: 'core', colorType: 'subject', motorIndex: 1 },
  { id: 'c-3', label: 'We', speechText: 'We', emoji: 'we', symbolId: 'good_person', symbolSource: 'mulberry', photoUrl: mulberry('good_person'), category: 'core', colorType: 'subject', motorIndex: 2 },
  { id: 'c-4', label: 'My', speechText: 'My', emoji: 'my', symbolId: 'personal_passport', symbolSource: 'mulberry', photoUrl: mulberry('personal_passport'), category: 'core', colorType: 'subject', motorIndex: 3 },

  // --- CORE VERBS (Green) ---
  { id: 'c-5', label: 'Want', speechText: 'Want', emoji: 'my', symbolId: 'want_,_to', symbolSource: 'mulberry', photoUrl: mulberry('want_,_to'), category: 'core', colorType: 'verb', motorIndex: 4, isFavorite: true },
  { id: 'c-6', label: 'Need', speechText: 'Need', emoji: 'alert', symbolId: 'want_,_to', symbolSource: 'mulberry', photoUrl: mulberry('want_,_to'), category: 'core', colorType: 'verb', motorIndex: 5 },
  { id: 'c-7', label: 'Like', speechText: 'Like', emoji: 'like', symbolId: 'good', symbolSource: 'mulberry', photoUrl: mulberry('good'), category: 'core', colorType: 'verb', motorIndex: 6 },
  { id: 'c-8', label: 'Go', speechText: 'Go', emoji: 'walk', symbolId: 'go_,_to', symbolSource: 'mulberry', photoUrl: mulberry('go_,_to'), category: 'core', colorType: 'verb', motorIndex: 7 },
  { id: 'c-9', label: 'See', speechText: 'See', emoji: 'eyes', symbolId: 'look_,_to', symbolSource: 'mulberry', photoUrl: mulberry('look_,_to'), category: 'core', colorType: 'verb', motorIndex: 8 },
  { id: 'c-10', label: 'Feel', speechText: 'Feel', emoji: 'heart', symbolId: 'happy_man', symbolSource: 'mulberry', photoUrl: mulberry('happy_man'), category: 'core', colorType: 'verb', motorIndex: 9 },
  { id: 'c-11', label: 'Eat', speechText: 'Eat', emoji: 'plate', symbolId: 'eat_,_to', symbolSource: 'mulberry', photoUrl: mulberry('eat_,_to'), category: 'core', colorType: 'verb', motorIndex: 10 },
  { id: 'c-12', label: 'Drink', speechText: 'Drink', emoji: 'drink', symbolId: 'drink', symbolSource: 'mulberry', photoUrl: mulberry('drink'), category: 'core', colorType: 'verb', motorIndex: 11 },
  { id: 'c-13', label: 'Play', speechText: 'Play', emoji: 'dice', symbolId: 'play_,_to', symbolSource: 'mulberry', photoUrl: mulberry('play_,_to'), category: 'core', colorType: 'verb', motorIndex: 12 },
  { id: 'c-14', label: 'Help', speechText: 'Help me', emoji: 'sos', symbolId: 'help_,_to', symbolSource: 'mulberry', photoUrl: mulberry('help_,_to'), category: 'core', colorType: 'verb', motorIndex: 13, isFavorite: true },
  { id: 'c-15', label: 'Stop', speechText: 'Stop', emoji: 'stop', symbolId: 'backstop', symbolSource: 'mulberry', photoUrl: mulberry('backstop'), category: 'core', colorType: 'emergency', motorIndex: 14, isFavorite: true },
  { id: 'c-16', label: 'Wait', speechText: 'Wait please', emoji: 'timer', symbolId: 'wait_,_to', symbolSource: 'mulberry', photoUrl: mulberry('wait_,_to'), category: 'core', colorType: 'verb', motorIndex: 15 },

  // --- CORE MODIFIERS & ADJECTIVES (Blue) ---
  { id: 'c-17', label: 'More', speechText: 'More', emoji: 'plus', symbolId: 'more', symbolSource: 'mulberry', photoUrl: mulberry('more'), category: 'core', colorType: 'adjective', motorIndex: 16, isFavorite: true },
  { id: 'c-18', label: 'All Done', speechText: 'All done', emoji: 'finish', symbolId: 'finish', symbolSource: 'mulberry', photoUrl: mulberry('finish'), category: 'core', colorType: 'adjective', motorIndex: 17 },
  { id: 'c-19', label: "Don't", speechText: "Don't", emoji: 'no', symbolId: 'mistake_no_wrong', symbolSource: 'mulberry', photoUrl: mulberry('mistake_no_wrong'), category: 'core', colorType: 'adjective', motorIndex: 18 },
  { id: 'c-20', label: 'Yes', speechText: 'Yes', emoji: 'check', symbolId: 'good', symbolSource: 'mulberry', photoUrl: mulberry('good'), category: 'core', colorType: 'social', motorIndex: 19, isFavorite: true },
  { id: 'c-21', label: 'No', speechText: 'No', emoji: 'stop', symbolId: 'mistake_no_wrong', symbolSource: 'mulberry', photoUrl: mulberry('mistake_no_wrong'), category: 'core', colorType: 'emergency', motorIndex: 20, isFavorite: true },
  { id: 'c-22', label: 'Break', speechText: 'I need a break', emoji: 'couch', symbolId: 'break_,_to', symbolSource: 'mulberry', photoUrl: mulberry('break_,_to'), category: 'core', colorType: 'emergency', motorIndex: 21, isFavorite: true },
  { id: 'c-23', label: 'Please', speechText: 'Please', emoji: 'please', symbolId: 'communication_aid', symbolSource: 'mulberry', photoUrl: mulberry('communication_aid'), category: 'core', colorType: 'social', motorIndex: 22 },
  { id: 'c-24', label: 'What Next?', speechText: "What's next?", emoji: 'question', symbolId: 'what', symbolSource: 'mulberry', photoUrl: mulberry('what'), category: 'core', colorType: 'social', motorIndex: 23 },

  // --- FOOD CATEGORY (Orange/Coral) ---
  { id: 'f-1', label: 'Pizza', speechText: 'Pizza', emoji: 'pizza', symbolId: 'pizza', symbolSource: 'mulberry', photoUrl: mulberry('pizza'), category: 'food', colorType: 'noun', motorIndex: 24, isFavorite: true },
  { id: 'f-2', label: 'Mac & Cheese', speechText: 'Mac and cheese', emoji: 'cheese', symbolId: 'sandwich_cheese', symbolSource: 'mulberry', photoUrl: mulberry('sandwich_cheese'), category: 'food', colorType: 'noun', motorIndex: 25 },
  { id: 'f-3', label: 'Apple', speechText: 'Apple', emoji: 'apple', symbolId: 'apple', symbolSource: 'mulberry', photoUrl: mulberry('apple'), category: 'food', colorType: 'noun', motorIndex: 26 },
  { id: 'f-4', label: 'Sandwich', speechText: 'Sandwich', emoji: 'sandwich', symbolId: 'sandwich', symbolSource: 'mulberry', photoUrl: mulberry('sandwich'), category: 'food', colorType: 'noun', motorIndex: 27 },
  { id: 'f-5', label: 'Banana', speechText: 'Banana', emoji: 'banana', symbolId: 'banana', symbolSource: 'mulberry', photoUrl: mulberry('banana'), category: 'food', colorType: 'noun', motorIndex: 28 },
  { id: 'f-6', label: 'Crackers', speechText: 'Crackers', emoji: 'snack', symbolId: 'cracker', symbolSource: 'mulberry', photoUrl: mulberry('cracker'), category: 'food', colorType: 'noun', motorIndex: 29 },
  { id: 'f-7', label: 'Cookie', speechText: 'Cookie', emoji: 'cookie', symbolId: 'biscuit_chocolate_chip', symbolSource: 'mulberry', photoUrl: mulberry('biscuit_chocolate_chip'), category: 'food', colorType: 'noun', motorIndex: 30 },
  { id: 'f-8', label: 'Strawberries', speechText: 'Strawberries', emoji: 'strawberry', symbolId: 'strawberry', symbolSource: 'mulberry', photoUrl: mulberry('strawberry'), category: 'food', colorType: 'noun', motorIndex: 31 },

  // --- DRINKS ---
  { id: 'd-1', label: 'Water', speechText: 'Water', emoji: 'water', symbolId: 'water', symbolSource: 'mulberry', photoUrl: mulberry('water'), category: 'drinks', colorType: 'noun', motorIndex: 32, isFavorite: true },
  { id: 'd-2', label: 'Apple Juice', speechText: 'Apple juice', emoji: 'juice', symbolId: 'apple_juice', symbolSource: 'mulberry', photoUrl: mulberry('apple_juice'), category: 'drinks', colorType: 'noun', motorIndex: 33 },
  { id: 'd-3', label: 'Milk', speechText: 'Milk', emoji: 'milk', symbolId: 'milk', symbolSource: 'mulberry', photoUrl: mulberry('milk'), category: 'drinks', colorType: 'noun', motorIndex: 34 },
  { id: 'd-4', label: 'Smoothie', speechText: 'Smoothie', emoji: 'drink', symbolId: 'blender_drinks', symbolSource: 'mulberry', photoUrl: mulberry('blender_drinks'), category: 'drinks', colorType: 'noun', motorIndex: 35 },

  // --- ACTIVITIES ---
  { id: 'a-1', label: 'Tablet', speechText: 'Tablet', emoji: 'tablet', symbolId: 'touch_screen', symbolSource: 'mulberry', photoUrl: mulberry('touch_screen'), category: 'activities', colorType: 'noun', motorIndex: 36, isFavorite: true },
  { id: 'a-2', label: 'Playground', speechText: 'Playground', emoji: 'playground', symbolId: 'play_area', symbolSource: 'mulberry', photoUrl: mulberry('play_area'), category: 'activities', colorType: 'noun', motorIndex: 37 },
  { id: 'a-3', label: 'Read Book', speechText: 'Read book', emoji: 'book', symbolId: 'communication_book', symbolSource: 'mulberry', photoUrl: mulberry('communication_book'), category: 'activities', colorType: 'noun', motorIndex: 38 },
  { id: 'a-4', label: 'Drawing', speechText: 'Drawing', emoji: 'crayon️', symbolId: 'draw_,_to', symbolSource: 'mulberry', photoUrl: mulberry('draw_,_to'), category: 'activities', colorType: 'noun', motorIndex: 39 },
  { id: 'a-5', label: 'Music', speechText: 'Listen to music', emoji: 'music', symbolId: 'music', symbolSource: 'mulberry', photoUrl: mulberry('music'), category: 'activities', colorType: 'noun', motorIndex: 40 },
  { id: 'a-6', label: 'Blocks', speechText: 'Building blocks', emoji: 'lego', symbolId: 'lego', symbolSource: 'mulberry', photoUrl: mulberry('lego'), category: 'activities', colorType: 'noun', motorIndex: 41 },
  { id: 'a-7', label: 'Puzzles', speechText: 'Puzzles', emoji: 'puzzle', symbolId: 'jigsaw_puzzle', symbolSource: 'mulberry', photoUrl: mulberry('jigsaw_puzzle'), category: 'activities', colorType: 'noun', motorIndex: 42 },
  { id: 'a-8', label: 'Outside', speechText: 'Go outside', emoji: 'tree', symbolId: 'go_outside_,_to', symbolSource: 'mulberry', photoUrl: mulberry('go_outside_,_to'), category: 'activities', colorType: 'noun', motorIndex: 43 },

  // --- PLACES ---
  { id: 'p-1', label: 'Home', speechText: 'Home', emoji: 'home', symbolId: 'house', symbolSource: 'mulberry', photoUrl: mulberry('house'), category: 'places', colorType: 'noun', motorIndex: 44, isFavorite: true },
  { id: 'p-2', label: 'School', speechText: 'School', emoji: 'school', symbolId: 'school', symbolSource: 'mulberry', photoUrl: mulberry('school'), category: 'places', colorType: 'noun', motorIndex: 45 },
  { id: 'p-3', label: 'Park', speechText: 'Park', emoji: 'tree', symbolId: 'theme_park', symbolSource: 'mulberry', photoUrl: mulberry('theme_park'), category: 'places', colorType: 'noun', motorIndex: 46 },
  { id: 'p-4', label: 'Dentist', speechText: 'Dentist office', emoji: 'tooth', symbolId: 'dentist_1a', symbolSource: 'mulberry', photoUrl: mulberry('dentist_1a'), category: 'places', colorType: 'noun', motorIndex: 47 },
  { id: 'p-5', label: 'Doctor', speechText: "Doctor's office", emoji: 'doctor', symbolId: 'doctor_1a', symbolSource: 'mulberry', photoUrl: mulberry('doctor_1a'), category: 'places', colorType: 'noun', motorIndex: 48 },
  { id: 'p-6', label: 'Restaurant', speechText: 'Restaurant', emoji: 'plate', symbolId: 'cafe', symbolSource: 'mulberry', photoUrl: mulberry('cafe'), category: 'places', colorType: 'noun', motorIndex: 49 },
  { id: 'p-7', label: 'Store', speechText: 'Grocery store', emoji: 'cart', symbolId: 'shop', symbolSource: 'mulberry', photoUrl: mulberry('shop'), category: 'places', colorType: 'noun', motorIndex: 50 },
  { id: 'p-8', label: 'Car', speechText: 'Car', emoji: 'car', symbolId: 'car', symbolSource: 'mulberry', photoUrl: mulberry('car'), category: 'places', colorType: 'noun', motorIndex: 51 },

  // --- PEOPLE ---
  { id: 'pp-1', label: 'Mom', speechText: 'Mom', emoji: 'woman', symbolId: 'mum_parent', symbolSource: 'mulberry', photoUrl: mulberry('mum_parent'), category: 'people', colorType: 'noun', motorIndex: 52, isFavorite: true },
  { id: 'pp-2', label: 'Dad', speechText: 'Dad', emoji: 'man', symbolId: 'dad_parent', symbolSource: 'mulberry', photoUrl: mulberry('dad_parent'), category: 'people', colorType: 'noun', motorIndex: 53, isFavorite: true },
  { id: 'pp-3', label: 'Teacher', speechText: 'My teacher', emoji: 'person‍school', symbolId: 'teacher_1a', symbolSource: 'mulberry', photoUrl: mulberry('teacher_1a'), category: 'people', colorType: 'noun', motorIndex: 54 },
  { id: 'pp-4', label: 'Friend', speechText: 'My friend', emoji: 'friends', symbolId: 'good_person', symbolSource: 'mulberry', photoUrl: mulberry('good_person'), category: 'people', colorType: 'noun', motorIndex: 55 },
  { id: 'pp-5', label: 'Doctor', speechText: 'The doctor', emoji: 'doctor', symbolId: 'doctor_1a', symbolSource: 'mulberry', photoUrl: mulberry('doctor_1a'), category: 'people', colorType: 'noun', motorIndex: 56 },
  { id: 'pp-6', label: 'Dentist', speechText: 'The dentist', emoji: 'dentist', symbolId: 'dentist_1a', symbolSource: 'mulberry', photoUrl: mulberry('dentist_1a'), category: 'people', colorType: 'noun', motorIndex: 57 },

  // --- SENSORY ---
  { id: 's-1', label: 'Too Loud', speechText: 'It is too loud', emoji: 'sound', symbolId: 'noisy', symbolSource: 'mulberry', photoUrl: mulberry('noisy'), category: 'sensory', colorType: 'emergency', motorIndex: 58, isFavorite: true },
  { id: 's-2', label: 'Too Bright', speechText: 'It is too bright', emoji: 'sun', symbolId: 'bright_room', symbolSource: 'mulberry', photoUrl: mulberry('bright_room'), category: 'sensory', colorType: 'emergency', motorIndex: 59 },
  { id: 's-3', label: 'Headphones', speechText: 'I need my headphones', emoji: 'headphones', symbolId: 'headphones', symbolSource: 'mulberry', photoUrl: mulberry('headphones'), category: 'sensory', colorType: 'noun', motorIndex: 60, isFavorite: true },
  { id: 's-4', label: 'Weighted Blanket', speechText: 'I want my weighted blanket', emoji: 'bed️', symbolId: 'blanket', symbolSource: 'mulberry', photoUrl: mulberry('blanket'), category: 'sensory', colorType: 'noun', motorIndex: 61 },
  { id: 's-5', label: 'Quiet Room', speechText: 'I need a quiet place', emoji: 'quiet', symbolId: 'quiet', symbolSource: 'mulberry', photoUrl: mulberry('quiet'), category: 'sensory', colorType: 'emergency', motorIndex: 62 },
  { id: 's-6', label: 'Squishy Fidget', speechText: 'I want my fidget toy', emoji: 'toy', symbolId: 'squeeze_,_to', symbolSource: 'mulberry', photoUrl: mulberry('squeeze_,_to'), category: 'sensory', colorType: 'noun', motorIndex: 63 },

  // --- FEELINGS ---
  { id: 'fl-1', label: 'Happy', speechText: 'I am happy', emoji: 'happy', symbolId: 'happy_man', symbolSource: 'mulberry', photoUrl: mulberry('happy_man'), category: 'feelings', colorType: 'adjective', motorIndex: 64, isFavorite: true },
  { id: 'fl-2', label: 'Sad', speechText: 'I feel sad', emoji: 'sad', symbolId: 'sad_man', symbolSource: 'mulberry', photoUrl: mulberry('sad_man'), category: 'feelings', colorType: 'adjective', motorIndex: 65 },
  { id: 'fl-3', label: 'Calm', speechText: 'I feel calm', emoji: 'calm', symbolId: 'relax_,_to', symbolSource: 'mulberry', photoUrl: mulberry('relax_,_to'), category: 'feelings', colorType: 'adjective', motorIndex: 66 },
  { id: 'fl-4', label: 'Tired', speechText: 'I am tired', emoji: 'tired', symbolId: 'sleep_male_,_to', symbolSource: 'mulberry', photoUrl: mulberry('sleep_male_,_to'), category: 'feelings', colorType: 'adjective', motorIndex: 67 },
  { id: 'fl-5', label: 'Angry', speechText: 'I feel angry', emoji: 'angry', symbolId: 'angry_man', symbolSource: 'mulberry', photoUrl: mulberry('angry_man'), category: 'feelings', colorType: 'adjective', motorIndex: 68 },
  { id: 'fl-6', label: 'Scared', speechText: 'I am scared', emoji: 'scared', symbolId: 'afraid_man', symbolSource: 'mulberry', photoUrl: mulberry('afraid_man'), category: 'feelings', colorType: 'emergency', motorIndex: 69 },
  { id: 'fl-7', label: 'Hurt', speechText: 'Something hurts', emoji: 'hurt', symbolId: 'headache', symbolSource: 'mulberry', photoUrl: mulberry('headache'), category: 'feelings', colorType: 'emergency', motorIndex: 70, isFavorite: true },
  { id: 'fl-8', label: 'Toilet', speechText: 'I need to use the toilet', emoji: 'toilet', symbolId: 'toilet', symbolSource: 'mulberry', photoUrl: mulberry('toilet'), category: 'personal', colorType: 'noun', motorIndex: 71, isFavorite: true },
];

export const DEFAULT_QUICK_PHRASES: QuickPhrase[] = [
  { id: 'qp-1', text: 'I need a break.', emoji: 'couch', isEmergency: true, stickerSrc: '/assets/stickers/fav_quiet_break.webp' },
  { id: 'qp-2', text: 'Please help me.', emoji: 'sos', isEmergency: true, stickerSrc: '/assets/stickers/fav_help_sos.webp' },
  { id: 'qp-3', text: "I don't like that.", emoji: 'dislike', isEmergency: false },
  { id: 'qp-4', text: 'Stop.', emoji: 'stop', isEmergency: true, stickerSrc: '/assets/stickers/fav_stop.webp' },
  { id: 'qp-5', text: 'I want to go home.', emoji: 'home', isEmergency: false, stickerSrc: '/assets/stickers/home_house.webp' },
  { id: 'qp-6', text: "I'm hungry.", emoji: 'sandwich', isEmergency: false, stickerSrc: '/assets/stickers/fav_sandwich.webp' },
  { id: 'qp-7', text: "I'm tired.", emoji: 'tired', isEmergency: false, stickerSrc: '/assets/stickers/fav_rest_tired.webp' },
  { id: 'qp-8', text: 'Something hurts.', emoji: 'bandaid', isEmergency: true, stickerSrc: '/assets/stickers/caregiver_heart.webp' },
  { id: 'qp-9', text: "I'm okay.", emoji: 'happy', isEmergency: false, stickerSrc: '/assets/stickers/fav_happy.webp' },
  { id: 'qp-10', text: 'Not right now.', emoji: 'timer', isEmergency: false, stickerSrc: '/assets/stickers/timer_clock.webp' },
  { id: 'qp-11', text: "What's next?", emoji: 'question', isEmergency: false, stickerSrc: '/assets/stickers/schedule_calendar.webp' },
  { id: 'qp-12', text: 'Can you wait?', emoji: 'hand️', isEmergency: false, stickerSrc: '/assets/stickers/clock_time.webp' },
];

export const getQuickPhraseSticker = (phrase: {
  id?: string;
  text?: string;
  emoji?: string;
  stickerSrc?: string;
}): string | undefined => {
  if (phrase.stickerSrc) return phrase.stickerSrc;
  const id = phrase.id || '';
  const text = (phrase.text || '').toLowerCase();
  const emoji = (phrase.emoji || '').trim();

  if (id === 'qp-1' || text.includes('break') || text.includes('quiet') || emoji === 'couch') {
    return '/assets/stickers/fav_quiet_break.webp';
  }
  if (id === 'qp-2' || text.includes('help') || emoji === 'sos') {
    return '/assets/stickers/fav_help_sos.webp';
  }
  if (id === 'qp-4' || text.includes('stop') || emoji === 'stop') {
    return '/assets/stickers/fav_stop.webp';
  }
  if (id === 'qp-5' || text.includes('home') || text.includes('house') || emoji === 'home' || emoji === 'home') {
    return '/assets/stickers/home_house.webp';
  }
  if (id === 'qp-6' || text.includes('hungry') || text.includes('snack') || text.includes('eat') || emoji === 'sandwich') {
    return '/assets/stickers/fav_sandwich.webp';
  }
  if (id === 'qp-7' || text.includes('tired') || text.includes('sleep') || text.includes('rest') || emoji === 'tired' || emoji === 'sleep') {
    return '/assets/stickers/fav_rest_tired.webp';
  }
  if (id === 'qp-8' || text.includes('hurt') || text.includes('pain') || emoji === 'bandaid') {
    return '/assets/stickers/caregiver_heart.webp';
  }
  if (id === 'qp-9' || text.includes('okay') || text.includes('good') || text.includes('happy') || emoji === 'happy' || emoji === 'like') {
    return '/assets/stickers/fav_happy.webp';
  }
  if (id === 'qp-10' || text.includes('not right now') || text.includes('later') || text.includes('not now') || emoji === 'timer') {
    return '/assets/stickers/timer_clock.webp';
  }
  if (id === 'qp-11' || text.includes("what's next") || text.includes('what next') || emoji === 'question') {
    return '/assets/stickers/schedule_calendar.webp';
  }
  if (id === 'qp-12' || text.includes('wait') || emoji === 'hand️' || emoji === 'clock') {
    return '/assets/stickers/clock_time.webp';
  }
  if (text.includes('done') || text.includes('finish') || emoji === 'check' || emoji === 'check️') {
    return '/assets/stickers/task_done.webp';
  }
  if (text.includes('therapy') || emoji === 'brain') {
    return '/assets/stickers/therapy_brain.webp';
  }
  if (text.includes('water') || text.includes('drink')) return '/assets/stickers/fav_water.webp';
  if (text.includes('music')) return '/assets/stickers/fav_music.webp';
  if (text.includes('outside')) return '/assets/stickers/fav_outside.webp';
  if (text.includes('love')) return '/assets/stickers/fav_love_heart.webp';
  return undefined;
};

export const getFavoriteSentenceSticker = (fav: {
  id?: string;
  text?: string;
  emoji?: string;
  stickerSrc?: string;
}): string | undefined => {
  if (fav.stickerSrc) return fav.stickerSrc;
  const id = fav.id || '';
  const text = (fav.text || '').toLowerCase();
  const emoji = (fav.emoji || '').trim();

  if (id === 'fav-1' || text.includes('lego') || emoji === 'lego') return '/assets/stickers/fav_lego.webp';
  if (id === 'fav-2' || text.includes('bath') || emoji === 'bath') return '/assets/stickers/fav_bath.webp';
  if (id === 'fav-3' || (text.includes('hungry') && text.includes('snack')) || emoji === 'sandwich') return '/assets/stickers/fav_sandwich.webp';
  if (id === 'fav-4' || (text.includes('thirsty') || text.includes('water')) || emoji === 'water') return '/assets/stickers/fav_water.webp';
  if (id === 'fav-5' || text.includes('quiet break') || text.includes('sensory quiet') || emoji === 'couch') return '/assets/stickers/fav_quiet_break.webp';
  if (id === 'fav-6' || text.includes('help me') || emoji === 'sos') return '/assets/stickers/fav_help_sos.webp';
  if (id === 'fav-7' || text.includes('go outside') || emoji === 'tree') return '/assets/stickers/fav_outside.webp';
  if (id === 'fav-8' || text.includes('love you') || emoji === 'heart' || emoji === 'heart') return '/assets/stickers/fav_love_heart.webp';
  if (id === 'fav-9' || (text.includes('tired') && text.includes('rest')) || emoji === 'sleep') return '/assets/stickers/fav_rest_tired.webp';
  if (id === 'fav-10' || text.includes('listen to music') || emoji === 'headphones') return '/assets/stickers/fav_music.webp';
  if (id === 'fav-11' || text.includes('stop please') || text.includes('do not want this') || emoji === 'stop') return '/assets/stickers/fav_stop.webp';
  if (id === 'fav-12' || text.includes('happy') || emoji === 'happy') return '/assets/stickers/fav_happy.webp';
  if (text.includes('home') || emoji === 'home' || emoji === 'home') return '/assets/stickers/home_house.webp';
  if (text.includes('done') || text.includes('finish') || emoji === 'check') return '/assets/stickers/task_done.webp';
  if (text.includes('therapy') || emoji === 'brain') return '/assets/stickers/therapy_brain.webp';
  return undefined;
};

export const DEFAULT_FAVORITE_SENTENCES: FavoriteSentence[] = [
  { id: 'fav-1', text: 'I want to play lego', speechText: 'I want to play lego', emoji: 'lego', stickerSrc: '/assets/stickers/fav_lego.webp', usageCount: 14, isParentPinned: true, category: 'play' },
  { id: 'fav-2', text: 'I want to take a bath', speechText: 'I want to take a bath', emoji: 'bath', stickerSrc: '/assets/stickers/fav_bath.webp', usageCount: 11, isParentPinned: true, category: 'daily' },
  { id: 'fav-3', text: 'I am hungry, can I have a snack?', speechText: 'I am hungry, can I have a snack please', emoji: 'sandwich', stickerSrc: '/assets/stickers/fav_sandwich.webp', usageCount: 10, isParentPinned: true, category: 'requests' },
  { id: 'fav-4', text: 'I am thirsty, I want water', speechText: 'I am thirsty, I want some water please', emoji: 'water', stickerSrc: '/assets/stickers/fav_water.webp', usageCount: 9, isParentPinned: true, category: 'requests' },
  { id: 'fav-5', text: 'I need a sensory quiet break', speechText: 'I need a quiet break please', emoji: 'couch', stickerSrc: '/assets/stickers/fav_quiet_break.webp', usageCount: 8, isParentPinned: true, category: 'feelings' },
  { id: 'fav-6', text: 'Can you help me please?', speechText: 'Can you please help me right now', emoji: 'sos', stickerSrc: '/assets/stickers/fav_help_sos.webp', usageCount: 7, isParentPinned: true, category: 'requests' },
  { id: 'fav-7', text: 'I want to go outside', speechText: 'I want to go outside and play', emoji: 'tree', stickerSrc: '/assets/stickers/fav_outside.webp', usageCount: 6, isParentPinned: true, category: 'play' },
  { id: 'fav-8', text: 'I love you', speechText: 'I love you', emoji: 'heart', stickerSrc: '/assets/stickers/fav_love_heart.webp', usageCount: 6, isParentPinned: true, category: 'social' },
  { id: 'fav-9', text: 'I am tired, I want to rest', speechText: 'I am feeling tired and want to rest', emoji: 'sleep', stickerSrc: '/assets/stickers/fav_rest_tired.webp', usageCount: 5, isParentPinned: true, category: 'feelings' },
  { id: 'fav-10', text: 'I want to listen to music', speechText: 'I want to listen to calming music', emoji: 'headphones', stickerSrc: '/assets/stickers/fav_music.webp', usageCount: 4, isParentPinned: true, category: 'play' },
  { id: 'fav-11', text: 'I do not want this, stop please', speechText: 'I do not want this, please stop', emoji: 'stop', stickerSrc: '/assets/stickers/fav_stop.webp', usageCount: 4, isParentPinned: true, category: 'feelings' },
  { id: 'fav-12', text: 'I am happy!', speechText: 'I am feeling happy and good', emoji: 'happy', stickerSrc: '/assets/stickers/fav_happy.webp', usageCount: 3, isParentPinned: false, category: 'feelings' },
];

export const DEFAULT_ROUTINES: Routine[] = [
  {
    id: 'routine-school-prep',
    title: 'Getting Ready for School',
    category: 'morning',
    emoji: 'backpack',
    time: '7:00 AM – 8:00 AM',
    assignedDays: [1, 2, 3, 4, 5],
    firstThen: {
      first: 'Put on clothes & brush teeth',
      firstEmoji: 'tooth',
      then: 'Grab backpack & head to school',
      thenEmoji: 'bus',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'prep-1', title: 'Wake up & stretch', instruction: 'Gentle wake-up, open blinds, stretch arms and legs in bed', durationMin: 5, completed: false, emoji: 'clock' },
      { id: 'prep-2', title: 'Take shower & wash face', instruction: 'Warm soothing water, wash face, towel dry', durationMin: 15, completed: false, emoji: 'shower' },
      { id: 'prep-3', title: 'Get dressed for school', instruction: 'Put on comfortable school clothes and socks', durationMin: 10, completed: false, emoji: 'clothes' },
      { id: 'prep-4', title: 'Have breakfast & drink water', instruction: 'Healthy breakfast to fuel your brain', durationMin: 15, completed: false, emoji: 'pancake' },
      { id: 'prep-5', title: 'Brush teeth', instruction: 'Brush front, back, and tongue for 2 minutes, rinse clean', durationMin: 2, completed: false, emoji: 'tooth' },
      { id: 'prep-6', title: 'Pack backpack', instruction: 'Double-check folders, lunchbox, and water bottle', durationMin: 5, completed: false, emoji: 'backpack' },
      { id: 'prep-7', title: 'Go to school', instruction: 'Safe ride on bus or car with calm playlist', durationMin: 15, completed: false, emoji: 'bus' },
    ],
  },
  {
    id: 'routine-school-first-half',
    title: 'School Morning (1st Half)',
    category: 'school',
    emoji: 'school',
    time: '8:15 AM – 11:30 AM',
    assignedDays: [1, 2, 3, 4, 5],
    firstThen: {
      first: 'Finish morning classes & classwork',
      firstEmoji: 'books',
      then: 'Mid-morning recess & brain break',
      thenEmoji: 'playground',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'fh-1', title: 'Arrive at school & cubby', instruction: 'Hang jacket in locker/cubby, unpack morning binders', durationMin: 10, completed: false, emoji: 'school' },
      { id: 'fh-2', title: 'Morning circle & announcements', instruction: 'Sit at desk, greet teacher, active listening', durationMin: 15, completed: false, emoji: 'circle' },
      { id: 'fh-3', title: 'Class 1: Language Arts & Reading', instruction: 'Read chapter book, vocabulary notes, ask questions', durationMin: 50, completed: false, emoji: 'books' },
      { id: 'fh-4', title: 'Mid-morning recess & brain break', instruction: 'Fresh air, stretch, bathroom break, quick snack', durationMin: 20, completed: false, emoji: 'playground' },
      { id: 'fh-5', title: 'Class 2: Math & Problem Solving', instruction: 'Hands-on math problems and step-by-step logic', durationMin: 50, completed: false, emoji: 'math' },
    ],
  },
  {
    id: 'routine-school-second-half',
    title: 'School Afternoon (2nd Half)',
    category: 'school',
    emoji: 'sandwich',
    time: '11:30 AM – 3:15 PM',
    assignedDays: [1, 2, 3, 4, 5],
    firstThen: {
      first: 'Afternoon classes & pack up backpack',
      firstEmoji: 'art',
      then: 'School dismissal & go home',
      thenEmoji: 'bus',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'sh-1', title: 'Lunch break & social downtime', instruction: 'Eat nourishing lunch, drink water, talk with friends', durationMin: 40, completed: false, emoji: 'sandwich' },
      { id: 'sh-2', title: 'Class 3: Science & Exploration', instruction: 'Science lab exploration or nature observation', durationMin: 50, completed: false, emoji: 'science' },
      { id: 'sh-3', title: 'Class 4: Creative Arts / Elective', instruction: 'Art, music, or library project', durationMin: 45, completed: false, emoji: 'art' },
      { id: 'sh-4', title: 'Class 5: Review & Planner', instruction: 'Write down homework tasks, review lessons', durationMin: 30, completed: false, emoji: 'book' },
      { id: 'sh-5', title: 'Pack up & school dismissal', instruction: 'Pack homework folder into backpack, head home', durationMin: 15, completed: false, emoji: 'bus' },
    ],
  },
  {
    id: 'routine-home-evening',
    title: 'Home to Bedtime',
    category: 'after-school',
    emoji: 'home',
    time: '3:30 PM – 8:30 PM',
    assignedDays: [1, 2, 3, 4, 5],
    firstThen: {
      first: 'Finish homework sprint',
      firstEmoji: 'notes',
      then: 'Family dinner & free play',
      thenEmoji: 'soup',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'he-1', title: 'Shoes off & wash hands', instruction: 'Warm water and foamy bubbles', durationMin: 5, completed: false, emoji: 'soap' },
      { id: 'he-2', title: 'Afternoon snack & decompress', instruction: 'Crunchy snack, drink water, 20 min calm rest', durationMin: 25, completed: false, emoji: 'apple' },
      { id: 'he-3', title: 'Homework & study block', instruction: 'Complete school assignments with focus timer', durationMin: 30, completed: false, emoji: 'notes' },
      { id: 'he-4', title: 'Family dinner & unwind', instruction: 'Nourishing dinner, favorite conversation, and relax', durationMin: 45, completed: false, emoji: 'soup' },
      { id: 'he-5', title: 'Free play & special interests', instruction: 'LEGO, drawing, favorite hobby or calm play', durationMin: 30, completed: false, emoji: 'toy' },
      { id: 'he-6', title: 'Night hygiene & pajamas', instruction: 'Brush teeth, wash face, cozy pajamas on', durationMin: 15, completed: false, emoji: 'tooth' },
      { id: 'he-7', title: 'Bedtime story & lights out', instruction: 'Read favorite book, turn on soft light, restful sleep', durationMin: 20, completed: false, emoji: 'moon' },
    ],
  },
  {
    id: 'routine-morning',
    title: 'My Morning Routine',
    category: 'morning',
    emoji: 'sun',
    time: '7:30 AM',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    firstThen: {
      first: 'Brush teeth',
      firstEmoji: 'tooth',
      then: 'Tablet time (15 min)',
      thenEmoji: 'tablet',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'm-1', title: 'Wake up gently', instruction: 'Stretch and take 3 calm breaths', durationMin: 5, completed: false, emoji: 'clock' },
      { id: 'm-2', title: 'Bathroom', instruction: 'Use toilet and wash hands with soap', durationMin: 5, completed: false, emoji: 'toilet' },
      { id: 'm-3', title: 'Get dressed', instruction: 'Put on comfortable clothes and socks', durationMin: 5, completed: false, emoji: 'clothes' },
      { id: 'm-4', title: 'Brush teeth', instruction: 'Brush front, back, and tongue for 2 minutes', durationMin: 2, completed: false, emoji: 'tooth', sensoryNote: 'Use mild berry toothpaste' },
      { id: 'm-5', title: 'Eat breakfast', instruction: 'Enjoy pancakes, fruit, and milk', durationMin: 15, completed: false, emoji: 'pancake' },
      { id: 'm-6', title: 'Pack backpack', instruction: 'Put in water bottle, notebook, and comfort item', durationMin: 5, completed: false, emoji: 'backpack' },
      { id: 'm-7', title: 'Ready for the day', instruction: 'Shoes on and give high-five!', durationMin: 3, completed: false, emoji: 'shoes' },
    ],
  },
  {
    id: 'routine-bedtime',
    title: 'Bedtime Routine',
    category: 'bedtime',
    emoji: 'moon',
    time: '8:00 PM',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    firstThen: {
      first: 'Put on pajamas',
      firstEmoji: 'shorts',
      then: 'Bedtime story with Mom or Dad',
      thenEmoji: 'book',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'b-1', title: 'Warm bath or wash', instruction: 'Gentle warm water and soft towel', durationMin: 15, completed: false, emoji: 'bath' },
      { id: 'b-2', title: 'Put on pajamas', instruction: 'Soft, tagless cozy pajamas', durationMin: 5, completed: false, emoji: 'shorts' },
      { id: 'b-3', title: 'Brush teeth', instruction: 'Brush teeth before bed', durationMin: 2, completed: false, emoji: 'tooth' },
      { id: 'b-4', title: 'Read bedtime story', instruction: 'Pick one favorite storybook', durationMin: 10, completed: false, emoji: 'book' },
      { id: 'b-5', title: 'Dim lights & white noise', instruction: 'Turn on star nightlight', durationMin: 2, completed: false, emoji: 'star' },
      { id: 'b-6', title: 'Cozy in bed with dinosaur', instruction: 'Safe, warm, and rest time', durationMin: 5, completed: false, emoji: 'dino' },
    ],
  },
  {
    id: 'routine-school-kid',
    title: 'School Day Routine',
    category: 'school',
    emoji: 'backpack',
    time: '8:30 AM',
    assignedDays: [1, 2, 3, 4, 5], // Monday through Friday (School Days)
    firstThen: {
      first: 'Unpack backpack & morning work',
      firstEmoji: 'backpack',
      then: 'Recess & playground fun',
      thenEmoji: 'playground',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'sk-1', title: 'Arrive & unpack cubby', instruction: 'Hang up jacket, put lunchbox in bin, and take out folder', durationMin: 5, completed: false, emoji: 'backpack' },
      { id: 'sk-2', title: 'Morning circle & calendar', instruction: 'Sit on carpet, check schedule, and greeting with classmates', durationMin: 15, completed: false, emoji: 'circle' },
      { id: 'sk-3', title: 'Reading & phonics centers', instruction: 'Read picture book and practice sound cards', durationMin: 25, completed: false, emoji: 'book' },
      { id: 'sk-4', title: 'Snack & playground recess', instruction: 'Crunchy snack, bathroom break, and swing on the swings', durationMin: 25, completed: false, emoji: 'playground' },
      { id: 'sk-5', title: 'Math & counting shapes', instruction: 'Hands-on counting blocks and math game', durationMin: 25, completed: false, emoji: 'math' },
      { id: 'sk-6', title: 'Lunchtime in cafeteria', instruction: 'Eat sandwich, drink water, and quiet conversation', durationMin: 30, completed: false, emoji: 'sandwich' },
      { id: 'sk-7', title: 'Art & science exploration', instruction: 'Coloring, building, and nature discovery', durationMin: 30, completed: false, emoji: 'art' },
      { id: 'sk-8', title: 'Pack bag for dismissal', instruction: 'Zip up backpack, collect artwork, and line up safely', durationMin: 10, completed: false, emoji: 'shoes' },
    ],
  },
  {
    id: 'routine-school-teen',
    title: 'High School & Study Day',
    category: 'school',
    emoji: 'books',
    time: '8:15 AM',
    assignedDays: [1, 2, 3, 4, 5],
    firstThen: {
      first: 'Finish morning study block',
      firstEmoji: 'notes',
      then: 'Lunch & playlist recharge',
      thenEmoji: 'headphones',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'st-1', title: 'Check locker & daily schedule', instruction: 'Grab binders, calculator, and water bottle', durationMin: 5, completed: false, emoji: 'locker' },
      { id: 'st-2', title: 'Period 1 & 2 Focus classes', instruction: 'Active note taking, listen to lecture, ask questions', durationMin: 80, completed: false, emoji: 'notes' },
      { id: 'st-3', title: 'Sensory recharge break', instruction: 'Quiet library stretch, drink cold water, reset eyes', durationMin: 10, completed: false, emoji: 'water' },
      { id: 'st-4', title: 'Science lab & group work', instruction: 'Follow lab steps, collaborate on assignment', durationMin: 50, completed: false, emoji: 'science' },
      { id: 'st-5', title: 'Lunch & social downtime', instruction: 'Eat nourishing lunch, listen to music or chat with friends', durationMin: 40, completed: false, emoji: 'sandwich' },
      { id: 'st-6', title: 'Elective (Art / Tech / Gym)', instruction: 'Hands-on creative or movement block', durationMin: 50, completed: false, emoji: 'art' },
      { id: 'st-7', title: 'Pack locker & check planner', instruction: 'Note homework due dates and pack laptop', durationMin: 10, completed: false, emoji: 'laptop' },
      { id: 'st-8', title: 'Homework sprint (Pomodoro)', instruction: '25-minute focused study block with zero distractions', durationMin: 25, completed: false, emoji: 'timer' },
    ],
  },
  {
    id: 'routine-work-adult',
    title: 'Workday Focus & Flow',
    category: 'work',
    emoji: 'briefcase',
    time: '9:00 AM',
    assignedDays: [1, 2, 3, 4, 5],
    firstThen: {
      first: 'Deep work top priority task',
      firstEmoji: 'target',
      then: 'Coffee walk & fresh air break',
      thenEmoji: 'coffee',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'wa-1', title: 'Morning workspace calibration', instruction: 'Fill water, adjust lighting, review top 3 priorities for today', durationMin: 10, completed: false, emoji: 'coffee' },
      { id: 'wa-2', title: 'Deep work focus sprint #1', instruction: 'Distraction-free high-impact project execution (headphones on)', durationMin: 60, completed: false, emoji: 'target' },
      { id: 'wa-3', title: 'Hydrate & posture reset', instruction: 'Look 20 feet away, stretch shoulders, drink a full glass of water', durationMin: 5, completed: false, emoji: 'calm' },
      { id: 'wa-4', title: 'Team sync & async communication', instruction: 'Process key messages, update project status, unblock teammates', durationMin: 30, completed: false, emoji: 'message' },
      { id: 'wa-5', title: 'Nourishing lunch & screen-free walk', instruction: 'Step away from desk, eat mindful lunch, get fresh outdoor air', durationMin: 45, completed: false, emoji: 'salad' },
      { id: 'wa-6', title: 'Afternoon execution sprint #2', instruction: 'Secondary deliverables, documentation, code review or designs', durationMin: 60, completed: false, emoji: 'laptop' },
      { id: 'wa-7', title: 'Daily shutdown & tomorrow prep', instruction: 'Inbox zero, write tomorrow top 3 goals, close work tabs completely', durationMin: 15, completed: false, emoji: 'clipboard' },
    ],
  },
  {
    id: 'routine-afterschool-kid',
    title: 'After-School & Homework',
    category: 'after-school',
    emoji: 'home',
    time: '3:30 PM',
    assignedDays: [1, 2, 3, 4, 5],
    firstThen: {
      first: 'Homework & reading (20 min)',
      firstEmoji: 'book',
      then: 'Free LEGO or iPad play',
      thenEmoji: 'game',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'as-1', title: 'Shoes off & wash hands', instruction: 'Warm water and foamy bubbles', durationMin: 5, completed: false, emoji: 'soap' },
      { id: 'as-2', title: 'Crunchy afternoon snack', instruction: 'Fruit, cheese stick, or pretzels to recharge energy', durationMin: 15, completed: false, emoji: 'apple' },
      { id: 'as-3', title: 'Unpack bag & sign papers', instruction: 'Show caregiver today school papers and notes', durationMin: 5, completed: false, emoji: 'folder' },
      { id: 'as-4', title: 'Homework or reading time', instruction: 'Quiet 20-minute learning timer', durationMin: 20, completed: false, emoji: 'pencil' },
      { id: 'as-5', title: 'Free play & creative fun', instruction: 'LEGO, drawing, or iPad free time', durationMin: 30, completed: false, emoji: 'toy' },
    ],
  },
  {
    id: 'routine-selfcare-adult',
    title: 'Adult Evening Reset',
    category: 'evening',
    emoji: 'couch',
    time: '6:30 PM',
    firstThen: {
      first: '15-minute quick living space tidy',
      firstEmoji: 'broom',
      then: 'Cozy reading or favorite hobby',
      thenEmoji: 'book',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'sc-1', title: 'Cook dinner & mindful nutrition', instruction: 'Wholesome evening meal and hydration', durationMin: 35, completed: false, emoji: 'soup' },
      { id: 'sc-2', title: '15-minute space reset', instruction: 'Wipe kitchen counter, clear clutter, start dishwasher', durationMin: 15, completed: false, emoji: 'broom' },
      { id: 'sc-3', title: 'Sensory decompression', instruction: 'Dim ambient lights, put on cozy loungewear, soft music', durationMin: 20, completed: false, emoji: 'candle' },
      { id: 'sc-4', title: 'Prep tomorrow essentials', instruction: 'Set out clothes, pack bag, set gentle wake-up alarm', durationMin: 10, completed: false, emoji: 'clock' },
      { id: 'sc-5', title: 'Unwind & restful sleep', instruction: 'Screens off 30 min before bed, read or journal', durationMin: 25, completed: false, emoji: 'moon' },
    ],
  },
  {
    id: 'routine-appointment',
    title: 'Dentist Visit Day',
    category: 'appointment',
    emoji: 'tooth',
    time: '2:00 PM',
    firstThen: {
      first: 'Finish dentist check-up',
      firstEmoji: 'tooth',
      then: 'Pick a sticker and playground time',
      thenEmoji: 'playground',
      completedFirst: false,
      completedThen: false,
    },
    steps: [
      { id: 'd-1', title: 'Pack sunglasses & fidget', instruction: 'Put comfort items in bag', durationMin: 5, completed: false, emoji: 'sunglasses️' },
      { id: 'd-2', title: 'Drive to dentist clinic', instruction: 'Listen to favorite train songs', durationMin: 15, completed: false, emoji: 'car' },
      { id: 'd-3', title: 'Wait in waiting room', instruction: 'Look at picture book or play quiet game', durationMin: 10, completed: false, emoji: 'couch' },
      { id: 'd-4', title: 'Dentist check-up', instruction: 'Sit in chair, wear sunglasses, count teeth', durationMin: 15, completed: false, emoji: 'tooth' },
      { id: 'd-5', title: 'Choose prize sticker', instruction: 'Pick any sticker from treasure box', durationMin: 3, completed: false, emoji: 'star' },
    ],
  },
];

export const DEFAULT_PLANS_CHANGED: PlansChangedState = {
  active: false,
  originalPlanTitle: 'Dentist Appointment at 2:00 PM',
  reason: 'The dental clinic had to close early today.',
  newPlanTitle: 'Picnic Lunch & Park Afternoon',
  calmingMessage: 'It is okay to feel surprised or upset when plans change. Take a slow breath. You are safe, and here is our new calm plan.',
  newSteps: [
    { title: 'Favorite pizza lunch at home', emoji: 'pizza', time: '12:30 PM' },
    { title: 'Play at the sunny playground swings', emoji: 'playground', time: '1:30 PM' },
    { title: 'Drawing and cozy world building', emoji: 'art', time: '3:00 PM' },
  ],
  relevantPhrases: [
    'Why did it change?',
    "I'm upset about this.",
    "I don't like this change.",
    'What happens now?',
    'Can we go home?',
    'Tell me what happened.',
    'I need a quiet break.',
  ],
};

export const DEFAULT_ADVENTURES: LifeAdventure[] = [
  {
    id: 'adv-dentist',
    title: 'Visiting the Dentist',
    category: 'Health & Care',
    emoji: 'tooth',
    stickerSrc: '/assets/stickers/adventure_dentist.webp',
    summary: 'See what happens during a regular dental check-up, practice what to say, and know what to expect.',
    steps: [
      { order: 1, title: 'Drive there & park', description: 'We ride in the car and arrive at the dentist building.', emoji: '/assets/stickers/car_ride.webp' },
      { order: 2, title: 'Check in at reception', description: 'Mom or Dad tells the receptionist we arrived. We get our name checked.', emoji: '/assets/stickers/clipboard_shutdown.webp' },
      { order: 3, title: 'Wait in the waiting room', description: 'We can sit, look at magazines, play with a fidget, or listen to headphones.', emoji: '/assets/stickers/waiting_room_couch.webp', sensoryTip: 'Waiting room can have soft chatter. Headphones help!' },
      { order: 4, title: 'Meet the dentist & hygienist', description: 'A friendly helper calls your name with a warm smile.', emoji: '/assets/stickers/waving_hand_hello.webp' },
      { order: 5, title: 'Sit in the big recliner chair', description: 'The chair goes up and leans back like a spaceship! You can wear sunglasses for the overhead light.', emoji: '/assets/stickers/padded_recliner_chair.webp' },
      { order: 6, title: 'Open your mouth wide', description: 'The dentist counts your teeth with a tiny mirror on a little stick.', emoji: '/assets/stickers/open_mouth_wide.webp' },
      { order: 7, title: 'Dental tools & brushing', description: 'A soft electric toothbrush cleans your teeth with yummy berry toothpaste.', emoji: '/assets/stickers/toothbrush.webp', sensoryTip: 'The polisher makes a buzzing hum sound.' },
      { order: 8, title: 'Rinse with water', description: 'Sip water and swish, then spit into the little sink bowl.', emoji: '/assets/stickers/drink_water.webp' },
      { order: 9, title: 'All done & treasure box!', description: 'The dentist says great job! You pick a cool sticker or toy ring.', emoji: '/assets/stickers/toy_box.webp' },
      { order: 10, title: 'Head home feeling fresh', description: 'We walk back to the car and go home to celebrate.', emoji: '/assets/stickers/home_house.webp' },
    ],
    sensoryPreview: {
      sound: 'Dental polisher and suction tool make humming/whirring noises. You can wear your noise-canceling headphones!',
      light: 'There is a round light overhead so the doctor can see. Sunglasses protect your eyes.',
      people: 'The dentist wears a paper mask and gloves to keep teeth clean and safe.',
      touch: 'A small round mirror and soft spinning brush gently touch your teeth.',
      waiting: 'There may be 5 to 10 minutes in the waiting room before being called.',
      smells: 'Mint, bubblegum, or berry tooth-polish scent.',
      movement: 'The chair smoothly reclines backwards and raises up.',
    },
    thingsICanSay: [
      'I need a break.',
      'Stop please.',
      'That hurts.',
      'Can you wait?',
      'All done?',
      'I want sunglasses.',
    ],
    thingsICanAskFor: [
      'Can I hold my squishy toy?',
      'Can I wear my headphones?',
      'Can you tell me before you touch?',
      'Can we take a 1-minute pause?',
    ],
    whatHappensAfter: 'You get a shiny prize sticker from the treasure box and we go home to relax with your favorite activity!',
  },
  {
    id: 'adv-restaurant',
    title: 'Eating at a Restaurant',
    category: 'Community',
    emoji: 'plate',
    stickerSrc: '/assets/stickers/adventure_restaurant.webp',
    summary: 'Ordering yummy food, sitting at a table, waiting calmly, and enjoying a meal out.',
    steps: [
      { order: 1, title: 'Walk inside & see host', description: 'The host welcomes us and asks how many people.', emoji: '/assets/stickers/open_welcome_door.webp' },
      { order: 2, title: 'Find our table or booth', description: 'We sit in a comfy booth or chair.', emoji: '/assets/stickers/dining_table_booth.webp' },
      { order: 3, title: 'Look at the menu', description: 'We see pictures or words of pizza, fries, drinks, and desserts.', emoji: '/assets/stickers/restaurant_menu_book.webp' },
      { order: 4, title: 'Order food with server', description: 'We point to what we want or say it using our AAC tablet.', emoji: '/assets/stickers/speech_bubble.webp' },
      { order: 5, title: 'Wait for food to cook', description: 'Chefs are cooking fresh food in the kitchen. We can color or play a quiet game.', emoji: '/assets/stickers/timer_clock.webp' },
      { order: 6, title: 'Food arrives hot & tasty', description: 'The server brings our plates. We let hot food cool down if needed.', emoji: '/assets/stickers/pizza_slice.webp' },
      { order: 7, title: 'Eat and enjoy', description: 'Take bite-sized pieces and sip drink.', emoji: '/assets/stickers/cutlery_meal.webp' },
      { order: 8, title: 'Say thank you and leave', description: 'Mom or Dad pays the bill and we head out.', emoji: '/assets/stickers/waving_hand_hello.webp' },
    ],
    sensoryPreview: {
      sound: 'Dishes clinking, music, and background conversations.',
      light: 'Warm restaurant lighting, sometimes dim or cozy.',
      people: 'Servers walking between tables carrying food trays.',
      touch: 'Cloth or paper napkins, cool silverware.',
      waiting: 'Waiting about 15 minutes while food is prepared.',
      smells: 'Delicious scents of baked bread, cheese, and cooking sauces.',
      movement: 'Staying seated comfortably at the booth.',
    },
    thingsICanSay: [
      'I want this please.',
      'Water please.',
      'No thank you.',
      'More fries.',
      'I am all done.',
      'Can we leave soon?',
    ],
    thingsICanAskFor: [
      'Can I have crayons to draw?',
      'Can we sit in a booth away from speakers?',
      'Can I take a quick walk outside while waiting?',
    ],
    whatHappensAfter: 'We walk back outside into the fresh air with full bellies and head home!',
  },
  {
    id: 'adv-haircut',
    title: 'Getting a Haircut',
    category: 'Health & Care',
    emoji: 'scissors',
    stickerSrc: '/assets/stickers/adventure_haircut_salon.webp',
    summary: 'A predictable look at hair trimming, scissors, water spray, and sitting in the styling chair.',
    steps: [
      { order: 1, title: 'Enter the salon / barbershop', description: 'Smell of shampoo and mirrors all around.', emoji: '/assets/stickers/barbershop_pole.webp' },
      { order: 2, title: 'Put on hair cape', description: 'A smooth nylon cape snaps around your shoulders like a superhero cape!', emoji: '/assets/stickers/haircut_cape.webp' },
      { order: 3, title: 'Gentle water spray', description: 'Hairdresser spritzes a tiny bit of water to make hair damp and smooth.', emoji: '/assets/stickers/water_spray_bottle.webp' },
      { order: 4, title: 'Comb and snip', description: 'Scissors make gentle "snip-snip" sounds as they trim ends.', emoji: '/assets/stickers/adventure_haircut_salon.webp' },
      { order: 5, title: 'Brush off loose hairs', description: 'A soft fluffy brush tickles your neck to sweep tiny hairs away.', emoji: '/assets/stickers/barber_neck_brush.webp' },
      { order: 6, title: 'Check in the big mirror', description: 'Look how sharp and neat you look!', emoji: '/assets/stickers/salon_hand_mirror.webp' },
      { order: 7, title: 'Take off cape & celebrate', description: 'All done and feeling fresh!', emoji: '/assets/stickers/reward_trophy.webp' },
    ],
    sensoryPreview: {
      sound: 'Snip-snip of scissors, quiet buzzing of clippers if used, blow dryer hum.',
      light: 'Bright vanity mirrors with lightbulbs.',
      touch: 'Cape around neck, hair comb lightly touching scalp, water mist.',
      waiting: 'Sitting still for about 10-15 minutes.',
      smells: 'Clean fruity shampoo scent.',
      movement: 'Swiveling styling chair.',
    },
    thingsICanSay: [
      'Please stop.',
      'I need a break.',
      'It tickles!',
      'No buzzer please.',
      'All done?',
    ],
    thingsICanAskFor: [
      'Can I hold the comb first?',
      'Can I hold a towel instead of the cape?',
      'Can I watch a video on tablet while you trim?',
    ],
    whatHappensAfter: 'You get a cool sticker and wash your hands, ready for the rest of your day!',
  },
  {
    id: 'adv-doctor',
    title: 'Doctor Check-Up',
    category: 'Health & Care',
    emoji: 'doctor',
    stickerSrc: '/assets/stickers/adventure_doctor_checkup.webp',
    summary: 'Measuring height, checking heartbeat with a stethoscope, and getting healthy advice.',
    steps: [
      { order: 1, title: 'Arrive at clinic', description: 'Walk into doctor office with caregiver.', emoji: '/assets/stickers/medical_clinic_building.webp' },
      { order: 2, title: 'Height and weight scale', description: 'Step on the scale and see how tall you grew!', emoji: '/assets/stickers/clinic_height_scale.webp' },
      { order: 3, title: 'Exam room & paper bed', description: 'Sit on the examination table with crunchy paper.', emoji: '/assets/stickers/doctor_exam_bed.webp' },
      { order: 4, title: 'Listen to heartbeat', description: 'Doctor warms stethoscope and listens to chest: thump-thump!', emoji: '/assets/stickers/stethoscope.webp' },
      { order: 5, title: 'Look in ears and throat', description: 'Doctor looks with a friendly little light.', emoji: '/assets/stickers/doctor_ear_light.webp' },
      { order: 6, title: 'High five & reward sticker', description: 'You did fantastic, healthy and strong!', emoji: '/assets/stickers/star_gold.webp' },
    ],
    sensoryPreview: {
      sound: 'Quiet room with occasional paper rustle.',
      light: 'Standard indoor clinic room lighting.',
      touch: 'Cool stethoscope against chest, soft ear cone check.',
      waiting: 'Few minutes on exam table before doctor enters.',
      smells: 'Clean sanitizer scent.',
      movement: 'Stepping onto scale and sitting on exam table.',
    },
    thingsICanSay: ['Does this hurt?', 'Please tell me first.', 'I need a minute.', 'All done.'],
    thingsICanAskFor: ['Can Mom hold my hand?', 'Can I inspect the stethoscope first?'],
    whatHappensAfter: 'We get a cool sticker and reward star!',
  },
  {
    id: 'adv-pool',
    title: 'Swimming Pool Outing',
    category: 'Community',
    emoji: 'swim',
    stickerSrc: '/assets/stickers/adventure_swimming_pool.webp',
    summary: 'Changing into swimwear, shower rinse, walking on wet tiles, splashing, and pool safety.',
    steps: [
      { order: 1, title: 'Locker room change', description: 'Put on swimsuit, lock clothes in locker, and keep wristband.', emoji: '/assets/stickers/locker_schedule.webp' },
      { order: 2, title: 'Rinse in shower', description: 'Quick warm water shower before stepping out to the pool deck.', emoji: '/assets/stickers/shower_wash.webp' },
      { order: 3, title: 'Walk safely to shallow end', description: 'No running on wet tiles. Hold hands or walk calmly to pool steps.', emoji: '/assets/stickers/walking_pool_feet.webp' },
      { order: 4, title: 'Dip toes & get used to water', description: 'Sit on pool edge, splash feet, and feel the cool water temperature.', emoji: '/assets/stickers/ocean_wave.webp' },
      { order: 5, title: 'Put on goggles & floaties', description: 'Protect eyes from chlorine sting and wear arm floaties or vest.', emoji: '/assets/stickers/swim_goggles_floaties.webp' },
      { order: 6, title: 'Swim and play safely', description: 'Kick legs, float, paddle, and have fun playing in the water.', emoji: '/assets/stickers/adventure_swimming_pool.webp' },
      { order: 7, title: 'Dry off with big towel', description: 'Climb ladder, wrap up in warm fluffy towel, and head back to change.', emoji: '/assets/stickers/fluffy_beach_towel.webp' },
    ],
    sensoryPreview: {
      sound: 'Echoing room acoustics, children splashing, lifeguard whistles.',
      light: 'Reflections from pool water, overhead gym lights.',
      touch: 'Cool water on skin, wet swimsuit, tight goggle straps.',
      waiting: 'Waiting for lifeguard signal or lane turn.',
      smells: 'Pool chlorine and humid warm air.',
      movement: 'Buoyant floating and kicking in water.',
    },
    thingsICanSay: ['Too loud here.', 'Water is cold.', 'Need goggles.', 'I want to get out.', 'Need a towel.'],
    thingsICanAskFor: ['Can I hold onto the wall?', 'Can we swim in the quiet shallow end?', 'Can I take a break on the bench?'],
    whatHappensAfter: 'Warm shower, dry cozy clothes, and a nice snack on the ride home!',
  },
  {
    id: 'adv-cinema',
    title: 'Going to the Movies',
    category: 'Community',
    emoji: 'popcorn',
    stickerSrc: '/assets/stickers/adventure_movie_cinema.webp',
    summary: 'Buying tickets, buttery popcorn, walking into the dark theater, and watching on the giant screen.',
    steps: [
      { order: 1, title: 'Enter cinema lobby', description: 'See colorful movie posters and hear theater lobby chatter.', emoji: '/assets/stickers/boarding_ticket.webp' },
      { order: 2, title: 'Get popcorn & snacks', description: 'Smell warm butter, pick a drink, and carry popcorn carefully.', emoji: '/assets/stickers/adventure_movie_cinema.webp' },
      { order: 3, title: 'Walk down dim hallway', description: 'Follow carpeted hall to our auditorium room number.', emoji: '/assets/stickers/open_welcome_door.webp' },
      { order: 4, title: 'Find our comfy seats', description: 'Check seat numbers and sink into big plush velvet chairs.', emoji: '/assets/stickers/padded_recliner_chair.webp' },
      { order: 5, title: 'Lights dim & movie begins', description: 'Room gets dark and screen lights up. Put on ear protection if loud.', emoji: '/assets/stickers/movie_projector_screen.webp' },
      { order: 6, title: 'Enjoy show with popcorn', description: 'Whisper softly during movie and crunch delicious popcorn.', emoji: '/assets/stickers/adventure_movie_cinema.webp' },
      { order: 7, title: 'Credits roll & lights turn on', description: 'Lights slowly fade up. Gather trash and walk out safely.', emoji: '/assets/stickers/waving_hand_hello.webp' },
    ],
    sensoryPreview: {
      sound: 'Deep bass theater speakers, loud movie trailers, crowd reactions.',
      light: 'Very dark room with giant bright glowing projector screen.',
      touch: 'Velvet or leather movie seat, warm paper popcorn tub.',
      waiting: 'Preview trailers before the actual movie starts.',
      smells: 'Warm buttered popcorn and sweet candy counters.',
      movement: 'Sitting still in high-back recliner or theater seat.',
    },
    thingsICanSay: ['Too loud.', 'Need earplugs.', 'Bathroom break.', 'Want more popcorn.', 'Can we leave?'],
    thingsICanAskFor: ['Can I wear my sound-reducing headphones?', 'Can we sit in the back row?', 'Can I squeeze my calm fidget?'],
    whatHappensAfter: 'Step out into the daylight or evening air, talk about favorite movie scenes, and head home!',
  },
  {
    id: 'adv-bowling',
    title: 'Bowling with Friends',
    category: 'Community',
    emoji: 'bowling',
    stickerSrc: '/assets/stickers/adventure_bowling_alley.webp',
    summary: 'Renting bowling shoes, rolling the ball down the glossy lane, bumpers, and celebrating strikes.',
    steps: [
      { order: 1, title: 'Rent bowling shoes', description: 'Trade sneakers for special sliding bowling shoes at the counter.', emoji: '/assets/stickers/sneaker_shoes.webp' },
      { order: 2, title: 'Find our assigned lane', description: 'Walk to our lane number and see the scoring screen.', emoji: '/assets/stickers/adventure_bowling_alley.webp' },
      { order: 3, title: 'Pick a light bowling ball', description: 'Find a light ball with comfortable finger holes.', emoji: '/assets/stickers/bowling_ball_holes.webp' },
      { order: 4, title: 'Set up lane bumpers', description: 'Bumpers pop up so balls never get stuck in the gutter!', emoji: '/assets/stickers/bowling_lane_bumpers.webp' },
      { order: 5, title: 'Wait for your turn', description: 'Watch friends roll, cheer them on, and wait for your name on screen.', emoji: '/assets/stickers/timer_clock.webp' },
      { order: 6, title: 'Roll ball towards pins', description: 'Step up to line, swing arm gently, and roll ball towards pins: CRASH!', emoji: '/assets/stickers/bowling_pins_strike.webp' },
      { order: 7, title: 'High fives & score check', description: 'Celebrate knocking pins down and sit down for the next player.', emoji: '/assets/stickers/high_five_hands.webp' },
    ],
    sensoryPreview: {
      sound: 'Loud crashing bowling pins, ball rolling thunder on wood, arcade sounds.',
      light: 'Glowing neon lane arrows, colorful overhead score monitors.',
      touch: 'Heavy bowling ball with finger holes, slick bowling shoes.',
      waiting: 'Taking turns while other players roll.',
      smells: 'Shoe spray, pizza snack bar, bowling lane wax.',
      movement: 'Taking steps forward to swing and release bowling ball.',
    },
    thingsICanSay: ['My turn?', 'Too loud pins.', 'Heavy ball.', 'Need lighter ball.', 'Yay strike!'],
    thingsICanAskFor: ['Can I use the rolling ramp dragon?', 'Can we turn bumpers on?', 'Can I wear my ear defenders?'],
    whatHappensAfter: 'Switch back into comfy sneakers, wash hands, and celebrate a fun game!',
  },
  {
    id: 'adv-camping',
    title: 'Camping in Nature',
    category: 'Community',
    emoji: 'tent',
    stickerSrc: '/assets/stickers/adventure_camping_tent.webp',
    summary: 'Pitching a tent, sleeping in a sleeping bag, campfire smells, nighttime crickets, and nature sounds.',
    steps: [
      { order: 1, title: 'Arrive at campsite', description: 'Unload gear surrounded by tall trees and fresh pine scent.', emoji: '/assets/stickers/pine_trees_forest.webp' },
      { order: 2, title: 'Pitch the tent together', description: 'Unfold canvas, connect poles, and stake tent into the ground.', emoji: '/assets/stickers/adventure_camping_tent.webp' },
      { order: 3, title: 'Roll out sleeping bag', description: 'Lay out cozy sleeping pad and fluffy sleeping bag inside tent.', emoji: '/assets/stickers/camping_sleeping_bag.webp' },
      { order: 4, title: 'Explore nature trail', description: 'Walk forest path, spot pinecones, listen to birds chirping.', emoji: '/assets/stickers/hiking_trail_boots.webp' },
      { order: 5, title: 'Campfire & warm treats', description: 'Sit near safe campfire circle, roast marshmallows, and eat dinner.', emoji: '/assets/stickers/campfire_marshmallows.webp' },
      { order: 6, title: 'Star gazing with flashlight', description: 'Turn on flashlight, look up at glowing stars in the dark sky.', emoji: '/assets/stickers/evening_moon.webp' },
      { order: 7, title: 'Cozy sleep in tent', description: 'Zip tent closed, cuddle in sleeping bag, and fall asleep to crickets.', emoji: '/assets/stickers/bedtime_sleep.webp' },
    ],
    sensoryPreview: {
      sound: 'Crackling wood fire, wind through trees, night owls and crickets.',
      light: 'Bright outdoor daylight, transitioning to deep night with campfire glow and flashlights.',
      touch: 'Nylon tent fabric, sleeping bag zipper, rough tree bark.',
      waiting: 'Time spent setting up camp before playing.',
      smells: 'Woodsmoke, pine trees, outdoor campfire.',
      movement: 'Walking on uneven dirt paths and stepping into tent.',
    },
    thingsICanSay: ['Bug spray please.', 'Need flashlight.', 'Too dark.', 'Crickets are loud.', 'Cozy sleeping bag.'],
    thingsICanAskFor: ['Can I keep a small lantern on in the tent?', 'Can I sleep next to Mom/Dad?', 'Can we sit away from smoke?'],
    whatHappensAfter: 'Wake up to morning birds, eat camp breakfast, and pack up happy memories!',
  },
  {
    id: 'adv-museum',
    title: 'Visiting the Museum',
    category: 'Community',
    emoji: 'museum',
    stickerSrc: '/assets/stickers/adventure_museum_visit.webp',
    summary: 'Walking through grand halls, looking at fascinating exhibits, hands-on discovery rooms, and gift shop.',
    steps: [
      { order: 1, title: 'Enter grand museum doors', description: 'Walk up big stone steps into towering entrance hall.', emoji: '/assets/stickers/adventure_museum_visit.webp' },
      { order: 2, title: 'Get museum map & badge', description: 'Look at gallery map and pick which exhibits to see first.', emoji: '/assets/stickers/museum_paper_map.webp' },
      { order: 3, title: 'Walk through exhibit galleries', description: 'See dinosaur fossils, ancient statues, or space rockets.', emoji: '/assets/stickers/museum_dinosaur_fossil.webp' },
      { order: 4, title: 'Look with eyes, gentle touch', description: 'Most exhibits are behind glass to keep safe; hands-on rooms have signs.', emoji: '/assets/stickers/observing_magnifying_glass.webp' },
      { order: 5, title: 'Interactive discovery lab', description: 'Press buttons, pull levers, and test science puzzles.', emoji: '/assets/stickers/science_flask.webp' },
      { order: 6, title: 'Quiet bench break', description: 'Sit on museum bench, drink water, and rest walking legs.', emoji: '/assets/stickers/waiting_room_couch.webp' },
      { order: 7, title: 'Browse museum gift shop', description: 'Look at gemstone rocks, postcards, and fun science toys.', emoji: '/assets/stickers/shopping_cart.webp' },
    ],
    sensoryPreview: {
      sound: 'Echoing high-ceiling halls, quiet whispers, occasional video display audio.',
      light: 'Spotlights focused on glass cases, darker rooms for artifacts.',
      touch: 'Cool glass display cases, interactive touchscreens in hands-on areas.',
      waiting: 'Walking pace, taking time at each display.',
      smells: 'Polished stone, clean air-conditioned galleries.',
      movement: 'Lots of walking and standing to observe exhibits.',
    },
    thingsICanSay: ['Tired feet.', 'Can we sit down?', 'I want to see dinosaurs.', 'Can we go to hands-on room?', 'Gift shop time?'],
    thingsICanAskFor: ['Can I take a break on the bench?', 'Can I hold the map?', 'Can we go somewhere quieter?'],
    whatHappensAfter: 'Pick a small postcard or rock souvenir, head out into the fresh sunshine!',
  },
];

export const DEFAULT_SKILLS: LifeSkill[] = [
  {
    id: 'skill-teeth',
    title: 'Brush My Teeth',
    emoji: 'tooth',
    stickerSrc: '/assets/stickers/toothbrush.webp',
    category: 'hygiene',
    estimatedMin: 3,
    starsReward: 2,
    completedTimes: 0,
    steps: [
      { id: 1, title: 'Get toothbrush', instruction: 'Pick up your favorite toothbrush from cup', emoji: 'tooth', completed: false },
      { id: 2, title: 'Add toothpaste', instruction: 'Squeeze a pea-sized dot of toothpaste on bristles', emoji: 'go', completed: false },
      { id: 3, title: 'Turn on water & wet brush', instruction: 'Run tap for 1 second to wet bristles', emoji: 'water', completed: false },
      { id: 4, title: 'Brush top teeth', instruction: 'Brush front and back of top teeth gently', emoji: 'tooth', durationSec: 30, completed: false },
      { id: 5, title: 'Brush bottom teeth', instruction: 'Brush front and back of bottom teeth', emoji: 'tooth', durationSec: 30, completed: false },
      { id: 6, title: 'Rinse mouth & spit', instruction: 'Swish water and spit cleanly into sink', emoji: 'water', completed: false },
      { id: 7, title: 'Rinse brush & put away', instruction: 'Rinse bristles and put brush back in holder', emoji: 'star', completed: false },
    ],
  },
  {
    id: 'skill-hands',
    title: 'Wash My Hands',
    emoji: 'soap',
    stickerSrc: '/assets/stickers/soap_wash_hands.webp',
    category: 'hygiene',
    estimatedMin: 2,
    starsReward: 1,
    completedTimes: 0,
    steps: [
      { id: 1, title: 'Turn on warm water', instruction: 'Turn tap gently and feel warm water', emoji: 'water', completed: false },
      { id: 2, title: 'Wet both hands', instruction: 'Get palms and fingers wet', emoji: 'my', completed: false },
      { id: 3, title: 'Get 1 pump of soap', instruction: 'Press pump once for bubbly soap', emoji: 'soap', completed: false },
      { id: 4, title: 'Rub bubbles 20 seconds', instruction: 'Rub palms, back of hands, between fingers, and fingertips', emoji: 'bubbles', durationSec: 20, completed: false },
      { id: 5, title: 'Rinse all bubbles off', instruction: 'Rinse clean under water stream', emoji: 'water', completed: false },
      { id: 6, title: 'Dry with towel', instruction: 'Pat hands dry with clean towel until cozy and dry', emoji: 'hamper', completed: false },
    ],
  },
  {
    id: 'skill-dressed',
    title: 'Get Dressed for the Day',
    emoji: 'clothes',
    stickerSrc: '/assets/stickers/clothes_dressed.webp',
    category: 'dressing',
    estimatedMin: 5,
    starsReward: 2,
    completedTimes: 0,
    steps: [
      { id: 1, title: 'Take off pajamas', instruction: 'Place pajamas in hamper or on bed', emoji: 'shorts', completed: false },
      { id: 2, title: 'Put on clean underwear', instruction: 'Step in one foot at a time and pull up', emoji: 'clothes', completed: false },
      { id: 3, title: 'Put on shirt', instruction: 'Head through big hole, arms through sleeves', emoji: 'clothes', completed: false },
      { id: 4, title: 'Put on pants', instruction: 'Sit down, put one leg in each pant leg, stand and pull up', emoji: '/assets/stickers/pants_folded.webp', completed: false },
      { id: 5, title: 'Put on comfy socks', instruction: 'Pull socks over toes and heel', emoji: 'socks', completed: false },
    ],
  },
  {
    id: 'skill-backpack',
    title: 'Pack My Backpack',
    emoji: 'backpack',
    stickerSrc: '/assets/stickers/backpack_school.webp',
    category: 'preparation',
    estimatedMin: 4,
    starsReward: 2,
    completedTimes: 0,
    steps: [
      { id: 1, title: 'Open main zipper', instruction: 'Unzip backpack wide on table or floor', emoji: 'backpack', completed: false },
      { id: 2, title: 'Put in folder/notebook', instruction: 'Slide school folder in flat', emoji: 'folder', completed: false },
      { id: 3, title: 'Put in water bottle', instruction: 'Place tightly sealed water bottle in side pocket', emoji: '/assets/stickers/water_bottle.webp', completed: false },
      { id: 4, title: 'Pack comfort fidget', instruction: 'Place calm squishy or comfort toy in front pouch', emoji: 'toy', completed: false },
      { id: 5, title: 'Zip up completely', instruction: 'Pull zipper all the way shut', emoji: 'lock', completed: false },
    ],
  },
  {
    id: 'skill-snack',
    title: 'Make an Apple & Cracker Snack',
    emoji: 'apple',
    stickerSrc: '/assets/stickers/apple_snack.webp',
    category: 'eating',
    estimatedMin: 4,
    starsReward: 2,
    completedTimes: 0,
    steps: [
      { id: 1, title: 'Wash hands', instruction: 'Clean hands before touching food', emoji: 'soap', completed: false },
      { id: 2, title: 'Get a clean plate', instruction: 'Place plate on clean counter', emoji: 'plate', completed: false },
      { id: 3, title: 'Put 4 apple slices on plate', instruction: 'Arrange sweet apple slices', emoji: 'apple', completed: false },
      { id: 4, title: 'Add 6 crunchy crackers', instruction: 'Count crackers onto plate', emoji: 'snack', completed: false },
      { id: 5, title: 'Pour a cup of water', instruction: 'Fill cup half full with water', emoji: 'milk', completed: false },
      { id: 6, title: 'Carry carefully to table', instruction: 'Hold plate with two hands and sit down to enjoy', emoji: 'chair', completed: false },
    ],
  },
];

export const DEFAULT_DAILY_HABITS: DailyHabit[] = [
  {
    id: 'habit-water',
    title: 'Drink Water',
    emoji: 'water',
    stickerSrc: '/assets/stickers/drink_water.webp',
    category: 'health',
    completedToday: false,
    streakDays: 3,
    targetTimesPerDay: 4,
    timesCompletedToday: 1,
    encouragement: 'Refreshing cool water helps our brain, energy, and body feel great!',
  },
  {
    id: 'habit-shoes',
    title: 'Put Shoes Away',
    emoji: 'shoes',
    stickerSrc: '/assets/stickers/shoe_rack_tidy.webp',
    category: 'organization',
    completedToday: false,
    streakDays: 2,
    targetTimesPerDay: 1,
    timesCompletedToday: 0,
    encouragement: 'Shoes resting neatly by the doorway, ready for your next walk!',
  },
  {
    id: 'habit-jacket',
    title: 'Hang Up Coat or Jacket',
    emoji: 'coat',
    stickerSrc: '/assets/stickers/coat_on_hook.webp',
    category: 'organization',
    completedToday: true,
    streakDays: 4,
    targetTimesPerDay: 1,
    timesCompletedToday: 1,
    encouragement: 'Hanging up jackets keeps our room calm and tidy!',
  },
  {
    id: 'habit-backpack',
    title: 'Unpack Backpack',
    emoji: 'backpack',
    stickerSrc: '/assets/stickers/unpack_backpack.webp',
    category: 'organization',
    completedToday: false,
    streakDays: 1,
    targetTimesPerDay: 1,
    timesCompletedToday: 0,
    encouragement: 'Take out your lunchbox, water bottle, and school papers.',
  },
  {
    id: 'habit-hamper',
    title: 'Clothes in the Hamper',
    emoji: 'hamper',
    stickerSrc: '/assets/stickers/laundry_hamper.webp',
    category: 'self-care',
    completedToday: false,
    streakDays: 5,
    targetTimesPerDay: 1,
    timesCompletedToday: 0,
    encouragement: 'Pajamas and worn clothes into the laundry basket. Super helpful!',
  },
  {
    id: 'habit-breath',
    title: 'Peaceful Breath Break',
    emoji: 'calm',
    stickerSrc: '/assets/stickers/breathing_cloud.webp',
    category: 'self-care',
    completedToday: true,
    streakDays: 3,
    targetTimesPerDay: 1,
    timesCompletedToday: 1,
    encouragement: 'Pause and take three gentle belly breaths to relax your shoulders.',
  },
  {
    id: 'habit-kindness',
    title: 'Kind Action or Plant Care',
    emoji: 'plant',
    stickerSrc: '/assets/stickers/potted_plant.webp',
    category: 'kindness',
    completedToday: false,
    streakDays: 2,
    targetTimesPerDay: 1,
    timesCompletedToday: 0,
    encouragement: 'A gentle smile, helping hand, or giving water to a plant!',
  },
  {
    id: 'habit-snack',
    title: 'Eat a Healthy Snack',
    emoji: 'apple',
    stickerSrc: '/assets/stickers/apple_snack.webp',
    category: 'health',
    completedToday: false,
    streakDays: 2,
    targetTimesPerDay: 1,
    timesCompletedToday: 0,
    encouragement: 'A crisp apple, banana, crackers, or crunchy carrots!',
  },
];

export const DEFAULT_SOCIAL_STORIES: SocialStory[] = [
  {
    id: 'story-plans-change',
    title: 'When Plans Change',
    emoji: 'refresh',
    stickerSrc: '/assets/stickers/story_plans_change.webp',
    pages: [
      {
        pageNumber: 1,
        text: 'Sometimes we have a plan for our day. We know where we are going and what we will do.',
        emoji: '/assets/stickers/schedule_calendar.webp',
      },
      {
        pageNumber: 2,
        text: 'Sometimes something unexpected happens. A place might be closed, or someone might be sick.',
        emoji: '/assets/stickers/rain_cloud.webp',
      },
      {
        pageNumber: 3,
        text: 'When a plan changes, my body might feel surprised, sad, or angry. That is okay. All feelings are okay.',
        emoji: '/assets/stickers/caregiver_heart.webp',
      },
      {
        pageNumber: 4,
        text: 'I can take three deep breaths. I can ask my caregiver: "What happens now?"',
        emoji: '/assets/stickers/coping_lungs_breathing.webp',
      },
      {
        pageNumber: 5,
        text: 'Together, we will make a new plan. I am safe, and we can still have a good day.',
        emoji: '/assets/stickers/rainbow_weather.webp',
      },
    ],
    keyTakeaways: [
      'It is normal to feel upset when plans change.',
      'Taking deep breaths helps my body feel calm.',
      'My caregiver will always help me with the new plan.',
    ],
    suggestedPhrases: [
      'Why did it change?',
      'I feel surprised.',
      'I need a hug or quiet break.',
      "What is our new plan?",
    ],
  },
  {
    id: 'story-birthday',
    title: 'Going to a Birthday Party',
    emoji: 'birthday',
    stickerSrc: '/assets/stickers/story_birthday.webp',
    pages: [
      {
        pageNumber: 1,
        text: 'A birthday party is a celebration with games, cake, and friends.',
        emoji: '/assets/stickers/red_balloon.webp',
      },
      {
        pageNumber: 2,
        text: 'Parties can be noisy and full of movement. I can wear my headphones if the sounds are loud.',
        emoji: '/assets/stickers/teen_headphones.webp',
      },
      {
        pageNumber: 3,
        text: 'I can say "Happy Birthday" or give a card to the birthday child.',
        emoji: '/assets/stickers/birthday_gift_box.webp',
      },
      {
        pageNumber: 4,
        text: 'If I feel tired or overwhelmed, I can tell my caregiver: "I need a quiet break."',
        emoji: '/assets/stickers/waiting_room_couch.webp',
      },
      {
        pageNumber: 5,
        text: 'I can choose which games to join, eat yummy treats, and say goodbye when it is time to go.',
        emoji: '/assets/stickers/birthday_cake_slice.webp',
      },
    ],
    keyTakeaways: [
      'I can wear headphones if sounds are loud.',
      'I can take quiet breaks whenever I need one.',
      'I can play at my own comfortable pace.',
    ],
    suggestedPhrases: [
      'Happy birthday!',
      'I need a quiet break.',
      'Can I sit here please?',
      'I am ready to go home.',
    ],
  },
  {
    id: 'story-sharing',
    title: 'Taking Turns with Toys',
    emoji: 'friends',
    stickerSrc: '/assets/stickers/story_sharing.webp',
    pages: [
      {
        pageNumber: 1,
        text: 'Playing with toys like trains and blocks is lots of fun.',
        emoji: '/assets/stickers/toy_box.webp',
      },
      {
        pageNumber: 2,
        text: 'Sometimes a friend wants to play with the same toy. We can take turns.',
        emoji: '/assets/stickers/story_sharing.webp',
      },
      {
        pageNumber: 3,
        text: 'We can use a visual timer so we know when each turn ends.',
        emoji: '/assets/stickers/timer_clock.webp',
      },
      {
        pageNumber: 4,
        text: 'While I wait, I can play with another fun toy or watch my friend.',
        emoji: '/assets/stickers/jigsaw_puzzle.webp',
      },
      {
        pageNumber: 5,
        text: 'Taking turns helps everyone play together happily.',
        emoji: '/assets/stickers/star_gold.webp',
      },
    ],
    keyTakeaways: [
      'Taking turns means everyone gets time to play.',
      'Timers help me see how much time is left.',
      'Waiting is easier when I have another fun activity.',
    ],
    suggestedPhrases: [
      'Can I have a turn after you?',
      'Let us set a 3 minute timer.',
      'Here is your turn!',
      'My turn please.',
    ],
  },
];

export const DEFAULT_DAILY_CHECKINS: import('../types').DailyCheckInEntry[] = [
  {
    id: 'chk-1',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    timeSlot: 'morning',
    timestamp: Date.now() - 86400000 - 3600000 * 4,
    emotion: 'happy',
    energyLevel: 'just_right',
    activitiesDone: ['School Prep', 'Breakfast', 'Backpack check'],
    sensoryState: 'calm',
    wins: ['Wore tagless shirt without fuss', 'Used AAC greetings at bus'],
    kidsNotes: 'Felt good getting on bus.',
    therapyHighlight: 'Smooth morning transition with visual countdown.'
  },
  {
    id: 'chk-2',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    timeSlot: 'afternoon',
    timestamp: Date.now() - 86400000,
    emotion: 'tired',
    energyLevel: 'low',
    activitiesDone: ['Speech Therapy', 'OT Obstacle Course', 'Snack'],
    sensoryState: 'sensitive',
    wins: ['Tried weighted swing', 'Said "break please" when room got loud'],
    kidsNotes: 'Gym was loud but I put on green headphones.',
    therapyHighlight: 'Great self-advocacy using AAC break request in clinic.'
  },
  {
    id: 'chk-3',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    timeSlot: 'evening',
    timestamp: Date.now() - 86400000 + 3600000 * 4,
    emotion: 'calm',
    energyLevel: 'just_right',
    activitiesDone: ['Dinner', 'Bath Time', '2 Storybooks'],
    sensoryState: 'calm',
    wins: ['Ate carrots', 'Built LEGO tower with Mom'],
    kidsNotes: 'Had fun building spaceship.',
    therapyHighlight: 'Regulated well during evening wind-down.'
  },
  {
    id: 'chk-4',
    date: new Date().toISOString().split('T')[0],
    timeSlot: 'morning',
    timestamp: Date.now() - 3600000 * 3,
    emotion: 'excited',
    energyLevel: 'high',
    activitiesDone: ['Woke up', 'Pancake breakfast', 'Animal flashcards'],
    sensoryState: 'calm',
    wins: ['Practiced deep breaths', 'Brushed teeth for 2 full minutes'],
    kidsNotes: 'Excited for park time today.',
    therapyHighlight: 'High positive engagement during morning routine.'
  }
];

export const INITIAL_MEDICATIONS: MedicationReminder[] = [
  {
    id: 'med-multivitamin',
    name: 'Morning Multivitamin Gummy',
    totalQuantity: 42,
    dosage: 1,
    unit: 'gummy',
    frequency: 'daily',
    times: ['08:00'],
    instructions: 'Chew 1 gummy thoroughly with breakfast',
    emoji: 'candy',
    color: '#f59e0b',
    refillThreshold: 7,
    takenTimesToday: [],
    active: true,
  },
  {
    id: 'med-inhaler',
    name: 'Asthma Inhaler (Albuterol)',
    totalQuantity: 54,
    dosage: 2,
    unit: 'puffs',
    frequency: 'as_needed',
    times: ['08:00', '18:00'],
    instructions: 'Shake well, inhale 2 deep puffs slowly, and rinse mouth with water',
    emoji: 'lungs',
    color: '#0284c7',
    refillThreshold: 10,
    takenTimesToday: [],
    active: true,
  },
  {
    id: 'med-melatonin',
    name: 'Evening Calming Melatonin Drops',
    totalQuantity: 25,
    dosage: 1,
    unit: 'dropper',
    frequency: 'daily',
    times: ['20:00'],
    instructions: 'Take 30 minutes before sleep with half a cup of water',
    emoji: 'water',
    color: '#6366f1',
    refillThreshold: 5,
    takenTimesToday: [],
    active: true,
  },
];

export const INITIAL_MEDICATION_LOGS: MedicationDoseLog[] = [];

export const INITIAL_MOOD_JOURNAL_ENTRIES: MoodJournalEntry[] = [];

export const INITIAL_CYCLE_SETTINGS: CycleSettings = {
  enabled: true,
  averageCycleLength: 28,
  averagePeriodLength: 5,
  lastPeriodStartDate: new Date(Date.now() - 14 * 86400000).toISOString().split('T')[0], // Day 14
  trackSensoryAmplification: true,
  discreetMode: false,
  remindersEnabled: true,
};

export const INITIAL_CYCLE_LOGS: CycleDailyLog[] = [];

export const MOOD_META: Record<MoodJournalEmotion, { label: string; emoji: string; bg: string; text: string }> = {
  peaceful: { label: 'Peaceful', emoji: 'calm', bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-800' },
  content: { label: 'Content', emoji: 'happy', bg: 'bg-teal-50 border-teal-200', text: 'text-teal-800' },
  inspired: { label: 'Inspired', emoji: 'star', bg: 'bg-amber-50 border-amber-200', text: 'text-amber-800' },
  energized: { label: 'Energized', emoji: 'lightning', bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-800' },
  confident: { label: 'Confident', emoji: 'lion', bg: 'bg-orange-50 border-orange-200', text: 'text-orange-800' },
  grateful: { label: 'Grateful', emoji: 'please', bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-800' },
  focused: { label: 'Focused', emoji: 'target', bg: 'bg-sky-50 border-sky-200', text: 'text-sky-800' },
  reflective: { label: 'Reflective', emoji: 'think', bg: 'bg-indigo-50 border-indigo-200', text: 'text-indigo-800' },
  melancholic: { label: 'Melancholic', emoji: 'leaf', bg: 'bg-amber-50 border-amber-200', text: 'text-amber-900' },
  sensitive: { label: 'Sensitive', emoji: 'wheat', bg: 'bg-purple-50 border-purple-200', text: 'text-purple-800' },
  spacey: { label: 'Spacey', emoji: 'saturn', bg: 'bg-slate-100 border-slate-300', text: 'text-slate-800' },
  restless: { label: 'Restless', emoji: 'spiral', bg: 'bg-amber-50 border-amber-200', text: 'text-amber-800' },
  anxious: { label: 'Anxious', emoji: 'worried', bg: 'bg-rose-50 border-rose-200', text: 'text-rose-800' },
  overwhelmed: { label: 'Overwhelmed', emoji: 'wave', bg: 'bg-violet-50 border-violet-200', text: 'text-violet-800' },
  irritable: { label: 'Irritable', emoji: 'lightning', bg: 'bg-red-50 border-red-200', text: 'text-red-800' },
  exhausted: { label: 'Burnt Out', emoji: 'battery', bg: 'bg-slate-100 border-slate-300', text: 'text-slate-700' },
  sad: { label: 'Sad', emoji: 'rain', bg: 'bg-blue-50 border-blue-200', text: 'text-blue-800' },
  lonely: { label: 'Lonely', emoji: 'candle', bg: 'bg-indigo-50 border-indigo-200', text: 'text-indigo-800' },
  frustrated: { label: 'Frustrated', emoji: 'frustrated', bg: 'bg-rose-50 border-rose-200', text: 'text-rose-800' },
  other: { label: 'Other', emoji: 'think', bg: 'bg-purple-50 border-purple-200', text: 'text-purple-800' },
};

export const TRIGGER_META: Record<MoodTriggerCategory, { label: string; emoji: string }> = {
  sensory_overload: { label: 'Sensory Overload', emoji: 'overwhelmed' },
  bright_lights: { label: 'Bright Lights', emoji: 'light' },
  loud_noise: { label: 'Loud Noises', emoji: 'sound' },
  social_masking: { label: 'Social Masking Fatigue', emoji: 'mask' },
  social_battery_empty: { label: 'Social Battery Drained', emoji: 'battery_low' },
  conflict: { label: 'Conflict / Misunderstanding', emoji: 'lightning' },
  school_work_stress: { label: 'School / Work Demands', emoji: 'briefcase' },
  routine_change: { label: 'Unexpected Plan Change', emoji: 'refresh' },
  lack_of_sleep: { label: 'Poor Sleep / Insomnia', emoji: 'tired' },
  hormonal_cycle: { label: 'Hormonal / Cycle Shift', emoji: 'flower' },
  executive_dysfunction: { label: 'Task Paralysis / Brain Fog', emoji: 'spiral' },
  physical_pain: { label: 'Physical Discomfort / Pain', emoji: 'bandaid' },
  hunger_dehydration: { label: 'Hunger / Low Hydration', emoji: 'water' },
  unknown: { label: 'Not Sure / Mystery', emoji: 'shrug' },
};

export const COPING_META: Record<CopingStrategyUsed, { label: string; emoji: string }> = {
  quiet_sensory_break: { label: 'Quiet Sensory Break', emoji: 'couch' },
  noise_cancelling_headphones: { label: 'Noise-Cancelling', emoji: 'headphones' },
  deep_breathing: { label: 'Deep Breathing', emoji: 'lungs' },
  stimming_fidgeting: { label: 'Stimming / Fidget Toy', emoji: 'spiral' },
  weighted_blanket: { label: 'Weighted Blanket / Deep Pressure', emoji: 'bed' },
  journaling: { label: 'Journaling & Brain Dump', emoji: 'writing' },
  listening_to_music: { label: 'Calming Music / Audio', emoji: 'music' },
  walk_in_nature: { label: 'Walk in Nature', emoji: 'tree' },
  talking_to_someone: { label: 'Talk with Safe Person', emoji: 'message' },
  gaming_special_interest: { label: 'Special Interest / Gaming', emoji: 'game' },
  nap_rest: { label: 'Rest / Nap', emoji: 'sleep' },
  hydration_snack: { label: 'Water & Nutritious Snack', emoji: 'apple' },
};

export const DEFAULT_HELP_ALERT_PRESETS: HelpAlertPreset[] = [
  {
    id: 'need_help',
    label: 'I Need Help',
    sublabel: 'I need adult assistance right now',
    emoji: '',
    stickerSrc: '/assets/stickers/fav_help_sos.webp',
    iconName: 'need_help',
    colorClass: 'text-[#2D241E]',
    borderClass: 'border-[#FED676] hover:border-amber-400 bg-[#FEF9EE] hover:bg-[#FDF3DE]',
    ttsAnnouncement: 'I sent an alert asking for help right now.',
    priority: 'high',
  },
  {
    id: 'overwhelmed',
    label: "I'm Overwhelmed",
    sublabel: 'Sensory overload, too loud or bright',
    emoji: '',
    stickerSrc: '/assets/stickers/zap_family_demo.webp',
    iconName: 'overwhelmed',
    colorClass: 'text-[#2D241E]',
    borderClass: 'border-[#FED676] hover:border-amber-400 bg-[#FEF9EE] hover:bg-[#FDF3DE]',
    ttsAnnouncement: 'I sent an alert that I feel overwhelmed.',
    priority: 'high',
  },
  {
    id: 'need_break',
    label: 'I Need a Break',
    sublabel: 'Pause from activity or noise',
    emoji: '',
    stickerSrc: '/assets/stickers/hot_cocoa.webp',
    iconName: 'need_break',
    colorClass: 'text-[#2D241E]',
    borderClass: 'border-[#FED676] hover:border-amber-400 bg-[#FEF9EE] hover:bg-[#FDF3DE]',
    ttsAnnouncement: 'I sent an alert that I need a calm break.',
    priority: 'medium',
  },
  {
    id: 'love_hug',
    label: 'Send Love / Hug',
    sublabel: 'Thinking of you and safe',
    emoji: '',
    stickerSrc: '/assets/stickers/fav_love_heart.webp',
    iconName: 'love_hug',
    colorClass: 'text-[#2D241E]',
    borderClass: 'border-[#FED676] hover:border-amber-400 bg-[#FEF9EE] hover:bg-[#FDF3DE]',
    ttsAnnouncement: 'I sent a loving check-in to my caregiver.',
    priority: 'low',
  },
  {
    id: 'pickup_ready',
    label: 'Ready for Pickup / Home',
    sublabel: 'Ready to be picked up or go home',
    emoji: '',
    stickerSrc: '/assets/stickers/car_ride.webp',
    iconName: 'pickup_ready',
    colorClass: 'text-[#2D241E]',
    borderClass: 'border-[#FED676] hover:border-amber-400 bg-[#FEF9EE] hover:bg-[#FDF3DE]',
    ttsAnnouncement: 'I sent an alert that I am ready to go home.',
    priority: 'medium',
  },
  {
    id: 'hungry_thirsty',
    label: 'Hungry / Thirsty',
    sublabel: 'Need snack, meal or water',
    emoji: '',
    stickerSrc: '/assets/stickers/cutlery_meal.webp',
    iconName: 'hungry_thirsty',
    colorClass: 'text-[#2D241E]',
    borderClass: 'border-[#FED676] hover:border-amber-400 bg-[#FEF9EE] hover:bg-[#FDF3DE]',
    ttsAnnouncement: 'I sent an alert that I need food or water.',
    priority: 'medium',
  },
  {
    id: 'restroom',
    label: 'Need Restroom',
    sublabel: 'Need to use the bathroom',
    emoji: '',
    stickerSrc: '/assets/stickers/routine_toilet_restroom.webp',
    iconName: 'restroom',
    colorClass: 'text-[#2D241E]',
    borderClass: 'border-[#FED676] hover:border-amber-400 bg-[#FEF9EE] hover:bg-[#FDF3DE]',
    ttsAnnouncement: 'I sent an alert that I need the restroom.',
    priority: 'medium',
  },
  {
    id: 'task_done',
    label: 'Finished My Task!',
    sublabel: 'Done with my routine or schedule',
    emoji: '',
    stickerSrc: '/assets/stickers/task_done.webp',
    iconName: 'task_done',
    colorClass: 'text-[#2D241E]',
    borderClass: 'border-[#FED676] hover:border-amber-400 bg-[#FEF9EE] hover:bg-[#FDF3DE]',
    ttsAnnouncement: 'I sent an alert that I completed my task.',
    priority: 'low',
  },
];

export const DEFAULT_CAREGIVER_RESPONSES: CaregiverResponsePreset[] = [
  { id: 'good_job', label: "Great job!", text: "Super proud of you! Great job finishing your task!", emoji: '' },
  { id: 'im_here', label: "I'm here", text: "I'm here for you.", emoji: '' },
  { id: 'coming', label: "I'm coming", text: "I'm on my way.", emoji: '' },
  { id: 'okay', label: "Okay", text: "Okay, got your message.", emoji: '' },
  { id: 'give_minutes', label: "Give me a few minutes", text: "Give me a few minutes.", emoji: '' },
  { id: 'love_you', label: "Love you", text: "Love you so much! Sending big hugs!", emoji: '' },
];


export const DEFAULT_CALM_STRATEGIES: CalmCopingStrategy[] = [
  {
    id: 'cs-1',
    title: 'Box Breathing Pacer',
    instruction: 'Inhale 4s, hold 4s, exhale 4s, hold 4s',
    emoji: 'lungs',
    category: 'breathing',
    durationMin: 3,
  },
  {
    id: 'cs-2',
    title: '5-4-3-2-1 Grounding',
    instruction: 'Notice 5 things to see, 4 to feel, 3 to hear, 2 to smell, 1 to taste',
    emoji: 'eyes',
    category: 'grounding',
    durationMin: 4,
  },
  {
    id: 'cs-3',
    title: 'Weighted Comfort / Deep Pressure',
    instruction: 'Use weighted dino toy or blanket across lap',
    emoji: 'dino',
    category: 'comfort',
    durationMin: 5,
  },
  {
    id: 'cs-4',
    title: 'Noise-Cancelling Headphones',
    instruction: 'Put on headphones to reduce loud environment sounds',
    emoji: 'headphones',
    category: 'sensory',
    durationMin: 5,
  },
  {
    id: 'cs-5',
    title: 'Drink Cool Water & Gentle Stretch',
    instruction: 'Take slow sips of water and roll shoulders back',
    emoji: 'water',
    category: 'movement',
    durationMin: 2,
  },
  {
    id: 'cs-6',
    title: 'Digital Fidget & Bubble Pop',
    instruction: 'Interact with satisfying pop bubbles and tactile switches',
    emoji: 'bubbles',
    category: 'sensory',
    durationMin: 3,
  },
  {
    id: 'cs-7',
    title: 'Squishy Sensory Squeeze Ball',
    instruction: 'Gently squeeze and release stress ball to release tension',
    emoji: 'circle',
    category: 'sensory',
    durationMin: 3,
  },
  {
    id: 'cs-8',
    title: 'Calming Sensory Tent Break',
    instruction: 'Rest inside cozy sensory nook with soft pillow and dim light',
    emoji: 'tent',
    category: 'comfort',
    durationMin: 5,
  },
  {
    id: 'cs-9',
    title: 'Sensory Chew Tool / Pendant',
    instruction: 'Oral sensory regulation with chewelry to calm your nervous system',
    emoji: 'necklace',
    category: 'sensory',
    durationMin: 3,
  },
];

export const DEFAULT_BREATHING_PACER_CONFIG: BreathingPacerConfig = {
  pattern: 'box_4_4_4_4',
  inhaleSec: 4,
  holdSec: 3,
  exhaleSec: 4,
  pauseSec: 1,
  soundTheme: 'chime',
};


