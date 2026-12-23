/**
 * La récolte automatique part vers le besoin le plus fort de la cellule : la ressource la moins
 * remplie par rapport à sa réserve d'abord, le lieu le plus proche ensuite (ADR 0099).
 */
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DAY_MS, capacity, createPlayer, placeOffer, visiblePlaces } from "./index";
import type { PlayerState } from "./index";
import { autoHarvest, byNeed } from "./expeditions";
import type { Expedition } from "./types";
import { firstSortie } from "./sorties";

const SEASON = Date.UTC(2026, 0, 1);
const NOW = SEASON + DAY_MS;

function gatherer(fill: { sugar: number; bricks: number }): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const part = (resource: "sugar" | "bricks", share: number): number =>
    Math.floor(capacity(base, resource) * share);
  return {
    ...base,
    tier: 4,
    autoHarvest: true,
    energy: BALANCE.energy.max,
    resources: {
      sugar: part("sugar", fill.sugar),
      bricks: part("bricks", fill.bricks),
      proteins: 0,
    },
  };
}

function lastTrip(state: PlayerState): Expedition {
  const [place] = visiblePlaces(state.worldSeed, state.slot);
  if (place === undefined) throw new Error("lieu attendu");
  return {
    type: "expedition",
    place: place.id,
    kind: place.kind,
    loot: 0,
    energy: 0,
    restMs: 0,
    startedAt: state.now - 60_000,
    returnsAt: state.now,
    cancelled: false,
  };
}

function sentFor(state: PlayerState): string | undefined {
  const place = visiblePlaces(state.worldSeed, state.slot).find(
    (entry) =>
      entry.id === firstSortie(autoHarvest(state, lastTrip(state)).state, "expedition")?.place,
  );
  return place === undefined ? undefined : placeOffer(place).resource;
}

describe("la récolte automatique suit le besoin le plus fort (ADR 0099)", () => {
  it("range les lieux par réserve la moins remplie, sans changer l'ordre à besoin égal", () => {
    const state = gatherer({ sugar: 0.8, bricks: 0.1 });
    const items = ["s1", "b1", "s2", "b2"];
    const resourceOf = (item: string): "sugar" | "bricks" =>
      item.startsWith("s") ? "sugar" : "bricks";
    expect(byNeed(state, items, resourceOf)).toEqual(["b1", "b2", "s1", "s2"]);
    expect(byNeed(gatherer({ sugar: 0.5, bricks: 0.5 }), items, resourceOf)).toEqual(items);
  });

  it("dans la goutte, elle va chercher des briques quand les briques manquent le plus", () => {
    expect(sentFor(gatherer({ sugar: 0.6, bricks: 0 }))).toBe("bricks");
  });

  it("et du sucre quand c'est le sucre qui manque le plus", () => {
    expect(sentFor(gatherer({ sugar: 0, bricks: 0.6 }))).toBe("sugar");
  });

  it("une réserve pleine n'est jamais visée, même si l'autre est presque pleine", () => {
    expect(sentFor(gatherer({ sugar: 1, bricks: 0.95 }))).toBe("bricks");
  });
});
