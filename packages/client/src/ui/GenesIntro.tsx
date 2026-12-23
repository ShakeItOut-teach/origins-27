import type { GeneRowOffer } from "@o27/core";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import "./GenesIntro.css";

export function GenesIntro(props: { readonly offer: GeneRowOffer; readonly lang: Lang }) {
  const { offer, lang } = props;
  const pick =
    offer.take > 1
      ? fillText(translate(lang, "genes.intro.pick"), { n: formatCount(offer.take, lang) })
      : translate(lang, "genes.intro.pickOne");
  return (
    <p className="genes-intro" data-rail-clear="" data-testid="genes-intro">
      <strong>{pick}</strong> {translate(lang, "genes.intro.why")}
    </p>
  );
}
