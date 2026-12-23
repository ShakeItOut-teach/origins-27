/**
 * Le Grand prédateur rapporte plus à qui attaque bien (ADR 0079, décision 3 ; spécification des
 * 27 chemins, partie 16, point 9) : le butin d'un pillage **gagné** contre un organisme simulé
 * grandit de son pourcentage. Jamais dans un duel entre humains (ADR 0129), en défense, en
 * récolte, en chasse, ni sur une attaque perdue. La charge des survivantes et la place en réserve
 * restent des limites.
 * Aucun tirage (B-25), aucun malus de branche (ADR 0069, décision 7).
 */
import { BALANCE, BANNER_IDS } from "@o27/data";
import type { PathId, TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { attackBy } from "./incoming";
import {
  advance,
  applyOrder,
  capacity,
  createPlayer,
  DAY_MS,
  humanCard,
  isAlly,
  MICRO,
  modifierPercent,
  oceanRivals,
  partyOf,
  pathWonLoot,
  placeOffer,
  reachableRivals,
  resolveDuel,
  visiblePlaces,
  visiblePrey,
  withCrowd,
} from "./index";
import type { GameEvent, PlayerState, Raid, Rival } from "./index";
import { raidBack } from "./loot";
import { firstSortie } from "./sorties";

const SEASON = 1_800_000_000_000;
/** Jour 18, une heure après minuit : les trois fourches (jours 4, 9 et 17) sont passées. */
const NOW = SEASON + 17 * DAY_MS + 3_600_000;
const BODIES: readonly (PathId | null)[] = ["shell", "colony", "greatPredator", null];
const OTHERS: readonly (PathId | null)[] = ["shell", "colony", null];
const BONUS = BALANCE.paths.branches.greatPredator.wonLootPercent;
const SEEDS = [3, 1_234, 987_654] as const;
/** Une grosse armée à gènes (aucun contre de branche), qui porte bien plus que le butin. */
const ARMY: Partial<Record<TroopId, number>> = { krill: 400, larvacean: 300 };
/** Un groupe pour le duel : assez fort pour gagner, assez petit pour que la cible vaille le combat. */
const DUEL_PARTY: Partial<Record<TroopId, number>> = { krill: 20, larvacean: 5 };

/**
 * Un joueur du palier 11 au jour 18, réserves vides et très grandes, qui a pris le souffle, la
 * perception (l'Œil, qui ne touche pas à la charge) et ce corps. `levels` : des niveaux de Vacuole.
 */
function player(
  body: PathId | null,
  troops: Partial<Record<TroopId, number>> = ARMY,
  seed = 7,
  slot = 4,
  levels = 30,
): PlayerState {
  const born = createPlayer(seed, SEASON, NOW, { worldSeed: 27, slot });
  return {
    ...born,
    tier: BALANCE.paths.forks.body.tier,
    energy: BALANCE.energy.max,
    organelles: { ...born.organelles, vacuole: born.organelles.vacuole + levels },
    paths: {
      breath: { path: "photosynthesis", at: SEASON + 4 * DAY_MS },
      sense: { path: "ocellus", at: SEASON + 9 * DAY_MS },
      body: body === null ? null : { path: body, at: SEASON + 16 * DAY_MS + 3_600_000 },
    },
    troops: partyOf(troops),
    resources: { sugar: 0, bricks: 0, proteins: 0 },
    shieldUntil: 0,
    nextRaidAt: NOW + 20 * DAY_MS,
  };
}

/** Un organisme à piller, ni humain ni allié. */
function target(state: PlayerState): Rival {
  const found = reachableRivals(state).find((rival) => !rival.human && !isAlly(state, rival));
  if (found === undefined) throw new Error("organisme attendu");
  return found;
}

/** Le pillage parti : le groupe en route, ce qu'il y a à prendre chez la cible. */
function sent(state: PlayerState, troops: Partial<Record<TroopId, number>> = ARMY): Raid {
  const party = partyOf(troops);
  const result = applyOrder(state, { type: "sendRaid", rival: target(state).id, party }, NOW);
  const raid = result.ok ? firstSortie(result.state, "raid") : null;
  if (raid === null) throw new Error("pillage attendu");
  return raid;
}

/** Ce que le joueur range au retour d'un groupe d'attaque. */
function returned(events: readonly GameEvent[]) {
  const back = events.find((event) => event.type === "raidReturned");
  if (back?.type !== "raidReturned") throw new Error("retour attendu");
  return back;
}

/** Un pillage joué jusqu'au bout, combat compris : la partie au retour, et ce qu'elle a rangé. */
function plundered(body: PathId | null) {
  const state = player(body);
  const party = partyOf(ARMY);
  const went = applyOrder(state, { type: "sendRaid", rival: target(state).id, party }, NOW);
  if (!went.ok) throw new Error("pillage attendu");
  const raid = firstSortie(went.state, "raid");
  if (raid === null) throw new Error("pillage attendu");
  const home = advance(went.state, raid.returnsAt);
  return { raid, home: home.state, back: returned(home.events) };
}

/** Le pillage gagné (ou perdu), sans pertes : on ne compare que le butin. */
function decided(raid: Raid, won: boolean): Raid {
  return { ...raid, outcome: { won, struck: false, losses: partyOf() } };
}

/** Toute la place libre de la réserve. */
function roomOf(state: PlayerState) {
  return {
    sugar: capacity(state, "sugar") - state.resources.sugar,
    bricks: capacity(state, "bricks") - state.resources.bricks,
    proteins: capacity(state, "proteins") - state.resources.proteins,
  };
}

const grown = (amount: number): number => Math.floor((amount * (100 + BONUS)) / 100);

describe("la statistique de branche : le butin des attaques gagnées", () => {
  it("le Grand prédateur grandit le butin de son pourcentage ; les autres corps, et sans corps, rien", () => {
    expect(BONUS).toBeGreaterThan(0);
    expect(pathWonLoot(player("greatPredator"), 1_000 * MICRO)).toBe(grown(1_000 * MICRO));
    for (const body of OTHERS) expect(pathWonLoot(player(body), 1_000 * MICRO)).toBe(1_000 * MICRO);
    // Une partie au palier du corps qui n'a encore choisi aucune fourche.
    const fresh = { ...player(null), paths: { breath: null, sense: null, body: null } };
    expect(pathWonLoot(fresh, 1_000 * MICRO)).toBe(1_000 * MICRO);
  });
});

describe("piller un organisme : le butin d'une attaque gagnée", () => {
  it("le Grand prédateur range son pourcentage de plus que ce que la cible offrait", () => {
    const { raid, home, back } = plundered("greatPredator");
    expect(back.won).toBe(true);
    expect(raid.sugar).toBeGreaterThan(0);
    expect(back.gained).toEqual({
      sugar: grown(raid.sugar),
      bricks: grown(raid.bricks),
      proteins: grown(raid.proteins),
    });
    expect(back.lost).toBe(0);
    expect(home.resources.sugar).toBe(grown(raid.sugar));
    expect(home.counters.lootTaken).toBe(
      Math.floor((grown(raid.sugar) + grown(raid.bricks) + grown(raid.proteins)) / MICRO),
    );
  });

  it("la Coque, la Colonie et sans corps : le butin tel que la cible l'offrait", () => {
    for (const body of OTHERS) {
      const { raid, back } = plundered(body);
      expect(back.won).toBe(true);
      expect(back.gained).toEqual({
        sugar: raid.sugar,
        bricks: raid.bricks,
        proteins: raid.proteins,
      });
    }
  });

  it("une attaque perdue ne rapporte rien, au Grand prédateur non plus", () => {
    for (const body of BODIES) {
      const state = player(body);
      const step = raidBack(state, decided(sent(state), false), roomOf(state));
      expect(returned(step.events).gained).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
      expect(step.state.resources).toEqual(state.resources);
    }
  });

  it("la charge des survivantes reste la limite : le bonus grandit ce qu'on prend, pas ce qu'on porte", () => {
    // Trois cellules qui portent bien moins que ce que la cible offre.
    const few = { krill: 3 };
    const load = 3 * BALANCE.troops.krill.carry * BALANCE.rivals.raid.carryPerCell * MICRO;
    const gainedBy = (body: PathId | null) => {
      const state = player(body, few);
      const carry = Math.floor((load * (100 + modifierPercent(state, "carry"))) / 100);
      const step = raidBack(state, decided(sent(state, few), true), roomOf(state));
      return { carry, gained: returned(step.events).gained };
    };
    const mine = gainedBy("greatPredator");
    const plain = gainedBy(null);
    expect(mine.carry).toBe(plain.carry);
    expect(mine.gained.sugar + 2 * mine.gained.bricks).toBeLessThanOrEqual(mine.carry);
    // Charge pleine dans les deux cas : le Grand prédateur ne porte rien de plus (arrondis près).
    expect(Math.abs(mine.gained.sugar - plain.gained.sugar)).toBeLessThanOrEqual(1);
    expect(Math.abs(mine.gained.bricks - plain.gained.bricks)).toBeLessThanOrEqual(1);
  });

  it("la place en réserve reste la limite : le reste est laissé à la cible, rien n'est jeté", () => {
    // ADR 0124 : le groupe ne charge que ce que la réserve peut garder.
    const state = player("greatPredator");
    const raid = decided(sent(state), true);
    const room = { sugar: 1_000 * MICRO, bricks: 500 * MICRO, proteins: 10 * MICRO };
    expect(grown(raid.sugar)).toBeGreaterThan(room.sugar);
    const back = returned(raidBack(state, raid, room).events);
    expect(back.gained).toEqual(room);
    expect(back.lost).toBe(0);
  });

  it("réserve de sucre et de briques pleine : la charge rapporte des protéines (ADR 0124)", () => {
    // Trois cellules : sans réserve à respecter, le sucre et les briques prennent toute leur charge.
    const few = { krill: 3 };
    const state = player(null, few);
    const raid = decided(sent(state, few), true);
    expect(raid.proteins).toBeGreaterThan(0);
    const roomy = returned(raidBack(state, raid, roomOf(state)).events);
    expect(roomy.gained.proteins).toBe(0);
    const full = returned(
      raidBack(state, raid, { sugar: 0, bricks: 0, proteins: 1_000_000 * MICRO }).events,
    );
    expect(full.gained.sugar + full.gained.bricks).toBe(0);
    expect(full.gained.proteins).toBeGreaterThan(0);
    expect(full.lost).toBe(0);
  });

  it("même pillage, trois graines : même butin ; l'état reçu n'est jamais modifié", () => {
    const outcomes = SEEDS.map((seed) => {
      const state = player("greatPredator", ARMY, seed);
      const raid = decided(sent(state), true);
      const before = JSON.stringify(state);
      const step = raidBack(state, raid, roomOf(state));
      expect(JSON.stringify(state)).toBe(before);
      expect(raidBack(state, raid, roomOf(state))).toEqual(step);
      return returned(step.events).gained;
    });
    expect(outcomes[1]).toEqual(outcomes[0]);
    expect(outcomes[2]).toEqual(outcomes[0]);
  });
});

describe("ni la chasse, ni la récolte, ni la défense ne changent", () => {
  it("une chasse gagnée rapporte autant au Grand prédateur qu'aux autres", () => {
    const prey = visiblePrey(27, 4)[0];
    if (prey === undefined) throw new Error("proie attendue");
    const gains = BODIES.map((body) => {
      const state = player(body);
      const party = partyOf({ krill: 50 });
      const hunting = applyOrder(state, { type: "sendHunt", prey: prey.id, party }, NOW);
      if (!hunting.ok) throw new Error("chasse attendue");
      const home = advance(hunting.state, firstSortie(hunting.state, "hunt")?.returnsAt ?? NOW);
      const back = home.events.find((event) => event.type === "huntReturned");
      if (back?.type !== "huntReturned") throw new Error("retour attendu");
      const { battle, ...gained } = back;
      expect(battle?.defender.total).toBe(firstSortie(hunting.state, "hunt")?.power);
      return { back: gained, proteins: home.state.resources.proteins };
    });
    expect(gains[0]?.back).toMatchObject({ won: true });
    expect(gains[0]?.proteins).toBeGreaterThan(0);
    for (const gain of gains) expect(gain).toEqual(gains[0]);
  });

  it("une récolte rapporte autant au Grand prédateur qu'aux autres", () => {
    const place = visiblePlaces(27, 4)[0];
    if (place === undefined) throw new Error("lieu attendu");
    const homes = BODIES.map((body) => {
      const state = player(body, {});
      const went = applyOrder(state, { type: "sendExpedition", place: place.id }, NOW);
      if (!went.ok) throw new Error(`récolte refusée : ${went.error}`);
      return advance(went.state, NOW + placeOffer(place).durationMs).state.resources;
    });
    expect((homes[0]?.sugar ?? 0) + (homes[0]?.bricks ?? 0)).toBeGreaterThan(0);
    for (const home of homes) expect(home).toEqual(homes[0]);
  });

  it("pillé par un organisme, le Grand prédateur perd autant que les autres", () => {
    const losses = (["colony", "greatPredator", null] as const).map((body) => {
      const state = {
        ...player(body, {}),
        resources: { sugar: 5_000 * MICRO, bricks: 5_000 * MICRO, proteins: 500 * MICRO },
      };
      const step = attackBy(state, target(state), NOW);
      expect(step.events[0]?.type).toBe("attackSuffered");
      return step.state.resources;
    });
    expect(losses[0]?.sugar).toBeLessThan(5_000 * MICRO);
    for (const left of losses) expect(left).toEqual(losses[0]);
  });
});

describe("le duel entre humains : le butin d'une attaque gagnée", () => {
  /** Un duel joué par le serveur, puis le retour de l'attaquant chez lui. */
  function duel(body: PathId | null, seed = 7) {
    const flag = (state: PlayerState, index: number): PlayerState =>
      state.alliance === null
        ? state
        : { ...state, alliance: { ...state.alliance, banner: BANNER_IDS[index] ?? "mer" } };
    const alone = flag(advance(player(body, DUEL_PARTY, seed), NOW).state, 0);
    const near = oceanRivals(alone)[0];
    if (near === undefined) throw new Error("voisin attendu");
    const rich = {
      ...player(null, { hunter: 5 }, seed + 1, Number(near.id.slice(2)), 60),
      resources: { sugar: 3_000 * MICRO, bricks: 3_000 * MICRO, proteins: 300 * MICRO },
    };
    const d = withCrowd(flag(advance(rich, NOW).state, 1), { cards: [humanCard(alone)] });
    const a = withCrowd(alone, { cards: [humanCard(d)] });
    const party = partyOf(DUEL_PARTY);
    const order = { type: "sendRaid", rival: `o:${String(d.slot)}`, party } as const;
    const went = applyOrder(a, order, NOW, { opponent: d });
    if (!went.ok) throw new Error(`ordre refusé : ${went.error}`);
    const fought = resolveDuel({ attack: "x", attacker: went.state, defender: d, helpers: [] });
    const raid = firstSortie(fought.attacker.state, "raid");
    if (raid === null) throw new Error("attaque attendue");
    const home = advance(fought.attacker.state, raid.returnsAt);
    return { raid, defender: fought.defender.state, back: returned(home.events) };
  }

  it("le Grand prédateur ne range que ce qu'il a pris à l'espèce humaine (ADR 0129)", () => {
    const mine = duel("greatPredator");
    expect(mine.back.won).toBe(true);
    expect(mine.raid.sugar).toBeGreaterThan(0);
    // Ce que la cible a perdu, sous son plafond de la semaine, et pas un pourcentage de plus…
    expect(mine.back.gained).toEqual({
      sugar: mine.raid.sugar,
      bricks: mine.raid.bricks,
      proteins: mine.raid.proteins,
    });
    expect(mine.back.lost).toBe(0);
    // … est le même que face à un attaquant sans corps : la défense n'y perd rien de plus.
    const plain = duel(null);
    expect(plain.back.won).toBe(true);
    expect(plain.defender.resources).toEqual(mine.defender.resources);
    expect(plain.back.gained).toEqual({
      sugar: plain.raid.sugar,
      bricks: plain.raid.bricks,
      proteins: plain.raid.proteins,
    });
  });

  it("même duel, trois graines : le Grand prédateur rapporte ce qu'un attaquant sans corps rapporte", () => {
    for (const seed of SEEDS) {
      const mine = duel("greatPredator", seed);
      const plain = duel(null, seed);
      expect(mine.back.gained.sugar).toBeGreaterThan(0);
      expect(mine.back.gained).toEqual({
        sugar: mine.raid.sugar,
        bricks: mine.raid.bricks,
        proteins: mine.raid.proteins,
      });
      expect(mine.defender.resources).toEqual(plain.defender.resources);
    }
  });
});
