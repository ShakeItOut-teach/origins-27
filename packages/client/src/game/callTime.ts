export const CALL_MS = 10_000;

export function cutLate(later: (run: () => void, ms: number) => void): AbortSignal {
  const controller = new AbortController();
  later(() => {
    controller.abort();
  }, CALL_MS);
  return controller.signal;
}
