import { normalizeDualLabel } from '../aacGrammar';

/**
 * Strips all Unicode emojis from input text for clean, natural speech synthesis.
 */
export function stripEmojis(text: string): string {
  if (!text) return '';
  return text
    // Replace standard Unicode emoji ranges and presentation selectors
    .replace(/[\u{1F600}-\u{1F64F}]/gu, '') // Emoticons
    .replace(/[\u{1F300}-\u{1F5FF}]/gu, '') // Misc Symbols and Pictographs
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, '') // Transport and Map
    .replace(/[\u{1F700}-\u{1F77F}]/gu, '') // Alchemical Symbols
    .replace(/[\u{1F780}-\u{1F7FF}]/gu, '') // Geometric Shapes Extended
    .replace(/[\u{1F800}-\u{1F8FF}]/gu, '') // Supplemental Arrows-C
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '') // Supplemental Symbols and Pictographs
    .replace(/[\u{1FA00}-\u{1FA6F}]/gu, '') // Chess Symbols
    .replace(/[\u{1FA70}-\u{1FAFF}]/gu, '') // Symbols and Pictographs Extended-A
    .replace(/[\u{2600}-\u{26FF}]/gu, '')   // Misc symbols (sun, umbrella, etc.)
    .replace(/[\u{2700}-\u{27BF}]/gu, '')   // Dingbats (sparkles, checkmarks, etc.)
    .replace(/[\u{FE00}-\u{FE0F}]/gu, '')   // Variation Selectors
    .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '') // Flags
    .replace(/\p{Extended_Pictographic}/gu, '') // Modern Unicode Extended Pictographic
    .replace(/\s+/g, ' ')                   // Collapse multiple spaces
    .trim();
}

/**
 * Format phrases for natural human speech cadence and conversational prosody without emojis.
 * Removes artificial internal word-by-word periods while preserving commas, decimals,
 * abbreviations, and terminal question/exclamation marks.
 */
export function formatForNaturalSpeech(text: string): string {
  let cleaned = stripEmojis(text.trim()).replace(/\s+/g, ' ');
  if (!cleaned) return '';

  // Clean dual slash labels like "My / Mine", "I / Me", "Yes / Good", "No / Stop"
  // Normalizes to the primary word while safely preserving user phrases like "tea and/or coffee"
  cleaned = normalizeDualLabel(cleaned);

  // Protect standard abbreviations from having their periods stripped
  cleaned = cleaned.replace(/\b(dr|mr|mrs|ms|prof|st|etc|vs)\./gi, '$1\uE000');
  cleaned = cleaned.replace(/\b([a-zA-Z])\.([a-zA-Z])\./g, '$1\uE000$2\uE000'); // e.g. a.m., p.m., e.g., i.e.

  // Remove artificial word-by-word internal periods across all languages (Latin, Greek, Cyrillic, CJK, etc.)
  // e.g. "I. want. water." -> "I want water", "θέλω. νερό." -> "θέλω νερό"
  cleaned = cleaned.replace(/([\p{L}\p{N}])\.(?=\s+[\p{L}\p{N}])/gu, '$1');

  // Convert robotic mid-phrase colons between words into a natural comma pause
  cleaned = cleaned.replace(/([\p{L}\p{N}])\s*[:]\s*(?=[\p{L}\p{N}])/gu, '$1, ');

  // Convert mid-phrase semicolons between Latin words into comma pauses, safely preserving Greek semicolons (which are question marks)
  cleaned = cleaned.replace(/([a-zA-Z0-9])\s*[;]\s*(?=[a-zA-Z0-9])/g, '$1, ');

  // Restore protected abbreviation periods
  cleaned = cleaned.replace(/\uE000/g, '.');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  if (!cleaned) return '';

  // Detect if original text intentionally ended with a question mark or exclamation mark
  // Supports ASCII (?, !), full-width Japanese/CJK (？, ！), Greek semicolon (;) and Greek question mark (;, U+037E)
  const isQuestion = /[\?？;;]$/.test(text.trim());
  const isExclamation = /[!！]$/.test(text.trim());

  // Remove any remaining trailing punctuation before adding the final sentence cadence mark
  // Strips ASCII .,;:!? as well as full-width and Greek question/sentence marks
  cleaned = cleaned.replace(/[\.,;:!\?\s\u037E\u3002\uFF1F\uFF01\u3001]+$/, '');
  if (!cleaned) return '';

  // Capitalize first letter
  cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

  // Check if Japanese or Chinese (CJK characters present)
  const isCJK = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(cleaned);
  // Detect if multi-word: has spaces, or for CJK has 4+ characters or particles
  const isMultiWord = cleaned.includes(' ') || (isCJK && cleaned.length >= 4);

  // For isolated single-character pronoun "I" (or "I / Me" normalized), format to phonetic "eye"
  // so browser TTS engines (especially Apple WebKit / iOS Safari AVFoundation) do not announce "capital I".
  if (!isMultiWord && (cleaned === 'I' || cleaned === 'i')) {
    cleaned = 'eye';
  }

  // Add final cadence mark:
  // - Multi-word phrases or sentences get terminal punctuation (., ?, !, 。, ？, ！) for natural human sentence cadence
  // - Single isolated AAC word tiles remain open without a trailing period to prevent unnatural falling pitch drops
  if (isQuestion) {
    cleaned += isCJK ? '？' : '?';
  } else if (isExclamation) {
    cleaned += isCJK ? '！' : '!';
  } else if (isMultiWord) {
    cleaned += isCJK ? '。' : '.';
  }

  return cleaned;
}
