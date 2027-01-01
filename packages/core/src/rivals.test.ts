import { BALANCE, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
  advance,
  applyOrder,
  createPlayer,
  DAY_MS,
  defensePower,
  deserializeState,
  isNewcomer,
  loadLoot,
  nightEnd,
  protectedUntil,
  MICRO,
  partySize,
  combatLossPercent,
  rivalReceptors,
  spiedLevel,
  spyCapacity,
  spyReveal,
  guardEstimate,
  humanCard,
  raidForce,
  ranking,
  raidWins,
  raidOffer,
  rivalFace,
  rivalName,
  rivalStats,
  serializeState,
  troopsOwned,
  visiblePrey,
  visibleRivals,
  partyOf,
  withCrowd,
} from "./index";
import { spyOn } from "./spy";
import type { GameEvent, OrderErrorCode, PlayerState, Rival } from "./index";
import { firstSortie, sortieTarget } from "./sorties";
import { withSingleSorties } from "./save-former.fixture";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
/** Deuxième jour de la saison : les rivaux peuvent exister. */
const T0 = SEASON + DAY_MS + HOUR;
const WORLD = { worldSeed: 27, slot: 4 };
const NONE = partyOf();
const INCOMING = BALANCE.rivals.incoming;
/** La minute du jour (temps universel) à laquelle tombe T0. */
const T0_MINUTE = (T0 % DAY_MS) / 60_000;

function party(values: Partial<Record<TroopId, number>>): Record<TroopId, number> {
  return { ...NONE, ...values };
}

/**
 * Un joueur du palier 5 qui n'est plus un nouveau venu : un bouclier de douze heures, puis
 * une attaque prévue sept heures après. C'est la situation de la plupart des tests.
 */
function atTier5(troops: Partial<Record<TroopId, number>> = {}, seed = 7): PlayerState {
  const state = newcomer(troops, seed);
  return {
    ...state,
    shieldUntil: T0 + 12 * HOUR,
    nextRaidAt: T0 + 19 * HOUR,
    firstRaidDone: true,
  };
}

/** Un joueur qui vient d'arriver au palier 5, riche, avec les cellules filles demandées. */
function newcomer(troops: Partial<Record<TroopId, number>> = {}, seed = 7): PlayerState {
  const base = { ...createPlayer(seed, SEASON, T0, WORLD), energyAt: T0, firstHour: null };
  const ready: PlayerState = {
    ...base,
    tier: 4,
    counters: {
      ...base.counters,
      harvests: 10,
      organellesBuilt: 4,
      mutationsChosen: 1,
      mapHarvests: 5,
      huntsWon: 1,
    },
    mutations: ["thrift"],
    organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3, receptor: 3 },
    spies: 6,
    resources: { sugar: 400 * MICRO, bricks: 200 * MICRO, proteins: 10 * MICRO },
    troops: party(troops),
  };
  return advance(ready, T0).state;
}

function ok(state: PlayerState, order: Order, now: number): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

function refusal(state: PlayerState, order: Order, now: number): OrderErrorCode | null {
  const result = applyOrder(state, order, now);
  return result.ok ? null : result.error;
}

function rivals(): readonly Rival[] {
  return visibleRivals(WORLD.worldSeed, WORLD.slot);
}

function rival(index = 0): Rival {
  const found = rivals()[index];
  if (found === undefined) throw new Error("rival attendu");
  return found;
}

function strongType(target: Rival): TroopId {
  return TROOP_IDS.find((id) => STRONG_AGAINST[id] === target.kind) ?? "hunter";
}

function raid(target: Rival, group: Record<TroopId, number>): Order {
  return { type: "sendRaid", rival: target.id, party: group };
}

describe("les voisins", () => {
  it("tout joueur a six voisins, tous différents, chacun son numéro", () => {
    for (let slot = 0; slot < 500; slot++) {
      const seen = visibleRivals(27, slot);
      expect(seen).toHaveLength(BALANCE.rivals.count);
      expect(new Set(seen.map((entry) => entry.id)).size).toBe(seen.length);
      expect(new Set(seen.map((entry) => JSON.stringify(entry.name))).size).toBe(seen.length);
      for (const entry of seen) {
        expect(entry.id.startsWith("r:")).toBe(true);
        expect(entry.temper).toBeGreaterThanOrEqual(BALANCE.rivals.temperMinPercent);
        expect(entry.temper).toBeLessThanOrEqual(BALANCE.rivals.temperMaxPercent);
      }
    }
  });

  it("deux joueurs qui ont le même voisin voient le même organisme", () => {
    const all = new Map<string, Rival>();
    for (let slot = 0; slot < 60; slot++) {
      for (const entry of visibleRivals(27, slot)) {
        const known = all.get(entry.id);
        if (known !== undefined) {
          expect({ ...entry, far: known.far, steps: known.steps }).toEqual(known);
        }
        all.set(entry.id, entry);
      }
    }
    expect(all.size).toBeGreaterThan(60);
  });

  it("un rival grandit avec la saison : plus fort, plus riche", () => {
    const early = rivalStats(rival(), 2);
    const late = rivalStats(rival(), 20);
    expect(late.guard).toBeGreaterThan(early.guard);
    expect(late.attack).toBeGreaterThan(early.attack);
    expect(late.sugar).toBeGreaterThan(early.sugar);
    expect(late.proteins).toBeGreaterThan(early.proteins);
  });

  it("les voisins ne sont pas tous de la même sorte", () => {
    const kinds = new Set<string>();
    for (let slot = 0; slot < 80; slot++) {
      for (const entry of visibleRivals(27, slot)) {
        kinds.add(entry.kind);
      }
    }
    expect(kinds.size).toBe(3);
  });
});

describe("arriver au palier des rivaux", () => {
  it("le palier s'ouvre avec une chasse gagnée au deuxième jour, et personne n'attaque le nouveau joueur", () => {
    const state = newcomer({ hunter: 3 });
    expect(state.tier).toBe(5);
    expect(isNewcomer(state)).toBe(true);
    expect(state.nextRaidAt).toBeNull();
    // Jusqu'à la fin du deuxième jour, rien : il n'a attaqué personne.
    const dayThree = SEASON + 2 * DAY_MS;
    const step = advance(state, dayThree - 1);
    expect(
      step.events.filter(
        (event) => event.type === "attackRepelled" || event.type === "attackSuffered",
      ),
    ).toHaveLength(0);
    expect(isNewcomer(step.state)).toBe(true);
    expect(INCOMING.newcomerUntilTier).toBe(6);
    // Le troisième jour, le palier 6 s'ouvre à date fixe : la protection s'arrête.
    const opened = advance(state, dayThree).state;
    expect(opened.tier).toBeGreaterThanOrEqual(6);
    expect(isNewcomer(opened)).toBe(false);
    expect(opened.nextRaidAt).not.toBeNull();
  });

  it("le nouveau joueur qui attaque perd sa protection : les rivaux viendront ; sa toute première attaque contre un Spécimen la lui laisse (ADR 0279)", () => {
    const state = newcomer({ hunter: 6 });
    // Espionner, régler sa nuit ou passer en mode absent ne lui coûte rien.
    const spied = ok(state, { type: "spyRival", rival: rival().id }, T0);
    const night = ok(spied, { type: "setNight", minute: 0 }, T0);
    const away = ok(night, { type: "goAway" }, T0);
    expect(isNewcomer(away)).toBe(true);
    const first = ok(state, raid(rival(), party({ hunter: 6 })), T0);
    expect(isNewcomer(first)).toBe(true);
    expect(first.nextRaidAt).toBe(state.nextRaidAt);
    const again = { ...state, firstRaidDone: true };
    const sent = ok(again, raid(rival(), party({ hunter: 6 })), T0);
    expect(isNewcomer(sent)).toBe(false);
    expect(sent.nextRaidAt).toBeGreaterThanOrEqual(T0 + INCOMING.minHours * HOUR);
    expect(sent.nextRaidAt).toBeLessThanOrEqual(T0 + INCOMING.maxHours * HOUR);
  });

  it("avant ce palier : ni espionnage ni attaque, et personne n'attaque le joueur", () => {
    const base = atTier5();
    const tier4: PlayerState = {
      ...base,
      tier: 4,
      counters: { ...base.counters, huntsWon: 0 },
      nextRaidAt: null,
      shieldUntil: 0,
    };
    expect(refusal(tier4, { type: "spyRival", rival: rival().id }, T0)).toBe("locked");
    expect(refusal(tier4, raid(rival(), party({ hunter: 1 })), T0)).toBe("locked");
    expect(advance(tier4, T0 + 20 * DAY_MS).state.nextRaidAt).toBeNull();
  });
});

describe("espionner", () => {
  const spy = BALANCE.rivals.spy;
  /** Un joueur du palier 5 avec des Récepteurs de ce niveau, pleins de sondes. */
  function withReceptors(level: number, spies = 2 * level): PlayerState {
    const state = atTier5();
    return { ...state, organelles: { ...state.organelles, receptor: level }, spies, spiesAt: T0 };
  }

  it("il faut des Récepteurs ; une sonde part, et le rapport vaut deux heures", () => {
    const target = rival();
    const blind = atTier5();
    const noReceptors = { ...blind, organelles: { ...blind.organelles, receptor: 0 } };
    expect(refusal(noReceptors, { type: "spyRival", rival: target.id }, T0)).toBe("notBuilt");
    const start = withReceptors(3);
    const spied = ok(start, { type: "spyRival", rival: target.id }, T0);
    expect(spied.spies).toBe(start.spies - 1);
    expect(spied.energy).toBe(start.energy);
    expect(spied.spiedUntil[target.id]).toBe(T0 + spy.hours * HOUR);
    expect(spiedLevel(spied, target.id)).toBe(3);
    expect(refusal(spied, { type: "spyRival", rival: target.id }, T0 + HOUR)).toBe("alreadySpied");
    const later = advance(spied, T0 + spy.hours * HOUR).state;
    expect(later.spiedUntil).toEqual({});
    expect(later.spyLevels).toEqual({});
  });

  it("sans sonde, on attend qu'une se forme dans les Récepteurs", () => {
    const empty = withReceptors(2, 0);
    expect(refusal(empty, { type: "spyRival", rival: rival().id }, T0)).toBe("noSpies");
    const later = advance(empty, T0 + spy.regenHours * HOUR).state;
    expect(later.spies).toBe(1);
    expect(spyCapacity(later)).toBe(4);
    expect(advance(empty, T0 + 30 * spy.regenHours * HOUR).state.spies).toBe(4);
  });

  it("des Récepteurs plus hauts que les siens déjouent l'espion : la sonde est perdue", () => {
    const target = rival();
    const start = withReceptors(1);
    expect(rivalReceptors(target, 27)).toBeGreaterThan(1);
    const step = spyOn(start, target, 27);
    if ("error" in step) throw new Error(step.error);
    expect(step.events).toEqual([{ type: "rivalSpyFailed", at: start.now, rival: target.id }]);
    expect(step.state.spies).toBe(start.spies - 1);
    expect(spiedLevel(step.state, target.id)).toBe(0);
  });

  it("le niveau dit ce que le rapport révèle, jusqu'à tout", () => {
    expect(spyReveal(1)).toEqual({
      total: true,
      available: false,
      power: false,
      troopsMargin: null,
      everything: false,
    });
    expect(spyReveal(5)).toMatchObject({ available: true, power: true, troopsMargin: null });
    expect(spyReveal(7).troopsMargin).toBe(spy.roughPercent);
    expect(spyReveal(9).troopsMargin).toBe(spy.closePercent);
    expect(spyReveal(11)).toMatchObject({ troopsMargin: 0, everything: true });
  });

  it("sans espionnage, la garde d'un organisme se lit à ± guardMarginPercent, jamais sous 1", () => {
    expect(spy.guardMarginPercent).toBe(30);
    expect(guardEstimate(10)).toEqual({ low: 7, high: 13 });
    expect(guardEstimate(1)).toEqual({ low: 1, high: 2 });
    // Les nombres que l'écran montrait avant que la marge ne vienne de la table, à l'unité près
    // (90 × 0,7 s'arrondit à 62 : la même écriture garde ce décalage).
    expect(guardEstimate(90)).toEqual({ low: 62, high: 117 });
    for (let guard = 1; guard <= 100_000; guard++) {
      const before = { low: Math.max(1, Math.floor(guard * 0.7)), high: Math.ceil(guard * 1.3) };
      if (guardEstimate(guard).low !== before.low || guardEstimate(guard).high !== before.high) {
        expect({ guard, now: guardEstimate(guard) }).toEqual({ guard, now: before });
      }
    }
  });

  it("refuse un rival qui n'est pas un voisin", () => {
    expect(refusal(withReceptors(1), { type: "spyRival", rival: "r:900:900" }, T0)).toBe(
      "unknownRival",
    );
  });
});

describe("attaquer un rival", () => {
  const target = rival();
  const strong = strongType(target);

  it("envoyer coûte de l'énergie et emmène les cellules ; la garde est celle du jour", () => {
    const start = atTier5({ [strong]: 12 });
    const offer = raidOffer(start, target, T0);
    expect(offer.guard).toBe(rivalStats(target, 2).guard);
    const sent = ok(start, raid(target, party({ [strong]: 10 })), T0);
    expect(sent.energy).toBe(start.energy - offer.energy);
    expect(sent.troops[strong]).toBe(2);
    expect(firstSortie(sent, "raid")).toMatchObject({
      rival: target.id,
      power: offer.guard,
      outcome: null,
    });
    expect(firstSortie(sent, "raid")?.returnsAt).toBe(T0 + offer.durationMs);
  });

  it("chasse et attaque partent ensemble, jamais avec les mêmes cellules (ADR 0161)", () => {
    const [prey] = visiblePrey(WORLD.worldSeed, WORLD.slot);
    if (prey === undefined) throw new Error("proie attendue");
    const start = atTier5({ hunter: 6 });
    const hunting = ok(start, { type: "sendHunt", prey: prey.id, party: party({ hunter: 3 }) }, T0);
    expect(refusal(hunting, raid(target, party({ hunter: 4 })), T0 + 1)).toBe("noTroops");
    const both = ok(hunting, raid(target, party({ hunter: 3 })), T0 + 1);
    expect(both.sorties.map((sortie) => sortie.type)).toEqual(["hunt", "raid"]);
    expect(both.troops.hunter).toBe(0);
    expect(troopsOwned(both)).toBe(6);
  });

  it("refuse : groupe vide, cellules qu'on n'a pas, rival inconnu, pas d'énergie", () => {
    const start = atTier5({ hunter: 2 });
    expect(refusal(start, raid(target, NONE), T0)).toBe("noTroops");
    expect(refusal(start, raid(target, party({ hunter: 3 })), T0)).toBe("noTroops");
    expect(
      refusal(start, { type: "sendRaid", rival: "r:900:900", party: party({ hunter: 1 }) }, T0),
    ).toBe("unknownRival");
    expect(refusal({ ...start, energy: 1 }, raid(target, party({ hunter: 1 })), T0)).toBe(
      "noEnergy",
    );
  });

  it("aucun hasard : la plus forte gagne, et attraper la bulle peut renverser le combat", () => {
    const outcome = (count: number, seed: number, struck: boolean): boolean | undefined => {
      const sent = ok(
        atTier5({ [strong]: count }, seed),
        raid(target, party({ [strong]: count })),
        T0,
      );
      const done = struck
        ? ok(sent, { type: "strikeRaid" }, firstSortie(sent, "raid")?.arrivesAt ?? T0)
        : advance(sent, firstSortie(sent, "raid")?.resolveAt ?? T0).state;
      return firstSortie(done, "raid")?.outcome?.won;
    };
    let turned = 0;
    for (let count = 1; count <= 40; count++) {
      const idle = outcome(count, 1, false);
      const there = outcome(count, 1, true);
      // La même attaque a toujours la même issue, quelle que soit la graine du joueur.
      for (const seed of [2, 3, 4]) {
        expect(outcome(count, seed, false)).toBe(idle);
        expect(outcome(count, seed, true)).toBe(there);
      }
      // Être là n'est jamais pire.
      if (idle === true) expect(there).toBe(true);
      if (idle === false && there === true) turned += 1;
    }
    expect(turned).toBeGreaterThan(0);
    const group = party({ [strong]: 6 });
    expect(raidForce(group, target.kind, true)).toBe(
      Math.floor(
        (raidForce(group, target.kind, false) * (100 + BALANCE.rivals.raid.strikeAttackPercent)) /
          100,
      ),
    );
    expect(raidWins(10, 10)).toBe(false);
    expect(raidWins(11, 10)).toBe(true);
  });

  it("les pertes : 30 % pour l'attaque et 15,5 % (arrondi à 16) pour la défense à force égale, moins quand on domine", () => {
    const combat = BALANCE.rivals.combat;
    expect(combatLossPercent(combat.attackerLossPercent, 100, 100)).toBe(30);
    expect(combatLossPercent(combat.defenderLossPercent, 100, 100)).toBe(16);
    expect(combatLossPercent(combat.attackerLossPercent, 200, 100)).toBe(15);
    expect(combatLossPercent(combat.defenderLossPercent, 50, 100)).toBe(31);
    expect(combatLossPercent(combat.attackerLossPercent, 1000, 1)).toBe(combat.minLossPercent);
    expect(combatLossPercent(combat.attackerLossPercent, 1, 1000)).toBe(combat.maxLossPercent);
  });

  it("on ne touche qu'une fois, pendant le combat ; on ne rappelle qu'avant", () => {
    const sent = ok(atTier5({ [strong]: 6 }), raid(target, party({ [strong]: 6 })), T0);
    const arrives = firstSortie(sent, "raid")?.arrivesAt ?? T0;
    expect(refusal(sent, { type: "strikeRaid" }, arrives - 1)).toBe("notFighting");
    const struck = ok(sent, { type: "strikeRaid" }, arrives);
    expect(refusal(struck, { type: "strikeRaid" }, arrives + 1)).toBe("tooLate");
    expect(refusal(sent, { type: "cancelRaid" }, arrives)).toBe("tooLate");
    expect(refusal(atTier5(), { type: "strikeRaid" }, T0)).toBe("noRaid");
    expect(refusal(atTier5(), { type: "cancelRaid" }, T0)).toBe("noRaid");
  });

  it("rappel avant l'arrivée : tout le monde rentre, énergie rendue, pas de combat compté", () => {
    const start = atTier5({ [strong]: 6 });
    const sent = ok(start, raid(target, party({ [strong]: 6 })), T0);
    const called = ok(sent, { type: "cancelRaid" }, T0 + 20_000);
    expect(called.energy).toBe(start.energy);
    const home = advance(called, T0 + 60_000).state;
    expect(firstSortie(home, "raid")).toBeNull();
    expect(home.troops[strong]).toBe(6);
    expect(home.counters.rivalFights).toBe(0);
  });

  it("rappel au-delà du plein (un coffre) : l'énergie ne baisse pas", () => {
    const start = { ...atTier5({ [strong]: 6 }), energy: BALANCE.energy.max + 5 };
    const sent = ok(start, raid(target, party({ [strong]: 6 })), T0);
    expect(sent.energy).toBeGreaterThan(BALANCE.energy.max);
    const called = ok(sent, { type: "cancelRaid" }, T0 + 20_000);
    expect(called.energy).toBeGreaterThanOrEqual(sent.energy);
  });

  it("victoire : le butin dépend des survivantes, le rival se referme, le combat compte", () => {
    let checked = 0;
    for (let seed = 1; seed <= 60 && checked < 5; seed++) {
      const start = atTier5({ [strong]: 14 }, seed);
      // Ni réserve ni production : tout ce qui rentre vient du butin.
      const empty: PlayerState = {
        ...start,
        organelles: { ...start.organelles, mitochondrion: 0 },
        resources: { sugar: 0, bricks: 0, proteins: 0 },
      };
      const offer = raidOffer(empty, target, T0);
      const sent = ok(empty, raid(target, party({ [strong]: 14 })), T0);
      const struck = ok(sent, { type: "strikeRaid" }, firstSortie(sent, "raid")?.arrivesAt ?? T0);
      const outcome = firstSortie(struck, "raid")?.outcome;
      if (outcome?.won !== true) continue;
      checked += 1;
      const losses = partySize(outcome.losses);
      const back = advance(struck, T0 + offer.durationMs);
      const home = back.state;
      expect(firstSortie(home, "raid")).toBeNull();
      expect(home.troops[strong]).toBe(14 - losses);
      expect(home.counters.rivalFights).toBe(1);
      const carried = home.resources.sugar + 2 * home.resources.bricks;
      expect(carried).toBeGreaterThan(0);
      expect(carried).toBeLessThanOrEqual((14 - losses) * BALANCE.rivals.raid.carryPerCell * MICRO);
      expect(home.resources.sugar).toBeLessThanOrEqual(offer.sugar * MICRO);
      expect(home.resources.bricks).toBeLessThanOrEqual(offer.bricks * MICRO);
      expect(refusal(home, raid(target, party({ [strong]: 1 })), T0 + offer.durationMs)).toBe(
        "rivalClosed",
      );
      const reopened = T0 + offer.durationMs + offer.restMs;
      // Le temps que le rival se rouvre, il faut de quoi nourrir ses cellules filles.
      const fed = { ...home, organelles: { ...home.organelles, mitochondrion: 1 } };
      expect(
        refusal(advance(fed, reopened).state, raid(target, party({ [strong]: 1 })), reopened),
      ).toBeNull();
    }
    expect(checked).toBe(5);
  });

  it("défaite : rien de pris, des pertes mais jamais toutes, et le rival reste ouvert", () => {
    const weak = TROOP_IDS.find((id) => STRONG_AGAINST[id] !== target.kind) ?? "hunter";
    let defeats = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const start = atTier5({ [weak]: 3 }, seed);
      // Ni réserve ni production : tout ce qui rentre vient du butin.
      const empty: PlayerState = {
        ...start,
        organelles: { ...start.organelles, mitochondrion: 0 },
        resources: { sugar: 0, bricks: 0, proteins: 0 },
      };
      const offer = raidOffer(empty, target, T0);
      const home = advance(
        ok(empty, raid(target, party({ [weak]: 3 })), T0),
        T0 + offer.durationMs,
      ).state;
      if (home.resources.sugar > 0) continue;
      defeats += 1;
      expect(home.resources).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
      expect(home.troops[weak]).toBeGreaterThanOrEqual(1);
      expect(home.counters.rivalFights).toBe(1);
      expect(home.placeReadyAt[target.id]).toBeUndefined();
    }
    expect(defeats).toBeGreaterThan(10);
  });
});

describe("être attaqué", () => {
  const attacks = (events: readonly GameEvent[]) =>
    events.filter((event) => event.type === "attackRepelled" || event.type === "attackSuffered");

  it("la défense compte les cellules à la maison et la Paroi, jamais zéro", () => {
    const bare = atTier5();
    expect(defensePower(bare)).toBe(1);
    expect(defensePower(atTier5({ hunter: 4, swift: 2 }))).toBe(7);
    const walled = { ...bare, organelles: { ...bare.organelles, wall: 2 } };
    const perLevel = BALANCE.organelles.wall.effect;
    expect(defensePower(walled)).toBe(
      1 + 2 * (perLevel.kind === "defense" ? perLevel.perLevel : 0),
    );
  });

  it("personne n'attaque un joueur protégé", () => {
    const state = atTier5();
    const step = advance(state, state.shieldUntil);
    expect(attacks(step.events)).toHaveLength(0);
  });

  it("une fois la protection finie, une attaque arrive à l'heure prévue", () => {
    const state = atTier5();
    const due = state.nextRaidAt ?? 0;
    expect(attacks(advance(state, due - 1).events)).toHaveLength(0);
    const step = advance(state, due);
    expect(attacks(step.events)).toHaveLength(1);
    expect(step.state.counters.rivalFights).toBe(1);
    expect(step.state.nextRaidAt).toBeGreaterThan(due);
  });

  it("attaque subie : l'attaquant emporte ce qu'il peut porter, les protéines en dernier, puis une heure de protection", () => {
    const RAID = BALANCE.rivals.raid;
    let suffered = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const state = atTier5({ hunter: 5 }, seed);
      const due = state.nextRaidAt ?? 0;
      const before = advance(state, due - 1).state;
      const step = advance(state, due);
      const event = step.events.find((entry) => entry.type === "attackSuffered");
      if (event?.type !== "attackSuffered") continue;
      suffered += 1;
      const attacker = visibleRivals(state.worldSeed, state.slot).find(
        (entry) => entry.id === event.rival,
      );
      if (attacker === undefined) throw new Error("attaquant inconnu");
      const attack = rivalStats(
        attacker,
        1 + Math.floor((due - state.seasonStart) / (24 * HOUR)),
      ).attack;
      const carry = Math.ceil(attack / 2) * RAID.carryPerCell * MICRO;
      const weight = event.sugar + 2 * event.bricks + RAID.proteinWeight * event.proteins;
      expect(weight).toBeLessThanOrEqual(carry);
      expect(event.sugar + event.bricks).toBeGreaterThan(0);
      expect(event.proteins).toBeLessThanOrEqual(
        Math.floor((before.resources.proteins * RAID.proteinSharePercent) / 100),
      );
      expect(step.state.resources.sugar).toBe(before.resources.sugar - event.sugar);
      expect(step.state.resources.bricks).toBe(before.resources.bricks - event.bricks);
      expect(step.state.resources.proteins).toBe(before.resources.proteins - event.proteins);
      expect(partySize(step.state.troops)).toBe(5 - event.troopsLost);
      expect(step.state.shieldUntil).toBe(due + INCOMING.shieldHours * HOUR);
      expect(INCOMING.shieldHours).toBe(1);
      expect(step.state.nextRaidAt).toBeGreaterThanOrEqual(
        step.state.shieldUntil + INCOMING.minHours * HOUR,
      );
    }
    expect(suffered).toBeGreaterThan(5);
  });

  it("le butin : sucre et briques d'abord, les protéines seulement s'il reste de la place", () => {
    const RAID = BALANCE.rivals.raid;
    const stock = { sugar: 100 * MICRO, bricks: 50 * MICRO, proteins: 10 * MICRO };
    // Trop peu de charge : rien pour les protéines.
    const small = loadLoot(100 * MICRO, stock);
    expect(small.proteins).toBe(0);
    expect(small.sugar + 2 * small.bricks).toBeLessThanOrEqual(100 * MICRO);
    expect(small.sugar).toBeGreaterThan(0);
    expect(small.bricks).toBeGreaterThan(0);
    // Assez de charge pour tout le sucre et toutes les briques, et un peu de protéines.
    const medium = loadLoot((200 + 2 * RAID.proteinWeight) * MICRO, stock);
    expect(medium).toEqual({ sugar: 100 * MICRO, bricks: 50 * MICRO, proteins: 2 * MICRO });
    // Charge énorme : on ne prend jamais plus que ce qu'il y a.
    expect(loadLoot(100_000 * MICRO, stock)).toEqual(stock);
  });

  it("attaquer fait tomber la protection, et les rivaux peuvent revenir plus tôt", () => {
    const state = atTier5({ hunter: 6 });
    expect(state.shieldUntil).toBeGreaterThan(T0);
    const sent = ok(state, raid(rival(), party({ hunter: 6 })), T0);
    expect(sent.shieldUntil).toBe(T0);
    expect(sent.nextRaidAt).toBeLessThanOrEqual(T0 + INCOMING.maxHours * HOUR);
    expect(sent.nextRaidAt).toBeGreaterThanOrEqual(T0 + INCOMING.minHours * HOUR);
    // Espionner, en revanche, ne coûte pas la protection.
    const spied = ok(state, { type: "spyRival", rival: rival().id }, T0);
    expect(spied.shieldUntil).toBe(state.shieldUntil);
  });

  it("bouclier de nuit : chaque jour à l'heure choisie, sans aucune attaque", () => {
    const NIGHT = BALANCE.rivals.night;
    const state = atTier5({ hunter: 2 });
    expect(nightEnd(state, T0)).toBe(0);
    // La nuit commence une heure après T0.
    const set = ok(state, { type: "setNight", minute: T0_MINUTE + 60 }, T0);
    const start = T0 + HOUR;
    expect(nightEnd(set, start - 1)).toBe(0);
    expect(nightEnd(set, start)).toBe(start + NIGHT.hours * HOUR);
    expect(nightEnd(set, start + NIGHT.hours * HOUR)).toBe(0);
    expect(nightEnd(set, start + 24 * HOUR)).toBe(start + (24 + NIGHT.hours) * HOUR);
    expect(protectedUntil(set, start)).toBe(Math.max(set.shieldUntil, start + NIGHT.hours * HOUR));
    // Une nuit commencée une heure avant T0.
    const late = ok(state, { type: "setNight", minute: T0_MINUTE - 60 }, T0);
    expect(nightEnd(late, T0)).toBe(T0 - HOUR + NIGHT.hours * HOUR);
    // Sur dix jours, aucune attaque ne tombe pendant une nuit.
    const step = advance(set, T0 + 10 * 24 * HOUR);
    const seen = attacks(step.events);
    expect(seen.length).toBeGreaterThan(5);
    for (const event of seen) expect(nightEnd(set, event.at)).toBe(0);
    // Avancer en une fois ou jour par jour donne le même résultat.
    let slow = set;
    for (let day = 1; day <= 10; day++) slow = advance(slow, T0 + day * 24 * HOUR).state;
    expect(slow).toEqual(step.state);
    expect(deserializeState(serializeState(set))).toEqual(set);
  });

  it("bouclier de nuit : attaquer pendant sa nuit la fait perdre, et l'heure ne change qu'une fois par jour", () => {
    const NIGHT = BALANCE.rivals.night;
    const state = { ...atTier5({ hunter: 6 }), shieldUntil: 0 };
    const set = ok(state, { type: "setNight", minute: T0_MINUTE }, T0);
    expect(nightEnd(set, T0)).toBe(T0 + NIGHT.hours * HOUR);
    expect(refusal(set, { type: "setNight", minute: 300 }, T0 + HOUR)).toBe("nightResting");
    const later = T0 + NIGHT.changeHours * HOUR;
    expect(refusal(advance(set, later).state, { type: "setNight", minute: 300 }, later)).toBeNull();
    const sent = ok(set, raid(rival(), party({ hunter: 6 })), T0 + HOUR);
    expect(nightEnd(sent, T0 + HOUR)).toBe(0);
    expect(protectedUntil(sent, T0 + HOUR)).toBeLessThanOrEqual(T0 + HOUR);
    // La nuit suivante revient.
    expect(nightEnd(sent, T0 + 24 * HOUR)).toBe(T0 + (24 + NIGHT.hours) * HOUR);
  });

  it("mode absent : trois jours de protection, perdus à la première attaque, puis un délai", () => {
    const AWAY = BALANCE.rivals.away;
    const state = atTier5({ hunter: 6 });
    const away = ok(state, { type: "goAway" }, T0);
    expect(away.shieldUntil).toBe(T0 + AWAY.hours * HOUR);
    expect(away.nextRaidAt).toBeGreaterThanOrEqual(away.shieldUntil + INCOMING.minHours * HOUR);
    const quiet = advance(away, away.shieldUntil);
    expect(attacks(quiet.events)).toHaveLength(0);
    // On ne peut pas le reprendre tout de suite, même une fois fini.
    expect(refusal(away, { type: "goAway" }, T0 + HOUR)).toBe("awayResting");
    expect(refusal(quiet.state, { type: "goAway" }, away.shieldUntil)).toBe("awayResting");
    const rested = away.shieldUntil + AWAY.restHours * HOUR;
    expect(refusal(advance(away, rested).state, { type: "goAway" }, rested)).toBeNull();
    // Attaquer pendant le mode absent y met fin, sans rendre le droit de le reprendre.
    const sent = ok(away, raid(rival(), party({ hunter: 6 })), T0 + HOUR);
    expect(sent.shieldUntil).toBe(T0 + HOUR);
    expect(refusal(sent, { type: "goAway" }, T0 + HOUR)).toBe("busy");
    expect(deserializeState(serializeState(away))).toEqual(away);
  });

  it("une bonne défense repousse bien plus souvent qu'une cellule nue", () => {
    const repelled = (troops: number, wall: number): number => {
      let count = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const base = atTier5({ armored: troops }, seed);
        const state = { ...base, organelles: { ...base.organelles, wall } };
        const step = advance(state, state.nextRaidAt ?? 0);
        if (step.events.some((event) => event.type === "attackRepelled")) count += 1;
      }
      return count;
    };
    const bare = repelled(0, 0);
    const guarded = repelled(15, 4);
    expect(guarded).toBeGreaterThan(bare + 60);
    expect(guarded).toBeLessThanOrEqual(200);
  });

  it("sur une saison entière : des attaques régulières, jamais pendant une protection", () => {
    let state = atTier5({ hunter: 4 });
    let last = 0;
    let total = 0;
    for (let hour = 1; hour <= 20 * 24; hour++) {
      const shield = state.shieldUntil;
      const step = advance(state, T0 + hour * HOUR);
      for (const event of attacks(step.events)) {
        total += 1;
        expect(event.at).toBeGreaterThanOrEqual(shield);
        expect(event.at).toBeGreaterThan(last);
        last = event.at;
      }
      state = step.state;
      expect(state.resources.sugar).toBeGreaterThanOrEqual(0);
      expect(partySize(state.troops)).toBeGreaterThanOrEqual(0);
    }
    // Entre une attaque toutes les 5 h et une toutes les 19 h (délai + protection).
    expect(total).toBeGreaterThan(20);
    expect(total).toBeLessThan(100);
  });
});

describe("garanties du moteur avec les rivaux", () => {
  const order = fc.oneof(
    fc.constantFrom<Order>(
      { type: "harvest", taps: 4 },
      { type: "strikeRaid" },
      { type: "cancelRaid" },
      { type: "strikeHunt" },
      { type: "build", organelle: "wall" },
      { type: "trainTroop", troop: "armored", count: 2 },
      { type: "claimQuest", index: 0 },
    ),
    fc.constantFrom(...rivals()).map((entry): Order => ({ type: "spyRival", rival: entry.id })),
    fc
      .tuple(
        fc.constantFrom(...rivals()),
        fc.integer({ min: 0, max: 5 }),
        fc.integer({ min: 0, max: 5 }),
      )
      .map(([entry, hunter, swift]): Order => raid(entry, partyOf({ hunter, swift }))),
    fc.constantFrom(...visiblePrey(WORLD.worldSeed, WORLD.slot)).map((prey): Order => ({
      type: "sendHunt",
      prey: prey.id,
      party: partyOf({ hunter: 2, armored: 0, swift: 2 }),
    })),
  );
  const steps = fc.array(
    fc.tuple(
      order,
      fc.oneof(fc.integer({ min: 0, max: 400_000 }), fc.integer({ min: 0, max: 20 * HOUR })),
    ),
    { minLength: 1, maxLength: 40 },
  );

  it("quoi qu'on envoie : rien de négatif, jamais plus de cellules que la Pouponnière n'en loge", () => {
    fc.assert(
      fc.property(steps, (sequence) => {
        let state = atTier5({ hunter: 8, swift: 6 });
        let now = T0;
        // Les invariants cassés, étape par étape : une seule vérification à la fin de la partie
        // plutôt qu'une douzaine à chaque étape, qui coûtaient autant que la partie elle-même.
        const broken: string[] = [];
        const check = (step: number, holds: boolean, invariant: string): void => {
          if (!holds) broken.push(`étape ${String(step)} : ${invariant}`);
        };
        sequence.forEach(([next, wait], step) => {
          now += wait;
          const result = applyOrder(state, next, now);
          state = result.ok ? result.state : advance(state, now).state;
          for (const id of TROOP_IDS) check(step, state.troops[id] >= 0, `${id} : jamais négatif`);
          check(step, troopsOwned(state) >= 0, "cellules filles : jamais négatif");
          check(step, state.resources.sugar >= 0, "sucre : jamais négatif");
          check(step, state.resources.bricks >= 0, "briques : jamais négatif");
          check(step, state.resources.proteins >= 0, "protéines : jamais négatif");
          check(step, state.energy >= 0, "énergie : jamais négative");
          check(step, state.nextRaidAt !== null && state.nextRaidAt > now, "une attaque à venir");
          check(step, state.sorties.length <= BALANCE.sorties.places, "jamais plus de places");
          check(
            step,
            new Set(state.sorties.map(sortieTarget)).size === state.sorties.length,
            "jamais deux sorties vers la même cible",
          );
        });
        expect(broken).toEqual([]);
      }),
    );
  });

  it("avancer en une fois ou en plusieurs donne le même état, attaques subies comprises", () => {
    fc.assert(
      fc.property(
        steps,
        fc.array(fc.integer({ min: 1, max: 30 * HOUR }), { minLength: 1, maxLength: 6 }),
        (sequence, pauses) => {
          let state = atTier5({ hunter: 8, swift: 6 });
          let now = T0;
          for (const [next, wait] of sequence) {
            now += wait;
            const result = applyOrder(state, next, now);
            if (result.ok) state = result.state;
          }
          const end = now + pauses.reduce((sum, pause) => sum + pause, 0);
          let stepped = state;
          let at = now;
          for (const pause of pauses) {
            at += pause;
            stepped = advance(stepped, at).state;
          }
          expect(serializeState(stepped)).toBe(serializeState(advance(state, end).state));
        },
      ),
    );
    // Cent parties rejouées sur des dizaines d'heures : plus long que les 5 s par défaut quand
    // toute la suite tourne en même temps. On garde toutes les parties ; on attend plus longtemps.
  }, 20_000);

  it("sauvegarder puis relire rend le même état : espionnage, attaque en route, attaque jouée", () => {
    const target = rival();
    const spied = ok(atTier5({ hunter: 6 }), { type: "spyRival", rival: target.id }, T0);
    const sent = ok(spied, raid(target, party({ hunter: 6 })), T0);
    const fought = advance(sent, firstSortie(sent, "raid")?.resolveAt ?? T0).state;
    for (const state of [spied, sent, fought]) {
      expect(deserializeState(serializeState(state))).toEqual(state);
    }
  });

  it("une sauvegarde d'avant les rivaux est convertie, et reçoit sa protection au bon moment", () => {
    const current = JSON.parse(serializeState(atTier5({ hunter: 3 }))) as Record<string, unknown>;
    const gone = ["raid", "spiedUntil", "shieldUntil", "nextRaidAt"];
    const organelles = { ...(current.organelles as Record<string, number>) };
    const old = Object.fromEntries(
      Object.entries(withSingleSorties(current)).filter(([key]) => !gone.includes(key)),
    );
    const text = JSON.stringify({
      ...old,
      version: 4,
      organelles: Object.fromEntries(Object.entries(organelles).filter(([key]) => key !== "wall")),
    });
    const back = deserializeState(text);
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.organelles.wall).toBe(0);
    expect(back.nextRaidAt).toBeNull();
    expect(back.troops.hunter).toBe(3);
    const later = advance(back, T0 + 1000).state;
    expect(isNewcomer(later)).toBe(true);
  });

  it("refuse une sauvegarde dont l'attaque est abîmée", () => {
    const sent = ok(atTier5({ hunter: 4 }), raid(rival(), party({ hunter: 4 })), T0);
    const text = serializeState(sent);
    expect(() => deserializeState(text.replace(/"rival":"r:[^"]+"/, '"rival":"ailleurs"'))).toThrow(
      TypeError,
    );
  });
});

describe("la fin de la protection (palier 6)", () => {
  it("au palier 6, le nouveau joueur n'est plus protégé : une attaque est programmée", () => {
    const state = newcomer({ hunter: 3 });
    const fought = { ...state, counters: { ...state.counters, rivalFights: 1 } };
    const day3 = fought.seasonStart + 2 * DAY_MS + HOUR;
    const step = advance(fought, Math.max(day3, T0 + HOUR));
    expect(step.state.tier).toBe(6);
    expect(step.events.some((event) => event.type === "tierReached" && event.tier === 6)).toBe(
      true,
    );
    expect(isNewcomer(step.state)).toBe(false);
    expect(step.state.nextRaidAt).not.toBeNull();
  });
});

describe("le visage d'un rival, d'après son identifiant", () => {
  it("un organisme de l'océan a la teinte de sa place ; un inconnu n'a rien", () => {
    const state = createPlayer(7, 1_800_000_000_000, 1_800_000_000_000, { worldSeed: 27, slot: 4 });
    const face = rivalFace(state, "o:12");
    expect(face?.human).toBe(false);
    expect(typeof face?.hue).toBe("number");
    expect(rivalName(state, "o:12")).not.toBe("");
    expect(rivalFace(state, `o:${String(BALANCE.world.organisms)}`)).toBeNull();
    expect(rivalFace(state, "h:10:20")).toBeNull();
  });

  it("le portrait d'un rival est celui de sa ligne du classement", () => {
    const portrait = { figure: "heros-megalodon", water: "cobalt", outline: "cilia" } as const;
    const card = {
      ...humanCard(createPlayer(7, SEASON, T0, { worldSeed: 27, slot: 12 })),
      portrait,
    };
    const state = withCrowd(createPlayer(7, SEASON, T0, WORLD), { cards: [card] });
    const { rows } = ranking(state, "power");
    for (const [slot, human] of [
      [12, true],
      [13, false],
    ] as const) {
      const row = rows.find((one) => one.slot === slot);
      if (row === undefined) throw new Error("une ligne attendue");
      const face = rivalFace(state, `o:${String(slot)}`);
      expect(face).toMatchObject({ human, portrait: row.portrait });
    }
    expect(rivalFace(state, "o:12")?.portrait).toEqual(portrait);
    expect(rivalFace(state, visibleRivals(27, 4)[0]?.id ?? "")?.portrait.figure).toBe("cell");
  });
});
