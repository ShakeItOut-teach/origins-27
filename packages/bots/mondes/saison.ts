/**
 * Les dates de la saison, rejouées dans plusieurs mondes (ADR 0142, tâche RD-03).
 *
 * `human.test.ts` vérifie ces fourchettes dans un seul monde (graine 7, monde 27), à chaque
 * `pnpm check`. Ici, les mêmes fourchettes tournent dans d'autres mondes : une saison entière par
 * rythme et par monde, trop long pour `pnpm check`. La CI les lance dans un travail à part, en
 * même temps que les vérifications (`pnpm test:mondes`).
 */
import { APEX_ORGANELLES } from "@o27/core";
import { describe, expect, it } from "vitest";
import { simulateHuman } from "../src/human";
import type { HumanReport } from "../src/human";
import { HUMAN_TEN_A_DAY } from "../src/profiles";

/** Un monde : la graine du joueur, celle de l'océan, et sa place de départ. */
export interface World {
  readonly seed: number;
  readonly worldSeed: number;
  readonly slot: number;
}

/** Les huit mondes, un par fichier `graine-N.test.ts`, et les médianes de `equilibre.test.ts`. */
export const MONDES: readonly World[] = [
  { seed: 1, worldSeed: 11, slot: 3 },
  { seed: 2, worldSeed: 22, slot: 7 },
  { seed: 3, worldSeed: 33, slot: 12 },
  { seed: 4, worldSeed: 44, slot: 20 },
  { seed: 5, worldSeed: 55, slot: 31 },
  { seed: 6, worldSeed: 66, slot: 3 },
  { seed: 7, worldSeed: 77, slot: 10 },
  { seed: 8, worldSeed: 88, slot: 17 },
];

/** Le jour où tous les organites sont au rang 20 ; `undefined` si jamais. */
export const allMaxed = (report: HumanReport): number | undefined =>
  report.days.find((day) => day.organellesMaxed === APEX_ORGANELLES.length)?.day;

/** Une saison, et la place prise sur la terre ferme à la fin (0 si jamais). */
function season(world: World, rhythm: Partial<typeof HUMAN_TEN_A_DAY>) {
  let place = 0;
  const report = simulateHuman({
    ...HUMAN_TEN_A_DAY,
    ...rhythm,
    ...world,
    observe: {
      dayEnd(state) {
        place = state.apex?.place ?? 0;
      },
    },
  });
  return { report, place };
}

/** Les fourchettes de `human.test.ts`, dans un monde. */
export function seasonDatesIn(world: World): void {
  describe(`le monde ${String(world.worldSeed)} (graine ${String(world.seed)}, place ${String(world.slot)})`, () => {
    const present = season(world, {});
    const raider = season(world, { raidsPerDay: 6 });
    const four = season(world, { sessionsPerDay: 4, raidsPerDay: 1 });

    it("le présent a tout au rang 20 au jour 23, à un jour près : « Garde le jour 23 » (ADR 0141)", () => {
      expect(allMaxed(present.report)).toBeGreaterThanOrEqual(22);
      expect(allMaxed(present.report)).toBeLessThanOrEqual(24);
      expect(present.report.milestones["sortie des eaux"]).toBeLessThanOrEqual(27);
      expect(present.place).toBeGreaterThanOrEqual(1);
      expect(present.place).toBeLessThanOrEqual(50);
    });

    it("le grand pilleur a tout au rang 20 aux jours 21 à 24 (ADR 0145) et sort parmi les dix premiers", () => {
      expect(allMaxed(raider.report)).toBeGreaterThanOrEqual(21);
      // Jusqu'au jour 24 : « Oui j'accepte » (propriétaire, 20/12/2026).
      expect(allMaxed(raider.report)).toBeLessThanOrEqual(24);
      expect(raider.report.milestones["sortie des eaux"]).toBeGreaterThanOrEqual(23);
      expect(raider.report.milestones["sortie des eaux"]).toBeLessThanOrEqual(25);
      expect(raider.place).toBeGreaterThanOrEqual(1);
      expect(raider.place).toBeLessThanOrEqual(10);
    });

    it("le joueur qui vient quatre fois par jour a tout au rang 20 aux jours 19 à 23 (ADR 0145) et sort avant la fermeture", () => {
      // Dès le jour 19 : « Oui j'accepte » (propriétaire, 20/12/2026).
      expect(allMaxed(four.report)).toBeGreaterThanOrEqual(19);
      expect(allMaxed(four.report)).toBeLessThanOrEqual(23);
      expect(four.report.milestones["sortie des eaux"]).toBeLessThanOrEqual(27);
    });
  });
}

/** Les fourchettes de `human.test.ts` dans le monde de `MONDES` qui a cette graine. */
export function seasonDatesOf(seed: number): void {
  const world = MONDES.find((entry) => entry.seed === seed);
  if (world === undefined) throw new Error(`aucun monde de graine ${String(seed)}`);
  seasonDatesIn(world);
}
