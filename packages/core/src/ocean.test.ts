import { BALANCE } from "@o27/data";
import type { Order, ResourceId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  ZONE_COUNT,
  advance,
  applyOrder,
  cellDistance,
  capacity,
  cellIn,
  createPlayer,
  depositLeft,
  depositLoad,
  depthAt,
  deserializeState,
  findDeposit,
  gatherOffer,
  higherRivals,
  migrateArrival,
  migrateBlocked,
  migrateOffer,
  nearRivals,
  oceanDeposits,
  oceanOrganisms,
  oceanRadius,
  oceanRivals,
  organismZone,
  playerCell,
  raidOffer,
  reachableDeposits,
  zoneFacts,
  rankOf,
  reachableRivals,
  ringCells,
  rivalName,
  rivalStats,
  serializeState,
  zoneAt,
  zoneInner,
  zoneOpenDay,
  partyOf,
  playerDeposit,
  playerDeposits,
} from "./index";
import type { Deposit, OrderErrorCode, PlayerState } from "./index";
import { worthFirst } from "./expeditions";
import { firstSortie } from "./sorties";
import { withSingleSorties } from "./save-former.fixture";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const OCEAN = BALANCE.ocean;
const ORGANISMS = BALANCE.world.organisms;
const WORLD = { worldSeed: 27, slot: 4 };

/** Un instant du jour de saison demandé (1 = premier jour). */
function dayAt(day: number): number {
  return SEASON + (day - 1) * DAY_MS + HOUR;
}

/** Un joueur du palier 6, riche, que personne ne vient déranger pendant le test. */
function atTier6(day: number, zone = 0): PlayerState {
  const now = dayAt(day);
  const base = createPlayer(7, SEASON, now, WORLD);
  return advance(
    {
      ...base,
      tier: 6,
      zone,
      counters: {
        ...base.counters,
        harvests: 10,
        organellesBuilt: 4,
        mutationsChosen: 1,
        mapHarvests: 5,
        huntsWon: 1,
        rivalFights: 1,
      },
      mutations: ["thrift"],
      organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3, receptor: 3 },
      spies: 6,
      resources: { sugar: 100 * MICRO, bricks: 100 * MICRO, proteins: 10 * MICRO },
      troops: partyOf({ hunter: 6, armored: 0, swift: 0 }),
      shieldUntil: now + 20 * DAY_MS,
      nextRaidAt: now + 25 * DAY_MS,
    },
    now,
  ).state;
}

/** Le même joueur un palier plus bas. */
function atTier5(state: PlayerState): PlayerState {
  // Le palier 6 s'ouvre à date fixe au troisième jour : ce joueur vit donc au deuxième.
  return { ...state, tier: 5, seasonStart: state.now - DAY_MS - HOUR };
}

function ok(state: PlayerState, order: Order, now: number): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

function refusal(state: PlayerState, order: Order, now: number): OrderErrorCode | null {
  const result = applyOrder(state, order, now);
  return result.ok ? null : result.error;
}

/** Le gisement le plus proche du joueur dans la zone demandée, encore bien garni. */
function nearestDeposit(state: PlayerState, zone: number): Deposit {
  const home = playerCell(state);
  const found = oceanDeposits(state.worldSeed, state.now, state.seasonStart)
    .filter((deposit) => deposit.zone === zone && deposit.endsAt - state.now > HOUR)
    .sort((one, other) => cellDistance(home, one) - cellDistance(home, other))[0];
  if (found === undefined) throw new Error("gisement attendu");
  return found;
}

describe("la forme de l'océan", () => {
  it("la terre ferme est au centre, les abysses au bord, la roche au-delà", () => {
    expect(zoneAt(0, 0)).toBe(ZONE_COUNT);
    expect(zoneAt(oceanRadius(), 0)).toBe(0);
    expect(zoneAt(oceanRadius() + 1, 0)).toBe(-1);
    expect(zoneAt(OCEAN.landRadius + 1, 0)).toBe(ZONE_COUNT - 1);
    for (let zone = 0; zone < ZONE_COUNT; zone++) {
      expect(zoneAt(0, zoneInner(zone) + 1)).toBe(zone);
    }
  });

  it("on remonte en allant vers le centre : la profondeur ne fait que diminuer", () => {
    expect(depthAt(oceanRadius(), 0)).toBe(OCEAN.zones[0]?.depth);
    expect(depthAt(0, 0)).toBe(0);
    let previous = Number.POSITIVE_INFINITY;
    for (let x = oceanRadius(); x >= 0; x--) {
      const depth = depthAt(x, 0);
      expect(depth).toBeLessThanOrEqual(previous);
      previous = depth;
    }
  });

  it("les zones s'ouvrent l'une après l'autre au fil de la saison", () => {
    expect(zoneOpenDay(0)).toBe(1);
    for (let zone = 1; zone < ZONE_COUNT; zone++) {
      expect(zoneOpenDay(zone)).toBeGreaterThan(zoneOpenDay(zone - 1));
      expect(zoneOpenDay(zone)).toBeLessThan(27);
    }
    expect(OCEAN.migrate).toHaveLength(ZONE_COUNT - 1);
  });
});

describe("les places des organismes", () => {
  it("chaque zone a assez de places, toutes dans la zone, jamais collées", () => {
    for (let zone = 0; zone < ZONE_COUNT; zone++) {
      const cells = ringCells(27, zone);
      expect(cells.length).toBeGreaterThanOrEqual(OCEAN.zones[zone]?.entrants ?? 0);
      const seen = new Set<string>();
      for (const cell of cells) {
        expect(zoneAt(cell.x, cell.y)).toBe(zone);
        // Aucune autre place dans la case ni dans les huit cases autour.
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            expect(seen.has(`${String(cell.x + dx)}:${String(cell.y + dy)}`)).toBe(false);
          }
        }
      }
      for (const cell of cells) seen.add(`${String(cell.x)}:${String(cell.y)}`);
      expect(seen.size).toBe(cells.length);
    }
  });

  it("chaque place a son rang, et le premier jour tout le monde est dans les abysses", () => {
    const ranks = new Set<number>();
    for (let slot = 0; slot < ORGANISMS; slot++) ranks.add(rankOf(27, slot));
    expect(ranks.size).toBe(ORGANISMS);
    const first = oceanOrganisms(27, 1);
    expect(first).toHaveLength(ORGANISMS);
    expect(first.every((organism) => organism.zone === 0)).toBe(true);
    expect(
      new Set(first.map((organism) => `${String(organism.x)}:${String(organism.y)}`)).size,
    ).toBe(ORGANISMS);
  });

  it("les organismes remontent avec la saison, jamais avant l'ouverture, et pas tous", () => {
    for (let rank = 0; rank < ORGANISMS; rank += 13) {
      let previous = 0;
      for (let day = 1; day <= 27; day++) {
        const zone = organismZone(rank, day);
        expect(zone).toBeGreaterThanOrEqual(previous);
        expect(day).toBeGreaterThan(zone === 0 ? 0 : zoneOpenDay(zone));
        previous = zone;
      }
    }
    const last = oceanOrganisms(27, 27);
    const top = last.filter((organism) => organism.zone === ZONE_COUNT - 1);
    expect(top).toHaveLength(OCEAN.zones[ZONE_COUNT - 1]?.entrants ?? 0);
    expect(
      new Set(last.map((organism) => `${String(organism.x)}:${String(organism.y)}`)).size,
    ).toBe(ORGANISMS);
  });
});

describe("les gisements communs", () => {
  const at = dayAt(3);

  it("ils sont les mêmes pour tous, dans l'eau, et plus riches près de la surface", () => {
    const deposits = oceanDeposits(27, at, SEASON);
    expect(deposits.length).toBeGreaterThan(150);
    expect(oceanDeposits(27, at, SEASON)).toBe(deposits);
    for (const deposit of deposits) {
      expect(zoneAt(deposit.x, deposit.y)).toBe(deposit.zone);
      const load = depositLoad(deposit.kind, deposit.zone);
      const rich = deposit.rich === true ? OCEAN.richWaters.loadPercent : 100;
      expect(deposit.load).toBe(Math.floor((load * rich) / 100));
      expect(deposit.total).toBe(OCEAN.deposit.loads * deposit.load);
      expect(findDeposit(27, deposit.id, at, SEASON)).toEqual(deposit);
    }
    for (let zone = 1; zone < ZONE_COUNT; zone++) {
      expect(depositLoad("debris", zone)).toBeGreaterThan(depositLoad("debris", zone - 1));
    }
    expect(new Set(deposits.map((deposit) => deposit.kind)).size).toBe(3);
  });

  it("un gisement se vide avec le temps, jusqu'à disparaître", () => {
    for (const deposit of oceanDeposits(27, at, SEASON).slice(0, 40)) {
      const now = depositLeft(deposit, {}, at);
      const later = depositLeft(deposit, {}, Math.min(deposit.endsAt, at + HOUR));
      expect(now).toBeGreaterThan(0);
      expect(now).toBeLessThanOrEqual(deposit.total);
      expect(later).toBeLessThan(now);
      expect(depositLeft(deposit, {}, deposit.endsAt)).toBe(0);
      expect(depositLeft(deposit, { [deposit.id]: deposit.total }, at)).toBe(0);
      expect(findDeposit(27, deposit.id, deposit.endsAt, SEASON)).toBeNull();
    }
  });

  it("récolter demande le palier 6", () => {
    const state = atTier5(atTier6(3));
    const deposit = nearestDeposit(state, 0);
    expect(refusal(state, { type: "gather", deposit: deposit.id }, state.now)).toBe("locked");
  });

  it("ce que le joueur charge n'est plus dans le gisement, et rentre dans sa réserve", () => {
    const state = atTier6(3);
    const deposit = nearestDeposit(state, 0);
    const offer = gatherOffer(state, deposit, state.now);
    const resource = offer.resource;
    expect(offer.loot).toBe(depositLoad(deposit.kind, 0));
    expect(offer.durationMs).toBeGreaterThanOrEqual(OCEAN.deposit.minSeconds * 1000);

    const sent = ok(state, { type: "gather", deposit: deposit.id }, state.now);
    expect(sent.energy).toBe(state.energy - offer.energy);
    expect(sent.taken[deposit.id]).toBe(offer.loot);
    expect(depositLeft(deposit, sent.taken, state.now)).toBe(
      depositLeft(deposit, {}, state.now) - offer.loot,
    );
    expect(refusal(sent, { type: "gather", deposit: deposit.id }, state.now)).toBe("sameTarget");

    const back = advance(sent, state.now + offer.durationMs);
    expect(firstSortie(back.state, "expedition")).toBeNull();
    expect(back.state.resources[resource]).toBeGreaterThanOrEqual(
      state.resources[resource] + offer.loot,
    );
    expect(back.state.counters.mapHarvests).toBe(state.counters.mapHarvests + 1);
    // Le gisement ne « se repose » pas : on peut y retourner tant qu'il en reste.
    expect(back.state.placeReadyAt[deposit.id]).toBeUndefined();
    ok(back.state, { type: "gather", deposit: deposit.id }, back.state.now);
  });

  it("rappeler une récolte rend au gisement ce qu'elle avait pris", () => {
    const state = atTier6(3);
    const deposit = nearestDeposit(state, 0);
    const order = { type: "gather", deposit: deposit.id } as const;
    const recall = (sent: PlayerState) => ok(sent, { type: "cancelExpedition" }, sent.now + 1000);
    const left = (from: PlayerState) => depositLeft(deposit, from.taken, state.now);
    const sent = ok(state, order, state.now);
    expect(left(sent)).toBeLessThan(left(state));
    const recalled = recall(sent);
    expect(left(recalled)).toBe(left(state));
    expect(recalled.taken).toEqual({});
    const before = { ...state, taken: { [deposit.id]: 5 * MICRO } };
    expect(recall(ok(before, order, state.now)).taken).toEqual(before.taken);
  });

  it("un gisement vidé, disparu ou trop haut est refusé", () => {
    const state = atTier6(3);
    const deposit = nearestDeposit(state, 0);
    const emptied = { ...state, taken: { [deposit.id]: deposit.total } };
    expect(refusal(emptied, { type: "gather", deposit: deposit.id }, state.now)).toBe("depleted");
    expect(refusal(state, { type: "gather", deposit: "d:0:0:1" }, state.now)).toBe("unknownPlace");
    const above = nearestDeposit(state, 1);
    expect(refusal(state, { type: "gather", deposit: above.id }, state.now)).toBe("zoneClosed");
    ok({ ...state, zone: 1 }, { type: "gather", deposit: above.id }, state.now);
    // La liste que montre la carte suit la même règle que l'ordre (F-01).
    const shown = reachableDeposits(state).map((found) => found.id);
    expect(shown).toContain(deposit.id);
    expect(shown).not.toContain(above.id);
    expect(reachableDeposits(emptied).map((found) => found.id)).not.toContain(deposit.id);
    expect(reachableDeposits({ ...state, zone: 1 }).map((found) => found.id)).toContain(above.id);
  });

  it("les gisements disparus sont oubliés à la récolte suivante", () => {
    const state = { ...atTier6(3), taken: { "d:0:0:1": 5 * MICRO } };
    const deposit = nearestDeposit(state, 0);
    const sent = ok(state, { type: "gather", deposit: deposit.id }, state.now);
    expect(Object.keys(sent.taken)).toEqual([deposit.id]);
  });
});

describe("remonter", () => {
  const rich = { sugar: 650 * MICRO, bricks: 650 * MICRO, proteins: 400 * MICRO };

  it("une zone fermée ne s'ouvre qu'à son jour", () => {
    const early = { ...atTier6(3), resources: rich };
    expect(migrateOffer(early, early.now)?.open).toBe(false);
    expect(refusal(early, { type: "migrate" }, early.now)).toBe("zoneClosed");
  });

  it("remonter coûte, déplace la cellule et ouvre de nouveaux voisins", () => {
    const state = { ...atTier6(zoneOpenDay(1)), resources: rich };
    const offer = migrateOffer(state, state.now);
    if (offer === null) throw new Error("offre attendue");
    expect(offer.zone).toBe(1);
    const moved = ok(state, { type: "migrate" }, state.now);
    expect(moved.zone).toBe(1);
    expect(moved.resources.sugar).toBe(rich.sugar - offer.cost.sugar);
    expect(moved.resources.bricks).toBe(rich.bricks - offer.cost.bricks);
    expect(moved.resources.proteins).toBe(rich.proteins - offer.cost.proteins);
    const home = playerCell(moved);
    expect(zoneAt(home.x, home.y)).toBe(1);
    expect(home).toEqual(cellIn(moved.worldSeed, moved.slot, 1));
    // L'écran sait où centrer la carte : la case habituelle, même depuis une case propre.
    expect(migrateArrival(state)).toEqual(home);
    expect(migrateArrival({ ...state, place: { x: 1, y: 1 } })).toEqual(home);
    expect(migrateArrival({ ...state, zone: ZONE_COUNT - 1 })).toBeNull();
    expect(depthAt(home.x, home.y)).toBeLessThan(depthAt(playerCell(state).x, playerCell(state).y));
  });

  it("on ne remonte ni sans ressources, ni avec des cellules dehors, ni plus haut que la surface", () => {
    const poor = atTier6(zoneOpenDay(1));
    expect(refusal(poor, { type: "migrate" }, poor.now)).toBe("insufficient");
    const state = { ...poor, resources: rich };
    const deposit = nearestDeposit(state, 0);
    const busy = ok(state, { type: "gather", deposit: deposit.id }, state.now);
    expect(refusal(busy, { type: "migrate" }, state.now)).toBe("busy");
    const top = { ...atTier6(26, ZONE_COUNT - 1), resources: rich };
    expect(migrateOffer(top, top.now)).toBeNull();
    expect(refusal(top, { type: "migrate" }, top.now)).toBe("surface");
  });

  it("l'écran connaît le refus avant l'ordre : le même que celui du moteur", () => {
    const early = { ...atTier6(3), resources: rich };
    const poor = atTier6(zoneOpenDay(1));
    const state = { ...poor, resources: rich };
    const busy = ok(state, { type: "gather", deposit: nearestDeposit(state, 0).id }, state.now);
    const top = { ...atTier6(26, ZONE_COUNT - 1), resources: rich };
    const cell = { x: playerCell(state).x + 1, y: playerCell(state).y };
    const moving = {
      ...state,
      move: { ...cell, startsAt: state.now, arrivesAt: state.now + 60_000 },
    };
    for (const each of [early, poor, busy, top, moving]) {
      expect(migrateBlocked(each)).toBe(refusal(each, { type: "migrate" }, each.now));
    }
    expect(migrateBlocked(state)).toBeNull();
  });

  it("avant le palier 6, on ne remonte pas", () => {
    const state = atTier5({ ...atTier6(zoneOpenDay(1)), resources: rich });
    expect(refusal(state, { type: "migrate" }, state.now)).toBe("locked");
  });
});

describe("les rivaux de l'océan", () => {
  it("au palier 6, on atteint tous les organismes de sa zone et des zones plus profondes", () => {
    const state = atTier6(zoneOpenDay(1) + 3);
    const seen = oceanRivals(state);
    expect(reachableRivals(state)).toBe(seen);
    expect(seen.every((rival) => rival.zone === 0)).toBe(true);
    expect(seen.some((rival) => rival.id === `o:${String(state.slot)}`)).toBe(false);
    expect(new Set(seen.map((rival) => rival.id)).size).toBe(seen.length);
    seen.forEach((rival, index) => {
      expect(rival.steps).toBeGreaterThanOrEqual(seen[index - 1]?.steps ?? 1);
      expect(rivalName(state, rival.id)).toBe(rival.name);
    });
    expect(nearRivals(state)).toEqual(seen.slice(0, BALANCE.rivals.count));

    const higher = oceanRivals({ ...state, zone: 1 });
    expect(higher.some((rival) => rival.zone === 1)).toBe(true);
    expect(higher.every((rival) => rival.zone <= 1)).toBe(true);
  });

  it("plus haut, on ne se voit jamais soi-même", () => {
    const state = atTier6(zoneOpenDay(1) + 6);
    const own = `o:${String(state.slot)}`;
    expect(organismZone(rankOf(state.worldSeed, state.slot), zoneOpenDay(1) + 6)).toBeGreaterThan(
      0,
    );
    const higher = higherRivals(state);
    expect(higher.length).toBeGreaterThan(0);
    expect(higher.every((rival) => rival.zone > state.zone)).toBe(true);
    expect(higher.map(({ id }) => id)).not.toContain(own);
    const reached = new Set(oceanRivals(state).map(({ id }) => id));
    expect(higher.some(({ id }) => reached.has(id))).toBe(false);
  });

  it("plus loin, c'est plus long ; plus haut, c'est plus riche et mieux gardé", () => {
    const state = atTier6(zoneOpenDay(1) + 3, 1);
    const seen = oceanRivals(state);
    const near = seen[0];
    const far = seen[seen.length - 1];
    if (near === undefined || far === undefined) throw new Error("rivaux attendus");
    expect(raidOffer(state, far, state.now).durationMs).toBeGreaterThan(
      raidOffer(state, near, state.now).durationMs,
    );
    expect(raidOffer(state, near, state.now).durationMs).toBe(
      (BALANCE.rivals.raid.stepSeconds * near.steps + BALANCE.hunt.strikeWindowSeconds) * 1000,
    );
    const deep = rivalStats({ ...near, temper: 100, zone: 0 }, 9);
    const high = rivalStats({ ...near, temper: 100, zone: 1 }, 9);
    expect(high.sugar).toBeGreaterThan(deep.sugar);
    expect(high.guard).toBeGreaterThan(deep.guard);
  });

  it("on peut espionner et attaquer un organisme de l'océan ; avant le palier 6, non", () => {
    const state = atTier6(3);
    const target = oceanRivals(state)[0];
    if (target === undefined) throw new Error("rival attendu");
    const party = partyOf({ hunter: 6, armored: 0, swift: 0 });
    const before = atTier5(state);
    expect(refusal(before, { type: "spyRival", rival: target.id }, state.now)).toBe("unknownRival");
    ok(state, { type: "spyRival", rival: target.id }, state.now);
    const sent = ok(state, { type: "sendRaid", rival: target.id, party }, state.now);
    expect(firstSortie(sent, "raid")?.rival).toBe(target.id);
    const back = advance(sent, firstSortie(sent, "raid")?.returnsAt ?? 0).state;
    expect(firstSortie(back, "raid")).toBeNull();
    expect(back.counters.rivalFights).toBe(state.counters.rivalFights + 1);
  });
});

describe("la sauvegarde", () => {
  it("la zone et les gisements entamés survivent à une sauvegarde", () => {
    const state = { ...atTier6(8, 1) };
    const deposit = nearestDeposit(state, 1);
    const sent = ok(state, { type: "gather", deposit: deposit.id }, state.now);
    const back = deserializeState(serializeState(sent));
    expect(back).toEqual(sent);
    expect(serializeState(back)).toBe(serializeState(sent));
  });

  it("une sauvegarde d'avant l'océan place le joueur dans les abysses", () => {
    const state = atTier6(3);
    const old = JSON.parse(serializeState(state)) as Record<string, unknown>;
    old.version = 5;
    delete old.zone;
    delete old.taken;
    const back = deserializeState(JSON.stringify(withSingleSorties(old)));
    expect(back.version).toBe(37);
    expect(back.zone).toBe(0);
    expect(back.taken).toEqual({});
  });
});

describe("la récolte auto plus futée (QV-13)", () => {
  it("un gisement presque vide passe après un gisement garni", () => {
    const state = atTier6(3);
    const home = playerCell(state);
    const [first, second] = oceanDeposits(state.worldSeed, state.now, state.seasonStart)
      .filter((deposit) => deposit.zone === 0 && deposit.endsAt - state.now > HOUR)
      .sort((one, other) => cellDistance(home, one) - cellDistance(home, other));
    if (first === undefined || second === undefined) throw new Error("deux gisements attendus");
    expect(worthFirst(state, [first, second])).toEqual([first, second]);
    // Le premier n'a plus qu'un dixième de chargement : il passe en second.
    const left = depositLeft(first, {}, state.now);
    const drained = { ...state, taken: { [first.id]: left - Math.floor(first.load / 10) } };
    expect(worthFirst(drained, [first, second])).toEqual([second, first]);
  });

  it("la récolte auto repart vers le gisement garni, pas vers celui qu'elle vient de presque vider", () => {
    const state = atTier6(3);
    const deposit = nearestDeposit(state, 0);
    const sent = ok(
      { ...state, autoHarvest: true },
      { type: "gather", deposit: deposit.id },
      state.now,
    );
    const trip = firstSortie(sent, "expedition");
    if (trip === null) throw new Error("expédition attendue");
    const left = depositLeft(deposit, sent.taken, state.now);
    const almost = {
      ...sent.taken,
      [deposit.id]: (sent.taken[deposit.id] ?? 0) + left - Math.floor(deposit.load / 10),
    };
    const back = advance({ ...sent, taken: almost }, trip.returnsAt).state;
    expect(firstSortie(back, "expedition")?.place).not.toBe(deposit.id);
    // Garni, il aurait été repris.
    const again = advance(sent, trip.returnsAt).state;
    expect(firstSortie(again, "expedition")?.place).toBe(deposit.id);
  });

  it("dans l'océan aussi, elle repart vers la ressource qui manque le plus (ADR 0099)", () => {
    const state = atTier6(3);
    const deposit = nearestDeposit(state, 0);
    const sent = ok(
      { ...state, autoHarvest: true },
      { type: "gather", deposit: deposit.id },
      state.now,
    );
    const trip = firstSortie(sent, "expedition");
    if (trip === null) throw new Error("expédition attendue");
    const here = gatherOffer(state, deposit, state.now).resource;
    // La ressource du gisement repris est presque pleine, les autres sont vides.
    const resources = {
      sugar: 0,
      bricks: 0,
      proteins: 0,
      [here]: Math.floor(capacity(state, here) * 0.9),
    };
    const back = advance({ ...sent, resources }, trip.returnsAt).state;
    const next = firstSortie(back, "expedition");
    if (next === null) throw new Error("nouvelle expédition attendue");
    expect(next.place).not.toBe(deposit.id);
    const target = playerDeposit(back, next.place, trip.returnsAt);
    if (target === null) throw new Error("gisement attendu");
    expect(gatherOffer(back, target, trip.returnsAt).resource).not.toBe(here);
  });

  it("dans l'océan, un gisement garni passe avant le besoin le plus fort (QV-13, ADR 0099)", () => {
    const state = atTier6(3);
    const deposit = nearestDeposit(state, 0);
    const sent = ok(
      { ...state, autoHarvest: true },
      { type: "gather", deposit: deposit.id },
      state.now,
    );
    const trip = firstSortie(sent, "expedition");
    if (trip === null) throw new Error("expédition attendue");
    const at = trip.returnsAt;
    const home = playerCell(sent);
    const near = playerDeposits(sent, at)
      .filter((one) => one.zone <= sent.zone && one.id !== deposit.id)
      .sort((one, other) => cellDistance(home, one) - cellDistance(home, other))
      .slice(0, 6);
    const choices = [deposit, ...near];
    const resourceOf = (one: Deposit) => gatherOffer(sent, one, at).resource;
    const want = choices
      .map(resourceOf)
      .find((resource) => choices.some((one) => resourceOf(one) !== resource));
    if (want === undefined) throw new Error("deux ressources attendues parmi les gisements");
    // La ressource voulue est vide, les autres à moitié pleines.
    const half = (resource: ResourceId) => Math.floor(capacity(sent, resource) / 2);
    const resources = { sugar: half("sugar"), bricks: half("bricks"), proteins: half("proteins") };
    resources[want] = 0;
    // Sans autre changement, le besoin l'emporte : elle part vers la ressource voulue.
    const needed = firstSortie(advance({ ...sent, resources }, at).state, "expedition");
    if (needed === null) throw new Error("nouvelle expédition attendue");
    const neededTarget = playerDeposit(sent, needed.place, at);
    if (neededTarget === null) throw new Error("gisement attendu");
    expect(resourceOf(neededTarget)).toBe(want);
    // Les gisements de la ressource voulue presque vides : elle part vers un garni d'une autre.
    const taken = { ...sent.taken };
    for (const one of choices.filter((entry) => resourceOf(entry) === want)) {
      taken[one.id] =
        (taken[one.id] ?? 0) + depositLeft(one, sent.taken, at) - Math.floor(one.load / 10);
    }
    const next = firstSortie(advance({ ...sent, resources, taken }, at).state, "expedition");
    if (next === null) throw new Error("nouvelle expédition attendue");
    const target = playerDeposit(sent, next.place, at);
    if (target === null) throw new Error("gisement attendu");
    expect(resourceOf(target)).not.toBe(want);
  });
});

describe("ce qu'une zone fait aux gisements et aux gardes", () => {
  it("lit la zone des données, et refuse une zone qui n'existe pas", () => {
    BALANCE.ocean.zones.forEach((zone, index) => {
      expect(zoneFacts(index)).toEqual({
        richPercent: zone.richPercent,
        guardPercent: zone.guardPercent,
      });
    });
    expect(() => zoneFacts(BALANCE.ocean.zones.length)).toThrow(RangeError);
  });
});
