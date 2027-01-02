import { MICRO, advance, createPlayer } from "@o27/core";
import { describe, expect, it, vi } from "vitest";
import type { PlayerState } from "@o27/core";
import { TUTORIALS, tutorialChapter } from "@o27/data";
import {
  FIRST_MINUTES_SECONDS,
  countWaits,
  nextStepOrder,
  noteNucleus,
  playFirstSession,
} from "./first-session";
import { TUTORIALS_DONE } from "./first-steps";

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
        organelles: {
          ...fresh.organelles,
          mitochondrion: 1,
          vacuole: 1,
          cilia: 1,
          ribosome: 1,
          nursery: 1,
        },
        resources: { sugar: 5000 * MICRO, bricks: 5000 * MICRO, proteins: 0 },
      },
      SEASON,
    ).state;
    expect(nextStepOrder(state)).toEqual({ type: "upgrade", organelle: "vacuole" });
  });

  it("rien que le moteur refuserait : sans ressources, pas de prochain pas", () => {
    const fresh = createPlayer(1, SEASON, SEASON, { worldSeed: 10, slot: 4 });
    const poor = { ...fresh, tier: 1, resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(nextStepOrder(poor)).toBeNull();
  });
});

describe("ce que mesure la première session", () => {
  it("le rang du Noyau se note quand son chantier part, pas quand il entre dans la file", () => {
    const fresh = createPlayer(1, SEASON, SEASON, { worldSeed: 10, slot: 4 });
    const work = { endsAt: SEASON + 60_000, durationMs: 60_000, helped: false };
    const queued: PlayerState = {
      ...fresh,
      construction: { organelle: "vacuole", toLevel: 2, ...work },
      buildQueue: [{ organelle: "nucleus", toLevel: 2, paid: { sugar: 0, bricks: 0 } }],
    };
    const seconds: number[] = [];
    noteNucleus(seconds, queued, 100);
    expect(seconds).toEqual([]);
    const started: PlayerState = {
      ...queued,
      construction: { organelle: "nucleus", toLevel: 2, ...work },
      buildQueue: [],
    };
    noteNucleus(seconds, started, 160);
    noteNucleus(seconds, started, 161);
    expect(seconds).toEqual([160]);
  });

  it("tous les tutos des chapitres 0 à 3, les coffres et les gènes sont dans la liste du robot", () => {
    const early = TUTORIALS.filter((tutorial) => tutorialChapter(tutorial) <= 3);
    const known = TUTORIALS_DONE.map(([id]) => id);
    expect([...known].sort()).toEqual(
      [...early.map((tutorial) => tutorial.id), "Heroes", "Mutate"].sort(),
    );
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
      finishes: true,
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
        finishes: true,
      });
      expect(report.fabriqueSeconds).not.toBeNull();
      expect(report.longestIdleSeconds).toBeLessThanOrEqual(180);
      const { chests, build, map, hunt } = report.arrival;
      expect(chests).toBeLessThanOrEqual(5 * 60);
      expect(build).toBeLessThanOrEqual(60);
      expect(map).toBeLessThanOrEqual(5 * 60);
      expect(hunt).toBeLessThanOrEqual(FIRST_MINUTES_SECONDS);
    }
  });

  it.each(WORLDS)(
    "en une heure sans pause, les organites du niveau 2 ne sont pas prêts : son tuto attend (graine %i, monde %i, place %i, ADR 0200)",
    (seed, worldSeed, slot) => {
      const options = { seed, worldSeed, slot, harvests: true, finishes: true };
      const report = playFirstSession({ ...options, seconds: 60 * 60 });
      expect(report.rankOrganellesSeconds).toBeNull();
      expect(report.arrival.hunt).not.toBeNull();
    },
  );

  it("une attente au palier 0 compte aussi", () => {
    const fresh = createPlayer(1, SEASON, SEASON, { worldSeed: 10, slot: 4 });
    expect(fresh).toMatchObject({ tier: 0, construction: null });
    const waits = { withoutWork: 0, idle: 0, longestWithoutWork: 0, longestIdle: 0 };
    for (let second = 0; second < 200; second++) countWaits(waits, fresh, second, false);
    expect(waits).toMatchObject({ longestWithoutWork: 200, longestIdle: 200 });
  });

  it("sans récolte après celle du guide ni « Finir », jamais plus de 3 minutes sans chantier dans les 20 premières minutes", () => {
    // Le prix du Noyau 2 vient du moteur (`levelCost`, ADR 0140) : 120 ATP et 40 lipides.
    for (const [seed, worldSeed, slot] of WORLDS) {
      const report = playFirstSession({
        seed,
        worldSeed,
        slot,
        seconds: FIRST_MINUTES_SECONDS,
        harvests: false,
        finishes: false,
      });
      expect(report.longestWithoutWorkSeconds).toBeLessThanOrEqual(180);
      expect(report.nucleusSeconds[0]).toBeLessThanOrEqual(10 * 60);
    }
  });

  it("sans récolte, « Finir » ne retarde aucun rang du Noyau dans la première heure (ADR 0236)", () => {
    for (const [seed, worldSeed, slot] of WORLDS.slice(0, 2)) {
      const options = {
        seed,
        worldSeed,
        slot,
        seconds: 60 * 60,
        harvests: false,
      };
      const without = playFirstSession({ ...options, finishes: false }).nucleusSeconds;
      const finished = playFirstSession({ ...options, finishes: true }).nucleusSeconds;
      expect(without.length).toBeGreaterThan(1);
      expect(finished.length).toBeGreaterThanOrEqual(without.length);
      without.forEach((second, index) => {
        expect(finished[index]).toBeLessThanOrEqual(second);
      });
    }
  });
});
