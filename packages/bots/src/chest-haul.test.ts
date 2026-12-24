import { HEROES, SEASON_DAYS } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { chestHaul } from "./chest-haul";
import { ALL_TASKS_PER_DAY, farmerSchedule } from "./hero-chances";

vi.setConfig({ testTimeout: 120_000 });

const PLAYERS = 300;
const EVERY_TASK = farmerSchedule(() => 1);
const total = (counts: Readonly<Record<string, number>>): number =>
  Object.values(counts).reduce((sum, count) => sum + count, 0);

describe("ce que rapportent les coffres d'une saison, héros, étoiles et ambre (ADR 0175)", () => {
  const haul = chestHaul(PLAYERS, EVERY_TASK);

  it("compte tous les coffres gagnés, et jamais plus de héros entiers que de coffres", () => {
    expect(haul.chests).toBe(HEROES.arrivalChests + SEASON_DAYS * ALL_TASKS_PER_DAY);
    expect(total(haul.wholeHeroes)).toBeGreaterThan(1);
    expect(total(haul.wholeHeroes)).toBeLessThan(haul.chests);
    expect(haul.ownedAtEnd.common).toBeGreaterThanOrEqual(1);
    expect(haul.amber).toBeGreaterThanOrEqual(haul.chests * HEROES.chestRanks.standard.amber);
  });

  it("un héros mieux que Commun sort au plus tard du 25e coffre ordinaire (ADR 0175)", () => {
    expect(haul.latestWholeAboveCommon).toBe(HEROES.guaranteedEvery);
    expect(haul.firstWholeAboveCommon).toBeGreaterThan(HEROES.guaranteedEvery * 0.9);
    expect(haul.firstUncommon).toBeLessThan(HEROES.legendaryGuaranteed.every);
  });

  it("une mesure trop courte ne donne pas de premier coffre", () => {
    const short = chestHaul(20, EVERY_TASK, 2);
    expect(short.firstUncommon).toBeNull();
    expect(short.firstWholeAboveCommon).toBeNull();
    expect(short.latestWholeAboveCommon).toBeNull();
  });

  it("rejouée, la mesure est la même", () => {
    const few = chestHaul(20, EVERY_TASK);
    expect(chestHaul(20, EVERY_TASK)).toEqual(few);
  });
});
