import { speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { OrganelleId, TextKey } from "@o27/data";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { cellSlots } from "../game/cellSlots";
import type { SlotLook } from "../game/cellSlots";
import { placeOn, settleLayout } from "../game/slideLayout";
import type { Movable } from "../game/slideLayout";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { noteGesture } from "../game/gestures";
import type { SlideLook } from "../game/slideLook";
import { useSlideDrag } from "../game/useSlideDrag";
import { useSlideLook } from "../game/useSlideLook";
import { ARRANGE_OPENS_WITH, stainOf } from "../game/slideLook";
import { PigmentPicker } from "./PigmentPicker";
import { SlideLayer, SlideTools } from "./SlideParts";
import "./Slide.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La lame est-elle sous les yeux ? Cachée, elle reste là : la cellule y garde sa place. */
  readonly shown: boolean;
  /** Un organite touché, hors du mode Arranger : il mène à sa page, ou ouvre sa fiche. */
  readonly onPick: (id: OrganelleId) => void;
  /** La cellule vivante, posée au milieu de la lame. */
  readonly children: ReactNode;
}

/** Un organite du tour de la lame : tous, sauf le Noyau, au cœur de la cellule. */
const onRing = (slot: SlotLook): slot is SlotLook & { readonly id: Movable } =>
  slot.id !== "nucleus";

/**
 * La lame de microscope (ADR 0134) : la cellule vivante au milieu, ses organites gravés posés
 * autour, sur une grille de comptage ; l'étiquette porte le nom latin de l'espèce. En mode
 * Arranger, on glisse un organite (il s'aimante à la grille, jamais par-dessus un autre), on le
 * touche puis on touche une place libre, ou on le déplace aux flèches du clavier.
 */
export function Slide({ state, lang, shown, onPick, children }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [look, saveLook] = useSlideLook();
  // Chaque choix de la lame est compté (règle C-17) : le lavis, le fond.
  const onLook = (next: SlideLook): void => {
    if (next.stain !== look.stain) noteGesture("slideStain");
    if (next.wash !== look.wash) noteGesture("slideWash");
    saveLook(next);
  };
  const [arranging, setArranging] = useState(false);
  const [picked, setPicked] = useState<Movable | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const slots = isVisible("buildSlots", state.tier) ? cellSlots(state).filter(onRing) : [];
  const layout = settleLayout(
    slots.map((slot) => slot.id),
    look.layout,
  );
  const move = (id: Movable, spot: number): void => {
    // Reposé sur sa case : rien n'a bougé, rien à garder ni à compter.
    if (layout[id] === spot) return;
    noteGesture("slideMove");
    saveLook({ ...look, layout: placeOn(layout, id, spot) });
  };
  const arrangeable = isVisible(ARRANGE_OPENS_WITH, state.tier);
  // Un appui long soulève un organite, dès le palier d'Arranger (ADR 0137) ; il est compté (C-17).
  const { drag, bind, lifting } = useSlideDrag(field, arrangeable && shown, move, () => {
    noteGesture("slideLift");
  });
  const editing = arranging && shown && arrangeable;
  // Avant le premier organite, la cellule seule, en grand : la lame vient avec eux.
  if (slots.length === 0) return children;
  const zone = translate(lang, zoneNameKey(state.zone));
  return (
    <section
      className={`slide${shown ? "" : " is-away"}${editing ? " is-arranging" : ""}`}
      style={stainOf(look.stain)}
      aria-label={t("slide.label")}
      data-testid="slide"
    >
      <header className="slide-head">
        <p className="slide-tag">
          <span className="slide-species">{speciesOf(state).name}</span>
          <span className="slide-zone">{zone}</span>
        </p>
        {arrangeable && (
          <button
            type="button"
            className={editing ? "button button-small" : "button button-quiet button-small"}
            aria-pressed={editing}
            data-testid="slide-arrange"
            onClick={() => {
              if (!editing) noteGesture("slideArrange");
              setArranging(!editing);
              setPicked(null);
            }}
          >
            {t(editing ? "slide.done" : "slide.arrange")}
          </button>
        )}
      </header>
      <div className="slide-field" ref={field}>
        {children}
        <SlideLayer
          state={state}
          lang={lang}
          slots={slots}
          layout={layout}
          look={look}
          editing={editing}
          picked={picked}
          drag={drag}
          bind={bind}
          lifting={lifting}
          onPick={onPick}
          onChoose={setPicked}
          onMove={move}
        />
      </div>
      {editing && (
        <SlideTools
          lang={lang}
          look={look}
          picked={picked}
          onLook={onLook}
          Picker={PigmentPicker}
          onReset={() => {
            saveLook({ ...look, layout: {} });
          }}
        />
      )}
    </section>
  );
}
