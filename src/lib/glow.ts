// The light a drink throws on the counter in front of it. Only light: nothing is ever written on it.
export const GLOW = {
  amber: '#e08a3a', yellow: '#ffc21a', orange: '#ff9a4d', green: '#9bc53d', pink: '#ff7a93', violet: '#8f5fd6', cream: '#fff1d8',
} as const;
export type Glow = keyof typeof GLOW;
export const GLOW_NAMES = Object.keys(GLOW) as Glow[];
export const isGlow = (x: unknown): x is Glow => typeof x === 'string' && x in GLOW;
