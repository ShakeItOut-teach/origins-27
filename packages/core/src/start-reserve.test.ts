import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DAY_MS, advance, capacity, createPlayer, productionRate } from "./index";
import type { PlayerState } from "./index";
import { byNeed } from "./expeditions";

const SEASON = 1_800_000_000_000;
const HOUR_MS = 3_600_000;
const NIGHT_MS = BALANCE.startReserve.hours * HOUR_MS;
/** Le minuit qui clôt le dernier jour de la réserve de départ. */
const ENDS_AT = SEASON + BALANCE.startReserve.lastDay * DAY_MS;

/** Une cellule qui produit beaucoup et range peu : sa réserve ordinaire tient moins d'une nuit. */
function producer(now: number, sugar = 0): PlayerState {
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 4,
    organelles: { ...base.organelles, mitochondrion: 8, ribosome: 6, vacuole: 2 },
    resources: { ...base.resources, sugar },
  };
}

/** La réserve ordinaire de la même cellule : celle qu'elle a une fois la réserve de départ finie. */
function ordinary(state: PlayerState, resource: "sugar" | "bricks" | "proteins"): number {
  return capacity({ ...state, now: ENDS_AT }, resource);
}

describe("la réserve de départ (ADR 0141)", () => {
  it("les premiers jours, la réserve garde en plus une nuit de production de sucre et de briques", () => {
    const state = producer(SEASON + 2 * DAY_MS);
    for (const resource of ["sugar", "bricks"] as const) {
      const night = productionRate(state, resource) * NIGHT_MS;
      expect(night).toBeGreaterThan(0);
      expect(capacity(state, resource)).toBe(ordinary(state, resource) + night);
    }
  });

  it("les protéines ne se produisent pas : leur réserve ne change pas", () => {
    const state = producer(SEASON + 2 * DAY_MS);
    expect(capacity(state, "proteins")).toBe(ordinary(state, "proteins"));
  });

  it("chaque niveau de Vacuole agrandit la réserve autant qu'après le jour 10", () => {
    const state = producer(SEASON + 2 * DAY_MS);
    const bigger = { ...state, organelles: { ...state.organelles, vacuole: 3 } };
    const added = capacity(bigger, "sugar") - capacity(state, "sugar");
    expect(added).toBeGreaterThan(0);
    expect(added).toBe(ordinary(bigger, "sugar") - ordinary(state, "sugar"));
  });

  it("elle vaut jusqu'à la dernière milliseconde du jour 10, plus au premier instant du jour 11", () => {
    const last = producer(ENDS_AT - 1);
    expect(capacity(last, "sugar")).toBe(
      ordinary(last, "sugar") + productionRate(last, "sugar") * NIGHT_MS,
    );
    const next = producer(ENDS_AT);
    expect(capacity(next, "sugar")).toBeLessThan(capacity(last, "sugar"));
    expect(BALANCE.startReserve.lastDay).toBe(10);
  });

  it("la nuit, la production s'entasse au-delà de la réserve ordinaire, sans rien perdre", () => {
    // Le joueur part dormir le jour 3 à 22 h, réserve vide, et revient sept heures plus tard.
    const evening = producer(SEASON + 2 * DAY_MS + 22 * HOUR_MS);
    const morning = advance(evening, evening.now + NIGHT_MS).state;
    const made = productionRate(evening, "sugar") * NIGHT_MS;
    expect(morning.resources.sugar).toBeGreaterThan(ordinary(evening, "sugar"));
    expect(morning.resources.sugar).toBe(made);
  });

  it("au jour 11, un stock au-dessus du nouveau plafond est gardé, la production s'arrête", () => {
    const night = producer(ENDS_AT - HOUR_MS);
    const full = { ...night, resources: { ...night.resources, sugar: capacity(night, "sugar") } };
    expect(full.resources.sugar).toBeGreaterThan(ordinary(full, "sugar"));
    // Une heure avant minuit, puis trois heures après : rien n'est retiré, rien ne s'ajoute.
    const after = advance(full, ENDS_AT + 3 * HOUR_MS).state;
    expect(after.resources.sugar).toBe(full.resources.sugar);
    // Une fois le sucre dépensé, la production reprend jusqu'au plafond ordinaire.
    const spent = { ...after, resources: { ...after.resources, sugar: 0 } };
    const later = advance(spent, spent.now + HOUR_MS).state;
    const hour = productionRate(spent, "sugar") * HOUR_MS;
    expect(later.resources.sugar).toBe(Math.min(hour, capacity(spent, "sugar")));
    expect(later.resources.sugar).toBeGreaterThan(0);
  });

  it("la récolte automatique mesure ce qui manque à la réserve ordinaire, pas à la réserve de départ", () => {
    // Autant de sucre que de briques par rapport à la réserve ordinaire : l'ordre reçu est gardé,
    // même si la réserve de départ grandit plus pour l'un que pour l'autre.
    const base = producer(SEASON + 2 * DAY_MS);
    const half = (resource: "sugar" | "bricks") => Math.floor(ordinary(base, resource) / 2);
    const state = {
      ...base,
      resources: { ...base.resources, sugar: half("sugar"), bricks: half("bricks") },
    };
    const night = (resource: "sugar" | "bricks") =>
      capacity(state, resource) - ordinary(state, resource);
    expect(night("sugar")).not.toBe(night("bricks"));
    const items = ["b", "s"] as const;
    expect(byNeed(state, items, (item) => (item === "s" ? "sugar" : "bricks"))).toEqual(["b", "s"]);
    expect(
      byNeed(state, ["s", "b"] as const, (item) => (item === "s" ? "sugar" : "bricks")),
    ).toEqual(["s", "b"]);
  });

  it("avancer en une fois ou heure par heure, à travers minuit du jour 10, donne le même état", () => {
    const start = producer(ENDS_AT - 5 * HOUR_MS);
    const once = advance(start, ENDS_AT + 5 * HOUR_MS).state;
    let step = start;
    for (let hour = 1; hour <= 10; hour++) step = advance(step, start.now + hour * HOUR_MS).state;
    expect(step.resources).toEqual(once.resources);
  });
});
