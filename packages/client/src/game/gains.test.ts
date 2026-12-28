import { describe, expect, it } from "vitest";
import { energyRefill, grainCount, grainOffset, suddenGain, suddenGains } from "./gains";

const UNIT = 1_000_000;

describe("un gain soudain", () => {
  it("n'existe pas quand seule la production fait monter le compteur", () => {
    // 2 par seconde pendant 3 secondes : 6 de plus, tout s'explique.
    expect(suddenGain(100 * UNIT, 106 * UNIT, 3000, (2 * UNIT) / 1000, UNIT)).toBe(0);
    expect(suddenGain(100 * UNIT, 100 * UNIT, 3000, 0, UNIT)).toBe(0);
  });

  it("est ce que la production n'explique pas : un toucher, un coffre, un butin", () => {
    expect(suddenGain(100 * UNIT, 101 * UNIT, 16, 0, UNIT)).toBe(UNIT);
    // 6 viennent de la production, 500 d'un coffre.
    expect(suddenGain(100 * UNIT, 606 * UNIT, 3000, (2 * UNIT) / 1000, UNIT)).toBe(500 * UNIT);
  });

  it("ignore une dépense, une miette, et un arrondi de la production", () => {
    expect(suddenGain(100 * UNIT, 40 * UNIT, 16, 0, UNIT)).toBe(0);
    expect(suddenGain(100 * UNIT, 100 * UNIT + 10, 16, 0, UNIT)).toBe(0);
    // La production donnait 60 ; on en voit 61 : c'est du bruit, pas un gain.
    expect(suddenGain(0, 61 * UNIT, 30_000, (2 * UNIT) / 1000, UNIT)).toBe(0);
  });

  it("ignore un saut d'horloge : au retour d'une absence, rien ne pleut", () => {
    expect(suddenGain(0, 900 * UNIT, 3 * 3_600_000, 0, UNIT)).toBe(0);
    expect(suddenGain(0, 900 * UNIT, -5, 0, UNIT)).toBe(0);
  });
});

describe("le nombre de grains", () => {
  it("grandit avec le gain, sans jamais noyer l'écran", () => {
    // Un toucher du tout début rapporte moins d'une unité : un grain, pas une pluie.
    expect(grainCount(UNIT / 10, UNIT)).toBe(1);
    expect(grainCount(UNIT, UNIT)).toBe(3);
    expect(grainCount(100 * UNIT, UNIT)).toBeGreaterThan(grainCount(5 * UNIT, UNIT));
    expect(grainCount(1e15, UNIT)).toBe(9);
  });
});

describe("les gains soudains de toutes les ressources", () => {
  const ids = ["sugar", "bricks"] as const;
  const before = { sugar: 100 * UNIT, bricks: 50 * UNIT };
  const after = { sugar: 300 * UNIT, bricks: 50 * UNIT };

  it("disent quelle ressource monte d'un coup, et de combien", () => {
    expect(
      suddenGains(ids, {
        before,
        after,
        elapsedMs: 16,
        rateOf: () => 0,
        unit: UNIT,
        chestOpen: false,
      }),
    ).toEqual([{ id: "sugar", gain: 200 * UNIT }]);
  });

  it("se taisent tant qu'un coffre est ouvert : son butin partira quand il se refermera", () => {
    expect(
      suddenGains(ids, {
        before,
        after,
        elapsedMs: 16,
        rateOf: () => 0,
        unit: UNIT,
        chestOpen: true,
      }),
    ).toEqual([]);
  });
});

describe("la place de départ d'un grain", () => {
  it("reste dans le rayon, sans hasard, et change d'un grain au suivant", () => {
    const places = Array.from({ length: 40 }, (_, serial) => grainOffset(serial + 1, 18));
    for (const place of places) expect(Math.hypot(place.x, place.y)).toBeLessThanOrEqual(18);
    expect(grainOffset(7, 18)).toEqual(grainOffset(7, 18));
    for (let index = 1; index < places.length; index++) {
      expect(places[index]).not.toEqual(places[index - 1]);
    }
  });
});

describe("l'énergie qui se remplit pendant la première heure", () => {
  const low = { energy: 3, refills: true };
  const full = { energy: 10, refills: true };
  const frame = { elapsedMs: 16, chestOpen: false };

  it("vole jusqu'à sa jauge, à chaque remplissage et à la fin de l'heure", () => {
    expect(energyRefill(low, full, frame)).toBe(7);
    expect(energyRefill(low, { ...full, refills: false }, frame)).toBe(7);
  });

  it("rien pour une dépense, sous un coffre ouvert, ni pour un point qui revient après l'heure", () => {
    expect(energyRefill(full, low, frame)).toBe(0);
    expect(energyRefill(low, full, { ...frame, chestOpen: true })).toBe(0);
    expect(energyRefill({ energy: 3, refills: false }, { energy: 4, refills: false }, frame)).toBe(
      0,
    );
  });

  it("vole aussi quand un envoi rouvre l'heure en pause, jamais pour un point ordinaire", () => {
    const paused = { energy: 3, refills: false };
    expect(energyRefill(paused, full, frame)).toBe(7);
    expect(energyRefill(paused, { energy: 4, refills: false }, frame)).toBe(0);
    expect(energyRefill(paused, full, { ...frame, elapsedMs: 3 * 3_600_000 })).toBe(0);
  });

  it("rien au retour d'une absence, comme pour les ressources", () => {
    expect(energyRefill(low, full, { ...frame, elapsedMs: 3 * 3_600_000 })).toBe(0);
  });
});
