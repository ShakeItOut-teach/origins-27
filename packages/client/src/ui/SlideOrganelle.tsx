import type { PigmentId } from "@o27/data";
import type { CSSProperties, KeyboardEvent } from "react";
import { slotSpoken, spokenLeft } from "../game/cellFacts";
import { swatchColor } from "../game/pigment";
import type { DragHandlers } from "../game/useSlideDrag";
import { gravureUrl } from "../game/slideGravure";
import { isLiving } from "../game/livingSeats";
import { ARROW_KEYS } from "../game/slideLayout";
import type { Point } from "../game/slideLayout";
import type { Place } from "../game/slidePlace";
import { waitingLabel } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Marked } from "../game/useSlidePlaces";
import { placeSpoken } from "../game/slideSpoken";
import { SlideTimer } from "./SlideTimer";
import { SlotLevel } from "./SlotLevel";
import { WaitBadge } from "./WaitBadge";

interface Props {
  readonly lang: Lang;
  readonly marked: Marked;
  readonly seat: Point | null;
  readonly place: Place;
  readonly from: { readonly dx: number; readonly dy: number } | null;
  readonly now: number;
  /** La part faite de son chantier (le chantier vivant), ou `null`. */
  readonly progress: number | null;
  readonly wash: PigmentId | undefined;
  readonly timers: boolean;
  readonly levels: boolean;
  readonly aimed: boolean;
  readonly waiting?: Waiting | undefined;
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
  readonly onBlur: () => void;
  /** Soulever et glisser, après un appui long. */
  readonly handlers: DragHandlers;
}

function placed(props: Props): CSSProperties {
  const { marked, place, from, progress, wash, drag } = props;
  const { slot } = marked;
  return {
    "--x": place.x,
    "--y": place.y,
    "--pace": props.pace,
    "--gravure": `url(${gravureUrl(slot.id)})`,
    ...(progress === null ? {} : { "--done": progress }),
    ...(wash === undefined ? {} : { "--slide-wash": swatchColor(wash) }),
    ...(from === null
      ? {}
      : { "--from-x": `${String(from.dx)}px`, "--from-y": `${String(from.dy)}px` }),
    ...(drag === null ? {} : { "--dx": `${String(drag.dx)}px`, "--dy": `${String(drag.dy)}px` }),
  } as CSSProperties;
}

function looksOf(props: Props): string {
  const { marked, wash, drag } = props;
  return [
    "slide-organelle",
    marked.slot.looks,
    props.movable ? "is-movable" : "",
    props.picked ? "is-picked" : "",
    drag === null ? "" : "is-dragged",
    props.from === null ? "" : "is-landing",
    wash === undefined ? "" : "is-washed",
    props.aimed ? "slot-aimed signature-ring" : "",
  ]
    .filter((look) => look !== "")
    .join(" ");
}

export function SlideOrganelle(props: Props) {
  const { lang, marked, progress, wash } = props;
  const { slot } = marked;
  const said = props.levels
    ? slotSpoken(lang, slot, spokenLeft(lang, slot, props.now, props.timers))
    : translate(lang, `organelle.${slot.id}.name`);
  return (
    <button
      type="button"
      className={looksOf(props)}
      style={placed(props)}
      aria-label={waitingLabel(lang, said, props.waiting)}
      aria-pressed={props.picked || props.drag !== null ? true : undefined}
      aria-description={props.movable ? placeSpoken(lang, props.place) : undefined}
      aria-keyshortcuts={props.movable ? ARROW_KEYS : undefined}
      data-testid={`slot-${slot.id}`}
      data-aimed={props.aimed ? "true" : undefined}
      onClick={props.onClick}
      onKeyDown={props.onKeyDown}
      onBlur={props.onBlur}
      {...props.handlers}
    >
      <span className="slide-disc" aria-hidden="true">
        <span className="slide-float" data-testid="slide-float">
          {isLiving(slot) && <canvas className="slide-living" data-living={slot.id} />}
          <img className="slide-gravure" src={gravureUrl(slot.id)} alt="" draggable={false} />
          {wash !== undefined && <span className="slide-wash" data-testid="slide-wash" />}
          {progress !== null && <span className="slide-ink" data-testid="slide-ink" />}
        </span>
      </span>
      {props.levels && (
        <>
          {marked.left === null && (
            <SlotLevel level={slot.level} prefix="slide" testId={`slot-level-${slot.id}`} />
          )}
          <SlideTimer left={marked.left} seat={props.seat} />
        </>
      )}
      <WaitBadge waiting={props.waiting} on="slot" testId={`slot-badge-${slot.id}`} />
    </button>
  );
}
