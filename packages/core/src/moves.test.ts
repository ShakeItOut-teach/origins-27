import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  cellDistance,
  cellFree,
  cellIn,
  createPlayer,
  depositLoad,
  findDeposit,
  humanCard,
  inRichWater,
  moveOffer,
  nearestFree,
  oceanDeposits,
  oceanOrganisms,
  oceanRivals,
  partyOf,
  playerCell,
  richRadius,
  richWaterSpots,
  richWaters,
  richWeek,
  seenOrganisms,
  withCrowd,
  zoneAt,
} from "./index";
import type { HumanCard, OceanCell, OrderErrorCode, PlayerState } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const MOVE = BALANCE.ocean.move;
const WORLD = { worldSeed: 27, slot: 4 };

function dayAt(day: number): number {
  return SEASON + (day - 1) * DAY_MS + HOUR;
}

/** Un joueur du palier 6, riche, que personne ne vient attaquer pendant le test. */
function atTier6(day = 7, zone = 0): PlayerState {
  const now = dayAt(day);
  const base = createPlayer(7, SEASON, now, WORLD);
  return advance(
    {
      ...base,
      tier: 6,
      zone,
      organelles: { ...base.organelles, mitochondrion: 1, vacuole: 30, nursery: 3 },
      resources: { sugar: 40_000 * MICRO, bricks: 40_000 * MICRO, proteins: 300 * MICRO },
      troops: partyOf({ hunter: 6, armored: 0, swift: 0 }),
      shieldUntil: now + 20 * DAY_MS,
      nextRaidAt: now + 25 * DAY_MS,
    },
    now,
  ).state;
}

function refusal(
  state: PlayerState,
  order: Order,
  at: number,
  context?: { readonly underAttack?: boolean },
): OrderErrorCode | null {
  const result = applyOrder(state, order, at, context);
  return result.ok ? null : result.error;
}

function moved(state: PlayerState, cell: OceanCell, at = state.now): PlayerState {
  const result = applyOrder(state, { type: "moveCell", x: cell.x, y: cell.y }, at);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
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

/** La vitrine d’un autre humain ; `placed` : avec sa case propre, comme après un déplacement. */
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
    ...(placed ? { x: cell.x, y: cell.y } : {}),
  };
}

describe("se déplacer dans sa zone : le prix et la durée", () => {
  it("se déplacer demande le palier 6", () => {
    const state = atTier6();
    const cell = freeCellAround(state, 12);
    // Le palier 6 s’ouvre à date fixe au troisième jour : ce joueur vit donc au deuxième.
    const early = { ...state, tier: 5, seasonStart: state.now - DAY_MS - HOUR };
    expect(refusal(early, { type: "moveCell", ...cell }, state.now)).toBe("locked");
  });

  it("le prix suit la distance et la zone ; traverser la zone dure les heures prévues", () => {
    for (let zone = 0; zone < BALANCE.ocean.zones.length; zone += 1) {
      const state = atTier6(20, zone);
      const home = playerCell(state);
      const outer = BALANCE.ocean.zones[zone]?.outer ?? 0;
      const across = { x: home.x + 2 * outer, y: home.y };
      const offer = moveOffer(state, across);
      const price = MOVE.perCell[zone];
      expect(offer.distance).toBe(2 * outer);
      expect(offer.cost.sugar).toBe(2 * outer * (price?.sugar ?? 0) * MICRO);
      expect(offer.cost.bricks).toBe(2 * outer * (price?.bricks ?? 0) * MICRO);
      expect(offer.durationMs).toBe(MOVE.crossHours * HOUR);
    }
    const state = atTier6();
    const near = moveOffer(state, freeCellAround(state, 10));
    const far = moveOffer(state, freeCellAround(state, 20));
    expect(far.cost.sugar).toBeGreaterThan(near.cost.sugar);
    expect(far.durationMs).toBeGreaterThan(near.durationMs);
    expect(near.arrivesAt).toBe(state.now + near.durationMs);
  });
});

describe("se déplacer dans sa zone : le trajet", () => {
  it("payé au départ ; la cellule reste à sa case jusqu'à l'arrivée, puis s'y installe", () => {
    const state = atTier6();
    const home = playerCell(state);
    const cell = freeCellAround(state, 15);
    const offer = moveOffer(state, cell);
    const going = moved(state, cell);
    expect(going.resources.sugar).toBe(state.resources.sugar - offer.cost.sugar);
    expect(going.resources.bricks).toBe(state.resources.bricks - offer.cost.bricks);
    expect(going.move).toEqual({
      x: cell.x,
      y: cell.y,
      startsAt: state.now,
      arrivesAt: state.now + offer.durationMs,
    });
    // Pendant le trajet : toujours à sa case, et les autres la voient là.
    const halfway = advance(going, state.now + Math.floor(offer.durationMs / 2)).state;
    expect(playerCell(halfway)).toEqual(home);
    expect(humanCard(halfway).x).toBeUndefined();
    // À l'arrivée : installée à la case visée, visible des autres.
    const there = advance(going, state.now + offer.durationMs);
    expect(there.state.move).toBeNull();
    expect(there.state.place).toEqual(cell);
    expect(playerCell(there.state)).toEqual(cell);
    expect(there.events).toContainEqual({
      type: "cellMoved",
      at: state.now + offer.durationMs,
      x: cell.x,
      y: cell.y,
    });
    expect(humanCard(there.state)).toMatchObject({ x: cell.x, y: cell.y });
  });

  it("avancer en une fois ou pas à pas donne la même arrivée", () => {
    const state = atTier6();
    const going = moved(state, freeCellAround(state, 25));
    const end = going.move?.arrivesAt ?? 0;
    const once = advance(going, end + HOUR).state;
    let stepwise = going;
    for (let at = going.now; at < end + HOUR; at += 7 * 60_000) {
      stepwise = advance(stepwise, at).state;
    }
    stepwise = advance(stepwise, end + HOUR).state;
    expect(stepwise.place).toEqual(once.place);
    expect(stepwise.resources).toEqual(once.resources);
  });

  it("pendant le trajet, aucune cellule ne sort, on ne remonte pas, on ne repart pas", () => {
    const state = atTier6(7);
    const going = moved(state, freeCellAround(state, 30));
    expect(refusal(going, { type: "moveCell", ...freeCellAround(state, 12) }, going.now)).toBe(
      "moving",
    );
    expect(refusal(going, { type: "gather", deposit: "d:0:0:1" }, going.now)).toBe("moving");
    expect(refusal(going, { type: "migrate" }, going.now)).toBe("moving");
    expect(
      refusal(going, { type: "sendRaid", rival: "o:1", party: partyOf({ hunter: 1 }) }, going.now),
    ).toBe("moving");
  });

  it("arrivée sur une case prise entre-temps : la case libre la plus proche", () => {
    const state = atTier6();
    const cell = freeCellAround(state, 15);
    const going = moved(state, cell);
    // Un autre humain s'installe juste sur la case visée pendant le trajet.
    const crowded = withCrowd(going, { cards: [human(9, cell)] });
    const end = going.move?.arrivesAt ?? 0;
    const there = advance(crowded, end).state;
    const landed = there.place;
    if (landed === null) throw new Error("pas installée");
    expect(landed).not.toEqual(cell);
    expect(cellDistance(landed, cell)).toBeGreaterThanOrEqual(MOVE.clearance);
    expect(cellDistance(landed, cell)).toBeLessThanOrEqual(MOVE.searchCells + 1);
    expect(zoneAt(landed.x, landed.y)).toBe(state.zone);
    // Toujours la même case : aucun tirage.
    expect(advance(crowded, end).state.place).toEqual(landed);
    expect(nearestFree({ ...crowded, move: null }, cell, end)).toEqual(landed);
  });

  it("« Remonter » ramène à la case habituelle de sa place dans la nouvelle zone", () => {
    const state = atTier6(7);
    const there = advance(moved(state, freeCellAround(state, 10)), state.now + DAY_MS).state;
    expect(there.place).not.toBeNull();
    const up = applyOrder(there, { type: "migrate" }, there.now);
    if (!up.ok) throw new Error(up.error);
    expect(up.state.zone).toBe(1);
    expect(up.state.place).toBeNull();
    expect(playerCell(up.state)).toEqual(cellIn(27, 4, 1));
  });
});

describe("se déplacer dans sa zone : les refus", () => {
  it("hors de sa zone, sur une case occupée, ou sur la sienne", () => {
    const state = atTier6();
    const home = playerCell(state);
    expect(refusal(state, { type: "moveCell", x: 0, y: 0 }, state.now)).toBe("otherZone");
    expect(refusal(state, { type: "moveCell", x: 80, y: 0 }, state.now)).toBe("otherZone");
    expect(refusal(state, { type: "moveCell", ...home }, state.now)).toBe("cellTaken");
    const neighbour = seenOrganisms(state, 7).find(
      (organism) => organism.slot !== state.slot && organism.zone === state.zone,
    );
    if (neighbour === undefined) throw new Error("aucun voisin");
    expect(
      refusal(state, { type: "moveCell", x: neighbour.x + 1, y: neighbour.y }, state.now),
    ).toBe(zoneAt(neighbour.x + 1, neighbour.y) === state.zone ? "cellTaken" : "otherZone");
  });

  it("attaqué : une attaque d'un joueur attend son combat, ou celle d'un rival est annoncée", () => {
    const state = atTier6();
    const cell = freeCellAround(state, 12);
    const order: Order = { type: "moveCell", ...cell };
    expect(refusal(state, order, state.now, { underAttack: true })).toBe("underAttack");
    expect(refusal(state, order, state.now, { underAttack: false })).toBeNull();
    const warned = { ...state, shieldUntil: 0, nextRaidAt: state.now + 60_000 };
    expect(refusal(warned, order, state.now)).toBe("underAttack");
  });

  it("des cellules dehors, ou pas de quoi payer", () => {
    const state = atTier6();
    const cell = freeCellAround(state, 12);
    const order: Order = { type: "moveCell", ...cell };
    const away = applyOrder(
      state,
      { type: "sendRaid", rival: oceanRivals(state)[0]?.id ?? "", party: partyOf({ hunter: 2 }) },
      state.now,
    );
    if (!away.ok) throw new Error(away.error);
    expect(refusal(away.state, order, state.now)).toBe("busy");
    const poor = { ...state, resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(refusal(poor, order, state.now)).toBe("insufficient");
  });
});

describe("les autres humains déplacés", () => {
  it("la vitrine d'un humain déplacé le montre à sa case, partout dans l'océan", () => {
    const state = atTier6();
    const id = oceanRivals(state)[0]?.id;
    if (id === undefined) throw new Error("personne");
    const slot = Number(id.slice(2));
    const cell = { x: playerCell(state).x + 9, y: playerCell(state).y };
    const crowded = withCrowd(state, { cards: [human(slot, cell)] });
    const seen = seenOrganisms(crowded, 7).find((organism) => organism.slot === slot);
    expect(seen).toMatchObject({ x: cell.x, y: cell.y });
    // Ses voisins le trouvent là : à attaquer, à espionner, sur la carte.
    const rival = oceanRivals(crowded).find((entry) => entry.id === id);
    expect(rival).toMatchObject({ x: cell.x, y: cell.y, human: true });
    // Sans case dans sa vitrine : à la case de sa place, comme avant.
    const plain = human(slot, cell, false);
    const before = seenOrganisms(withCrowd(state, { cards: [plain] }), 7).find(
      (organism) => organism.slot === slot,
    );
    expect(before).toEqual(seenOrganisms(state, 7).find((organism) => organism.slot === slot));
  });
});

describe("les eaux riches", () => {
  const WATERS = BALANCE.ocean.richWaters;

  it("dans chaque zone, quelques grands secteurs qui ne se chevauchent pas", () => {
    for (let zone = 0; zone < BALANCE.ocean.zones.length; zone += 1) {
      const waters = richWaters(27, zone, 0);
      expect(waters).toHaveLength(WATERS.sectors);
      for (const water of waters) {
        expect(zoneAt(water.x, water.y)).toBe(zone);
        expect(water.radius).toBe(richRadius(zone));
        expect(water.radius).toBeGreaterThanOrEqual(8);
        for (const other of waters) {
          if (other === water) continue;
          expect(cellDistance(water, other)).toBeGreaterThanOrEqual(2 * water.radius - 1);
        }
      }
      // Les mêmes pour tout le monde ; d'autres la semaine suivante.
      expect(richWaters(27, zone, 0)).toEqual(waters);
      expect(richWaters(27, zone, 1)).not.toEqual(waters);
    }
  });

  it("ils changent chaque semaine de la saison", () => {
    expect(richWeek(SEASON, SEASON)).toBe(0);
    expect(richWeek(SEASON, SEASON + WATERS.days * DAY_MS - 1)).toBe(0);
    expect(richWeek(SEASON, SEASON + WATERS.days * DAY_MS)).toBe(1);
    expect(richWeek(SEASON, SEASON - HOUR)).toBe(0);
  });

  it("un gisement né dans des eaux riches est plus chargé, et le reste jusqu'à sa fin", () => {
    const at = dayAt(9);
    const deposits = oceanDeposits(27, at, SEASON);
    const rich = deposits.filter((deposit) => deposit.rich === true);
    expect(rich.length).toBeGreaterThan(0);
    expect(rich.length).toBeLessThan(deposits.length / 2);
    for (const deposit of deposits) {
      const inside = inRichWater(27, SEASON, deposit, deposit.startsAt);
      expect(deposit.rich === true).toBe(inside);
      const base = depositLoad(deposit.kind, deposit.zone);
      expect(deposit.load).toBe(inside ? Math.floor((base * WATERS.loadPercent) / 100) : base);
      expect(findDeposit(27, deposit.id, at, SEASON)).toEqual(deposit);
    }
  });

  it("les mémoires de calcul rendent le même résultat que le calcul refait (B-30)", () => {
    // Trois semaines de la zone 2, puis assez d’autres pour que la mémoire se vide.
    const first = [0, 1, 2].map((week) => richWaters(27, 2, week));
    for (let week = 3; week < 140; week += 1) richWaters(27, 2, week);
    expect([0, 1, 2].map((week) => richWaters(27, 2, week))).toEqual(first);
  });
});

describe("la mémoire de calcul des organismes vus (B-30)", () => {
  it("foule A, foule B, puis foule A : chaque fois le résultat du calcul refait", () => {
    const state = atTier6();
    const id = oceanRivals(state)[0]?.id;
    if (id === undefined) throw new Error("personne");
    const slot = Number(id.slice(2));
    const home = playerCell(state);
    const one = withCrowd(state, { cards: [human(slot, { x: home.x + 9, y: home.y })] });
    const two = withCrowd(state, { cards: [human(slot, { x: home.x - 7, y: home.y })] });
    // Le calcul refait à la main : la liste de l’océan, l’humain à sa case.
    const expected = (cell: OceanCell) =>
      oceanOrganisms(27, 7).map((organism) =>
        organism.slot === slot ? { ...organism, x: cell.x, y: cell.y } : organism,
      );
    const a = seenOrganisms(one, 7);
    expect(a).toEqual(expected({ x: home.x + 9, y: home.y }));
    expect(seenOrganisms(two, 7)).toEqual(expected({ x: home.x - 7, y: home.y }));
    expect(seenOrganisms(one, 7)).toEqual(a);
    expect(seenOrganisms(state, 7)).toEqual(oceanOrganisms(27, 7));
  });
});

describe("déménager vers les eaux riches de sa zone", () => {
  it("une case libre par eau qui ne tient pas déjà la cellule, la plus proche d'abord", () => {
    for (const zone of [0, 1, 2]) {
      const state = atTier6(9, zone);
      const home = playerCell(state);
      const spots = richWaterSpots(state);
      const waters = richWaters(state.worldSeed, zone, richWeek(state.seasonStart, state.now));
      expect(spots.length).toBeGreaterThan(0);
      expect(spots.length).toBeLessThanOrEqual(waters.length);
      for (const spot of spots) {
        expect(cellFree(state, spot, state.now)).toBe(true);
        expect(inRichWater(state.worldSeed, state.seasonStart, spot, state.now)).toBe(true);
        // L'ordre du déménagement ne bute pas sur une case prise.
        expect(refusal(state, { type: "moveCell", ...spot }, state.now)).not.toBe("cellTaken");
      }
      const distances = spots.map((spot) => cellDistance(home, spot));
      expect(distances).toEqual([...distances].sort((a, b) => a - b));
    }
  });

  it("déjà dans une eau riche : celle-là n'est plus proposée", () => {
    const state = atTier6(9, 0);
    const [spot] = richWaterSpots(state);
    if (spot === undefined) throw new Error("une eau riche attendue");
    const inside = { ...state, place: spot };
    const left = richWaterSpots(inside);
    expect(left.length).toBe(richWaterSpots(state).length - 1);
  });
});
