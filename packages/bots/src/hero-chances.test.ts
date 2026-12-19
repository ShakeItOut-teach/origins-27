import { describe, expect, it } from "vitest";
import { ALL_TASKS, ONE_TASK_MISSED, heroChances, seasonTop } from "./hero-chances";

describe("les chances des coffres de héros sur une saison (ADR 0135, 0139)", () => {
  it("400 joueurs, 172 coffres : ce que disent les ADR, tirage pour tirage", () => {
    const season = heroChances(400, 172);
    // Chacun a un Commun (l'arrivée) et un Peu commun (le garanti du 100e coffre).
    expect(season.common).toBe(100);
    expect(season.uncommon).toBe(100);
    // Le Légendaire garanti du 148e coffre : Légendaire, ou Mythique une fois sur cinq.
    expect(season.legendary + season.mythic).toBeGreaterThanOrEqual(100);
    expect(season.mythic).toBeGreaterThan(10);
    expect(season.mythic).toBeLessThan(30);
    expect(season.rare).toBeGreaterThan(season.epic);
  });

  it("qui fait toutes ses tâches a un Légendaire ou un Mythique chaque saison, au jour 23 (ADR 0139)", () => {
    expect(ALL_TASKS(27)).toBe(172);
    const assiduous = seasonTop(400, ALL_TASKS);
    expect(assiduous.top).toBe(100);
    expect(assiduous.medianDay).toBe(23);
    expect(assiduous.mythic).toBeGreaterThan(10);
    expect(assiduous.mythic).toBeLessThan(30);
  });

  it("le joueur moyen (une tâche manquée par jour) n'en a pas couramment", () => {
    expect(ONE_TASK_MISSED(27)).toBe(118);
    const average = seasonTop(400, ONE_TASK_MISSED);
    expect(average.top).toBeLessThanOrEqual(3);
    expect(average.mythic).toBeLessThanOrEqual(1);
    expect(average.medianDay).toBeNull();
  });
});
