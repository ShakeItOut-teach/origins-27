import { AccountsFullError } from "./session";

export const RETRY_MS = 3_000;
export const ACCOUNT_RETRY_MS = 15_000;

export interface Retry {
  readonly after: <Kind>(
    error: unknown,
    run: (kind: Kind, again: true) => void,
    kind: Kind,
  ) => boolean;
  readonly stop: () => void;
}

export function createRetry(): Retry {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const stop = (): void => {
    if (timer !== null) clearTimeout(timer);
  };
  return {
    after(error, run, kind) {
      const alone = error instanceof AccountsFullError;
      if (alone) stop();

      timer = setTimeout(run, alone ? ACCOUNT_RETRY_MS : RETRY_MS, kind, true);
      return alone;
    },
    stop,
  };
}
