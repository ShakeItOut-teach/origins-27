import { subscriber } from "./subscriber";

export interface PlayedLink {
  readonly read: () => string | null;
  readonly subscribe: (listener: () => void) => () => void;
  readonly set: (code: string | null) => void;
}

export function createPlayedLink(): PlayedLink {
  let code: string | null = null;
  const listeners = new Set<() => void>();
  return {
    read: () => code,
    subscribe: subscriber(listeners),
    set(next) {
      code = next;
      for (const listener of listeners) listener();
    },
  };
}
