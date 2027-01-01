import type { PlayerState } from "@o27/core";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hidden: boolean;
  readonly isGuided: boolean;
}

export function CellHint({ state, lang, hidden, isGuided }: Props) {
  if (hidden || isGuided || state.counters.harvests > 0) return null;
  return <p className="hint">{translate(lang, "hint.tap")}</p>;
}
