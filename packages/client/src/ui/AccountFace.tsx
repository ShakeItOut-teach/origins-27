import { shownPortrait } from "@o27/core";
import { useSyncExternalStore } from "react";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { useOwnCell } from "../game/useOwnCell";
import { Portrait } from "./Portrait";
import "./AccountFace.css";

export function AccountFace({
  store,
}: {
  readonly store: Pick<GameStore, "subscribe" | "getState">;
  readonly lang: Lang;
}) {
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const cell = useOwnCell(state);
  return (
    <span className="account-face" data-testid="account-face">
      <Portrait {...shownPortrait(state)} {...cell} size="icon" />
    </span>
  );
}
