/**
 * Les attaques que le joueur subit : un organisme simulé voisin vient, ses cellules à la maison
 * et sa Paroi le défendent. Aucun hasard dans l'issue : la plus forte des deux forces l'emporte.
 */
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId, TurnbackReason } from "@o27/data";
import { groupsOut } from "./sorties";
import { defenseTroops, line, side, withFoeAt } from "./battle";
import { defenseLines, heroSide } from "./battle-hero";
import { combatLossPercent, partySize, spared, takeLosses } from "./hunt";
import { nextDelay, nightEnd } from "./protection";
import { loadLoot } from "./loot";
import { rivalPaths } from "./paths";
import { defenseParts, isAlly, reachableRivals, reinforcements, rivalStats } from "./rivals";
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
      defenseLines(state, parts, [line("reinforcements", helpers)]),
      lossPercent,
      heroSide(state, "defense"),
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
  const out = groupsOut(state).length > 0;
  const robbed = state.placeReadyAt[rival.id];
  const grudge = robbed !== undefined && robbed + BALANCE.rivals.grudgeHours * HOUR_MS > at;
  const outPercent = out ? character.troopsOutPercent : 100;
  const grudgePercent = grudge ? character.grudgePercent : 100;
  return Math.max(1, Math.floor((character.envy * outPercent * grudgePercent) / 10_000));
}

/**
 * Qui vient : un tirage pondéré par l'envie de chacun, fait à l'annonce (ADR 0105), avec l'heure
 * d'arrivée pour graine. Le tirage ne choisit que l'attaquant.
 */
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

function attackers(state: PlayerState): readonly Rival[] {
  return reachableRivals(state)
    .filter((rival) => !rival.human)
    .slice(0, BALANCE.rivals.count)
    .filter((rival) => !isAlly(state, rival));
}

/**
 * L'annonce de l'attaque prévue (ADR 0105) : le rival qui viendra est choisi à cet instant, selon
 * l'état du joueur à cet instant (un groupe dehors, la rancune), et son groupe part de sa case.
 * Le combat se fera contre lui. Personne autour : l'attaque est remise à plus tard, comme avant.
 */
export function announceRaid(state: PlayerState, at: number): Step {
  const arrivesAt = state.nextRaidAt;
  if (arrivesAt === null) return { state: { ...state, incoming: null }, events: [] };
  return { state: plan(state, arrivesAt, at), events: [] };
}

/** Le rival qui arrivera à `arrivesAt`, choisi à l'instant `at`, et son trajet. */
function plan(state: PlayerState, arrivesAt: number, at: number): PlayerState {
  const rivals = attackers(state);
  if (rivals.length === 0) {
    const later = arrivesAt + nextDelay(state, arrivesAt);
    return { ...state, incoming: null, nextRaidAt: later };
  }
  const attacker = chooseAttacker(state, rivals, arrivesAt);
  if (attacker === undefined) return { ...state, incoming: null, nextRaidAt: null };
  const incoming = {
    rival: attacker.id,
    from: { x: attacker.x, y: attacker.y },
    departsAt: Math.min(at, arrivesAt),
    arrivesAt,
  };
  return { ...state, incoming };
}

/** Le rapport d'un demi-tour : le rival annoncé, et pourquoi il n'est pas venu (ADR 0105). */
function turnedBack(rival: string, at: number, reason: TurnbackReason): GameEvent {
  return { type: "attackTurnedBack", at, rival, reason };
}

/**
 * Pourquoi ce rival ne peut plus attaquer : un vrai joueur tient sa case, il porte la bannière du
 * joueur, ou il n'est plus parmi ses voisins proches.
 */
function whyNot(state: PlayerState, rival: string): TurnbackReason {
  const found = reachableRivals(state).find((one) => one.id === rival);
  if (found === undefined) return "away";
  if (found.human) return "human";
  return isAlly(state, found) ? "ally" : "away";
}

/**
 * L'attaque prévue arrive. Personne n'attaque un joueur dans sa nuit : le rival revient après.
 * Sinon, le rival annoncé attaque. S'il ne le peut plus (devenu allié, tenu par un vrai joueur,
 * plus parmi les voisins), son groupe fait demi-tour sans combat, et la prochaine attaque est
 * programmée comme quand personne n'est autour (ADR 0105). Un demi-tour après une annonce se
 * raconte dans les rapports, avec sa raison, pour que le joueur comprenne pourquoi.
 */
export function resolveIncoming(state: PlayerState, at: number): Step {
  const night = nightEnd(state, at);
  if (night > at) {
    const announced = state.incoming?.arrivesAt === at ? state.incoming : null;
    return {
      state: { ...state, incoming: null, nextRaidAt: night + nextDelay(state, at) },
      events: announced === null ? [] : [turnedBack(announced.rival, at, "night")],
    };
  }
  // Annoncée d'avance dans `advance` ; sinon (un appel direct), annoncée à l'instant même.
  const ready = state.incoming?.arrivesAt === at ? state : plan(state, at, at);
  const fixed = ready.incoming;
  // Personne autour : l'attaque est déjà remise à plus tard.
  if (fixed?.arrivesAt !== at) return { state: ready, events: [] };
  const cleared: PlayerState = { ...ready, incoming: null };
  const attacker = attackers(cleared).find((rival) => rival.id === fixed.rival);
  if (attacker === undefined) {
    return {
      state: { ...cleared, nextRaidAt: at + nextDelay(cleared, at) },
      events: [turnedBack(fixed.rival, at, whyNot(cleared, fixed.rival))],
    };
  }
  return attackBy(cleared, attacker, at);
}
