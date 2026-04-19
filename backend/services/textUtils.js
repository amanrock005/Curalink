/** @param {string} s */
export function normalizeTitle(s) {
  if (!s) return '';
  return s
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** @param {string} text */
export function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .match(/[a-z0-9]{2,}/g) || [];
}

/** @param {string[]} a @param {string[]} b */
export function tokenOverlapScore(a, b) {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  let hit = 0;
  for (const t of a) if (setB.has(t)) hit++;
  return hit / Math.sqrt(a.length * b.length);
}

/** OpenAlex inverted index → plain text */
export function reconstructAbstract(invertedIndex) {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const slots = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) slots[pos] = word;
  }
  return slots.filter(Boolean).join(' ');
}
