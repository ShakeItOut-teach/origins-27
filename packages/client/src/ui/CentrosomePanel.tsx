import { aliveParty, closedRanks, troopShown } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { pickTroop } from "../game/centrosome";
import { byLevel } from "../game/centrosomeView";
import type { Lot } from "../game/centrosomeView";
import { livingTroops } from "../game/livingTroops";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { pickedTroop } from "../game/troopPick";
import { isVisible } from "../game/unlock";
import { BirthQueue } from "./BirthQueue";
import { ClosedLevel } from "./ClosedLevel";
import { TroopBar } from "./TroopBar";
import { TroopLine } from "./TroopLine";
import { TroopSummary } from "./TroopSummary";
import "./TroopPanel.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  /** Ouvre la rubrique Troupes, sous la lame de l’onglet Cellule. */
  readonly onResearch: () => void;
}

/**
 * Le Centrosome (ADR 0087, repensé par l'ADR 0096, sans texte depuis l'ADR 0131), de haut en
 * bas : toutes les cellules filles ensemble et ce qu'elles mangent, avec le « ? » des signes ;
 * ce qui naît, la file ; puis toutes les cellules filles, du niveau 1 au niveau 5, chacune sur
 * deux lignes au plus. Les niveaux encore fermés suivent, sous cadenas, dès que leur recherche
 * existe (F-03). Toucher une ligne la choisit, sa fiche ne s'ouvre plus : la barre du bas,
 * collée, la fait naître par lot.
 */
export function CentrosomePanel({ state, lang, onOrder, onResearch }: Props) {
  // À son palier ; une troupe des 27 chemins, seulement avec sa branche (RJ-04).
  const shown = byLevel(TROOP_IDS.filter((id) => troopShown(state, id)));
  const closed = closedRanks(state);
  const owned = aliveParty(state);
  // La cellule fille que le joueur a touchée ; la barre du bas montre ses boutons.
  const [chosen, setChosen] = useState<TroopId | null>(null);
  const [lot, setLot] = useState<Lot>(1);
  const [helpOpen, setHelpOpen] = useState(false);
  // Le niveau fermé dont une silhouette a été touchée : ce qui lui manque se marque.
  const [asked, setAsked] = useState<number | null>(null);
  const picked = pickedTroop(shown, chosen);
  // Celle qu'on a choisie nage ; les autres qu'on peut faire naître battent (ADR 0107, choix 12A).
  const living = livingTroops(shown, picked);

  return (
    <div className="troops" data-testid="troops">
      <TroopSummary
        state={state}
        lang={lang}
        helpOpen={helpOpen}
        onHelp={() => {
          setHelpOpen(!helpOpen);
        }}
      />
      <BirthQueue state={state} lang={lang} onOrder={onOrder} />
      <ul className="troop-list">
        {shown.map((id) => (
          <TroopLine
            key={id}
            {...{ state, lang }}
            troop={id}
            owned={owned[id]}
            picked={id === picked}
            alive={living.get(id) ?? "still"}
            onPick={() => {
              pickTroop(id, setChosen);
            }}
          />
        ))}
        {closed.map((level) => (
          <ClosedLevel
            key={level.rank}
            level={level}
            now={state.now}
            lang={lang}
            onResearch={onResearch}
            asked={asked === level.rank}
            onAsk={setAsked}
          />
        ))}
      </ul>
      {isVisible("militaryResearch", state.tier) && (
        <button
          type="button"
          className="link-button"
          data-testid="troops-research"
          onClick={onResearch}
        >
          {translate(lang, "research.seeDrills")}
        </button>
      )}
      {picked !== null && (
        <TroopBar key={picked} {...{ state, lang, onOrder, lot }} troop={picked} onLot={setLot} />
      )}
    </div>
  );
}
