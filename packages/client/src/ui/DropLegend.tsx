import { translate } from "../game/text";
import type { Lang } from "../game/text";

/**
 * Ce qui se lit sous la goutte, quand elle est montrée : sa légende de figure, comme sous la
 * cellule (« Fig. 2. — », ADR 0097). La récolte automatique est un bouton gravé de la goutte
 * (ADR 0101).
 */
export function DropLegend(props: { readonly lang: Lang }) {
  return (
    <p className="lens-caption" data-testid="drop-caption">
      {translate(props.lang, "label.dropFigure")}
    </p>
  );
}
