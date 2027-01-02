import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId, StatId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { heroGifts, slotBonusWith } from "./hero-page";
import {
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
import { armyHundredths, heroArmyHundredths, withAttackBonus } from "./stats";
import { pair, send } from "./versus.fixture";

const OWN: OwnedHero = { level: 1, stars: 0, experience: 0 };
const LIOPLEURODON = "heros-liopleurodon";
const MOSASAURE = "heros-mosasaure";
const MEGALODON = "heros-megalodon";
const POWERFUL: readonly HeroId[] = [LIOPLEURODON, MOSASAURE, MEGALODON];
const STARS = Array.from({ length: HEROES.maxStars + 1 }, (_, stars) => stars);

function ledBy(state: PlayerState, hero: HeroId | null, owned = OWN): PlayerState {
  const mine = hero === null ? {} : { [hero]: owned };
  return { ...state, heroes: { ...state.heroes, owned: mine, offense: hero, defense: null } };
}

const giftOf = (hero: HeroId, stars: number, stat: StatId): number | undefined =>
  heroGifts(hero, stars).find((gift) => gift.stat === stat)?.percent;

describe("le pouvoir des Légendaires et du Mythique (ADR 0293)", () => {
  it("les trois pouvoirs, de zéro à cinq étoiles : un point de plus à chaque étoile", () => {
    expect(STARS.map((stars) => giftOf(LIOPLEURODON, stars, "attack"))).toEqual([
      10, 11, 12, 13, 14, 15,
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
    for (const hero of [LIOPLEURODON, MEGALODON] as const) {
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
    for (const hero of POWERFUL) {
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
    for (const hero of POWERFUL) expect(fight(hero, 1)).toEqual(fight(hero, 2));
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
