import { FIGHT_ESSENCES, HEROES } from "@o27/data";
import type { EssenceSource, HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { trackFights } from "./amber";
import { essencesOf } from "./fight-essences";
import { DAY_MS, applyOrder, createPlayer, newHeroes, orderTier } from "./index";
import type { Battle, BattleSide, GameEvent, PlayerState } from "./index";
import { trackReports } from "./reports";

const T0 = 1_800_000_000_000;
const HOUR = 3_600_000;
const LEGEND: HeroId = "heros-liopleurodon";
const { gains } = FIGHT_ESSENCES;
const NEED = HEROES.rarities.legendary.cells;

function side(total: number): BattleSide {
  const troop = { troop: "hunter", count: total, each: 1, strong: false, lost: 0 } as const;
  return { troops: [troop], lines: [], total, lossPercent: 0 };
}

function battle(attack: number, defense: number, mine: Battle["mine"]): Battle {
  const attackerWon = attack > defense;
  return { mine, attacker: side(attack), defender: side(defense), attackerWon, kind: null };
}

type Attack = GameEvent & { readonly type: "attackRepelled" };

function repelled(rival: string, at = T0, more: Partial<Attack> = {}): Attack {
  const fight = battle(60, 100, "defender");
  return { type: "attackRepelled", at, rival, troopsLost: 0, battle: fight, ...more };
}

function suffered(rival: string, at = T0): GameEvent {
  const taken = { sugar: 1, bricks: 1, proteins: 1, troopsLost: 0 };
  return { type: "attackSuffered", at, rival, ...taken, battle: battle(100, 60, "defender") };
}

type Pillage = GameEvent & { readonly type: "raidReturned" };

function raid(rival: string, at: number, more: Partial<Pillage> = {}): Pillage {
  return {
    type: "raidReturned",
    ...{ at, rival, won: true, cancelled: false, boosts: 0, lost: 0, losses: 0 },
    gained: { sugar: 0, bricks: 0, proteins: 0 },
    battle: battle(100, 60, "attacker"),
    ...more,
  };
}

function hunt(prey: string, at: number, won = true): GameEvent {
  const told = { at, prey, won, gained: 0, lost: 0, losses: 0, cancelled: false };
  return { type: "huntReturned", ...told, battle: battle(100, 60, "attacker") };
}

function player(followed: HeroId | null = null, tier = orderTier("followHero")): PlayerState {
  const state = { ...createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 }), tier };
  if (followed === null) return state;
  const step = applyOrder(state, { type: "followHero", hero: followed }, T0);
  if (!step.ok) throw new Error(step.error);
  return { ...step.state, tier };
}

const cells = (state: PlayerState, hero: HeroId = LEGEND) => state.heroes.cells[hero];
const waiting = (state: PlayerState) => state.heroes.essences?.waiting ?? 0;
const formed = (state: PlayerState) => essencesOf(state.heroes).formed;
const play = (state: PlayerState, ...events: GameEvent[]) => trackFights(state, events).state;
const paid = (state: PlayerState, ...events: GameEvent[]) =>
  trackFights(state, events).events.map((event) => ("essences" in event ? event.essences : null));
const gainOf = (source: EssenceSource) => ({ [source]: gains[source].essences });

describe("les quatre gains d'essences au combat (ADR 0256)", () => {
  it("repousser une attaque : une fois par rival et par saison, deux fois par jour", () => {
    const state = play(player(LEGEND), repelled("o:1"), repelled("o:1", T0 + 1));
    expect(cells(state)).toBe(1);
    const second = play(state, repelled("o:2", T0 + 2), repelled("o:3", T0 + 3));
    expect(cells(second)).toBe(2);
    const tomorrow = play(second, repelled("o:3", T0 + DAY_MS), repelled("o:1", T0 + DAY_MS));
    expect(cells(tomorrow)).toBe(3);
  });

  it("battre un ennemi nouveau : deux fois par jour, un ennemi déjà battu ne paie pas", () => {
    const fresh = (rival: string, at = T0) => raid(rival, at, { newFoe: true });
    const state = play(player(LEGEND), fresh("o:1"), raid("o:2", T0), fresh("o:3"), fresh("o:4"));
    expect(cells(state)).toBe(2 * gains.newFoe.essences);
    expect(cells(play(state, fresh("o:5", T0 + DAY_MS)))).toBe(3 * gains.newFoe.essences);
  });

  it("vaincre le Léviathan : une fois par jour, ni une proie, ni une défaite", () => {
    const start = player(LEGEND);
    const state = play(start, hunt("h:1:1", T0), hunt("e:2", T0, false), hunt("e:2", T0));
    expect(cells(state)).toBe(gains.leviathan.essences);
    expect(cells(play(state, hunt("e:2", T0 + HOUR)))).toBe(gains.leviathan.essences);
    expect(cells(play(state, hunt("e:2", T0 + DAY_MS)))).toBe(2 * gains.leviathan.essences);
  });

  it("se venger : une fois par jour, et de nouveau contre le même rival", () => {
    const avenged = (rival: string, at: number) => raid(rival, at, { avenges: at - HOUR });
    const state = play(player(LEGEND), avenged("o:1", T0), avenged("o:2", T0 + 1));
    expect(cells(state)).toBe(gains.revenge.essences);
    expect(cells(play(state, avenged("o:1", T0 + DAY_MS)))).toBe(2 * gains.revenge.essences);
  });

  it("un même combat paie la vengeance et l'ennemi nouveau, et le rapport le dit", () => {
    const event = raid("o:1", T0, { avenges: T0 - HOUR, newFoe: true });
    const told = { hero: LEGEND, gains: { ...gainOf("revenge"), ...gainOf("newFoe") }, waiting: 0 };
    expect(paid(player(LEGEND), event)).toEqual([told]);
    const step = trackFights(player(LEGEND), [event]);
    expect(trackReports(step.state, step.events).reports[0]?.essences).toEqual(told);
  });

  it("perdu, rappelé ou contre un ami : rien, et un ami qui attaque n'ouvre pas de vengeance", () => {
    const start = player(LEGEND);
    const more = { avenges: T0 - HOUR, newFoe: true } as const;
    const state = play(
      start,
      raid("o:1", T0, { ...more, won: false }),
      raid("o:2", T0, { ...more, cancelled: true }),
      raid("o:3", T0, { ...more, friend: true }),
      repelled("o:4", T0, { versus: true, friend: true }),
    );
    expect(state.heroes).toEqual(start.heroes);
  });

  it("une attaque vide d'un humain ne paie rien et n'ouvre pas de vengeance ; un rival simulé, si", () => {
    const empty = battle(49, 100, "defender");
    const start = player(LEGEND);
    const human = play(start, repelled("o:1", T0, { versus: true, battle: empty }));
    expect(human.heroes).toEqual(start.heroes);
    const half = battle(50, 100, "defender");
    expect(cells(play(start, repelled("o:1", T0, { versus: true, battle: half })))).toBe(1);
    expect(cells(play(start, repelled("o:1", T0, { battle: empty })))).toBe(1);
  });

  it("avant son palier, rien n'est gagné ni noté (B-23)", () => {
    const early = player(null, orderTier("followHero") - 1);
    const told = [repelled("o:1"), suffered("o:2"), raid("o:3", T0, { newFoe: true })];
    expect(play(early, ...told).heroes.essences).toBeUndefined();
    expect(paid(early, ...told)).toEqual([null, null, null]);
    const order = applyOrder({ ...early, tier: 7 }, { type: "followHero", hero: LEGEND }, T0);
    expect(order).toMatchObject({ ok: false, error: "locked" });
  });
});

describe("la liste des attaquants, pour la vengeance", () => {
  it("garde l'heure de chaque attaque vraie pendant 24 heures, et la vengeance l'efface", () => {
    const hours = FIGHT_ESSENCES.revengeHours * HOUR;
    const state = play(player(LEGEND), suffered("o:1"), repelled("o:2", T0 + HOUR));
    expect(state.heroes.essences?.attackers).toEqual({ "o:1": T0, "o:2": T0 + HOUR });
    const later = play(state, suffered("o:3", T0 + hours + 1));
    expect(later.heroes.essences?.attackers).toEqual({
      "o:2": T0 + HOUR,
      "o:3": T0 + hours + 1,
    });
    const settled = play(state, raid("o:1", T0 + 2 * HOUR, { avenges: T0 }));
    expect(settled.heroes.essences?.attackers).toEqual({ "o:2": T0 + HOUR });
  });

  it("deux attaques du même rival : la plus récente reste à venger", () => {
    const state = play(player(LEGEND), suffered("o:1"), suffered("o:1", T0 + 23 * HOUR));
    expect(state.heroes.essences?.attackers).toEqual({ "o:1": T0 + 23 * HOUR });
  });

  it("une vengeance non payée reste due et paie le lendemain ; entre amis, elle s'efface", () => {
    const open = play(player(LEGEND), suffered("o:1"), suffered("o:2", T0 + 2 * HOUR));
    const day = play(
      open,
      raid("o:1", T0 + 3 * HOUR, { avenges: T0 }),
      raid("o:2", T0 + 4 * HOUR, { avenges: T0 + 2 * HOUR, newFoe: true }),
    );
    expect(cells(day)).toBe(gains.revenge.essences + gains.newFoe.essences);
    expect(day.heroes.essences?.attackers).toEqual({ "o:2": T0 + 2 * HOUR });
    const next = play(day, raid("o:2", T0 + DAY_MS, { avenges: T0 + 2 * HOUR }));
    expect(cells(next)).toBe(cells(day) + gains.revenge.essences);
    expect(next.heroes.essences?.attackers).toEqual({});
    const bond = raid("o:2", T0 + 5 * HOUR, { avenges: T0 + 2 * HOUR, friend: true });
    expect(play(day, bond).heroes.essences?.attackers).toEqual({});
  });

  it("une attaque arrivée pendant le trajet de la vengeance reste à venger", () => {
    const again = play(player(LEGEND), suffered("o:1", T0 + HOUR));
    const settled = play(again, raid("o:1", T0 + 2 * HOUR, { avenges: T0 }));
    expect(settled.heroes.essences?.attackers).toEqual({ "o:1": T0 + HOUR });
  });
});

describe("le héros suivi", () => {
  const follow = (state: PlayerState, hero: HeroId) =>
    applyOrder(state, { type: "followHero", hero }, state.now);
  const followed = (state: PlayerState, hero: HeroId): PlayerState => {
    const step = follow(state, hero);
    if (!step.ok) throw new Error(step.error);
    return step.state;
  };
  const holding = (state: PlayerState, cells: number, stars: number | null): PlayerState => ({
    ...state,
    heroes: {
      ...state.heroes,
      cells: { ...state.heroes.cells, [LEGEND]: cells },
      owned: stars === null ? {} : { [LEGEND]: { level: 1, stars, experience: 0 } },
    },
  });

  it("sans choix, les essences attendent ; elles vont en entier au héros choisi", () => {
    const state = play(player(), repelled("o:1"), hunt("e:2", T0));
    expect([cells(state), waiting(state)]).toEqual([0, 4]);
    expect(paid(player(), repelled("o:1"))).toEqual([
      { hero: null, gains: gainOf("repelled"), waiting: 1 },
    ]);
    const chosen = followed(state, LEGEND);
    expect([cells(chosen), waiting(chosen)]).toEqual([4, 0]);
  });

  it("changer à tout moment ne reprend rien : la suite va au nouveau", () => {
    const other: HeroId = "heros-mosasaure";
    const first = play(player(LEGEND), repelled("o:1"));
    const second = play(followed(first, other), repelled("o:2"));
    expect([cells(second), cells(second, other)]).toEqual([1, 1]);
  });

  it("les dernières essences forment le héros, et les suivantes servent à ses étoiles", () => {
    const step = trackFights(holding(player(LEGEND), NEED - 1, null), [hunt("e:2", T0)]);
    expect(step.events[1]).toMatchObject({ type: "heroGained", hero: LEGEND, byFights: true });
    expect(step.state.heroes.owned[LEGEND]).toMatchObject({ level: 1, stars: 0 });
    expect(cells(step.state)).toBe(2);
    expect(formed(step.state)).toEqual([LEGEND]);
    const next = play(step.state, hunt("e:2", T0 + DAY_MS));
    expect([cells(next), formed(next)]).toEqual([5, [LEGEND]]);
  });

  it("choisir peut suffire à former le héros", () => {
    const state = holding(play(player(), hunt("e:2", T0)), NEED - 2, null);
    const step = follow(state, LEGEND);
    expect(step.ok && step.events).toMatchObject([{ type: "heroGained", byFights: true }]);
    expect(step.ok && cells(step.state)).toBe(1);
    expect(step.ok && formed(step.state)).toEqual([LEGEND]);
  });

  it("la partie retient les héros formés par les combats, rangés ; jamais un héros déjà là (T1-13)", () => {
    const paidOnly = play(holding(player(LEGEND), 0, 0), hunt("e:2", T0));
    expect([cells(paidOnly), formed(paidOnly)]).toEqual([3, []]);
    const other: HeroId = "heros-ammonite";
    const first = play(holding(player(LEGEND), NEED - 1, null), repelled("o:1"));
    const need = HEROES.rarities[HEROES.heroes[other].rarity].cells;
    const heroes = { ...first.heroes, cells: { ...first.heroes.cells, [other]: need - 1 } };
    const second = play(followed({ ...first, heroes }, other), repelled("o:2"));
    expect(formed(second)).toEqual([other, LEGEND]);
    expect(formed({ ...second, heroes: newHeroes() })).toEqual([]);
  });

  it("jamais plus que ce qu'il faut à ses étoiles : le reste attend un autre héros", () => {
    const last = holding(player(LEGEND), NEED - 1, HEROES.maxStars - 1);
    const step = trackFights(last, [hunt("e:2", T0)]);
    expect([cells(step.state), waiting(step.state)]).toEqual([NEED, 2]);
    expect(paid(last, hunt("e:2", T0))).toEqual([
      { hero: LEGEND, gains: gainOf("leviathan"), waiting: 2 },
    ]);
    const full = holding(player(), 0, HEROES.maxStars);
    expect(follow(full, LEGEND)).toMatchObject({ ok: false, error: "maxStars" });
  });

  it("le héros suivi, dévoré, reçoit aussitôt les essences qui attendaient", () => {
    const eater: HeroId = "heros-megalodon";
    const full = play(holding(player(LEGEND), 0, HEROES.maxStars), hunt("e:2", T0));
    expect([cells(full), waiting(full)]).toEqual([0, 3]);
    const owned = {
      [LEGEND]: { level: 30, stars: HEROES.maxStars, experience: 0 },
      [eater]: { level: 1, stars: 0, experience: 0 },
    };
    const ready = { ...full, heroes: { ...full.heroes, owned } };
    const step = applyOrder(ready, { type: "devourHero", eater, eaten: LEGEND }, ready.now);
    if (!step.ok) throw new Error(step.error);
    expect([cells(step.state), waiting(step.state)]).toEqual([3, 0]);
  });

  it("un Mythique ne se suit pas ; un héros de chaque autre rareté, si", () => {
    const mythic = follow(player(), "heros-megalodon");
    expect(HEROES.heroes["heros-megalodon"].rarity).toBe("mythic");
    expect(mythic).toMatchObject({ ok: false, error: "tooRare" });
    for (const hero of ["heros-ammonite", "heros-dunkleosteus", LEGEND] as const) {
      expect(follow(player(), hero).ok).toBe(true);
    }
  });
});
