import { BALANCE } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  defensePower,
  deserializeState,
  fightingSortie,
  groupsOut,
  isAlly,
  isHeroAway,
  isTaming,
  nearRivals,
  oceanPredators,
  partyOf,
  recallOrder,
  serializeState,
  sortieRefusal,
  sortieSlots,
  sortieTo,
  sortieViews,
  sortiesOf,
  strikeOrder,
  troopsOwned,
  visiblePlaces,
  visiblePrey,
  cellDistance,
  escortTrip,
  gatherOffer,
  leviathanOffer,
  oceanEvents,
  oceanRivals,
  playerCell,
  playerDeposits,
  predatorOffer,
  raidOffer,
} from "./index";
import type { OceanCell, OrderErrorCode, PlayerState } from "./index";
import { heroPercent } from "./heroes";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 8 * DAY_MS + HOUR;
const ATTACKER: HeroId = "heros-helicoprion";
const OTHER: HeroId = "heros-coelacanthe";
const OWNED = { level: 10, stars: 2, absorbed: 0 };

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      mutations: ["fastMetabolism", "harpoon", "flagellum", "armorPlates"],
      counters: { ...base.counters, organellesBuilt: 4, mutationsChosen: 4, mapHarvests: 5 },
      organelles: { ...base.organelles, mitochondrion: 5, vacuole: 9, nursery: 4, symbiosome: 1 },
      resources: { sugar: 900 * MICRO, bricks: 900 * MICRO, proteins: 0 },
      troops: partyOf({ hunter: 60, armored: 60, swift: 60 }),
      energy: BALANCE.energy.max,
      shieldUntil: NOW + 20 * DAY_MS,
      nextRaidAt: NOW + 25 * DAY_MS,
      ...more,
    },
    NOW,
  ).state;
}

function led(offense: HeroId | null, defense: HeroId | null = null): PlayerState {
  const { heroes } = player();
  return player({
    heroes: { ...heroes, owned: { [ATTACKER]: OWNED, [OTHER]: OWNED }, offense, defense },
  });
}

function refusal(state: PlayerState, order: Order, now = state.now): OrderErrorCode | null {
  const result = applyOrder(state, order, now);
  return result.ok ? null : result.error;
}

function ok(state: PlayerState, order: Order, now = state.now): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

const PARTY = partyOf({ hunter: 15, armored: 15, swift: 15 });
const PREYS = visiblePrey(27, 4).map((prey) => prey.id);
const PLACES = visiblePlaces(27, 4).map((place) => place.id);
const RIVALS = nearRivals(player())
  .filter((rival) => !isAlly(player(), rival))
  .map((rival) => rival.id);

const at = (ids: readonly string[], index: number): string => ids[index] ?? "";
const hunt = (index: number): Order => ({
  type: "sendHunt",
  prey: at(PREYS, index),
  party: PARTY,
});
const raid = (index: number): Order => ({
  type: "sendRaid",
  rival: at(RIVALS, index),
  party: PARTY,
});
const trip = (index: number): Order => ({ type: "sendExpedition", place: at(PLACES, index) });

function farthest<T extends OceanCell>(items: readonly T[]): T {
  const [found] = [...items].sort(
    (one, other) =>
      cellDistance(playerCell(player()), other) - cellDistance(playerCell(player()), one),
  );
  if (found === undefined) throw new Error("cible attendue");
  return found;
}

function send(state: PlayerState, ...orders: readonly Order[]): PlayerState {
  return orders.reduce((current, order) => ok(current, order), state);
}

describe("trois sorties à la fois, chacune librement choisie (ADR 0161)", () => {
  it.each([
    ["trois attaques", [raid(0), raid(1), raid(2)]],
    ["trois chasses", [hunt(0), hunt(1), hunt(2)]],
    ["deux récoltes et une attaque", [trip(0), trip(1), raid(0)]],
    ["une de chaque", [trip(0), hunt(0), raid(0)]],
  ])("%s partent, et une quatrième est refusée sans rien changer", (_name, orders) => {
    const full = send(player(), ...orders);
    expect(full.sorties).toHaveLength(BALANCE.sorties.places);
    for (const more of [trip(3), hunt(3), raid(3)]) {
      expect(refusal(full, more)).toBe("sortiesFull");
    }
  });

  it("une place se libère au retour, pas avant", () => {
    const full = send(player(), trip(0), hunt(0), raid(0));
    const { nextBackAt } = sortieSlots(full);
    if (nextBackAt === null) throw new Error("retour attendu");
    expect(refusal(full, trip(1), nextBackAt - 1)).toBe("sortiesFull");
    expect(refusal(full, trip(1), nextBackAt)).toBeNull();
  });

  it("jamais deux sorties vers la même cible, même rappelée, même avec d'autres cellules", () => {
    for (const order of [trip(0), hunt(0), raid(0)]) {
      const sent = ok(player(), order);
      expect(refusal(sent, order)).toBe("sameTarget");
      const [out] = sent.sorties;
      if (out === undefined) throw new Error("sortie attendue");
      const recalled = ok(sent, recallOrder(sent, out), NOW + 5_000);
      expect(refusal(recalled, order)).toBe("sameTarget");
    }
  });

  it("les cellules parties ne repartent pas et ne défendent plus", () => {
    const start = player();
    const sent = ok(start, raid(0));
    expect(sent.troops.hunter).toBe(45);
    expect(refusal(sent, { ...hunt(0), party: partyOf({ hunter: 46 }) } as Order)).toBe("noTroops");
    expect(defensePower(sent)).toBeLessThan(defensePower(start));
    const all = send(start, raid(0), raid(1), hunt(0));
    expect(all.troops.hunter).toBe(15);
    expect(troopsOwned(all)).toBe(troopsOwned(start));
  });

  it("défendre un allié ne prend pas de place", () => {
    const escort = {
      attack: "00000000-0000-4000-8000-000000000002",
      slot: 9,
      party: partyOf({ hunter: 3 }),
      startedAt: NOW,
      arrivesAt: NOW + 60_000,
      returnsAt: null,
      losses: partyOf(),
      held: false,
    };
    const full = send(player({ escort }), trip(0), hunt(0), raid(0));
    expect(sortieSlots(full)).toMatchObject({ total: 3, used: 3, free: 0 });
  });

  it("deux apprivoisements à la fois sont refusés : on n'a qu'un compagnon", () => {
    const state = player();
    const [first, second] = oceanPredators(state.worldSeed, NOW)
      .filter((predator) => predator.zone <= state.zone)
      .map((predator) => predator.id);
    if (first === undefined || second === undefined) throw new Error("deux prédateurs attendus");
    const taming = ok(state, { type: "tamePredator", predator: first, party: PARTY });
    const again: Order = { type: "tamePredator", predator: second, party: PARTY };
    expect(refusal(taming, again)).toBe("alreadyTaming");
    expect(refusal(taming, { type: "huntPredator", predator: second, party: PARTY })).toBeNull();
    const recalled = ok(taming, { type: "cancelHunt" }, NOW + 1000);
    expect(refusal(recalled, again)).toBeNull();
  });

  it("un apprivoisement en cours se demande au moteur : vrai en route, faux une fois rappelé, perdu, ou pour une simple chasse", () => {
    const state = player();
    const predator = oceanPredators(state.worldSeed, NOW).find((entry) => entry.zone <= state.zone);
    if (predator === undefined) throw new Error("prédateur attendu");
    const aim = { predator: predator.id, party: PARTY };
    const taming = ok(state, { type: "tamePredator", ...aim });
    const ended = (won: boolean): PlayerState => ({
      ...taming,
      sorties: sortiesOf(taming, "hunt").map((entry) => ({
        ...entry,
        outcome: { won, struck: false, losses: partyOf() },
      })),
    });
    expect(isTaming(state)).toBe(false);
    expect(isTaming(taming)).toBe(true);
    expect(isTaming(ended(true))).toBe(true);
    expect(isTaming(ended(false))).toBe(false);
    expect(isTaming(ok(taming, { type: "cancelHunt" }, NOW + 1000))).toBe(false);
    expect(isTaming(ok(state, { type: "huntPredator", ...aim }))).toBe(false);
  });

  it("les trois retours donnent le même état en une fois ou étape par étape", () => {
    const full = send(player(), trip(0), hunt(0), raid(0));
    const end = NOW + 6 * HOUR;
    let stepped = full;
    for (let now = NOW; now <= end; now += 61_000) stepped = advance(stepped, now).state;
    stepped = advance(stepped, end).state;
    const once = advance(full, end).state;
    expect(serializeState(stepped)).toBe(serializeState(once));
    expect(once.sorties).toEqual([]);
    expect(once.counters.mapHarvests).toBe(full.counters.mapHarvests + 1);
  });

  it("deux attaques parties ensemble rentrent au même instant, chacune avec son butin", () => {
    const party = partyOf({ hunter: 500, armored: 500, swift: 500 });
    const troops = partyOf({ hunter: 1000, armored: 1000, swift: 1000 });
    const organelles = { ...player().organelles, vacuole: 20 };
    const home = player({ troops, organelles, resources: { sugar: 0, bricks: 0, proteins: 0 } });
    const foes = nearRivals(home).filter(({ id }) => RIVALS.includes(id));
    const twin = foes.find((foe) => foes.find(({ steps }) => steps === foe.steps) !== foe);
    const first = foes.find(({ steps }) => steps === twin?.steps);
    if (twin === undefined || first === undefined) throw new Error("deux voisins attendus");
    const orders = [first, twin].map(({ id }): Order => ({ type: "sendRaid", rival: id, party }));
    const returns = (sent: PlayerState) =>
      advance(sent, NOW + 6 * HOUR).events.flatMap((event) =>
        event.type === "raidReturned" ? [event] : [],
      );
    const both = send(home, ...orders);
    const together = returns(both);
    const alone = orders.flatMap((order) => returns(send(home, order)));
    expect(new Set(both.sorties.map((sortie) => sortie.returnsAt)).size).toBe(1);
    expect(together.map(({ rival }) => rival)).toEqual([first.id, twin.id]);
    for (const [index, event] of together.entries()) {
      expect(event.won).toBe(true);
      expect(event.gained.sugar).toBeGreaterThan(0);
      expect(event.gained).toEqual(alone[index]?.gained);
    }
    const back = advance(both, NOW + 6 * HOUR).state;
    expect(back.reports.filter((report) => report.kind === "raid")).toHaveLength(2);
    expect(back.sorties).toEqual([]);
  });
});

describe("les instants d'une sortie", () => {
  it("un trajet d'une durée impaire part à la milliseconde entière et se relit (B-20)", () => {
    const { heroes, evolutions } = player();
    const swift = player({
      evolutions: { ...evolutions, current: 1, pursuit: 1 },
      heroes: {
        ...heroes,
        owned: { "heros-ichtyosaure": { level: 1, stars: 0, absorbed: 0 } },
        offense: "heros-ichtyosaure",
      },
    });
    const odd = (orders: readonly Order[]): PlayerState => {
      const sent = orders
        .filter((order) => refusal(swift, order) === null)
        .map((order) => ok(swift, order))
        .find(
          ({ sorties: [out] }) => out !== undefined && (out.returnsAt - out.startedAt) % 2 === 1,
        );
      if (sent === undefined) throw new Error("trajet impair attendu");
      return sent;
    };
    const chases = oceanPredators(swift.worldSeed, NOW).map((predator): Order => ({
      type: "huntPredator",
      predator: predator.id,
      party: PARTY,
    }));
    for (const sent of [odd(RIVALS.map((_id, index) => raid(index))), odd(chases)]) {
      const [out] = groupsOut(sent);
      expect(Number.isSafeInteger(out?.arrivesAt)).toBe(true);
      expect(Number.isSafeInteger(out?.resolveAt)).toBe(true);
      expect(deserializeState(serializeState(sent))).toEqual(sent);
    }
  });
});

describe("l'ordre dit de quelle sortie il parle", () => {
  const strike = (target?: string): Order => ({
    type: "strikeRaid",
    ...(target === undefined ? {} : { target }),
  });

  it("rappeler ou frapper vise la sortie nommée, et elle seule", () => {
    const sent = send(player(), raid(0), raid(1));
    const second = at(RIVALS, 1);
    const recalled = ok(sent, { type: "cancelRaid", target: second }, NOW + 1000);
    expect(sortieTo(recalled, second)?.cancelled).toBe(true);
    expect(sortieTo(recalled, at(RIVALS, 0))?.cancelled).toBe(false);
    expect(refusal(recalled, { type: "cancelRaid", target: second }, NOW + 2000)).toBe("noRaid");
    expect(refusal(sent, { type: "cancelRaid", target: at(RIVALS, 2) })).toBe("noRaid");
    const trips = send(player(), trip(0), trip(1));
    const back = ok(trips, { type: "cancelExpedition", target: at(PLACES, 1) }, NOW + 1000);
    expect(sortieTo(back, at(PLACES, 0))?.cancelled).toBe(false);
    expect(sortieTo(back, at(PLACES, 1))?.cancelled).toBe(true);
  });

  it("l'ancien ordre sans cible vaut tant qu'une seule sortie peut l'être, sinon il est refusé", () => {
    const one = ok(player(), raid(0));
    expect(refusal(one, { type: "cancelRaid" }, NOW + 1000)).toBeNull();
    const two = ok(one, raid(1), NOW);
    expect(refusal(two, { type: "cancelRaid" }, NOW + 1000)).toBe("whichSortie");
    const left = ok(two, { type: "cancelRaid", target: at(RIVALS, 0) }, NOW + 1000);
    expect(refusal(left, { type: "cancelRaid" }, NOW + 2000)).toBeNull();
    expect(refusal(two, strike(), NOW + 1000)).toBe("notFighting");
    const chases = send(player(), hunt(0), hunt(1));
    expect(refusal(chases, { type: "cancelHunt" }, NOW + 1000)).toBe("whichSortie");
    const trips = send(player(), trip(0), trip(1));
    expect(refusal(trips, { type: "cancelExpedition" }, NOW + 1000)).toBe("whichSortie");
  });

  it("frapper joue le combat de la cible nommée, et l'autre attend son heure", () => {
    const sent = send(player(), raid(0), raid(1));
    const [one, two] = sortiesOf(sent, "raid");
    if (one === undefined || two === undefined) throw new Error("deux attaques attendues");
    const now = Math.max(one.arrivesAt, two.arrivesAt);
    const played = ok(sent, strike(two.rival), now);
    const [first, second] = sortiesOf(played, "raid");
    expect(second?.outcome?.struck).toBe(true);
    expect(first?.outcome?.struck ?? false).toBe(false);
  });
});

describe("un héros n'est que dans une sortie à la fois", () => {
  it("il part avec la première attaque ; la suivante part sans lui, sans son bonus", () => {
    const sent = send(led(ATTACKER), raid(0), raid(1));
    const [first, second] = sortiesOf(sent, "raid");
    expect(first).toMatchObject({ leader: ATTACKER, hero: { hero: ATTACKER } });
    expect(second?.leader).toBeUndefined();
    expect(second?.hero).toBeUndefined();
    const alone = sortiesOf(ok(led(null), raid(1)), "raid")[0];
    expect(second?.power).toBe(alone?.power);
    expect(second?.returnsAt).toBe(alone?.returnsAt);
    expect(isHeroAway(sent, ATTACKER)).toBe(true);
  });

  it("il ne part pas avec une récolte, et repart une fois rentré", () => {
    const gathering = ok(led(ATTACKER), trip(0));
    expect(isHeroAway(gathering, ATTACKER)).toBe(false);
    const sent = ok(gathering, hunt(0));
    expect(sortieTo(sent, at(PREYS, 0))).toMatchObject({ leader: ATTACKER });
    const home = advance(sent, sortieTo(sent, at(PREYS, 0))?.returnsAt ?? NOW).state;
    expect(isHeroAway(home, ATTACKER)).toBe(false);
    expect(sortieTo(ok(home, raid(0)), at(RIVALS, 0))).toMatchObject({ leader: ATTACKER });
  });

  it("un autre héros mis en place mène la suivante ; le premier, mis en défense, n'y compte pas", () => {
    const sent = ok(led(OTHER), raid(0));
    const swapped: PlayerState = {
      ...sent,
      heroes: { ...sent.heroes, offense: ATTACKER, defense: OTHER },
    };
    const both = ok(swapped, raid(1));
    expect(sortiesOf(both, "raid").map((entry) => entry.leader)).toEqual([OTHER, ATTACKER]);
    const empty = { ...both, heroes: { ...both.heroes, defense: null } };
    expect(heroPercent(both, "defense")).toBe(heroPercent(empty, "defense"));
    expect(heroPercent({ ...both, sorties: [] }, "defense")).toBeGreaterThan(0);
  });
});

describe("ce que garde la cellule quand son héros offensif est parti (ADR 0161)", () => {
  const carrying = (hero: HeroId): PlayerState => {
    const { heroes } = player();
    return player({ heroes: { ...heroes, owned: { [hero]: OWNED }, offense: hero } });
  };

  it("une récolte et un renfort gardent le trajet du héros parti ; l'attaque suivante, non", () => {
    const home = carrying("heros-ichtyosaure");
    const away = ok(home, raid(0));
    const none = { ...home, heroes: { ...home.heroes, offense: null } };
    const rival = nearRivals(home).find((entry) => entry.id === at(RIVALS, 1));
    const deposit = farthest(playerDeposits(home, NOW).filter((entry) => entry.zone === home.zone));
    const predator = farthest(oceanPredators(home.worldSeed, NOW));
    const leviathan = oceanEvents(home.worldSeed, NOW).find((event) => event.kind === "leviathan");
    if (rival === undefined || leviathan === undefined) throw new Error("cibles attendues");
    const slot = Number(oceanRivals(home)[0]?.id.slice(2));
    const gathering = (state: PlayerState) => gatherOffer(state, deposit, NOW).durationMs;
    expect(gathering(home)).toBeLessThan(gathering(none));
    expect(gathering(away)).toBe(gathering(home));
    expect(escortTrip(home, slot)).toBeLessThan(escortTrip(none, slot) ?? 0);
    expect(escortTrip(away, slot)).toBe(escortTrip(home, slot));
    for (const duration of [
      (state: PlayerState) => raidOffer(state, rival, NOW).durationMs,
      (state: PlayerState) => predatorOffer(state, predator, NOW).durationMs,
      (state: PlayerState) => leviathanOffer(state, leviathan, NOW).durationMs,
    ]) {
      expect(duration(home)).toBeLessThan(duration(none));
      expect(duration(away)).toBe(duration(none));
    }
  });

  it("son bonus propre de récolte et de pertes compte toujours à la maison", () => {
    for (const [hero, stat] of [
      ["heros-ichtyosaure", "gather"],
      ["heros-coelacanthe", "losses"],
    ] as const) {
      const home = carrying(hero);
      expect(heroPercent(home, stat)).not.toBe(0);
      expect(heroPercent(ok(home, raid(0)), stat)).toBe(heroPercent(home, stat));
    }
  });
});

describe("la récolte automatique et les trois places", () => {
  const auto = (): PlayerState => player({ autoHarvest: true });

  it("elle ne tient qu'une place, même quand deux récoltes rentrent", () => {
    let state = send(auto(), trip(0), trip(1));
    for (let now = NOW; now < NOW + 3 * HOUR; now += 20_000) {
      state = advance(state, now).state;
      expect(sortiesOf(state, "expedition").filter((entry) => entry.auto).length).toBeLessThan(2);
    }
    expect(state.counters.mapHarvests).toBeGreaterThan(player().counters.mapHarvests + 2);
  });

  it("elle relance dans la place rendue, et n'en prend aucune à une sortie du joueur", () => {
    const full = send(auto(), trip(0), hunt(0), raid(0));
    const back = sortieTo(full, at(PLACES, 0))?.returnsAt ?? NOW;
    const after = advance(full, back).state;
    expect(after.sorties).toHaveLength(3);
    expect(sortiesOf(after, "expedition")[0]?.auto).toBe(true);
    const manual = send(player(), trip(0), hunt(0), raid(0));
    expect(advance(manual, back).state.sorties).toHaveLength(2);
  });

  it("avec la récolte automatique, l'heure annoncée est celle où une place se libère vraiment", () => {
    const freed = (full: PlayerState): number => {
      const { nextBackAt } = sortieSlots(full);
      if (nextBackAt === null) throw new Error("retour attendu");
      expect(refusal(full, hunt(1), nextBackAt - 1)).toBe("sortiesFull");
      expect(refusal(full, hunt(1), nextBackAt)).not.toBe("sortiesFull");
      return nextBackAt;
    };
    const full = send(auto(), trip(0), hunt(0), raid(0));
    const first = sortieTo(full, at(PLACES, 0))?.returnsAt ?? 0;
    const chase = sortieTo(full, at(PREYS, 0))?.returnsAt ?? 0;
    const attack = sortieTo(full, at(RIVALS, 0))?.returnsAt ?? 0;
    expect(first).toBeLessThan(Math.min(chase, attack));
    expect(freed(full)).toBe(Math.min(chase, attack));
    const relaunched = advance(full, first).state;
    expect(sortiesOf(relaunched, "expedition")[0]?.auto).toBe(true);
    expect(freed(relaunched)).toBe(Math.min(chase, attack));
    const recalled = ok(relaunched, { type: "cancelExpedition" }, first + 5_000);
    expect(freed(recalled)).toBe(sortiesOf(recalled, "expedition")[0]?.returnsAt);
    const tired = { ...full, energy: 0, energyAt: NOW };
    expect(freed(tired)).toBe(first);
    const two = send(auto(), trip(0), trip(1), hunt(0));
    expect(freed(two)).toBe(sortieTo(two, at(PLACES, 1))?.returnsAt);
  });

  it("rappeler une récolte rentrée entre-temps ne rappelle pas celle que l'automatique a relancée", () => {
    const sent = ok(auto(), trip(0));
    const [out] = sent.sorties;
    if (out === undefined) throw new Error("récolte attendue");
    const order = recallOrder(sent, out);
    expect(order).toEqual({ type: "cancelExpedition", target: at(PLACES, 0) });
    const later = advance(sent, out.returnsAt).state;
    expect(sortiesOf(later, "expedition")).toMatchObject([{ auto: true, cancelled: false }]);
    expect(refusal(later, order)).toBe("noExpedition");
    const manual = ok(player(), trip(0));
    expect(recallOrder(manual, out)).toEqual({ type: "cancelExpedition" });
  });
});

describe("ce que l'interface lit", () => {
  it("les places, les sorties et leur moment, à chaque étape d'une attaque", () => {
    const sent = send(led(ATTACKER), raid(0), trip(0));
    const [out] = sortiesOf(sent, "raid");
    if (out === undefined) throw new Error("attaque attendue");
    expect(sortieSlots(player())).toEqual({ total: 3, used: 0, free: 3, nextBackAt: null });
    expect(sortieSlots(sent)).toMatchObject({ used: 2, free: 1 });
    const view = (now: number) => sortieViews({ ...sent, now })[0];
    expect(view(NOW)).toMatchObject({
      type: "raid",
      target: at(RIVALS, 0),
      phase: "going",
      leader: ATTACKER,
      canCancel: true,
      canStrike: false,
      won: null,
    });
    expect(view(out.arrivesAt)).toMatchObject({
      phase: "fighting",
      canCancel: false,
      canStrike: true,
    });
    expect(view(out.resolveAt)).toMatchObject({ phase: "waiting", canStrike: false });
    const done = advance(sent, out.resolveAt).state;
    expect(sortieViews(done)[0]).toMatchObject({ phase: "returning", canCancel: false });
    expect(sortieViews(sent)[1]).toMatchObject({
      type: "expedition",
      phase: "going",
      party: null,
      arrivesAt: null,
      auto: false,
      canCancel: true,
    });
  });

  it("une récolte va jusqu'à mi-chemin, puis rentre, et se rappelle jusqu'au bout", () => {
    const sent = send(player(), trip(0));
    const { returnsAt } = sent.sorties[0] ?? { returnsAt: NOW };
    const half = NOW + (returnsAt - NOW) / 2;
    const view = (now: number) => sortieViews({ ...sent, now })[0];
    expect(view(half - 1)).toMatchObject({ phase: "going", canCancel: true });
    expect(view(half)).toMatchObject({ phase: "returning", canCancel: true });
    const back = ok(sent, { type: "cancelExpedition" }, half + 1000);
    expect(sortieViews(back)[0]).toMatchObject({ phase: "returning", canCancel: false });
  });

  it("le motif d'un refus dit la cible déjà visée, ou l'heure où une place se libère", () => {
    const two = send(player(), trip(0), raid(0));
    expect(sortieRefusal(two, at(PREYS, 0))).toBeNull();
    expect(sortieRefusal(two, at(PLACES, 0))).toEqual({
      reason: "sameTarget",
      backAt: sortieTo(two, at(PLACES, 0))?.returnsAt,
    });
    const full = ok(two, hunt(0));
    expect(sortieRefusal(full, at(PREYS, 1))).toEqual({
      reason: "sortiesFull",
      places: 3,
      backAt: sortieSlots(full).nextBackAt,
    });
  });

  it("les ordres tout faits nomment leur cible dès qu'il y a un doute", () => {
    const one = ok(player(), raid(0));
    const two = ok(one, raid(1));
    const [first] = sortiesOf(two, "raid");
    if (first === undefined) throw new Error("attaque attendue");
    expect(recallOrder(one, first)).toEqual({ type: "cancelRaid" });
    expect(recallOrder(two, first)).toEqual({ type: "cancelRaid", target: at(RIVALS, 0) });
    expect(strikeOrder(two, first)).toEqual({ type: "strikeRaid", target: at(RIVALS, 0) });
    expect(fightingSortie(two, "raid")).toBeNull();
    expect(fightingSortie({ ...two, now: first.arrivesAt }, "raid")).toBe(first);
    expect(deserializeState(serializeState(two))).toEqual(two);
  });

  it("deux combats du même genre ensemble : celui qui finit le premier est montré, même parti le second", () => {
    const two = send(player(), raid(0), raid(1), hunt(0));
    const [far, near] = sortiesOf(two, "raid");
    if (far === undefined || near === undefined) throw new Error("deux attaques attendues");
    const now = near.arrivesAt;
    const late = { ...far, arrivesAt: now - 1, resolveAt: near.resolveAt + 1 };
    expect(fightingSortie({ ...two, now, sorties: [late, near] }, "raid")).toBe(near);
    const same = { ...late, resolveAt: near.resolveAt };
    expect(fightingSortie({ ...two, now, sorties: [same, near] }, "raid")).toBe(same);
  });
});
