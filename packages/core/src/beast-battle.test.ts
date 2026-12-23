import { BALANCE, TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { battleAdvice } from "./battle";
import { huntBattle, strikeBattle } from "./beast-battle";
import { huntForce, huntWins, partyOf, resolveHunt } from "./hunt";
import { createPlayer } from "./player";
import { defensePower } from "./rivals";
import { readReports, writeReports } from "./save-reports";
import { trackReports } from "./reports";
import { firstSortie } from "./sorties";
import type { GameEvent, Hunt, PlayerState } from "./types";

const NOW = 1_800_000_000_000;

function player(): PlayerState {
  const base = createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 });
  return { ...base, troops: partyOf({ hunter: 30, armored: 10 }) };
}

function hunt(power: number, prey = "h:1:2"): Hunt {
  return {
    type: "hunt",
    prey,
    kind: "soft",
    power,
    proteins: 0,
    energy: 1,
    restMs: 0,
    party: partyOf({ hunter: 20, swift: 5 }),
    startedAt: NOW,
    arrivesAt: NOW,
    resolveAt: NOW,
    returnsAt: NOW,
    outcome: null,
    cancelled: false,
  };
}

function fought(target: Hunt, struck: boolean): Hunt {
  const after = firstSortie(
    resolveHunt({ ...player(), sorties: [target] }, target, NOW, struck).state,
    "hunt",
  );
  if (after === null) throw new Error("chasse attendue");
  return after;
}

describe("le détail d'une chasse (ADR 0168)", () => {
  it("dit la force que le combat a comptée, avec et sans la bulle", () => {
    for (const struck of [false, true]) {
      const target = fought(hunt(60), struck);
      const { battle } = huntBattle(target);
      expect(battle?.attacker.total).toBe(huntForce(target.party, target.kind, struck));
      expect(battle?.defender).toMatchObject({ total: 60, troops: [], lossPercent: null });
      expect(battle?.attackerWon).toBe(
        huntWins(huntForce(target.party, target.kind, struck), target.power),
      );
      expect(battle?.attacker.lines.map((entry) => entry.key)).toEqual(struck ? ["strike"] : []);
    }
  });

  it("chaque sorte y garde ce qu'elle a vraiment perdu", () => {
    const target = fought(hunt(400, "p:orca"), false);
    const { battle } = huntBattle(target);
    const lost = TROOP_IDS.reduce((sum, id) => sum + (target.outcome?.losses[id] ?? 0), 0);
    expect(lost).toBeGreaterThan(0);
    expect(battle?.attacker.troops.reduce((sum, entry) => sum + entry.lost, 0)).toBe(lost);
  });

  it("une chasse rappelée avant le combat n'a pas de détail", () => {
    expect(huntBattle({ ...hunt(60), cancelled: true })).toEqual({});
  });

  it("une chasse gagnée ne montre jamais une force inférieure à la garde", () => {
    const won = fought(hunt(30), false);
    expect(won.outcome?.won).toBe(true);
    expect(huntBattle(won).battle?.attackerWon).toBe(true);
    expect(huntBattle({ ...won, power: 9_999 })).toEqual({});
    const lost = fought(hunt(9_999), false);
    expect(huntBattle({ ...lost, power: 1 })).toEqual({});
  });

  it("le rapport le garde, et la sauvegarde le relit tel quel", () => {
    const event: GameEvent = {
      type: "huntReturned",
      at: NOW,
      prey: "h:1:2",
      won: true,
      gained: 5,
      lost: 0,
      losses: 1,
      cancelled: false,
      ...huntBattle(fought(hunt(30), true)),
    };
    const { reports } = trackReports(player(), [event]);
    expect(reports[0]?.battle?.mine).toBe("attacker");
    expect(readReports(JSON.parse(JSON.stringify(writeReports(reports))))).toEqual(reports);
  });

  it("le conseil de la bulle suit la règle de la chasse : elle y double la force", () => {
    const { battle } = huntBattle(fought(hunt(60), false));
    if (battle === undefined) throw new Error("combat attendu");
    expect(battle.attackerWon).toBe(false);
    expect(battleAdvice(battle, "hunt")).toMatchObject({
      strikeWouldWin: true,
      strikePercent: BALANCE.hunt.strikeAttackPercent,
    });
    expect(battleAdvice(battle, "raid")).toMatchObject({
      strikeWouldWin: false,
      strikePercent: BALANCE.rivals.raid.strikeAttackPercent,
    });
  });

  it("après une bulle touchée, le conseil d'une chasse suffit tout juste", () => {
    for (const power of [151, 200, 237, 400]) {
      const target = fought(hunt(power), true);
      const { battle } = huntBattle(target);
      if (battle === undefined) throw new Error("combat attendu");
      const { troop, troopCount } = battleAdvice(battle, "hunt");
      if (troop === null) throw new Error("conseil attendu");
      const wins = (more: number): boolean => {
        const party = { ...target.party, [troop]: target.party[troop] + more };
        return huntWins(huntForce(party, target.kind, true), power);
      };
      expect([wins(troopCount), wins(troopCount - 1)]).toEqual([true, false]);
    }
  });
});

describe("le détail d'une frappe du Léviathan (ADR 0168)", () => {
  it("la défense comptée est celle du joueur ; à égalité, elle tient", () => {
    const state = player();
    const defense = defensePower(state);
    const held = strikeBattle(state, defense, NOW, null);
    expect(held.defender.total).toBe(defense);
    expect(held.attackerWon).toBe(false);
    expect(held.defender.lossPercent).toBe(0);
    const lost = strikeBattle(state, defense + 1, NOW, partyOf({ hunter: 4 }));
    expect(lost.attackerWon).toBe(true);
    expect(lost.attacker).toMatchObject({ total: defense + 1, troops: [], lossPercent: null });
    expect(lost.defender.troops[0]).toMatchObject({ troop: "hunter", count: 30, lost: 4 });
  });

  it("le rapport d'une frappe reprend l'issue reçue, sans la recalculer", () => {
    const state = player();
    const attack = defensePower(state) + 1;
    expect(strikeBattle(state, attack, NOW, null).attackerWon).toBe(false);
    expect(strikeBattle(state, attack - 1, NOW, partyOf()).attackerWon).toBe(true);
  });
});
