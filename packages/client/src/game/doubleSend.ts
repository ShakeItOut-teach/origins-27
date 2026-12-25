const DOUBLE_MS = 400;

export function isDoubleSend(last: number | null, at: number): boolean {
  return last !== null && at - last < DOUBLE_MS;
}
