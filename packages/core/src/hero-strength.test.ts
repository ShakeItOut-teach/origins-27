/**
 * La force des héros grandit avec trois recherches (Férocité, Ténacité, Courant porteur), et la
 * part des héros dans la force de l'armée ne dépasse jamais un plafond des données (décision du
 * propriétaire du 19/12/2026 : « le héros ne dépasse pas les 25% de la puissance de notre armée
 * sans l'APEX »).
 */
import { BALANCE, EVOLUTION_IDS, HEROES, HERO_IDS, ORGANELLE_IDS } from "@o27/data";
import type { EvolutionId, HeroId, HeroSlot } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  createPlayer,
  defensePower,
  evolutionBonus,
  gatherOffer,
  heroArmyHundredths,
  heroArmyPercent,
  heroHundredths,
  heroPercent,
  heroPower,
  heroSlotBonus,
  heroSlotBonusIn,
  modifierPercent,
  newHeroes,
  nucleusPercent,
  oceanRivals,
  partyOf,
  playerDeposits,
  raidOffer,
  travelMs,
} from "./index";
import type { OwnedHero, PlayerState } from "./index";
import { heroGifts } from "./hero-page";
import { compoundPercent, withAttackBonus } from "./stats";

const T0 = 1_800_000_000_000;
const OWN: OwnedHero = { level: 1, stars: 0, experience: 0 };
const TOP = BALANCE.research.maxLevel;
const SHARE = HEROES.maxArmySharePercent;

const BEST: OwnedHero = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };

/** Une partie neuve, ces héros en place, ces recherches à ces niveaux. */
function placed(
  heroes: Partial<Record<HeroSlot, readonly [HeroId, OwnedHero]>>,
  levels: Partial<Record<EvolutionId, number>> = {},
): PlayerState {
  const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const owned: Partial<Record<HeroId, OwnedHero>> = {};
  for (const entry of Object.values(heroes)) owned[entry[0]] = entry[1];
  return {
    ...state,
    evolutions: { ...state.evolutions, ...levels },
    heroes: {
      ...newHeroes(),
      owned,
      offense: heroes.offense?.[0] ?? null,
      defense: heroes.defense?.[0] ?? null,
    },
  };
}

/** La part des héros dans la force finale de l'armée, en fraction : héros / (100 + tout). */
function armyShare(state: PlayerState, stat: "attack" | "defense"): number {
  return heroArmyPercent(state, stat) / (100 + modifierPercent(state, stat));
}

const FLOOR = HEROES.movementFloorPercent * 100;

function travelOf(state: PlayerState, slot: HeroSlot): number {
  const other = slot === "offense" ? "defense" : "offense";
  const alone = { ...state, heroes: { ...state.heroes, [other]: null } };
  return heroHundredths(alone, "travelTime");
}

const jaws = (stat: "attack" | "losses"): number =>
  heroGifts("heros-megalodon", BEST.stars).find((gift) => gift.stat === stat)?.percent ?? 0;

describe("les recherches renforcent le héros de leur place", () => {
  it("la Férocité : de la force au héros offensif, selon son niveau, rien d'autre", () => {
    for (const level of [0, 1, 7, TOP]) {
      const state = placed({ offense: ["heros-megalodon", BEST] }, { ferocity: level });
      const power = heroPower("heros-megalodon", BEST);
      const expected = Math.trunc((power * (100 + evolutionBonus("ferocity", level))) / 1000);
      expect(heroSlotBonus("heros-megalodon", BEST, "offense", state)).toEqual({
        stat: "attack",
        percent: expected,
      });
      expect(heroPercent(state, "attack")).toBe(expected + jaws("attack"));
      expect(heroPercent(state, "losses")).toBe(jaws("losses"));
    }
    // Sans partie, le chiffre d'avant ; une autre recherche ne le change pas.
    const base = Math.trunc(heroPower("heros-megalodon", BEST) / 10);
    expect(heroSlotBonus("heros-megalodon", BEST, "offense").percent).toBe(base);
    const other = placed({ offense: ["heros-megalodon", BEST] }, { rampart: TOP, current: TOP });
    expect(heroPercent(other, "attack")).toBe(base + jaws("attack"));
  });

  it("la Ténacité : de la force au héros défensif, selon son niveau, son bonus propre non", () => {
    const owned: OwnedHero = { level: 12, stars: 3, experience: 40 };
    const power = heroPower("heros-bothriolepis", owned);
    for (const level of [0, 1, 7, TOP]) {
      const state = placed({ defense: ["heros-bothriolepis", owned] }, { rampart: level });
      expect(heroPercent(state, "defense")).toBe(
        Math.trunc((power * (100 + evolutionBonus("rampart", level))) / 1000),
      );
      expect(heroPercent(state, "upkeep")).toBe(
        HEROES.heroes["heros-bothriolepis"].unique?.percent,
      );
    }
    const wrong = placed({ defense: ["heros-bothriolepis", owned] }, { ferocity: TOP });
    expect(heroPercent(wrong, "defense")).toBe(Math.trunc(power / 10));
  });

  it("le Courant porteur : de la force au héros de mouvement, selon son niveau, aux deux places", () => {
    const owned: OwnedHero = { level: 20, stars: 5, experience: 0 };
    const power = heroPower("heros-basilosaurus", owned);
    for (const slot of ["offense", "defense"] as const) {
      for (const level of [0, 1, TOP]) {
        const state = placed({ [slot]: ["heros-basilosaurus", owned] }, { current: level });
        const expected = -Math.trunc(
          (power * HEROES.movementPercent * (100 + evolutionBonus("current", level))) / 100_000,
        );
        expect(heroPercent(state, "travelTime")).toBe(expected);
        expect(heroSlotBonus("heros-basilosaurus", owned, slot, state).percent).toBe(expected);
      }
    }
    // La Férocité ne touche pas un héros de mouvement, même à la place offensive.
    const fierce = placed({ offense: ["heros-basilosaurus", owned] }, { ferocity: TOP });
    expect(heroPercent(fierce, "travelTime")).toBe(
      -Math.trunc((power * HEROES.movementPercent) / 1000),
    );
  });

  it("chaque étoile, chaque niveau et chaque niveau de recherche d'un héros d'attaque ou de défense change la force, même quand le pour cent affiché ne bouge pas (ADR 0173)", () => {
    const crowd = partyOf({ hunter: 1_000_000 });
    const fighters = HERO_IDS.filter((hero) => HEROES.heroes[hero].role !== "movement");
    expect(fighters).toHaveLength(HERO_IDS.length - 2);
    for (const hero of fighters) {
      const slot = HEROES.heroes[hero].role === "defense" ? "defense" : "offense";
      const research = slot === "offense" ? "ferocity" : "rampart";
      const force = (owned: OwnedHero, level: number): number => {
        const state = placed({ [slot]: [hero, owned] }, { [research]: level });
        return slot === "offense"
          ? withAttackBonus(state, 1_000_000)
          : defensePower({ ...state, troops: crowd });
      };
      for (let stars = 1; stars <= 3; stars += 1) {
        expect(force({ ...OWN, stars }, 0), hero).toBeGreaterThan(
          force({ ...OWN, stars: stars - 1 }, 0),
        );
      }
      for (let level = 2; level <= 15; level += 1) {
        expect(force({ ...OWN, level }, 0), hero).toBeGreaterThan(
          force({ ...OWN, level: level - 1 }, 0),
        );
      }
      for (let level = 1; level <= TOP; level += 1) {
        expect(force(OWN, level), hero).toBeGreaterThan(force(OWN, level - 1));
      }
    }
  });

  it("les trois recherches renforcent de 5 % par niveau en moyenne jusqu'à l'ancrage (données)", () => {
    expect(BALANCE.evolutions.ferocity).toMatchObject({ stat: "heroAttack", percentPerLevel: 5 });
    expect(BALANCE.evolutions.rampart).toMatchObject({ stat: "heroDefense", percentPerLevel: 5 });
    expect(BALANCE.evolutions.current).toMatchObject({ stat: "heroSpeed", percentPerLevel: 5 });
    const anchor = BALANCE.research.bonusAnchorLevel;
    for (const id of ["ferocity", "rampart", "current"] as const) {
      expect(evolutionBonus(id, anchor)).toBe(5 * anchor);
    }
  });
});

describe("le plafond : le héros ne pèse jamais plus de 25 % de l'armée, hors APEX", () => {
  const strongest = (): PlayerState =>
    placed(
      { offense: ["heros-megalodon", BEST], defense: ["heros-archelon", BEST] },
      { ferocity: TOP, rampart: TOP, current: TOP },
    );

  it("le plafond vaut 25 (données)", () => {
    expect(SHARE).toBe(25);
  });

  it("le meilleur héros, toutes les recherches au plus haut : 25 % au plus, en attaque et en défense", () => {
    const state = strongest();
    for (const stat of ["attack", "defense"] as const) {
      expect(armyShare(state, stat)).toBeLessThanOrEqual(SHARE / 100);
    }
    // Contre-épreuve : sans le plafond, sa part dépasserait de loin 25 %.
    const raw = heroPercent(state, "attack");
    const others = modifierPercent(state, "attack") - heroArmyPercent(state, "attack");
    expect(raw / (100 + others + raw)).toBeGreaterThan(SHARE / 100);
    expect(heroArmyPercent(state, "attack")).toBeLessThan(raw);
    // Le plafond suit le reste de l'armée : plus de Toxines, plus de place pour le héros.
    const venom = { ...state, evolutions: { ...state.evolutions, venom: TOP } };
    expect(heroArmyPercent(venom, "attack")).toBeGreaterThan(heroArmyPercent(state, "attack"));
    expect(armyShare(venom, "attack")).toBeLessThanOrEqual(SHARE / 100);
  });

  it("au combat aussi, le meilleur héros pèse 25 % de la force d'attaque au plus", () => {
    const state = strongest();
    const leaderless = { ...state, heroes: { ...state.heroes, offense: null } };
    const whole = withAttackBonus(state, 1_000_000);
    const share = (whole - withAttackBonus(leaderless, 1_000_000)) / whole;
    expect(share).toBeLessThanOrEqual(SHARE / 100);
    expect(share).toBeGreaterThan(SHARE / 100 - 0.001);
  });

  it("tout au plus haut, seuls un Légendaire ou un Mythique atteignent les 25 % (ADR 0173, décision 5)", () => {
    const all = <T extends string>(ids: readonly T[]): Record<T, number> =>
      Object.fromEntries(ids.map((id) => [id, TOP])) as Record<T, number>;
    const at = (hero: HeroId, stars: number): PlayerState => ({
      ...placed({ offense: [hero, { ...BEST, stars }] }, all(EVOLUTION_IDS)),
      organelles: all(ORGANELLE_IDS),
    });
    const attackers = HERO_IDS.filter((hero) => {
      const { role } = HEROES.heroes[hero];
      return role === "attack" || role === "mixed";
    });
    for (const hero of attackers) {
      const { rarity } = HEROES.heroes[hero];
      const high = rarity === "legendary" || rarity === "mythic";
      const state = at(hero, high ? (rarity === "mythic" ? 1 : 3) : HEROES.maxStars);
      const [counted, whole] = [heroArmyPercent(state, "attack"), heroPercent(state, "attack")];
      if (high) expect(counted, hero).toBeLessThan(whole);
      else expect(counted, hero).toBe(whole);
    }
    expect(new Set(attackers.map((hero) => HEROES.heroes[hero].rarity)).size).toBe(6);
  });

  it("un héros faible n'est pas touché : sa part reste sous 25 %", () => {
    const state = placed({ offense: ["heros-limule", OWN], defense: ["heros-ammonite", OWN] });
    for (const stat of ["attack", "defense"] as const) {
      expect(heroArmyPercent(state, stat)).toBe(heroPercent(state, stat));
      expect(heroArmyPercent(state, stat)).toBeGreaterThan(0);
      expect(armyShare(state, stat)).toBeLessThan(SHARE / 100);
    }
  });

  it("pour tout héros, tout niveau, toute recherche, la part reste sous le plafond", () => {
    const heroAt = (slot: HeroSlot) =>
      fc.constantFrom(
        ...HERO_IDS.filter((hero) => {
          const role = HEROES.heroes[hero].role;
          return slot === "offense" ? role !== "defense" : role !== "attack";
        }),
      );
    const owned = fc.record({
      level: fc.integer({ min: 1, max: HEROES.maxLevel }),
      stars: fc.integer({ min: 0, max: HEROES.maxStars }),
      experience: fc.constant(0),
    });
    const level = fc.integer({ min: 0, max: TOP });
    fc.assert(
      fc.property(
        heroAt("offense"),
        heroAt("defense"),
        owned,
        owned,
        fc.record({ ferocity: level, rampart: level, venom: level, shell: level }),
        (attacker, guard, one, two, levels) => {
          if (attacker === guard) return;
          const state = placed({ offense: [attacker, one], defense: [guard, two] }, levels);
          for (const stat of ["attack", "defense"] as const) {
            expect(armyShare(state, stat)).toBeLessThanOrEqual(SHARE / 100);
            expect(heroArmyPercent(state, stat)).toBeLessThanOrEqual(heroPercent(state, stat));
          }
        },
      ),
    );
  });

  it("l'écran lit le chiffre de la place, renforcé puis plafonné, sans calculer lui-même", () => {
    const state = strongest();
    expect(
      heroSlotBonusIn({ ...state, heroes: { ...state.heroes, offense: null } }, "offense"),
    ).toBeNull();
    const offense = heroSlotBonusIn(state, "offense");
    expect(offense).toEqual({
      stat: "attack",
      hundredths: heroArmyHundredths(state, "attack"),
    });
    expect(offense?.hundredths).toBeLessThan(heroHundredths(state, "attack"));
    expect(Math.trunc((offense?.hundredths ?? 0) / 100)).toBe(heroArmyPercent(state, "attack"));
    const weak = placed({ offense: ["heros-limule", OWN] }, { ferocity: 4 });
    const shown = heroSlotBonusIn(weak, "offense");
    expect(shown).toEqual({
      stat: "attack",
      hundredths: heroHundredths(weak, "attack"),
    });
    expect(Math.trunc((shown?.hundredths ?? 0) / 100)).toBe(
      heroSlotBonus("heros-limule", OWN, "offense", weak).percent,
    );
    // Un héros de mouvement n'a pas le plafond de l'armée : loin du plancher des trajets, ce qui
    // compte est ce qu'il donne (au plancher, voir le test suivant).
    const swift = placed({ defense: ["heros-ichtyosaure", OWN] });
    const move = heroSlotBonusIn(swift, "defense");
    expect(move?.stat).toBe("travelTime");
    expect(move?.hundredths).toBeLessThan(0);
    expect(move?.hundredths).toBe(heroHundredths(swift, "travelTime"));
  });

  it("un héros de mouvement compte en entier, même au plancher des durées, jusqu'à son plancher à lui", () => {
    // La part des héros sur les trajets passe après le plancher des durées (propriétaire,
    // 21/12/2026 : « Ok pour 550 sucres et Courant porteur au-delà de la limite », ADR 0145).
    const plain = placed({ defense: ["heros-ichtyosaure", OWN] });
    const shown = heroSlotBonusIn(plain, "defense");
    expect(shown?.hundredths).toBeLessThan(0);
    expect(shown?.hundredths).toBe(heroHundredths(plain, "travelTime"));
    // Les Cils au plus haut mettent les trajets au plancher sans lui : il compte encore en entier.
    const grown: OwnedHero = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };
    const swift = placed({ defense: ["heros-ichtyosaure", grown] }, { current: TOP });
    const floored = { ...swift, organelles: { ...swift.organelles, cilia: TOP } };
    const alone = { ...floored, heroes: { ...floored.heroes, defense: null } };
    expect(modifierPercent(alone, "travelTime")).toBe(BALANCE.modifierFloorPercent);
    const part = heroSlotBonusIn(floored, "defense");
    expect(part?.hundredths).toBeGreaterThan(FLOOR);
    expect(part?.hundredths).toBe(heroHundredths(floored, "travelTime"));
    expect(modifierPercent(floored, "travelTime")).toBeLessThan(BALANCE.modifierFloorPercent);
    const two = placed(
      { offense: ["heros-basilosaurus", BEST], defense: ["heros-ichtyosaure", BEST] },
      { current: TOP },
    );
    const guard = heroSlotBonusIn(two, "defense");
    expect(heroHundredths(two, "travelTime")).toBeLessThan(FLOOR);
    expect(guard?.hundredths).toBe(FLOOR - travelOf(two, "offense"));
  });

  it("les trajets ne passent jamais sous les deux planchers : jamais instantanés", () => {
    const fed = placed(
      { offense: ["heros-basilosaurus", BEST], defense: ["heros-ichtyosaure", BEST] },
      { current: TOP, pursuit: TOP },
    );
    const state = { ...fed, organelles: { ...fed.organelles, nucleus: TOP, cilia: TOP } };
    const least = compoundPercent([BALANCE.modifierFloorPercent, HEROES.movementFloorPercent]);
    expect(least).toBeGreaterThan(-100);
    expect(modifierPercent(state, "travelTime")).toBe(least);
    // Une heure de trajet : le quart, puis le dixième du quart, sans arrondir le pourcentage.
    const quarter = (3_600_000 * (100 + BALANCE.modifierFloorPercent)) / 100;
    expect(travelMs(state, 3_600_000)).toBe((quarter * (100 + HEROES.movementFloorPercent)) / 100);
    // Chaque place dit ce qu'elle retire en plus de l'autre, sans passer le plancher des héros.
    const offense = heroSlotBonusIn(state, "offense");
    const defense = heroSlotBonusIn(state, "defense");
    expect(offense?.hundredths).toBe(FLOOR - travelOf(state, "defense"));
    expect(defense?.hundredths).toBe(FLOOR - travelOf(state, "offense"));
    expect(defense?.hundredths).toBeLessThan(0);
  });

  it("chaque niveau de Courant porteur raccourcit une récolte et un pillage, même avec les Cils au rang 20 (T1-64)", () => {
    const grown: OwnedHero = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };
    const base = placed({ defense: ["heros-ichtyosaure", grown] }, { pursuit: 12 });
    const top = {
      ...base,
      firstRaidDone: true,
      organelles: { ...base.organelles, nucleus: TOP, cilia: TOP },
    };
    const at = (current: number): PlayerState => ({
      ...top,
      evolutions: { ...top.evolutions, current },
    });
    const deposits = playerDeposits(top, top.now);
    const far = deposits.reduce((a, b) =>
      gatherOffer(top, a, top.now).durationMs >= gatherOffer(top, b, top.now).durationMs ? a : b,
    );
    const rival = oceanRivals(top)[0];
    if (rival === undefined) throw new Error("un rival attendu");
    const gather = (level: number) => gatherOffer(at(level), far, top.now).durationMs;
    const raid = (level: number) => raidOffer(at(level), rival, top.now).durationMs;
    expect(gather(TOP)).toBeLessThan(gather(0));
    expect(raid(TOP)).toBeLessThan(raid(0));
    for (let level = 1; level <= TOP; level++) {
      const label = `Courant porteur ${String(level)}`;
      expect(gather(level), label).toBeLessThan(gather(level - 1));
      expect(raid(level), label).toBeLessThan(raid(level - 1));
    }
    // Loin du plancher (Noyau 20, sans Cils ni Nage rapide), chaque niveau compte aussi.
    const slow = (current: number): PlayerState => ({
      ...at(current),
      organelles: { ...top.organelles, cilia: 0 },
      evolutions: { ...top.evolutions, pursuit: 0, current },
    });
    for (let level = 1; level <= TOP; level++) {
      const before = gatherOffer(slow(level - 1), far, top.now).durationMs;
      expect(
        gatherOffer(slow(level), far, top.now).durationMs,
        `loin, ${String(level)}`,
      ).toBeLessThan(before);
    }
    // Sans le héros, les trajets sont au plancher, et Courant porteur n'y change rien.
    const alone = (current: number): PlayerState => ({
      ...at(current),
      heroes: { ...top.heroes, defense: null },
    });
    expect(modifierPercent(alone(0), "travelTime")).toBe(BALANCE.modifierFloorPercent);
    expect(modifierPercent(alone(TOP), "travelTime")).toBe(BALANCE.modifierFloorPercent);
  });

  it("chaque niveau de Courant porteur raccourcit un trajet, même quand le pour cent affiché ne bouge pas (ADR 0145)", () => {
    const half: OwnedHero = { level: 12, stars: 0, experience: 0 };
    const at = (current: number) => placed({ defense: ["heros-ichtyosaure", half] }, { current });
    const shown = new Set<number>();
    for (let level = 0; level <= TOP; level += 1) {
      shown.add(heroPercent(at(level), "travelTime"));
      if (level === 0) continue;
      const label = `Courant porteur ${String(level)}`;
      expect(travelMs(at(level), 3_600_000), label).toBeLessThan(
        travelMs(at(level - 1), 3_600_000),
      );
    }
    expect(shown.size).toBeLessThan(TOP);
  });

  it("un héros de mouvement faible : monter Courant porteur ou son niveau n'allonge jamais un trajet (T1-64)", () => {
    // Noyau 4, un Ichtyosaure au niveau 1, un trajet de dix minutes.
    const weak = (owned: OwnedHero, current: number): PlayerState => {
      const state = placed({ defense: ["heros-ichtyosaure", owned] }, { current });
      return { ...state, organelles: { ...state.organelles, nucleus: 4 } };
    };
    const trip = (owned: OwnedHero, current: number) => travelMs(weak(owned, current), 600_000);
    expect(trip(OWN, 1)).toBeLessThan(trip(OWN, 0));
    expect(trip(OWN, 2)).toBeLessThan(trip(OWN, 0));
    for (let level = 1; level <= TOP; level++) {
      expect(trip(OWN, level), `Courant porteur ${String(level)}`).toBeLessThanOrEqual(
        trip(OWN, level - 1),
      );
    }
    // Avec un Basilosaurus au niveau 1 à une étoile en attaque, Courant porteur 0 : l'Ichtyosaure
    // au niveau 2 ne fait jamais un trajet plus long qu'au niveau 1.
    const pair = (level: number) => {
      const state = placed({
        offense: ["heros-basilosaurus", { level: 1, stars: 1, experience: 0 }],
        defense: ["heros-ichtyosaure", { ...OWN, level }],
      });
      return travelMs({ ...state, organelles: { ...state.organelles, nucleus: 4 } }, 600_000);
    };
    for (let level = 2; level <= HEROES.maxLevel; level++) {
      expect(pair(level), `Ichtyosaure ${String(level)}`).toBeLessThanOrEqual(pair(level - 1));
    }
  });

  it("Courant porteur raccourcit encore les trajets tant qu'ils ne sont pas au plancher", () => {
    const grown: OwnedHero = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };
    const base = placed({ defense: ["heros-ichtyosaure", grown] });
    const top = { ...base, organelles: { ...base.organelles, nucleus: TOP } };
    const at = (current: number) => ({ ...top, evolutions: { ...top.evolutions, current } });
    expect(modifierPercent(at(12), "travelTime")).toBeGreaterThan(BALANCE.modifierFloorPercent);
    expect(modifierPercent(at(12), "travelTime")).toBeLessThan(
      modifierPercent(at(9), "travelTime"),
    );
    // Avec l'addition, les deux étaient au plancher : les trois niveaux de plus ne changeaient rien.
    const added = (state: PlayerState) =>
      Math.max(
        BALANCE.modifierFloorPercent,
        nucleusPercent(state, "travelTime") + heroPercent(state, "travelTime"),
      );
    expect(added(at(12))).toBe(added(at(9)));
  });
});
