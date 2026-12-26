/**
 * Ce que le rapport d'un combat garde en plus de ses forces (ADR 0146) : le héros de chaque camp,
 * ce qu'il a vraiment apporté, et le niveau de la Paroi. Le combat lui-même ne change pas.
 */
import { BALANCE, HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { heroSide } from "./battle-hero";
import { assignHero, heroPercent } from "./heroes";
import { attackBy } from "./incoming";
import {
  advance,
  applyOrder,
  createPlayer,
  DAY_MS,
  deserializeState,
  MICRO,
  modifierPercent,
  partyOf,
  reachableRivals,
  rivalStats,
  serializeState,
  visibleRivals,
} from "./index";
import type { Battle, PlayerState, Rival } from "./index";
import { trackReports } from "./reports";
import { readBattle, writeBattle } from "./save-battle";
import { armyHundredths, heroArmyPercent } from "./stats";
import { firstSortie } from "./sorties";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const T0 = SEASON + DAY_MS + HOUR;
const OWNED = { level: 3, stars: 1, experience: 0 };

/** Un joueur du palier 5, avec sa Paroi au niveau 2, des Chasseuses et un héros défensif. */
function defender(hunters: number, hero: boolean): PlayerState {
  const base = createPlayer(7, SEASON, T0, { worldSeed: 27, slot: 4 });
  const ready: PlayerState = {
    ...base,
    tier: 4,
    mutations: ["thrift"],
    organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3, wall: 2 },
    resources: { sugar: 400 * MICRO, bricks: 200 * MICRO, proteins: 10 * MICRO },
    troops: { ...partyOf(), hunter: hunters },
    heroes: {
      ...base.heroes,
      owned: hero ? { "heros-limule": OWNED } : {},
      defense: hero ? "heros-limule" : null,
    },
  };
  const state = advance(ready, T0).state;
  return { ...state, shieldUntil: T0, nextRaidAt: T0 + HOUR };
}

function raider(state: PlayerState): Rival {
  const found = visibleRivals(state.worldSeed, state.slot)[0];
  if (found === undefined) throw new Error("voisin attendu");
  return { ...found, character: "raider" };
}

function fought(state: PlayerState): Battle {
  const event = attackBy(state, raider(state), T0 + 2 * HOUR).events[0];
  if (event?.type !== "attackRepelled" && event?.type !== "attackSuffered") {
    throw new Error("combat attendu");
  }
  return event.battle;
}

describe("le héros et la Paroi dans le rapport d'une défense (ADR 0146)", () => {
  it("nomme le héros défensif, son niveau, ses étoiles et ce qu'il a ajouté à la défense", () => {
    const state = defender(4, true);
    const battle = fought(state);
    const without = { ...state, heroes: { ...state.heroes, defense: null } };
    const percent = modifierPercent(state, "defense") - modifierPercent(without, "defense");
    expect(percent).toBeGreaterThan(0);
    const hundredths = armyHundredths(state, "defense") - armyHundredths(without, "defense");
    expect(Math.trunc(hundredths / 100)).toBe(percent);
    const seen = { hero: "heros-limule", level: 3, stars: 1, percent, hundredths };
    expect(battle.defender.hero).toEqual(seen);
    expect(battle.attacker.hero).toBeUndefined();
  });

  it("garde le niveau de la Paroi sur sa ligne, et rien sur les autres", () => {
    const battle = fought(defender(4, true));
    const wall = battle.defender.lines.find((line) => line.key === "wall");
    expect(wall?.level).toBe(2);
    for (const line of battle.defender.lines) {
      if (line.key !== "wall") expect(line.level).toBeUndefined();
    }
  });

  it("sans héros en place, le camp n'en dit rien, et la force est la même qu'avant", () => {
    const state = defender(4, false);
    const battle = fought(state);
    expect(battle.defender.hero).toBeUndefined();
    expect(heroSide(state, "defense")).toEqual({});
    // Le héros ne s'ajoute pas comme une ligne : la force reste la somme des cellules et des lignes.
    const withHero = fought(defender(4, true)).defender;
    const lines = withHero.lines.reduce((sum, line) => sum + line.value, 0);
    const cells = withHero.troops.reduce((sum, troop) => sum + troop.count * troop.each, 0);
    expect(withHero.total).toBe(cells + lines);
  });

  it("un héros qui n'apporte rien à l'attaque est nommé, à 0 %", () => {
    const base = defender(4, false);
    const moving: PlayerState = {
      ...base,
      heroes: {
        ...base.heroes,
        owned: { "heros-ichtyosaure": OWNED },
        offense: "heros-ichtyosaure",
      },
    };
    expect(heroSide(moving, "offense")).toEqual({
      hero: { hero: "heros-ichtyosaure", level: 3, stars: 1, percent: 0, hundredths: 0 },
    });
    expect(heroSide(moving, "defense")).toEqual({});
  });

  it("l'issue ne dépend que des forces : le rapport le dit sans hasard", () => {
    const state = defender(1, true);
    const attack = rivalStats(raider(state), 2).attack;
    const battle = fought(state);
    expect(battle.attackerWon).toBe(battle.defender.total < attack);
  });
});

/**
 * Une attaque contre le premier voisin, partie avec `offense` en héros offensif ; `tier` : dès le
 * palier de l'océan, le voisin est le premier organisme de l'océan.
 */
function sentWith(offense: PlayerState["heroes"]["offense"], tier?: number): PlayerState {
  const base = defender(12, false);
  const armed: PlayerState = {
    ...base,
    ...(tier === undefined ? {} : { tier }),
    counters: {
      ...base.counters,
      harvests: 10,
      organellesBuilt: 4,
      mutationsChosen: 1,
      mapHarvests: 5,
      huntsWon: 1,
    },
    heroes: {
      ...base.heroes,
      owned: {
        "heros-helicoprion": OWNED,
        "heros-ichtyosaure": OWNED,
        "heros-archelon": { ...OWNED, level: 5 },
      },
      offense,
    },
  };
  const result = applyOrder(
    armed,
    {
      type: "sendRaid",
      rival: (reachableRivals(armed)[0] ?? raider(armed)).id,
      party: partyOf({ hunter: 12 }),
    },
    T0,
  );
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

/** L'attaque menée jusqu'au retour, après `change` pendant le trajet : le combat raconté. */
function raidedAfter(sent: PlayerState, change: (state: PlayerState) => PlayerState): Battle {
  const raid = firstSortie(sent, "raid");
  if (raid === null) throw new Error("attaque attendue");
  const back = advance(change(sent), raid.returnsAt).state;
  const battle = back.reports[0]?.battle;
  if (battle === undefined) throw new Error("rapport détaillé attendu");
  return battle;
}

describe("le héros d'une attaque contre un organisme : celui du départ (ADR 0146, C-10)", () => {
  it("l'attaque garde le héros parti avec elle, celui dont le bonus a fixé la garde", () => {
    const sent = sentWith("heros-helicoprion");
    expect(firstSortie(sent, "raid")?.hero).toEqual(heroSide(sent, "offense").hero);
    expect(firstSortie(sent, "raid")?.hero?.hero).toBe("heros-helicoprion");
  });

  it("héros changé en route : le rapport nomme celui du départ, à son niveau d'alors", () => {
    const sent = sentWith("heros-helicoprion");
    const departed = firstSortie(sent, "raid")?.hero;
    const swapped = raidedAfter(sent, (state) => ({
      ...state,
      heroes: {
        ...state.heroes,
        owned: { ...state.heroes.owned, "heros-helicoprion": { ...OWNED, level: 9 } },
        offense: "heros-archelon",
      },
    }));
    expect(swapped.attacker.hero).toEqual(departed);
  });

  it("parti sans héros, puis un héros mis en route : le rapport n'en nomme aucun", () => {
    const sent = sentWith(null);
    expect(firstSortie(sent, "raid")?.hero).toBeUndefined();
    const battle = raidedAfter(sent, (state) => ({
      ...state,
      heroes: { ...state.heroes, offense: "heros-helicoprion" },
    }));
    expect(battle.attacker.hero).toBeUndefined();
  });

  it("héros retiré en route : la ligne du bonus d'attaque garde le pourcentage du départ", () => {
    const sent = sentWith("heros-helicoprion", BALANCE.ocean.tier);
    const atStart = modifierPercent(sent, "attack");
    expect(atStart).toBeGreaterThan(0);
    expect(firstSortie(sent, "raid")?.attackPercent).toBe(atStart);
    const battle = raidedAfter(sent, (state) => ({
      ...state,
      heroes: { ...state.heroes, offense: null },
    }));
    const bonus = battle.defender.lines.find((entry) => entry.key === "attackBonus");
    expect(bonus?.percent).toBe(atStart);
  });

  it("l'attaque en route garde son héros dans la sauvegarde ; une attaque d'avant, aucun", () => {
    const sent = sentWith("heros-helicoprion");
    expect(deserializeState(serializeState(sent)).sorties).toEqual(sent.sorties);
    const raw = JSON.parse(serializeState(sent)) as { sorties: Record<string, unknown>[] };
    const [raid] = raw.sorties;
    if (raid === undefined) throw new Error("attaque attendue");
    delete raid.hero;
    expect(firstSortie(deserializeState(JSON.stringify(raw)), "raid")?.hero).toBeUndefined();
    raid.hero = { hero: "heros-dragon", level: 1, stars: 0, percent: 1 };
    expect(() => deserializeState(JSON.stringify(raw))).toThrow(TypeError);
  });

  it("l'attaque en route garde son bonus d'attaque du départ ; une attaque d'avant lit l'actuel", () => {
    const sent = sentWith("heros-helicoprion", BALANCE.ocean.tier);
    const raw = JSON.parse(serializeState(sent)) as { sorties: Record<string, unknown>[] };
    const [raid] = raw.sorties;
    if (raid === undefined) throw new Error("attaque attendue");
    expect(raid.attackPercent).toBe(modifierPercent(sent, "attack"));
    delete raid.attackPercent;
    const old = deserializeState(JSON.stringify(raw));
    expect(firstSortie(old, "raid")?.attackPercent).toBeUndefined();
    // Sans le bonus du départ, le rapport lit celui du moment du combat.
    const battle = raidedAfter(old, (state) => ({
      ...state,
      heroes: { ...state.heroes, offense: null },
    }));
    const bonus = battle.defender.lines.find((entry) => entry.key === "attackBonus");
    expect(bonus?.percent).toBe(
      modifierPercent({ ...old, heroes: { ...old.heroes, offense: null } }, "attack"),
    );
    for (const broken of ["12", null, Number.POSITIVE_INFINITY]) {
      raid.attackPercent = broken;
      expect(() => deserializeState(JSON.stringify(raw))).toThrow(TypeError);
    }
  });
});

describe("un héros parti puis mis en défense (ADR 0161)", () => {
  it("un héros parti, mis en défense pendant le trajet, n'est pas nommé dans la défense ; rentré, il l'est, même à 0 %", () => {
    const placed = assignHero(sentWith("heros-ichtyosaure"), "defense", "heros-ichtyosaure");
    if (!("state" in placed)) throw new Error(placed.error);
    const away = placed.state;
    expect(away.heroes.defense).toBe("heros-ichtyosaure");
    expect(fought(away).defender.hero).toBeUndefined();
    expect(fought({ ...away, sorties: [] }).defender.hero).toEqual({
      hero: "heros-ichtyosaure",
      level: 3,
      stars: 1,
      percent: 0,
      hundredths: 0,
    });
  });
});

describe("le héros et la Paroi dans la sauvegarde (B-20)", () => {
  it("se relisent à l'identique", () => {
    const battle = fought(defender(4, true));
    const written = writeBattle(battle);
    expect(readBattle(JSON.parse(JSON.stringify(written)))).toEqual(written);
    expect(written.defender.hero?.hero).toBe("heros-limule");
  });

  it("un rapport d'avant, sans héros ni niveau, se relit sans eux : inconnus", () => {
    const written = JSON.parse(JSON.stringify(writeBattle(fought(defender(4, true))))) as {
      defender: { hero?: unknown; lines: { level?: unknown }[] };
    };
    delete written.defender.hero;
    for (const line of written.defender.lines) delete line.level;
    const read = readBattle(written);
    expect(read.defender.hero).toBeUndefined();
    expect(read.defender.lines.every((line) => line.level === undefined)).toBe(true);
  });

  it("un héros ou un niveau abîmés sont refusés", () => {
    const good = JSON.parse(JSON.stringify(writeBattle(fought(defender(4, true))))) as Record<
      string,
      Record<string, unknown>
    >;
    const withSide = (patch: Record<string, unknown>): unknown => ({
      ...good,
      defender: { ...good.defender, ...patch },
    });
    const hero = good.defender?.hero as Record<string, unknown>;
    expect(() => readBattle(withSide({ hero: { ...hero, hero: "heros-dragon" } }))).toThrow(
      TypeError,
    );
    expect(() => readBattle(withSide({ hero: { ...hero, level: 0 } }))).toThrow(TypeError);
    expect(() => readBattle(withSide({ hero: { ...hero, percent: 1.5 } }))).toThrow(TypeError);
    expect(() => readBattle(withSide({ hero: { ...hero, hundredths: 1.5 } }))).toThrow(TypeError);
    expect(() => readBattle(withSide({ hero: "heros-limule" }))).toThrow(TypeError);
    const lines = good.defender?.lines as Record<string, unknown>[];
    // Un niveau sur une autre ligne que la Paroi, ou un niveau négatif.
    const misplaced = lines.map((line) => (line.key === "wall" ? line : { ...line, level: 1 }));
    if (misplaced.some((line, index) => line !== lines[index])) {
      expect(() => readBattle(withSide({ lines: misplaced }))).toThrow(TypeError);
    }
    const negative = lines.map((line) => (line.key === "wall" ? { ...line, level: -1 } : line));
    expect(() => readBattle(withSide({ lines: negative }))).toThrow(TypeError);
    for (const lost of [-1, 1.5, "3"]) {
      const lines = [{ key: "reinforcements", value: 9, percent: 0, lost }];
      expect(() => readBattle(withSide({ lines }))).toThrow(TypeError);
    }
    const elsewhere = [{ key: "wall", value: 9, percent: 0, lost: 3 }];
    expect(() => readBattle(withSide({ lines: elsewhere }))).toThrow(TypeError);
    for (const line of [
      { key: "defenseBonus", value: 9, percent: 7, hundredths: 7.5 },
      { key: "wall", value: 9, percent: 0, hundredths: 750 },
    ]) {
      expect(() => readBattle(withSide({ lines: [line] }))).toThrow(TypeError);
    }
    const exact = [{ key: "defenseBonus", value: 9, percent: 7, hundredths: 750 }];
    expect(readBattle(withSide({ lines: exact })).defender.lines).toEqual(exact);
    const helped = [{ key: "reinforcements", value: 9, percent: 0, lost: 3 }];
    expect(readBattle(withSide({ lines: helped })).defender.lines).toEqual(helped);
  });

  it("la partie entière garde le rapport, héros et Paroi compris", () => {
    const state = defender(4, true);
    const step = attackBy(state, raider(state), T0 + 2 * HOUR);
    const kept = trackReports(step.state, step.events);
    const report = kept.reports[0];
    expect(report?.battle?.defender.hero?.hero).toBe("heros-limule");
    const back = deserializeState(serializeState(kept));
    expect(back.reports[0]).toEqual(report);
  });
});

/** Le défenseur avec l'Archelon (un héros de défense) en garde, à ce niveau, et la Ténacité. */
function guardedBy(level: number, stars: number, rampart: number): PlayerState {
  const base = defender(4, false);
  return {
    ...base,
    evolutions: { ...base.evolutions, rampart },
    heroes: {
      ...base.heroes,
      owned: { "heros-archelon": { level, stars, experience: 0 } },
      defense: "heros-archelon",
    },
  };
}

describe("l'apport du héros dans le rapport suit les héros de la refonte (ADR 0145, ADR 0146)", () => {
  it("il compte la recherche qui renforce sa place, la Ténacité", () => {
    const plain = fought(guardedBy(20, 5, 0)).defender.hero;
    const searched = guardedBy(20, 5, 3);
    const strong = fought(searched).defender.hero;
    expect(plain?.hero).toBe("heros-archelon");
    expect(strong?.percent).toBeGreaterThan(plain?.percent ?? Infinity);
    expect(strong?.percent).toBe(heroArmyPercent(searched, "defense"));
  });

  it("il ne dépasse jamais le plafond de 25 % de l'armée, recherche comprise", () => {
    const state = guardedBy(20 * HEROES.maxLevel, HEROES.maxStars, 5);
    const percent = fought(state).defender.hero?.percent ?? 0;
    // Sans plafond, le héros donnerait plus : c'est bien le plafond qui borne le rapport.
    expect(heroPercent(state, "defense")).toBeGreaterThan(percent);
    const others = modifierPercent(state, "defense") - percent;
    const share = HEROES.maxArmySharePercent;
    expect(percent).toBe(Math.floor(((100 + others) * share) / (100 - share)));
    // Dans la défense finale (100 + toutes les parts), la part du héros reste sous les 25 %.
    expect(percent * 100).toBeLessThanOrEqual(share * (100 + others + percent));
  });

  it("la garde d'une attaque garde, au départ, l'apport plafonné du héros offensif", () => {
    const sent = sentWith("heros-helicoprion");
    expect(firstSortie(sent, "raid")?.hero?.percent).toBe(heroArmyPercent(sent, "attack"));
  });
});
