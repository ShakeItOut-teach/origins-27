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
import { rivalPaths } from "./paths";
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
  // Le contre des 27 chemins : les cellules de branche face à la branche de l'attaquant.
  const foe = rivalPaths(state, attacker.id, at);
  const parts = defenseParts(state, foe);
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
      defenseTroops(state.troops, defenders, foe),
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

/**
 * L'envie qu'a ce voisin de venir attaquer le joueur à cet instant, d'après son caractère : plus
 * forte si le joueur a un groupe dehors, ou s'il vient de le piller. La rancune compte à partir
 * du moment où la place se rouvre (`placeReadyAt`, le retour du groupe plus le repos du rival) :
 * elle dure donc un peu plus que `grudgeHours` après le combat, et vaut aussi après un pillage
 * raté, puisque le joueur est venu.
 */
export function attackEnvy(state: PlayerState, rival: Rival, at: number): number {
  const character = BALANCE.rivals.characters[rival.character];
  const out = state.raid !== null || state.hunt !== null;
  const robbed = state.placeReadyAt[rival.id];
  const grudge = robbed !== undefined && robbed + BALANCE.rivals.grudgeHours * HOUR_MS > at;
  const outPercent = out ? character.troopsOutPercent : 100;
  const grudgePercent = grudge ? character.grudgePercent : 100;
  return Math.max(1, Math.floor((character.envy * outPercent * grudgePercent) / 10_000));
}

/** Qui vient : un tirage pondéré par l'envie de chacun. Le tirage ne choisit que l'attaquant. */
function chooseAttacker(
  state: PlayerState,
  rivals: readonly Rival[],
  at: number,
): Rival | undefined {
  const rng = createRng(
    (state.seed ^ 0x51ed270b ^ Math.imul(Math.floor(at / 1000), 0x85ebca6b)) >>> 0,
  );
  rng.next();
  const envies = rivals.map((rival) => attackEnvy(state, rival, at));
  let pick = rng.int(envies.reduce((sum, envy) => sum + envy, 0));
  const index = envies.findIndex((envy) => {
    pick -= envy;
    return pick < 0;
  });
  return rivals[index];
}

/**
 * L'attaque de ce voisin contre le joueur. Aucun hasard (règle B-25) : à attaquant et forces
 * donnés, l'issue et les pertes sont toujours les mêmes.
 */
export function attackBy(state: PlayerState, attacker: Rival, at: number): Step {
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
  const attacker = chooseAttacker(state, rivals, at);
  if (attacker === undefined) return { state: { ...state, nextRaidAt: null }, events: [] };
  return attackBy(state, attacker, at);
}
