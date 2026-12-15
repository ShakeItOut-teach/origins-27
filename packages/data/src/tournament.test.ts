import { describe, expect, it } from "vitest";
import { APEX_LINEAGES, TOURNAMENT, TournamentSchema } from "./index";

describe("le tournoi des APEX", () => {
  it("chaque lignée a sa part d'attaque et de défense, avec le même total pour toutes", () => {
    expect(TournamentSchema.safeParse(TOURNAMENT).success).toBe(true);
    const totals = APEX_LINEAGES.map(
      (lineage) =>
        TOURNAMENT.lineages[lineage].attackPercent + TOURNAMENT.lineages[lineage].defensePercent,
    );
    expect(new Set(totals).size).toBe(1);
  });

  it("refuse une lignée plus forte que les autres, un champ inconnu ou une part hors bornes", () => {
    const stronger = {
      ...TOURNAMENT,
      lineages: { ...TOURNAMENT.lineages, tyrannosaur: { attackPercent: 40, defensePercent: 10 } },
    };
    expect(TournamentSchema.safeParse(stronger).success).toBe(false);
    expect(TournamentSchema.safeParse({ ...TOURNAMENT, extra: 1 }).success).toBe(false);
    const negative = {
      ...TOURNAMENT,
      lineages: { ...TOURNAMENT.lineages, pterosaur: { attackPercent: -5, defensePercent: 45 } },
    };
    expect(TournamentSchema.safeParse(negative).success).toBe(false);
  });
});

describe("le héros du tournoi", () => {
  it("chaque forme a le même total ; une forme plus forte est refusée", () => {
    const totals = Object.values(TOURNAMENT.hero.forms).map(
      (form) => form.attackPercent + form.defensePercent,
    );
    expect(new Set(totals).size).toBe(1);
    const stronger = {
      ...TOURNAMENT,
      hero: {
        ...TOURNAMENT.hero,
        forms: { ...TOURNAMENT.hero.forms, predation: { attackPercent: 90, defensePercent: 30 } },
      },
    };
    expect(TournamentSchema.safeParse(stronger).success).toBe(false);
  });
});

describe("les organismes simulés au tournoi", () => {
  it("jouent sous 50 humains (ADR 0111, décision 9)", () => {
    expect(TOURNAMENT.simulated.belowHumans).toBe(50);
    expect(
      TournamentSchema.safeParse({
        ...TOURNAMENT,
        simulated: { ...TOURNAMENT.simulated, troop: "dragon" },
      }).success,
    ).toBe(false);
  });
});
