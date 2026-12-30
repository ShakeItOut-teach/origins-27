import { describe, expect, it } from "vitest";
import {
  RHYTHM,
  RHYTHM_COUNT,
  RhythmReadSchema,
  RhythmRequestSchema,
  RhythmRulesSchema,
} from "./rhythm";

const COUNTED = {
  premier: "2027-01-03",
  dernier: "2027-01-09",
  comptes: 12,
  absents: 2,
  nouveaux: 1,
  pauses: [0, 1, 2, 2, 4],
  peu: 1,
  egaux: [5, 4, 1, 1],
  heures: [9, 2, 1, 0],
};

describe("le rythme de jeu (ADR 0257)", () => {
  it("le résumé reste trente jours, la durée acceptée par le propriétaire, jamais plus", () => {
    expect(RHYTHM.keepDays).toBe(30);
    expect(RhythmRulesSchema.safeParse({ ...RHYTHM, keepDays: 31 }).success).toBe(false);
  });

  it("les tranches montent, et la période affichée tient dans ce qui est gardé", () => {
    for (const pauseHours of [[4, 2], [2, 2], [], [0, 2]])
      expect(RhythmRulesSchema.safeParse({ ...RHYTHM, pauseHours }).success).toBe(false);
    expect(RHYTHM.shownDays).toBeLessThan(RHYTHM.keepDays);
    expect(RhythmRulesSchema.safeParse({ ...RHYTHM, shownDays: 30 }).success).toBe(false);
  });

  it("ce que la base reçoit pour compter : un lot borné et la durée gardée", () => {
    expect(RHYTHM_COUNT).toEqual({ p_limite: RHYTHM.batch, p_garder_jours: 30 });
  });

  it("la demande est exacte : tout autre corps est refusé", () => {
    expect(RhythmRequestSchema.safeParse({ rythmes: true }).success).toBe(true);
    for (const body of [null, {}, { rythmes: false }, { rythmes: true, joueur: "x" }, "rythmes"])
      expect(RhythmRequestSchema.safeParse(body).success).toBe(false);
  });

  it("relit une mesure en attente ou comptée", () => {
    expect(RhythmReadSchema.parse({ attendu: "2027-01-04" })).toEqual({ attendu: "2027-01-04" });
    expect(RhythmReadSchema.parse(COUNTED)).toEqual(COUNTED);
  });

  it.each([
    ["une tranche en moins", { ...COUNTED, pauses: [1, 2, 2, 4] }],
    ["un nombre négatif", { ...COUNTED, comptes: -1 }],
    ["un jour abîmé", { ...COUNTED, dernier: "hier" }],
    ["rien", null],
    ["un objet vide", {}],
  ])("refuse %s", (_, read) => {
    expect(RhythmReadSchema.safeParse(read).success).toBe(false);
  });
});
