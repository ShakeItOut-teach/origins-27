import { MICRO, advance, createPlayer } from "@o27/core";
import { describe, expect, it, vi } from "vitest";
import { FIRST_MINUTES_SECONDS, nextStepOrder, playFirstSession } from "./first-session";

// Huit mondes joués vingt minutes, seconde par seconde : comme les autres simulations des
// robots, le temps d'un test est large, pour tenir quand la machine est chargée.
vi.setConfig({ testTimeout: 30_000 });

const SEASON = 1_800_000_000_000;
/** Huit mondes et places différents : graine, graine du monde, place. */
const WORLDS = [
  [1, 10, 4],
  [2, 17, 10],
  [3, 24, 25],
  [4, 31, 60],
  [5, 38, 120],
  [6, 45, 200],
  [7, 52, 300],
  [8, 59, 450],
] as const;

describe("le prochain pas que suit le joueur de la première session", () => {
  it("le plus bas d'abord : sur une cellule neuve, la Centrale, première de la table", () => {
    const fresh = createPlayer(1, SEASON, SEASON, { worldSeed: 10, slot: 4 });
    const state = {
      ...fresh,
      tier: 1,
      resources: { ...fresh.resources, sugar: 500 * MICRO },
    };
    expect(nextStepOrder(state)).toEqual({ type: "build", organelle: "mitochondrion" });
  });

  it("à égalité de niveau, l'ordre de la table : la Réserve passe avant le Noyau", () => {
    const fresh = createPlayer(1, SEASON, SEASON, { worldSeed: 10, slot: 4 });
    const state = advance(
      {
        ...fresh,
        tier: 3,
        organelles: { ...fresh.organelles, mitochondrion: 1, vacuole: 1, cilia: 1, ribosome: 1 },
        resources: { sugar: 5000 * MICRO, bricks: 5000 * MICRO, proteins: 0 },
      },
      SEASON,
    ).state;
    expect(nextStepOrder(state)).toEqual({ type: "upgrade", organelle: "vacuole" });
  });

  it("rien que le moteur refuserait : sans ressources, pas de prochain pas", () => {
    const fresh = createPlayer(1, SEASON, SEASON, { worldSeed: 10, slot: 4 });
    expect(nextStepOrder({ ...fresh, tier: 1 })).toBeNull();
  });
});

describe("la première session, au rythme de ce que l'écran montre", () => {
  it("rejouée avec la même graine, elle donne le même récit", () => {
    const options = {
      seed: 3,
      worldSeed: 24,
      slot: 25,
      seconds: 900,
      harvests: true,
      tapsWhenShort: 2,
    };
    expect(playFirstSession(options)).toEqual(playFirstSession(options));
  });

  it("avec ses récoltes, il a toujours quelque chose en cours, et l'arrivée tient en 20 minutes (ADR 0147)", () => {
    for (const [seed, worldSeed, slot] of WORLDS) {
      const report = playFirstSession({
        seed,
        worldSeed,
        slot,
        seconds: FIRST_MINUTES_SECONDS,
        harvests: true,
        tapsWhenShort: 2,
      });
      expect(report.fabriqueSeconds).not.toBeNull();
      expect(report.longestIdleSeconds).toBeLessThanOrEqual(180);
      // Les coffres et le premier chantier dans la première minute, la carte avant 5 minutes,
      // la chasse (le premier combat) ouverte avant la fin des 20 minutes.
      const { chests, build, map, hunt } = report.arrival;
      expect(chests).toBe(0);
      expect(build).toBeLessThanOrEqual(60);
      expect(map).toBeLessThanOrEqual(5 * 60);
      expect(hunt).toBeLessThanOrEqual(FIRST_MINUTES_SECONDS);
    }
    // Plusieurs mondes joués chacun sur vingt minutes : 2 s seul, plus de 5 s quand toute la suite
    // tourne avec d'autres vérifications sur la machine. On garde tous les mondes ; on attend plus.
  }, 20_000);

  it("sans récolte, jamais plus de 3 minutes sans chantier dans les 20 premières minutes", () => {
    // Le prix du Noyau 2 vient du moteur (`levelCost`, ADR 0140) : 120 ATP et 40 lipides.
    for (const [seed, worldSeed, slot] of WORLDS) {
      const report = playFirstSession({
        seed,
        worldSeed,
        slot,
        seconds: FIRST_MINUTES_SECONDS,
        harvests: false,
        tapsWhenShort: 2,
      });
      expect(report.longestWithoutWorkSeconds).toBeLessThanOrEqual(180);
      expect(report.nucleusSeconds[0]).toBeLessThanOrEqual(10 * 60);
    }
  });
});
