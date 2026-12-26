import { slotOf } from "@o27/core";
import { useContext, useEffect } from "react";
import { Raiding } from "../game/raiding";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import "./SendSheet.css";

export function RaiderWarning(props: {
  readonly tier: number;
  readonly rival: string;
  readonly lang: Lang;
}) {
  const { tier, rival, lang } = props;
  const slot = slotOf(rival);
  const raiding = useContext(Raiding);
  const shown = slot !== null && isVisible("friends", tier) && raiding.includes(slot);
  useEffect(() => {
    if (shown) noteGesture("friendRaiderWarned");
  }, [shown]);
  if (!shown) return null;
  return (
    <p className="send-note is-warning" data-testid="friend-raider">
      {translate(lang, "friends.raider.warning")}
    </p>
  );
}
