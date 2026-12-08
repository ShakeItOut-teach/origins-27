/**
 * « Rien ne tourne » (QV-02, ADR 0082) : une file débloquée est à l'arrêt alors qu'elle pourrait
 * travailler. Aucune règle ici : on demande au moteur s'il accepterait l'ordre, sans l'envoyer.
 * La Pouponnière n'en fait pas partie : faire naître coûte de l'entretien, c'est un choix.
 */
import { applyOrder } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { EVOLUTION_IDS, ORGANELLE_IDS } from "@o27/data";
import type { Order } from "@o27/data";
import { keptOne } from "./recheck";
import type { Reading } from "./recheck";
import { isVisible } from "./unlock";

function accepted(state: PlayerState, order: Order): boolean {
  return applyOrder(state, order, state.now).ok;
}

/** Aucun chantier en cours, et au moins un organite qu'on peut construire ou améliorer. */
export function constructionIdle(state: PlayerState): boolean {
  if (!isVisible("buildSlots", state.tier) || state.construction !== null) return false;
  // Le moteur refuse aussi ce que le palier n'ouvre pas encore : on ne le redit pas ici.
  return ORGANELLE_IDS.some((organelle) =>
    accepted(state, { type: state.organelles[organelle] === 0 ? "build" : "upgrade", organelle }),
  );
}

/** Aucune évolution en cours, et au moins une qu'on peut lancer. */
export function researchIdle(state: PlayerState): boolean {
  if (!isVisible("evolutions", state.tier) || state.research !== null) return false;
  return EVOLUTION_IDS.some((evolution) => accepted(state, { type: "research", evolution }));
}

/**
 * Ce que les deux questions lisent dans l'état. Aujourd'hui, seuls ces champs changent ce que
 * coûte et permet un chantier ou une évolution (la mutation qui rend les chantiers moins chers
 * compte dans les mutations). Une règle nouvelle qui toucherait ces coûts (alliance, lignée…)
 * devra s'y ajouter.
 */
function idleReading(state: PlayerState): Reading {
  return {
    key: [
      state.tier,
      state.construction === null,
      state.research === null,
      state.mutations.length,
      ...Object.values(state.organelles),
      ...Object.values(state.evolutions),
    ].join(","),
    amounts: Object.values(state.resources),
  };
}

const keptConstruction = keptOne<boolean>();
const keptResearch = keptOne<boolean>();

/** `constructionIdle`, demandé au moteur au plus une fois par seconde de jeu (QV-02 bis). */
export function constructionIdleKept(state: PlayerState): boolean {
  if (!isVisible("buildSlots", state.tier) || state.construction !== null) return false;
  return keptConstruction(state.now, idleReading(state), () => constructionIdle(state));
}

/** `researchIdle`, demandé au moteur au plus une fois par seconde de jeu (QV-02 bis). */
export function researchIdleKept(state: PlayerState): boolean {
  if (!isVisible("evolutions", state.tier) || state.research !== null) return false;
  return keptResearch(state.now, idleReading(state), () => researchIdle(state));
}
