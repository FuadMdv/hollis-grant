/** Jaro-Winkler: 1 for the same word, near 1 for a small typing slip, lower for different words. */
export function jaroWinkler(a: string, b: string) {
  if (a === b) return 1;
  const reach = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const taken = new Array<boolean>(b.length).fill(false);
  const fromA: string[] = [];
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - reach); j < Math.min(b.length, i + reach + 1); j++) {
      if (!taken[j] && a[i] === b[j]) {
        taken[j] = true;
        fromA.push(a[i]);
        break;
      }
    }
  }
  if (!fromA.length) return 0;
  const fromB = [...b].filter((_, j) => taken[j]);
  const swapped = fromA.filter((letter, i) => letter !== fromB[i]).length / 2;
  const shared = fromA.length;
  const jaro = (shared / a.length + shared / b.length + (shared - swapped) / shared) / 3;
  let prefix = 0;
  while (prefix < 4 && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

/** How many letters were added, dropped, changed or swapped with a neighbour. */
export function editDistance(a: string, b: string) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

const CLOSE = 0.89;

/**
 * Is one word a likely misspelling of the other? Both measures must agree: Jaro-Winkler rewards a shared start, so on
 * its own it would call "Brightway" and "Brightwater" the same word.
 */
export function isCloseSpelling(a: string, b: string) {
  if (/\d/.test(a + b)) return false; // "Unit 4" and "Unit 5" are never a typing slip.
  const shorter = Math.min(a.length, b.length);
  if (shorter < 4) return false;
  return editDistance(a, b) <= (shorter >= 10 ? 2 : 1) && jaroWinkler(a, b) >= CLOSE;
}
