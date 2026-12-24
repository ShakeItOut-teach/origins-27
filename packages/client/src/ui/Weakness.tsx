import { STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { PreyKind } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";

export function Weakness({ kind, lang }: { readonly kind: PreyKind; readonly lang: Lang }) {
  const weakness = TROOP_IDS.find((id) => STRONG_AGAINST[id] === kind) ?? "hunter";
  return (
    <p className="send-note send-weakness">
      {translate(lang, "label.weaknessIs")} <TroopIcon id={weakness} />
      <strong>{translate(lang, `troop.${weakness}.name`)}</strong>
    </p>
  );
}
