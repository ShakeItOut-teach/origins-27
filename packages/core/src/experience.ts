import { HEROES } from "@o27/data";
import type { BattleSide, GameEvent } from "./types";

function kills(side: BattleSide | undefined, perAmber: number): number {
  const lost = (side?.troops ?? []).reduce((sum, troop) => sum + troop.lost, 0);
  return Math.floor(lost / perAmber);
}

function foeRules(versus: boolean | undefined) {
  return versus === true ? HEROES.amber.human : HEROES.amber.simulated;
}

export function amberOf(event: GameEvent): number {
  if (event.type === "huntReturned") {
    return event.won && !event.cancelled ? HEROES.amber.huntWon : 0;
  }
  if (event.type === "raidReturned") {
    if (!event.won || event.cancelled) return 0;
    const foe = foeRules(event.versus);
    return foe.raidWon + kills(event.battle?.defender, foe.killsPerAmber);
  }
  if (event.type === "attackRepelled") {
    const foe = foeRules(event.versus);
    return foe.defenseWon + kills(event.battle.attacker, foe.killsPerAmber);
  }
  return 0;
}
