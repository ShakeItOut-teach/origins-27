const DOUBLE_MS = 400;

export interface Sent {
  readonly count: number;
  readonly at: number;
}

export function isDoubleSend(last: Sent | null, at: number): boolean {
  return last !== null && last.count > 1 && at - last.at < DOUBLE_MS;
}
