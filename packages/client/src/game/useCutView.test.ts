import { describe, expect, it } from "vitest";
import { nextViewport, shouldLand } from "./useCutView";

/** La coupe se pose sur votre cellule (ADR 0143) : une fois par clé, jamais cachée. */
describe("l'atterrissage de la coupe", () => {
  it("montrée et pas encore posée pour cette clé (votre zone, votre case) : elle se pose", () => {
    expect(shouldLand(false, null, "3:12")).toBe(true);
    expect(shouldLand(false, "3:12", "4:9")).toBe(true);
  });

  it("déjà posée pour cette clé, ou cachée : elle ne bouge pas", () => {
    expect(shouldLand(false, "3:12", "3:12")).toBe(false);
    expect(shouldLand(true, null, "3:12")).toBe(false);
  });
});

/**
 * La taille de la coupe (T1-45, T1-213) : la coupe ne se pose qu'une fois mesurée montrée, à son
 * vrai zoom de départ ; cachée, elle garde sa taille, pour que rien ne la fasse se reposer.
 */
describe("la taille de la coupe", () => {
  const start = { width: 375, height: 600, measured: false };

  it("pas encore mesurée : rien ne s'y pose ; la première vraie mesure la mesure", () => {
    expect(start.measured).toBe(false);
    expect(nextViewport(start, 1280, 800)).toEqual({ width: 1280, height: 800, measured: true });
    // Même à la taille de départ, une vraie mesure compte.
    expect(nextViewport(start, 375, 600).measured).toBe(true);
  });

  it("cachée (lue 0 × 0), elle garde sa dernière taille, à l'identique", () => {
    const wide = nextViewport(start, 1280, 800);
    expect(nextViewport(wide, 0, 0)).toBe(wide);
    expect(nextViewport(start, 0, 0)).toBe(start);
  });

  it("une même taille ne change rien ; une autre largeur est suivie", () => {
    const wide = nextViewport(start, 600, 800);
    expect(nextViewport(wide, 600, 800)).toBe(wide);
    expect(nextViewport(wide, 960, 800)).toEqual({ width: 960, height: 800, measured: true });
  });
});
