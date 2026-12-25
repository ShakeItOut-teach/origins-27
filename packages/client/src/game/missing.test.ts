import { DAY_MS, MICRO, capacity, createPlayer, maxLevelOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { lackPath, netRate, shortfalls, storePath, wholeLack } from "./missing";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 6 * DAY_MS;

/** Un joueur qui produit du sucre, sans troupes à nourrir, avec une petite réserve. */
function player(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 8,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 3 },
    resources: { sugar: 50 * MICRO, bricks: 50 * MICRO, proteins: 5 * MICRO },
  };
}

describe("ce qui manque pour payer un prix", () => {
  it("rien quand le joueur a de quoi payer", () => {
    const cost = { sugar: 10 * MICRO, bricks: 10 * MICRO, proteins: MICRO };
    expect(shortfalls(player(), cost)).toEqual([]);
  });

  it("se montre en unités entières, arrondi au-dessus", () => {
    expect(wholeLack(MICRO / 5)).toBe(MICRO);
    expect(wholeLack(3 * MICRO)).toBe(3 * MICRO);
  });

  it("une ressource que la cellule produit : on dit combien de temps attendre", () => {
    const state = player();
    expect(netRate(state, "sugar")).toBeGreaterThan(0);
    const cost = { sugar: 70 * MICRO, bricks: 0, proteins: 0 };
    const [sugar] = shortfalls(state, cost);
    expect(sugar?.resource).toBe("sugar");
    expect(sugar?.missing).toBe(20 * MICRO);
    expect(sugar?.waitMs).toBe(Math.ceil((20 * MICRO) / netRate(state, "sugar")));
  });

  it("les protéines ne se produisent pas : pas d'attente annoncée, il faut chasser", () => {
    const state = player();
    expect(netRate(state, "proteins")).toBe(0);
    const [proteins] = shortfalls(state, { sugar: 0, bricks: 0, proteins: 40 * MICRO });
    expect(proteins).toEqual({ resource: "proteins", missing: 35 * MICRO, waitMs: null });
  });

  it("un prix plus grand que la réserve ne viendra jamais en attendant", () => {
    const state = player();
    const tooBig = capacity(state, "sugar") + MICRO;
    const [sugar] = shortfalls(state, { sugar: tooBig, bricks: 0, proteins: 0 });
    expect(sugar?.waitMs).toBeNull();
  });

  it("des troupes qui mangent tout le sucre : pas d'attente annoncée non plus", () => {
    const base = player();
    const state = { ...base, troops: { ...base.troops, hunter: 5000 } };
    expect(netRate(state, "sugar")).toBeLessThanOrEqual(0);
    const [sugar] = shortfalls(state, { sugar: 70 * MICRO, bricks: 0, proteins: 0 });
    expect(sugar?.waitMs).toBeNull();
  });
});

describe("un producteur en chantier", () => {
  it("le Réticulum qui se bâtit donnera des lipides : la fin du chantier, puis sa production", () => {
    const base = player();
    const state: PlayerState = {
      ...base,
      organelles: { ...base.organelles, ribosome: 0 },
      construction: { organelle: "ribosome", toLevel: 1, endsAt: NOW + 30_000, helped: false },
    };
    expect(netRate(state, "bricks")).toBe(0);
    const cost = { sugar: 0, bricks: 80 * MICRO, proteins: 0 };
    const [bricks] = shortfalls(state, cost);
    const built = { ...state, organelles: { ...state.organelles, ribosome: 1 } };
    expect(bricks?.waitMs).toBe(30_000 + Math.ceil((30 * MICRO) / netRate(built, "bricks")));
  });

  it("un chantier qui ne la produit pas : toujours pas d'attente", () => {
    const base = player();
    const state: PlayerState = {
      ...base,
      organelles: { ...base.organelles, ribosome: 0 },
      construction: { organelle: "cilia", toLevel: 1, endsAt: NOW + 30_000, helped: false },
    };
    const [bricks] = shortfalls(state, { sugar: 0, bricks: 80 * MICRO, proteins: 0 });
    expect(bricks?.waitMs).toBeNull();
  });
});

describe("des troupes qui mangent plus que la production", () => {
  it("un chantier qui ne produit pas d'ATP ne promet rien : pas de « prêt dans » faux", () => {
    const base = player();
    const hungry: PlayerState = {
      ...base,
      troops: { ...base.troops, hunter: 5000 },
      construction: { organelle: "cilia", toLevel: 1, endsAt: NOW + 30_000, helped: false },
    };
    expect(netRate(hungry, "sugar")).toBeLessThanOrEqual(0);
    const [sugar] = shortfalls(hungry, { sugar: 70 * MICRO, bricks: 0, proteins: 0 });
    expect(sugar?.waitMs).toBeNull();
  });
});

describe("par où avoir ce qui manque (G-38)", () => {
  const price = (sugar: number) => ({ sugar, bricks: 0, proteins: 0 });

  it("la réserve suffit, ou la Vacuole est à bâtir, à améliorer, au plus haut", () => {
    const state = player();
    const holding = (vacuole: number): PlayerState => ({
      ...state,
      organelles: { ...state.organelles, vacuole },
    });
    const beyond = price(Number.MAX_SAFE_INTEGER);
    expect(storePath(state, price(capacity(state, "sugar")))).toBeNull();
    expect(storePath(holding(0), beyond)).toEqual({ kind: "store", build: true });
    expect(storePath(state, beyond)).toEqual({ kind: "store", build: false });
    const top = holding(maxLevelOf(state, "vacuole"));
    expect(storePath(top, beyond)).toMatchObject({ kind: "storeTop" });
  });

  it("une ressource qui ne viendra pas : la chasse, l'armée qui mange, l'organite à bâtir, ou rien", () => {
    const state = player();
    const eating = { ...state, troops: { ...state.troops, hunter: 5000 } };
    expect(lackPath(state, { resource: "proteins" })).toEqual({ kind: "hunt" });
    expect(lackPath(eating, { resource: "sugar" })).toEqual({ kind: "eaten" });
    expect(lackPath(state, { resource: "bricks" })).toEqual({
      kind: "build",
      organelle: "ribosome",
    });
    const queued = [{ organelle: "ribosome", toLevel: 1, paid: price(0) }] as const;
    expect(lackPath({ ...state, buildQueue: queued }, { resource: "bricks" })).toEqual({
      kind: "idle",
    });
  });
});
