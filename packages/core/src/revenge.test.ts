import { FIGHT_ESSENCES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { attackToAvenge, essencesOf } from "./fight-essences";
import {
  DAY_MS,
  advance,
  applyOrder,
  partyOf,
  humanCard,
  raidOffer,
  reachableRivals,
  resolveDuel,
  seasonEndsAt,
  withCrowd,
} from "./index";
import type { GameEvent, PlayerState, Raid } from "./index";
import { amongFriends } from "./duel-raid";
import { revengeDue } from "./hero-page";
import { attackBy } from "./incoming";
import { trackFights } from "./amber";
import { NOW, pair, send } from "./versus.fixture";

const HERO: HeroId = "heros-mosasaure";
const { revengeHours, gains } = FIGHT_ESSENCES;
const LATER = NOW + 30 * 60_000;
const cells = (state: PlayerState) => state.heroes.cells[HERO];
const raidOf = (state: PlayerState) =>
  state.sorties.find((one): one is Raid => one.type === "raid");

function following(state: PlayerState): PlayerState {
  const step = applyOrder(state, { type: "followHero", hero: HERO }, state.now);
  if (!step.ok) throw new Error(step.error);
  return step.state;
}

function sent(state: PlayerState, rival: string, count: number, at: number): PlayerState {
  const order = { type: "sendRaid", rival, party: partyOf({ hunter: count }) } as const;
  const step = applyOrder(state, order, at);
  if (!step.ok) throw new Error(step.error);
  return step.state;
}

function fed(state: PlayerState, hunters: number): PlayerState {
  const resources = { ...state.resources, sugar: 10 ** 12 };
  return { ...state, resources, troops: partyOf({ hunter: hunters }) };
}

function home(state: PlayerState): { state: PlayerState; events: readonly GameEvent[] } {
  const raid = raidOf(state);
  if (raid === undefined) throw new Error("attaque attendue");
  return advance(state, raid.returnsAt);
}

function hitByNeighbour() {
  const { a } = pair(60, 20);
  const state = following(a);
  const foe = reachableRivals(state).find((rival) => !rival.human);
  if (foe === undefined) throw new Error("voisin attendu");
  const step = attackBy(state, foe, NOW);
  return { foe, state: trackFights(step.state, step.events).state };
}

describe("se venger d'un rival simulé (ADR 0256)", () => {
  it("l'attaque se note, la revanche partie à temps paie au retour, puis plus rien n'est dû", () => {
    const { foe, state } = hitByNeighbour();
    expect(attackToAvenge(state, foe.id, false, NOW + 1)).toBe(NOW);
    const raid = sent(fed(state, 3000), foe.id, 3000, LATER);
    expect(raidOf(raid)?.avenges).toBe(NOW);
    const back = home(raid);
    const told = back.events.find((event) => event.type === "raidReturned");
    expect(told).toMatchObject({ won: true, essences: { hero: HERO } });
    expect(told?.type === "raidReturned" && told.essences?.gains.revenge).toBe(
      gains.revenge.essences,
    );
    expect(attackToAvenge(back.state, foe.id, false, back.state.now)).toBeNull();
  });

  it("perdue, elle reste due tant que les 24 heures ne sont pas passées", () => {
    const { foe, state } = hitByNeighbour();
    const lost = home(sent(fed(state, 1), foe.id, 1, LATER));
    expect(cells(lost.state)).toBe(cells(state));
    expect(attackToAvenge(lost.state, foe.id, false, lost.state.now)).toBe(NOW);
    const end = NOW + revengeHours * 3_600_000;
    expect(attackToAvenge(lost.state, foe.id, false, end)).toBe(NOW);
    expect(attackToAvenge(lost.state, foe.id, false, end + 1)).toBeNull();
  });
});

describe("la vengeance payable, une seule réponse pour l'écran et le robot (T1-1, T1-4)", () => {
  const HOUR = 3_600_000;
  const PRICE = gains.revenge.essences;

  function hitByTwo() {
    const { a } = pair(60, 20);
    const [first, second] = reachableRivals(following(a)).filter((rival) => !rival.human);
    if (first === undefined || second === undefined) throw new Error("deux voisins attendus");
    let state = following(a);
    for (const foe of [first, second]) {
      const step = attackBy(state, foe, NOW);
      state = trackFights(step.state, step.events).state;
    }
    return { first, second, state: fed(state, 3000) };
  }

  it("dit jusqu'à quand et combien ; rien avant une attaque, ni une fois les 24 heures passées", () => {
    const { first, second, state } = hitByTwo();
    const until = NOW + revengeHours * HOUR;
    expect(revengeDue(state, first, NOW, HOUR)).toEqual({ until, essences: PRICE });
    expect(revengeDue(state, second, until, HOUR)).toEqual({ until, essences: PRICE });
    expect(revengeDue(state, first, until + 1, HOUR)).toBeNull();
    expect(revengeDue(following(pair(60, 20).a), first, NOW, HOUR)).toBeNull();
    expect(revengeDue({ ...state, tier: 7 }, first, NOW, HOUR)).toBeNull();
  });

  it("une vengeance en route prend la place du jour, sans rien effacer : l'autre paie le lendemain", () => {
    const { first, second, state } = hitByTwo();
    const gone = sent(state, first.id, 1500, LATER);
    const { durationMs } = raidOffer(gone, second, LATER);
    expect(revengeDue(gone, first, LATER, durationMs)).toBeNull();
    expect(revengeDue(gone, second, LATER, durationMs)).toBeNull();
    expect(revengeDue(gone, second, LATER, DAY_MS)?.essences).toBe(PRICE);
    expect(revengeDue(gone, first, LATER, DAY_MS)).toBeNull();
    const both = sent(gone, second.id, 1500, LATER);
    const back = Math.max(...both.sorties.map((one) => one.returnsAt));
    const home = advance(both, back).state;
    expect(home.heroes.essences?.paid.revenge).toBe(1);
    expect(Object.keys(home.heroes.essences?.attackers ?? {})).toHaveLength(1);
    const paid = [first, second].map((foe) => revengeDue(home, foe, back, durationMs));
    expect(paid).toEqual([null, null]);
    const due = [first, second].filter((foe) => revengeDue(home, foe, back, DAY_MS) !== null);
    expect(due).toHaveLength(1);
  });

  it("perdue ou rappelée, une vengeance en route ne prend plus la place", () => {
    const { first, second, state } = hitByTwo();
    const gone = sent(state, first.id, 1500, LATER);
    const { durationMs } = raidOffer(gone, second, LATER);
    const after = (more: Partial<Raid>): PlayerState => ({
      ...gone,
      sorties: gone.sorties.map((one) => ({ ...one, ...more }) as Raid),
    });
    const lost = { won: false, struck: false, losses: partyOf() };
    for (const more of [{ cancelled: true }, { outcome: lost }, { friend: true }] as const) {
      expect(revengeDue(after(more), second, LATER, durationMs)?.essences).toBe(PRICE);
    }
  });

  it("payée aujourd'hui, elle se propose si le groupe rentre demain ; jamais après la saison", () => {
    const { first, state } = hitByTwo();
    const day = Math.floor((NOW - state.seasonStart) / DAY_MS) + 1;
    const essences = { ...essencesOf(state.heroes), day, paid: { revenge: 1 } };
    const paid = { ...state, heroes: { ...state.heroes, essences } };
    const midnight = state.seasonStart + day * DAY_MS;
    expect(revengeDue(paid, first, NOW, midnight - NOW - 1)).toBeNull();
    expect(revengeDue(paid, first, NOW, midnight - NOW)?.essences).toBe(PRICE);
    const end = seasonEndsAt(state);
    expect(revengeDue(state, first, NOW, end - NOW)?.essences).toBe(PRICE);
    expect(revengeDue(state, first, NOW, end - NOW + 1)).toBeNull();
  });
});

function fought(friends: boolean, count = 40) {
  const { a, d } = pair(60, 20);
  const order = send(following(a), d, count);
  if (!order.ok) throw new Error(order.error);
  const raid = raidOf(order.state);
  if (raid === undefined) throw new Error("attaque attendue");
  const defender = following(d);
  const attacker = friends ? amongFriends(order.state, d.slot, undefined) : order.state;
  const duel = { attack: "x", attacker, defender, helpers: [] };
  return { result: resolveDuel(duel), slots: { a: a.slot, d: d.slot }, at: raid.resolveAt };
}

describe("les essences entre humains", () => {
  it("la cible pillée peut se venger, l'attaquant est payé pour un ennemi nouveau", () => {
    const { result, slots, at } = fought(false);
    const attacker = `o:${String(slots.a)}`;
    expect(attackToAvenge(result.defender.state, attacker, true, at + DAY_MS)).toBe(at);
    const back = home(result.attacker.state);
    expect(cells(back.state)).toBe(gains.newFoe.essences);
  });

  it("entre amis : ni ennemi nouveau, ni vengeance, d'un côté comme de l'autre", () => {
    const { result, slots, at } = fought(true);
    const attacker = `o:${String(slots.a)}`;
    expect(attackToAvenge(result.defender.state, attacker, true, at)).toBeNull();
    expect(result.defender.events.at(-1)).toMatchObject({ friend: true });
    const back = home(result.attacker.state);
    expect(back.events.find((event) => event.type === "raidReturned")).toMatchObject({
      won: true,
      friend: true,
    });
    expect([cells(back.state), essencesOf(back.state.heroes).waiting]).toEqual([0, 0]);
  });
});

describe("la marque du rival humain, gardée au départ (T1-6)", () => {
  const HOUR = 3_600_000;
  const since = NOW - 3 * DAY_MS;

  function wonAgainstKnown() {
    const { a, d } = pair(60, 20);
    const mark = `o:${String(d.slot)}@${String(since)}`;
    const base = withCrowd(following(a), { cards: [{ ...humanCard(d), since }] });
    const essences = { ...essencesOf(base.heroes), attackers: { [mark]: NOW - HOUR } };
    const ready = { ...base, beatenRivals: [mark], heroes: { ...base.heroes, essences } };
    const order = send(ready, d, 60);
    if (!order.ok) throw new Error(order.error);
    const duel = { attack: "x", attacker: order.state, defender: d, helpers: [] };
    return { mark, d, state: resolveDuel(duel).attacker.state };
  }

  it("foule illisible ou place reprise au retour : vengeance soldée, et l'ennemi reste déjà battu", () => {
    const { mark, d, state } = wonAgainstKnown();
    const card = { ...humanCard(d), since };
    const crowds = [[card], [], [{ ...card, since: NOW + 1 }]];
    for (const cards of crowds) {
      const back = home(withCrowd(state, { cards }));
      const told = back.events.find((event) => event.type === "raidReturned");
      expect(told).toMatchObject({ won: true, boosts: 0 });
      expect(told?.type === "raidReturned" && told.essences?.gains).toEqual({
        revenge: gains.revenge.essences,
      });
      expect(essencesOf(back.state.heroes).attackers).toEqual({});
      expect(back.state.beatenRivals).toEqual([mark]);
    }
  });
});

describe("une absence rattrapée d'un coup", () => {
  it("donne les mêmes essences que vécue heure par heure, plafonds du jour compris", () => {
    const { a } = pair(60, 20);
    const organelles = { ...a.organelles, mitochondrion: 20, wall: 20 };
    const ready = { ...following(a), shieldUntil: 0, nextRaidAt: NOW + 1, organelles };
    const start: PlayerState = fed(ready, 400);
    const end = NOW + 9 * DAY_MS;
    const once = advance(start, end).state.heroes;
    let state = start;
    while (state.now < end) state = advance(state, Math.min(end, state.now + DAY_MS / 24)).state;
    expect(once.essences).toEqual(state.heroes.essences);
    expect(once.cells[HERO]).toBe(cells(state));
    expect(once.cells[HERO]).toBeGreaterThan(gains.repelled.perDay);
  });
});
