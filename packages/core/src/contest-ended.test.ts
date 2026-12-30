import { BALANCE, PLAIN_PORTRAIT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DAY_MS, advance, createPlayer, partyOf, readCrowd, withCrowd } from "./index";
import type { HumanCard, PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const { openings } = BALANCE.contest.calendar;
const [START = 0, SECOND = 0, THIRD = 0] = openings.map((day) => SEASON + (day - 1) * DAY_MS);
const MORE_THAN_ME = 900_000_000_000;

function player(): PlayerState {
  const now = SECOND - 1000;
  const born = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return {
    ...born,
    tier: 7,
    contest: { week: 0, base: 0, wins: [] },
    counters: { ...born.counters, lootTaken: 500_000 },
    troops: partyOf({ toxic: 4000 }),
    shieldUntil: now + 40 * DAY_MS,
    nextRaidAt: now + 40 * DAY_MS,
  };
}

function rival(patch: Partial<HumanCard>): HumanCard {
  return {
    slot: 11,
    name: "Humanus undecimus",
    hue: 120,
    tier: 9,
    zone: 1,
    scores: { power: 1, cell: 1, troops: 0, loot: 0, defense: 0, duel: 0 },
    week: 0,
    contest: 0,
    seenAt: START,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
    portrait: PLAIN_PORTRAIT,
    ...patch,
  };
}

function ranks(card: HumanCard, until: number): readonly number[] {
  const { events } = advance(withCrowd(player(), { cards: [card] }), until);
  return events.flatMap((event) => (event.type === "contestEnded" ? [event.rank] : []));
}

describe("la progression d'un humain dans un concours fini (ADR 0261)", () => {
  const after = SECOND + 1000;
  const later = THIRD + 1000;

  it("ne change pas quand il revient avant le joueur", () => {
    const away = rival({ contest: MORE_THAN_ME, seenAt: SEASON + 1 });
    const back = rival({ week: 1, contest: 3, ended: { 0: MORE_THAN_ME }, seenAt: SEASON + 2 });
    expect(ranks(away, after)).toEqual([2]);
    expect(ranks(back, after)).toEqual([2]);
  });

  it("compte dans chacun des deux concours manqués par un joueur absent six jours", () => {
    const back = { week: 2, contest: 0, seenAt: SEASON + 3 };
    const [first = 0, second = 0] = ranks(rival({ ...back, ended: { 0: 0, 1: 0 } }), later);
    expect(first).toBe(1);
    const ahead = rival({ ...back, ended: { 0: MORE_THAN_ME, 1: MORE_THAN_ME } });
    expect(ranks(ahead, later)).toEqual([2, second + 1]);
    const onlyFirst = rival({ ...back, ended: { 0: MORE_THAN_ME } });
    expect(ranks(onlyFirst, later)).toEqual([2, second]);
  });

  it("deux foules qui ne diffèrent que par un concours fini ne partagent pas leur calcul (B-30)", () => {
    const back = { week: 1, contest: 0, seenAt: SEASON + 4 };
    expect(ranks(rival({ ...back, ended: { 0: 0 } }), after)).toEqual([1]);
    expect(ranks(rival({ ...back, ended: { 0: MORE_THAN_ME } }), after)).toEqual([2]);
  });
});

describe("relire les concours finis d'une vitrine", () => {
  const read = (ended: unknown) => readCrowd([{ ...rival({ week: 2 }), ended }]).cards;

  it("les rend tels quels", () => {
    expect(read({ "0": 500, "1": 30 })).toEqual([rival({ week: 2, ended: { 0: 500, 1: 30 } })]);
  });

  it.each([null, "non", 7, [5], {}, { 0: -1 }, { 0: "5" }, { 0: 1.5 }, { 9: 5 }, { x: 5 }])(
    "abîmés (%j), la vitrine reste sans eux",
    (ended) => {
      expect(read(ended)).toEqual([rival({ week: 2 })]);
    },
  );

  it("garde ce qui se lit, et rien au-delà des concours de la saison", () => {
    expect(read({ 0: 7, 1: -1, 7: 9, 8: 5, x: 1 })).toEqual([
      rival({ week: 2, ended: { 0: 7, 7: 9 } }),
    ]);
  });
});
