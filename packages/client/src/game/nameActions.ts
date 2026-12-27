import { withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { HiddenName } from "@o27/data/name-reports";
import { hideName, unnamed } from "./nameVeil";
import type { OwnName } from "./ownName";

export interface NameActions {
  readonly renamed: (name: string | null, chosenAt: number | null) => void;
  readonly nameReported: (hidden: HiddenName) => void;
}

export const nameActions = (
  own: OwnName,
  state: () => PlayerState,
  commit: (next: PlayerState, events: readonly [], forceSave: true) => void,
): NameActions => ({
  renamed(name, chosenAt) {
    const at = chosenAt === null ? null : Math.min(chosenAt, state().now);
    commit(own.take(state(), name, at), [], true);
  },
  nameReported(hidden) {
    hideName(hidden);
    const { crowd } = state();
    if (crowd !== undefined) commit(withCrowd(state(), unnamed(crowd)), [], true);
  },
});
