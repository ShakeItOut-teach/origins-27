/**
 * Les attaques que le joueur subit : un organisme simulé voisin vient, ses cellules à la maison
 * et sa Paroi le défendent. Aucun hasard dans l'issue : la plus forte des deux forces l'emporte.
 */
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { defenseTroops, line, side, withFoeAt } from "./battle";
import { combatLossPercent, partySize, spared, takeLosses } from "./hunt";
import { nextDelay, nightEnd } from "./protection";
import { loadLoot } from "./loot";
import { defenseParts, isAlly, nearRivals, reinforcements, rivalStats } from "./rivals";
import type { Rival } from "./rivals";
import { createRng } from "./rng";
import { MICRO } from "./types";
import type { Battle, GameEvent, PlayerState, Step } from "./types";
import { seasonDay } from "./unlock";

const HOUR_MS = 3_600_000;

/** Le combat d'une attaque subie : la force de l'attaquant contre la défense du joueur. */
interface Defence {
  readonly attack: number;
  readonly battle: Battle;
  readonly troops: Record<TroopId, number>;
  readonly troopsLost: number;
}

function defend(state: PlayerState, attacker: Rival, at: number): Defence {
  const attack = rivalStats(attacker, seasonDay(state, at)).attack;
  const parts = defenseParts(state);
  const helpers = reinforcements(state, at);
  const defense = parts.total + helpers;
  // La défense perd aussi des cellules, d'autant moins qu'elle était forte.
  const lossPercent = combatLossPercent(BALANCE.rivals.combat.defenderLossPercent, defense, attack);
  const defenders = spared(state, takeLosses(state.troops, lossPercent, false));
  // Où était l'attaquant à l'instant du combat (ADR 0063).
  const battle = withFoeAt(state, attacker.id, {
    mine: "defender",
    attacker: side([], [line("rivalAttack", attack)], null),
    defender: side(
      defenseTroops(state.troops, defenders),
      [
        line("wall", parts.wall),
        line("defenseBonus", parts.total - parts.cells - parts.wall, parts.bonusPercent),
        line("reinforcements", helpers),
      ],
      lossPercent,
    ),
    attackerWon: defense < attack,
    kind: null,
  });
  const troops: Record<TroopId, number> = { ...state.troops };
  for (const id of TROOP_IDS) troops[id] -= defenders[id];
  return { attack, battle, troops, troopsLost: partySize(defenders) };
}

/** L'attaquant l'emporte : il repart avec ce que ses survivantes peuvent porter. */
function suffer(state: PlayerState, attacker: Rival, at: number, fight: Defence): Step {
  // L'attaquant repart avec tout ce que ses survivantes peuvent porter : la moitié des siennes.
  const incoming = BALANCE.rivals.incoming;
  const raid = BALANCE.rivals.raid;
  const { sugar, bricks, proteins } = loadLoot(
    Math.ceil(fight.attack / 2) * raid.carryPerCell * MICRO,
    {
      sugar: state.resources.sugar,
      bricks: state.resources.bricks,
      proteins: Math.floor((state.resources.proteins * raid.proteinSharePercent) / 100),
    },
  );
  const shieldUntil = at + incoming.shieldHours * HOUR_MS;
  const event: GameEvent = {
    type: "attackSuffered",
    at,
    rival: attacker.id,
    sugar,
    bricks,
    proteins,
    troopsLost: fight.troopsLost,
    battle: fight.battle,
  };
  return {
    state: {
      ...state,
      counters: { ...state.counters, rivalFights: state.counters.rivalFights + 1 },
      troops: fight.troops,
      resources: {
        sugar: state.resources.sugar - sugar,
        bricks: state.resources.bricks - bricks,
        proteins: state.resources.proteins - proteins,
      },
      shieldUntil,
      nextRaidAt: shieldUntil + nextDelay(state, at),
    },
    events: [event],
  };
}

/** Un voisin attaque le joueur. Ses cellules à la maison et sa Paroi le défendent. */
export function resolveIncoming(state: PlayerState, at: number): Step {
  // Personne n'attaque un joueur dans sa nuit : le rival revient après.
  const night = nightEnd(state, at);
  if (night > at)
    return { state: { ...state, nextRaidAt: night + nextDelay(state, at) }, events: [] };
  // Les alliés et les vrais joueurs n'attaquent pas : seuls les autres voisins viennent.
  const rivals = nearRivals(state).filter((rival) => !isAlly(state, rival) && !rival.human);
  // Personne autour : on regardera de nouveau plus tard.
  if (rivals.length === 0) {
    return { state: { ...state, nextRaidAt: at + nextDelay(state, at) }, events: [] };
  }
  const rng = createRng(
    (state.seed ^ 0x51ed270b ^ Math.imul(Math.floor(at / 1000), 0x85ebca6b)) >>> 0,
  );
  rng.next();
  const attacker = rivals[rng.int(rivals.length)];
  if (attacker === undefined) return { state: { ...state, nextRaidAt: null }, events: [] };
  const fight = defend(state, attacker, at);
  // Pas de hasard : une défense au moins aussi forte que l'attaque la repousse.
  if (fight.battle.attackerWon) return suffer(state, attacker, at, fight);
  const counters = state.counters;
  return {
    state: {
      ...state,
      troops: fight.troops,
      counters: {
        ...counters,
        rivalFights: counters.rivalFights + 1,
        attacksRepelled: counters.attacksRepelled + 1,
      },
      nextRaidAt: at + nextDelay(state, at),
    },
    events: [
      {
        type: "attackRepelled",
        at,
        rival: attacker.id,
        troopsLost: fight.troopsLost,
        battle: fight.battle,
      },
    ],
  };
}
