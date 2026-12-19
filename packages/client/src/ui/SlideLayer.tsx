import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import type { SlotLook } from "../game/cellSlots";
import { DEFAULT_LAYOUT, SPOTS } from "../game/slideLayout";
import type { Movable } from "../game/slideLayout";
import { buildProgress } from "../game/slideSteps";
import { isVisible } from "../game/unlock";
import type { Lang } from "../game/text";
import { SlideOrganelle } from "./SlideOrganelle";
import "./SlideLayer.css";

export interface SlideLayerProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Les organites du tour de la lame (le Noyau reste au cœur de la cellule). */
  readonly slots: readonly (SlotLook & { readonly id: Movable })[];
  /** L'organite touché mène à sa page, ou ouvre sa fiche. */
  readonly onPick: (id: OrganelleId) => void;
}

/**
 * Les organites posés sur la lame (ADR 0134), chacun à sa place d'origine. Chargés à la demande avec leur feuille de style
 * (règle F-15) : la lame n'existe qu'une fois les organites ouverts, jamais au premier écran
 * d'une partie neuve.
 */
export function SlideLayer(props: SlideLayerProps) {
  const { state, lang } = props;
  const timers = isVisible("constructionTimer", state.tier);
  return props.slots.map((slot) => (
    <SlideOrganelle
      key={slot.id}
      lang={lang}
      slot={slot}
      spot={SPOTS[DEFAULT_LAYOUT[slot.id]] ?? { col: 0, row: 0 }}
      now={state.now}
      progress={buildProgress(state, slot.id)}
      timers={timers}
      onClick={() => {
        props.onPick(slot.id);
      }}
    />
  ));
}
