import { troopShown } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { pickTroop } from "../game/centrosome";
import { livingTroops } from "../game/livingTroops";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { pickedTroop } from "../game/troopPick";
import { isVisible } from "../game/unlock";
import { BirthQueue } from "./BirthQueue";
import { RankPath } from "./RankPath";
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
}

/**
 * Le Centrosome (ADR 0087, repensé par l'ADR 0096), de haut en bas : ce qu'on a et ce que cela
 * mange par heure ; ce qui naît, la file avec le temps qui reste et l'heure de fin ; les cellules
 * filles qu'on peut faire naître, une ligne chacune avec « +1 » ; enfin le chemin du rang
 * suivant, à rechercher au Réticulum (lot 3). Une cellule fille à l'écran est toujours ouverte
 * (ADR 0112) : il n'y a plus de liste de « fermées ».
 * Toucher une ligne ouvre sa fiche (attaque, défense, ce qu'elle
 * porte, ce qu'elle mange, le temps de naître) ; ses autres boutons sont dans la barre du bas.
 */
export function CentrosomePanel({ state, lang, onOrder, onResearch }: Props) {
  // À son palier ; une troupe des 27 chemins, seulement avec sa branche (RJ-04).
  const shown = TROOP_IDS.filter((id) => troopShown(state, id));
  // La cellule fille que le joueur a touchée ; sa fiche s'ouvre, la barre du bas montre ses boutons.
  const [chosen, setChosen] = useState<TroopId | null>(null);
  const picked = pickedTroop(shown, chosen);
  // Celle qu'on a choisie nage ; les autres qu'on peut faire naître battent (ADR 0107, choix 12A).
  const living = livingTroops(shown, picked);
  const line = (id: TroopId) => (
    <TroopLine
      key={id}
      {...{ state, lang, onOrder }}
      troop={id}
      picked={id === picked}
      alive={living.get(id) ?? "still"}
      onPick={() => {
        pickTroop(id, setChosen);
      }}
    />
  );

  return (
    <div className="troops" data-testid="troops">
      <TroopSummary state={state} lang={lang} />
      <BirthQueue state={state} lang={lang} onOrder={onOrder} />
      {shown.length > 0 && (
        <>
          <h3 className="troops-title">{translate(lang, "centro.make.title")}</h3>
          <ul className="troop-list">{shown.map(line)}</ul>
        </>
      )}
      <RankPath state={state} lang={lang} onResearch={onResearch} />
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
      {picked !== null && <TroopBar key={picked} {...{ state, lang, onOrder }} troop={picked} />}
    </div>
  );
}
