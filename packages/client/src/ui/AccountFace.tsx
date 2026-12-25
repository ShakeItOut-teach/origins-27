import { shownPortrait } from "@o27/core";
import { useSyncExternalStore } from "react";
import { ownCell } from "../game/ownCell";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { Portrait } from "./Portrait";
import "./AccountFace.css";

export function AccountFace({
  store,
}: {
  readonly store: Pick<GameStore, "subscribe" | "getState">;
  readonly lang: Lang;
}) {
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  return (
    <span className="account-face" data-testid="account-face">
      <Portrait {...shownPortrait(state)} {...ownCell(state)} size="icon" />
    </span>
  );
}
