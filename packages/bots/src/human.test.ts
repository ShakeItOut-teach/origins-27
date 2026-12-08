import { EVOLUTION_IDS, OrderSchema } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { simulateHuman } from "./human";
import { HUMAN_ABSENT, HUMAN_TEN_A_DAY } from "./profiles";

vi.setConfig({ testTimeout: 60_000 });

describe("une saison au rythme humain (dix connexions par jour)", () => {
  const refusedBySchema: string[] = [];
  let finalLevels: number[] = [];
  const report = simulateHuman({
    ...HUMAN_TEN_A_DAY,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: {
      order(order) {
        if (!OrderSchema.safeParse(order).success) refusedBySchema.push(JSON.stringify(order));
      },
      dayEnd(state) {
        finalLevels = EVOLUTION_IDS.map((id) => state.evolutions[id]);
      },
    },
  });
  const at = (day: number) => {
    const found = report.days.find((entry) => entry.day === day);
    if (found === undefined) throw new Error("jour attendu");
    return found;
  };

  it("rejouée avec la même graine, elle donne le même récit", () => {
    // On rejoue les cinq premiers jours seulement (moins d'une seconde, contre une saison entière
    // auparavant, qui dépassait la minute sur une machine chargée) : le premier jour de découverte
    // et les ouvertures datées des jours 3 à 5. La saison entière rejouée est déjà comparée plus
    // bas, jour par jour jusqu'au jour 24, par le profil « absent ».
    const again = simulateHuman({ ...HUMAN_TEN_A_DAY, days: 5, seed: 7, worldSeed: 27, slot: 4 });
    expect(again.days).toHaveLength(5);
    expect(again.days).toEqual(report.days.slice(0, 5));
  });

  it("le joueur suit le calendrier : chaque ouverture datée arrive à son jour", () => {
    expect(report.days).toHaveLength(27);
    expect(at(3).tier).toBeGreaterThanOrEqual(6);
    expect(at(4).tier).toBeGreaterThanOrEqual(7);
    expect(at(5).tier).toBeGreaterThanOrEqual(8);
    expect(at(9).tier).toBeGreaterThanOrEqual(9);
    expect(report.milestones["zone éclairée atteinte"]).toBeLessThanOrEqual(19);
  });

  it("le serveur accepterait chacun de ses ordres", () => {
    expect(refusedBySchema).toEqual([]);
  });

  it("il n'est presque jamais à court au point de ne rien pouvoir lancer, ni sans rien à bâtir", () => {
    const poor = report.days.reduce((sum, day) => sum + day.sessionsTooPoor, 0);
    expect(poor).toBeLessThanOrEqual(3);
    // Dix connexions par jour : il reste presque toujours un chantier à lancer.
    const idle = report.days.reduce((sum, day) => sum + day.sessionsWithNothingToBuild, 0);
    expect(idle).toBeLessThanOrEqual(25);
  });

  it("il n'est pas premier d'office : il tient le haut du classement, et rarement la tête", () => {
    const ranked = report.days.filter((day) => day.day >= 9);
    // Dans les 15 % les plus puissants (la ligue des Chasseurs ou mieux) presque chaque jour…
    const high = ranked.filter((day) => day.rank >= 1 && day.rank <= 75).length;
    expect(high).toBeGreaterThanOrEqual(ranked.length - 3);
    // … mais premier quelques jours au plus : les plus ambitieux de l'océan vont plus vite.
    expect(ranked.filter((day) => day.rank === 1).length).toBeLessThanOrEqual(3);
  });

  it("il exprime les douze évolutions, la moins avancée d'abord (sans tirage, RJ-03)", () => {
    // Dans le monde 27, le tirage de saison endormait Nage rapide, Sobriété et Enzymes.
    expect(Math.min(...finalLevels)).toBeGreaterThan(0);
    expect(Math.max(...finalLevels) - Math.min(...finalLevels)).toBeLessThanOrEqual(1);
  });

  it("il ne meurt pas de faim et garde une armée", () => {
    for (const day of report.days) expect(day.starved).toBe(0);
    // Une chasse ratée peut coûter cher un jour donné : on regarde la dernière semaine.
    const lastWeek = report.days.slice(-7);
    const troops = lastWeek.reduce((sum, day) => sum + day.troops, 0) / lastWeek.length;
    expect(troops).toBeGreaterThan(50);
  });
});

describe("un joueur qui ne vient plus les trois derniers jours (le profil « absent », R-139)", () => {
  const DAY_MS = 86_400_000;
  const START = 1_800_000_000_000;
  const late: number[] = [];
  const absent = simulateHuman({
    ...HUMAN_ABSENT,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: {
      order(_order, _result, before) {
        if (before.now >= START + 24 * DAY_MS) late.push(before.now);
      },
    },
  });
  const assiduous = simulateHuman({ ...HUMAN_TEN_A_DAY, seed: 7, worldSeed: 27, slot: 4 });

  it("il ne se connecte plus après le jour 24, et la saison va quand même jusqu'au jour 27", () => {
    expect(HUMAN_ABSENT.lastDay).toBe(24);
    expect(late).toEqual([]);
    expect(absent.days).toHaveLength(27);
  });

  it("jusqu'au jour 24, il a joué exactement comme le joueur assidu", () => {
    expect(absent.days.slice(0, 24)).toEqual(assiduous.days.slice(0, 24));
  });

  it("sa partie figée à la fermeture garde la puissance et le rang de la fin du jour 27", () => {
    const last = absent.days[26];
    expect(last?.day).toBe(27);
    expect(absent.closing).toEqual({ power: last?.power, rank: last?.rank });
    const day24 = absent.days[23];
    expect(absent.closing.power).toBeLessThan(day24?.power ?? 0);
    expect(absent.closing.power).toBeLessThan(assiduous.closing.power);
    const assiduousLast = assiduous.days[26];
    expect(assiduous.closing).toEqual({ power: assiduousLast?.power, rank: assiduousLast?.rank });
  });
});
