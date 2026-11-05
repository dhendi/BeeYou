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

export const DEFAULT_FAVORITE_SENTENCES: FavoriteSentence[] = [];

export const DEFAULT_ROUTINES: Routine[] = [];

export const DEFAULT_PLANS_CHANGED: PlansChangedState = {
  active: false,
  originalPlanTitle: '',
  reason: '',
  newPlanTitle: '',
  calmingMessage: '',
  newSteps: [],
  relevantPhrases: [],
};

export const DEFAULT_ADVENTURES: LifeAdventure[] = [];

export const DEFAULT_SPOTLIGHT_ADVENTURE: LifeAdventure = {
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
  },
  thingsICanSay: [
    'I need a quick break please.',
    'Can I wear my sunglasses?',
    'Can you tell me what tool this is?',
    'My tooth feels sensitive here.',
  ],
  thingsICanAskFor: [
    'Noise-canceling headphones',
    'Sunglasses for the light',
    'Hold a fidget squeeze toy',
    'Count down 5 seconds for each tooth',
  ],
  whatHappensAfter: 'We choose a prize sticker or small toy from the treasure chest, get a new toothbrush, and head home!',
};

export const DEFAULT_SKILLS: LifeSkill[] = [];

export const DEFAULT_DAILY_HABITS: DailyHabit[] = [];

export const DEFAULT_SOCIAL_STORIES: SocialStory[] = [];

export const DEFAULT_DAILY_CHECKINS: import('../types').DailyCheckInEntry[] = [];

export const INITIAL_MEDICATIONS: MedicationReminder[] = [];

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


export const DEFAULT_CALM_STRATEGIES: CalmCopingStrategy[] = [];

export const DEFAULT_BREATHING_PACER_CONFIG: BreathingPacerConfig = {
  pattern: 'box_4_4_4_4',
  inhaleSec: 4,
  holdSec: 3,
  exhaleSec: 4,
  pauseSec: 1,
  soundTheme: 'chime',
};


