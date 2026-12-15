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
