// Les organismes simulés au tournoi des APEX (ADR 0111, décision 9) : ils jouent tant que le monde a
// moins de 50 joueurs humains, et leurs points ne comptent pour aucune alliance.
import { BALANCE, SEASON_DAYS, TOURNAMENT, TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { simulatedLandingAt } from "./apex";
import { pathOf } from "./paths";
import { entry } from "./tournament.fixture";
import { simulatedEntries } from "./tournament-simulated";
import { worldTournament } from "./tournament-world";
import { DAY_MS } from "./types";

const SEED = 27;
const START = 1_800_000_000_000;
const END = START + SEASON_DAYS * DAY_MS;
const BELOW = TOURNAMENT.simulated.belowHumans;

/** Des places tenues par des humains : les premières du monde. */
const held = (count: number) => Array.from({ length: count }, (_, index) => index);

describe("les organismes simulés sortis des eaux", () => {
  it("sont ceux qui ont pris pied avant la fermeture, jamais sur une place tenue", () => {
    const humans = new Set(held(10));
    const simulated = simulatedEntries(SEED, START, humans);
    expect(simulated.length).toBeGreaterThan(0);
    const perDay = BALANCE.apex.simulated.perDay;
    expect(simulated.length).toBeLessThanOrEqual(
      (SEASON_DAYS - BALANCE.apex.simulated.firstDay + 1) * perDay,
    );
    for (const one of simulated) {
      expect(humans.has(one.slot)).toBe(false);
      expect(one.human).toBe(false);
      expect(one.landedAt).toBe(simulatedLandingAt(SEED, START, one.slot));
      expect(one.landedAt).toBeLessThan(END);
      expect(one.hero).toBeNull();
    }
  });

  it("une place tenue par un humain n'a pas d'organisme simulé", () => {
    const all = simulatedEntries(SEED, START, new Set());
    // Douze par jour des jours 25 à 27 : 36 dans un monde sans humain.
    const { firstDay, perDay } = BALANCE.apex.simulated;
    expect(all).toHaveLength((SEASON_DAYS - firstDay + 1) * perDay);
    const first = all[0];
    if (first === undefined) throw new Error("aucun simulé");
    const without = simulatedEntries(SEED, START, new Set([first.slot]));
    expect(without.map((one) => one.slot)).toEqual(all.slice(1).map((one) => one.slot));
  });

  it("chaque organisme simulé y porte le numéro de sa place, pour un site resté ouvert", () => {
    const all = simulatedEntries(SEED, START, new Set());
    expect(all.map((one) => one.name)).toEqual(
      all.map((one) => `Specimen ${String(one.slot + 1)}`),
    );
  });

  it("leur armée vient des courbes : une seule sorte de cellule, sans branche", () => {
    const troop = TOURNAMENT.simulated.troop;
    expect(pathOf(troop)).toBeNull();
    for (const one of simulatedEntries(SEED, START, new Set())) {
      expect(one.troops[troop]).toBeGreaterThan(0);
      const others = Object.entries(one.troops).filter(([id, count]) => id !== troop && count > 0);
      expect(others).toEqual([]);
      expect(one.apex.attack).toBeGreaterThan(0);
    }
  });

  it("ont les cellules filles que les joueurs ont en fin de saison : le plus haut rang", () => {
    const highest = Math.max(...TROOP_IDS.map((id) => BALANCE.troops[id].rank));
    expect(BALANCE.troops[TOURNAMENT.simulated.troop].rank).toBe(highest);
  });

  it("sont les mêmes à chaque appel", () => {
    expect(simulatedEntries(SEED, START, new Set([3]))).toEqual(
      simulatedEntries(SEED, START, new Set([3])),
    );
  });
});

describe("le seuil des 50 humains", () => {
  const apex = entry(BALANCE.world.organisms - 1, { banner: "aby" });

  it(`avec ${String(BELOW - 1)} humains, les simulés jouent`, () => {
    const world = worldTournament({
      entries: [apex],
      worldSeed: SEED,
      seasonStart: START,
      humanSlots: [...held(BELOW - 2), apex.slot],
    });
    expect(world.simulated).toBe(true);
    expect(world.standings.some((row) => !row.human)).toBe(true);
    // Leurs points ne vont à aucune alliance : celle de l'APEX humain n'a que les siens.
    const mine = world.standings.find((row) => row.slot === apex.slot);
    expect(world.banners).toEqual([
      { banner: "aby", points: mine?.points ?? -1, apexes: 1, best: mine?.rank ?? -1, rank: 1 },
    ]);
  });

  it(`avec ${String(BELOW)} humains, ils ne jouent plus`, () => {
    const world = worldTournament({
      entries: [apex],
      worldSeed: SEED,
      seasonStart: START,
      humanSlots: [...held(BELOW - 1), apex.slot],
    });
    expect(world.simulated).toBe(false);
    expect(world.standings.map((row) => row.slot)).toEqual([apex.slot]);
  });

  it("une place comptée deux fois ne fait pas un humain de plus", () => {
    const slots = [...held(BELOW - 1), 0, 1];
    const world = worldTournament({
      entries: [],
      worldSeed: SEED,
      seasonStart: START,
      humanSlots: slots,
    });
    expect(world.simulated).toBe(true);
  });
});
