const DOUBLE_MS = 400;

export const isTooSoon = (last: number | null, at: number): boolean =>
  last !== null && at - last < DOUBLE_MS;
