import type { PlayerState } from "@o27/core";
import { essencesOf, essencesOpen } from "@o27/core/hero-page";
import { useState } from "react";
import { heroName } from "../game/heroView";
import { fillText, formatCount, pluralForm, translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
}

const waits = (state: PlayerState): boolean =>
  essencesOpen(state) && essencesOf(state.heroes).waiting > 0;

export function FollowLine({ state, lang }: Props) {
  const [asked] = useState(() => waits(state));
  if (!asked) return null;
  const { followed, waiting } = essencesOf(state.heroes);
  const text =
    waiting === 0 && followed !== null
      ? fillText(translate(lang, "essence.waitingEnd"), { name: heroName(lang, followed) })
      : fillText(translate(lang, `essence.waiting.${pluralForm(waiting, lang)}`), {
          n: formatCount(waiting, lang),
        });
  return (
    <p className="hero-follow-line" role="status" data-testid="follow-line">
      {text}
    </p>
  );
}
