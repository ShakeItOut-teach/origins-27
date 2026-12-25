/**
 * Les petits déplacements vus des voisins (R-141, tâche 3) : l'arrivée quand tout est pris
 * autour de la case visée, les renforts et les alliés proches qui suivent la case d'un allié
 * déplacé, et les mémoires de l'océan qui suivent la case propre du joueur (règle B-30).
 */
import { BALANCE, PLAIN_PORTRAIT } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  bannerList,
  bannerOf,
  cellDistance,
  cellFree,
  createPlayer,
  nearestFree,
  oceanRivals,
  partyOf,
  playerCell,
  reinforcements,
  seasonDay,
  seenOrganisms,
  withCrowd,
} from "./index";
import type { HumanCard, OceanCell, PlayerState } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const MOVE = BALANCE.ocean.move;
const REACH = BALANCE.alliance.reinforcements.cells;
/** Au jour 11, les alliances sont ouvertes : le joueur a sa bannière. */
const NOW = SEASON + 10 * DAY_MS + HOUR;

/** Un joueur du palier 9, riche, dans une alliance, que personne n'attaque pendant le test. */
function player(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const state = advance(
    {
      ...base,
      tier: 9,
      organelles: { ...base.organelles, mitochondrion: 1, vacuole: 30, nursery: 3 },
      resources: { sugar: 40_000 * MICRO, bricks: 40_000 * MICRO, proteins: 300 * MICRO },
      troops: partyOf({ hunter: 6 }),
      shieldUntil: NOW + 20 * DAY_MS,
      nextRaidAt: NOW + 25 * DAY_MS,
    },
    NOW,
  ).state;
  if (state.alliance === null) throw new Error("alliance attendue");
  return state;
}

/** La vitrine d'un autre humain ; `placed` : avec sa case propre, comme après un déplacement. */
function human(slot: number, cell: OceanCell, placed = true): HumanCard {
  return {
    slot,
    name: `Humanus ${String(slot)}`,
    hue: 120,
    tier: 9,
    zone: 0,
    scores: { power: 10, cell: 10, troops: 0, loot: 0, defense: 0, duel: 0 },
    week: 0,
    contest: 0,
    seenAt: SEASON,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
    portrait: PLAIN_PORTRAIT,
    ...(placed ? { x: cell.x, y: cell.y } : {}),
  };
}

/** Une case libre de sa zone, à environ `distance` cases de la cellule. */
function freeCellAround(state: PlayerState, distance: number): OceanCell {
  const home = playerCell(state);
  for (let turn = 0; turn < 360; turn += 5) {
    const angle = (turn * Math.PI) / 180;
    const cell = {
      x: home.x + Math.round(Math.cos(angle) * distance),
      y: home.y + Math.round(Math.sin(angle) * distance),
    };
    if (cellFree(state, cell, state.now)) return cell;
  }
  throw new Error("aucune case libre trouvée");
}

/** Un allié de même bannière, loin de la cellule du joueur : hors de portée de renfort. */
function farAlly(state: PlayerState): { readonly slot: number; readonly cell: OceanCell } {
  const home = playerCell(state);
  const day = seasonDay(state, state.now);
  const ally = seenOrganisms(state, day).find(
    (organism) =>
      organism.slot !== state.slot &&
      organism.zone === state.zone &&
      bannerOf(state.worldSeed, organism.slot) === state.alliance?.banner &&
      cellDistance(home, organism) > REACH + 10,
  );
  if (ally === undefined) throw new Error("allié lointain attendu");
  return { slot: ally.slot, cell: { x: ally.x, y: ally.y } };
}

/** Une lecture de l'océan que le moteur garde en mémoire. */
type Read = (state: PlayerState) => unknown;

function nearOf(state: PlayerState): number {
  return bannerList(state).find((row) => row.mine)?.near ?? -1;
}

describe("l'arrivée quand tout est pris autour", () => {
  it("rien de libre à 10 cases : la cellule s'installe quand même à la case visée", () => {
    const start = player();
    const target = freeCellAround(start, 20);
    const departed = applyOrder(start, { type: "moveCell", ...target }, start.now);
    if (!departed.ok) throw new Error(departed.error);
    const move = departed.state.move;
    if (move === null) throw new Error("trajet attendu");
    // Pendant le trajet, des humains s'installent toutes les trois cases autour de la case
    // visée : plus aucune case n'est libre à `searchCells` cases.
    const cards: HumanCard[] = [];
    const span = MOVE.searchCells + 2;
    let slot = 100;
    for (let dx = -span; dx <= span; dx += 3) {
      for (let dy = -span; dy <= span; dy += 3) {
        cards.push(human(slot, { x: target.x + dx, y: target.y + dy }));
        slot += 1;
      }
    }
    const crowded = withCrowd(departed.state, { cards });
    expect(nearestFree({ ...crowded, move: null }, target, move.arrivesAt)).toBeNull();
    const arrived = advance(crowded, move.arrivesAt);
    expect(arrived.state.place).toEqual(target);
    expect(arrived.state.move).toBeNull();
    const event = arrived.events.find((entry) => entry.type === "cellMoved");
    expect(event).toMatchObject({ x: target.x, y: target.y, at: move.arrivesAt });
  });
});

describe("un allié déplacé compte là où il est", () => {
  it("il renforce et compte parmi les proches une fois installé à portée", () => {
    const state = player();
    const ally = farAlly(state);
    const home = playerCell(state);
    const close = { x: home.x + REACH - 1, y: home.y };
    // La même vitrine, sans case propre : l'allié reste à sa case d'origine, hors de portée.
    const away = withCrowd(state, { cards: [human(ally.slot, close, false)] });
    const near = withCrowd(state, { cards: [human(ally.slot, close)] });
    expect(reinforcements(near, NOW)).toBeGreaterThan(reinforcements(away, NOW));
    expect(nearOf(near)).toBe(nearOf(away) + 1);
  });
});

describe("les mémoires de l'océan suivent la case propre du joueur (B-30)", () => {
  it("case habituelle, case propre, puis case habituelle : chaque fois le calcul refait", () => {
    const home = player();
    const ally = farAlly(home);
    // Le joueur s'installe juste à côté de l'allié lointain.
    const moved: PlayerState = { ...home, place: { x: ally.cell.x + 3, y: ally.cell.y } };
    const other: PlayerState = { ...home, slot: 5 };
    const fresh = (read: Read, state: PlayerState): unknown => {
      read(other);
      return read(state);
    };
    const help = (state: PlayerState): number => reinforcements(state, NOW);
    const reads: readonly Read[] = [oceanRivals, help];
    for (const read of reads) {
      const first = read(home);
      const then = read(moved);
      const again = read(home);
      expect(then).toEqual(fresh(read, moved));
      expect(again).toEqual(fresh(read, home));
      expect(first).toEqual(again);
      expect(then).not.toEqual(first);
    }
    for (const state of [home, moved, home]) {
      const here = playerCell(state);
      for (const rival of oceanRivals(state)) {
        const steps = Math.ceil(cellDistance(here, rival) / BALANCE.ocean.cellsPerStep);
        expect(rival.steps).toBe(Math.max(1, steps));
      }
    }
    expect(playerCell(moved)).toEqual(moved.place);
  });
});
