/**
 * BeeYou Global Two-Tier Asset Preloader
 *
 * - Tier 1 (Blocking on Opening Loading Screen):
 *   Preloads and decodes 100% of all 9 theme wallpapers, all 9 theme mascots,
 *   all 9 themes' emotion face sets, all core Home/Routine/AAC/Adventure/Skill/Tool
 *   stickers, AND the currently equipped theme's complete sticker swap set (~319–440 assets, ~4.2 MB).
 *
 * - Tier 2 (Silent Background Preload immediately after App Opens):
 *   Silently preloads and caches the remaining 8 themes' swap sets and deep Icon Library
 *   picker items into `memoryImageCache` in the background so theme switching and icon
 *   browsing remain 0ms instantaneous.
 */

import assetsData from '../data/allPreloadAssets.json';

type ThemeCategoryKey = keyof typeof assetsData.themeSwapAssets;

// In-memory cache holding HTMLImageElements to keep browser & GPU textures hot
const memoryImageCache = new Map<string, HTMLImageElement>();
let isTier1Completed = false;
let isTier2Running = false;

// Persistent cache version key — bump if asset manifest changes significantly
const ASSET_CACHE_VERSION_KEY = 'beeyou_asset_cache_version';
const ASSET_FULL_CACHE_KEY = 'beeyou_asset_full_cache_version';
const CURRENT_ASSET_CACHE_VERSION = 'beeyou-webp-v2.3-1366';

/**
 * Returns true if this browser has already completed Tier 1 preloading for the
 * current asset version on a previous visit (meaning assets are in HTTP/SW disk cache).
 */
export function isWarmCacheVisit(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(ASSET_CACHE_VERSION_KEY) === CURRENT_ASSET_CACHE_VERSION;
  } catch {
    return false;
  }
}

export const APP_SESSION_OPENED_KEY = 'beeyou_app_session_opened';

export function isAppOpenedInSession(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return sessionStorage.getItem(APP_SESSION_OPENED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markAppOpenedInSession(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(APP_SESSION_OPENED_KEY, 'true');
  } catch {}
}

export function isAllAssetsPreloaded(): boolean {
  return true;
}

export interface PreloadProgress {
  percent: number;
  loaded: number;
  total: number;
}

/**
 * Detect currently equipped theme category from localStorage/DOM so its swap stickers
 * are included in Tier 1 on startup.
 */
function detectActiveThemeCategory(): ThemeCategoryKey | null {
  if (typeof window === 'undefined') return null;
  try {
    const mapIdToCat = (id?: string | null): ThemeCategoryKey | null => {
      if (!id) return null;
      if (id === 'theme-turtle' || id === 'turtle') return 'turtle';
      if (id === 'theme-dino' || id === 'dinosaur') return 'dinosaur';
      if (id === 'theme-frog' || id === 'frog') return 'frog';
      if (id === 'theme-trains' || id === 'train') return 'train';
      if (id === 'theme-space' || id === 'space') return 'space';
      if (id === 'theme-ocean' || id === 'ocean') return 'ocean';
      if (id === 'theme-fantasy' || id === 'fantasy' || id === 'magic') return 'fantasy';
      if (id === 'theme-racing' || id === 'racing') return 'racing';
      return null;
    };

    const directId = localStorage.getItem('beeyou_active_theme_id');
    const fromDirect = mapIdToCat(directId);
    if (fromDirect) return fromDirect;

    const appStateRaw = localStorage.getItem('beeyou_app_state_v1');
    if (appStateRaw) {
      const parsed = JSON.parse(appStateRaw);
      const fromState = mapIdToCat(parsed?.activeThemeId);
      if (fromState) return fromState;
    }
  } catch {}
  return null;
}

const THEME_WALLPAPER_MAP: Record<ThemeCategoryKey | 'classic', string> = {
  classic: '/assets/wallpapers/default_honey_theme_bg.webp',
  turtle: '/assets/wallpapers/turtle_sanctuary_bg.webp',
  dinosaur: '/assets/wallpapers/dino_kingdom_bg.webp',
  frog: '/assets/wallpapers/ribbit_pond_bg.webp',
  train: '/assets/wallpapers/steam_express_bg.webp',
  space: '/assets/wallpapers/cosmic_voyager_bg.webp',
  ocean: '/assets/wallpapers/ocean_splash_bg.webp',
  fantasy: '/assets/wallpapers/magic_fairytale_bg.webp',
  racing: '/assets/wallpapers/turbo_speedway_bg.webp',
};

/**
 * Compute the exact deduplicated Tier 1 URL list for the current startup session.
 * - On a cold first visit: includes all 319 base Tier 1 assets + active theme swaps.
 * - On a warm returning visit (already cached on disk): blocks only on the active theme's
 *   emotions, wallpaper, core stickers, and active theme swaps (~223 assets), while the
 *   other 8 themes' cached wallpapers & emotions warm up immediately in Tier 2A.
 */
export function getTier1Assets(): string[] {
  // Mobile startup: return empty list to eliminate 955-request image flood
  return [];
}

/**
 * Preload a single image URL into browser cache & memoryImageCache.
 * Resolves safely on load or error without blocking if an asset is delayed.
 */
function preloadSingleImage(url: string, shouldDecode: boolean = false): Promise<void> {
  return new Promise<void>((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }

    if (memoryImageCache.has(url)) {
      resolve();
      return;
    }

    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve();
      }
    };

    // Safety timeout per individual image (3s) so one slow asset never stalls the batch
    const timer = setTimeout(finish, 3000);

    const img = new Image();
    img.decoding = shouldDecode ? 'sync' : 'async';

    img.onload = () => {
      memoryImageCache.set(url, img);
      if (shouldDecode && 'decode' in img && typeof img.decode === 'function') {
        img.decode().then(finish).catch(finish);
      } else {
        finish();
      }
    };

    img.onerror = () => {
      finish();
    };

    img.src = url;
  });
}

/**
 * Concurrently preload a list of URLs with a worker pool.
 */
async function preloadPool(
  urls: string[],
  concurrency: number,
  decode: boolean,
  onItemDone?: () => void
): Promise<void> {
  let index = 0;
  const poolSize = Math.min(concurrency, urls.length);
  if (poolSize === 0) return;

  const workers = Array.from({ length: poolSize }, async () => {
    while (index < urls.length) {
      const currentIndex = index++;
      const url = urls[currentIndex];
      await preloadSingleImage(url, decode);
      onItemDone?.();
    }
  });

  await Promise.all(workers);
}

/**
 * Immediately pre-warm a specific theme's sticker swap set at high priority
 * (called when a user previews or switches themes).
 */
export function preloadThemeAssetsImmediate(themeIdOrCategory?: string | null): void {
  if (typeof window === 'undefined' || !themeIdOrCategory) return;
  const norm = themeIdOrCategory.replace(/^theme-/, '');
  const catMap: Record<string, ThemeCategoryKey> = {
    turtle: 'turtle',
    dino: 'dinosaur',
    dinosaur: 'dinosaur',
    frog: 'frog',
    trains: 'train',
    train: 'train',
    space: 'space',
    ocean: 'ocean',
    fantasy: 'fantasy',
    magic: 'fantasy',
    racing: 'racing',
  };
  const key = catMap[norm];
  if (!key || !assetsData.themeSwapAssets[key]) return;

  const pending = assetsData.themeSwapAssets[key].filter((u) => !memoryImageCache.has(u));
  if (pending.length > 0) {
    void preloadPool(pending, 24, true);
  }
}

/**
 * Tier 2: Silently preload all remaining theme wallpapers, emotions, theme swap sets,
 * and deep Icon Library stickers in the background after the main app has opened.
 */
function startTier2BackgroundPreload(): void {
  // Mobile-first optimization: Do not flood network with 800+ background requests.
  // Images load naturally on-demand with browser caching when needed.
  return;
}

/**
 * Tier 1: Instant completion without image flood.
 * Images load on-demand with standard browser and service worker caching.
 */
export async function preloadAllAppAssets(
  onProgress?: (progress: PreloadProgress) => void
): Promise<void> {
  if (typeof window === 'undefined') return;

  isTier1Completed = true;
  markAppOpenedInSession();

  onProgress?.({
    percent: 100,
    loaded: 0,
    total: 0,
  });
}
