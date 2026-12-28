import {
  DAY_MS,
  MICRO,
  applyOrder,
  createPlayer,
  humanCard,
  nearRivals,
  partyOf,
  visiblePlaces,
  visiblePrey,
  reachableRivals,
  withCrowd,
  sortieSlots,
  sortieTo,
} from "@o27/core";
import type { Escort, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  depositBlocked,
  escortBlocked,
  outOfReach,
  placeBlocked,
  preyBlocked,
  raidBlocked,
} from "./blocked";
import { fillText, formatDuration, translate } from "./text";
import { tutorialText } from "./tutorial";

/**
 * Pourquoi une fiche ne peut pas envoyer ses cellules : une raison à la fois, la première qui
 * tient, et `null` quand rien ne l'empêche.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 6 * DAY_MS;
const fr = (key: Parameters<typeof translate>[1]): string => translate("fr", key);

const NO_TROOPS = tutorialText(fr("state.noTroops"), fr);

const noEnergy = (missing: number): string =>
  fillText(fr("state.noEnergyFor"), {
    t: formatDuration(missing * BALANCE.energy.regenSeconds * 1000, "fr"),
  });

const WORLD = { worldSeed: 27, slot: 4 };

/** Un joueur du palier 6 qui a des cellules et de l'énergie, sans rien en route. */
function player(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, WORLD);
  return {
    ...base,
    tier: 6,
    energy: 50,
    energyAt: NOW,
    firstHour: null,
    troops: partyOf({ hunter: 3 }),
    resources: { sugar: 5_000 * MICRO, bricks: 5_000 * MICRO, proteins: 100 * MICRO },
  };
}

/** La partie après un vrai ordre du moteur. */
function after(state: PlayerState, order: Order): PlayerState {
  const result = applyOrder(state, order, state.now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

function first<T>(list: readonly T[]): T {
  const found = list[0];
  if (found === undefined) throw new Error("cible attendue");
  return found;
}

const [PLACE = "", PLACE_2 = "", PLACE_3 = "", PLACE_4 = ""] = visiblePlaces(
  WORLD.worldSeed,
  WORLD.slot,
).map((place) => place.id);
const [PREY = "", PREY_2 = ""] = visiblePrey(WORLD.worldSeed, WORLD.slot).map((prey) => prey.id);
// Au palier 6, les rivaux sont ceux de l'océan ; un rival simulé, que le moteur juge seul.
const RIVAL = first(reachableRivals(player()).filter((rival) => !rival.human)).id;
const ONE = partyOf({ hunter: 1 });

/** Une expédition, une chasse ou une attaque vraiment parties. */
const out = {
  expedition: (state: PlayerState) => after(state, { type: "sendExpedition", place: PLACE }),
  hunt: (state: PlayerState) => after(state, { type: "sendHunt", prey: PREY, party: ONE }),
  raid: (state: PlayerState) => after(state, { type: "sendRaid", rival: RIVAL, party: ONE }),
};

const back = (at: number, now: number): string => formatDuration(at - now, "fr");

function allOut(state: PlayerState): PlayerState {
  return after(out.raid(out.hunt(state)), { type: "sendExpedition", place: PLACE_2 });
}

function fullText(state: PlayerState): string {
  return fillText(fr("state.sortiesFull"), {
    n: BALANCE.sorties.places,
    t: back(sortieSlots(state).nextBackAt ?? 0, state.now),
  });
}

function sameText(state: PlayerState, target: string): string {
  return fillText(fr("state.sameTarget"), {
    t: back(sortieTo(state, target)?.returnsAt ?? 0, state.now),
  });
}

/** Des renforts partis défendre un allié (le serveur seul les accepte : la partie les porte). */
function escorting(state: PlayerState): PlayerState {
  const escort: Escort = {
    attack: "00000000-0000-4000-8000-000000000001",
    slot: 5,
    party: ONE,
    startedAt: NOW,
    arrivesAt: NOW + 60_000,
    returnsAt: null,
    losses: partyOf(),
    held: false,
  };
  return { ...state, escort };
}

describe("attaquer un rival", () => {
  const raid = { rival: RIVAL, ally: false, humanBlock: null, closedFor: 0, energy: 5 };

  it("rien ne l'empêche", () => {
    expect(raidBlocked(player(), raid, "fr")).toBeNull();
  });

  it("un allié : le refus dit comment avancer vers lui (G-38)", () => {
    const said = (lang: "fr" | "en") => raidBlocked(player(), { ...raid, ally: true }, lang);
    expect(said("fr")).toContain("touchez une case libre");
    expect(said("en")).toContain("tap a free spot");
  });

  it("chaque raison, dans l'ordre", () => {
    const state = player();
    expect(raidBlocked(state, { ...raid, ally: true, humanBlock: "x" }, "fr")).toBe(
      fr("state.ally"),
    );
    expect(raidBlocked(state, { ...raid, humanBlock: "Humain" }, "fr")).toBe("Humain");
    expect(raidBlocked(out.hunt(state), raid, "fr")).toBeNull();
    expect(raidBlocked(out.expedition(state), raid, "fr")).toBeNull();
    const sent = out.raid(state);
    expect(raidBlocked(sent, raid, "fr")).toBe(sameText(sent, RIVAL));
    const full = allOut(state);
    expect(raidBlocked(full, { ...raid, rival: "o:1" }, "fr")).toBe(fullText(full));
    expect(raidBlocked(state, { ...raid, closedFor: 119 * 60_000 }, "fr")).toBe(
      "Sur ses gardes encore 1 h 59",
    );
    expect(raidBlocked({ ...state, troops: partyOf() }, raid, "fr")).toBe(NO_TROOPS);
    expect(raidBlocked({ ...state, energy: 4 }, raid, "fr")).toBe(noEnergy(1));
  });
});

/** Le joueur, avec pour plus proche voisin une espèce humaine du palier donné. */
function besideHuman(tier: number): { state: PlayerState; id: string } {
  const me = player();
  const near = first(nearRivals(me));
  const born = createPlayer(8, SEASON, NOW, {
    worldSeed: WORLD.worldSeed,
    slot: Number(near.id.slice(2)),
  });
  const card = humanCard({ ...born, tier, troops: partyOf({ hunter: 20 }), shieldUntil: 0 });
  return { state: withCrowd(me, { cards: [card] }), id: near.id };
}

/**
 * Demande du propriétaire du 10/12/2026 : le tuto « Attaquer » l'a mené vers une espèce encore
 * jeune, qu'on n'attaque pas avant le palier 6. « Même problème […] on est bloqué. »
 */
describe("un rival hors d'atteinte, qu'aucun tuto ne montre", () => {
  const rival = (state: PlayerState, id: string) => {
    const found = nearRivals(state).find((one) => one.id === id);
    if (found === undefined) throw new Error("rival attendu");
    return found;
  };

  it("un organisme simulé s'attaque, sauf tant qu'il est sur ses gardes", () => {
    const state = player();
    const organism = rival(state, RIVAL);
    expect(organism.human).toBe(false);
    expect(outOfReach(state, organism)).toBe(false);
    const wary = { ...state, placeReadyAt: { [RIVAL]: NOW + 3_600_000 } };
    expect(outOfReach(wary, organism)).toBe(true);
  });

  it("une espèce humaine trop jeune (avant le palier 6) est hors d'atteinte", () => {
    const young = besideHuman(5);
    const human = rival(young.state, young.id);
    expect(human.human).toBe(true);
    expect(outOfReach(young.state, human)).toBe(true);
    const grown = besideHuman(6);
    expect(outOfReach(grown.state, rival(grown.state, grown.id))).toBe(false);
  });
});

describe("envoyer une expédition vers un lieu", () => {
  const trip = { place: PLACE, energy: 5, restingFor: 0 };

  it("rien ne l'empêche, ou la raison qui tient", () => {
    const state = player();
    expect(placeBlocked(state, trip, "fr")).toBeNull();
    const away = out.expedition(state);
    expect(placeBlocked(away, trip, "fr")).toBe(sameText(away, PLACE));
    expect(placeBlocked(away, { ...trip, place: PLACE_2 }, "fr")).toBeNull();
    expect(placeBlocked(state, { ...trip, restingFor: 90_000 }, "fr")).toMatch(/^Se regarnit · /);
    expect(placeBlocked({ ...state, energy: 1 }, trip, "fr")).toBe(noEnergy(4));
  });
});

describe("trois places, récoltes, chasses et attaques mélangées", () => {
  const send = (place: string): Order => ({ type: "sendExpedition", place });

  it("trois récoltes partent ensemble ; la quatrième attend le prochain retour, et le dit", () => {
    const two = after(after(player(), send(PLACE)), send(PLACE_2));
    const next = { place: PLACE_3, energy: 5, restingFor: 0 };
    expect(placeBlocked(two, next, "fr")).toBeNull();
    const three = after(two, send(PLACE_3));
    const refusal = placeBlocked(three, { ...next, place: PLACE_4 }, "fr");
    expect(refusal).toBe(fullText(three));
    expect(refusal).toContain(String(BALANCE.sorties.places));
    expect(applyOrder(three, send(PLACE_4), three.now)).toMatchObject({ error: "sortiesFull" });
  });

  it("toutes les cellules filles en route : la fiche dit quand un groupe rentre", () => {
    const state = player();
    const sent = after(state, { type: "sendHunt", prey: PREY, party: state.troops });
    const text = fillText(fr("state.allOut"), {
      t: back(sortieTo(sent, PREY)?.returnsAt ?? 0, sent.now),
    });
    const raid = { rival: RIVAL, ally: false, humanBlock: null, closedFor: 0, energy: 5 };
    expect(raidBlocked(sent, raid, "fr")).toBe(text);
    const hunt = {
      target: { id: PREY_2 },
      offer: { energy: 5 },
      order: () => ({ type: "sendHunt" as const }),
    };
    expect(preyBlocked(sent, hunt, "fr")).toBe(text);
  });
});

describe("plus une cellule au nid", () => {
  const raid = { rival: RIVAL, ally: false, humanBlock: null, closedFor: 0, energy: 5 };
  const hunt = {
    target: { id: PREY_2 },
    offer: { energy: 5 },
    order: () => ({ type: "sendHunt" as const }),
  };
  const both = (state: PlayerState): (string | null)[] => [
    raidBlocked(state, raid, "fr"),
    preyBlocked(state, hunt, "fr"),
  ];

  it("toutes les cellules chez un allié : la fiche dit d'attendre leur retour", () => {
    const { escort, ...rest } = escorting({ ...player(), troops: partyOf() });
    if (escort === null) throw new Error("renfort attendu");
    const guarding = fr("state.allGuarding");
    expect(both({ ...rest, escort })).toEqual([guarding, guarding]);
    const returning = { ...escort, returnsAt: NOW + 120_000 };
    const text = fillText(fr("state.allOut"), { t: back(NOW + 120_000, NOW) });
    expect(both({ ...rest, escort: returning })).toEqual([text, text]);
    const lost = { ...returning, losses: escort.party };
    expect(both({ ...rest, escort: lost })).toEqual([NO_TROOPS, NO_TROOPS]);
  });

  it("une partie enfermée, le reste en route : la fiche dit le plus tôt des deux", () => {
    const start = player();
    const sent = after(start, { type: "sendHunt", prey: PREY, party: start.troops });
    const returnsAt = sortieTo(sent, PREY)?.returnsAt ?? 0;
    const price = { sugar: 1, bricks: 1, proteins: 1 };
    const pair = { troop: "hunter", into: "toxic" } as const;
    const lot = { ...pair, count: 2, remaining: 2, at: NOW, price };
    const mixed = (nextAt: number): PlayerState => ({ ...sent, splicing: { nextAt, lots: [lot] } });
    const inTime = { trip: 60_000, resolveAt: NOW + 120_000 };
    const all = (state: PlayerState) => [...both(state), escortBlocked(state, inTime, "fr")];
    const said = (at: number) => fillText(fr("state.outOrSplicing"), { t: back(at, NOW) });
    expect(new Set(all(mixed(returnsAt + 3 * 3_600_000)))).toEqual(new Set([said(returnsAt)]));
    expect(new Set(all(mixed(NOW + 5000)))).toEqual(new Set([said(NOW + 5000)]));
    expect(said(NOW + 5000)).not.toBe(said(returnsAt));
    expect(said(returnsAt)).not.toMatch(/Toutes/);
  });

  it("toutes dans une attaque dont le résultat tarde : la fiche ne promet pas un retour passé", () => {
    const state = player();
    const sent = after(state, { type: "sendRaid", rival: RIVAL, party: state.troops });
    const late = (sortieTo(sent, RIVAL)?.returnsAt ?? 0) + 1000;
    expect(preyBlocked({ ...sent, now: late }, hunt, "fr")).toBe(fr("versus.waiting"));
  });
});

describe("récolter un gisement de l'océan", () => {
  it("rien ne l'empêche, ou la raison qui tient", () => {
    const state = player();
    const trip = { deposit: "d:1", energy: 5, zone: state.zone, left: 10 };
    expect(depositBlocked(state, trip, "fr")).toBeNull();
    expect(depositBlocked(state, { ...trip, zone: state.zone + 1 }, "fr")).toBe(
      fr("state.zoneClosed"),
    );
    expect(depositBlocked(out.expedition(state), trip, "fr")).toBeNull();
    const full = allOut(state);
    expect(depositBlocked(full, trip, "fr")).toBe(fullText(full));
    expect(depositBlocked(state, { ...trip, left: 0 }, "fr")).toBe(fr("state.depleted"));
    expect(depositBlocked({ ...state, energy: 1 }, trip, "fr")).toBe(noEnergy(4));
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
    expect(preyBlocked(out.hunt(state), hunt, "fr")).toBeNull();
    expect(preyBlocked(out.raid(state), hunt, "fr")).toBeNull();
    const sent = out.hunt(state);
    expect(preyBlocked(sent, { ...hunt, target: { id: PREY } }, "fr")).toBe(sameText(sent, PREY));
    const full = allOut(state);
    expect(preyBlocked(full, hunt, "fr")).toBe(fullText(full));
    const resting = { ...state, placeReadyAt: { "h:3,4": NOW + 90_000 } };
    expect(preyBlocked(resting, hunt, "fr")).toMatch(/^Se regarnit · /);
    expect(preyBlocked({ ...state, troops: partyOf() }, hunt, "fr")).toBe(NO_TROOPS);
    expect(preyBlocked({ ...state, energy: 1 }, hunt, "fr")).toBe(noEnergy(4));
  });
});

describe("pendant un trajet", () => {
  it("aucune fiche n'envoie de cellules, et toutes le disent, comme le moteur", () => {
    const state = player();
    const moving = { ...state, move: { x: 3, y: 4, startsAt: NOW - 1, arrivesAt: NOW + 60_000 } };
    const wait = fr("state.moving");
    const raid = { rival: RIVAL, ally: false, humanBlock: null, closedFor: 0, energy: 5 };
    expect(raidBlocked(moving, raid, "fr")).toBe(wait);
    expect(placeBlocked(moving, { place: PLACE, energy: 5, restingFor: 0 }, "fr")).toBe(wait);
    const deposit = { deposit: "d:1", energy: 5, zone: state.zone, left: 10 };
    expect(depositBlocked(moving, deposit, "fr")).toBe(wait);
    for (const order of ["sendHunt", "huntPredator", "huntLeviathan"] as const) {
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
    expect(escortBlocked(escorting(state), inTime, "fr")).toBe(fr("feed.busy"));
    expect(escortBlocked(state, { ...inTime, trip: 180_000 }, "fr")).toBe(fr("feed.tooLate"));
    expect(escortBlocked(state, { ...inTime, trip: null }, "fr")).toBe(fr("state.zoneClosed"));
  });

  it("sans cellule à la maison : à naître, ou toutes en route ; la zone passe devant", () => {
    const state = { ...player(), troops: partyOf() };
    const inTime = { trip: 60_000, resolveAt: NOW + 120_000 };
    expect(escortBlocked(state, inTime, "fr")).toBe(NO_TROOPS);
    expect(escortBlocked(state, { ...inTime, trip: null }, "fr")).toBe(fr("state.zoneClosed"));
    const away = after(player(), { type: "sendRaid", rival: RIVAL, party: player().troops });
    const returnsAt = sortieTo(away, RIVAL)?.returnsAt ?? 0;
    expect(escortBlocked(away, inTime, "fr")).toBe(
      fillText(fr("state.allOut"), { t: back(returnsAt, NOW) }),
    );
  });

  it("sans aucune cellule fille, la fiche dit où en faire naître", () => {
    const nursery = fr("organelle.nursery.name");
    expect(NO_TROOPS).toContain(nursery);
    expect(NO_TROOPS).not.toContain("{");
    expect(
      tutorialText(translate("en", "state.noTroops"), (key) => translate("en", key)),
    ).toContain(translate("en", "organelle.nursery.name"));
  });
});
