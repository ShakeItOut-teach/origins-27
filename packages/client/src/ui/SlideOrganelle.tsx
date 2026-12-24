import type { PigmentId } from "@o27/data";
import type { CSSProperties, KeyboardEvent } from "react";
import type { SlotLook } from "../game/cellSlots";
import { buildLeft, joinedMarks, slotSpoken, spokenLeft } from "../game/cellFacts";
import { swatchColor } from "../game/pigment";
import { useScrollHold } from "../game/scrollHold";
import type { DragHandlers } from "../game/useSlideDrag";
import { flagLook } from "../game/flagLook";
import { gravureUrl } from "../game/slideGravure";
import { ARROW_KEYS, SLIDE_SIZE, isBeside } from "../game/slideLayout";
import type { Spot } from "../game/slideLayout";
import { waitingLabel } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { SlotMarks } from "./SlotMarks";
import { WaitBadge } from "./WaitBadge";

interface Props {
  readonly lang: Lang;
  readonly slot: SlotLook;
  readonly spot: Spot;
  readonly now: number;
  /** La part faite de son chantier (le chantier vivant), ou `null`. */
  readonly progress: number | null;
  readonly wash: PigmentId | undefined;
  readonly timers: boolean;
  readonly levels: boolean;
  /** Visé par le prochain pas : l'anneau signature et son nom (ADR 0151). */
  readonly aimed: boolean;
  readonly waiting?: Waiting | undefined;
  /**
   * En chantier avec une file : le minuteur et la file réunis en une pastille, sauf là où la file
   * d'un voisin occupe l'eau où elle se poserait (ADR 0152, décision 15).
   */
  readonly joined: boolean;
  /**
   * Au bout d'une rangée, la case de la colonne de côté est occupée : la pastille réunie s'aligne
   * sur le bord extérieur de sa case au lieu d'être centrée (ADR 0152, décision 15).
   */
  readonly edge: boolean;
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
 * Un organite posé sur la lame (ADR 0134, 0151) : sa gravure détourée flotte dans l'eau, à son
 * rythme, sans médaillon (ADR 0150) ; sa couleur au choix du joueur, ses pastilles (ui/SlotMarks), qui
 * ne bougent pas avec lui (G-51) : son niveau (G-06). Pas encore bâti : son esquisse pâle, cerclée
 * de pointillés. En chantier : l'encre monte dans l'esquisse au rythme du minuteur, sans trait au
 * bord (« le chantier vivant »), et le minuteur prend la place du niveau, qui revient à la fin du
 * chantier (ADR 0152) ; ui/SlideLayer.css le pose selon le côté de la lame. D'autres chantiers
 * attendent : l'icône de la file ; en chantier, elle rejoint le minuteur dans une seule pastille,
 * en long sous une rangée, en hauteur à côté d'une colonne (`is-beside`). Visé par le prochain pas :
 * l'anneau signature et son nom.
 */
export function SlideOrganelle(props: Props) {
  const { lang, slot, progress, wash, drag } = props;
  const ref = useScrollHold(props.lifting);
  const left = buildLeft(lang, slot, props.now, props.timers);
  const said = props.levels
    ? slotSpoken(lang, slot, spokenLeft(lang, slot, props.now, props.timers))
    : translate(lang, `organelle.${slot.id}.name`);
  const joined = joinedMarks(left, slot.queued, props.joined);
  // Sa place, dite à la feuille par ses classes et aux essais par ses attributs (F-22).
  const place = flagLook({
    low: props.spot.row === SLIDE_SIZE - 1,
    beside: isBeside(props.spot),
    joined,
    edge: props.edge,
  });
  const looks = [
    "slide-organelle",
    slot.looks,
    props.picked ? "is-picked" : "",
    drag === null ? "" : "is-dragged",
    wash === undefined ? "" : "is-washed",
    props.aimed ? "slot-aimed signature-ring" : "",
    place.className,
  ].filter((look) => look !== "");
  return (
    <button
      ref={ref}
      type="button"
      className={looks.join(" ")}
      style={placed(props)}
      aria-label={waitingLabel(lang, said, props.waiting)}
      aria-pressed={props.picked ? true : undefined}
      aria-keyshortcuts={props.movable ? ARROW_KEYS : undefined}
      data-testid={`slot-${slot.id}`}
      data-aimed={props.aimed ? "true" : undefined}
      {...place.data}
      onClick={props.onClick}
      onKeyDown={props.onKeyDown}
      {...props.handlers}
    >
      <span className="slide-disc" aria-hidden="true">
        <span className="slide-float" data-testid="slide-float">
          <img className="slide-gravure" src={gravureUrl(slot.id)} alt="" draggable={false} />
          {wash !== undefined && <span className="slide-wash" data-testid="slide-wash" />}
          {progress !== null && <span className="slide-ink" data-testid="slide-ink" />}
        </span>
      </span>
      {props.levels && (
        <SlotMarks
          lang={lang}
          slot={slot}
          left={left}
          aimed={props.aimed}
          prefix="slide"
          levelTestId={`slot-level-${slot.id}`}
          joined={joined}
        />
      )}
      <WaitBadge waiting={props.waiting} on="slot" testId={`slot-badge-${slot.id}`} />
    </button>
  );
}
