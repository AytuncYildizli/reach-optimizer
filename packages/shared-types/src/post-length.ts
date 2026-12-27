/**
 * The length of a post as X counts it, up to 280: an address counts 23, a
 * Chinese, Japanese or Korean character or an emoji 2, everything else 1.
 * Punctuation right after an address is not part of it.
 */
export function postLength(text: string): number {
  const plain = text.normalize('NFC').replace(/https?:\/\/[!-~]*[\w/=#&%+-]/g, 'x'.repeat(23));
  // The characters that count once, from config/v3.json in twitter/twitter-text.
  const once = /[\0-\u10FF\u2000-\u200D\u2010-\u201F\u2032-\u2037]/;
  return Array.from(plain).reduce((sum, char) => sum + (once.test(char) ? 1 : 2), 0);
}
