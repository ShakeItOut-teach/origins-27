import { shownPortrait } from "@o27/core";
import type { FigureId } from "@o27/data";
import { useState, useSyncExternalStore } from "react";
import { ownCell } from "../game/ownCell";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { Portrait } from "./Portrait";
import { ScreenGlyph } from "./ScreenGlyph";
import "./AccountFace.css";

export function AccountFace({
  store,
}: {
  readonly store: Pick<GameStore, "subscribe" | "getState">;
  readonly lang: Lang;
}) {
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const [missing, setMissing] = useState<FigureId | null>(null);
  const worn = shownPortrait(state);
  if (worn.figure === missing) return <ScreenGlyph id="account" />;
  return (
    <span className="account-face" data-testid="account-face">
      <Portrait {...worn} {...ownCell(state)} size="icon" onMissing={setMissing} />
    </span>
  );
}
