/**
 * Les rangs des cellules filles, tels que le joueur les lit (lot 3, ADR 0104, décision 6B) : le
 * rang acquis, la recherche en cours au Réticulum, ou le rang suivant avec ce qu'il demande. Le
 * moteur décide de tout (`rankResearchOffer`) ; ce fichier ne fait que le mettre en mots.
 */
import { pathOf, rankResearchOffer } from "@o27/core";
import type { ClosedRank, OrganelleNeed, PlayerState, RankResearchOffer } from "@o27/core";
import { BALANCE, TROOP_IDS, UNLOCKS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { leftHoles } from "./doneAt";
import { noteGesture } from "./gestures";
import { shortfalls } from "./missing";
import { fillText, formatCountdown, translate } from "./text";
import type { Lang } from "./text";
import { isOrganelleOpen } from "./unlock";

/**
 * Les cellules filles qu'un rang ouvre. Celles des 27 chemins n'en sont pas : leur branche les
 * ouvre, et seulement à qui l'a prise.
 */
export function troopsOfRank(rank: number): TroopId[] {
  return TROOP_IDS.filter((troop) => BALANCE.troops[troop].rank === rank && pathOf(troop) === null);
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

export function openNeeds(
  missing: readonly OrganelleNeed[],
  tier: number,
): {
  readonly open: readonly OrganelleNeed[];
  readonly opensOn: number | null;
  readonly afterHunt: boolean;
} {
  const open = missing.filter((need) => isOrganelleOpen(need.organelle, tier));
  const last = Math.max(...missing.map((need) => BALANCE.organelles[need.organelle].tier));
  const ahead = UNLOCKS.filter((unlock) => unlock.tier > tier && unlock.tier <= last);
  return {
    open,
    opensOn: ahead.length === 0 ? null : Math.max(...ahead.map((unlock) => unlock.minDay ?? 1)),
    afterHunt: ahead.some((unlock) => unlock.condition?.counter === "huntsWon"),
  };
}

/** Le temps qui reste et l'heure de fin d'une recherche en cours : « 5 h 12 · fin vers 14:32 ». */
export function runningWhen(endsAt: number, now: number, lang: Lang, timeZone?: string): string {
  return fillText(translate(lang, "queue.when"), {
    d: formatCountdown(endsAt - now, lang),
    at: leftHoles(endsAt, now, lang, timeZone).at,
  });
}

/**
 * Au Centrosome, sous un niveau fermé (F-03 : la mécanique est ouverte, ses cellules filles pas
 * encore ; un refus dit le chemin, ADR 0131) : « Cellules filles de niveau 3 : recherche au
 * Réticulum », ou le temps qui reste quand sa recherche est lancée. Le niveau vient du moteur
 * (`closedRanks`), qui ne le donne qu'au palier des rangs.
 */
export function levelPathText(level: ClosedRank, now: number, lang: Lang): string {
  if (level.endsAt !== null) {
    return fillText(translate(lang, "ranks.pathRunning"), {
      n: level.rank,
      d: formatCountdown(level.endsAt - now, lang),
    });
  }
  return fillText(translate(lang, "ranks.path"), {
    n: level.rank,
    o: translate(lang, "organelle.reticulum.name"),
  });
}

export function followRankPath(onResearch: () => void): void {
  noteGesture("rankPathLink");
  onResearch();
}
