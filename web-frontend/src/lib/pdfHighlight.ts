const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Does this line of a PDF belong to the quoted passage? The quote usually spans
 * several lines, so a line counts when it contains the quote, is part of it, or
 * overlaps its start.
 */
export function isQuotedLine(line: string, quote: string): boolean {
  const text = normalize(line);
  const target = normalize(quote);
  if (!text || !target) return false;
  if (text.includes(target)) return true;
  if (text.length > 12 && target.includes(text)) return true;
  // The quote starts near the end of this line
  const words = target.split(' ');
  for (let n = Math.min(words.length - 1, 10); n >= 3; n -= 1) {
    if (text.endsWith(words.slice(0, n).join(' '))) return true;
  }
  // The quote ends at the start of this line
  for (let n = Math.min(words.length - 1, 10); n >= 3; n -= 1) {
    if (text.startsWith(words.slice(-n).join(' '))) return true;
  }
  return false;
}

export const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
