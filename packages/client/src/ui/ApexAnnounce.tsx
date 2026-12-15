import { apexLineage } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useEffect, useState } from "react";
import { announcesApex } from "../game/geneGrid";
import { nextPhase, useScreenBusy } from "../game/screenBusy";
import type { AnnouncePhase } from "../game/screenBusy";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { ApexAnnounceSheet } from "./OnDemandViews";

interface Props {
  readonly store: GameStore;
  readonly state: PlayerState;
  readonly lang: Lang;
}

/**
 * La dernière ligne de gènes prise, une fenêtre annonce l'APEX (ADR 0112) : la lignée qui
 * sortira des eaux. Elle écoute les évènements du jeu, puis attend qu'aucune fenêtre, aucune
 * fiche ni aucun bandeau ne soit ouvert (G-18, `screenBusy.ts`) ; la fenêtre elle-même se charge
 * à la demande (`ApexAnnounceSheet.tsx`).
 */
export function ApexAnnounce({ store, state, lang }: Props) {
  const [phase, setPhase] = useState<AnnouncePhase>("idle");
  useEffect(
    () =>
      store.onEvents((events) => {
        if (announcesApex(events)) setPhase("due");
      }),
    [store],
  );
  const busy = useScreenBusy(phase === "due");
  useEffect(() => {
    setPhase((now) => nextPhase(now, busy));
  }, [busy, phase]);
  if (phase !== "shown") return null;
  return (
    <ApexAnnounceSheet
      lang={lang}
      lineage={apexLineage(state)}
      onClose={() => {
        setPhase("idle");
      }}
    />
  );
}
