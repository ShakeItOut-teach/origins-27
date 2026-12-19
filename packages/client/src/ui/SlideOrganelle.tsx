import type { PigmentId } from "@o27/data";
import { useEffect, useRef } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import type { SlotLook } from "../game/cellSlots";
import { swatchColor } from "../game/pigment";
import type { DragHandlers } from "../game/useSlideDrag";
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
  readonly wash: PigmentId | undefined;
  readonly timers: boolean;
  /** Choisi pour changer sa couleur. */
  readonly picked: boolean;
  /** Il se déplace : d'un appui long, ou aux flèches du clavier, qu'il annonce. */
  readonly movable: boolean;
  /** Le décalage du doigt qui le glisse, en pixels. */
  readonly drag: { readonly dx: number; readonly dy: number } | null;
  readonly onClick: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
  /** Soulever et glisser, après un appui long. */
  readonly handlers: DragHandlers;
  /** Un organite est-il soulevé ? Le doigt ne fait alors plus défiler la page. */
  readonly lifting: () => boolean;
}

/**
 * Le doigt qui glisse un organite soulevé ne fait pas défiler la page ; avant, si. Le navigateur
 * ne l'accepte que d'un écouteur posé avant le doigt, et déclaré actif (`passive: false`).
 */
function useScrollHold(lifting: () => boolean) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (node === null) return;
    const hold = (event: TouchEvent): void => {
      if (lifting()) event.preventDefault();
    };
    node.addEventListener("touchmove", hold, { passive: false });
    return () => {
      node.removeEventListener("touchmove", hold);
    };
  }, [lifting]);
  return ref;
}

/** Les flèches qui le font passer d'une case à la voisine. */
const ARROWS = "ArrowLeft ArrowRight ArrowUp ArrowDown";

/** Ce que dit l'organite à voix haute : son nom et son niveau, ou qu'il est à construire. */
function spoken(lang: Lang, slot: SlotLook): string {
  const name = translate(lang, `organelle.${slot.id}.name`);
  if (slot.level === 0) return translate(lang, "slide.organelleNew").replace("{o}", name);
  return translate(lang, "slide.organelle").replace("{o}", name).replace("{n}", String(slot.level));
}

/** Sa case de la grille, sa gravure, son lavis, la part faite de son chantier, le doigt qui le glisse. */
function placed(props: Props): CSSProperties {
  const { slot, spot, progress, wash, drag } = props;
  return {
    "--col": spot.col,
    "--row": spot.row,
    "--gravure": `url(${gravureUrl(slot.id)})`,
    ...(progress === null ? {} : { "--done": progress }),
    ...(wash === undefined ? {} : { "--slide-wash": swatchColor(wash) }),
    ...(drag === null ? {} : { "--dx": `${String(drag.dx)}px`, "--dy": `${String(drag.dy)}px` }),
  } as CSSProperties;
}

/**
 * Un organite posé sur la lame (ADR 0134) : sa gravure détourée, posée dans l'eau de la lame, sans
 * médaillon (ADR 0137), son lavis au
 * choix du joueur, son niveau sur une étiquette (G-06). Pas encore bâti : son esquisse pâle, cerclée
 * de pointillés. En chantier : l'esquisse s'encre de haut en bas au rythme du minuteur, sans trait
 * au bord (« le chantier vivant », ADR 0137) ; rien n'y bouge de lui-même, le dessin suit le temps.
 */
export function SlideOrganelle(props: Props) {
  const { lang, slot, progress, wash, drag } = props;
  const ref = useScrollHold(props.lifting);
  const looks = [
    "slide-organelle",
    slot.looks,
    props.picked ? "is-picked" : "",
    drag === null ? "" : "is-dragged",
    wash === undefined ? "" : "is-washed",
  ].filter((look) => look !== "");
  return (
    <button
      ref={ref}
      type="button"
      className={looks.join(" ")}
      style={placed(props)}
      aria-label={spoken(lang, slot)}
      aria-pressed={props.picked ? true : undefined}
      aria-keyshortcuts={props.movable ? ARROWS : undefined}
      data-testid={`slot-${slot.id}`}
      onClick={props.onClick}
      onKeyDown={props.onKeyDown}
      {...props.handlers}
    >
      <span className="slide-disc" aria-hidden="true">
        <img className="slide-gravure" src={gravureUrl(slot.id)} alt="" draggable={false} />
        {wash !== undefined && <span className="slide-wash" />}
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
