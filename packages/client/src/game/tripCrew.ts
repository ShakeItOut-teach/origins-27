import { partySize } from "@o27/core";
import type { Party } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { troopLook } from "./glyphsTroops";
import type { Loco } from "./glyphsTroops";
import type { Spot } from "./worldView";

export const SQUAD_MAX = 12;
export const FAR_MAX = 3;

const STEPS = [
  [1000, SQUAD_MAX],
  [200, 9],
  [50, 7],
  [10, 5],
  [3, 3],
] as const;

export function shownCount(total: number, most = SQUAD_MAX): number {
  return Math.min(most, STEPS.find(([from]) => total >= from)?.[1] ?? total);
}

const PACE: Readonly<Record<Loco, number>> = {
  ondule: 0,
  fouet: 0,
  bonds: 0,
  cils: 1,
  rampe: 1,
  marche: 2,
  derive: 2,
};

const paceOf = (id: TroopId): number => {
  const { loco, isHeavy } = troopLook(id);
  return isHeavy ? PACE.marche : PACE[loco];
};

function quotas(
  party: Party,
  count: number,
  ids: readonly TroopId[] = TROOP_IDS,
): Map<TroopId, number> {
  const kinds = ids.filter((id) => party[id] > 0).sort((a, b) => party[b] - party[a]);
  const total = kinds.reduce((sum, id) => sum + party[id], 0);
  const shown = new Map(kinds.slice(0, count).map((id) => [id, 1]));
  const missing = (id: TroopId): number => (party[id] / total) * count - (shown.get(id) ?? 0);
  for (let left = count - shown.size; left > 0; left -= 1) {
    const [next] = [...shown.keys()].sort((a, b) => missing(b) - missing(a));
    if (next !== undefined) shown.set(next, (shown.get(next) ?? 0) + 1);
  }
  return shown;
}

export function squadOf(party: Party, most = SQUAD_MAX): readonly TroopId[] {
  return [...quotas(party, shownCount(partySize(party), most))]
    .flatMap(([id, count]) => Array.from({ length: count }, () => id))
    .sort((a, b) => paceOf(a) - paceOf(b));
}

export function survivors(squad: readonly TroopId[], party: Party, left: Party): number[] {
  const alive = partySize(left);
  if (alive === 0) return [];
  const count = Math.max(1, Math.round((squad.length * alive) / partySize(party)));
  const drawn = TROOP_IDS.filter((id) => squad.includes(id));
  const rest = quotas(left, count, drawn);
  if (rest.size === 0) return [0];
  return squad.flatMap((id, index) => {
    const shown = rest.get(id) ?? 0;
    rest.set(id, shown - 1);
    return shown > 0 ? [index] : [];
  });
}

const WEDGE: readonly Spot[] = [
  { x: 0, y: 0 },
  { x: -19, y: -15 },
  { x: -19, y: 15 },
  { x: -38, y: 0 },
  { x: -40, y: -29 },
  { x: -40, y: 29 },
  { x: -59, y: -14 },
  { x: -59, y: 14 },
  { x: -78, y: 0 },
  { x: -80, y: -29 },
  { x: -80, y: 29 },
  { x: -98, y: 0 },
];

export function formation(count: number): readonly Spot[] {
  const used = WEDGE.slice(0, count);
  const middle = used.reduce((sum, { x }) => sum + x, 0) / Math.max(1, used.length);
  return used.map(({ x, y }) => ({ x: x - middle, y }));
}
