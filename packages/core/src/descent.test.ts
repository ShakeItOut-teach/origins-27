import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  attackWarning,
  cellDistance,
  cellIn,
  contestProgress,
  deserializeState,
  descentArrival,
  descentBlocked,
  descentOffer,
  leavesChosenCell,
  leviathanThreat,
  migrateBlocked,
  migrateOffer,
  nearestFree,
  onLand,
  playerCell,
  partyOf,
  playerScore,
  reachableDeposits,
  reachableRivals,
  serializeState,
  zoneAt,
} from "./index";
import type { OrderErrorCode, PlayerState } from "./index";
import { cellTroubles } from "./events";
import { attackImminent } from "./protection";
import type { Escort } from "./types";
import { living, seenBy, slotOfRank } from "./true-cell.fixture";

const HOUR = 3_600_000;
const descendTo = (zone: number): Order => ({ type: "descend", zone });
const down = ({ zone }: PlayerState): Order => descendTo(Math.max(zone - 1, 0));
const PLENTY = 5_000 * MICRO;

function dweller(zone: number, change: Partial<PlayerState> = {}): PlayerState {
  const base = living(slotOfRank(300), zone);
  const resources = { ...base.resources };
  for (const id of RESOURCE_IDS) resources[id] = PLENTY;
  const free = {
    shieldUntil: base.now + 5 * DAY_MS,
    nextRaidAt: base.now + 6 * DAY_MS,
    nightStart: null,
  };
  return advance({ ...base, resources, ...free, ...change }, base.now).state;
}

function done(state: PlayerState, order: Order): PlayerState {
  const result = applyOrder(state, order, state.now);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

function refusal(
  state: PlayerState,
  context?: { readonly underAttack?: boolean },
): OrderErrorCode | null {
  const result = applyOrder(state, down(state), state.now, context);
  return result.ok ? null : result.error;
}

const raidOn =
  (state: PlayerState) =>
  (minutes: number, change: Partial<PlayerState> = {}): PlayerState => ({
    ...state,
    ...change,
    shieldUntil: 0,
    nextRaidAt: state.now + minutes * 60_000,
  });

const eyeOf = (state: PlayerState): Pick<PlayerState, "paths"> => ({
  paths: { ...state.paths, sense: { path: "ocellus", at: state.now } },
});

const anywhere = { zone: 0, place: null };
const nowhere = (state: PlayerState): PlayerState => ({ ...state, ...anywhere });

describe("redescendre d'une zone (ADR 0243)", () => {
  it("d'une zone à la fois, gratuitement, jusqu'aux abysses, et rien d'autre ne change", () => {
    const top = dweller(3);
    let state = top;
    for (const zone of [2, 1, 0]) {
      expect(descentOffer(state)?.zone).toBe(zone);
      const result = applyOrder(state, down(state), state.now);
      if (!result.ok) throw new Error(result.error);
      expect(result.events).toEqual([{ type: "migrated", at: state.now, zone }]);
      expect(result.state.zone).toBe(zone);
      const cell = playerCell(result.state);
      expect(zoneAt(cell.x, cell.y)).toBe(zone);
      state = result.state;
    }
    expect(nowhere(state)).toEqual(nowhere(top));
  });

  it("on arrive à sa case habituelle, ou à la plus proche si elle est prise", () => {
    const state = dweller(2);
    const usual = cellIn(state.worldSeed, state.slot, 1);
    expect(playerCell(done(state, down(state)))).toEqual(usual);
    expect(done(state, down(state)).place).toBeNull();
    const settled: PlayerState = { ...living(slotOfRank(10), 1), place: usual };
    const crowded = seenBy(state, settled);
    const cell = playerCell(done(crowded, down(crowded)));
    expect(cellDistance(cell, usual)).toBe(BALANCE.ocean.move.clearance);
    expect(descentArrival(crowded)).toEqual(cell);
  });

  it("la case perdue ne se dit que si l'on reviendrait ailleurs", () => {
    const state = dweller(2);
    const usual = cellIn(state.worldSeed, state.slot, 2);
    expect(leavesChosenCell(state)).toBe(false);
    expect(leavesChosenCell({ ...state, place: usual })).toBe(false);
    const moved = nearestFree(state, { x: usual.x + 9, y: usual.y }, state.now);
    if (moved === null) throw new Error("case libre attendue");
    expect(leavesChosenCell({ ...state, place: moved })).toBe(true);
    const crowded = seenBy(state, { ...living(slotOfRank(10), 2), place: usual });
    const pushed = done(
      seenBy({ ...crowded, zone: 1 }, { ...living(slotOfRank(10), 2), place: usual }),
      { type: "migrate" },
    );
    expect(pushed.place).not.toBeNull();
    expect(leavesChosenCell(pushed)).toBe(false);
  });

  it("remonter ensuite se paie au prix habituel, annoncé avant de descendre", () => {
    const state = dweller(3);
    const below = done(state, down(state));
    const price = migrateOffer(below, below.now)?.cost;
    expect(descentOffer(state)?.riseCost).toEqual(price);
    const back = done(below, { type: "migrate" });
    expect(back.zone).toBe(3);
    for (const id of RESOURCE_IDS) {
      expect(state.resources[id] - back.resources[id]).toBe(price?.[id]);
    }
    expect(price?.sugar).toBeGreaterThan(0);
  });

  it("une partie redescendue s'enregistre et se relit", () => {
    const below = done(dweller(2), descendTo(1));
    expect(deserializeState(serializeState(below))).toEqual(below);
  });

  it("un Léviathan menace : on peut redescendre, et il ne frappe plus la cellule partie", () => {
    const { worldSeed, seasonStart } = dweller(1);
    const found = Array.from({ length: BALANCE.world.organisms }, (_, slot) => {
      const beast = cellTroubles(worldSeed, cellIn(worldSeed, slot, 1), seasonStart).find(
        (event) => event.kind === "leviathan",
      );
      return beast === undefined ? null : { slot, at: beast.startsAt + HOUR };
    }).find((one) => one !== null);
    if (found === undefined) throw new Error("Léviathan attendu");
    const { slot, at } = found;
    const calm = { now: at, shieldUntil: 0, nextRaidAt: at + 9 * DAY_MS, nightStart: null };
    const threatened: PlayerState = { ...living(slot, 1), ...calm };
    const threat = leviathanThreat(threatened);
    if (threat === null) throw new Error("menace attendue");
    const struck = (state: PlayerState): boolean =>
      advance(state, threat.strikesAt).events.some(({ type }) => type.startsWith("leviathan"));
    expect(struck(threatened)).toBe(true);
    expect(struck(done(threatened, descendTo(0)))).toBe(false);
  });

  it("redescendre ne fait voir aucun rival de plus", () => {
    const state = dweller(3);
    const above = new Set(reachableRivals(state).map(({ id }) => id));
    const below = reachableRivals(done(state, down(state))).map(({ id }) => id);
    expect(below.length).toBeGreaterThan(0);
    expect(below.filter((id) => !above.has(id))).toEqual([]);
  });
});

describe("redescendre est refusé, et le refus dit pourquoi", () => {
  it("dans les abysses, il n'y a rien plus bas", () => {
    expect(refusal(dweller(0))).toBe("deepest");
    expect(descentBlocked(dweller(0), false)).toBe("deepest");
    expect(descentOffer(dweller(0))).toBeNull();
    expect(descentArrival(dweller(0))).toBeNull();
  });

  it("redescendre vers une zone qui n'est plus celle du dessous est refusé, rien ne bouge", () => {
    const state = dweller(2);
    for (const zone of [0, 2]) {
      expect(applyOrder(state, descendTo(zone), state.now)).toMatchObject({
        ok: false,
        error: "otherZone",
      });
    }
    expect(done(state, descendTo(1)).zone).toBe(1);
  });

  it("avant le palier de l'océan, l'ordre est fermé", () => {
    const state = dweller(1);
    const early = { ...state, tier: 5, seasonStart: state.now - DAY_MS - HOUR };
    expect(refusal(early)).toBe("locked");
  });

  it("pendant un petit déplacement", () => {
    const state = dweller(1);
    const move = { x: 3, y: 4, startsAt: state.now - HOUR, arrivesAt: state.now + HOUR };
    expect(refusal({ ...state, move })).toBe("moving");
    expect(descentBlocked({ ...state, move }, false)).toBe("moving");
  });

  it("des cellules dehors, en récolte comme en renfort", () => {
    const state = dweller(2);
    const deposit = reachableDeposits(state)[0];
    if (deposit === undefined) throw new Error("gisement attendu");
    expect(refusal(done(state, { type: "gather", deposit: deposit.id }))).toBe("busy");
    const escort: Escort = {
      attack: "00000000-0000-4000-8000-000000000001",
      slot: 5,
      party: partyOf({ hunter: 1 }),
      startedAt: state.now,
      arrivesAt: state.now + HOUR,
      returnsAt: null,
      held: false,
      losses: partyOf({}),
    };
    expect(refusal({ ...state, escort })).toBe("busy");
  });

  it("une attaque simulée annoncée, même plus tôt grâce à l'Œil", () => {
    const state = dweller(2);
    const raidIn = raidOn(state);
    const eye = eyeOf(state);
    expect(refusal(raidIn(5))).toBe("underAttack");
    expect(refusal(raidIn(25))).toBeNull();
    expect(attackImminent(raidIn(25, eye))).toBe(false);
    expect(attackWarning(raidIn(25, eye))).toBe(state.now + 25 * 60_000);
    expect(refusal(raidIn(25, eye))).toBe("underAttack");
    expect(refusal(raidIn(35, eye))).toBeNull();
  });

  it("une attaque simulée annoncée : on ne remonte pas non plus, dans la même fenêtre", () => {
    const state = dweller(2);
    const raidIn = raidOn(state);
    const rise = (from: PlayerState): OrderErrorCode | null => {
      const result = applyOrder(from, { type: "migrate" }, from.now);
      expect(migrateBlocked(from)).toBe(result.ok ? null : result.error);
      return result.ok ? null : result.error;
    };
    expect(rise(raidIn(5))).toBe("underAttack");
    expect(rise(raidIn(25))).toBeNull();
    expect(rise(raidIn(25, eyeOf(state)))).toBe("underAttack");
    expect(rise(raidIn(35, eyeOf(state)))).toBeNull();
  });

  it("un vrai joueur attaque : le serveur le dit à l'ordre", () => {
    expect(refusal(dweller(2), { underAttack: true })).toBe("underAttack");
    expect(refusal(dweller(2), { underAttack: false })).toBeNull();
  });

  it("la lignée sort des eaux ; une fois sur la terre ferme, on peut redescendre", () => {
    const state = dweller(3);
    const leaving = { ...state, apex: { endsAt: state.now + HOUR, place: 0 } };
    expect(refusal(leaving)).toBe("leavingWater");
    const landed = { ...state, apex: { endsAt: state.now - HOUR, place: 12 } };
    expect(refusal(landed)).toBeNull();
    expect(onLand(done(landed, down(landed)))).toBe(true);
  });
});

describe("la même semaine, redescendre puis remonter ne rapporte rien (ADR 0243)", () => {
  const RISE: Order = { type: "migrate" };

  it("quêtes, coffres, compteurs, énergie, rapports, concours : tout est comme avant, moins le prix", () => {
    const state = dweller(3);
    expect(state.quests).not.toBeNull();
    expect(state.contest).not.toBeNull();
    let back = state;
    for (let turn = 0; turn < 3; turn += 1) back = done(done(back, down(back)), RISE);
    expect({ ...back, resources: state.resources }).toEqual(state);
    expect(contestProgress(back)).toBe(contestProgress(state));
    expect(playerScore(back, "power")).toBe(playerScore(state, "power"));
    for (const id of RESOURCE_IDS) {
      expect(back.resources[id]).toBeLessThanOrEqual(state.resources[id]);
    }
  });

  it("la même semaine de concours, redescendre fait perdre des points de puissance, sans plus", () => {
    const state = dweller(2);
    const lost = playerScore(state, "power") - playerScore(done(state, down(state)), "power");
    expect(lost).toBe(BALANCE.power.perZone);
  });
});
