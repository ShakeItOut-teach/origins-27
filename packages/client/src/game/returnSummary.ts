/**
 * Ce que montre le bilan du retour (demande du propriétaire du 11/12/2026), tiré du bilan du
 * moteur : rien d'une mécanique pas encore débloquée (règle F-03), rien qui vaille zéro, sauf
 * les ressources, dont chacune dit son gagné, son perdu et son net.
 */
import type { AbsenceSummary } from "@o27/core";
import { RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { OrganelleId, ResourceId, TextKey, TroopId } from "@o27/data";
import { isOrderOpen, isResourceShown, isVisible } from "./unlock";

export interface ResourceRow {
  readonly id: ResourceId;
  readonly gained: number;
  readonly lost: number;
  readonly net: number;
}

export interface TroopRow {
  readonly id: TroopId;
  readonly home: number;
  readonly away: number;
  readonly lost: number;
}

/** Une ligne « mot … nombre » du bilan ; `id` la nomme pour les tests. */
export interface CountLine {
  readonly id: string;
  readonly key: TextKey;
  readonly n: number;
}

export interface ReturnView {
  readonly elapsedMs: number;
  readonly resources: readonly ResourceRow[];
  readonly troops: readonly TroopRow[];
  /** Les cellules mortes de faim, puis celles tombées sans détail par sorte. */
  readonly losses: readonly CountLine[];
  readonly built: readonly { readonly organelle: OrganelleId; readonly level: number }[];
  readonly tiers: readonly number[];
  /** Les récoltes rentrées, puis les combats, renforts compris. */
  readonly counts: readonly CountLine[];
}

function some(lines: readonly (CountLine & { readonly open: boolean })[]): CountLine[] {
  return lines.filter((line) => line.open && line.n > 0).map(({ id, key, n }) => ({ id, key, n }));
}

export function returnView(summary: AbsenceSummary, tier: number): ReturnView {
  const troopsOpen = isVisible("troops", tier);
  const rivalsOpen = isVisible("rivals", tier);
  return {
    elapsedMs: summary.elapsedMs,
    resources: RESOURCE_IDS.filter((id) => isResourceShown(id, tier)).map((id) => ({
      id,
      gained: summary.gained[id],
      lost: summary.lost[id],
      net: summary.gained[id] - summary.lost[id],
    })),
    troops: troopsOpen
      ? TROOP_IDS.map((id) => ({ id, ...summary.troops[id] })).filter(
          (row) => row.home + row.away + row.lost > 0,
        )
      : [],
    losses: some([
      { id: "starved", key: "return.starved", n: summary.troopsStarved, open: troopsOpen },
      { id: "lost-other", key: "return.lostOther", n: summary.lostOther, open: troopsOpen },
    ]),
    built: isVisible("buildSlots", tier) ? summary.constructionsDone : [],
    tiers: summary.tiersReached,
    counts: some([
      {
        id: "count-harvests",
        key: "return.harvests",
        n: summary.expeditionsBack,
        open: isVisible("map", tier),
      },
      {
        id: "count-repelled",
        key: "return.repelled",
        n: summary.attacksRepelled,
        open: rivalsOpen,
      },
      {
        id: "count-suffered",
        key: "return.suffered",
        n: summary.attacksSuffered,
        open: rivalsOpen,
      },
      { id: "count-raids-won", key: "return.raidsWon", n: summary.raidsWon, open: rivalsOpen },
      { id: "count-raids-lost", key: "return.raidsLost", n: summary.raidsLost, open: rivalsOpen },
      {
        id: "count-escorts",
        key: "return.escorts",
        n: summary.escortsFought,
        open: isOrderOpen("reinforceAlly", tier),
      },
    ]),
  };
}
