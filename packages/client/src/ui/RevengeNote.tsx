import type { PlayerState, Rival } from "@o27/core";
import { revengeOffer } from "../game/revenge";
import { fillText, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly rival: Rival;
  readonly isFriend: boolean;
}

export function RevengeNote({ state, lang, rival, isFriend }: Props) {
  const offer = isFriend ? null : revengeOffer(state, rival);
  if (offer === null) return null;
  const time = formatCountdown(offer.leftMs, lang);
  return (
    <span className="send-note" data-testid="revenge">
      {fillText(translate(lang, "essence.avengeWithin"), { time, n: String(offer.essences) })}
    </span>
  );
}
