export const FULL = 2 * Math.PI;

export const mix = (from: number, to: number, part: number): number => from + (to - from) * part;

export const frac = (n: number): number => n - Math.floor(n);
