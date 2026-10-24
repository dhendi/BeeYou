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

  // Temporarily protect standard abbreviations from having their periods stripped
  cleaned = cleaned.replace(/\b(dr|mr|mrs|ms|prof|st|etc|vs)\./gi, '$1\uE000');
  cleaned = cleaned.replace(/\b([a-zA-Z])\.([a-zA-Z])\./g, '$1\uE000$2\uE000'); // e.g. a.m., p.m., e.g., i.e.

  // Remove artificial word-by-word internal periods (e.g., "I. want. a. drink." -> "I want a drink.")
  // Note: Commas (lists, clauses), decimals (3.5), and multilingual punctuation are strictly preserved.
  cleaned = cleaned.replace(/([a-zA-Z\u00C0-\u024F])\.(?=\s+[a-zA-Z0-9\u00C0-\u024F])/g, '$1');

  // Convert robotic mid-phrase semicolons or colons between words into a natural comma pause
  cleaned = cleaned.replace(/([a-zA-Z0-9\u00C0-\u024F])\s*[;:]\s*(?=[a-zA-Z0-9\u00C0-\u024F])/g, '$1, ');

  // Restore protected abbreviation periods
  cleaned = cleaned.replace(/\uE000/g, '.');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  if (!cleaned) return '';

  // Detect if original text intentionally ended with a question mark or exclamation mark
  const isQuestion = /\?$/.test(text.trim());
  const isExclamation = /!$/.test(text.trim());

  // Remove any remaining trailing punctuation before adding the final sentence cadence mark
  cleaned = cleaned.replace(/[\.,;:!\?\s]+$/, '');
  if (!cleaned) return '';

  // Capitalize first letter
  cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

  // Add final cadence mark:
  // - Multi-word phrases or sentences get terminal punctuation (., ?, !) for natural human sentence cadence
  // - Single isolated AAC word tiles remain open without a trailing period to prevent unnatural falling pitch drops
  if (isQuestion) {
    cleaned += '?';
  } else if (isExclamation) {
    cleaned += '!';
  } else if (cleaned.includes(' ')) {
    cleaned += '.';
  }

  return cleaned;
}
