// What was chosen, in words and in the cup. The engine keeps a line's options as plain names, so "Regular"
// could be the ice or the heat: each name is looked up in its item's groups again.
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { site } from '../content/site';
import { said } from './layers';

/** The group each option came from, in order; a name that is gone from the menu has none. */
function groupsOf(item: MenuItem | null | undefined, options: string[]): (string | null)[] {
  const left = (item?.modifierGroups ?? []).flatMap((g) => g.options.map((o) => ({ group: g.name, option: o.name })));
  return options.map((name) => { const i = left.findIndex((x) => x.option === name); return i < 0 ? null : left.splice(i, 1)[0]!.group; });
}
/** "Large, 75% sweetness, half ice, soy milk": without the allergen notes that belong to choosing. */
export function chosen(item: MenuItem | null | undefined, size: string | null | undefined, options: string[]): string {
  const from = groupsOf(item, options);
  const words = options.map((o, i) => {
    const name = said(o)[0].toLowerCase(); const group = from[i];
    return group && site.slider.test(group) ? `${name === 'none' ? 'no' : name} ${group.toLowerCase()}` : name;
  });
  const all = [size?.toLowerCase(), ...words].filter(Boolean).join(', ');
  return all.charAt(0).toUpperCase() + all.slice(1);
}
/** Only what lies in the cup as a layer. */
export const toppings = (item: MenuItem, options: string[]) => { const from = groupsOf(item, options); return options.filter((_, i) => !!from[i] && site.layers.test(from[i]!)); };
