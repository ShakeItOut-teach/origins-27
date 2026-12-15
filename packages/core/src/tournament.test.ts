// Une rencontre du tournoi des APEX (ADR 0111, décision 7) : deux combats, l'un attaque puis
// l'autre, chacun repartant de son entrée, puis un point pour les troupes restantes. Aucun hasard.
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { PathId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { NO_PATHS, pathOf } from "./paths";
import type { FoePaths } from "./paths";
import { troopStrike } from "./battle";
import { tournamentMeeting } from "./tournament";
import { entry } from "./tournament.fixture";

const someEntry = (slot: number) =>
  fc
    .record({
      hunter: fc.integer({ min: 0, max: 3000 }),
      guardian: fc.integer({ min: 0, max: 500 }),
      toxic: fc.integer({ min: 0, max: 500 }),
      attackPercent: fc.integer({ min: -50, max: 200 }),
      defensePercent: fc.integer({ min: -50, max: 200 }),
      lossesPercent: fc.integer({ min: -60, max: 0 }),
      unit: fc.integer({ min: 0, max: 5000 }),
      landedAt: fc.integer({ min: 0, max: 10 }),
    })
    .map((drawn) =>
      entry(slot, {
        troops: partyOf({ hunter: drawn.hunter, guardian: drawn.guardian, toxic: drawn.toxic }),
        attackPercent: drawn.attackPercent,
        defensePercent: drawn.defensePercent,
        lossesPercent: drawn.lossesPercent,
        apex: { attack: drawn.unit, defense: drawn.unit },
        landedAt: drawn.landedAt,
      }),
    );

describe("une rencontre du tournoi", () => {
  it("rapporte toujours trois points : 3–0 ou 2–1", () => {
    fc.assert(
      fc.property(someEntry(1), someEntry(2), (one, other) => {
        const meeting = tournamentMeeting(one, other);
        expect(meeting.points[0] + meeting.points[1]).toBe(3);
        expect([0, 1, 2, 3]).toContain(meeting.points[0]);
      }),
      { numRuns: 300 },
    );
  });

  it("le troisième point va toujours à un camp, avec sa raison, et compte dans les points", () => {
    fc.assert(
      fc.property(someEntry(1), someEntry(2), (one, other) => {
        const meeting = tournamentMeeting(one, other);
        const [attack, defence] = meeting.combats;
        const combats = (attack.attackerWon ? 1 : 0) + (defence.attackerWon ? 0 : 1);
        expect(meeting.points[0]).toBe(combats + (meeting.third.to === 0 ? 1 : 0));
        const tied = meeting.left[0] === meeting.left[1];
        expect(meeting.third.by === "left").toBe(!tied);
        if (meeting.third.by === "slot") expect(one.landedAt).toBe(other.landedAt);
      }),
    );
  });

  it("A contre B est le miroir de B contre A", () => {
    fc.assert(
      fc.property(someEntry(1), someEntry(2), (one, other) => {
        const there = tournamentMeeting(one, other);
        const back = tournamentMeeting(other, one);
        expect(back.points).toEqual([there.points[1], there.points[0]]);
        expect(back.left).toEqual([there.left[1], there.left[0]]);
        expect(back.combats).toEqual([there.combats[1], there.combats[0]]);
        expect(back.third).toEqual({ to: 1 - there.third.to, by: there.third.by });
      }),
      { numRuns: 300 },
    );
  });

  it("même entrée, même rencontre ; les entrées ne changent pas", () => {
    const one = Object.freeze(entry(1, { troops: partyOf({ hunter: 300, toxic: 40 }) }));
    const other = Object.freeze(entry(2, { troops: partyOf({ guardian: 120 }), wall: 400 }));
    const first = tournamentMeeting(one, other);
    for (let run = 0; run < 5; run++) expect(tournamentMeeting(one, other)).toEqual(first);
    expect(one.troops.hunter).toBe(300);
  });

  it("le plus fort gagne ses deux combats et garde le plus de troupes : 3–0", () => {
    const strong = entry(1, { troops: partyOf({ hunter: 1000 }) });
    const weak = entry(2, { troops: partyOf({ hunter: 100 }) });
    const meeting = tournamentMeeting(strong, weak);
    expect(meeting.points).toEqual([3, 0]);
    expect(meeting.combats[0].attacker).toBe(1);
    expect(meeting.combats[0].attackerWon).toBe(true);
    expect(meeting.combats[1].attacker).toBe(2);
    expect(meeting.combats[1].attackerWon).toBe(false);
  });

  it("à égalité de force et de garde, la garde tient : chacun gagne en défense", () => {
    const one = entry(1, { troops: partyOf({ hunter: 100 }), wall: 0 });
    const other = entry(2, { troops: partyOf({ hunter: 100 }), wall: 0 });
    const meeting = tournamentMeeting(one, other);
    expect(meeting.combats[0].force).toBe(meeting.combats[0].guard);
    expect(meeting.combats.map((combat) => combat.attackerWon)).toEqual([false, false]);
    // Les mêmes troupes de part et d'autre : le troisième point au premier sorti des eaux.
    expect(meeting.left[0]).toBe(meeting.left[1]);
    expect(meeting.points).toEqual([2, 1]);
    // Le gabarit fait sortir la place 1 des eaux avant la place 2.
    expect(meeting.third).toEqual({ to: 0, by: "landedAt" });
  });

  it("troupes restantes égales : le premier sorti des eaux, puis la plus petite place", () => {
    const bare = { troops: partyOf(), wall: 0 };
    const late = entry(1, { ...bare, landedAt: 500 });
    const early = entry(2, { ...bare, landedAt: 100 });
    expect(tournamentMeeting(late, early).points).toEqual([1, 2]);
    expect(tournamentMeeting(late, early).third).toEqual({ to: 1, by: "landedAt" });
    expect(tournamentMeeting(early, late).third).toEqual({ to: 0, by: "landedAt" });
    const twin = entry(9, { ...bare, landedAt: 500 });
    expect(tournamentMeeting(late, twin).points).toEqual([2, 1]);
    expect(tournamentMeeting(late, twin).third).toEqual({ to: 0, by: "slot" });
    expect(tournamentMeeting(twin, late).points).toEqual([1, 2]);
    expect(tournamentMeeting(twin, late).third).toEqual({ to: 1, by: "slot" });
  });

  it("les troupes restantes se comptent en valeur, pas une à une", () => {
    // Face à une armée vide, on perd le minimum des pertes (2 %), en attaque comme en défense.
    const guardians = entry(1, { troops: partyOf({ guardian: 100 }) });
    const empty = entry(2, { troops: partyOf() });
    const each = BALANCE.troops.guardian.power + BALANCE.troops.guardian.defense;
    const kept = 100 - Math.floor((100 * BALANCE.rivals.combat.minLossPercent) / 100);
    expect(tournamentMeeting(guardians, empty).left).toEqual([2 * kept * each, 0]);
    expect(tournamentMeeting(guardians, empty).third).toEqual({ to: 0, by: "left" });
    expect(tournamentMeeting(empty, guardians).third).toEqual({ to: 1, by: "left" });
    // Moins de cellules, mais plus fortes : c'est la valeur qui prend le dernier point.
    const few = entry(3, { troops: partyOf({ guardian: 40 }), wall: 0 });
    const many = entry(4, { troops: partyOf({ hunter: 120 }), wall: 0 });
    const meeting = tournamentMeeting(few, many);
    expect(meeting.left[0]).toBeGreaterThan(meeting.left[1]);
    expect(meeting.points).toEqual([2, 1]);
  });

  it("l'unité APEX, le héros et les bonus comptent dans la force et la garde", () => {
    const base = entry(1, { troops: partyOf({ hunter: 100 }), wall: 0 });
    const plain = tournamentMeeting(base, entry(2)).combats[0];
    const helped = tournamentMeeting(
      { ...base, apex: { attack: 50, defense: 0 }, hero: { attack: 30, defense: 7 } },
      entry(2),
    ).combats[0];
    expect(helped.force).toBe(plain.force + 80);
    const boosted = tournamentMeeting({ ...base, attackPercent: 50 }, entry(2)).combats[0];
    expect(boosted.force).toBe(Math.floor((plain.force * 150) / 100));
    const guarded = tournamentMeeting(entry(2), { ...base, hero: { attack: 0, defense: 7 } });
    expect(guarded.combats[0].guard).toBe(100 * BALANCE.troops.hunter.defense + 7);
  });

  it("les pertes épargnées laissent plus de troupes", () => {
    const one = entry(1, { troops: partyOf({ hunter: 500 }) });
    const tough = { ...one, lossesPercent: -50 };
    const other = entry(2, { troops: partyOf({ hunter: 600 }) });
    expect(tournamentMeeting(tough, other).left[0]).toBeGreaterThan(
      tournamentMeeting(one, other).left[0],
    );
  });
});

describe("une cellule à l'attaque dans le tournoi", () => {
  it("vaut sa puissance, sans bonus de sorte de proie, ou le contre de sa branche", () => {
    expect(troopStrike("hunter", NO_PATHS)).toBe(BALANCE.troops.hunter.power);
    const branch = TROOP_IDS.find((id) => pathOf(id) !== null);
    const path = branch === undefined ? null : pathOf(branch);
    if (branch === undefined || path === null) throw new Error("aucune cellule de branche");
    const fork = BALANCE.paths.branches[path].fork;
    const cycle: readonly PathId[] = BALANCE.paths.forks[fork].cycle;
    const beaten = cycle[(cycle.indexOf(path) + 1) % cycle.length] ?? null;
    const foe: FoePaths = { ...NO_PATHS, [fork]: beaten };
    expect(troopStrike(branch, foe)).toBe(
      Math.ceil((BALANCE.troops[branch].power * BALANCE.paths.counter.strongPercent) / 100),
    );
  });
});
