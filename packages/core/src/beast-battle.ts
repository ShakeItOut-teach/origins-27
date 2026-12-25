import type { TroopId } from "@o27/data";
import { BALANCE } from "@o27/data";
import { attackTroops, defenseTroops, line, side, troopsTotal } from "./battle";
import { defenseLines, heroSide, leadOf } from "./battle-hero";
import { huntForce, huntWins, partyOf } from "./hunt";
import { defenseParts, reinforcements } from "./rivals";
import type { Battle, Hunt, PlayerState } from "./types";

export function huntBattle(hunt: Hunt): { readonly battle?: Battle } {
  const outcome = hunt.outcome;
  if (outcome === null) return {};
  const force = huntForce(hunt.party, hunt.kind, outcome.struck);
  if (huntWins(force, hunt.power) !== outcome.won) return {};
  const troops = attackTroops(hunt.party, hunt.kind, outcome.losses);
  const battle: Battle = {
    mine: "attacker",
    attacker: side(
      troops,
      [line("strike", force - troopsTotal(troops), BALANCE.hunt.strikeAttackPercent)],
      null,
      leadOf(hunt),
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
  losses: Readonly<Record<TroopId, number>> | null,
): Battle {
  const parts = defenseParts(state);
  return {
    mine: "defender",
    attacker: side([], [line("rivalAttack", attack)], null),
    defender: side(
      defenseTroops(state.troops, losses ?? partyOf()),
      defenseLines(state, parts, [line("reinforcements", reinforcements(state, at))]),
      losses !== null ? BALANCE.events.leviathan.lossPercent : 0,
      heroSide(state, "defense"),
    ),
    attackerWon: losses !== null,
    kind: null,
  };
}
