// La place à l'arrivée sur la terre ferme (BP-04) : elle compte les organismes simulés déjà
// sortis et les humains du monde arrivés avant soi. Deux humains n'ont jamais la même place ;
// au même instant, la plus petite place dans l'océan passe d'abord.
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  advance,
  apexArrivals,
  apexRewardFor,
  applyOrder,
  createPlayer,
  crowdSeen,
  partyOf,
  readCrowd,
  withCrowd,
} from "./index";
import type { ApexLanding, PlayerState } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const RULES = BALANCE.apex;
const ALL_AT_TOP = Object.fromEntries(
  ORGANELLE_IDS.map((id) => [id, RULES.allBuildingsLevel]),
) as Record<OrganelleId, number>;

/** Un humain à sa place `slot`, prêt à sortir des eaux à une heure du jour demandé. */
function human(slot: number, day: number): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + HOUR;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot });
  return advance(
    {
      ...base,
      tier: 9,
      zone: 3,
      counters: {
        ...base.counters,
        harvests: 10,
        organellesBuilt: 4,
        mutationsChosen: 1,
        mapHarvests: 5,
        huntsWon: 1,
      },
      mutations: ["thrift"],
      organelles: ALL_AT_TOP,
      resources: { sugar: 10 ** 12, bricks: 10 ** 12, proteins: 10 ** 12 },
      troops: partyOf({ hunter: 20 }),
      shieldUntil: now + 40 * DAY_MS,
      nextRaidAt: now + 40 * DAY_MS,
    },
    now,
  ).state;
}

/** Il sort des eaux tout de suite. */
function leave(state: PlayerState): PlayerState {
  const sent = applyOrder(state, { type: "leaveWater" }, state.now);
  if (!sent.ok) throw new Error("sortie refusée");
  return sent.state;
}

/** Sa place à l'arrivée, calculée à l'instant `at` avec les sorties connues du serveur. */
function placeAt(state: PlayerState, landings: readonly ApexLanding[], at: number): number {
  return advance(withCrowd(state, { cards: [], landings }), at).state.apex?.place ?? 0;
}

describe("la place à l'arrivée compte aussi les humains arrivés avant soi (BP-04)", () => {
  it("deux humains partis le même matin, au même instant : la plus petite place passe d'abord", () => {
    const one = leave(human(4, 21));
    const two = leave(human(9, 21));
    const endsAt = one.apex?.endsAt ?? 0;
    expect(two.apex?.endsAt).toBe(endsAt);
    const landings = [
      { slot: 9, at: endsAt },
      { slot: 4, at: endsAt },
    ];
    const first = placeAt(one, landings, endsAt);
    const second = placeAt(two, landings, endsAt);
    expect(first).toBe(apexArrivals(one, endsAt) + 1);
    expect(second).toBe(first + 1);
  });

  it("le plus tôt arrivé passe devant, quel que soit l'ordre des visites", () => {
    const early = leave(human(30, 21));
    const late = leave({ ...human(2, 21), now: early.now + HOUR });
    const landings = [
      { slot: 2, at: late.apex?.endsAt ?? 0 },
      { slot: 30, at: early.apex?.endsAt ?? 0 },
    ];
    // Le second revient le premier, un jour plus tard ; le premier ne revient qu'après lui.
    const second = placeAt(late, landings, (late.apex?.endsAt ?? 0) + DAY_MS);
    const first = placeAt(early, landings, (late.apex?.endsAt ?? 0) + 2 * DAY_MS);
    expect(first).toBeLessThan(second);
    expect(second).toBe(first + 1);
  });

  it("ni les humains encore en route, ni le joueur lui-même ne prennent sa place", () => {
    const state = leave(human(4, 21));
    const endsAt = state.apex?.endsAt ?? 0;
    const alone = placeAt(state, [], endsAt);
    const after = [
      { slot: 4, at: endsAt },
      { slot: 8, at: endsAt + 1 },
      { slot: 3, at: endsAt + DAY_MS },
    ];
    expect(placeAt(state, after, endsAt + 2 * DAY_MS)).toBe(alone);
    const before = [...after, { slot: 11, at: endsAt - 1 }, { slot: 12, at: endsAt - DAY_MS }];
    expect(placeAt(state, before, endsAt + 2 * DAY_MS)).toBe(alone + 2);
  });

  it("des humains en grand nombre, aux instants mêlés : jamais deux fois la même place, et dans l'ordre", () => {
    const players = Array.from({ length: 40 }, (_, index) => {
      const slot = (index * 37) % 500;
      const ready = human(slot, 20 + (index % 7));
      // Des départs groupés : plusieurs partent à la même milliseconde.
      return leave({ ...ready, now: ready.now + (index % 3) * HOUR });
    });
    const landings = players.map((state) => ({ slot: state.slot, at: state.apex?.endsAt ?? 0 }));
    const places = players.map((state, index) =>
      placeAt(state, landings, (state.apex?.endsAt ?? 0) + (index % 5) * DAY_MS),
    );
    expect(new Set(places).size).toBe(players.length);
    const order = players
      .map((state, index) => ({
        at: state.apex?.endsAt ?? 0,
        slot: state.slot,
        place: places[index] ?? 0,
      }))
      .sort((one, other) => one.at - other.at || one.slot - other.slot);
    for (let index = 1; index < order.length; index++) {
      expect(order[index]?.place).toBeGreaterThan(order[index - 1]?.place ?? 0);
    }
  });

  it("le coffre suit la place", () => {
    const one = leave(human(4, 18));
    const endsAt = one.apex?.endsAt ?? 0;
    const landings = Array.from({ length: 3 }, (_, index) => ({
      slot: 100 + index,
      at: endsAt - 1,
    }));
    const landed = advance(withCrowd(one, { cards: [], landings }), endsAt).state;
    expect(landed.apex?.place).toBe(4);
    expect(landed.chests.find((entry) => entry.kind === "apex")).toMatchObject({
      level: 4,
      ...apexRewardFor(4),
    });
  });

  it("la foule connue sans ses sorties : l'arrivée attend de les connaître, puis compte à son heure", () => {
    const state = leave(human(4, 21));
    const endsAt = state.apex?.endsAt ?? 0;
    const waiting = advance(withCrowd(state, { cards: [] }), endsAt + DAY_MS);
    expect(waiting.state.apex?.place).toBe(0);
    expect(waiting.events.some((event) => event.type === "apexReached")).toBe(false);
    const known = withCrowd(waiting.state, { cards: [], landings: [{ slot: 9, at: endsAt - 1 }] });
    const landed = advance(known, known.now);
    expect(landed.state.apex?.place).toBe(apexArrivals(state, endsAt) + 2);
    expect(landed.events).toContainEqual(
      expect.objectContaining({
        type: "apexReached",
        at: known.now,
        place: landed.state.apex?.place,
      }),
    );
  });

  it("sans foule du tout (une partie seule) : la place ne compte que les organismes simulés", () => {
    const state = leave(human(4, 21));
    const endsAt = state.apex?.endsAt ?? 0;
    expect(advance(state, endsAt).state.apex?.place).toBe(apexArrivals(state, endsAt) + 1);
  });

  it("les sorties relues du serveur : bornées, une par place, et ce qui n'en a pas la forme est écarté", () => {
    const raw = {
      cards: [],
      landings: [
        { slot: 3, at: 1000 },
        { slot: 3, at: 999 },
        { slot: "4", at: 1000 },
        { slot: 5, at: "1200" },
        { slot: -1, at: 1000 },
        { slot: 6, at: -5 },
        { slot: 7, at: 1.5 },
        null,
        [8, 1000],
      ],
    };
    expect(readCrowd(raw).landings).toEqual([
      { slot: 3, at: 999 },
      { slot: 5, at: 1200 },
    ]);
    expect(readCrowd({ cards: [] }).landings).toBeUndefined();
    expect(readCrowd([]).landings).toBeUndefined();
    const many = Array.from({ length: 2000 }, (_, slot) => ({ slot, at: slot }));
    expect(readCrowd({ cards: [], landings: many }).landings).toHaveLength(BALANCE.world.organisms);
  });

  it("le joueur ne voit pas les humains encore en route : seulement ceux déjà arrivés", () => {
    const state = human(4, 21);
    const landings = [
      { slot: 8, at: state.now - 1 },
      { slot: 9, at: state.now },
      { slot: 10, at: state.now + 1 },
    ];
    const seen = crowdSeen(withCrowd(state, { cards: [], landings }));
    expect(seen.crowd?.landings).toEqual(landings.slice(0, 2));
    expect(crowdSeen(state)).toBe(state);
    const plain = withCrowd(state, { cards: [] });
    expect(crowdSeen(plain)).toBe(plain);
  });
});
