import { AccountsFullError, SESSION_KEY } from "./session";

export const RETRY_MS = 3_000;
export const ACCOUNT_RETRY_MS = 15_000;

export type VisitKind = "tell" | "leave" | "follow";

interface Telling {
  readonly asked: (at: number) => void;
  readonly answered: () => void;
  readonly reset: (at: number) => void;
}

export interface Retry {
  readonly fresh: (kind: VisitKind) => void;
  readonly after: (
    error: unknown,
    run: (kind: VisitKind, again: true) => void,
    kind: VisitKind,
  ) => void;
  readonly stop: () => void;
}

export function createRetry(
  telling: Telling,
  now: () => number,
  page: EventTarget | undefined,
): Retry {
  const waits = new Map<VisitKind, () => void>();
  const drop = (kind: VisitKind): void => {
    const cancel = waits.get(kind);
    if (cancel === undefined) return;
    cancel();
    if (kind === "tell") telling.answered();
  };
  const stop = (): void => {
    for (const cancel of waits.values()) cancel();
  };
  return {
    fresh(kind) {
      drop(kind);
      if (kind === "tell") telling.asked(now());
    },
    after(error, run, kind) {
      const alone = error instanceof AccountsFullError;
      if (alone) {
        stop();
        telling.reset(now());
      } else drop(kind);
      const cancel = (): void => {
        clearTimeout(timer);
        page?.removeEventListener("online", go);
        page?.removeEventListener("storage", stored);
        waits.delete(kind);
      };
      const go = (): void => {
        cancel();
        run(kind, true);
      };
      const stored = (event: Event): void => {
        if ((event as StorageEvent).key === SESSION_KEY) go();
      };
      const timer = setTimeout(go, alone ? ACCOUNT_RETRY_MS : RETRY_MS);
      page?.addEventListener("online", go);
      page?.addEventListener("storage", stored);
      waits.set(kind, cancel);
    },
    stop,
  };
}
