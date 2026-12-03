/**
 * Cible d'équilibrage des petits déplacements (R-141, tâche 3), validée « pour commencer » par
 * le propriétaire : traverser sa zone d'un bout à l'autre coûte environ six heures de production
 * et dure environ six heures. Si un changement de chiffres la casse, c'est l'intention qu'il faut
 * rediscuter, pas le test qu'il faut assouplir.
 */
import { MICRO, productionRate, upkeepRate } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { simulateHuman } from "./human";
import { HUMAN_TEN_A_DAY } from "./profiles";

vi.setConfig({ testTimeout: 120_000 });

const HOUR_MS = 3_600_000;
const SEEDS = [1, 2, 3];
const ZONES = BALANCE.ocean.zones.length;

/** La médiane d'une liste de nombres. */
function median(values: readonly number[]): number {
  const sorted = [...values].sort((one, other) => one - other);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** Production nette par heure (sucre moins l'entretien de l'armée, briques), en fin de journée. */
function productionByZone(): { sugar: number[][]; bricks: number[][] } {
  const sugar: number[][] = Array.from({ length: ZONES }, () => []);
  const bricks: number[][] = Array.from({ length: ZONES }, () => []);
  for (const seed of SEEDS) {
    simulateHuman({
      ...HUMAN_TEN_A_DAY,
      seed,
      worldSeed: 27,
      slot: seed,
      observe: {
        dayEnd: (state) => {
          if (state.tier < BALANCE.ocean.tier) return;
          const net = productionRate(state, "sugar") - upkeepRate(state);
          sugar[state.zone]?.push((net * HOUR_MS) / MICRO);
          bricks[state.zone]?.push((productionRate(state, "bricks") * HOUR_MS) / MICRO);
        },
      },
    });
  }
  return { sugar, bricks };
}

describe("les petits déplacements : ce que coûte une traversée", () => {
  const measured = productionByZone();

  it("traverser sa zone coûte environ six heures de production, en sucre et en briques", () => {
    for (let zone = 0; zone < ZONES; zone += 1) {
      const across = 2 * (BALANCE.ocean.zones[zone]?.outer ?? 0);
      const price = BALANCE.ocean.move.perCell[zone];
      const sugarHours = (across * (price?.sugar ?? 0)) / median(measured.sugar[zone] ?? []);
      const bricksHours = (across * (price?.bricks ?? 0)) / median(measured.bricks[zone] ?? []);
      expect(sugarHours, `zone ${String(zone)}, sucre`).toBeGreaterThan(4);
      expect(sugarHours, `zone ${String(zone)}, sucre`).toBeLessThan(8);
      expect(bricksHours, `zone ${String(zone)}, briques`).toBeGreaterThan(4);
      expect(bricksHours, `zone ${String(zone)}, briques`).toBeLessThan(8);
    }
  });
});
