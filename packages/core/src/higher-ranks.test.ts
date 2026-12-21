// Les rangs supérieurs en deux temps (lot 3, ADR 0104 et 0106) : jusqu'au rang 12, la croissance
// d'avant et un plancher de durée abaissé ; dès le rang 13, prix, réserve et durées grandissent
// lentement, pour que les plus assidus aient tout au rang 20 vers le jour 25 (ADR 0108).
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DAY_MS, MICRO, advance, capacity, createPlayer, levelCost, levelDuration } from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const RULES = BALANCE.higherRanks;
const MINUTE = 60_000;

/** Une cellule sans aucun bonus : les prix et les durées s'y lisent bruts. */
function bare(): PlayerState {
  return createPlayer(7, SEASON, SEASON + DAY_MS, { worldSeed: 27, slot: 4 });
}

function late(): NonNullable<typeof RULES.late> {
  if (RULES.late === undefined) throw new Error("le second temps des rangs supérieurs manque");
  return RULES.late;
}

/** Le plancher de durée d'un rang, en minutes : 70 par rang jusqu'au 12, puis 20 par rang. */
function floorMinutes(level: number): number {
  const from = late().fromLevel;
  const early = Math.max(0, Math.min(level, from - 1) - 5);
  const slow = Math.max(0, level - (from - 1));
  return early * RULES.minMinutesPerLevel + slow * late().minMinutesPerLevel;
}

describe("les rangs supérieurs en deux temps (lot 3)", () => {
  it("les chiffres mesurés : plancher 70 min, puis dès le rang 13 : +27 %, +26 %, 20 min", () => {
    // +26 % de durée (+24 % un temps avec la courbe des évolutions, puis +26 % de nouveau depuis le
    // tirage séparé du rang des coffres, T1-2 ; ADR 0145).
    expect(RULES.minMinutesPerLevel).toBe(70);
    expect(late()).toEqual({
      fromLevel: 13,
      costGrowthPercent: 127,
      timeGrowthPercent: 126,
      minMinutesPerLevel: 20,
    });
  });

  it("chaque prix grandit au rythme d'avant jusqu'au rang 12, puis au rythme lent", () => {
    const state = bare();
    for (const id of ORGANELLE_IDS) {
      for (let level = 6; level <= RULES.maxLevel; level++) {
        const growth =
          level >= late().fromLevel ? late().costGrowthPercent : RULES.costGrowthPercent;
        const before = levelCost(state, id, level - 1);
        const after = levelCost(state, id, level);
        expect(after.sugar, `${id} ${String(level)}`).toBe(
          Math.floor((before.sugar * growth) / 100),
        );
        expect(after.bricks, `${id} ${String(level)}`).toBe(
          Math.floor((before.bricks * growth) / 100),
        );
      }
    }
  });

  it("le Noyau coûte ce que l'équilibrage a mesuré : 55 k de sucre au rang 13, 295 k au rang 20", () => {
    const state = bare();
    const units = (level: number) => {
      const cost = levelCost(state, "nucleus", level);
      return { sugar: Math.round(cost.sugar / MICRO), bricks: Math.round(cost.bricks / MICRO) };
    };
    // +65 % par rang jusqu'au 12 : 44 k au rang 12 (54 k à +70 %, de l'ADR 0135 à l'ADR 0141).
    expect(units(12).sugar).toBeGreaterThan(43_000);
    expect(units(12).sugar).toBeLessThan(44_000);
    expect(units(13).sugar).toBeGreaterThan(55_000);
    expect(units(13).sugar).toBeLessThan(56_000);
    expect(units(20).sugar).toBeGreaterThan(295_000);
    expect(units(20).sugar).toBeLessThan(296_000);
    expect(units(20).bricks).toBeGreaterThan(553_000);
    expect(units(20).bricks).toBeLessThan(554_000);
    // Le rang 20 dure un peu moins de deux journées trois quarts brutes (au lieu de trente jours ;
    // +20 % par rang depuis la grille des gènes, ADR 0112, +26 % depuis le retrait, ADR 0135,
    // +24 % un temps avec la courbe des évolutions, 2,4 à 2,5 journées, puis +26 % de nouveau
    // depuis le tirage séparé du rang des coffres, T1-2, ADR 0145).
    expect(levelDuration(state, "nucleus", 20)).toBeGreaterThan(2.7 * DAY_MS);
    expect(levelDuration(state, "nucleus", 20)).toBeLessThan(2.8 * DAY_MS);
  });

  it("chaque durée grandit au rythme lent dès le rang 13, jamais sous le plancher", () => {
    const state = bare();
    for (const id of ORGANELLE_IDS) {
      for (let level = 6; level <= RULES.maxLevel; level++) {
        const duration = levelDuration(state, id, level);
        expect(duration, `${id} ${String(level)}`).toBeGreaterThanOrEqual(
          floorMinutes(level) * MINUTE,
        );
        expect(duration).toBeGreaterThan(levelDuration(state, id, level - 1));
      }
    }
    // La Centrale, au chantier court, dure exactement son plancher : 7 × 70 + 20 minutes.
    expect(levelDuration(state, "mitochondrion", 13)).toBe(510 * MINUTE);
    expect(levelDuration(state, "mitochondrion", 12)).toBe(490 * MINUTE);
  });

  it("la réserve grandit comme les prix : au rythme lent dès le rang 13", () => {
    const state = bare();
    const at = (level: number): number =>
      capacity({ ...state, organelles: { ...state.organelles, vacuole: level } }, "sugar");
    // La réserve se compte en unités entières : chaque rang arrondit à l'unité.
    expect(at(12) / MICRO).toBe(Math.floor(((at(11) / MICRO) * RULES.costGrowthPercent) / 100));
    const ratio = (at(13) * 100) / at(12);
    expect(ratio).toBeGreaterThan(late().costGrowthPercent - 1);
    expect(ratio).toBeLessThan(late().costGrowthPercent + 1);
    // De quoi payer le Noyau 20 avec une Réserve 20.
    const top = { ...state, organelles: { ...state.organelles, vacuole: RULES.maxLevel } };
    expect(levelCost(top, "nucleus", RULES.maxLevel).sugar).toBeLessThanOrEqual(
      capacity(top, "sugar"),
    );
    expect(levelCost(top, "nucleus", RULES.maxLevel).bricks).toBeLessThanOrEqual(
      capacity(top, "bricks"),
    );
  });

  it("chaque rang de la Réserve contient le prix du même rang de tous les organites", () => {
    const state = bare();
    for (let level = 6; level <= RULES.maxLevel; level++) {
      const store = { ...state, organelles: { ...state.organelles, vacuole: level } };
      for (const id of ORGANELLE_IDS) {
        const cost = levelCost(store, id, level);
        expect(cost.sugar, `${id} ${String(level)}`).toBeLessThanOrEqual(capacity(store, "sugar"));
        expect(cost.bricks, `${id} ${String(level)}`).toBeLessThanOrEqual(
          capacity(store, "bricks"),
        );
      }
    }
  });

  it("une partie en cours garde ses niveaux et ce qu'elle a en réserve, même au-dessus du plafond", () => {
    const base = bare();
    const state: PlayerState = {
      ...base,
      organelles: { ...base.organelles, vacuole: 18, mitochondrion: 15 },
      resources: { sugar: 10 ** 15, bricks: 10 ** 15, proteins: 0 },
    };
    expect(capacity(state, "sugar")).toBeLessThan(10 ** 15);
    const later = advance(state, state.now + DAY_MS).state;
    expect(later.organelles.vacuole).toBe(18);
    expect(later.resources.sugar).toBeGreaterThanOrEqual(10 ** 15);
    expect(later.resources.bricks).toBeGreaterThanOrEqual(10 ** 15);
  });
});
