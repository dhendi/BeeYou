/**
 * BeeYou Sticker Preloader
 * Proactively caches sticker images in memory to ensure 0ms instantaneous icon rendering
 * with zero pop-in flickering across themes, routines, and views.
 */

import { preloadThemeAssetsImmediate } from './appAssetPreloader';

const loadedCache = new Set<string>();

export function preloadStickerUrls(urls: string[], immediate = false) {
  if (typeof window === 'undefined') return;

  const pending = urls.filter((u) => u && !loadedCache.has(u));
  if (pending.length === 0) return;

  pending.forEach((u) => loadedCache.add(u));

  if (immediate) {
    // Immediate pre-warm
    pending.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    });
    return;
  }

  // Chunked idle preloading (6 parallel connections per chunk)
  let cursor = 0;
  const chunk = 6;

  const processChunk = () => {
    const slice = pending.slice(cursor, cursor + chunk);
    cursor += chunk;

    slice.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    });

    if (cursor < pending.length) {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(processChunk, { timeout: 150 });
      } else {
        setTimeout(processChunk, 40);
      }
    }
  };

  processChunk();
}

/**
 * Preloads all Turtle Sanctuary stickers immediately into the browser's cache.
 */
export function preloadTurtleThemeStickers() {
  preloadThemeAssetsImmediate('turtle');
}

/**
 * Preloads all Dino Kingdom stickers into the browser's cache during idle cycles.
 */
export function preloadDinoThemeStickers() {
  preloadThemeAssetsImmediate('dinosaur');
}

/**
 * Preloads all Ribbit Pond stickers into the browser's cache during idle cycles.
 */
export function preloadFrogThemeStickers() {
  preloadThemeAssetsImmediate('frog');
}

/**
 * Preloads all Steam Express stickers into the browser's cache during idle cycles.
 */
export function preloadSteamThemeStickers() {
  preloadThemeAssetsImmediate('train');
}

/**
 * Preloads all Cosmic Explorer (Space) stickers into the browser's cache during idle cycles.
 */
export function preloadSpaceThemeStickers() {
  preloadThemeAssetsImmediate('space');
}

/**
 * Preloads all Ocean Splash stickers into the browser's cache during idle cycles.
 */
export function preloadOceanThemeStickers() {
  preloadThemeAssetsImmediate('ocean');
}

/**
 * Preloads all Magic Fairytale stickers into the browser's cache during idle cycles.
 */
export function preloadFairytaleThemeStickers() {
  preloadThemeAssetsImmediate('fantasy');
}

/**
 * Preloads all Turbo Speedway stickers into the browser's cache during idle cycles.
 */
export function preloadRacingThemeStickers() {
  preloadThemeAssetsImmediate('racing');
}

/**
 * Preloads stickers for a specific theme ID.
 */
export function preloadThemeStickers(themeId?: string) {
  if (!themeId) return;
  preloadThemeAssetsImmediate(themeId);
}

/**
 * Mobile-first optimization: Do not flood network with hundreds of image requests on idle.
 * Images load on demand with standard browser caching.
 */
export function preloadAllStickersOnIdle() {
  return;
}
