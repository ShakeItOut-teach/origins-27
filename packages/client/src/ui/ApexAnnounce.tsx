import { apexLineage } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useEffect, useState } from "react";
import { announcesApex } from "../game/geneGrid";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { ApexAnnounceSheet } from "./OnDemandViews";

interface Props {
  readonly store: GameStore;
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Une autre fenêtre est ouverte : l'annonce attend son tour (G-18). */
  readonly waiting: boolean;
}

/**
 * La dernière ligne de gènes prise, une fenêtre annonce l'APEX (ADR 0112) : la lignée qui
 * sortira des eaux. Elle écoute les évènements du jeu et attend qu'aucune autre fenêtre ne soit
 * ouverte (G-18) ; la fenêtre elle-même se charge à la demande (`ApexAnnounceSheet.tsx`).
 */
export function ApexAnnounce({ store, state, lang, waiting }: Props) {
  const [open, setOpen] = useState(false);
  useEffect(
    () =>
      store.onEvents((events) => {
        if (announcesApex(events)) setOpen(true);
      }),
    [store],
  );
  if (!open || waiting) return null;
  return (
    <ApexAnnounceSheet
      lang={lang}
      lineage={apexLineage(state)}
      onClose={() => {
        setOpen(false);
      }}
    />
  );
}
