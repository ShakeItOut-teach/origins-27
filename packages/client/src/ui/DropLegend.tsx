import { translate } from "../game/text";
import type { Lang } from "../game/text";

/** Ce qui se lit sous la goutte, quand elle est montrée. */
export function DropLegend(props: {
  readonly lang: Lang;
  /** La récolte auto, en marche ou non ; `null` tant qu'elle n'existe pas (son palier). */
  readonly autoHarvest: boolean | null;
}) {
  if (props.autoHarvest === null) return null;
  return (
    <p className="auto-hint" data-testid="auto-hint">
      {translate(props.lang, "autoHarvest.text")}
    </p>
  );
}
