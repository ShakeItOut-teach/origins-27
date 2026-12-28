import { createPlayer, drawQuests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { QUEST_TRIP_KEY, createQuestTrip, dueQuests } from "./questTrip";

const born = createPlayer(7, 0, 1000);
const base = { ...born, tier: 8, heroes: { ...born.heroes, chests: 0, arrival: 0 } };
const daily = drawQuests(base, 0);

function finished(...which: readonly number[]): PlayerState {
  const items = daily.items.map((quest, index) =>
    which.includes(index) ? { ...quest, progress: quest.target } : quest,
  );
  return { ...base, quests: { ...daily, items } };
}

function drawer(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const challenge = daily.items.findIndex((quest) => quest.challenge);
const due = (state: PlayerState, trip = createQuestTrip(null)) => dueQuests(state, trip.get());

describe("une quête finie mène à son coffre (ADR 0239)", () => {
  let counted = drawer();
  beforeEach(() => {
    counted = drawer();
    countGesturesOn(counted);
  });
  afterEach(() => {
    countGesturesOn(null);
  });

  it("activé au départ : une tâche du jour ou un défi fini attend son voyage, rien sinon", () => {
    expect(due(finished())).toEqual([]);
    expect(due(finished(1))).toEqual([1]);
    expect(due(finished(challenge))).toEqual([challenge]);
  });

  it("un coffre déjà pris n'emmène plus personne", () => {
    const state = finished(1);
    const items = state.quests?.items.map((quest) => ({ ...quest, claimed: true })) ?? [];
    expect(due({ ...state, quests: { ...daily, items } })).toEqual([]);
  });

  it("avant les quêtes du jour, et tant qu'il reste des coffres d'arrivée, aucun voyage", () => {
    expect(due({ ...finished(1), tier: 0 })).toEqual([]);
    expect(due({ ...finished(1), quests: null })).toEqual([]);
    expect(due({ ...finished(1), heroes: { ...base.heroes, arrival: 1 } })).toEqual([]);
  });

  it("plusieurs quêtes finies font un seul voyage, et aucune ne ramène le joueur ensuite", () => {
    const trip = createQuestTrip(null);
    trip.lead(finished(0, 2));
    expect(due(finished(0, 2), trip)).toEqual([]);
    expect(due(finished(0, 2, 3), trip)).toEqual([3]);
    expect(pendingGestures(counted)).toEqual({ questTrip: 1 });
  });

  it("le lendemain, les mêmes places du tableau mènent de nouveau", () => {
    const trip = createQuestTrip(null);
    trip.lead(finished(1));
    const state = finished(1);
    const next = { ...state, quests: { day: daily.day + 1, items: state.quests?.items ?? [] } };
    expect(due(next, trip)).toEqual([1]);
    expect(due({ ...state, seasonStart: state.seasonStart + 86_400_000 * 30 }, trip)).toEqual([1]);
  });

  it("déjà sur la page, la quête est vue sans compter un voyage", () => {
    const trip = createQuestTrip(null);
    trip.seen(finished(1));
    expect(due(finished(1), trip)).toEqual([]);
    trip.took();
    expect(trip.get().opened).toBe(0);
    expect(pendingGestures(counted)).toEqual({});
  });

  it("seuls les coffres pris pendant la visite où il a été mené comptent", () => {
    const trip = createQuestTrip(null);
    trip.took();
    trip.lead(finished(1));
    trip.took();
    trip.leave();
    trip.took();
    expect(trip.get().opened).toBe(1);
    expect(pendingGestures(counted)).toEqual({ questTrip: 1, questTripOpen: 1 });
  });

  it("au troisième coffre, l'explication est due, une seule fois", () => {
    const shelf = drawer();
    const trip = createQuestTrip(shelf);
    trip.lead(finished(0, 1, 2, 3));
    trip.took();
    trip.took();
    expect(trip.tells()).toBe(false);
    trip.took();
    expect(trip.tells()).toBe(true);
    trip.told();
    trip.told();
    expect(trip.tells()).toBe(false);
    trip.took();
    expect(trip.tells()).toBe(false);
    expect(pendingGestures(counted)).toMatchObject({ questTripTold: 1, questTripOpen: 4 });
    const later = createQuestTrip(shelf);
    later.lead(finished(4));
    later.took();
    expect(later.tells()).toBe(false);
  });

  it("l'explication ne se montre pas à qui a déjà coupé le réglage, ni hors d'une visite menée", () => {
    const trip = createQuestTrip(drawer({ [QUEST_TRIP_KEY]: '{"opened":5}' }));
    expect(trip.tells()).toBe(false);
    trip.lead(finished(1));
    expect(trip.tells()).toBe(true);
    trip.turn(false);
    expect(trip.tells()).toBe(false);
  });

  it("l'arrivée au coffre n'est à montrer qu'une fois par voyage", () => {
    const trip = createQuestTrip(null);
    expect(trip.arrived()).toBeNull();
    trip.lead(finished(0));
    expect(trip.arrived()).toBe(0);
    expect(trip.arrived()).toBeNull();
    trip.lead(finished(0, 2, 3));
    expect(trip.arrived()).toBe(2);
    trip.lead(finished(0, 2, 3, 4));
    trip.leave();
    expect(trip.arrived()).toBeNull();
  });

  it("deux onglets : le réglage coupé dans l'un n'est pas rallumé par l'autre, et les coffres comptés s'additionnent", () => {
    const shelf = drawer();
    const [one, other] = [createQuestTrip(shelf), createQuestTrip(shelf)];
    one.turn(false);
    other.lead(finished(1));
    expect(createQuestTrip(shelf).get().on).toBe(false);
    one.turn(true);
    one.lead(finished(1));
    one.took();
    other.took();
    expect(createQuestTrip(shelf).get()).toMatchObject({ on: true, opened: 2 });
    one.told();
    expect(due(finished(2), other)).toEqual([2]);
    other.seen(finished(2));
    expect(createQuestTrip(shelf).get()).toMatchObject({ opened: 2, told: true });
  });

  it("un réglage déjà coupé ailleurs se montre coupé au toucher, sans compter une coupure de plus", () => {
    const shelf = drawer();
    const [one, other] = [createQuestTrip(shelf), createQuestTrip(shelf)];
    const heard: boolean[] = [];
    other.subscribe(() => heard.push(other.get().on));
    one.turn(false);
    other.turn(false);
    expect(heard).toEqual([false]);
    expect(pendingGestures(counted)).toEqual({ questTripOff: 1 });
  });

  it("un appareil qui laisse lire mais refuse d'écrire ne défait pas le choix du joueur", () => {
    const stuck = {
      getItem: () => '{"on":true}',
      setItem: () => {
        throw new Error("plein");
      },
    };
    const trip = createQuestTrip(stuck);
    trip.turn(false);
    trip.told();
    expect(trip.get()).toMatchObject({ on: false, told: true });
  });

  it("une autre partie du même jour a ses propres voyages, et revenir à la première n'y ramène pas", () => {
    const trip = createQuestTrip(null);
    const other = { ...finished(1), seed: base.seed + 1 };
    trip.lead(finished(1));
    expect(due(other, trip)).toEqual([1]);
    trip.lead(other);
    expect(due(other, trip)).toEqual([]);
    expect(due(finished(1), trip)).toEqual([]);
  });

  it("coupé, plus aucun voyage ; rallumé, les coffres qui attendent en valent un", () => {
    const shelf = drawer();
    const trip = createQuestTrip(shelf);
    const heard: boolean[] = [];
    const stop = trip.subscribe(() => heard.push(trip.get().on));
    trip.turn(false);
    trip.turn(false);
    expect(due(finished(1), trip)).toEqual([]);
    expect(createQuestTrip(shelf).get().on).toBe(false);
    trip.turn(true);
    stop();
    trip.turn(false);
    expect(heard).toEqual([false, true]);
    trip.turn(true);
    expect(due(finished(1), trip)).toEqual([1]);
    expect(pendingGestures(counted)).toEqual({ questTripOff: 2, questTripOn: 2 });
  });

  it("l'appareil retient ce qui a mené : le jeu rouvert ne ramène pas au même coffre", () => {
    const shelf = drawer();
    createQuestTrip(shelf).lead(finished(1));
    expect(due(finished(1), createQuestTrip(shelf))).toEqual([]);
  });

  it("une mémoire absente, ancienne ou abîmée vaut le départ ; un appareil qui refuse n'arrête rien", () => {
    const fresh = createQuestTrip(null).get();
    for (const kept of ["", "{", "null", "12", "[]", '"on"', '{"on":"non","opened":-3,"led":{}}'])
      expect(createQuestTrip(drawer({ [QUEST_TRIP_KEY]: kept })).get(), kept).toEqual(fresh);
    const mixed = drawer({
      [QUEST_TRIP_KEY]: '{"on":false,"opened":2,"day":3,"led":["7/1",1,null]}',
    });
    expect(createQuestTrip(mixed).get()).toMatchObject({ on: false, opened: 2, led: ["7/1"] });
    const full = {
      getItem: () => {
        throw new Error("bloqué");
      },
      setItem: () => {
        throw new Error("plein");
      },
    };
    const trip = createQuestTrip(full);
    trip.lead(finished(1));
    trip.turn(false);
    expect(trip.get()).toMatchObject({ on: false, led: ["7/1"] });
  });
});
