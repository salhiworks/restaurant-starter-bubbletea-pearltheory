// How wide a word is in M PLUS Rounded 1c Black, in thousandths of its size: enough to fit a name of
// any length beside the cup before it is drawn, so nothing is measured or moved after the page appears.
const W: Record<string, number> = { A: 676, B: 641, C: 656, D: 701, E: 616, F: 601, G: 726, H: 726, I: 386, J: 591, K: 682, L: 621, M: 866, N: 726, O: 756, P: 656, Q: 767, R: 669, S: 616, T: 676, U: 706, V: 676, W: 906, X: 665, Y: 662, Z: 646, a: 596, b: 641, c: 536, d: 641, e: 581, f: 561, g: 626, h: 636, i: 366, j: 421, k: 613, l: 366, m: 881, n: 631, o: 596, p: 636, q: 636, r: 526, s: 546, t: 551, u: 626, v: 577, w: 824, x: 570, y: 582, z: 586, ' ': 298, '&': 772, "'": 336, '’': 344, '-': 496, '.': 386, ',': 359, '!': 440 };
export const TRACKING = -0.045;
/** The word's length for a letter size of 1. */
export function wordWidth(word: string) {
  const plain = word.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  return Math.max(0.6, [...plain].reduce((n, ch) => n + (W[ch] ?? 660) / 1000 + TRACKING, 0));
}
/** A name in two halves, one for each side of the cup: "Brown | sugar", "Pearl | milk tea". One word stays whole. */
export function halves(name: string): [string[], string[]] {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return [words, []];
  const at = Math.floor(words.length / 2);
  return [words.slice(0, at), words.slice(at)];
}
