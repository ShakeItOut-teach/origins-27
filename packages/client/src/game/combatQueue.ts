/**
 * Les cartes de combat (demande du propriétaire du 11/12/2026) : chaque combat — une attaque
 * reçue, une attaque envoyée, contre un rival simulé ou un joueur — s'ouvre seul en une carte
 * courte, un par un, du plus ancien au plus récent. Puis vient le bilan du retour.
 *
 * La file se tire des rapports de la partie, pas des événements : un duel entre humains arrive
 * avec l'état du serveur, sans événement. Un rapport est neuf à partir du repère des visites
 * (`GameStore.getFreshSince`) ; une carte montrée ne revient jamais.
 */
import { MICRO } from "@o27/core";
import type { Report } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { noteGesture } from "./gestures";
import { isOrderOpen, isResourceShown } from "./unlock";

/** Un rapport de combat : une attaque envoyée (`raid`) ou reçue (`defense`). */
export type CombatReport = Report & { readonly kind: "raid" | "defense" };

export function isCombat(report: Report): report is CombatReport {
  return report.kind === "raid" || report.kind === "defense";
}

/** Ce qui distingue un combat d'un autre : l'instant, le sens, et qui était en face. */
export function combatKey(report: Pick<Report, "at" | "kind" | "who">): string {
  return `${String(report.at)}|${report.kind}|${report.who}`;
}

export interface CombatQueue {
  /** Tous les combats déjà enfilés, montrés ou non : aucun ne revient. */
  readonly known: ReadonlySet<string>;
  /** Ceux qui attendent leur carte, le premier en tête. */
  readonly waiting: readonly CombatReport[];
}

export const NO_COMBATS: CombatQueue = { known: new Set(), waiting: [] };

/**
 * Enfile les combats neufs (`at` au moins le repère), pas encore enfilés, du plus ancien au plus
 * récent. Sans repère (le premier état n'est pas là), rien. Rend la même file si rien ne change.
 */
export function enqueueCombats(
  queue: CombatQueue,
  reports: readonly Report[],
  since: number | null,
): CombatQueue {
  if (since === null) return queue;
  const fresh = reports
    .filter((report): report is CombatReport => isCombat(report) && report.at >= since)
    .filter((report) => !queue.known.has(combatKey(report)))
    .sort((a, b) => a.at - b.at);
  if (fresh.length === 0) return queue;
  return {
    known: new Set([...queue.known, ...fresh.map(combatKey)]),
    waiting: [...queue.waiting, ...fresh],
  };
}

/** La carte de tête est fermée : la suivante prend sa place. */
export function dropCombat(queue: CombatQueue): CombatQueue {
  return queue.waiting.length === 0 ? queue : { ...queue, waiting: queue.waiting.slice(1) };
}

/** Ce qui s'ouvre, quand l'écran est libre : d'abord les combats, puis le bilan du retour. */
export type ReturnShowing = "card" | "summary" | "raider" | null;

export function nextShowing(waiting: number, absence: boolean, raided: boolean): ReturnShowing {
  if (waiting > 0) return "card";
  if (absence) return "summary";
  return raided ? "raider" : null;
}

/** Une ligne du butin d'une carte : pris au rival (en plus), ou pillé chez le joueur (en moins). */
export interface CombatLoot {
  readonly id: ResourceId;
  readonly amount: number;
  readonly sign: "plus" | "minus";
}

/**
 * Le butin d'une carte : ce qu'une attaque gagnée rapporte, ce qu'une attaque subie a pillé.
 * Seulement d'au moins une unité, et seulement les ressources déjà montrées (règle F-03).
 */
export function combatLoot(report: CombatReport, tier: number): readonly CombatLoot[] {
  const taken = report.kind === "defense" && !report.won;
  const brought = report.kind === "raid" && report.won;
  if (!taken && !brought) return [];
  return RESOURCE_IDS.filter((id) => report[id] >= MICRO && isResourceShown(id, tier)).map(
    (id) => ({ id, amount: report[id], sign: brought ? "plus" : "minus" }),
  );
}

/** Les accélérateurs gagnés contre un nouvel ennemi (ADR 0080) ; aucun avant leur palier. */
export function shownBoosts(boosts: number, tier: number): number {
  return isOrderOpen("useBoost", tier) ? boosts : 0;
}

/** Une carte montrée, et les accélérateurs qu'elle annonce (mesure C-17, rien de personnel). */
export function countCardShown(boosts: number): void {
  noteGesture("combatCard");
  noteGesture("newFoeBoost", boosts);
}
