import type { GeneRowOffer } from "@o27/core";
import { pickText } from "../game/geneGrid";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./GenesIntro.css";

export function GenesIntro(props: { readonly offer: GeneRowOffer; readonly lang: Lang }) {
  const { offer, lang } = props;
  return (
    <p className="genes-intro" data-rail-clear="" data-testid="genes-intro">
      <strong>{pickText(offer.take, lang)}</strong> {translate(lang, "genes.intro.why")}
    </p>
  );
}
