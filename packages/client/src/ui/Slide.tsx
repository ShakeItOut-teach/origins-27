import { speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { OrganelleId, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { cellSlots } from "../game/cellSlots";
import type { SlotLook } from "../game/cellSlots";
import type { Movable } from "../game/slideLayout";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { SlideLayer } from "./SlideParts";
import "./Slide.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La lame est-elle sous les yeux ? Cachée, elle reste là : la cellule y garde sa place. */
  readonly shown: boolean;
  /** Un organite touché : il mène à sa page, ou ouvre sa fiche. */
  readonly onPick: (id: OrganelleId) => void;
  /** La cellule vivante, posée au milieu de la lame. */
  readonly children: ReactNode;
}

/** Un organite du tour de la lame : tous, sauf le Noyau, au cœur de la cellule. */
const onRing = (slot: SlotLook): slot is SlotLook & { readonly id: Movable } =>
  slot.id !== "nucleus";

/**
 * La lame de microscope (ADR 0134) : la cellule vivante au milieu, ses organites gravés posés
 * autour, sur une grille de comptage ; l'étiquette porte le nom latin de l'espèce.
 */
export function Slide({ state, lang, shown, onPick, children }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const slots = isVisible("buildSlots", state.tier) ? cellSlots(state).filter(onRing) : [];
  // Avant le premier organite, la cellule seule, en grand : la lame vient avec eux.
  if (slots.length === 0) return children;
  const zone = translate(lang, zoneNameKey(state.zone));
  return (
    <section
      className={`slide${shown ? "" : " is-away"}`}
      aria-label={t("slide.label")}
      data-testid="slide"
    >
      <header className="slide-head">
        <p className="slide-tag">
          <span className="slide-species">{speciesOf(state).name}</span>
          <span className="slide-zone">{zone}</span>
        </p>
      </header>
      <div className="slide-field">
        {children}
        <SlideLayer state={state} lang={lang} slots={slots} onPick={onPick} />
      </div>
    </section>
  );
}
