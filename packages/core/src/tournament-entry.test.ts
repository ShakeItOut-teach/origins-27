// L'entrée d'un APEX dans le tournoi (ADR 0111, décisions 2 et 6) et son unité APEX.
import { APEX_LINEAGES, HEROES, MUTATION_IDS, TOURNAMENT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { cellPower } from "./power";
import { tournamentEntry } from "./tournament-entry";
import { apexUnit, tournamentLead } from "./tournament-units";
import { apexLineage } from "./apex";
import { apexPlayer } from "./tournament.fixture";
import type { PlayerState } from "./types";

describe("l'unité APEX", () => {
  it("vaut une part de la puissance de la cellule, selon la lignée", () => {
    const state = apexPlayer();
    const split = TOURNAMENT.lineages[apexLineage(state)];
    expect(apexUnit(state)).toEqual({
      attack: Math.floor((cellPower(state) * split.attackPercent) / 100),
      defense: Math.floor((cellPower(state) * split.defensePercent) / 100),
    });
  });

  it("grandit avec les mutations et les évolutions", () => {
    const state = apexPlayer();
    const mutated = { ...state, mutations: MUTATION_IDS.slice(0, 4) };
    const evolved = { ...state, evolutions: { ...state.evolutions, venom: 5 } };
    const total = (unit: { attack: number; defense: number }) => unit.attack + unit.defense;
    expect(total(apexUnit(mutated))).toBeGreaterThan(total(apexUnit(state)));
    expect(total(apexUnit(evolved))).toBeGreaterThan(total(apexUnit(state)));
  });
});

describe("l'entrée d'un APEX dans le tournoi", () => {
  it("n'existe pas sans sortie des eaux achevée", () => {
    expect(tournamentEntry(apexPlayer({ apex: null }))).toBeNull();
    expect(tournamentEntry(apexPlayer({ apex: { endsAt: 9_000, place: 0 } }))).toBeNull();
  });

  it("fige l'armée, les bonus, la bannière et l'instant de la sortie des eaux", () => {
    const state = apexPlayer();
    const found = tournamentEntry(state);
    expect(found).not.toBeNull();
    expect(found?.slot).toBe(state.slot);
    expect(found?.human).toBe(true);
    expect(found?.landedAt).toBe(5_000);
    expect(found?.banner).toBeNull();
    expect(found?.troops).toEqual(partyOf({ hunter: 200, guardian: 30 }));
    expect(found?.apex).toEqual(apexUnit(state));
  });

  it("sans lignée demandée, c'est celle de ses gènes ; une autre ne change que l'unité APEX, le héros et son bonus (ADR 0266)", () => {
    const { heroes } = apexPlayer();
    const best = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };
    const state = apexPlayer({
      heroes: {
        ...heroes,
        owned: { "heros-megalodon": best, "heros-ammonite": best },
        offense: "heros-megalodon",
        defense: "heros-ammonite",
      },
      troops: partyOf({ hunter: 20_000 }),
    });
    const own = tournamentEntry(state);
    expect(own?.lineage).toBe(apexLineage(state));
    expect(tournamentEntry(state, apexLineage(state))).toEqual(own);
    const leads = APEX_LINEAGES.map((lineage) => {
      const lead = tournamentLead(state, lineage);
      expect(tournamentEntry(state, lineage)).toEqual({
        ...own,
        lineage,
        apex: apexUnit(state, lineage),
        hero: lead.unit,
        attackPercent: lead.percent.attack,
        defensePercent: lead.percent.defense,
      });
      return lead;
    });
    expect(new Set(leads.map(({ unit }) => unit?.attack)).size).toBeGreaterThan(1);
    expect(new Set(leads.map(({ percent }) => percent.attack)).size).toBeGreaterThan(1);
  });

  it("compte les cellules en route, sans les mortes", () => {
    const state = apexPlayer();
    const raided: PlayerState = {
      ...state,
      escort: {
        attack: "a1",
        slot: 9,
        party: partyOf({ toxic: 12 }),
        startedAt: 0,
        arrivesAt: 10,
        returnsAt: 20,
        losses: partyOf({ toxic: 2 }),
        held: false,
      },
    };
    expect(tournamentEntry(raided)?.troops).toEqual(
      partyOf({ hunter: 200, guardian: 30, toxic: 10 }),
    );
  });

  it("un héros en route, passé en défense, garde ses bonus au tournoi (ADR 0161)", () => {
    const born = apexPlayer();
    const hero = "heros-coelacanthe";
    const home: PlayerState = {
      ...born,
      heroes: {
        ...born.heroes,
        owned: { [hero]: { level: 10, stars: 2, experience: 0 } },
        defense: hero,
      },
    };
    const out: PlayerState = {
      ...home,
      sorties: [
        {
          type: "raid",
          rival: "o:9",
          kind: "soft",
          power: 1,
          sugar: 0,
          bricks: 0,
          proteins: 0,
          energy: 1,
          restMs: 0,
          party: partyOf({ toxic: 12 }),
          startedAt: 0,
          arrivesAt: 10,
          resolveAt: 20,
          returnsAt: 30,
          outcome: { won: true, struck: false, losses: partyOf({ toxic: 2 }) },
          cancelled: false,
          leader: hero,
        },
      ],
    };
    const kept = tournamentEntry(home);
    expect(kept?.lossesPercent).toBeLessThan(tournamentEntry(born)?.lossesPercent ?? 0);
    const back = { ...home, troops: partyOf({ hunter: 200, guardian: 30, toxic: 10 }) };
    expect(tournamentEntry(out)).toEqual(tournamentEntry(back));
  });

  it("ne touche pas à la partie, et deux appels donnent la même entrée", () => {
    const state = Object.freeze(apexPlayer());
    expect(tournamentEntry(state)).toEqual(tournamentEntry(state));
    expect(state.troops.hunter).toBe(200);
  });
});
