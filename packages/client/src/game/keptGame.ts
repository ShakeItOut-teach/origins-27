import { deserializeState, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { writeText } from "./shelf";

export const SAVE_KEY = "o27.partie-locale.v1";

interface KeptDeps {
  readonly storage: Pick<Storage, "getItem" | "setItem">;
  readonly saveKey?: string;
  readonly remote?: object;
}

function readKept(kept: string | null): PlayerState | null {
  try {
    return kept === null ? null : deserializeState(kept);
  } catch {
    return null;
  }
}

export function keptGame({ storage, saveKey = SAVE_KEY, remote }: KeptDeps) {
  let kept = storage.getItem(saveKey);
  return {
    saved: readKept(kept),
    keep: (state: PlayerState, fromServer = false): void => {
      const stored = storage.getItem(saveKey);
      if (remote !== undefined && stored !== kept) {
        if (!fromServer) return;
        const holds = (text: string | null) => readKept(text)?.seed === state.seed;
        if (holds(kept) && !holds(stored)) return;
      }
      const next = serializeState(state);
      if (writeText(storage, saveKey, next)) kept = next;
    },
  };
}
