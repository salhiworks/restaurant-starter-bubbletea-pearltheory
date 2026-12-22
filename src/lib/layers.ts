// Toppings as layers in the cup. Each chosen option finds its picture by a word in its name; one that
// matches nothing is drawn as crystal boba. A layer is a picture of the same cup filled with that topping
// alone, seen only between two heights (src/site/Cup.tsx), so it always fits the cup.
import { CUP } from './cup.ts';

const PICTURES: [RegExp, string][] = [
  [/foam|cream/i, 'photos/cheese-black.png'],
  [/crystal|agar/i, 'photos/top-crystal.png'],
  [/grass|herbal/i, 'photos/top-grass.png'],
  [/lychee|coconut|nata|jelly/i, 'photos/top-lychee.png'],
  [/pudding|custard/i, 'photos/top-pudding.png'],
  [/bean/i, 'photos/top-redbean.png'],
  [/tapioca|pearl|boba/i, 'photos/top-pearls.png'],
];
/** Drinks whose own picture already has pearls at the bottom: other layers lie on top of those. */
const BED = /\/(brown-sugar-\w+|pearl-milk-tea)\.png$/;
export const isPearls = (option: string) => /tapioca|\bpearls?\b/i.test(option);
const isFoam = (option: string) => /foam/i.test(option);
export const layerPicture = (option: string) => PICTURES.find(([re]) => re.test(option))?.[1] ?? 'photos/top-crystal.png';
/** "Soy milk (contains soy)": the choice, and what has to be known about it. */
export function said(name: string): [string, string | null] { const m = /^(.*?)\s*\(([^)]+)\)$/.exec(name); return m ? [m[1]!, m[2]!] : [name, null]; }

export type Layer = { key: string; path: string; top: number; bottom: number };
/** The layers of a cup from the bottom up, in the order they were chosen, with foam always on top. */
export function layersOf(image: string | null, options: string[]): Layer[] {
  let from: number = image && BED.test(image) ? CUP.bed : CUP.floor;
  const low = options.filter((o) => !isFoam(o));
  const each = Math.min(0.15, (from - 0.42) / Math.max(1, low.length));
  const out: Layer[] = low.map((o) => {
    const deep = each * (isPearls(o) && from === CUP.floor ? 1.45 : 1);
    const l = { key: o, path: layerPicture(o), top: from - deep, bottom: from };
    from -= deep;
    return l;
  });
  for (const o of options.filter(isFoam)) out.push({ key: o, path: PICTURES[0]![1], top: -0.02, bottom: 0.3 });
  return out;
}
