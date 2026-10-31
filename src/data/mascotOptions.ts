export interface ProfileMascotOption {
  id: string;
  name: string;
  icon: string;
  emoji: string;
}

export const PROFILE_MASCOTS: ProfileMascotOption[] = [
  { id: 'bee', name: 'Honey Bee', icon: '/assets/stickers/bee_mascot.webp', emoji: 'bee' },
  { id: 'turtle', name: 'Wise Turtle', icon: '/assets/stickers/turtle_mascot.webp', emoji: 'turtle' },
  { id: 'dino', name: 'Rex Dino', icon: '/assets/stickers/dino_rex.webp', emoji: 'dino' },
  { id: 'frog', name: 'Hoppy Frog', icon: '/assets/stickers/frog_mascot.webp', emoji: 'frog' },
  { id: 'space', name: 'Astro Pup', icon: '/assets/stickers/space_mascot.webp', emoji: 'space' },
  { id: 'train', name: 'Conductor Leo', icon: '/assets/stickers/train_mascot.webp', emoji: 'train' },
  { id: 'ocean', name: 'Splash Dolphin', icon: '/assets/stickers/ocean_mascot.webp', emoji: 'ocean' },
  { id: 'racing', name: 'Turbo Racer', icon: '/assets/stickers/racing_mascot.webp', emoji: 'racing' },
  { id: 'fantasy', name: 'Stardust Unicorn', icon: '/assets/stickers/fairytale_mascot.webp', emoji: 'fairy' },
  { id: 'star', name: 'Golden Star', icon: '/assets/stickers/star_gold.webp', emoji: 'star' },
  { id: 'art', name: 'Creative Palette', icon: '/assets/stickers/art_crafts.webp', emoji: 'art' },
];

/**
 * Returns the high-resolution custom sticker icon path for a given profile avatar.
 * Handles mascot IDs, direct image paths, and legacy emojis with full backwards compatibility.
 */
export function getProfileMascotIcon(avatar?: string | null): string {
  if (!avatar) return '/assets/stickers/bee_mascot.webp';
  if (avatar.startsWith('/') || avatar.startsWith('http')) return avatar;

  const found = PROFILE_MASCOTS.find((m) => m.id === avatar || m.emoji === avatar);
  if (found) return found.icon;

  if (avatar.includes('turtle')) return '/assets/stickers/turtle_mascot.webp';
  if (avatar.includes('dino')) return '/assets/stickers/dino_rex.webp';
  if (avatar.includes('frog')) return '/assets/stickers/frog_mascot.webp';
  if (avatar.includes('space')) return '/assets/stickers/space_mascot.webp';
  if (avatar.includes('train')) return '/assets/stickers/train_mascot.webp';
  if (avatar.includes('ocean')) return '/assets/stickers/ocean_mascot.webp';
  if (avatar.includes('racing')) return '/assets/stickers/racing_mascot.webp';
  if (avatar.includes('fairy') || avatar.includes('fantasy')) return '/assets/stickers/fairytale_mascot.webp';
  if (avatar.includes('star')) return '/assets/stickers/star_gold.webp';
  if (avatar.includes('art')) return '/assets/stickers/art_crafts.webp';

  return '/assets/stickers/bee_mascot.webp';
}
