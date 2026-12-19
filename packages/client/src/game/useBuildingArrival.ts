import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { useState } from "react";
import { arrivalHere, touchBuilding } from "./buildingHomes";
import type { Arrival } from "./buildingHomes";
import type { Place, Rubric, Tab } from "./tabs";

/** Ce que l'écran reçoit : le bâtiment dont on voit la page, et les chemins vers un bâtiment. */
export interface BuildingArrival {
  /** Le bâtiment touché pour arriver sur cette page : son bandeau s'affiche ; sinon `null`. */
  readonly id: OrganelleId | null;
  /** Le toucher d'un bâtiment dans la cellule : sa page, ou sa fiche. */
  readonly touch: (id: OrganelleId) => void;
  /** La fiche d'un bâtiment, sur la lame de la cellule, depuis n'importe quelle page. */
  readonly open: (id: OrganelleId) => void;
}

/** Ce que le hook sait faire de l'écran : ouvrir un onglet, choisir la fiche montrée. */
export interface ArrivalWays {
  /** Ouvre un onglet, à la rubrique voulue ou à celle qu'on y lisait. */
  readonly go: (tab: Tab, rubric?: Rubric) => void;
  readonly select: (id: OrganelleId) => void;
}

/**
 * Le toucher des bâtiments de la cellule et le bandeau d'arrivée (ADR 0125) : le bandeau reste
 * tant qu'on est sur la page où le bâtiment a mené. Changer d'onglet ou de rubrique l'oublie,
 * pendant le rendu, sans attendre un effet : revenir plus tard sur la page ne le rallume pas.
 */
export function useBuildingArrival(
  state: PlayerState,
  here: Place,
  ways: ArrivalWays,
): BuildingArrival {
  const [arrival, setArrival] = useState<Arrival | null>(null);
  const shown = arrivalHere(arrival, here);
  if (shown !== arrival) setArrival(shown);
  const open = (id: OrganelleId): void => {
    // Sur la lame : sans rubrique, l'onglet Cellule rouvrirait la dernière lue (ADR 0134).
    ways.go("cell", "slide");
    ways.select(id);
  };
  return {
    id: shown?.id ?? null,
    touch: (id) => {
      setArrival(touchBuilding(state, id, { go: ways.go, open }));
    },
    open,
  };
}
