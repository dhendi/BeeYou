// Strict allowlist of supported application languages
export const ALLOWED_LANGUAGES = new Set([
  'en',
  'es',
  'fr',
  'fr-ca',
  'fr_ca',
  'de',
  'el',
  'ja',
  'ko',
  'ru',
  'vi',
  'zh',
  'zh-cn',
  'zh_cn',
  'it',
  'pt',
]);

export function normalizeLanguageCode(lang: unknown): string | null {
  if (!lang || typeof lang !== 'string') return null;
  const clean = lang.trim().toLowerCase();
  if (!ALLOWED_LANGUAGES.has(clean)) {
    // Check 2-letter prefix if exact match not found
    const prefix = clean.substring(0, 2);
    if (!ALLOWED_LANGUAGES.has(prefix)) {
      return null;
    }
  }

  if (clean === 'fr_ca' || clean === 'fr-ca') return 'fr-CA';
  if (clean === 'zh' || clean.startsWith('zh')) return 'zh-CN';
  return clean.substring(0, 2);
}

export function validateTextInput(raw: unknown, maxLength = 150): { valid: boolean; error?: string; cleanText?: string } {
  if (raw === undefined || raw === null || typeof raw !== 'string') {
    return { valid: false, error: 'Text parameter is required and must be a string.' };
  }

  // Strip control characters (ASCII 0-31 and 127) to block injection / null-byte bypasses
  const stripped = raw.replace(/[\x00-\x1F\x7F]/g, '').trim();

  if (!stripped) {
    return { valid: false, error: 'Text parameter cannot be empty or whitespace only.' };
  }

  if (stripped.length > maxLength) {
    return {
      valid: false,
      error: `Text exceeds maximum allowed length of ${maxLength} characters (received ${stripped.length}).`,
    };
  }

  return { valid: true, cleanText: stripped };
}
