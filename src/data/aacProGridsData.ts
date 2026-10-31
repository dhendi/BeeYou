import { AACItem, AACFolder } from '../types';
import { resolveAacImageUrl } from '../services/symbolService';

/**
 * BeeYou Clinical AAC Pro Grids Data (Pro 60 & Pro 84)
 * 
 * Standardized Fitzgerald Key / Modified Fitzgerald Layouts
 * Inspired by clinical 60-location and 84-location core communication boards
 * (e.g. TouchChat, Proloquo, LAMP Words for Life).
 * 
 * Arranged systematically by grammatical column:
 * Pronouns/Questions -> Core Verbs -> Prepositions -> Descriptors -> Conjunctions/Negations -> Social -> Category Folders
 */

export const PRO_FOLDERS_60: Array<AACFolder> = [
  { id: 'folder-food', category: 'food', label: 'Food', stickerSrc: '/assets/stickers/aac_food.webp', symbolId: 'food', colorType: 'noun', description: 'Meals, snacks & treats' },
  { id: 'folder-drinks', category: 'drinks', label: 'Drinks', stickerSrc: '/assets/stickers/aac_drinks.webp', symbolId: 'drink', colorType: 'noun', description: 'Water, juice & milk' },
  { id: 'folder-activities', category: 'activities', label: 'Play & Fun', stickerSrc: '/assets/stickers/aac_activities.webp', symbolId: 'play_,_to', colorType: 'noun', description: 'Games, toys & hobbies' },
  { id: 'folder-places', category: 'places', label: 'Places', stickerSrc: '/assets/stickers/aac_places.webp', symbolId: 'house', colorType: 'noun', description: 'Home, school & park' },
  { id: 'folder-people', category: 'people', label: 'People', stickerSrc: '/assets/stickers/aac_people.webp', symbolId: 'good_person', colorType: 'subject', description: 'Family, friends & helpers' },
  { id: 'folder-feelings', category: 'feelings', label: 'Feelings', stickerSrc: '/assets/stickers/aac_feelings.webp', symbolId: 'happy_man', colorType: 'noun', description: 'Emotions & how I feel' },
  { id: 'folder-sensory', category: 'sensory', label: 'Sensory', stickerSrc: '/assets/stickers/aac_sensory.webp', symbolId: 'sensory_room', colorType: 'noun', description: 'Sensory needs & regulation' },
];

export const PRO_FOLDERS_84: Array<AACFolder> = [
  ...PRO_FOLDERS_60,
  { id: 'folder-clothes', category: 'clothes', label: 'Clothes', symbolId: 'clothes', colorType: 'noun', description: 'Shirts, pants & shoes' },
  { id: 'folder-school', category: 'school', label: 'School', symbolId: 'school', colorType: 'noun', description: 'Classroom & learning' },
];

const RAW_PRO_60_ITEMS: Array<Omit<AACItem, 'photoUrl'>> = [
  // 1. Pronouns / People / Questions (10 items)
  { id: 'pro60-i', label: 'I', speechText: 'I', emoji: 'i', category: 'core', colorType: 'subject', motorIndex: 0 },
  { id: 'pro60-you', label: 'You', speechText: 'You', emoji: 'you', category: 'core', colorType: 'subject', motorIndex: 1 },
  { id: 'pro60-he', label: 'He', speechText: 'He', emoji: 'boy', category: 'core', colorType: 'subject', motorIndex: 2 },
  { id: 'pro60-she', label: 'She', speechText: 'She', emoji: 'girl', category: 'core', colorType: 'subject', motorIndex: 3 },
  { id: 'pro60-we', label: 'We', speechText: 'We', emoji: 'we', category: 'core', colorType: 'subject', motorIndex: 4 },
  { id: 'pro60-they', label: 'They', speechText: 'They', emoji: 'person‍friends‍person', category: 'core', colorType: 'subject', motorIndex: 5 },
  { id: 'pro60-it', label: 'It', speechText: 'It', emoji: 'box', category: 'core', colorType: 'subject', motorIndex: 6 },
  { id: 'pro60-that', label: 'That', speechText: 'That', emoji: 'you', category: 'core', colorType: 'subject', motorIndex: 7 },
  { id: 'pro60-who', label: 'Who', speechText: 'Who', emoji: 'question', category: 'core', colorType: 'subject', motorIndex: 8 },
  { id: 'pro60-what', label: 'What', speechText: 'What', emoji: 'question', category: 'core', colorType: 'subject', motorIndex: 9 },

  // 2. Action Verbs (18 items)
  { id: 'pro60-want', label: 'Want', speechText: 'Want', emoji: 'my', category: 'core', colorType: 'verb', motorIndex: 10, grammars: { present: 'want', past: 'wanted', continuous: 'wanting', thirdPerson: 'wants' } },
  { id: 'pro60-need', label: 'Need', speechText: 'Need', emoji: 'alert', category: 'core', colorType: 'verb', motorIndex: 11, grammars: { present: 'need', past: 'needed', continuous: 'needing', thirdPerson: 'needs' } },
  { id: 'pro60-like', label: 'Like', speechText: 'Like', emoji: 'like', category: 'core', colorType: 'verb', motorIndex: 12, grammars: { present: 'like', past: 'liked', continuous: 'liking', thirdPerson: 'likes' } },
  { id: 'pro60-go', label: 'Go', speechText: 'Go', emoji: 'walk', category: 'core', colorType: 'verb', motorIndex: 13, grammars: { present: 'go', past: 'went', continuous: 'going', thirdPerson: 'goes' } },
  { id: 'pro60-come', label: 'Come', speechText: 'Come', emoji: 'run', category: 'core', colorType: 'verb', motorIndex: 14, grammars: { present: 'come', past: 'came', continuous: 'coming', thirdPerson: 'comes' } },
  { id: 'pro60-see', label: 'See', speechText: 'See', emoji: 'eyes', category: 'core', colorType: 'verb', motorIndex: 15, grammars: { present: 'see', past: 'saw', continuous: 'seeing', thirdPerson: 'sees' } },
  { id: 'pro60-look', label: 'Look', speechText: 'Look', emoji: 'search', category: 'core', colorType: 'verb', motorIndex: 16, grammars: { present: 'look', past: 'looked', continuous: 'looking', thirdPerson: 'looks' } },
  { id: 'pro60-get', label: 'Get', speechText: 'Get', emoji: 'fist', category: 'core', colorType: 'verb', motorIndex: 17, grammars: { present: 'get', past: 'got', continuous: 'getting', thirdPerson: 'gets' } },
  { id: 'pro60-make', label: 'Make', speechText: 'Make', emoji: 'tools️', category: 'core', colorType: 'verb', motorIndex: 18, grammars: { present: 'make', past: 'made', continuous: 'making', thirdPerson: 'makes' } },
  { id: 'pro60-do', label: 'Do', speechText: 'Do', emoji: 'lightning', category: 'core', colorType: 'verb', motorIndex: 19, grammars: { present: 'do', past: 'did', continuous: 'doing', thirdPerson: 'does' } },
  { id: 'pro60-have', label: 'Have', speechText: 'Have', emoji: 'friends', category: 'core', colorType: 'verb', motorIndex: 20, grammars: { present: 'have', past: 'had', continuous: 'having', thirdPerson: 'has' } },
  { id: 'pro60-can', label: 'Can', speechText: 'Can', emoji: 'strong', category: 'core', colorType: 'verb', motorIndex: 21 },
  { id: 'pro60-eat', label: 'Eat', speechText: 'Eat', emoji: 'plate', category: 'core', colorType: 'verb', motorIndex: 22, grammars: { present: 'eat', past: 'ate', continuous: 'eating', thirdPerson: 'eats' } },
  { id: 'pro60-drink', label: 'Drink', speechText: 'Drink', emoji: 'drink', category: 'core', colorType: 'verb', motorIndex: 23, grammars: { present: 'drink', past: 'drank', continuous: 'drinking', thirdPerson: 'drinks' } },
  { id: 'pro60-play', label: 'Play', speechText: 'Play', emoji: 'dice', category: 'core', colorType: 'verb', motorIndex: 24, grammars: { present: 'play', past: 'played', continuous: 'playing', thirdPerson: 'plays' } },
  { id: 'pro60-help', label: 'Help', speechText: 'Help', emoji: 'sos', category: 'core', colorType: 'verb', motorIndex: 25, grammars: { present: 'help', past: 'helped', continuous: 'helping', thirdPerson: 'helps' } },
  { id: 'pro60-stop', label: 'Stop', speechText: 'Stop', emoji: 'stop', category: 'core', colorType: 'verb', motorIndex: 26, grammars: { present: 'stop', past: 'stopped', continuous: 'stopping', thirdPerson: 'stops' } },
  { id: 'pro60-turn', label: 'Turn', speechText: 'Turn', emoji: 'refresh', category: 'core', colorType: 'verb', motorIndex: 27, grammars: { present: 'turn', past: 'turned', continuous: 'turning', thirdPerson: 'turns' } },

  // 3. Prepositions & Helpers (8 items)
  { id: 'pro60-in', label: 'In', speechText: 'In', emoji: 'inbox', category: 'core', colorType: 'adjective', motorIndex: 28 },
  { id: 'pro60-out', label: 'Out', speechText: 'Out', emoji: 'outbox', category: 'core', colorType: 'adjective', motorIndex: 29 },
  { id: 'pro60-on', label: 'On', speechText: 'On', emoji: 'on', category: 'core', colorType: 'adjective', motorIndex: 30 },
  { id: 'pro60-off', label: 'Off', speechText: 'Off', emoji: 'off', category: 'core', colorType: 'adjective', motorIndex: 31 },
  { id: 'pro60-up', label: 'Up', speechText: 'Up', emoji: '⬆️', category: 'core', colorType: 'adjective', motorIndex: 32 },
  { id: 'pro60-down', label: 'Down', speechText: 'Down', emoji: '⬇️', category: 'core', colorType: 'adjective', motorIndex: 33 },
  { id: 'pro60-to', label: 'To', speechText: 'To', emoji: 'arrow️', category: 'core', colorType: 'adjective', motorIndex: 34 },
  { id: 'pro60-with', label: 'With', speechText: 'With', emoji: 'link', category: 'core', colorType: 'adjective', motorIndex: 35 },

  // 4. Modifiers & Descriptors (10 items)
  { id: 'pro60-more', label: 'More', speechText: 'More', emoji: 'plus', category: 'core', colorType: 'adjective', motorIndex: 36 },
  { id: 'pro60-all-done', label: 'All done', speechText: 'All done', emoji: 'check', category: 'core', colorType: 'adjective', motorIndex: 37 },
  { id: 'pro60-good', label: 'Good', speechText: 'Good', emoji: 'star', category: 'core', colorType: 'adjective', motorIndex: 38 },
  { id: 'pro60-bad', label: 'Bad', speechText: 'Bad', emoji: 'dislike', category: 'core', colorType: 'adjective', motorIndex: 39 },
  { id: 'pro60-big', label: 'Big', speechText: 'Big', emoji: 'elephant', category: 'core', colorType: 'adjective', motorIndex: 40 },
  { id: 'pro60-little', label: 'Little', speechText: 'Little', emoji: 'mouse', category: 'core', colorType: 'adjective', motorIndex: 41 },
  { id: 'pro60-hot', label: 'Hot', speechText: 'Hot', emoji: 'fire', category: 'core', colorType: 'adjective', motorIndex: 42 },
  { id: 'pro60-cold', label: 'Cold', speechText: 'Cold', emoji: 'snow', category: 'core', colorType: 'adjective', motorIndex: 43 },
  { id: 'pro60-same', label: 'Same', speechText: 'Same', emoji: 'equal', category: 'core', colorType: 'adjective', motorIndex: 44 },
  { id: 'pro60-different', label: 'Different', speechText: 'Different', emoji: 'shuffle', category: 'core', colorType: 'adjective', motorIndex: 45 },

  // 5. Conjunctions & Negations (4 items)
  { id: 'pro60-and', label: 'And', speechText: 'And', emoji: '&', category: 'core', colorType: 'social', motorIndex: 46 },
  { id: 'pro60-because', label: 'Because', speechText: 'Because', emoji: 'light', category: 'core', colorType: 'social', motorIndex: 47 },
  { id: 'pro60-not', label: 'Not', speechText: 'Not', emoji: 'no', category: 'core', colorType: 'social', motorIndex: 48 },
  { id: 'pro60-dont', label: "Don't", speechText: "Don't", emoji: 'prohibited', category: 'core', colorType: 'verb', motorIndex: 49 },

  // 6. Social & Pragmatics (3 items)
  { id: 'pro60-yes', label: 'Yes', speechText: 'Yes', emoji: 'check', category: 'core', colorType: 'social', motorIndex: 50 },
  { id: 'pro60-no', label: 'No', speechText: 'No', emoji: 'cross', category: 'core', colorType: 'social', motorIndex: 51 },
  { id: 'pro60-please', label: 'Please', speechText: 'Please', emoji: 'please', category: 'core', colorType: 'social', motorIndex: 52 },
];

const RAW_ADDITIONAL_PRO_84_ITEMS: Array<Omit<AACItem, 'photoUrl'>> = [
  // Additional Subjects & Questions (4 items)
  { id: 'pro84-this', label: 'This', speechText: 'This', emoji: 'down', category: 'core', colorType: 'subject', motorIndex: 53 },
  { id: 'pro84-where', label: 'Where', speechText: 'Where', emoji: 'pin', category: 'core', colorType: 'subject', motorIndex: 54 },
  { id: 'pro84-when', label: 'When', speechText: 'When', emoji: 'clock', category: 'core', colorType: 'subject', motorIndex: 55 },
  { id: 'pro84-why', label: 'Why', speechText: 'Why', emoji: 'confused', category: 'core', colorType: 'subject', motorIndex: 56 },

  // Additional Verbs (7 items)
  { id: 'pro84-open', label: 'Open', speechText: 'Open', emoji: 'book', category: 'core', colorType: 'verb', motorIndex: 57, grammars: { present: 'open', past: 'opened', continuous: 'opening', thirdPerson: 'opens' } },
  { id: 'pro84-close', label: 'Close', speechText: 'Close', emoji: 'door', category: 'core', colorType: 'verb', motorIndex: 58, grammars: { present: 'close', past: 'closed', continuous: 'closing', thirdPerson: 'closes' } },
  { id: 'pro84-put', label: 'Put', speechText: 'Put', emoji: 'inbox', category: 'core', colorType: 'verb', motorIndex: 59, grammars: { present: 'put', past: 'put', continuous: 'putting', thirdPerson: 'puts' } },
  { id: 'pro84-take', label: 'Take', speechText: 'Take', emoji: 'outbox', category: 'core', colorType: 'verb', motorIndex: 60, grammars: { present: 'take', past: 'took', continuous: 'taking', thirdPerson: 'takes' } },
  { id: 'pro84-give', label: 'Give', speechText: 'Give', emoji: 'gift', category: 'core', colorType: 'verb', motorIndex: 61, grammars: { present: 'give', past: 'gave', continuous: 'giving', thirdPerson: 'gives' } },
  { id: 'pro84-feel', label: 'Feel', speechText: 'Feel', emoji: 'heart', category: 'core', colorType: 'verb', motorIndex: 62, grammars: { present: 'feel', past: 'felt', continuous: 'feeling', thirdPerson: 'feels' } },
  { id: 'pro84-say', label: 'Say', speechText: 'Say', emoji: 'message', category: 'core', colorType: 'verb', motorIndex: 63, grammars: { present: 'say', past: 'said', continuous: 'saying', thirdPerson: 'says' } },

  // Additional Prepositions & Spatial (4 items)
  { id: 'pro84-for', label: 'For', speechText: 'For', emoji: 'target', category: 'core', colorType: 'adjective', motorIndex: 64 },
  { id: 'pro84-here', label: 'Here', speechText: 'Here', emoji: 'pin', category: 'core', colorType: 'adjective', motorIndex: 65 },
  { id: 'pro84-there', label: 'There', speechText: 'There', emoji: 'you', category: 'core', colorType: 'adjective', motorIndex: 66 },
  { id: 'pro84-under', label: 'Under', speechText: 'Under', emoji: '⬇️', category: 'core', colorType: 'adjective', motorIndex: 67 },

  // Additional Modifiers (4 items)
  { id: 'pro84-fast', label: 'Fast', speechText: 'Fast', emoji: 'lightning', category: 'core', colorType: 'adjective', motorIndex: 68 },
  { id: 'pro84-slow', label: 'Slow', speechText: 'Slow', emoji: 'turtle', category: 'core', colorType: 'adjective', motorIndex: 69 },
  { id: 'pro84-again', label: 'Again', speechText: 'Again', emoji: 'repeat', category: 'core', colorType: 'adjective', motorIndex: 70 },
  { id: 'pro84-now', label: 'Now', speechText: 'Now', emoji: 'timer', category: 'core', colorType: 'adjective', motorIndex: 71 },

  // Additional Conjunctions (1 item)
  { id: 'pro84-but', label: 'But', speechText: 'But', emoji: 'warning️', category: 'core', colorType: 'social', motorIndex: 72 },

  // Additional Social & Pragmatics (2 items)
  { id: 'pro84-thank-you', label: 'Thank You', speechText: 'Thank you', emoji: 'please', category: 'core', colorType: 'social', motorIndex: 73 },
  { id: 'pro84-sorry', label: 'Sorry', speechText: 'Sorry', emoji: 'bow', category: 'core', colorType: 'social', motorIndex: 74 },
];

/**
 * 53 Clinical Core items for the Pro 60 Matrix
 * (Blended with 7 core folders = 60 total locations)
 */
export const PRO_60_CORE_ITEMS: AACItem[] = RAW_PRO_60_ITEMS.map((item) => ({
  ...item,
  photoUrl: resolveAacImageUrl({
    label: item.label,
    category: item.category,
  }),
}));

/**
 * 75 Clinical Core items for the Pro 84 Matrix
 * (Blended with 9 core folders = 84 total locations)
 */
export const PRO_84_CORE_ITEMS: AACItem[] = [
  ...PRO_60_CORE_ITEMS,
  ...RAW_ADDITIONAL_PRO_84_ITEMS.map((item) => ({
    ...item,
    photoUrl: resolveAacImageUrl({
      label: item.label,
      category: item.category,
    }),
  })),
];
