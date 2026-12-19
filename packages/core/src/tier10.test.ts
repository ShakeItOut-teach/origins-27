import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { MutationId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  capacity,
  createPlayer,
  levelCost,
  levelDuration,
  maxLevelOf,
  partyOf,
  productionRate,
  troopShown,
} from "./index";
import type { PlayerState } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const RULES = BALANCE.higherRanks;
/** Le niveau 10, ouvert au jour 9. */
const TEN = 10;

/** Un joueur dont tous les organites sont au niveau 5, à une heure du jour demandé. */
/** La réserve ordinaire, celle qui reste après la réserve de départ (ADR 0141). */
function ordinary(state: PlayerState, resource: "sugar" | "bricks"): number {
  return capacity(
    { ...state, now: state.seasonStart + BALANCE.startReserve.lastDay * DAY_MS },
    resource,
  );
}

function player(day: number, mutations: MutationId[] = ["thrift"]): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + HOUR;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  const five = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, 5])) as PlayerState["organelles"];
  return advance(
    {
      ...base,
      tier: 9,
      counters: {
        ...base.counters,
        harvests: 10,
        organellesBuilt: 9,
        mutationsChosen: mutations.length,
        mapHarvests: 5,
        huntsWon: 1,
      },
      mutations,
      organelles: five,
      resources: { sugar: 10_000 * MICRO, bricks: 10_000 * MICRO, proteins: 1000 * MICRO },
      troops: partyOf({ hunter: 10 }),
      shieldUntil: now + 40 * DAY_MS,
      nextRaidAt: now + 40 * DAY_MS,
    },
    now,
  ).state;
}

describe("palier 10 : les rangs supérieurs", () => {
  it("aucun plafond daté : dès le jour 1, qui a de quoi payer dépasse le niveau 5", () => {
    // Le seul garde-fou est le Noyau, qui s'achète : aucun n'est lié à la date.
    const day1 = player(1);
    const first = { ...day1, organelles: { ...day1.organelles, nucleus: RULES.maxLevel } };
    for (const id of ORGANELLE_IDS) expect(maxLevelOf(first, id)).toBe(RULES.maxLevel);
    const sent = applyOrder(first, { type: "upgrade", organelle: "mitochondrion" }, first.now);
    expect(sent.ok).toBe(true);
    // Mais c'est un long chantier : au moins une heure et demie, avant les bonus.
    expect(levelDuration(day1, "mitochondrion", 6)).toBeGreaterThanOrEqual(
      (RULES.minMinutesPerLevel * 60_000 * 80) / 100,
    );
    const top = { ...first, organelles: { ...first.organelles, mitochondrion: RULES.maxLevel } };
    // Au plus haut rang de la mer, le refus dit le chemin : sortir des eaux (ADR 0115, décision 6).
    expect(applyOrder(top, { type: "upgrade", organelle: "mitochondrion" }, top.now)).toEqual({
      ok: false,
      error: "needsLand",
    });
    // Le palier 10 arrive toujours au jour 13, avec ses cellules filles de rang 3.
    const before = player(12);
    expect(before.tier).toBe(9);
    const open = advance(before, SEASON + 12 * DAY_MS);
    expect(open.state.tier).toBe(10);
    expect(open.events).toContainEqual({ type: "tierReached", at: SEASON + 12 * DAY_MS, tier: 10 });
  });

  // ADR 0080, décision 3 : les rangs supérieurs coûtent plus vite qu'avant (« les constructions ne
  // coûtent pas assez »). La promesse « moins vite qu'avant » de l'ADR 0073 ne tient plus.
  it("un niveau supérieur est un long chantier, de plus en plus cher, et plus vite qu'avant", () => {
    const state = player(13);
    expect(state.tier).toBe(10);
    const fifth = levelCost(state, "nucleus", 5).sugar;
    const sixth = levelCost(state, "nucleus", 6).sugar;
    const tenth = levelCost(state, "nucleus", 10).sugar;
    expect(sixth).toBe(Math.floor((fifth * RULES.costGrowthPercent) / 100));
    expect(tenth).toBeGreaterThan(sixth);
    expect(tenth).toBeGreaterThan(fifth * 10);
    for (const id of ORGANELLE_IDS) {
      for (let level = 6; level <= TEN; level++) {
        expect(levelDuration(state, id, level)).toBeGreaterThanOrEqual(
          ((level - 5) * RULES.minMinutesPerLevel * 60_000 * 80) / 100,
        );
        expect(levelDuration(state, id, level)).toBeGreaterThan(
          levelDuration(state, id, level - 1),
        );
      }
    }
    // Les niveaux 1 à 5 n'ont pas changé.
    expect(levelDuration(state, "mitochondrion", 2)).toBeLessThan(60_000);
  });

  it("on monte jusqu'au niveau 10 : la production suit, la réserve grandit aussi vite que les prix", () => {
    // Le Noyau ouvre les niveaux : on le met au plus haut, pour ne mesurer que la Centrale.
    const day9 = player(9);
    let state = { ...day9, organelles: { ...day9.organelles, nucleus: RULES.maxLevel } };
    const rate = productionRate(state, "sugar");
    const store = ordinary(state, "sugar");
    for (let level = 6; level <= TEN; level++) {
      const sent = applyOrder(state, { type: "upgrade", organelle: "mitochondrion" }, state.now);
      if (!sent.ok) throw new Error(`niveau ${String(level)} refusé : ${sent.error}`);
      state = advance(sent.state, sent.state.construction?.endsAt ?? 0).state;
      state = { ...state, resources: { sugar: 10 ** 11, bricks: 10 ** 11, proteins: 0 } };
    }
    expect(state.organelles.mitochondrion).toBe(TEN);
    // Deux fois plus de niveaux, au moins deux fois plus de production.
    expect(productionRate(state, "sugar")).toBeGreaterThanOrEqual(rate * 2);
    // Et rien n'empêche de continuer.
    expect(applyOrder(state, { type: "upgrade", organelle: "mitochondrion" }, state.now).ok).toBe(
      true,
    );
    const big = { ...state, organelles: { ...state.organelles, vacuole: 10 } };
    expect(ordinary(big, "sugar")).toBeGreaterThan(store * 3);
    // De quoi payer le plus cher des niveaux 10.
    for (const id of ORGANELLE_IDS) {
      expect(levelCost(big, id, 10).sugar).toBeLessThanOrEqual(ordinary(big, "sugar"));
      expect(levelCost(big, id, 10).bricks).toBeLessThanOrEqual(ordinary(big, "bricks"));
    }
  });

  it("le rang 3 recherché ouvre les cellules filles de rang 3, sans gène (ADR 0112)", () => {
    // Lot 3 (ADR 0104, décision 6B) : plus de date ; le rang 3 vient de la recherche au Réticulum.
    const predation: MutationId[] = ["digestivePouch", "harpoon", "swarming"];
    const early = { ...player(13, predation), troopRank: 2 };
    expect(troopShown(early, "toxic")).toBe(true);
    expect(troopShown(early, "rotifer")).toBe(false);
    const open = { ...early, troopRank: 3 };
    expect(troopShown(open, "rotifer")).toBe(true);
    // Sans gène de Résilience, son rang 3 s'ouvre aussi : seul le rang compte.
    expect(troopShown(open, "tardigrade")).toBe(true);
    // Les gènes ne comptent plus : sans aucun, le rang acquis suffit.
    expect(troopShown({ ...player(13, []), troopRank: 3 }, "rotifer")).toBe(true);
    // Le rang acquis, la date n'y fait rien : dès le jour 5 (palier 8).
    expect(troopShown({ ...player(5, predation), troopRank: 3 }, "rotifer")).toBe(true);
    const born = applyOrder(open, { type: "trainTroop", troop: "rotifer", count: 2 }, open.now);
    expect(born.ok).toBe(true);
    expect(BALANCE.troops.rotifer.power).toBeGreaterThan(BALANCE.troops.toxic.power * 2);
    expect(BALANCE.troops.tardigrade.defense).toBeGreaterThan(BALANCE.troops.guardian.defense * 2);
    expect(BALANCE.troops.salp.carry).toBeGreaterThan(BALANCE.troops.carrier.carry * 2);
  });
});
