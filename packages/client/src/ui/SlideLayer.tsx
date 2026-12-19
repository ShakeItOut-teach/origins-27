import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import type { CSSProperties } from "react";
import type { SlotLook } from "../game/cellSlots";
import { SPOTS, arrowSpot, freeSpots, slideTouch } from "../game/slideLayout";
import type { Movable } from "../game/slideLayout";
import type { SlideLook } from "../game/slideLook";
import { buildProgress } from "../game/slideSteps";
import { translate } from "../game/text";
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
  /** Le mode Arranger est ouvert. */
  readonly editing: boolean;
  readonly picked: Movable | null;
  readonly drag: Drag | null;
  readonly bind: (id: Movable) => DragHandlers;
  readonly lifting: () => boolean;
  /** Hors du mode Arranger : l'organite touché mène à sa page, ou ouvre sa fiche. */
  readonly onPick: (id: OrganelleId) => void;
  /** En mode Arranger : choisit un organite, ou le lâche. */
  readonly onChoose: (id: Movable | null) => void;
  readonly onMove: (id: Movable, spot: number) => void;
}

/**
 * Les organites posés sur la lame et, en mode Arranger, les places libres (ADR 0134). Chargés à
 * la demande avec leur feuille de style (règle F-15) : la lame n'existe qu'une fois les organites
 * ouverts, jamais au premier écran d'une partie neuve.
 */
export function SlideLayer(props: SlideLayerProps) {
  const { state, lang, layout, look, editing, picked } = props;
  const timers = isVisible("constructionTimer", state.tier);
  const free = editing && picked !== null ? freeSpots(layout) : [];
  return (
    <>
      {props.slots.map((slot) => (
        <SlideOrganelle
          key={slot.id}
          lang={lang}
          slot={slot}
          spot={SPOTS[layout[slot.id]] ?? { col: 0, row: 0 }}
          now={state.now}
          progress={buildProgress(state, slot.id)}
          wash={look.wash[slot.id]}
          timers={timers}
          picked={editing && picked === slot.id}
          drag={props.drag?.id === slot.id ? props.drag : null}
          handlers={props.bind(slot.id)}
          lifting={props.lifting}
          onClick={() => {
            const touch = slideTouch(editing, picked, slot.id);
            if (touch.kind === "open") props.onPick(touch.id);
            else props.onChoose(touch.id);
          }}
          onKeyDown={(event) => {
            const spot = arrowSpot(event.key, editing, picked, slot.id, layout);
            if (spot === null) return;
            event.preventDefault();
            props.onMove(slot.id, spot);
          }}
        />
      ))}
      {picked !== null &&
        free.map((index) => (
          <button
            key={index}
            type="button"
            className="slide-spot"
            style={{ "--col": SPOTS[index]?.col, "--row": SPOTS[index]?.row } as CSSProperties}
            aria-label={translate(lang, "slide.freeSpot")}
            onClick={() => {
              props.onMove(picked, index);
            }}
          />
        ))}
    </>
  );
}
