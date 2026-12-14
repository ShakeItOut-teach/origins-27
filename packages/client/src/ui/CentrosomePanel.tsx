import { troopShown, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { splitTroops } from "../game/centrosome";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { pickedTroop } from "../game/troopPick";
import { isVisible } from "../game/unlock";
import { BirthQueue } from "./BirthQueue";
import { ClosedTroops } from "./ClosedTroops";
import { TroopBar } from "./TroopBar";
import { TroopLine } from "./TroopLine";
import { TroopSummary } from "./TroopSummary";
import "./TroopPanel.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  /** Ouvre l’onglet Évoluer, à la rubrique des troupes. */
  readonly onResearch: () => void;
  /** Ouvre l’onglet Évoluer, à la rubrique des gènes : là où l'on débloque une cellule fille. */
  readonly onGenes: () => void;
}

/** Un toucher sur une cellule fille : sa fiche s’ouvre, compté (geste `troopSheet`, C-17). */
export function pickTroop(troop: TroopId, choose: (troop: TroopId) => void): void {
  choose(troop);
  noteGesture("troopSheet");
}

/**
 * Le Centrosome (ADR 0087, repensé par l'ADR 0096), de haut en bas : ce qu'on a et ce que cela
 * mange par heure ; ce qui naît, la file avec le temps qui reste et l'heure de fin ; les cellules
 * filles qu'on peut faire naître, une ligne chacune avec « +1 » ; enfin, repliées, celles qui
 * attendent encore leurs gènes. Toucher une ligne ouvre sa fiche (attaque, défense, ce qu'elle
 * porte, ce qu'elle mange, le temps de naître) ; ses autres boutons sont dans la barre du bas.
 */
export function CentrosomePanel({ state, lang, onOrder, onResearch, onGenes }: Props) {
  // À son palier ; une troupe des 27 chemins, seulement avec sa branche (RJ-04).
  const shown = TROOP_IDS.filter((id) => troopShown(state, id));
  const isOpen = (id: TroopId): boolean => troopUnlocked(state, id);
  const { open, closed } = splitTroops(shown, isOpen);
  // La cellule fille que le joueur a touchée ; sa fiche s'ouvre, la barre du bas montre ses boutons.
  const [chosen, setChosen] = useState<TroopId | null>(null);
  const picked = pickedTroop(shown, isOpen, chosen);
  const line = (id: TroopId) => (
    <TroopLine
      key={id}
      {...{ state, lang, onOrder }}
      troop={id}
      picked={id === picked}
      onPick={() => {
        pickTroop(id, setChosen);
      }}
    />
  );

  return (
    <div className="troops" data-testid="troops">
      <TroopSummary state={state} lang={lang} />
      <BirthQueue state={state} lang={lang} onOrder={onOrder} />
      {open.length > 0 && (
        <>
          <h3 className="troops-title">{translate(lang, "centro.make.title")}</h3>
          <ul className="troop-list">{open.map(line)}</ul>
        </>
      )}
      <ClosedTroops count={closed.length} lang={lang}>
        {closed.map(line)}
      </ClosedTroops>
      <p className="troops-note">{translate(lang, "label.upkeepText")}</p>
      {isVisible("militaryResearch", state.tier) && (
        <button
          type="button"
          className="link-button"
          data-testid="troops-research"
          onClick={onResearch}
        >
          {translate(lang, "research.seeDrills")} →
        </button>
      )}
      {picked !== null && (
        <TroopBar key={picked} {...{ state, lang, onOrder, onGenes }} troop={picked} />
      )}
    </div>
  );
}
