import type { TroopId } from "@o27/data";
import { BALANCE, TROOP_IDS } from "@o27/data";
import { attackTroops, defenseTroops, line, side, troopsTotal } from "./battle";
import { defenseLines, heroSide } from "./battle-hero";
import { huntForce, partyOf } from "./hunt";
import { defenseParts, reinforcements } from "./rivals";
import type { Battle, Hunt, PlayerState } from "./types";

export function huntBattle(hunt: Hunt): { readonly battle?: Battle } {
  const outcome = hunt.outcome;
  if (outcome === null || TROOP_IDS.every((id) => hunt.party[id] === 0)) return {};
  const troops = attackTroops(hunt.party, hunt.kind, outcome.losses);
  const force = huntForce(hunt.party, hunt.kind, outcome.struck);
  const battle: Battle = {
    mine: "attacker",
    attacker: side(
      troops,
      [line("strike", force - troopsTotal(troops), BALANCE.hunt.strikeAttackPercent)],
      null,
    ),
    defender: side([], [line("guard", hunt.power)], null),
    attackerWon: outcome.won,
    kind: hunt.kind,
  };
  return { battle };
}

export function strikeBattle(
  state: PlayerState,
  attack: number,
  at: number,
  losses: Readonly<Record<TroopId, number>> = partyOf(),
): Battle {
  const parts = defenseParts(state);
  const helpers = reinforcements(state, at);
  const struck = attack > parts.total + helpers;
  return {
    mine: "defender",
    attacker: side([], [line("rivalAttack", attack)], null),
    defender: side(
      defenseTroops(state.troops, losses),
      defenseLines(state, parts, [line("reinforcements", helpers)]),
      struck ? BALANCE.events.leviathan.lossPercent : 0,
      heroSide(state, "defense"),
    ),
    attackerWon: struck,
    kind: null,
  };
}
