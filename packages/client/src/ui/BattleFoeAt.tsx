import type { Battle } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useEffect } from "react";
import { formatCoords } from "../game/coords";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { requestMapFocus } from "../game/mapFocus";
import "./BattleFoeAt.css";

/**
 * Dans le rapport d'un combat : où était l'autre camp à l'instant du combat, figé (ADR 0063).
 * Il a pu bouger depuis ; le rapport garde cet endroit. « Voir sur la carte » ferme le rapport
 * et centre l'océan sur la case. Les deux gestes sont comptés (règle C-17).
 */
export function BattleFoeAt(props: {
  readonly lang: Lang;
  readonly battle: Battle;
  /** Le moment du combat : un autre rapport ouvert se compte une fois de plus. */
  readonly at: number;
  readonly onClose: () => void;
  /** Dans le récit, « Refaire » est le bouton principal : celui-ci se fait discret (G-10). */
  readonly quiet?: boolean;
}) {
  const { lang, battle, onClose } = props;
  const foeAt = battle.foeAt;
  const located = foeAt !== undefined;
  useEffect(() => {
    if (located) noteGesture("foeAtSeen");
  }, [located, props.at]);
  if (foeAt === undefined) return null;
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <section className="battle-foe-at" data-testid="battle-foe-at">
      <p>
        {t(battle.mine === "attacker" ? "battle.foeAt.raid" : "battle.foeAt.defense").replace(
          "{at}",
          formatCoords(lang, foeAt),
        )}
      </p>
      <button
        type="button"
        className={`button${props.quiet === true ? " button-quiet" : ""} battle-foe-show`}
        data-testid="battle-foe-show"
        onClick={() => {
          noteGesture("foeAtMap");
          requestMapFocus(foeAt);
          onClose();
        }}
      >
        {t("battle.foeAt.show")}
      </button>
    </section>
  );
}
