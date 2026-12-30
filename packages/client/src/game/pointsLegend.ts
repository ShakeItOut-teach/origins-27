import { cellPower, troopPower, troopShown } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { ContestTheme, RankingId, TextKey, TroopId } from "@o27/data";
import type { LegendEntry } from "./facts";
import { fillText, formatCount, formatTenths, translate } from "./text";
import type { Lang } from "./text";

const RULES = BALANCE.power;

export function troopPoints(id: TroopId): number {
  const { power, defense } = BALANCE.troops[id];
  return ((power + defense) * RULES.perTroop) / 2;
}

function pointText(lang: Lang, points: number): string {
  return Number.isInteger(points) ? formatCount(points, lang) : formatTenths(points * 100, lang);
}

function plus(lang: Lang, points: number): string {
  return fillText(translate(lang, "amount.plus"), { n: pointText(lang, points) });
}

const entry = (id: string, mark: string, text: string): LegendEntry => ({
  ...{ id, mark, text },
  ...{ icon: null, look: "legend-count", spoken: true },
});

function cellEntries(lang: Lang): LegendEntry[] {
  const lines: readonly (readonly [string, number, TextKey])[] = [
    ["organelle", RULES.perOrganelleLevel, "points.organelle"],
    ["gene", RULES.perMutation, "points.gene"],
    ["evolution", RULES.perEvolutionLevel, "points.evolution"],
    ["zone", RULES.perZone, "points.zone"],
  ];
  return lines.map(([id, points, key]) => entry(id, plus(lang, points), translate(lang, key)));
}

const shownTroops = (state: PlayerState): TroopId[] =>
  TROOP_IDS.filter((id) => troopShown(state, id)).sort((a, b) => troopPoints(a) - troopPoints(b));

function troopEntries(state: PlayerState, lang: Lang): LegendEntry[] {
  return shownTroops(state).map((id) =>
    entry(`troop-${id}`, plus(lang, troopPoints(id)), translate(lang, `troop.${id}.name`)),
  );
}

function troopRange(state: PlayerState, lang: Lang): LegendEntry[] {
  const points = shownTroops(state).map(troopPoints);
  const [low, high] = [points[0], points.at(-1)];
  if (low === undefined || high === undefined) return [];
  const range = fillText(translate(lang, "points.range"), {
    a: plus(lang, low),
    b: plus(lang, high),
  });
  return [entry("troop", low === high ? plus(lang, low) : range, translate(lang, "points.troop"))];
}

export function pointEntries(
  state: PlayerState,
  lang: Lang,
  id: RankingId | ContestTheme,
): LegendEntry[] {
  switch (id) {
    case "power":
      return [...cellEntries(lang), ...troopRange(state, lang)];
    case "cell":
      return cellEntries(lang);
    case "troops":
      return troopEntries(state, lang);
    case "loot":
    case "defense":
    case "duel":
    case "slain":
      return [entry(id, plus(lang, 1), translate(lang, `points.${id}`))];
  }
}

export function shareEntries(state: PlayerState, lang: Lang): LegendEntry[] {
  return [
    entry("mine-cell", formatCount(cellPower(state), lang), translate(lang, "points.mineCell")),
    entry(
      "mine-troops",
      formatCount(troopPower(state), lang),
      translate(lang, "points.mineTroops"),
    ),
  ];
}
