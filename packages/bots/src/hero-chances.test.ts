import { describe, expect, it } from "vitest";
import { heroChances } from "./hero-chances";

describe("les chances des coffres de héros sur une saison (ADR 0135)", () => {
  it("400 joueurs, 172 coffres : ce que dit l'ADR, tirage pour tirage", () => {
    const season = heroChances(400, 172);
    // Chacun a un Commun (l'arrivée) et un Peu commun (le garanti du 100e coffre).
    expect(season.common).toBe(100);
    expect(season.uncommon).toBe(100);
    // Un Légendaire reste rare, un Mythique presque introuvable : les chiffres du propriétaire.
    expect(season.legendary).toBeLessThanOrEqual(3);
    expect(season.mythic).toBeLessThanOrEqual(1);
    expect(season.rare).toBeGreaterThan(season.epic);
    expect(season.epic).toBeGreaterThan(season.legendary);
  });
});
