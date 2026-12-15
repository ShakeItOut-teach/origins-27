/**
 * Les rangs des cellules filles, tels que le joueur les lit (lot 3, ADR 0104, décision 6B) : le
 * rang acquis, la recherche en cours au Réticulum, ou le rang suivant avec ce qu'il demande. Le
 * moteur décide de tout (`rankResearchOffer`) ; ce fichier ne fait que le mettre en mots.
 */
import { pathOf, rankAcquired, rankResearchOffer } from "@o27/core";
import type { PlayerState, RankResearchOffer } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { leftHoles } from "./doneAt";
import { noteGesture } from "./gestures";
import { shortfalls } from "./missing";
import { fillText } from "./researchTree";
import { formatCountdown, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

/**
 * Les cellules filles qu'un rang ouvre. Celles des 27 chemins n'en sont pas : leur branche les
 * ouvre, et seulement à qui l'a prise.
 */
export function troopsOfRank(rank: number): TroopId[] {
  return TROOP_IDS.filter((troop) => BALANCE.troops[troop].rank === rank && pathOf(troop) === null);
}

/**
 * Une cellule fille sous cadenas au Centrosome (demande du propriétaire, 15/12/2026 : « pas
 * possibles à ouvrir si l'on n'a pas atteint le niveau requis […], cela donne du mystère ») : à
 * son palier, hors des 27 chemins, son niveau pas encore recherché. Rien avant que les niveaux
 * ne s'ouvrent (F-03) : la mécanique qui l'ouvrirait n'existe pas encore à l'écran.
 */
export function troopLocked(state: PlayerState, troop: TroopId): boolean {
  return (
    isVisible("rank2Troops", state.tier) &&
    BALANCE.troops[troop].tier <= state.tier &&
    pathOf(troop) === null &&
    !rankAcquired(state, troop)
  );
}

/** Où en est le joueur : tout acquis, une recherche en cours, ou le rang suivant à rechercher. */
export type RankStep =
  | { readonly kind: "all" }
  | { readonly kind: "running"; readonly rank: number; readonly endsAt: number }
  | {
      readonly kind: "offer";
      readonly offer: RankResearchOffer;
      /** Une ressource manque pour la payer. */
      readonly poor: boolean;
    };

export function rankStep(state: PlayerState): RankStep {
  const running = state.rankResearch;
  if (running !== null) return { kind: "running", rank: running.rank, endsAt: running.endsAt };
  const offer = rankResearchOffer(state);
  if (offer.blocked === "maxLevel") return { kind: "all" };
  return { kind: "offer", offer, poor: shortfalls(state, offer.cost).length > 0 };
}

/** La recherche peut-elle partir d'un toucher ? Rien ne manque, ni organite ni ressource. */
export function canResearch(step: RankStep): boolean {
  return step.kind === "offer" && step.offer.blocked === null && !step.poor;
}

/** Le temps qui reste et l'heure de fin d'une recherche en cours : « 5 h 12 · fin vers 14:32 ». */
export function runningWhen(endsAt: number, now: number, lang: Lang, timeZone?: string): string {
  return fillText(translate(lang, "queue.when"), {
    d: formatCountdown(endsAt - now, lang),
    at: leftHoles(endsAt, now, lang, timeZone).at,
  });
}

/**
 * Au Centrosome, le repère du rang suivant (F-03 : la mécanique est ouverte, ses cellules
 * filles pas encore) : « Rang 3 : recherche au Réticulum ». `null` avant le palier des rangs, et
 * quand tous sont acquis.
 */
export function rankPathText(state: PlayerState, lang: Lang): string | null {
  if (!isVisible("rank2Troops", state.tier)) return null;
  const step = rankStep(state);
  if (step.kind === "all") return null;
  if (step.kind === "running") {
    return fillText(translate(lang, "ranks.pathRunning"), {
      n: step.rank,
      d: formatCountdown(step.endsAt - state.now, lang),
    });
  }
  return fillText(translate(lang, "ranks.path"), {
    n: step.offer.rank,
    o: translate(lang, "organelle.reticulum.name"),
  });
}

/** Le repère touché : il est compté (règle C-17), puis mène à la recherche, onglet Évoluer. */
export function followRankPath(onResearch: () => void): void {
  noteGesture("rankPathLink");
  onResearch();
}
