/**
 * La mesure de la terre ferme (règle C-17, ADR 0115) : ce que les APEX font de leurs rangs de
 * terre et ce que les événements leur rapportent. Des totaux par saison, sans le joueur : ni
 * compte, ni place, ni nom (règle B-18). La base les garde (`noter_terre`) ; un gardien les lit
 * dans les statistiques (`statistiques_terre`).
 *
 * Les mesures notées :
 * - `landRank:<organite>` : un rang de terre (le 21) lancé sur cet organite ;
 * - `landRank` : un APEX qui lance son premier rang de terre (un chantier annulé puis relancé
 *   le compte une seconde fois) ;
 * - `gather:<événement>` : une récolte d'APEX dans un gisement né d'un événement, et son butin ;
 * - `gather:<événement>:zone` : une récolte d'APEX dans un gisement ordinaire que l'événement
 *   couvre (l'efflorescence), et son butin.
 * Le butin est en millionièmes d'unité, chargé au départ : ce qui déborde au retour y est compté.
 */
import { landEventGather, onLand, plannedLevel } from "@o27/core";
import type { GameEvent, LandEventGather, PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, OrderRequestSchema } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import type { OrderReply } from "./service";

/** Une mesure à ajouter : son nom, et la quantité qui s'ajoute à son total (0 : compter seulement). */
export interface LandMeasure {
  readonly measure: string;
  readonly amount: number;
}

const SEA_TOP = BALANCE.higherRanks.maxLevel;

/** Le nom d'un rang de terre lancé sur cet organite. */
export const rankMeasure = (organelle: OrganelleId): string => `landRank:${organelle}`;

/** Le nom d'une récolte d'APEX qu'un événement grossit. */
export const gatherMeasure = (source: LandEventGather): string =>
  source.born ? `gather:${source.kind}` : `gather:${source.kind}:zone`;

/** Le niveau du dernier chantier de cet organite parmi les événements ; 0 sans chantier. */
function lastBuild(events: readonly GameEvent[], organelle: OrganelleId): number {
  let toLevel = 0;
  for (const event of events) {
    if (event.type !== "constructionStarted" && event.type !== "constructionQueued") continue;
    if (event.organelle === organelle) toLevel = event.toLevel;
  }
  return toLevel;
}

/**
 * Un rang de terre lancé : son organite, et l'APEX s'il n'en avait aucun autre. Le dernier
 * chantier de l'organite est celui de l'ordre : ceux qui sortent de la file pendant le
 * rattrapage viennent avant.
 */
function rankMeasures(
  state: PlayerState,
  events: readonly GameEvent[],
  organelle: OrganelleId,
): LandMeasure[] {
  if (lastBuild(events, organelle) <= SEA_TOP) return [];
  const measures = [{ measure: rankMeasure(organelle), amount: 0 }];
  const above = ORGANELLE_IDS.filter((id) => plannedLevel(state, id) > SEA_TOP).length;
  if (above === 1) measures.push({ measure: "landRank", amount: 0 });
  return measures;
}

/** Une récolte qu'un événement grossit, et son butin chargé. */
function gatherMeasures(state: PlayerState, deposit: string): LandMeasure[] {
  const expedition = state.expedition;
  if (expedition === null || expedition.place !== deposit) return [];
  const source = landEventGather(state, expedition.place, expedition.startedAt);
  return source === null ? [] : [{ measure: gatherMeasure(source), amount: expedition.loot }];
}

/** Ce qu'un ordre accepté ajoute à la mesure de la terre ferme ; rien pour un ordre rejoué. */
export function landMeasures(body: unknown, reply: OrderReply): LandMeasure[] {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return [];
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success || !onLand(reply.state)) return [];
  const order = parsed.data.order;
  if (order.type === "upgrade") {
    return rankMeasures(reply.state, reply.outcome.events, order.organelle);
  }
  if (order.type === "gather") return gatherMeasures(reply.state, order.deposit);
  return [];
}
