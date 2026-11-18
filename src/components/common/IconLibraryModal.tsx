import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, X, Palette, Check, ImagePlus, Trash2 } from 'lucide-react';
import { RoutineStickerIcon } from '../icons/JournalStickers';
import { playChime } from '../../utils/audio';
import { useApp } from '../../context/AppContext';
import { optimizeImageFile } from '../../utils/mediaOptimizer';
import {
  TURTLE_SANCTUARY_ICONS,
  DINO_KINGDOM_ICONS,
  RIBBIT_POND_ICONS,
  STEAM_EXPRESS_ICONS,
  COSMIC_SPACE_ICONS,
  OCEAN_SPLASH_ICONS,
  FAIRYTALE_MAGIC_ICONS,
  RACING_SPEEDWAY_ICONS,
} from '../../data/themedIconsData';
import { uploadCustomIconToCloud } from '../../services/firebaseStorageService';
import { db } from '../../services/firebaseSync';
import { ref as dbRef, onValue } from 'firebase/database';
import { useModalFocus } from '../../hooks/useModalFocus';


export type ThemeIconCategory = 'turtle' | 'dinosaur' | 'frog' | 'train' | 'space' | 'ocean' | 'fantasy' | 'racing';

const UPLOADED_ICONS_STORAGE_KEY = 'beeyou_custom_uploaded_icons';

export interface UploadedCustomIcon {
  id: string;
  emoji: string;
  label: string;
  createdAt: number;
}

export function loadUploadedCustomIcons(): UploadedCustomIcon[] {
  try {
    const raw = localStorage.getItem(UPLOADED_ICONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUploadedCustomIcon(dataUrl: string, label: string): UploadedCustomIcon[] {
  const current = loadUploadedCustomIcons();
  const cleanLabel = label.trim() || 'Custom Icon';
  const existingIdx = current.findIndex((item) => item.emoji === dataUrl);
  let next: UploadedCustomIcon[];
  if (existingIdx >= 0) {
    next = [
      { ...current[existingIdx], label: cleanLabel, createdAt: Date.now() },
      ...current.filter((_, idx) => idx !== existingIdx),
    ];
  } else {
    const newItem: UploadedCustomIcon = {
      id: `custom-upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      emoji: dataUrl,
      label: cleanLabel,
      createdAt: Date.now(),
    };
    next = [newItem, ...current].slice(0, 40);
  }
  try {
    localStorage.setItem(UPLOADED_ICONS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // If localStorage is near quota, keep most recent 15
    try {
      localStorage.setItem(UPLOADED_ICONS_STORAGE_KEY, JSON.stringify(next.slice(0, 15)));
    } catch {}
  }
  return next;
}

export function removeUploadedCustomIcon(id: string): UploadedCustomIcon[] {
  const current = loadUploadedCustomIcons();
  const next = current.filter((item) => item.id !== id);
  try {
    localStorage.setItem(UPLOADED_ICONS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export interface LibraryIconItem {
  id: string;
  emoji: string;
  label: string;
  category: 'fun' | 'calm' | 'food' | 'daily' | 'uploaded' | ThemeIconCategory;
  keywords: string[];
  isUploaded?: boolean;
}

export const ICON_LIBRARY: LibraryIconItem[] = [
  // Fun & Play
  { id: 'art', emoji: 'art', label: 'Art & Crafts', category: 'fun', keywords: ['art', 'draw', 'paint', 'craft', 'color'] },
  { id: 'toys', emoji: 'toys', label: 'Toys & Teddy', category: 'fun', keywords: ['toy', 'teddy', 'play', 'bear', 'stuffed'] },
  { id: 'puzzle', emoji: 'puzzle', label: 'Puzzle & Blocks', category: 'fun', keywords: ['puzzle', 'fidget', 'block', 'lego', 'build'] },
  { id: 'playground', emoji: 'playground', label: 'Playground', category: 'fun', keywords: ['playground', 'swing', 'slide', 'park', 'recess'] },
  { id: 'tablet', emoji: 'tablet', label: 'Tablet & iPad', category: 'fun', keywords: ['tablet', 'ipad', 'screen', 'device', 'game'] },
  { id: 'games', emoji: 'games', label: 'Video Games', category: 'fun', keywords: ['game', 'controller', 'playstation', 'nintendo', 'gaming'] },
  { id: 'music', emoji: 'music', label: 'Music & Audio', category: 'fun', keywords: ['music', 'song', 'listen', 'sound', 'melody'] },
  { id: 'reading', emoji: 'reading', label: 'Story & Books', category: 'fun', keywords: ['book', 'read', 'story', 'literature'] },
  { id: 'science', emoji: 'science', label: 'Science Flask', category: 'fun', keywords: ['science', 'flask', 'experiment', 'lab', 'explore'] },
  { id: 'trophy', emoji: 'trophy', label: 'Reward Trophy', category: 'fun', keywords: ['trophy', 'reward', 'win', 'prize', 'success'] },
  { id: 'gold_star', emoji: 'gold_star', label: 'Gold Star Reward', category: 'fun', keywords: ['star', 'gold', 'reward', 'achievement', 'win'] },
  { id: 'target', emoji: 'target', label: 'Target / Focus Sprint', category: 'fun', keywords: ['target', 'bullseye', 'focus', 'deep work', 'goal', 'sprint'] },
  { id: 'bee_mascot', emoji: 'bee_mascot', label: 'Bee Mascot Companion', category: 'fun', keywords: ['bee', 'mascot', 'companion', 'cute'] },
  { id: 'rocket_ship', emoji: 'rocket_ship', label: "Today's Rocket Adventure", category: 'fun', keywords: ['rocket', 'adventure', 'space', 'ship'] },
  { id: 'balloons', emoji: 'balloons', label: 'Celebration', category: 'fun', keywords: ['party', 'balloon', 'fun', 'celebrate'] },

  // Calm & Sensory
  { id: 'quiet', emoji: 'quiet', label: 'Quiet Break', category: 'calm', keywords: ['break', 'quiet', 'couch', 'relax', 'fort', 'chill', 'sofa'] },
  { id: 'bubbles', emoji: 'bubbles', label: 'Fidget Bubbles', category: 'calm', keywords: ['fidget', 'bubble', 'sensory', 'squishy', 'pop'] },
  { id: 'headphones', emoji: 'headphones', label: 'Headphones', category: 'calm', keywords: ['headphone', 'audio', 'earmuffs', 'calm', 'decompress'] },
  { id: 'star', emoji: 'star', label: 'Mindful Calm', category: 'calm', keywords: ['star', 'calm', 'mindful', 'reset', 'peaceful'] },
  { id: 'breathe', emoji: 'breathe', label: 'Deep Breathing', category: 'calm', keywords: ['breathe', 'wind', 'air', 'inhale', 'exhale'] },
  { id: 'rest', emoji: 'rest', label: 'Evening Rest', category: 'calm', keywords: ['rest', 'night', 'moon', 'relax', 'bedtime'] },
  { id: 'bed', emoji: 'bed', label: 'Bed & Nap', category: 'calm', keywords: ['sleep', 'nap', 'bed', 'blanket', 'lie down'] },
  { id: 'bath', emoji: 'bath', label: 'Warm Bath', category: 'calm', keywords: ['bath', 'tub', 'water', 'bubbles', 'relax'] },
  { id: 'pet', emoji: 'pet', label: 'Pet Snuggle', category: 'calm', keywords: ['pet', 'dog', 'puppy', 'cat', 'snuggle', 'animal'] },
  { id: 'heart', emoji: 'heart', label: 'Gentle Comfort', category: 'calm', keywords: ['heart', 'love', 'comfort', 'care', 'safe'] },

  // Food & Drinks
  { id: 'pizza', emoji: 'pizza', label: 'Pizza Lunch', category: 'food', keywords: ['pizza', 'lunch', 'slice', 'dinner'] },
  { id: 'pancakes', emoji: 'pancakes', label: 'Pancakes', category: 'food', keywords: ['pancake', 'breakfast', 'syrup', 'fluffy'] },
  { id: 'sandwich', emoji: 'sandwich', label: 'Sandwich Meal', category: 'food', keywords: ['sandwich', 'lunch', 'bread', 'meal'] },
  { id: 'apple', emoji: 'apple', label: 'Apple Snack', category: 'food', keywords: ['apple', 'fruit', 'snack', 'healthy'] },
  { id: 'candy', emoji: 'candy', label: 'Treat / Candy', category: 'food', keywords: ['candy', 'sweet', 'treat', 'gummy'] },
  { id: 'meal', emoji: 'meal', label: 'Dinner Plate', category: 'food', keywords: ['dinner', 'plate', 'meal', 'food', 'fork', 'spoon'] },
  { id: 'drink', emoji: 'drink', label: 'Drink Cup', category: 'food', keywords: ['drink', 'cup', 'juice', 'soda', 'straw'] },
  { id: 'water', emoji: 'water', label: 'Drink Water', category: 'food', keywords: ['water', 'hydrate', 'thirst', 'drop'] },
  { id: 'cocoa', emoji: 'cocoa', label: 'Warm Cocoa', category: 'food', keywords: ['cocoa', 'hot chocolate', 'tea', 'warm drink'] },

  // Daily & Places
  { id: 'wakeup', emoji: 'wakeup', label: 'Wake Up Clock', category: 'daily', keywords: ['wake', 'alarm', 'clock', 'morning', 'time'] },
  { id: 'teeth', emoji: 'teeth', label: 'Brush Teeth', category: 'daily', keywords: ['teeth', 'brush', 'toothbrush', 'paste'] },
  { id: 'clothes', emoji: 'clothes', label: 'Get Dressed', category: 'daily', keywords: ['clothes', 'dress', 'shirt', 'pants'] },
  { id: 'wash', emoji: 'wash', label: 'Wash Hands', category: 'daily', keywords: ['wash', 'soap', 'clean', 'hands', 'sink'] },
  { id: 'shower', emoji: 'shower', label: 'Shower Wash', category: 'daily', keywords: ['shower', 'clean', 'water', 'wash'] },
  { id: 'shoes', emoji: 'shoes', label: 'Put on Shoes', category: 'daily', keywords: ['shoe', 'sneaker', 'feet', 'outside'] },
  { id: 'backpack', emoji: 'backpack', label: 'Backpack', category: 'daily', keywords: ['backpack', 'bag', 'school', 'pack'] },
  { id: 'school', emoji: 'school', label: 'School Building', category: 'daily', keywords: ['school', 'class', 'classroom', 'building'] },
  { id: 'home_house', emoji: 'home_house', label: 'Home / House', category: 'daily', keywords: ['home', 'house', 'family', 'room', 'safe'] },
  { id: 'therapy_brain', emoji: 'therapy_brain', label: 'Therapy / Sensory OT', category: 'daily', keywords: ['therapy', 'brain', 'ot', 'sensory', 'session'] },
  { id: 'task_done', emoji: 'task_done', label: 'Task Done / All Done', category: 'daily', keywords: ['done', 'finish', 'completed', 'checkmark', 'task'] },
  { id: 'bus', emoji: 'bus', label: 'School Bus', category: 'daily', keywords: ['bus', 'ride', 'travel', 'commute'] },
  { id: 'car', emoji: 'car', label: 'Car Ride', category: 'daily', keywords: ['car', 'drive', 'trip', 'travel', 'ride'] },
  { id: 'dentist', emoji: 'dentist', label: 'Dentist Visit', category: 'daily', keywords: ['dentist', 'dental', 'teeth', 'clinic'] },
  { id: 'doctor', emoji: 'doctor', label: 'Doctor Visit', category: 'daily', keywords: ['doctor', 'checkup', 'stethoscope', 'health'] },
  { id: 'haircut', emoji: 'haircut', label: 'Haircut', category: 'daily', keywords: ['haircut', 'scissors', 'barber', 'salon'] },
  { id: 'birthday', emoji: 'birthday', label: 'Birthday Party', category: 'daily', keywords: ['birthday', 'party', 'cake', 'celebrate'] },
  { id: 'plans_change', emoji: 'plans_change', label: 'Change of Plans', category: 'daily', keywords: ['change', 'switch', 'routine', 'plans'] },
  { id: 'sunshine', emoji: 'sunshine', label: 'Outdoor Sun', category: 'daily', keywords: ['sun', 'outside', 'weather', 'walk'] },
  { id: 'partly_cloudy', emoji: 'partly_cloudy', label: 'Partly Cloudy', category: 'daily', keywords: ['partly', 'cloudy', 'sun', 'weather', 'sky'] },
  { id: 'cloudy', emoji: 'cloudy', label: 'Cloudy / Overcast', category: 'daily', keywords: ['cloud', 'cloudy', 'overcast', 'gray', 'weather'] },
  { id: 'rain', emoji: 'rain', label: 'Rainy Weather', category: 'daily', keywords: ['rain', 'weather', 'cloud', 'storm'] },
  { id: 'snow', emoji: 'snow', label: 'Snow & Flurries', category: 'daily', keywords: ['snow', 'flurry', 'winter', 'cold', 'weather'] },
  { id: 'thunderstorm', emoji: 'thunderstorm', label: 'Thunderstorm', category: 'daily', keywords: ['thunder', 'storm', 'lightning', 'rain', 'weather'] },
  { id: 'windy', emoji: 'windy', label: 'Windy Weather', category: 'daily', keywords: ['wind', 'windy', 'breeze', 'weather', 'air'] },
  { id: 'fog_mist', emoji: 'fog_mist', label: 'Fog & Mist', category: 'daily', keywords: ['fog', 'mist', 'haze', 'quiet', 'weather'] },
  { id: 'rainbow_weather', emoji: 'rainbow_weather', label: 'Rainbow Sky', category: 'daily', keywords: ['rainbow', 'sky', 'calm', 'weather', 'sun'] },
  { id: 'folder', emoji: 'folder', label: 'Folder / Binder', category: 'daily', keywords: ['folder', 'binder', 'homework', 'papers'] },
  { id: 'writing', emoji: 'writing', label: 'Writing Class', category: 'daily', keywords: ['pencil', 'write', 'draw', 'homework', 'math'] },
  { id: 'meds', emoji: 'meds', label: 'Medication', category: 'daily', keywords: ['medicine', 'medication', 'pill', 'vitamin', 'health'] },
  { id: 'inhaler', emoji: 'inhaler', label: 'Inhaler / Lungs', category: 'daily', keywords: ['inhaler', 'lungs', 'breathe', 'puff', 'asthma'] },
  { id: 'laptop', emoji: 'laptop', label: 'Laptop / Computer', category: 'daily', keywords: ['laptop', 'computer', 'screen', 'tech', 'work', 'execution'] },
  { id: 'clipboard', emoji: 'clipboard', label: 'Clipboard / Checklist', category: 'daily', keywords: ['clipboard', 'list', 'check', 'shutdown', 'prep', 'task'] },
  { id: 'locker', emoji: 'locker', label: 'Locker / Filing Cabinet', category: 'daily', keywords: ['locker', 'cabinet', 'schedule', 'school', 'drawers'] },
  { id: 'pajamas', emoji: 'pajamas', label: 'Pajamas / Sleepwear', category: 'daily', keywords: ['pajama', 'pajamas', 'shorts', 'sleep', 'bedtime', 'clothes'] },
  { id: 'briefcase', emoji: 'briefcase', label: 'Work Briefcase', category: 'daily', keywords: ['briefcase', 'work', 'job', 'bag', 'office'] },

  // Adventures & Community
  { id: 'cart', emoji: 'cart', label: 'Supermarket / Grocery', category: 'daily', keywords: ['grocery', 'supermarket', 'store', 'shop', 'cart', 'market', 'shopping', 'buy'] },
  { id: 'plane', emoji: 'plane', label: 'Airplane / Airport', category: 'daily', keywords: ['plane', 'airplane', 'airport', 'flight', 'travel', 'trip', 'flying'] },
  { id: 'luggage', emoji: 'luggage', label: 'Travel Luggage', category: 'daily', keywords: ['luggage', 'suitcase', 'travel', 'trip', 'pack', 'vacation'] },
  { id: 'ticket', emoji: 'ticket', label: 'Boarding Pass / Ticket', category: 'daily', keywords: ['ticket', 'boarding', 'pass', 'movie', 'concert', 'flight', 'admission'] },
  { id: 'train', emoji: 'train', label: 'Train / Subway', category: 'daily', keywords: ['train', 'subway', 'metro', 'station', 'transit', 'ride'] },
  { id: 'zoo', emoji: 'zoo', label: 'Zoo & Animals', category: 'fun', keywords: ['zoo', 'animal', 'lion', 'safari', 'wildlife', 'pets'] },
  { id: 'library', emoji: 'library', label: 'Library & Reading', category: 'daily', keywords: ['library', 'books', 'quiet', 'borrow', 'study', 'read'] },
  { id: 'cinema', emoji: 'cinema', label: 'Movie Theater', category: 'fun', keywords: ['movie', 'theater', 'cinema', 'popcorn', 'film', 'show'] },
  { id: 'swim', emoji: 'swim', label: 'Swimming Pool', category: 'fun', keywords: ['swim', 'pool', 'swimming', 'water', 'splash'] },
  { id: 'beach', emoji: 'beach', label: 'Beach & Ocean', category: 'fun', keywords: ['beach', 'sand', 'ocean', 'sea', 'vacation', 'waves'] },
  { id: 'camp', emoji: 'camp', label: 'Camping & Tent', category: 'fun', keywords: ['camp', 'camping', 'tent', 'outdoors', 'nature', 'fire'] },
  { id: 'bowling', emoji: 'bowling', label: 'Bowling Alley', category: 'fun', keywords: ['bowling', 'pins', 'ball', 'strike', 'game'] },
  { id: 'ferris', emoji: 'ferris', label: 'Amusement Park', category: 'fun', keywords: ['amusement', 'carnival', 'ferris', 'wheel', 'fair', 'rides', 'park'] },
  { id: 'museum', emoji: 'museum', label: 'Museum Visit', category: 'fun', keywords: ['museum', 'art', 'history', 'exhibit', 'tour'] },
  { id: 'park', emoji: 'park', label: 'Park & Nature Walk', category: 'fun', keywords: ['park', 'tree', 'walk', 'nature', 'outside', 'trail'] },
  { id: 'post', emoji: 'post', label: 'Post Office & Mail', category: 'daily', keywords: ['mail', 'post', 'letter', 'package', 'stamp'] },
  { id: 'hotel', emoji: 'hotel', label: 'Hotel & Vacation Stay', category: 'daily', keywords: ['hotel', 'motel', 'vacation', 'stay', 'trip', 'travel'] },

  // New Table B Stickers
  { id: 'saturn', emoji: 'saturn', label: 'Planet Saturn', category: 'fun', keywords: ['saturn', 'planet', 'space', 'galaxy', 'astronomy', 'stars'] },
  { id: 'leaf', emoji: 'leaf', label: 'Autumn Leaf', category: 'calm', keywords: ['leaf', 'autumn', 'fall', 'nature', 'tree', 'foliage', 'season'] },
  { id: 'wave', emoji: 'wave', label: 'Ocean Waves', category: 'calm', keywords: ['wave', 'ocean', 'water', 'sea', 'surf', 'beach', 'calm'] },
  { id: 'battery', emoji: 'battery', label: 'Battery / Energy', category: 'calm', keywords: ['battery', 'energy', 'charge', 'power', 'stamina', 'level'] },
  { id: 'paw', emoji: 'paw', label: 'Pet Paw Print', category: 'fun', keywords: ['paw', 'print', 'dog', 'cat', 'pet', 'animal', 'footprint'] },
  { id: 'bone', emoji: 'bone', label: 'Dog Bone / Treat', category: 'fun', keywords: ['bone', 'treat', 'dog', 'pet', 'feed', 'snack'] },
  { id: 'tennis', emoji: 'tennis', label: 'Tennis Ball / Fetch', category: 'fun', keywords: ['tennis', 'ball', 'fetch', 'play', 'sport', 'game'] },
  { id: 'plant', emoji: 'plant', label: 'Potted Plant', category: 'calm', keywords: ['plant', 'potted', 'houseplant', 'garden', 'nature', 'kindness'] },
  { id: 'hamper', emoji: 'hamper', label: 'Laundry Hamper', category: 'daily', keywords: ['laundry', 'hamper', 'basket', 'clothes', 'wash', 'tidy', 'chore'] },
  { id: 'chocolate', emoji: 'chocolate', label: 'Chocolate Bar', category: 'food', keywords: ['chocolate', 'candy', 'treat', 'snack', 'sweet', 'craving'] },
  { id: 'quiet_voice', emoji: 'quiet_voice', label: 'Quiet Voice / Shh', category: 'calm', keywords: ['quiet', 'voice', 'shh', 'whisper', 'soft', 'silence'] },
  { id: 'bright_lights', emoji: 'bright_lights', label: 'Bright Lights Trigger', category: 'calm', keywords: ['light', 'bright', 'glare', 'sensory', 'lights', 'sun'] },
  { id: 'loud_noise', emoji: 'loud_noise', label: 'Loud Noise Sensitivity', category: 'calm', keywords: ['noise', 'loud', 'sound', 'auditory', 'ear', 'overload'] },
  { id: 'social_masking', emoji: 'social_masking', label: 'Social Masking Fatigue', category: 'calm', keywords: ['masking', 'social', 'pretend', 'theater', 'burnout', 'tired'] },
  { id: 'writing_journal', emoji: 'writing_journal', label: 'Writing & Reflection', category: 'daily', keywords: ['writing', 'write', 'journal', 'reflection', 'note', 'diary'] },
  { id: 'toilet_restroom', emoji: 'toilet_restroom', label: 'Toilet / Restroom', category: 'daily', keywords: ['toilet', 'bathroom', 'restroom', 'potty', 'wash'] },

  // Favorite Phrases & Requests
  { id: 'lego', emoji: 'lego', label: 'Lego / Building Blocks', category: 'fun', keywords: ['lego', 'brick', 'block', 'toy', 'build', 'play'] },
  { id: 'stop', emoji: 'stop', label: 'Stop Sign / Pause', category: 'calm', keywords: ['stop', 'halt', 'pause', 'wait', 'no', 'red'] },
  { id: 'sos_badge', emoji: 'sos_badge', label: 'SOS / Help Please', category: 'calm', keywords: ['help', 'sos', 'assist', 'need', 'emergency'] },
  { id: 'tree_outside', emoji: 'tree_outside', label: 'Go Outside / Tree', category: 'fun', keywords: ['outside', 'tree', 'nature', 'park', 'outdoor'] },
  { id: 'tired_rest', emoji: 'tired_rest', label: 'Tired / Rest', category: 'calm', keywords: ['tired', 'rest', 'sleep', 'bed', 'nap', 'sleepy'] },
  { id: 'happy_smile', emoji: 'happy_smile', label: 'I Am Happy', category: 'calm', keywords: ['happy', 'smile', 'joy', 'good', 'cheerful'] },

  // Wise Turtle Sanctuary Themed Stickers
  { id: 'turtle_mascot', emoji: 'turtle_mascot', label: 'Shelly the Wise Turtle (Mascot)', category: 'turtle', keywords: ['turtle', 'shelly', 'mascot', 'calm', 'guide', 'companion', 'peaceful'] },
  { id: 'turtle_swimming', emoji: 'turtle_swimming', label: 'Swimming Turtle (Pacing & Movement)', category: 'turtle', keywords: ['swim', 'swimming', 'turtle', 'pacing', 'slow', 'steady', 'exercise', 'movement'] },
  { id: 'turtle_lily_pads', emoji: 'turtle_lily_pads', label: 'Quiet Break Lily Pads', category: 'turtle', keywords: ['lily', 'pad', 'break', 'quiet', 'rest', 'pond', 'relax', 'calm'] },
  { id: 'turtle_pond_reeds', emoji: 'turtle_pond_reeds', label: 'Serene Lagoon & Reeds', category: 'turtle', keywords: ['reed', 'reeds', 'pond', 'lagoon', 'nature', 'sound', 'ambient', 'music', 'water'] },
  { id: 'turtle_river_stone', emoji: 'turtle_river_stone', label: 'Smooth River Worry Stone', category: 'turtle', keywords: ['stone', 'river', 'rock', 'worry', 'grounding', 'tactile', 'fidget', 'calm'] },
  { id: 'turtle_leaf_water_drop', emoji: 'turtle_leaf_water_drop', label: 'Leaf with Water Dewdrop', category: 'turtle', keywords: ['leaf', 'water', 'dewdrop', 'drop', 'drink', 'hydrate', 'thirst', 'nature'] },
  { id: 'turtle_welcome_sign', emoji: 'turtle_welcome_sign', label: 'Welcome Sign with Vines', category: 'turtle', keywords: ['welcome', 'sign', 'morning', 'arrival', 'start', 'door', 'greeting', 'vine'] },
  { id: 'turtle_potted_fern', emoji: 'turtle_potted_fern', label: 'Potted Fern Fronds', category: 'turtle', keywords: ['fern', 'potted', 'plant', 'breathe', 'breathing', 'care', 'nature', 'calm'] },
  { id: 'turtle_arched_bridge', emoji: 'turtle_arched_bridge', label: 'Arched Garden Bridge', category: 'turtle', keywords: ['bridge', 'transition', 'garden', 'walk', 'path', 'next', 'step', 'change'] },
  { id: 'turtle_tracks', emoji: 'turtle_tracks', label: 'Webbed Turtle Footprints', category: 'turtle', keywords: ['track', 'tracks', 'footprint', 'footprints', 'step', 'walk', 'path', 'shoes'] },
  { id: 'turtle_sprouting_seedling', emoji: 'turtle_sprouting_seedling', label: 'Sprouting Seedling in Soil', category: 'turtle', keywords: ['seedling', 'sprout', 'grow', 'soil', 'learn', 'study', 'school', 'growth'] },
  { id: 'turtle_egg_nest', emoji: 'turtle_egg_nest', label: 'Speckled Egg in Sand Nest', category: 'turtle', keywords: ['egg', 'nest', 'sand', 'bed', 'cozy', 'sleep', 'home', 'night', 'rest'] },
  { id: 'turtle_shell_backpack', emoji: 'turtle_shell_backpack', label: 'Turtle Shell Backpack', category: 'turtle', keywords: ['backpack', 'bag', 'school', 'pack', 'shell', 'turtle'] },
  { id: 'turtle_bamboo_toothbrush', emoji: 'turtle_bamboo_toothbrush', label: 'Bamboo Brush & Sea Sponge', category: 'turtle', keywords: ['toothbrush', 'teeth', 'brush', 'bamboo', 'sponge', 'morning', 'night'] },
  { id: 'turtle_clover_berry_feast', emoji: 'turtle_clover_berry_feast', label: 'Clover & Berry Feast', category: 'turtle', keywords: ['breakfast', 'food', 'eat', 'meal', 'clover', 'berry', 'feast', 'snack'] },
  { id: 'turtle_cozy_hoodie', emoji: 'turtle_cozy_hoodie', label: 'Cozy Turtle Hoodie', category: 'turtle', keywords: ['clothes', 'dress', 'dressed', 'hoodie', 'shirt', 'sweater', 'wear'] },
  { id: 'turtle_warm_spring_bath', emoji: 'turtle_warm_spring_bath', label: 'Warm Spring Waterfall', category: 'turtle', keywords: ['bath', 'shower', 'wash', 'spring', 'waterfall', 'water', 'clean'] },
  { id: 'turtle_treehouse_gazebo', emoji: 'turtle_treehouse_gazebo', label: 'Canopy Treehouse Gazebo', category: 'turtle', keywords: ['school', 'classroom', 'treehouse', 'gazebo', 'building', 'learn'] },
  { id: 'turtle_bamboo_ferry', emoji: 'turtle_bamboo_ferry', label: 'Tortoise Bamboo Ferry', category: 'turtle', keywords: ['bus', 'ride', 'ferry', 'raft', 'bamboo', 'travel', 'commute', 'school'] },
  { id: 'turtle_firefly_lantern_book', emoji: 'turtle_firefly_lantern_book', label: 'Firefly Lantern & Scroll', category: 'turtle', keywords: ['read', 'reading', 'book', 'story', 'scroll', 'firefly', 'lantern'] },
  { id: 'turtle_pebble_paint_palette', emoji: 'turtle_pebble_paint_palette', label: 'River Pebble Paint Palette', category: 'turtle', keywords: ['art', 'paint', 'craft', 'draw', 'palette', 'pebble', 'color'] },
  { id: 'turtle_hollow_log_slide', emoji: 'turtle_hollow_log_slide', label: 'Hollow Log Slide', category: 'turtle', keywords: ['playground', 'recess', 'slide', 'log', 'play', 'park', 'outside'] },
  { id: 'turtle_dawn_bell_clock', emoji: 'turtle_dawn_bell_clock', label: 'Bamboo Dawn Bell & Sun', category: 'turtle', keywords: ['wake', 'alarm', 'clock', 'bell', 'morning', 'dawn', 'sun', 'time'] },
  { id: 'turtle_leaf_soap_wash', emoji: 'turtle_leaf_soap_wash', label: 'Herbal Leaf Soap & Stone Basin', category: 'turtle', keywords: ['wash', 'hands', 'soap', 'clean', 'leaf', 'bubbles', 'basin'] },
  { id: 'turtle_lotus_dinner_bowl', emoji: 'turtle_lotus_dinner_bowl', label: 'Lotus Leaf Soup Bowl', category: 'turtle', keywords: ['dinner', 'lunch', 'bowl', 'soup', 'meal', 'eat', 'food', 'lotus'] },
  { id: 'turtle_garden_fruit_snack', emoji: 'turtle_garden_fruit_snack', label: 'Sanctuary Fruit Basket', category: 'turtle', keywords: ['apple', 'snack', 'fruit', 'basket', 'berry', 'healthy', 'eat'] },
  { id: 'turtle_seagrass_toy_box', emoji: 'turtle_seagrass_toy_box', label: 'Seagrass Basket & Plush Turtle', category: 'turtle', keywords: ['toy', 'box', 'basket', 'clean up', 'plush', 'play', 'blocks'] },
  { id: 'turtle_bamboo_pencil', emoji: 'turtle_bamboo_pencil', label: 'Bamboo Pencil & Leaf Pad', category: 'turtle', keywords: ['pencil', 'write', 'writing', 'homework', 'note', 'draw', 'pad'] },
  { id: 'turtle_shell_headphones', emoji: 'turtle_shell_headphones', label: 'Turtle Shell Ear Defenders', category: 'turtle', keywords: ['headphones', 'ear', 'quiet', 'sensory', 'sound', 'music', 'calm'] },
  { id: 'turtle_sand_timer', emoji: 'turtle_sand_timer', label: 'Sanctuary Sand Timer', category: 'turtle', keywords: ['timer', 'hourglass', 'sand', 'countdown', 'clock', 'wait', 'time'] },
  { id: 'turtle_bamboo_spoons', emoji: 'turtle_bamboo_spoons', label: 'Three Bamboo Spoons', category: 'turtle', keywords: ['spoon', 'spoons', 'energy', 'budget', 'stamina', 'bamboo'] },
  { id: 'turtle_lotus_trophy', emoji: 'turtle_lotus_trophy', label: 'Golden Lotus & Shell Trophy', category: 'turtle', keywords: ['trophy', 'reward', 'milestone', 'win', 'lotus', 'gold', 'star'] },
  { id: 'turtle_bamboo_restroom', emoji: 'turtle_bamboo_restroom', label: 'Bamboo Washroom & Stones', category: 'turtle', keywords: ['toilet', 'restroom', 'bathroom', 'potty', 'washroom', 'bamboo'] },
  { id: 'turtle_starry_pajamas', emoji: 'turtle_starry_pajamas', label: 'Cozy Starry Turtle Pajamas', category: 'turtle', keywords: ['pajamas', 'pajama', 'sleepwear', 'shorts', 'bedtime', 'night', 'clothes'] },
  { id: 'turtle_lagoon_moon', emoji: 'turtle_lagoon_moon', label: 'Crescent Moon Over Lagoon', category: 'turtle', keywords: ['moon', 'evening', 'night', 'bedtime', 'sleep', 'lagoon', 'stars'] },
  { id: 'turtle_wooden_wheel', emoji: 'turtle_wooden_wheel', label: 'Wooden Lotus Spinner Wheel', category: 'turtle', keywords: ['wheel', 'decision', 'spinner', 'choice', 'wooden', 'lotus'] },
  { id: 'turtle_bamboo_thermometer', emoji: 'turtle_bamboo_thermometer', label: 'Bamboo Feelings Gauge & Heart', category: 'turtle', keywords: ['thermometer', 'scale', 'feelings', '5-point', 'heart', 'gauge', 'bamboo'] },
  { id: 'turtle_leaf_vitamins', emoji: 'turtle_leaf_vitamins', label: 'Leaf Dish & Vitamins', category: 'turtle', keywords: ['medication', 'medicine', 'pill', 'vitamin', 'health', 'leaf'] },
  { id: 'turtle_guardian_shield_sos', emoji: 'turtle_guardian_shield_sos', label: 'Guardian Turtle Shell Shield (SOS)', category: 'turtle', keywords: ['sos', 'help', 'shield', 'alert', 'emergency', 'guardian', 'shell'] },
  { id: 'turtle_wooden_id_badge', emoji: 'turtle_wooden_id_badge', label: 'Wooden Explorer ID Badge', category: 'turtle', keywords: ['id', 'badge', 'about me', 'card', 'passport', 'profile', 'turtle'] },
  { id: 'turtle_bamboo_tablet', emoji: 'turtle_bamboo_tablet', label: 'Bamboo Tablet & Star Screen', category: 'turtle', keywords: ['tablet', 'ipad', 'device', 'screen', 'game', 'aac', 'bamboo'] },
  { id: 'turtle_leaf_speech_bubbles', emoji: 'turtle_leaf_speech_bubbles', label: 'Leaf & Pebble Speech Bubbles', category: 'turtle', keywords: ['speech', 'bubble', 'talk', 'phrase', 'say', 'voice', 'aac', 'leaf'] },
  { id: 'turtle_bamboo_keyboard', emoji: 'turtle_bamboo_keyboard', label: 'Carved Bamboo & Stone Keyboard', category: 'turtle', keywords: ['keyboard', 'type', 'typing', 'keys', 'write', 'bamboo', 'stone'] },
  { id: 'turtle_pond_fidget_bubbles', emoji: 'turtle_pond_fidget_bubbles', label: 'Shimmering Pond Fidget Bubbles', category: 'turtle', keywords: ['fidget', 'bubble', 'bubbles', 'pop', 'sensory', 'pond', 'calm'] },
  { id: 'turtle_botanical_folder', emoji: 'turtle_botanical_folder', label: 'Botanical Field Notebook Folder', category: 'turtle', keywords: ['folder', 'notebook', 'binder', 'schoolwork', 'homework', 'notes', 'botanical'] },
  { id: 'turtle_terrarium_science', emoji: 'turtle_terrarium_science', label: 'Glass Terrarium & Magnifying Glass', category: 'turtle', keywords: ['science', 'terrarium', 'plant', 'nature', 'magnifying', 'discover', 'experiment'] },
  { id: 'turtle_bamboo_wind_chimes', emoji: 'turtle_bamboo_wind_chimes', label: 'Bamboo Wind Chimes & Melody', category: 'turtle', keywords: ['music', 'chimes', 'wind', 'sound', 'melody', 'song', 'sensory', 'bamboo'] },
  { id: 'turtle_wooden_puzzle', emoji: 'turtle_wooden_puzzle', label: 'Carved Wooden Leaf & Shell Puzzle', category: 'turtle', keywords: ['puzzle', 'jigsaw', 'game', 'play', 'wooden', 'leaf', 'shell'] },
  { id: 'turtle_leaf_checkmark', emoji: 'turtle_leaf_checkmark', label: 'Fresh Leaf Stamp Checkmark', category: 'turtle', keywords: ['done', 'check', 'checkmark', 'complete', 'finish', 'task', 'leaf'] },
  { id: 'turtle_moss_cottage_home', emoji: 'turtle_moss_cottage_home', label: 'Cozy Moss-Roof Sanctuary Cottage', category: 'turtle', keywords: ['home', 'house', 'cottage', 'family', 'inside', 'moss'] },
  { id: 'turtle_wooden_leaf_cart', emoji: 'turtle_wooden_leaf_cart', label: 'Leaf-Canopy Wooden Cart', category: 'turtle', keywords: ['car', 'ride', 'cart', 'buggy', 'travel', 'commute', 'drive'] },
  { id: 'turtle_meadow_sunshine', emoji: 'turtle_meadow_sunshine', label: 'Warm Sun Over Lily-Pad Pond', category: 'turtle', keywords: ['sun', 'sunshine', 'outdoor', 'outside', 'park', 'weather', 'warm'] },
  { id: 'turtle_hatchling_pet_care', emoji: 'turtle_hatchling_pet_care', label: 'Baby Hatchling & Snail Friend', category: 'turtle', keywords: ['pet', 'care', 'animal', 'hatchling', 'snail', 'clover', 'friend'] },
  { id: 'turtle_garden_sandwich', emoji: 'turtle_garden_sandwich', label: 'Garden Herb Sandwich on Board', category: 'turtle', keywords: ['sandwich', 'lunch', 'snack', 'food', 'meal', 'eat', 'herb'] },
  { id: 'turtle_bamboo_drink_cup', emoji: 'turtle_bamboo_drink_cup', label: 'Bamboo Tumbler with Leaf Straw', category: 'turtle', keywords: ['drink', 'cup', 'juice', 'smoothie', 'straw', 'bamboo', 'thirsty'] },
  { id: 'turtle_herbal_tea_mug', emoji: 'turtle_herbal_tea_mug', label: 'Carved Wooden Herbal Tea Mug', category: 'turtle', keywords: ['mug', 'tea', 'cocoa', 'warm', 'drink', 'cozy', 'chamomile'] },
  { id: 'turtle_reed_laundry_basket', emoji: 'turtle_reed_laundry_basket', label: 'Woven Reed Laundry Basket', category: 'turtle', keywords: ['laundry', 'hamper', 'basket', 'clothes', 'chores', 'tidy', 'towel'] },
  { id: 'turtle_bamboo_calendar', emoji: 'turtle_bamboo_calendar', label: 'Hanging Bamboo Checklist Board', category: 'turtle', keywords: ['schedule', 'calendar', 'plan', 'routine', 'checklist', 'bamboo'] },
  { id: 'turtle_lagoon_breeze_breath', emoji: 'turtle_lagoon_breeze_breath', label: 'Lagoon Mist & Lotus Breeze', category: 'turtle', keywords: ['breathe', 'breathing', 'wind', 'breeze', 'calm', 'air', 'lagoon'] },
  { id: 'turtle_moss_bed_sleep', emoji: 'turtle_moss_bed_sleep', label: 'Cozy Wooden Leaf-Blanket Bed', category: 'turtle', keywords: ['bed', 'sleep', 'bedtime', 'nap', 'blanket', 'rest', 'night'] },
  { id: 'turtle_reed_explorer_shoes', emoji: 'turtle_reed_explorer_shoes', label: 'Woven Reed Explorer Slip-On Shoes', category: 'turtle', keywords: ['shoes', 'sneakers', 'slip-on', 'footwear', 'feet', 'walk', 'explorer'] },
  { id: 'turtle_bamboo_cutlery', emoji: 'turtle_bamboo_cutlery', label: 'Carved Bamboo Fork & Spoon Set', category: 'turtle', keywords: ['fork', 'knife', 'spoon', 'cutlery', 'utensils', 'eat', 'dinner', 'bamboo'] },
  { id: 'turtle_berry_honey_treat', emoji: 'turtle_berry_honey_treat', label: 'Wrapped Leaf-Berry Sweet Snack', category: 'turtle', keywords: ['candy', 'treat', 'snack', 'sweet', 'leaf', 'dessert', 'reward'] },
  { id: 'turtle_shell_wall_clock', emoji: 'turtle_shell_wall_clock', label: 'Turtle-Shell Wall Clock with Leaf Hands', category: 'turtle', keywords: ['clock', 'time', 'wall clock', 'hour', 'minute', 'schedule', 'turtle'] },
  { id: 'turtle_pond_ripple_wave', emoji: 'turtle_pond_ripple_wave', label: 'Gentle Pond Ripple & Lily Pad', category: 'turtle', keywords: ['wave', 'ocean', 'ripple', 'pond', 'overwhelmed', 'water', 'calm', 'lily pad'] },
  { id: 'turtle_bamboo_energy_meter', emoji: 'turtle_bamboo_energy_meter', label: 'Bamboo Energy Tube Gauge', category: 'turtle', keywords: ['battery', 'meter', 'energy', 'stamina', 'gauge', 'bamboo', 'level'] },
  { id: 'turtle_whispering_reed_quiet', emoji: 'turtle_whispering_reed_quiet', label: 'Peaceful Whispering Reeds & Ripples', category: 'turtle', keywords: ['quiet', 'voice', 'whisper', 'soft', 'silence', 'cattail', 'reed', 'calm'] },
  { id: 'turtle_honey_seed_bar', emoji: 'turtle_honey_seed_bar', label: 'Honey & Seed Snack Bar', category: 'turtle', keywords: ['chocolate', 'bar', 'snack', 'seed', 'honey', 'treat', 'food'] },
  { id: 'turtle_lotus_floating_lantern', emoji: 'turtle_lotus_floating_lantern', label: 'Hanging Lotus Blossom Lantern', category: 'turtle', keywords: ['balloon', 'celebration', 'party', 'lantern', 'lotus', 'float', 'joy'] },
  { id: 'turtle_woven_gathering_cart', emoji: 'turtle_woven_gathering_cart', label: 'Woven Gathering Cart on Wheels', category: 'turtle', keywords: ['cart', 'shopping', 'supermarket', 'grocery', 'basket', 'gathering', 'wheels'] },
  { id: 'turtle_dragonfly_glide', emoji: 'turtle_dragonfly_glide', label: 'Soaring Dragonfly over Reeds', category: 'turtle', keywords: ['airplane', 'flight', 'fly', 'plane', 'travel', 'trip', 'dragonfly'] },
  { id: 'turtle_timber_explorer_trunk', emoji: 'turtle_timber_explorer_trunk', label: 'Explorer Timber Travel Trunk', category: 'turtle', keywords: ['luggage', 'suitcase', 'travel', 'trunk', 'chest', 'pack', 'vacation'] },
  { id: 'turtle_wooden_token_pass', emoji: 'turtle_wooden_token_pass', label: 'Carved Wooden Token Pass', category: 'turtle', keywords: ['ticket', 'boarding', 'pass', 'admission', 'token', 'wooden', 'leaf'] },
  { id: 'turtle_shaded_canopy_lamp', emoji: 'turtle_shaded_canopy_lamp', label: 'Shaded Firefly Canopy Lamp', category: 'turtle', keywords: ['lights', 'bright', 'sensory', 'lamp', 'firefly', 'canopy', 'calm'] },
  { id: 'turtle_sound_softening_shell', emoji: 'turtle_sound_softening_shell', label: 'Sound-Softening Spiral Shell', category: 'turtle', keywords: ['noise', 'loud', 'sensory', 'shell', 'sound', 'conch', 'calm'] },
  { id: 'turtle_cozy_shell_retreat', emoji: 'turtle_cozy_shell_retreat', label: 'Cozy Shell Retreat', category: 'turtle', keywords: ['masking', 'social', 'fatigue', 'retreat', 'shell', 'turtle', 'rest', 'break'] },
  { id: 'turtle_moss_play_ball', emoji: 'turtle_moss_play_ball', label: 'Woven Moss & Twig Play Ball', category: 'turtle', keywords: ['ball', 'tennis', 'play', 'fetch', 'game', 'moss', 'woven', 'toy', 'exercise'] },
  { id: 'turtle_water_chestnut_treat', emoji: 'turtle_water_chestnut_treat', label: 'Water Chestnut & Seed Treat', category: 'turtle', keywords: ['treat', 'snack', 'bone', 'dog', 'chestnut', 'seed', 'leaf', 'reward', 'food'] },
  { id: 'turtle_webbed_paw_stamp', emoji: 'turtle_webbed_paw_stamp', label: 'Webbed Turtle Paw Sand Stamp', category: 'turtle', keywords: ['paw', 'print', 'stamp', 'pet', 'track', 'sand', 'webbed', 'footprint', 'animal'] },
  { id: 'turtle_log_bonsai_planter', emoji: 'turtle_log_bonsai_planter', label: 'Hollow Log Fern & Bonsai Planter', category: 'turtle', keywords: ['plant', 'potted', 'bonsai', 'log', 'fern', 'nature', 'garden', 'greenery', 'care'] },
  { id: 'turtle_grooming_comb_mirror', emoji: 'turtle_grooming_comb_mirror', label: 'Shell Grooming Comb & River Pebble Mirror', category: 'turtle', keywords: ['haircut', 'salon', 'comb', 'mirror', 'grooming', 'hair', 'brush', 'pebble', 'adventure'] },
  { id: 'turtle_elder_healer_pouch', emoji: 'turtle_elder_healer_pouch', label: 'Elder Healer Herbal Medicine Pouch', category: 'turtle', keywords: ['doctor', 'checkup', 'medicine', 'herb', 'healer', 'clinic', 'health', 'pouch', 'adventure'] },
  { id: 'turtle_spring_lagoon_pool', emoji: 'turtle_spring_lagoon_pool', label: 'Tiered Stone Spring Water Basin Lagoon', category: 'turtle', keywords: ['pool', 'swimming', 'water', 'basin', 'spring', 'lagoon', 'fountain', 'stone', 'adventure'] },
  { id: 'turtle_shadow_puppet_theater', emoji: 'turtle_shadow_puppet_theater', label: 'Sanctuary Framed Shadow Silhouette Theater', category: 'turtle', keywords: ['movie', 'cinema', 'theater', 'shadow', 'puppet', 'film', 'frame', 'silhouette', 'story'] },
  { id: 'turtle_river_pebble_bowling', emoji: 'turtle_river_pebble_bowling', label: 'River Pebble Bowling Pins', category: 'turtle', keywords: ['bowling', 'pins', 'pebble', 'game', 'play', 'sport', 'strike', 'adventure'] },
  { id: 'turtle_canopy_reed_tent', emoji: 'turtle_canopy_reed_tent', label: 'Bamboo & Palm Reed Canopy Tent', category: 'turtle', keywords: ['camping', 'tent', 'canopy', 'reed', 'bamboo', 'shelter', 'camp', 'outdoors', 'adventure'] },
  { id: 'turtle_heritage_archive_pavillion', emoji: 'turtle_heritage_archive_pavillion', label: 'Sanctuary Heritage Archive Pagoda Pavilion', category: 'turtle', keywords: ['museum', 'archive', 'pagoda', 'pavilion', 'heritage', 'history', 'culture', 'visit', 'adventure'] },
  { id: 'turtle_mineral_polishing_basin', emoji: 'turtle_mineral_polishing_basin', label: 'Scallop Shell Mineral Polishing Basin', category: 'turtle', keywords: ['dentist', 'tooth', 'teeth', 'polish', 'shell', 'mineral', 'clean', 'hygiene', 'adventure'] },

  // Dino Kingdom Themed Stickers
  ...DINO_KINGDOM_ICONS.map((d) => ({
    id: d.id,
    emoji: d.value,
    label: d.label,
    category: 'dinosaur' as const,
    keywords: d.keywords,
  })),

  // Ribbit Pond Themed Stickers
  ...RIBBIT_POND_ICONS.map((f) => ({
    id: f.id,
    emoji: f.value,
    label: f.label,
    category: 'frog' as const,
    keywords: f.keywords,
  })),

  // Steam Express Themed Stickers
  ...STEAM_EXPRESS_ICONS.map((t) => ({
    id: t.id,
    emoji: t.value,
    label: t.label,
    category: 'train' as const,
    keywords: t.keywords,
  })),

  // Cosmic Explorer Themed Stickers
  ...COSMIC_SPACE_ICONS.map((s) => ({
    id: s.id,
    emoji: s.value,
    label: s.label,
    category: 'space' as const,
    keywords: s.keywords,
  })),

  // Ocean Splash Themed Stickers
  ...OCEAN_SPLASH_ICONS.map((o) => ({
    id: o.id,
    emoji: o.value,
    label: o.label,
    category: 'ocean' as const,
    keywords: o.keywords,
  })),

  // Magic Fairytale Themed Stickers
  ...FAIRYTALE_MAGIC_ICONS.map((m) => ({
    id: m.id,
    emoji: m.value,
    label: m.label,
    category: 'fantasy' as const,
    keywords: m.keywords,
  })),

  // Turbo Speedway Themed Stickers
  ...RACING_SPEEDWAY_ICONS.map((r) => ({
    id: r.id,
    emoji: r.value,
    label: r.label,
    category: 'racing' as const,
    keywords: r.keywords,
  })),
];

const THEME_CATEGORY_SET = new Set<string>([
  'turtle',
  'dinosaur',
  'frog',
  'train',
  'space',
  'ocean',
  'fantasy',
  'racing',
]);

export interface IconLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectIcon: (emoji: string, label: string) => void;
  selectedEmoji?: string;
  title?: string;
  initialTab?: 'all' | 'uploaded' | ThemeIconCategory | 'fun' | 'calm' | 'food' | 'daily';
}

export const IconLibraryModal: React.FC<IconLibraryModalProps> = ({
  isOpen,
  onClose,
  onSelectIcon,
  selectedEmoji,
  title = 'BeeYou Icon Library',
  initialTab,
}) => {
  const { activeTheme } = useApp();
  const isTurtleTheme = activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle';
  const isDinoTheme = activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino';
  const isFrogTheme = activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog';

  const activeThemeCategory: ThemeIconCategory | null = isTurtleTheme
    ? 'turtle'
    : isDinoTheme
      ? 'dinosaur'
      : isFrogTheme
        ? 'frog'
        : activeTheme?.category === 'train' || activeTheme?.id === 'theme-trains'
          ? 'train'
          : activeTheme?.category === 'space' || activeTheme?.id === 'theme-space'
            ? 'space'
            : activeTheme?.category === 'ocean' || activeTheme?.id === 'theme-ocean'
              ? 'ocean'
              : activeTheme?.category === 'fantasy' || activeTheme?.id === 'theme-fantasy'
                ? 'fantasy'
                : activeTheme?.category === 'racing' || activeTheme?.id === 'theme-racing'
                  ? 'racing'
                  : null;

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'uploaded' | ThemeIconCategory | 'fun' | 'calm' | 'food' | 'daily'>('all');
  const [customInput, setCustomInput] = useState('');
  const [uploadedIcons, setUploadedIcons] = useState<UploadedCustomIcon[]>(() => loadUploadedCustomIcons());
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setUploadedIcons(loadUploadedCustomIcons());
      if (initialTab && (!THEME_CATEGORY_SET.has(initialTab) || initialTab === activeThemeCategory)) {
        setActiveTab(initialTab);
      } else if (activeThemeCategory) {
        setActiveTab(activeThemeCategory);
      } else {
        setActiveTab('all');
      }

      // Live Realtime Database sync for custom icons across family devices
      try {
        const familyCode = (localStorage.getItem('beeyou_pairing_code') || '').trim();
        if (familyCode && familyCode !== 'BEE-DEMO') {
          const iconsRef = dbRef(db, `beeyou/families/${familyCode}/customIcons`);
          const unsub = onValue(iconsRef, (snapshot) => {
            if (snapshot.exists()) {
              const data = snapshot.val();
              if (data && typeof data === 'object') {
                const cloudList: UploadedCustomIcon[] = Object.values(data).map((item: any) => ({
                  id: item.id || `custom-${Date.now()}`,
                  emoji: item.dataUrl || item.emoji || '',
                  label: item.label || 'Custom Icon',
                  createdAt: item.createdAt || Date.now(),
                })).filter((item) => Boolean(item.emoji));

                if (cloudList.length > 0) {
                  setUploadedIcons((prev) => {
                    const existingIds = new Set(prev.map((p) => p.emoji));
                    const merged = [...prev];
                    for (const cloudItem of cloudList) {
                      if (!existingIds.has(cloudItem.emoji)) {
                        merged.push(cloudItem);
                      }
                    }
                    return merged;
                  });
                }
              }
            }
          });
          return () => unsub();
        }
      } catch (err) {
        console.warn('Realtime custom icons sync listener notice:', err);
      }
    }
  }, [isOpen, initialTab, activeThemeCategory]);

  const filteredIcons = useMemo(() => {
    const q = search.trim().toLowerCase();
    const customItems: LibraryIconItem[] = uploadedIcons.map((u) => ({
      id: u.id,
      emoji: u.emoji,
      label: u.label,
      category: 'uploaded' as const,
      keywords: ['custom', 'upload', 'uploaded', 'photo', u.label.toLowerCase()],
      isUploaded: true,
    }));

    const combined = [...customItems, ...ICON_LIBRARY];

    return combined.filter((item) => {
      if (item.isUploaded) {
        const matchesUploadTab =
          activeTab === 'all' ||
          activeTab === 'uploaded' ||
          (activeThemeCategory !== null && activeTab === activeThemeCategory);
        if (!matchesUploadTab) return false;
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.keywords.some((k) => k.toLowerCase().includes(q))
        );
      }

      // Strictly exclude themed icons that do not belong to the user's currently active theme
      if (THEME_CATEGORY_SET.has(item.category) && item.category !== activeThemeCategory) {
        return false;
      }

      const matchesTab = activeTab === 'all' || item.category === activeTab;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q)) ||
        item.emoji.includes(q)
      );
    });
  }, [search, activeTab, activeThemeCategory, uploadedIcons]);

  const modalRef = React.useRef<HTMLDivElement>(null);
  useModalFocus({
    isOpen,
    onClose,
    containerRef: modalRef,
    priority: 30,
    modalId: 'icon-library',
  });

  if (!isOpen) return null;

  const handlePick = (emoji: string, label: string) => {
    playChime('tap');
    onSelectIcon(emoji, label);
    onClose();
  };

  const handleTriggerUpload = () => {
    playChime('tap');
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploading(true);
    try {
      const rawName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
      const cleanLabel = rawName
        ? rawName.charAt(0).toUpperCase() + rawName.slice(1, 32)
        : 'Custom Icon';

      // 1. Optimize image into lightweight WebP (<25KB)
      const dataUrl = await optimizeImageFile(file, {
        maxWidth: 256,
        maxHeight: 256,
        quality: 0.86,
        outputFormat: 'image/webp',
      });

      // 2. Optimistic UI: Save locally and select icon immediately so user experiences ZERO lag
      const updatedList = saveUploadedCustomIcon(dataUrl, cleanLabel);
      setUploadedIcons(updatedList);
      playChime('star');
      onSelectIcon(dataUrl, cleanLabel);
      onClose();

      // 3. Background Cloud Sync: Upload to Firebase Storage in background without blocking the UI
      uploadCustomIconToCloud(dataUrl, cleanLabel).then((cloudUrl) => {
        if (cloudUrl && cloudUrl !== dataUrl) {
          saveUploadedCustomIcon(cloudUrl, cleanLabel);
        }
      }).catch((err) => {
        console.warn('Background icon cloud sync deferred:', err);
      });
    } catch (err) {
      console.error('Failed to upload custom icon:', err);
    } finally {
      setIsUploading(false);
    }
  };


  const handleDeleteUploaded = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    playChime('tap');
    const updated = removeUploadedCustomIcon(id);
    setUploadedIcons(updated);
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (customInput.trim()) {
      handlePick(customInput.trim(), 'Custom icon');
      setCustomInput('');
    }
  };

  const THEME_TAB_META: Record<ThemeIconCategory, { label: string; icon: string }> = {
    turtle: { label: `Wise Turtle Sanctuary (${TURTLE_SANCTUARY_ICONS.length})`, icon: '/assets/stickers/turtle_mascot.webp' },
    dinosaur: { label: `Dino Kingdom (${DINO_KINGDOM_ICONS.length})`, icon: '/assets/stickers/dino_rex.webp' },
    frog: { label: `Ribbit Pond (${RIBBIT_POND_ICONS.length})`, icon: '/assets/stickers/frog_mascot.webp' },
    train: { label: `Steam Express (${STEAM_EXPRESS_ICONS.length})`, icon: '/assets/stickers/train_mascot.webp' },
    space: { label: `Cosmic Explorer (${COSMIC_SPACE_ICONS.length})`, icon: '/assets/stickers/space_mascot.webp' },
    ocean: { label: `Ocean Splash (${OCEAN_SPLASH_ICONS.length})`, icon: '/assets/stickers/ocean_mascot.webp' },
    fantasy: { label: `Magic Fairytale (${FAIRYTALE_MAGIC_ICONS.length})`, icon: '/assets/stickers/fairytale_mascot.webp' },
    racing: { label: `Turbo Speedway (${RACING_SPEEDWAY_ICONS.length})`, icon: '/assets/stickers/racing_mascot.webp' },
  };

  const activeThemeTab = activeThemeCategory ? THEME_TAB_META[activeThemeCategory] : null;

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[150] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] animate-in fade-in"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className={`bg-white border-3 ${isTurtleTheme ? 'border-emerald-400' : isDinoTheme ? 'border-emerald-500' : isFrogTheme ? 'border-lime-500' : (activeTheme?.palette?.primaryBorder || 'border-amber-300')} w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[calc(100dvh-2rem)]`}>
        {/* Header */}
        <div className={`${isTurtleTheme ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white' : isDinoTheme ? 'bg-gradient-to-r from-emerald-700 via-green-600 to-emerald-600 text-white' : isFrogTheme ? 'bg-gradient-to-r from-lime-600 via-emerald-600 to-teal-600 text-white' : (activeTheme?.palette?.primaryBg ? `${activeTheme.palette.primaryBg} text-white` : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 text-amber-950')} p-4 sm:p-5 flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl ${activeThemeCategory ? 'bg-white/20 text-white' : 'bg-white/80 text-amber-700'} shadow-xs flex items-center justify-center text-xl shrink-0`}>
              {activeTheme?.icon || activeTheme?.emoji ? (
                <RoutineStickerIcon emoji={activeTheme.icon || activeTheme.emoji} title={activeTheme.name} className="w-7 h-7 object-contain" />
              ) : (
                <Palette className="w-5 h-5 text-amber-700" />
              )}
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black leading-tight">
                {title}
              </h3>
              <p className={`text-xs font-semibold ${activeThemeCategory ? 'text-white/90' : 'text-amber-900/80'} mt-0.5`}>
                Pick a matching sticker icon or upload your own photo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl ${activeThemeCategory ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-white/50 hover:bg-white/80 text-amber-950'} transition-all cursor-pointer`}
            aria-label="Close icon library"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Tabs */}
        <div className={`p-3 sm:p-4 border-b border-slate-200 ${isTurtleTheme || isDinoTheme ? 'bg-emerald-50/40' : isFrogTheme ? 'bg-lime-50/40' : (activeTheme?.palette?.primaryLight || 'bg-amber-50/40')} space-y-3 shrink-0`}>
          {/* Search bar + Upload Own Icon button */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search icons (e.g. pizza, art, quiet, water, morning)..."
                className={`w-full pl-9 pr-9 py-2 rounded-xl bg-white border border-slate-300 font-bold text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 ${isTurtleTheme || isDinoTheme ? 'focus:ring-emerald-400' : isFrogTheme ? 'focus:ring-lime-400' : (activeTheme?.palette?.primaryBorder || 'focus:ring-amber-400')}`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleTriggerUpload}
              disabled={isUploading}
              className={`px-3 py-2 rounded-xl font-black text-xs shrink-0 flex items-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer ${
                isTurtleTheme || isDinoTheme
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : isFrogTheme
                  ? 'bg-lime-600 hover:bg-lime-700 text-white'
                  : `${activeTheme?.palette?.primaryBg || 'bg-amber-500'} hover:opacity-90 text-white`
              }`}
              title="Upload your own icon or photo from your device"
            >
              <ImagePlus className="w-4 h-4 shrink-0" />
              <span>{isUploading ? 'Uploading...' : '+ Upload Icon'}</span>
            </button>
          </div>

          {/* Categories — ONLY show the active theme's tab (never other themes) */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {[
              { id: 'all', label: 'All Icons', icon: undefined },
              ...(uploadedIcons.length > 0 ? [{ id: 'uploaded', label: `My Uploads (${uploadedIcons.length})`, icon: undefined }] : []),
              ...(activeThemeCategory && activeThemeTab ? [{ id: activeThemeCategory, label: activeThemeTab.label, icon: activeThemeTab.icon }] : []),
              { id: 'fun', label: 'Fun & Play', icon: undefined },
              { id: 'calm', label: 'Calm & Rest', icon: undefined },
              { id: 'food', label: 'Food & Drinks', icon: undefined },
              { id: 'daily', label: 'Daily & Places', icon: undefined },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id as typeof activeTab);
                    playChime('tap');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? isTurtleTheme || isDinoTheme
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : isFrogTheme
                        ? 'bg-lime-600 text-white shadow-xs'
                        : `${activeTheme?.palette?.primaryBg || 'bg-amber-400'} text-white shadow-xs`
                      : isTurtleTheme || isDinoTheme
                      ? 'bg-white hover:bg-emerald-50 text-slate-600 border border-slate-200'
                      : isFrogTheme
                      ? 'bg-white hover:bg-lime-50 text-slate-600 border border-slate-200'
                      : 'bg-white hover:bg-amber-100/60 text-slate-600 border border-slate-200'
                  }`}
                >
                  {tab.icon && (
                    <RoutineStickerIcon emoji={tab.icon} title={tab.label} className="w-4 h-4 object-contain shrink-0" />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid of Icons */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            {/* First Tile: Upload Your Own Icon */}
            <button
              type="button"
              onClick={handleTriggerUpload}
              disabled={isUploading}
              className={`p-2.5 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center transition-all cursor-pointer active:scale-95 group ${
                isTurtleTheme || isDinoTheme
                  ? 'bg-emerald-50/60 hover:bg-emerald-100/70 border-emerald-400 text-emerald-900'
                  : isFrogTheme
                  ? 'bg-lime-50/60 hover:bg-lime-100/70 border-lime-400 text-lime-900'
                  : `${activeTheme?.palette?.primaryLight || 'bg-amber-50/70'} hover:opacity-90 ${activeTheme?.palette?.primaryBorder || 'border-amber-400'} ${activeTheme?.palette?.textAccent || 'text-amber-950'}`
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-white/90 border border-current/20 shadow-2xs flex items-center justify-center group-hover:scale-105 transition-transform">
                <ImagePlus className="w-6 h-6" />
              </div>
              <span className="font-black text-[11px] leading-tight mt-1.5">
                {isUploading ? 'Uploading...' : '+ Upload Own Icon'}
              </span>
            </button>

            {filteredIcons.map((item) => {
              const isSelected = selectedEmoji === item.emoji;
              return (
                <div key={item.id} className="relative group/card">
                  <button
                    type="button"
                    onClick={() => handlePick(item.emoji, item.label)}
                    className={`w-full h-full p-2.5 rounded-2xl border-2 flex flex-col items-center justify-between text-center transition-all cursor-pointer active:scale-95 group ${
                      isSelected
                        ? isTurtleTheme || isDinoTheme
                          ? 'bg-emerald-100 border-emerald-500 ring-2 ring-emerald-300 text-emerald-950 shadow-xs'
                          : isFrogTheme
                          ? 'bg-lime-100 border-lime-500 ring-2 ring-lime-300 text-lime-950 shadow-xs'
                          : `${activeTheme?.palette?.primaryLight || 'bg-amber-100'} ${activeTheme?.palette?.primaryBorder || 'border-amber-400'} ring-2 ring-amber-300 ${activeTheme?.palette?.textAccent || 'text-amber-950'} shadow-xs`
                        : isTurtleTheme || isDinoTheme
                        ? 'bg-white hover:bg-emerald-50/70 border-slate-200 hover:border-emerald-300 text-slate-700'
                        : isFrogTheme
                        ? 'bg-white hover:bg-lime-50/70 border-slate-200 hover:border-lime-300 text-slate-700'
                        : 'bg-white hover:bg-amber-50/60 border-slate-200 hover:border-amber-300 text-slate-700'
                    }`}
                  >
                    <div className="w-12 h-12 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <RoutineStickerIcon
                        emoji={item.emoji}
                        title={item.label}
                        loading="lazy"
                        className="w-10 h-10 object-contain drop-shadow-2xs"
                      />
                    </div>
                    <span className="font-bold text-[11px] leading-tight line-clamp-2 mt-1">
                      {item.label}
                    </span>
                    {isSelected && (
                      <span className={`mt-1 w-4 h-4 rounded-full ${isTurtleTheme || isDinoTheme ? 'bg-emerald-600' : isFrogTheme ? 'bg-lime-600' : (activeTheme?.palette?.primaryBg || 'bg-amber-500')} text-white flex items-center justify-center`}>
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>

                  {item.isUploaded && (
                    <button
                      type="button"
                      onClick={(e) => handleDeleteUploaded(e, item.id)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 hover:bg-rose-500 text-slate-400 hover:text-white border border-slate-200 flex items-center justify-center opacity-0 group-hover/card:opacity-100 focus:opacity-100 transition shadow-2xs cursor-pointer"
                      title="Delete uploaded icon"
                      aria-label={`Delete ${item.label}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {filteredIcons.length === 0 && search.trim() !== '' && (
            <div className="py-8 text-center text-slate-400">
              <p className="font-bold text-sm">No library icons found matching "{search}"</p>
              <p className="text-xs mt-1">Click "+ Upload Own Icon" above or enter a custom emoji below.</p>
            </div>
          )}
        </div>

        {/* Footer: Custom Emoji or Cancel */}
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <form onSubmit={handleApplyCustom} className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 shrink-0">
              Or type custom emoji:
            </span>
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="e.g. star or rocket"
              className="w-24 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              disabled={!customInput.trim()}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white font-bold text-xs cursor-pointer"
            >
              Apply
            </button>
          </form>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs cursor-pointer ml-auto"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
