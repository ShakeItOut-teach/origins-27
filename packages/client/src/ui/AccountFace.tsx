import { useSyncExternalStore } from "react";
import { useMissingHead } from "../game/missingHead";
import { ownLook, wearsOwnCell } from "../game/playerLook";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { TrueCell } from "./TrueCell";
import { Portrait } from "./Portrait";
import { ScreenGlyph } from "./ScreenGlyph";
import "./AccountFace.css";

export function AccountFace({
  store,
  lang,
}: {
  readonly store: Pick<GameStore, "subscribe" | "getState">;
  readonly lang: Lang;
}) {
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const [missing, setMissing] = useMissingHead();
  const worn = ownLook(state);
  if (worn.figure === missing) return <ScreenGlyph id="account" />;
  return (
    <span className="account-face" data-testid="account-face">
      {wearsOwnCell(worn) ? (
        <TrueCell {...{ state, lang }} size="icon" />
      ) : (
        <Portrait {...worn} size="icon" onMissing={setMissing} />
      )}
    </span>
  );
}
