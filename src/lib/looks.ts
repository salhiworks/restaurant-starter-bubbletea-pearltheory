// The ways a category can stand on the page (src/site/Shelves.tsx, styles.css). The owner picks one per category.
export const LOOKS = [
  { value: 'syrup', label: 'Big, on dark syrup' },
  { value: 'shelf', label: 'Side by side on a shelf' },
  { value: 'light', label: 'In front of the lit wall' },
  { value: 'close', label: 'One very close, the rest beside it' },
  { value: 'tops', label: 'Only the tops, behind the counter' },
  { value: 'lean', label: 'Leaning' },
  { value: 'plates', label: 'Food, wide' },
] as const;
export type Look = (typeof LOOKS)[number]['value'];
export const isLook = (x: unknown): x is Look => LOOKS.some((l) => l.value === x);
