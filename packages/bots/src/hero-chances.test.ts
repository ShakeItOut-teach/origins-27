import { HEROES } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { ALL_TASKS_PER_DAY, farmerSchedule, heroChances, seasonHeroes } from "./hero-chances";
import { simulateHuman } from "./human";
import { HUMAN_TEN_A_DAY } from "./profiles";

vi.setConfig({ testTimeout: 120_000 });

describe("les chances des coffres de héros sur une saison (ADR 0135, 0139)", () => {
  it("400 joueurs, 172 coffres : chacun a un Commun, un Peu commun et un Légendaire ou mieux", () => {
    const season = heroChances(400, 172);
    // Le Commun de l'arrivée, le Peu commun garanti au 100e coffre.
    expect(season.common).toBe(100);
    expect(season.uncommon).toBe(100);
    // Trois Légendaires garantis (coffres ordinaires 50, 100 et 150), Mythiques une fois sur
    // cinq chacun : un Mythique pour un joueur sur deux environ (1 - 0,8³ = 49 %).
    expect(season.legendary + season.mythic).toBeGreaterThanOrEqual(100);
    expect(season.mythic).toBeGreaterThan(35);
    expect(season.mythic).toBeLessThan(65);
    expect(season.rare).toBeGreaterThan(season.epic);
  });
});

describe("le joueur qui fait tout : ses tâches chaque jour et les coffres du Noyau (ADR 0139)", () => {
  // Le Noyau au rythme du robot « dix connexions par jour » (monde 27, place 4, graine 7).
  const nucleus: number[] = [1];
  simulateHuman({
    ...HUMAN_TEN_A_DAY,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: { dayEnd: (state) => nucleus.push(state.organelles.nucleus) },
  });
  const rhythm = farmerSchedule((day) => nucleus[Math.min(day, nucleus.length - 1)] ?? 1);
  const season = seasonHeroes(400, rhythm);
  const ordinary = season.chests - HEROES.arrivalChests;
  const guaranteed = Math.floor(ordinary / HEROES.legendaryGuaranteed.every);

  it("il ouvre 10 coffres d'arrivée, 6 par jour et 10 par niveau du Noyau : 372 sur la saison", () => {
    expect(ALL_TASKS_PER_DAY).toBe(6);
    expect(nucleus.at(-1)).toBe(21);
    expect(season.chests).toBe(HEROES.arrivalChests + 27 * 6 + 20 * HEROES.nucleusChests);
    expect(season.chests).toBe(372);
  });

  it("un Légendaire ou un Mythique tous les 50 coffres : sept garantis dans la saison", () => {
    // « légendaire assuré au 50 ème », « Tous les 50 » (propriétaire, 19/12/2026).
    expect(guaranteed).toBe(7);
    expect(season.guaranteedLegendaries + season.guaranteedMythics).toBe(guaranteed);
    // Un Mythique sur cinq garantis.
    expect(season.guaranteedMythics).toBeGreaterThan(1);
    expect(season.guaranteedMythics).toBeLessThan(2);
    expect(season.legendaries + season.mythics).toBeGreaterThanOrEqual(guaranteed);
  });

  it("le premier vient dès le jour 1 (les cinq premiers niveaux du Noyau), le premier Mythique vers le jour 7", () => {
    // Mesuré le 19/12/2026 : le Noyau passe du niveau 1 au 6 le premier jour, soit 50 coffres
    // de plus ; le 50e coffre ordinaire s'ouvre le soir même. À revoir si le propriétaire veut
    // garder le Légendaire pour plus tard (ADR 0139, risques).
    expect(season.firstTopDay).toBe(1);
    expect(season.firstMythicDay).toBeGreaterThanOrEqual(4);
    expect(season.firstMythicDay).toBeLessThanOrEqual(10);
  });

  it("les essences seules ne forment presque jamais un Légendaire dans la saison, jamais un Mythique", () => {
    // Mesuré : 0,8 % des joueurs ; le Légendaire le plus avancé finit vers 56 cellules sur 100,
    // le Mythique vers 70 sur 500.
    expect(season.legendaryByEssences).toBeLessThanOrEqual(5);
    expect(season.legendaryByEssencesDay).toBeNull();
    expect(season.mythicByEssences).toBe(0);
    expect(season.mythicByEssencesDay).toBeNull();
    expect(season.legendaryCellsAtEnd).toBeGreaterThan(30);
    expect(season.legendaryCellsAtEnd).toBeLessThan(HEROES.rarities.legendary.cells);
    expect(season.mythicCellsAtEnd).toBeGreaterThan(30);
    expect(season.mythicCellsAtEnd).toBeLessThan(HEROES.rarities.mythic.cells / 2);
  });
});
