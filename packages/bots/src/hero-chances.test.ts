import { describe, expect, it, vi } from "vitest";
import { heroChances } from "./hero-chances";

vi.setConfig({ testTimeout: 120_000 });

describe("les chances des coffres de héros sur une saison (ADR 0135, 0139)", () => {
  it("400 joueurs, 172 coffres : chacun a un Commun, un Peu commun et un Légendaire ou mieux", () => {
    const season = heroChances(400, 172);
    expect(season.common).toBe(100);
    expect(season.uncommon).toBe(100);
    expect(season.legendary + season.mythic).toBeGreaterThanOrEqual(100);
    expect(season.mythic).toBeGreaterThan(35);
    expect(season.mythic).toBeLessThan(65);
    expect(season.rare).toBeGreaterThan(season.epic);
  });
});

// Le joueur qui fait tout (ses tâches chaque jour et les coffres du Noyau, ADR 0139) se mesure
// dans `human.test.ts`, sur le calendrier du Noyau de la saison que ce fichier joue déjà.
