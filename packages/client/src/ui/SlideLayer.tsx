import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import type { SlotLook } from "../game/cellSlots";
import { SPOTS, arrowSpot, crowding, edgeSpot, slideTouch } from "../game/slideLayout";
import type { Movable, Spot } from "../game/slideLayout";
import type { SlideLook } from "../game/slideLook";
import { buildProgress } from "../game/slideSteps";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import type { Drag, DragHandlers } from "../game/useSlideDrag";
import { SlideOrganelle } from "./SlideOrganelle";
import "./SlideLayer.css";

export interface SlideLayerProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Les organites du tour de la lame (le Noyau reste au cœur de la cellule). */
  readonly slots: readonly (SlotLook & { readonly id: Movable })[];
  readonly layout: Readonly<Record<Movable, number>>;
  readonly look: SlideLook;
  /** Un organite se déplace : d'un appui long, ou aux flèches du clavier (son palier). */
  readonly movable: boolean;
  /** Les couleurs se règlent : un organite touché est choisi, il n'ouvre pas sa page. */
  readonly choosing: boolean;
  readonly picked: Movable | null;
  readonly drag: Drag | null;
  readonly bind: (id: Movable) => DragHandlers;
  readonly lifting: () => boolean;
  /** L'organite visé par le prochain pas, calculé une fois par la Cellule (F-16), ou `null`. */
  readonly aimed: OrganelleId | null;
  /** L'organite touché mène à sa page, ou ouvre sa fiche. */
  readonly onPick: (id: OrganelleId) => void;
  /** Les couleurs se règlent : choisit un organite, ou le lâche. */
  readonly onChoose: (id: Movable | null) => void;
  readonly onMove: (id: Movable, spot: number) => void;
}

/**
 * Les organites posés sur la lame (ADR 0134, 0150, 0151). Chargés à la demande avec leur feuille de
 * style (règle F-15) : ils ne viennent qu'à leur palier, jamais au premier écran d'une partie neuve.
 */
export function SlideLayer(props: SlideLayerProps) {
  const { state, lang, layout, look, choosing, picked } = props;
  const timers = isVisible("constructionTimer", state.tier);
  // Les cases dont la file attend : la pastille d'un chantier voisin ne s'y pose pas (ADR 0152).
  const waiting = props.slots
    .filter((slot) => slot.queued > 0)
    .map((slot) => SPOTS[layout[slot.id]])
    .filter((spot) => spot !== undefined);
  // Les cases occupées : au bout d'une rangée, la colonne de côté qui la borde.
  const taken = props.slots
    .map((slot) => SPOTS[layout[slot.id]])
    .filter((spot) => spot !== undefined);
  const holds = (list: readonly Spot[], spot: Spot): boolean =>
    list.some((one) => one.col === spot.col && one.row === spot.row);
  return props.slots.map((slot, rank) => {
    const spot = SPOTS[layout[slot.id]] ?? { col: 0, row: 0 };
    const crowded = crowding(spot).some((near) => holds(waiting, near));
    const edge = edgeSpot(spot);
    return (
      <SlideOrganelle
        key={slot.id}
        lang={lang}
        slot={slot}
        spot={spot}
        joined={!crowded}
        edge={edge !== null && holds(taken, edge)}
        now={state.now}
        progress={buildProgress(state, slot.id)}
        wash={look.wash[slot.id]}
        timers={timers}
        aimed={props.aimed === slot.id}
        // Chacun flotte à son rythme : un pas d'un tiers de souffle d'un organite au suivant.
        pace={(rank * 0.37) % 1}
        picked={choosing && picked === slot.id}
        movable={props.movable}
        drag={props.drag?.id === slot.id ? props.drag : null}
        handlers={props.bind(slot.id)}
        lifting={props.lifting}
        onClick={() => {
          const touch = slideTouch(choosing, picked, slot.id);
          if (touch.kind === "open") props.onPick(touch.id);
          else props.onChoose(touch.id);
        }}
        onKeyDown={(event) => {
          const spot = arrowSpot(event.key, props.movable, slot.id, layout);
          if (spot === null) return;
          event.preventDefault();
          props.onMove(slot.id, spot);
        }}
      />
    );
  });
}
