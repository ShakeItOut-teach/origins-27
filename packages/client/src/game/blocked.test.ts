import { DAY_MS, MICRO, createPlayer, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { depositBlocked, escortBlocked, placeBlocked, preyBlocked, raidBlocked } from "./blocked";
import { translate } from "./text";

/**
 * Pourquoi une fiche ne peut pas envoyer ses cellules : une raison à la fois, la première qui
 * tient, et `null` quand rien ne l'empêche.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 6 * DAY_MS;
const fr = (key: Parameters<typeof translate>[1]): string => translate("fr", key);

/** Une sortie en cours : les fiches ne regardent que sa présence. */
const BUSY = {} as never;

/** Un joueur qui a des cellules et de l'énergie, sans rien en route. */
function player(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    energy: 50,
    troops: partyOf({ hunter: 3 }),
    resources: { ...base.resources, sugar: 100 * MICRO },
  };
}

describe("attaquer un rival", () => {
  const raid = { ally: false, humanBlock: null, mine: false, closedFor: 0, energy: 5 };

  it("rien ne l'empêche", () => {
    expect(raidBlocked(player(), raid, "fr")).toBeNull();
  });

  it("chaque raison, dans l'ordre", () => {
    const state = player();
    expect(raidBlocked(state, { ...raid, ally: true, humanBlock: "x" }, "fr")).toBe(
      fr("state.ally"),
    );
    expect(raidBlocked(state, { ...raid, humanBlock: "Humain" }, "fr")).toBe("Humain");
    expect(raidBlocked({ ...state, raid: BUSY }, raid, "fr")).toBe(fr("state.oneSortie"));
    expect(raidBlocked({ ...state, raid: BUSY }, { ...raid, mine: true }, "fr")).toBeNull();
    expect(raidBlocked({ ...state, hunt: BUSY }, raid, "fr")).toBe(fr("state.oneSortie"));
    expect(raidBlocked(state, { ...raid, closedFor: 3_600_000 }, "fr")).toMatch(
      /^Sur ses gardes encore /,
    );
    expect(raidBlocked({ ...state, troops: partyOf() }, raid, "fr")).toBe(fr("state.noTroops"));
    expect(raidBlocked({ ...state, energy: 4 }, raid, "fr")).toBe(fr("state.noEnergy"));
  });
});

describe("envoyer une expédition vers un lieu", () => {
  const trip = { mine: false, energy: 5, restingFor: 0 };

  it("rien ne l'empêche, ou la raison qui tient", () => {
    const state = player();
    expect(placeBlocked(state, trip, "fr")).toBeNull();
    expect(placeBlocked({ ...state, expedition: BUSY }, trip, "fr")).toBe(fr("state.oneAtATime"));
    expect(placeBlocked({ ...state, expedition: BUSY }, { ...trip, mine: true }, "fr")).toBe(null);
    expect(placeBlocked(state, { ...trip, restingFor: 90_000 }, "fr")).toMatch(/^Se regarnit · /);
    expect(placeBlocked({ ...state, energy: 1 }, trip, "fr")).toBe(fr("state.noEnergy"));
  });
});

describe("récolter un gisement de l'océan", () => {
  it("rien ne l'empêche, ou la raison qui tient", () => {
    const state = player();
    const trip = { mine: false, energy: 5, zone: state.zone, left: 10 };
    expect(depositBlocked(state, trip, "fr")).toBeNull();
    expect(depositBlocked(state, { ...trip, zone: state.zone + 1 }, "fr")).toBe(
      fr("state.zoneClosed"),
    );
    expect(depositBlocked({ ...state, expedition: BUSY }, trip, "fr")).toBe(fr("state.oneAtATime"));
    expect(depositBlocked(state, { ...trip, left: 0 }, "fr")).toBe(fr("state.depleted"));
    expect(depositBlocked({ ...state, energy: 1 }, trip, "fr")).toBe(fr("state.noEnergy"));
  });
});

describe("chasser une proie", () => {
  const hunt = {
    target: { id: "h:3,4" },
    offer: { energy: 5 },
    order: () => ({ type: "sendHunt" as const }),
  };

  it("rien ne l'empêche, ou la raison qui tient", () => {
    const state = player();
    expect(preyBlocked(state, hunt, "fr")).toBeNull();
    expect(preyBlocked(state, { ...hunt, closed: "Trop haut" }, "fr")).toBe("Trop haut");
    expect(preyBlocked({ ...state, hunt: BUSY }, hunt, "fr")).toBe(fr("state.oneHunt"));
    const mine = { prey: "h:3,4" } as never;
    expect(preyBlocked({ ...state, hunt: mine }, hunt, "fr")).toBeNull();
    expect(preyBlocked({ ...state, raid: BUSY }, hunt, "fr")).toBe(fr("state.oneHunt"));
    const resting = { ...state, placeReadyAt: { "h:3,4": NOW + 90_000 } };
    expect(preyBlocked(resting, hunt, "fr")).toMatch(/^Se regarnit · /);
    expect(preyBlocked({ ...state, troops: partyOf() }, hunt, "fr")).toBe(fr("state.noTroops"));
    expect(preyBlocked({ ...state, energy: 1 }, hunt, "fr")).toBe(fr("state.noEnergy"));
  });
});

describe("pendant un trajet", () => {
  it("aucune fiche n'envoie de cellules, et toutes le disent, comme le moteur", () => {
    const state = player();
    const moving = { ...state, move: { x: 3, y: 4, startsAt: NOW - 1, arrivesAt: NOW + 60_000 } };
    const wait = fr("state.moving");
    const raid = { ally: false, humanBlock: null, mine: false, closedFor: 0, energy: 5 };
    expect(raidBlocked(moving, raid, "fr")).toBe(wait);
    expect(placeBlocked(moving, { mine: false, energy: 5, restingFor: 0 }, "fr")).toBe(wait);
    const deposit = { mine: false, energy: 5, zone: state.zone, left: 10 };
    expect(depositBlocked(moving, deposit, "fr")).toBe(wait);
    for (const order of ["sendHunt", "huntPredator", "tamePredator", "huntLeviathan"] as const) {
      const hunt = {
        target: { id: "h:3,4" },
        offer: { energy: 5 },
        closed: "Trop haut",
        order: () => ({ type: order }),
      };
      expect(preyBlocked(moving, hunt, "fr")).toBe(wait);
    }
    const escort = { trip: 60_000, resolveAt: NOW + 120_000 };
    expect(escortBlocked(moving, escort, "fr")).toBe(wait);
    // Une fois arrivée, la cellule repart comme avant.
    expect(raidBlocked(state, raid, "fr")).toBeNull();
  });
});

describe("défendre un allié", () => {
  it("des renforts déjà partis, ou qui arriveraient après le combat", () => {
    const state = player();
    const inTime = { trip: 60_000, resolveAt: NOW + 120_000 };
    expect(escortBlocked(state, inTime, "fr")).toBeNull();
    expect(escortBlocked({ ...state, escort: BUSY }, inTime, "fr")).toBe(fr("feed.busy"));
    expect(escortBlocked(state, { ...inTime, trip: 180_000 }, "fr")).toBe(fr("feed.tooLate"));
    expect(escortBlocked(state, { ...inTime, trip: null }, "fr")).toBe(fr("feed.tooLate"));
  });
});
