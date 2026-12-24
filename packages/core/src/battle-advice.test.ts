import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { attackTroops, battleAdvice, bonusLine, line, side } from "./battle";
import { strikeBattle } from "./beast-battle";
import { partyOf } from "./hunt";
import { createPlayer } from "./player";
import { defenseParts, defensePower, raidForce, raidWins } from "./rivals";
import { armyHundredths, modifierPercent, withAttackBonus } from "./stats";
import type { Battle, PlayerState } from "./types";

const NOW = 1_800_000_000_000;
const RAID = BALANCE.rivals.raid.strikeAttackPercent;

const HEROES: PlayerState["heroes"]["owned"] = {
  "heros-limule": { level: 4, stars: 1, experience: 0 },
  "heros-archelon": { level: 4, stars: 1, experience: 0 },
};

function player(nucleus: number, placed: Partial<PlayerState["heroes"]> = {}): PlayerState {
  const base = createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 9,
    heroes: { ...base.heroes, owned: HEROES, ...placed },
    organelles: { ...base.organelles, nucleus, wall: 3, symbiosome: 1 },
    troops: partyOf({ hunter: 30, armored: 12 }),
  };
}

const PLAYERS = [
  player(1),
  player(14),
  player(1, { offense: "heros-limule" }),
  player(1, { defense: "heros-archelon" }),
];

function raidOf(attacker: PlayerState, struck: boolean, guard: number): Battle {
  const cells = raidForce(attacker.troops, "soft", false);
  const strike = raidForce(attacker.troops, "soft", struck);
  const force = withAttackBonus(attacker, strike);
  return {
    mine: "attacker",
    attacker: side(
      attackTroops(attacker.troops, "soft", partyOf()),
      [
        line("strike", strike - cells, RAID),
        bonusLine("attackBonus", force - strike, armyHundredths(attacker, "attack")),
      ],
      60,
    ),
    defender: side([], [line("rivalAttack", guard)], 10),
    attackerWon: raidWins(force, guard),
    kind: "soft",
  };
}

const more = (state: PlayerState, troop: string, count: number): PlayerState => ({
  ...state,
  troops: partyOf({ ...state.troops, [troop]: state.troops[troop as "hunter"] + count }),
});

describe("le conseil d'un combat perdu suffit tout juste", () => {
  it("les joueurs de l'essai ont bien un bonus d'attaque ou de défense", () => {
    expect(modifierPercent(player(14), "defense")).toBeGreaterThan(20);
    expect(modifierPercent(player(1, { offense: "heros-limule" }), "attack")).toBeGreaterThan(0);
    expect(modifierPercent(player(1, { defense: "heros-archelon" }), "defense")).toBeGreaterThan(0);
  });

  it("le conseil d'une défense perdue suffit tout juste, bonus de défense compris", () => {
    for (const state of PLAYERS) {
      for (const over of [1, 17, 90, 400]) {
        const attack = defensePower(state) + over;
        const battle = strikeBattle(state, attack, NOW, partyOf());
        const { troop, troopCount, missing } = battleAdvice(battle, "leviathan");
        if (troop === null) throw new Error("conseil attendu");
        const holds = (count: number): boolean =>
          defenseParts(more(state, troop, count)).total >= attack;
        expect(missing).toBe(over);
        expect([holds(troopCount), holds(troopCount - 1)]).toEqual([true, false]);
      }
    }
  });

  it("contre un humain, le conseil et la bulle comptent le bonus d'attaque", () => {
    for (const state of PLAYERS) {
      for (const struck of [false, true]) {
        const force = (from: PlayerState, hit = struck): number =>
          withAttackBonus(from, raidForce(from.troops, "soft", hit));
        for (const over of [0, 9, 60, 300]) {
          const guard = force(state) + over;
          const advice = battleAdvice(raidOf(state, struck, guard), "raid");
          const { troop, troopCount } = advice;
          if (troop === null) throw new Error("conseil attendu");
          const wins = (count: number): boolean =>
            raidWins(force(more(state, troop, count)), guard);
          expect([wins(troopCount), wins(troopCount - 1)]).toEqual([true, false]);
          expect(advice.strikeWouldWin).toBe(!struck && raidWins(force(state, true), guard));
        }
      }
    }
  });

  it("un bonus arrondi à 0 compte quand même dans le conseil", () => {
    const base = player(4);
    const state: PlayerState = {
      ...base,
      organelles: { ...base.organelles, wall: 0 },
      troops: partyOf({ hunter: 10 }),
    };
    expect(modifierPercent(state, "defense")).toBe(6);
    const battle = strikeBattle(state, 200, NOW, partyOf());
    const { troop, troopCount } = battleAdvice(battle, "leviathan");
    const holds = (count: number): boolean =>
      defenseParts(more(state, "hunter", count)).total >= 200;
    expect([troop, troopCount]).toEqual(["hunter", 178]);
    expect([holds(178), holds(177)]).toEqual([true, false]);

    const attack = attackTroops(partyOf({ hunter: 16 }), "aggressive", partyOf());
    const small: Battle = {
      mine: "attacker",
      attacker: side(attack, [line("attackBonus", 0, 6)], 60),
      defender: side([], [line("wall", 20)], 10),
      attackerWon: false,
      kind: null,
    };
    expect(small.attacker.total).toBe(16);
    expect(battleAdvice(small, "raid").strikeWouldWin).toBe(true);
    expect(side([], [line("strike", 0, RAID), line("weakened", 0, -30)], null).lines).toEqual([]);
  });

  it("des renforts comptent à part, sans le bonus de la défense", () => {
    const state = player(14);
    const parts = defenseParts(state);
    const attack = parts.total + 100;
    const battle: Battle = {
      ...strikeBattle(state, attack, NOW, partyOf()),
      defender: side(
        strikeBattle(state, attack, NOW, partyOf()).defender.troops,
        [
          line("wall", parts.wall),
          bonusLine("defenseBonus", parts.total - parts.cells - parts.wall, parts.bonus),
          line("reinforcements", 25),
          { ...line("reinforcements", 30), name: "Limulus" },
        ],
        10,
      ),
    };
    const { troop, troopCount } = battleAdvice(battle, "defense");
    if (troop === null) throw new Error("conseil attendu");
    const holds = (count: number): boolean =>
      defenseParts(more(state, troop, count)).total + 55 >= attack;
    expect([holds(troopCount), holds(troopCount - 1)]).toEqual([true, false]);
  });
});
