import type { PigmentId } from "@o27/data";
import type { CSSProperties, KeyboardEvent } from "react";
import type { SlotLook } from "../game/cellSlots";
import { swatchColor } from "../game/pigment";
import { useScrollHold } from "../game/scrollHold";
import type { DragHandlers } from "../game/useSlideDrag";
import { gravureUrl } from "../game/slideGravure";
import { SLIDE_SIZE } from "../game/slideLayout";
import type { Spot } from "../game/slideLayout";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { SlotMarks } from "./SlotMarks";

interface Props {
  readonly lang: Lang;
  readonly slot: SlotLook;
  readonly spot: Spot;
  readonly now: number;
  /** La part faite de son chantier (le chantier vivant), ou `null`. */
  readonly progress: number | null;
  readonly wash: PigmentId | undefined;
  readonly timers: boolean;
  /** Visé par le prochain pas : l'anneau signature et son nom (ADR 0140). */
  readonly aimed: boolean;
  /** Où il en est de sa flottaison, de 0 à 1 : chacun à son rythme. */
  readonly pace: number;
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

/** Les flèches qui le font passer d'une case à la voisine. */
const ARROWS = "ArrowLeft ArrowRight ArrowUp ArrowDown";

/** Ce que dit l'organite à voix haute : son nom et son niveau, ou qu'il est à construire. */
function named(lang: Lang, slot: SlotLook): string {
  const name = translate(lang, `organelle.${slot.id}.name`);
  if (slot.level === 0) return translate(lang, "slide.organelleNew").replace("{o}", name);
  return translate(lang, "slide.organelle").replace("{o}", name).replace("{n}", String(slot.level));
}

/** Et, s'il en a, ses chantiers en file : l'icône de la lame le montre, la voix le dit. */
function spoken(lang: Lang, slot: SlotLook): string {
  if (slot.queued === 0) return named(lang, slot);
  return fillText(translate(lang, "slide.withQueue"), {
    o: named(lang, slot),
    n: slot.queued,
  });
}

/** Sa case de la grille, sa gravure, son lavis, la part faite de son chantier, le doigt qui le glisse. */
function placed(props: Props): CSSProperties {
  const { slot, spot, progress, wash, drag } = props;
  return {
    "--col": spot.col,
    "--row": spot.row,
    "--pace": props.pace,
    "--gravure": `url(${gravureUrl(slot.id)})`,
    ...(progress === null ? {} : { "--done": progress }),
    ...(wash === undefined ? {} : { "--slide-wash": swatchColor(wash) }),
    ...(drag === null ? {} : { "--dx": `${String(drag.dx)}px`, "--dy": `${String(drag.dy)}px` }),
  } as CSSProperties;
}

/**
 * Un organite posé sur la lame (ADR 0134, 0140) : sa gravure détourée flotte dans l'eau, à son
 * rythme, sans médaillon (ADR 0137) ; sa couleur au choix du joueur, ses pastilles (ui/SlotMarks), qui
 * ne bougent pas avec lui (G-51) : son niveau, toujours (G-06). Pas encore bâti : son esquisse pâle, cerclée de
 * pointillés. En chantier : l'encre monte dans l'esquisse au rythme du minuteur, sans trait au
 * bord (« le chantier vivant »), le minuteur dessous, le niveau
 * passé en haut ; d'autres chantiers attendent : l'icône de la file. Visé
 * par le prochain pas : l'anneau signature et son nom.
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
    props.aimed ? "slot-aimed signature-ring" : "",
    props.spot.row === SLIDE_SIZE - 1 ? "is-low" : "",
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
        <span className="slide-float">
          <img className="slide-gravure" src={gravureUrl(slot.id)} alt="" draggable={false} />
          {wash !== undefined && <span className="slide-wash" />}
          {progress !== null && <span className="slide-ink" />}
        </span>
      </span>
      <SlotMarks
        lang={lang}
        slot={slot}
        now={props.now}
        timers={props.timers}
        aimed={props.aimed}
        prefix="slide"
      />
    </button>
  );
}
