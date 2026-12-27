import type { PlayerState } from "@o27/core";
import type { OwnName } from "./ownName";

export interface NameActions {
  readonly renamed: (name: string | null, chosenAt: number | null) => void;
}

export const nameActions = (
  own: OwnName,
  state: () => PlayerState,
  commit: (next: PlayerState, events: readonly [], forceSave: true) => void,
): NameActions => ({
  renamed(name, chosenAt) {
    commit(own.take(state(), name, chosenAt), [], true);
  },
});
