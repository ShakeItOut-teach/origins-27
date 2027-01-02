import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId, StatId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { heroGifts, slotBonusWith } from "./hero-page";
import {
  defensePower,
  deserializeState,
  foePower,
  heroPercent,
  isAlly,
  modifierPercent,
  nearRivals,
  partyOf,
  partySize,
  raidOffer,
  resolveDuel,
  serializeState,
  sortieTo,
} from "./index";
import type { OwnedHero, PlayerState } from "./index";
import { SAVE_VERSION } from "./save-version";
import { ok, player } from "./sorties.fixture";
import { advance } from "./advance";
import { armyHundredths, heroArmyHundredths, heroArmyPercent, withAttackBonus } from "./stats";
import { pair, send } from "./versus.fixture";

const OWN: OwnedHero = { level: 1, stars: 0, experience: 0 };
const LIOPLEURODON = "heros-liopleurodon";
const MOSASAURE = "heros-mosasaure";
const MEGALODON = "heros-megalodon";
const LEEDSICHTHYS = "heros-leedsichthys";
const ATTACKERS: readonly HeroId[] = [
  LIOPLEURODON,
  MOSASAURE,
  MEGALODON,
  "heros-xiphactinus",
  "heros-livyatan",
  "heros-spinosaure",
];
const DEFENDERS: readonly HeroId[] = ["heros-sarcosuchus", "heros-jaekelopterus", LEEDSICHTHYS];
const POWERFUL: readonly HeroId[] = [...ATTACKERS, ...DEFENDERS];
const STARS = Array.from({ length: HEROES.maxStars + 1 }, (_, stars) => stars);

function ledBy(state: PlayerState, hero: HeroId | null, owned = OWN): PlayerState {
  const mine = hero === null ? {} : { [hero]: owned };
  return { ...state, heroes: { ...state.heroes, owned: mine, offense: hero, defense: null } };
}

const giftOf = (hero: HeroId, stars: number, stat: StatId): number | undefined =>
  heroGifts(hero, stars).find((gift) => gift.stat === stat)?.percent;

function guardedBy(state: PlayerState, hero: HeroId, owned = OWN): PlayerState {
  const mine = { ...state.heroes.owned, [hero]: owned };
  return { ...state, heroes: { ...state.heroes, owned: mine, defense: hero } };
}

describe("le pouvoir des Légendaires et des Mythiques (ADR 0293)", () => {
  it("les trois premiers, de zéro à cinq étoiles : un point de plus à chaque étoile", () => {
    expect(STARS.map((stars) => giftOf(LIOPLEURODON, stars, "attack"))).toEqual([
      12, 13, 14, 15, 16, 17,
    ]);
    expect(STARS.map((stars) => giftOf(MOSASAURE, stars, "losses"))).toEqual([
      -15, -16, -17, -18, -19, -20,
    ]);
    expect(STARS.map((stars) => giftOf(MEGALODON, stars, "attack"))).toEqual([
      15, 16, 17, 18, 19, 20,
    ]);
    expect(STARS.map((stars) => giftOf(MEGALODON, stars, "losses"))).toEqual([
      -20, -21, -22, -23, -24, -25,
    ]);
  });

  it("les autres effets, de zéro à cinq étoiles", () => {
    const ends = (hero: HeroId) => [heroGifts(hero, 0), heroGifts(hero, HEROES.maxStars)];
    const one = (stat: StatId, from: number, to: number) => [
      [{ stat, percent: from }],
      [{ stat, percent: to }],
    ];
    const two = (first: [StatId, number, number], second: [StatId, number, number]) =>
      [1, 2].map((end) => [first, second].map((gift) => ({ stat: gift[0], percent: gift[end] })));
    expect(ends(LIOPLEURODON)).toEqual(two(["attack", 12, 17], ["losses", -7, -12]));
    expect(ends("heros-xiphactinus")).toEqual(two(["travelTime", -15, -20], ["losses", -10, -15]));
    expect(ends("heros-sarcosuchus")).toEqual(two(["defense", 14, 19], ["losses", -10, -15]));
    expect(ends("heros-jaekelopterus")).toEqual(one("losses", -15, -20));
    expect(ends("heros-livyatan")).toEqual(two(["attack", 20, 25], ["losses", -16, -21]));
    expect(ends("heros-spinosaure")).toEqual(two(["attack", 20, 25], ["defense", 20, 25]));
    expect(ends(LEEDSICHTHYS)).toEqual(two(["defense", 15, 20], ["losses", -20, -25]));
  });

  it("chaque défenseur sert en défense : plus de force, ou moins de pertes", () => {
    const bare = ledBy(player(), null);
    for (const hero of DEFENDERS) {
      const state = guardedBy(bare, hero);
      const stronger = defensePower(state) > defensePower(guardedBy(bare, "heros-archelon"));
      const safer = modifierPercent(state, "losses") < modifierPercent(bare, "losses");
      expect(stronger || safer, hero).toBe(true);
    }
  });

  it("les pertes évitées par les deux héros réunis s'arrêtent à 25 %", () => {
    const best = { ...OWN, stars: HEROES.maxStars };
    const both = guardedBy(ledBy(player(), MEGALODON, best), LEEDSICHTHYS, best);
    expect(heroPercent(both, "losses")).toBe(-50);
    expect(heroArmyPercent(both, "losses")).toBe(-HEROES.maxPowerPercent);
    const alone = ledBy(player(), MEGALODON, best);
    expect(modifierPercent(both, "losses")).toBe(modifierPercent(alone, "losses"));
    const today = guardedBy(ledBy(player(), MOSASAURE), "heros-coelacanthe");
    expect(heroArmyPercent(today, "losses")).toBe(-23);
  });

  it("les onze autres gardent leur bonus propre, sans pouvoir, que leurs étoiles ne changent pas", () => {
    const others = HERO_IDS.filter((hero) => !POWERFUL.includes(hero));
    expect(others).toHaveLength(11);
    expect(others.map((hero) => heroGifts(hero, 0))).toEqual([
      [{ stat: "storage", percent: 5 }],
      [{ stat: "losses", percent: -5 }],
      [{ stat: "upkeep", percent: -5 }],
      [{ stat: "losses", percent: -8 }],
      [{ stat: "travelTime", percent: -8 }],
      [{ stat: "storage", percent: 8 }],
      [{ stat: "huntProteins", percent: 10 }],
      [{ stat: "gather", percent: 10 }],
      [{ stat: "carry", percent: 10 }],
      [{ stat: "losses", percent: -10 }],
      [{ stat: "huntProteins", percent: 15 }],
    ]);
    for (const hero of others) {
      expect(heroGifts(hero, HEROES.maxStars), hero).toEqual(heroGifts(hero, 0));
    }
  });

  it("le niveau et les recherches ne montent jamais le pouvoir ; l'étoile, si", () => {
    const base = player();
    const fierce = { ...base, evolutions: { ...base.evolutions, ferocity: 20 } };
    for (const level of [1, 15, HEROES.maxLevel]) {
      for (const state of [base, fierce]) {
        const spared = (stars: number) =>
          heroPercent(ledBy(state, MOSASAURE, { ...OWN, level, stars }), "losses");
        expect([spared(0), spared(3)]).toEqual([-15, -18]);
      }
    }
  });

  it("la place montre la force et l'attaque du pouvoir ensemble", () => {
    const state = ledBy(player(), LIOPLEURODON);
    const shown = slotBonusWith(state, "offense", LIOPLEURODON, OWN);
    expect(shown).toEqual({ stat: "attack", hundredths: heroArmyHundredths(state, "attack") });
    const bare = { ...state, heroes: { ...state.heroes, offense: null } };
    expect(shown?.hundredths).toBe(
      armyHundredths(state, "attack") - armyHundredths(bare, "attack"),
    );
    expect(shown?.hundredths).toBeGreaterThan(1000);
  });

  it("avec son pouvoir, un héros pèse toujours 25 % de l'attaque au plus", () => {
    for (const hero of ATTACKERS) {
      const owned = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };
      const state = ledBy(player(), hero, owned);
      const whole = withAttackBonus(state, 1_000_000);
      const alone = withAttackBonus(ledBy(player(), null), 1_000_000);
      const share = ((whole - alone) * 100) / whole;
      expect(share, hero).toBeLessThanOrEqual(HEROES.maxArmySharePercent);
      expect(share, hero).toBeGreaterThan(HEROES.maxArmySharePercent - 0.1);
    }
  });
});

describe("un pouvoir se calcule avant le départ, sans tirage (B-25)", () => {
  const BIG = partyOf({ hunter: 150, armored: 150, swift: 150 });
  const crowd = player({ troops: partyOf({ hunter: 500, armored: 500, swift: 500 }) });
  const rival = nearRivals(crowd).find((one) => !isAlly(crowd, one));
  if (rival === undefined) throw new Error("rival attendu");
  const target = rival;

  function raided(state: PlayerState) {
    const sent = ok(state, { type: "sendRaid", rival: target.id, party: BIG });
    const sortie = sortieTo(sent, target.id);
    if (sortie?.type !== "raid") throw new Error("attaque attendue");
    const back = advance(sent, sortie.returnsAt);
    const event = back.events.find((one) => one.type === "raidResolved");
    if (event?.type !== "raidResolved") throw new Error("combat attendu");
    return { power: sortie.power, lost: partySize(partyOf(event.losses)), won: event.won };
  }

  it("la garde prévue avant le départ est celle du combat, quelle que soit la graine", () => {
    for (const hero of ATTACKERS) {
      const state = ledBy(crowd, hero);
      const first = raided(state);
      const { guard } = raidOffer(state, target, state.now);
      expect(first.power, hero).toBe(foePower(state, guard));
      for (const seed of [1, 2, 3]) {
        expect(raided({ ...state, seed, rngState: seed }), hero).toEqual(first);
      }
    }
  });

  it("les pouvoirs agissent : garde affaiblie par l'attaque, cellules sauvées par l'esquive", () => {
    const none = raided(ledBy(crowd, null));
    const critical = raided(ledBy(crowd, LIOPLEURODON));
    const dodge = raided(ledBy(crowd, MOSASAURE));
    const jaws = raided(ledBy(crowd, MEGALODON));
    expect(critical.power).toBeLessThan(dodge.power);
    expect(jaws.power).toBeLessThan(critical.power);
    expect(none.lost).toBeGreaterThan(0);
    expect(dodge.lost).toBeLessThan(none.lost);
    expect(jaws.lost).toBeLessThanOrEqual(dodge.lost);
  });

  it("à forces égales, deux duels donnent le même résultat", () => {
    const { a, d } = pair(400, 200);
    const fight = (hero: HeroId | null, seed: number) => {
      const attacker = ledBy({ ...a, seed, rngState: seed }, hero);
      const sent = send(attacker, d, 400);
      if (!sent.ok) throw new Error(sent.error);
      const raid = sent.state.sorties[0];
      if (raid?.type !== "raid") throw new Error("attaque attendue");
      const { summary } = resolveDuel({
        attack: "a",
        attacker: sent.state,
        defender: d,
        helpers: [],
        resolveAt: raid.resolveAt,
      });
      if (summary === null) throw new Error("combat attendu");
      return summary;
    };
    for (const hero of ATTACKERS) expect(fight(hero, 1)).toEqual(fight(hero, 2));
    const without = fight(null, 1);
    expect(fight(LIOPLEURODON, 1).attackerForce).toBeGreaterThan(without.attackerForce * 1.1);
    expect(fight(MOSASAURE, 1).attackerLost).toBeLessThan(without.attackerLost);
  });

  it("la sauvegarde ne change pas de version : les étoiles d'un héros suffisent à son pouvoir", () => {
    const state = ledBy(player(), MEGALODON, { ...OWN, stars: 4 });
    const read = deserializeState(serializeState(state));
    expect(SAVE_VERSION).toBe(57);
    expect(modifierPercent(read, "losses")).toBe(modifierPercent(state, "losses"));
    expect(armyHundredths(read, "attack")).toBe(armyHundredths(state, "attack"));
  });
});

describe("les six nouveaux héros dans une partie d'avant (ADR 0293)", () => {
  const NEW: readonly HeroId[] = [
    "heros-xiphactinus",
    "heros-sarcosuchus",
    "heros-jaekelopterus",
    "heros-livyatan",
    "heros-spinosaure",
    LEEDSICHTHYS,
  ];

  function former(state: PlayerState): string {
    const raw = JSON.parse(serializeState(state)) as {
      heroes: { cells: Record<string, number | undefined> };
    };
    const cells = Object.fromEntries(
      Object.entries(raw.heroes.cells).filter(([id]) => !NEW.some((hero) => hero === id)),
    );
    return JSON.stringify({ ...raw, heroes: { ...raw.heroes, cells } });
  }

  it("s'ouvre sans rien perdre : zéro essence pour les six, le reste identique", () => {
    const state = ledBy(player(), MEGALODON, { level: 9, stars: 2, experience: 40 });
    const rich = {
      ...state,
      heroes: { ...state.heroes, amber: 77, cells: { ...state.heroes.cells, [MOSASAURE]: 64 } },
    };
    expect(former(rich)).toBe(serializeState(rich));
    const read = deserializeState(former(rich));
    expect(serializeState(read)).toBe(former(rich));
    for (const hero of NEW) expect(read.heroes.cells[hero]).toBe(0);
    expect(read.heroes.cells[MOSASAURE]).toBe(64);
  });

  it("les essences d'un nouveau héros se gardent, et ne s'écrivent que s'il y en a", () => {
    const state = player();
    const cells = { ...state.heroes.cells, "heros-livyatan": 12 };
    const text = serializeState({ ...state, heroes: { ...state.heroes, cells } });
    expect(text).toContain('"heros-livyatan":12');
    expect(text).not.toContain("heros-spinosaure");
    expect(deserializeState(text).heroes.cells).toEqual(cells);
  });

  it("des essences d'un ancien héros absentes ou abîmées restent refusées (B-20)", () => {
    const text = former(ledBy(player(), MEGALODON));
    const raw = JSON.parse(text) as { heroes: { cells: Record<string, unknown> } };
    const broken = (cells: Record<string, unknown>) =>
      JSON.stringify({ ...raw, heroes: { ...raw.heroes, cells } });
    const missing = Object.fromEntries(
      Object.entries(raw.heroes.cells).filter(([id]) => id !== MOSASAURE),
    );
    expect(() => deserializeState(broken(missing))).toThrow();
    const spoiled = { ...raw.heroes.cells, "heros-livyatan": -1 };
    expect(() => deserializeState(broken(spoiled))).toThrow();
  });
});
