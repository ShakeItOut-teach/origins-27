import { productionRate, troopShown, troopUnlocked, troopsOwned, upkeepRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { Order, TextKey, TroopId } from "@o27/data";
import { formatRate, translate } from "../game/text";
import type { Lang } from "../game/text";
import { pickedTroop } from "../game/troopPick";
import { ResourceIcon } from "./icons";
import { TroopBar } from "./TroopBar";
import { TroopLine } from "./TroopLine";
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

/**
 * Dans le Centrosome : les cellules filles qu'on a, ce qu'elles coûtent à nourrir, et de quoi
 * en faire naître. Leur nombre n'a pas de plafond : c'est l'entretien qui le limite.
 * Les cellules de rang 2 n'apparaissent qu'à leur palier ; chacune demande ses gènes.
 * Leurs pouvoirs se cherchent dans l'onglet Évoluer : un lien y mène.
 * Une cellule fille pas encore ouverte dit ce qui manque, comment l'obtenir, et y mène.
 * Une ligne par cellule fille, pour en voir beaucoup d'un coup ; on touche celle qu'on veut,
 * et ses boutons attendent dans la barre collée en bas (ADR 0087).
 */
export function TroopPanel({ state, lang, onOrder, onResearch, onGenes }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const owned = troopsOwned(state);
  const upkeep = upkeepRate(state);
  const starving = upkeep > productionRate(state, "sugar");
  // À son palier ; une troupe des 27 chemins, seulement avec sa branche (RJ-04).
  const shown = TROOP_IDS.filter((id) => troopShown(state, id));
  // La cellule fille que le joueur a touchée ; la barre du bas montre ses boutons.
  const [chosen, setChosen] = useState<TroopId | null>(null);
  const picked = pickedTroop(shown, (id) => troopUnlocked(state, id), chosen);

  return (
    <div className="troops" data-testid="troops">
      <p className="troops-head">
        {t("label.troops")} <strong data-testid="troops-count">{owned}</strong>
      </p>
      <p className={`upkeep${starving ? " is-starving" : ""}`} data-testid="upkeep">
        {t("label.upkeep")} : <ResourceIcon id="sugar" />
        <strong>−{formatRate(upkeep, lang)}/s</strong>
        {starving && <small>{t("state.starving")}</small>}
      </p>
      <ul className="troop-list">
        {shown.map((id) => (
          <TroopLine
            key={id}
            {...{ state, lang, onOrder }}
            troop={id}
            picked={id === picked}
            onPick={() => {
              setChosen(id);
            }}
          />
        ))}
      </ul>
      <p className="troops-note">{t("label.upkeepText")}</p>
      {state.tier >= BALANCE.drills.tier && (
        <button
          type="button"
          className="link-button"
          data-testid="troops-research"
          onClick={onResearch}
        >
          {t("research.seeDrills")} →
        </button>
      )}
      {picked !== null && (
        <TroopBar key={picked} {...{ state, lang, onOrder, onGenes }} troop={picked} />
      )}
    </div>
  );
}
