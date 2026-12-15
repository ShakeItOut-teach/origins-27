import { troopShown } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { pickTroop } from "../game/centrosome";
import { livingTroops } from "../game/livingTroops";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { troopLocked } from "../game/rankResearch";
import { pickedTroop } from "../game/troopPick";
import { isVisible } from "../game/unlock";
import { BirthQueue } from "./BirthQueue";
import { LockedTroop } from "./LockedTroop";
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
 * Le Centrosome (ADR 0087, repensé par l'ADR 0096, puis sans texte à la demande du propriétaire,
 * 15/12/2026), de haut en bas : la force de toutes les cellules filles et ce qu'elles mangent, avec
 * le « ? » qui explique chaque pictogramme ; ce qui naît ; toutes les cellules filles dans l'ordre
 * de leur niveau, une ligne chacune : ouverte, ses chiffres et « +1 » ; fermée, un cadenas et son
 * « ? » ; le chemin du niveau suivant. Toucher une ouverte la choisit : la barre du bas fait
 * naître par lots.
 */
export function CentrosomePanel({ state, lang, onOrder, onResearch }: Props) {
  // Ouverte : à son palier, son niveau acquis ; une troupe des 27 chemins, seulement avec sa
  // branche (RJ-04). Sous cadenas : à son palier, son niveau encore à rechercher.
  const isOpen = (id: TroopId): boolean => troopShown(state, id);
  const shown = TROOP_IDS.filter((id) => isOpen(id) || troopLocked(state, id));
  const open = shown.filter(isOpen);
  // La cellule fille que le joueur a touchée : la barre du bas montre ses boutons.
  const [chosen, setChosen] = useState<TroopId | null>(null);
  const picked = pickedTroop(open, chosen);
  // Celle qu'on a choisie nage ; les autres qu'on peut faire naître battent (ADR 0107, choix 12A).
  const living = livingTroops(open, picked);
  const line = (id: TroopId) =>
    !isOpen(id) ? (
      <LockedTroop key={id} state={state} lang={lang} troop={id} onResearch={onResearch} />
    ) : (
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
      {shown.length > 0 && <ul className="troop-grid">{shown.map(line)}</ul>}
      <RankPath state={state} lang={lang} onResearch={onResearch} />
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
