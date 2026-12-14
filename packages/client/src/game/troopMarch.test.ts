import { createPlayer, oceanPredators, oceanRivals } from "@o27/core";
import type { Hunt, PlayerState, Raid, Rival } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { MOVING_MAX, movingThings } from "./livingTroops";
import {
  CLASH_BACK,
  HOME_CLEAR,
  LOSS_FADE_MS,
  MARCH_MAX,
  marchMotion,
  marchSpot,
  marchTroops,
  playerMarches,
} from "./troopMarch";
import type { March } from "./troopMarch";

/** Les cellules filles en route sur la carte (ADR 0107, choix 10A, 11A, 13A). */
const START = 1_800_000_000_000;
const base = createPlayer(7, START, START + 20 * 86_400_000);
/** L'instant de la partie : le vingtième jour de la saison. */
const T0 = base.now;
const nothing = new Map<string, Rival>();
const none = Object.fromEntries(TROOP_IDS.map((id) => [id, 0])) as Record<TroopId, number>;
const party = { ...none, hunter: 5, armored: 9, swift: 2, toxic: 1 };

/** Partie à `T0 - 1 s`, au contact à `T0 + 1 s`, combat réglé à `T0 + 2 s`, rentrée à `T0 + 4 s`. */
const leg = {
  kind: "soft" as const,
  power: 10,
  proteins: 0,
  energy: 0,
  restMs: 0,
  party,
  startedAt: T0 - 1000,
  arrivesAt: T0 + 1000,
  resolveAt: T0 + 2000,
  returnsAt: T0 + 4000,
  outcome: null,
  cancelled: false,
};

const fought = (won: boolean, losses: Partial<Record<TroopId, number>>) => ({
  won,
  struck: false,
  losses: { ...none, ...losses },
});

const hunting = (now: number, hunt: Partial<Hunt> = {}): PlayerState => {
  const [predator] = oceanPredators(base.worldSeed, base.now);
  if (predator === undefined) throw new Error("aucun prédateur");
  return { ...base, now, hunt: { ...leg, prey: predator.id, ...hunt } };
};

const only = (state: PlayerState): March => {
  const [march] = playerMarches(state, nothing);
  if (march === undefined) throw new Error("aucun groupe en route");
  return march;
};

describe("le groupe en route", () => {
  it("montre au plus trois sortes, les plus nombreuses d'abord", () => {
    expect(marchTroops(party)).toEqual(["armored", "hunter", "swift", "toxic"]);
    expect(only(hunting(T0)).troops).toEqual(["armored", "hunter", "swift"]);
    expect(only(hunting(T0)).troops).toHaveLength(MARCH_MAX);
  });

  it("à l'aller, au choc, puis au retour", () => {
    expect(only(hunting(T0)).phase).toBe("out");
    expect(only(hunting(T0)).reach).toBe(0.5);
    expect(only(hunting(T0 + 1500)).phase).toBe("fight");
    expect(only(hunting(T0 + 1500)).reach).toBe(1);
    const back = only(hunting(T0 + 3000, { outcome: fought(true, {}) }));
    expect(back.phase).toBe("back");
    expect(back.reach).toBeLessThan(1);
    // Rappelée avant le contact : elle rentre, sans combat.
    expect(only(hunting(T0, { cancelled: true })).phase).toBe("back");
  });

  it("après le combat : les sortes perdues s'effacent, les survivantes rentrent avec le butin", () => {
    const outcome = fought(true, { armored: 9, hunter: 2 });
    const back = only(hunting(T0 + 2500, { outcome }));
    // Parmi les trois sortes montrées à l'aller : jamais une quatrième au retour.
    expect(back.troops).toEqual(["hunter", "swift"]);
    expect(back.lost).toEqual(["armored"]);
    expect(back.troops.length + back.lost.length).toBeLessThanOrEqual(MARCH_MAX);
    expect(back.since).toBe(500);
    expect(back.loot).toBe(true);
    // Passé le temps de l'effacement, les pertes ne sont plus montrées.
    expect(only(hunting(T0 + 2000 + LOSS_FADE_MS, { outcome })).lost).toEqual([]);
  });

  it("vaincu, le groupe rentre sans butin ; tout perdu, il n'y a plus que les pertes", () => {
    expect(only(hunting(T0 + 2500, { outcome: fought(false, { hunter: 1 }) })).loot).toBe(false);
    const wiped = only(hunting(T0 + 2500, { outcome: fought(true, party) }));
    expect(wiped.troops).toEqual([]);
    expect(wiped.lost).toEqual(["armored", "hunter", "swift"]);
    expect(wiped.loot).toBe(false);
  });

  it("une attaque va vers le rival visé ; un rival hors de vue, une récolte : aucun groupe", () => {
    const [rival] = oceanRivals(base);
    if (rival === undefined) throw new Error("aucun rival");
    const raid: Raid = { ...leg, rival: rival.id, sugar: 0, bricks: 0 };
    const state = { ...base, now: T0, raid };
    const [march] = playerMarches(state, new Map([[rival.id, rival]]));
    expect(march?.kind).toBe("raid");
    expect(march?.to).toEqual(rival);
    expect(playerMarches(state, nothing)).toEqual([]);
    expect(playerMarches(base, nothing)).toEqual([]);
  });
});

describe("le budget du téléphone (charte G-54)", () => {
  const march = (troops: TroopId[], phase: March["phase"] = "out"): March => ({
    kind: "hunt",
    to: { x: 0, y: 0 },
    reach: 0.5,
    phase,
    troops,
    lost: [],
    since: 0,
    loot: false,
  });

  it("chaque silhouette nage tant que le total reste dans les 12 choses qui bougent", () => {
    const motion = marchMotion([march(["hunter", "armored", "swift"])]);
    expect([...motion.values()]).toEqual(["swim", "swim", "swim"]);
  });

  it("jamais plus de 12 : au-delà, elles battent seulement, puis se tiennent", () => {
    const many = [
      march(["hunter", "armored", "swift"], "fight"),
      { ...march(TROOP_IDS.slice(3, 6)), kind: "raid" as const, lost: TROOP_IDS.slice(6, 9) },
    ];
    const motion = marchMotion(many);
    const moving = [...motion.entries()].reduce(
      (sum, [key, alive]) => sum + movingThings(key.split(":")[1] as TroopId, alive),
      1 + 3,
    );
    expect(moving).toBeLessThanOrEqual(MOVING_MAX);
    expect(motion.size).toBe(6);
  });
});

describe("la cellule n'est jamais cachée", () => {
  const going = (reach: number): March => ({
    kind: "hunt",
    to: { x: 10, y: 0 },
    reach,
    phase: "out",
    troops: ["hunter"],
    lost: [],
    since: 0,
    loot: false,
  });

  // La carte visible fait 10 cases : le groupe va à 10 cases de la cellule.
  const home = { x: 0, y: 0 };
  const span = 10;

  it("le groupe ne se dessine pas tout près de la cellule, puis suit son trajet", () => {
    expect(marchSpot(going(HOME_CLEAR * 0.9), home, span)).toBeNull();
    expect(marchSpot(going(0.5), home, span)).toEqual({ x: 5, y: 0, ux: 1, uy: 0 });
    // De plus loin, la même distance tient dans moins d'écran : le groupe s'efface.
    expect(marchSpot(going(0.5), home, 5 / HOME_CLEAR + 1)).toBeNull();
    expect(marchSpot({ ...going(1), to: home }, home, span)).toBeNull();
  });

  it("il se tient toujours avant sa cible, pour qu'on puisse toucher la proie", () => {
    for (const phase of ["out", "fight", "back"] as const) {
      const spot = marchSpot({ ...going(1), phase }, home, span);
      expect(spot?.x).toBeCloseTo(10 - CLASH_BACK * span);
      expect(spot?.y).toBe(0);
    }
    // Une proie toute proche : reculé, il cacherait la cellule ; il ne se dessine pas.
    const near = { x: (HOME_CLEAR + CLASH_BACK) * span * 0.9, y: 0 };
    expect(marchSpot({ ...going(1), phase: "fight", to: near }, home, span)).toBeNull();
  });
});
