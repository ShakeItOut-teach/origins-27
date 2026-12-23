import { formatFactor } from "../game/cutText";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

export function CutFacts(props: {
  readonly lang: Lang;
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
