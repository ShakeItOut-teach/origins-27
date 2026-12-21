import { formatFactor } from "../game/cutText";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

/**
 * Ce qu'on sait d'une zone, en icônes et en chiffres (règle du propriétaire du 20/12/2026, ADR
 * 0143) : le jour où elle s'ouvre, sa richesse (« ×1,4 »), sa garde (« ×1,3 »). Chaque chiffre est
 * dit en entier à voix haute ; le « ? » de la carte nomme les icônes.
 */
export function CutFacts(props: {
  readonly lang: Lang;
  readonly day?: number;
  readonly rich: number;
  readonly guard?: number;
  readonly className?: string;
}) {
  const { lang } = props;
  const t = translate.bind(null, lang);
  const rich = formatFactor(props.rich, lang);
  const guard = props.guard === undefined ? null : formatFactor(props.guard, lang);
  return (
    <p className={`cut-facts${props.className === undefined ? "" : ` ${props.className}`}`}>
      {props.day !== undefined && (
        <span>
          <LineIcon name="day" size={20} />
          <b aria-hidden="true">{String(props.day)}</b>
          <span className="voice-only">{fillText(t("cut.opens"), { n: String(props.day) })}</span>
        </span>
      )}
      <span>
        <LineIcon name="rich" size={20} />
        <b aria-hidden="true">{fillText(t("cut.times"), { n: rich })}</b>
        <span className="voice-only">{fillText(t("cut.ascentRich"), { r: rich })}</span>
      </span>
      {guard !== null && (
        <span>
          <LineIcon name="defense" size={20} />
          <b aria-hidden="true">{fillText(t("cut.times"), { n: guard })}</b>
          <span className="voice-only">{fillText(t("cut.ascentGuard"), { g: guard })}</span>
        </span>
      )}
    </p>
  );
}
