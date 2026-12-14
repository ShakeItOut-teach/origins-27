import {
  createPlayer,
  oceanEvents,
  oceanPredators,
  oceanRivals,
  playerCell,
  playerDeposits,
  seasonDay,
  seenOrganisms,
} from "@o27/core";
import type { Hunt, IncomingRaid, PlayerState, Raid, Rival } from "@o27/core";
import { describe, expect, it } from "vitest";
import { sceneOrganisms, sceneTrails } from "./oceanScene";

/** Ce que l'océan dessine autour du joueur : les organismes vus et les trajets en cours. */
const T0 = 1_800_000_000_000;
const DAY = 86_400_000;
const base = createPlayer(7, T0, T0 + 20 * DAY);
const day = seasonDay(base, base.now);
const home = playerCell(base);
const rivals = oceanRivals(base);
const nothing = new Map<string, Rival>();

/** Une attaque ou une chasse partie il y a une seconde, qui arrive dans une seconde. */
const leg = (now: number) => ({
  kind: "soft" as const,
  power: 10,
  proteins: 0,
  energy: 0,
  restMs: 0,
  party: base.troops,
  startedAt: now - 1000,
  arrivesAt: now + 1000,
  resolveAt: now + 2000,
  returnsAt: now + 4000,
  outcome: null,
  cancelled: false,
});

const raidOn = (state: PlayerState, rival: string): PlayerState => {
  const raid: Raid = { ...leg(state.now), rival, sugar: 0, bricks: 0 };
  return { ...state, raid };
};

const huntOn = (state: PlayerState, prey: string): PlayerState => {
  const hunt: Hunt = { ...leg(state.now), prey };
  return { ...state, hunt };
};

describe("les organismes de l'océan", () => {
  it("tous ceux vus ce jour-là, sauf le joueur et la case qu'il occupe", () => {
    const expected = seenOrganisms(base, day).filter(
      (organism) =>
        organism.slot !== base.slot && !(organism.x === home.x && organism.y === home.y),
    );
    const drawn = sceneOrganisms(base, day, home, nothing);
    expect(drawn).toHaveLength(expected.length);
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn.some((organism) => organism.x === home.x && organism.y === home.y)).toBe(false);
  });

  it("hors de portée « above », à portée « reach », au repos « closed »", () => {
    const [target] = seenOrganisms(base, day).filter(
      (organism) =>
        organism.slot !== base.slot && !(organism.x === home.x && organism.y === home.y),
    );
    const [rival] = rivals;
    if (target === undefined || rival === undefined) throw new Error("océan vide");
    const id = `o:${String(target.slot)}`;
    const tone = (state: PlayerState, reachable: ReadonlyMap<string, Rival>) =>
      sceneOrganisms(state, day, home, reachable).find(
        (organism) => organism.x === target.x && organism.y === target.y,
      )?.tone;
    expect(tone(base, nothing)).toBe("above");
    const near = new Map([[id, rival]]);
    expect(tone(base, near)).toBe("reach");
    const resting = { ...base, placeReadyAt: { [id]: base.now + 60_000 } };
    expect(tone(resting, near)).toBe("closed");
    expect(tone({ ...base, placeReadyAt: { [id]: base.now - 1 } }, near)).toBe("reach");
  });
});

describe("les trajets en cours", () => {
  it("aucun trajet sans groupe en route", () => {
    expect(sceneTrails(base, new Map(rivals.map((rival) => [rival.id, rival])))).toEqual([]);
  });

  it("l'attaque va jusqu'au rival visé, à mi-chemin ; un rival hors de vue ne trace rien", () => {
    const [rival] = rivals;
    if (rival === undefined) throw new Error("aucun rival");
    const state = raidOn(base, rival.id);
    expect(sceneTrails(state, new Map([[rival.id, rival]]))).toEqual([
      { x: rival.x, y: rival.y, reach: 0.5, marching: true },
    ]);
    expect(sceneTrails(state, nothing)).toEqual([]);
  });

  it("la chasse va jusqu'au prédateur, ou jusqu'au Léviathan d'un événement", () => {
    const [predator] = oceanPredators(base.worldSeed, base.now);
    if (predator === undefined) throw new Error("aucun prédateur");
    expect(sceneTrails(huntOn(base, predator.id), nothing)).toEqual([
      { x: predator.x, y: predator.y, reach: 0.5, marching: true },
    ]);
    const event = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
      .flatMap((days) => {
        const at = base.now + days * DAY;
        return oceanEvents(base.worldSeed, at).map((found) => ({ found, at }));
      })
      .at(0);
    if (event === undefined) throw new Error("aucun événement en deux semaines");
    const later = { ...base, now: event.at };
    expect(sceneTrails(huntOn(later, event.found.id), nothing)).toEqual([
      { x: event.found.x, y: event.found.y, reach: 0.5, marching: true },
    ]);
    expect(sceneTrails(huntOn(base, "h:nulle-part"), nothing)).toEqual([]);
  });

  it("la récolte va jusqu'au gisement visé, et s'en approche avec le temps", () => {
    const [deposit] = playerDeposits(base, base.now);
    if (deposit === undefined) throw new Error("aucun gisement");
    const trip = (now: number): PlayerState => ({
      ...base,
      now,
      expedition: {
        place: deposit.id,
        kind: deposit.kind,
        loot: 0,
        energy: 0,
        restMs: 0,
        startedAt: base.now,
        returnsAt: base.now + 600_000,
        cancelled: false,
      },
    });
    const [start] = sceneTrails(trip(base.now), nothing);
    const [moving] = sceneTrails(trip(base.now + 1000), nothing);
    expect(start).toMatchObject({ x: deposit.x, y: deposit.y, reach: 0 });
    expect(moving?.reach).toBeGreaterThan(0);
    expect(moving?.reach).toBeLessThanOrEqual(1);
    expect(sceneTrails({ ...trip(base.now), expedition: null }, nothing)).toEqual([]);
  });

  it("le groupe d'un rival qui vient attaquer part de sa case vers la cellule (ADR 0105)", () => {
    const [rival] = rivals;
    if (rival === undefined) throw new Error("aucun rival");
    const coming = (id: string): PlayerState => {
      const incoming: IncomingRaid = {
        rival: id,
        from: { x: rival.x, y: rival.y },
        departsAt: base.now - 300_000,
        arrivesAt: base.now + 300_000,
      };
      return { ...base, nextRaidAt: incoming.arrivesAt, incoming };
    };
    expect(sceneTrails(coming(rival.id), nothing)).toEqual([
      { x: home.x, y: home.y, reach: 0.5, from: { x: rival.x, y: rival.y } },
    ]);
    // Un voisin de la goutte n'a pas de case sur l'océan : rien n'est tracé.
    expect(sceneTrails(coming("r:1:2"), nothing)).toEqual([]);
    // Pas encore annoncée au joueur (trop tôt) : rien non plus.
    const later = base.now + 3_600_000;
    const plan = coming(rival.id).incoming;
    if (plan === null) throw new Error("annonce attendue");
    const early = { ...base, nextRaidAt: later, incoming: { ...plan, arrivesAt: later } };
    expect(sceneTrails(early, nothing)).toEqual([]);
  });
});
