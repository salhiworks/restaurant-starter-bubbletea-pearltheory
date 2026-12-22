// What the starter keeps fixed. The owner edits the rest from the dashboard's
// Website page (./schema.ts); the menu, prices, hours and ordering rules come
// from the engine. Fictional business.
export const site = {
  starterId: 'bubbletea-pearltheory',
  locale: 'en-US',
  /** A required single choice with one of these words in its name, and three to seven options, is drawn
   *  as a slider with stops (src/site/Stops.tsx). The stops are the options, in the menu's own order. */
  slider: /\b(sweet|sweetness|sugar|ice|heat|spice)\b/i,
  /** A group whose name matches is drawn inside the cup, one layer per chosen option (src/lib/layers.ts). */
  layers: /\b(toppings?|add-?ins?)\b/i,
} as const;
