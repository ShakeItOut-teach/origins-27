import type { PlayerState, Rival } from "@o27/core";
import { essencesFact } from "../game/essenceReport";
import { revengeOffer } from "../game/revenge";
import { fillText, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly rival: Rival;
}

export function RevengeNote({ state, lang, rival }: Props) {
  const offer = revengeOffer(state, rival);
  if (offer === null) return null;
  const time = formatCountdown(offer.leftMs, lang);
  return (
    <span className="send-note" data-testid="revenge">
      {fillText(translate(lang, "essence.avengeWithin"), { time })}{" "}
      <FactView fact={essencesFact(lang, offer.essences)} />
    </span>
  );
}
