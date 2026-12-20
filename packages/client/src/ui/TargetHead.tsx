import { SIDE_ICONS } from "../game/cutText";
import type { CutTarget } from "../game/cutTargets";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import "./TargetForecast.css";

/**
 * Le haut de la fiche d'une cible (prototype v3) : sa gravure sur la planche, et qui elle est :
 * sa couleur doublée de l'icône de son camp (G-57) ; « Le monde · proie » n'est dit qu'à voix haute
 * (règle du propriétaire du 20/12/2026, ADR 0143).
 */
export function TargetHead({ target, lang }: { readonly target: CutTarget; readonly lang: Lang }) {
  return (
    <div className={`target-head is-${target.side}`} data-testid="target-head">
      <img src={target.art} alt="" draggable={false} />
      <p className="target-kicker">
        <i className={`cut-dot is-${target.side}`} aria-hidden="true" />
        <LineIcon name={SIDE_ICONS[target.side]} size={20} />
        <span className="forecast-say">
          {translate(lang, "cut.kicker")
            .replace("{s}", translate(lang, `cut.side.${target.side}`))
            .replace("{k}", translate(lang, `cut.kind.${target.kind}`))}
        </span>
      </p>
    </div>
  );
}
