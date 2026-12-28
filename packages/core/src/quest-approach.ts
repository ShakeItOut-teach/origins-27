import { BALANCE } from "@o27/data";
import { bannerOf } from "./banners";
import { humansBySlot } from "./crowd";
import { cellFree, moveOffer } from "./moves";
import { nearestCell } from "./nearest";
import { cellDistance, playerCell } from "./ocean";
import type { OceanOrganism } from "./ocean";
import { isGuestPlace } from "./places";
import { seenOrganisms } from "./seen-organisms";
import { productionRate } from "./stats";
import type { GameEvent, OceanCell, PlayerState, Quest, QuestAlly } from "./types";
import { seasonDay } from "./unlock";

const HOUR_MS = 3_600_000;
const CANDIDATES = 8;
const AROUND = 3;

function alliesAround(state: PlayerState): readonly OceanOrganism[] {
  const banner = state.alliance?.banner;
  if (banner === undefined) return [];
  const home = playerCell(state);
  const humans = humansBySlot(state);
  const isAllied = ({ slot }: OceanOrganism): boolean => {
    const human = humans.get(slot);
    if (human !== undefined) return human.banner === banner;
    return !isGuestPlace(slot) && bannerOf(state.worldSeed, slot) === banner;
  };
  const rank = (one: OceanOrganism): number =>
    cellDistance(home, one) + (humans.has(one.slot) ? 0 : 1000);
  return seenOrganisms(state, seasonDay(state, state.now))
    .filter((one) => one.slot !== state.slot && one.zone === state.zone && isAllied(one))
    .sort((one, other) => rank(one) - rank(other) || one.slot - other.slot);
}

function landing(state: PlayerState, ally: OceanCell, cells: number): OceanCell | null {
  const home = playerCell(state);
  const distance = cellDistance(home, ally);
  const part = (cells + 1) / distance;
  const aim = {
    x: Math.round(home.x + (ally.x - home.x) * part),
    y: Math.round(home.y + (ally.y - home.y) * part),
  };
  return nearestCell(
    aim,
    AROUND,
    (cell) => distance - cellDistance(cell, ally) >= cells && cellFree(state, cell, state.now),
  );
}

function isCheap(state: PlayerState, cell: OceanCell): boolean {
  const { cost } = moveOffer(state, cell);
  const worth = BALANCE.quests.approachHours * HOUR_MS;
  return (["sugar", "bricks"] as const).every(
    (id) => cost[id] <= productionRate(state, id) * worth,
  );
}

export function allyToApproach(state: PlayerState, cells: number): QuestAlly | null {
  if (state.apex !== null || state.move !== null) return null;
  const home = playerCell(state);
  const far = alliesAround(state).filter((ally) => cellDistance(home, ally) > cells);
  for (const ally of far.slice(0, CANDIDATES)) {
    const cell = landing(state, ally, cells);
    if (cell === null || !isCheap(state, cell)) continue;
    return { slot: ally.slot, x: ally.x, y: ally.y, fromX: home.x, fromY: home.y };
  }
  return null;
}

export function aimAgain(state: PlayerState, quest: Quest, event: GameEvent): Quest {
  if (event.type !== "migrated" || quest.toward === undefined) return quest;
  if (quest.progress >= quest.target) return quest;
  const toward = allyToApproach(state, quest.target);
  return toward === null ? quest : { ...quest, toward };
}

export function allySpot(state: PlayerState, toward: QuestAlly): OceanCell {
  const now = seenOrganisms(state, seasonDay(state, state.now)).find(
    ({ slot, zone }) => slot === toward.slot && zone === state.zone,
  );
  return { x: now?.x ?? toward.x, y: now?.y ?? toward.y };
}

export function cellsGained(state: PlayerState, toward: QuestAlly, landed: OceanCell): number {
  const from = { x: toward.fromX, y: toward.fromY };
  const gained = (ally: OceanCell): number => cellDistance(from, ally) - cellDistance(landed, ally);
  return Math.max(0, gained(toward), gained(allySpot(state, toward)));
}
