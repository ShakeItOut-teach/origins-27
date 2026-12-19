import type { CSSProperties } from "react";
import type { SlotLook } from "../game/cellSlots";
import { gravureUrl } from "../game/slideGravure";
import type { Spot } from "../game/slideLayout";
import { formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly lang: Lang;
  readonly slot: SlotLook;
  readonly spot: Spot;
  readonly now: number;
  /** La part faite de son chantier (le chantier vivant), ou `null`. */
  readonly progress: number | null;
  readonly timers: boolean;
  readonly onClick: () => void;
}

/** Ce que dit l'organite à voix haute : son nom et son niveau, ou qu'il est à construire. */
function spoken(lang: Lang, slot: SlotLook): string {
  const name = translate(lang, `organelle.${slot.id}.name`);
  if (slot.level === 0) return translate(lang, "slide.organelleNew").replace("{o}", name);
  return translate(lang, "slide.organelle").replace("{o}", name).replace("{n}", String(slot.level));
}

/** Sa case de la grille, sa gravure, la part faite de son chantier. */
function placed(props: Props): CSSProperties {
  const { slot, spot, progress } = props;
  return {
    "--col": spot.col,
    "--row": spot.row,
    "--gravure": `url(${gravureUrl(slot.id)})`,
    ...(progress === null ? {} : { "--done": progress }),
  } as CSSProperties;
}

/**
 * Un organite posé sur la lame (ADR 0134) : sa gravure sur un médaillon de papier, son niveau sur
 * une étiquette (G-06). Pas encore bâti : son esquisse pâle, cerclée de pointillés. En chantier :
 * l'esquisse s'encre de haut en bas au rythme du minuteur, un trait de plume au bord (« le
 * chantier vivant ») ; rien n'y bouge de lui-même, le dessin suit le temps.
 */
export function SlideOrganelle(props: Props) {
  const { lang, slot, progress } = props;
  return (
    <button
      type="button"
      className={`slide-organelle ${slot.looks}`}
      style={placed(props)}
      aria-label={spoken(lang, slot)}
      data-testid={`slot-${slot.id}`}
      onClick={props.onClick}
    >
      <span className="slide-disc" aria-hidden="true">
        <img className="slide-gravure" src={gravureUrl(slot.id)} alt="" draggable={false} />
        {progress !== null && <span className="slide-ink" />}
      </span>
      {slot.endsAt !== null && props.timers && (
        // Le minuteur du chantier, comme sur la cellule (theme/app.css).
        <span className="slot-timer">{formatDuration(slot.endsAt - props.now, lang)}</span>
      )}
      {slot.level > 0 && slot.endsAt === null && (
        // Un niveau qui change remonte l'étiquette : elle sursaute.
        <span key={slot.level} className="slide-level" aria-hidden="true">
          {slot.level}
        </span>
      )}
      {slot.queued > 0 && (
        <span className="slot-queue" data-testid={`slot-queue-${slot.id}`}>
          +{slot.queued}
        </span>
      )}
    </button>
  );
}
