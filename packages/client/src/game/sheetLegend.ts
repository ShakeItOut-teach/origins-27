/**
 * La légende du « ? » de la fiche d'un organite (G-60) : chaque icône que la fiche montre, une
 * fois, et aucune autre — son niveau, le chantier en cours et l'accélérateur, la file, le prix et
 * la durée du prochain niveau. Calculée seulement quand on l'ouvre (F-16).
 */
import type { PlayerState } from "@o27/core";
import { levelCost, levelDuration, nucleusCap, plannedLevel } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { buildingFacts, costFacts, queuedHereFact } from "./cellFacts";
import { factIcons, legendOf, line } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { sheetOffer } from "./sheetOffer";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

/** Ce que la fiche montre, tel que la fiche l'a décidé (le moteur seul dit ce qui est possible). */
export interface SheetShown {
  readonly level: boolean;
  readonly offer: boolean;
  /** Le Noyau commande : la fiche montre le chemin, pas le bouton ni son prix. */
  readonly capped: boolean;
}

export function sheetLegend(
  state: PlayerState,
  id: OrganelleId,
  lang: Lang,
  shown: SheetShown,
): LegendEntry[] {
  const icons: (FactIcon | "level")[] = [];
  if (shown.level) icons.push("level");
  const building = state.construction?.organelle === id ? state.construction : null;
  if (building !== null) {
    icons.push(...factIcons(buildingFacts(lang, building.endsAt, state.now)));
    if (state.boosts > 0) icons.push(line("boost"));
  }
  const queued = state.buildQueue.filter((entry) => entry.organelle === id);
  if (queued.length > 0) {
    icons.push(
      ...factIcons([
        queuedHereFact(
          lang,
          queued.map((entry) => entry.toLevel),
        ),
      ]),
    );
  }
  if (shown.offer && !shown.capped) {
    const toLevel = plannedLevel(state, id) + 1;
    icons.push(...factIcons(costFacts(lang, levelCost(state, id, toLevel))));
    if (levelDuration(state, id, toLevel) > 0) icons.push(line("time"));
  }
  return legendOf(lang, icons);
}

/**
 * La fiche a-t-elle des icônes à nommer ? Sans elles, pas de « ? » vide (G-60). Bon marché : lu à
 * chaque rendu, sans fabriquer la légende.
 */
export function sheetHasLegend(state: PlayerState, id: OrganelleId, shown: SheetShown): boolean {
  return (
    shown.level ||
    state.construction?.organelle === id ||
    state.buildQueue.some((entry) => entry.organelle === id) ||
    (shown.offer && !shown.capped)
  );
}

/**
 * Ce que montre la fiche d'un organite, décidé comme la fiche le décide (le niveau si on peut le
 * monter, le prix s'il est offert, le chemin quand le Noyau commande) : pour le « ? » d'une fiche
 * qui n'est pas la sienne, celui de l'aide du Centrosome.
 */
export function sheetShownFor(state: PlayerState, id: OrganelleId): SheetShown {
  const canUpgrade = isVisible("upgradeButton", state.tier);
  const planned = plannedLevel(state, id);
  return {
    level: state.organelles[id] > 0 && canUpgrade,
    offer: sheetOffer(state, id, canUpgrade).offers,
    capped: planned > 0 && planned + 1 > nucleusCap(state, id),
  };
}
