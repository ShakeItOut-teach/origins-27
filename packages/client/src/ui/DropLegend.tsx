import { translate } from "../game/text";
import type { Lang } from "../game/text";

/**
 * Ce qui se lit sous la goutte, quand elle est montrée : sa légende de figure, comme sous la
 * cellule (« Fig. 2. — », ADR 0097), puis ce que fait la récolte auto une fois ouverte.
 */
export function DropLegend(props: {
  readonly lang: Lang;
  /** La récolte auto, en marche ou non ; `null` tant qu'elle n'existe pas (son palier). */
  readonly autoHarvest: boolean | null;
}) {
  return (
    <>
      <p className="lens-caption" data-testid="drop-caption">
        {translate(props.lang, "label.dropFigure")}
      </p>
      {props.autoHarvest !== null && (
        <p className="auto-hint" data-testid="auto-hint">
          {translate(props.lang, "autoHarvest.text")}
        </p>
      )}
    </>
  );
}
