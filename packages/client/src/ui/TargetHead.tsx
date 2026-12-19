import type { CutTarget } from "../game/cutTargets";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./TargetForecast.css";

/**
 * Le haut de la fiche d'une cible (prototype v3) : sa gravure sur la planche, et qui elle est,
 * dans sa couleur doublée d'un mot (G-57) : « Le monde · proie », « Un autre joueur · rival ».
 */
export function TargetHead({ target, lang }: { readonly target: CutTarget; readonly lang: Lang }) {
  return (
    <div className={`target-head is-${target.side}`} data-testid="target-head">
      <img src={target.art} alt="" draggable={false} />
      <p className="target-kicker">
        <i className={`cut-dot is-${target.side}`} aria-hidden="true" />
        {translate(lang, `cut.side.${target.side}`)} · {translate(lang, `cut.kind.${target.kind}`)}
      </p>
    </div>
  );
}
