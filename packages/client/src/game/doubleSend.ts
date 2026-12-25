const DOUBLE_MS = 400;

export interface Sent {
  readonly count: number;
  readonly at: number;
}

export const isTooSoon = (last: number | null, at: number): boolean =>
  last !== null && at - last < DOUBLE_MS;

export function isDoubleSend(last: Sent | null, at: number): boolean {
  return last !== null && last.count > 1 && isTooSoon(last.at, at);
}
