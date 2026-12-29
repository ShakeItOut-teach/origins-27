import {
  foePower,
  leviathanKind,
  leviathanOffer,
  leviathanRefusal,
  leviathanThreat,
  sortiesOf,
  visibleEvents,
  winChance,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { essencesOpen, paidToday } from "@o27/core/hero-page";
import { FIGHT_ESSENCES } from "@o27/data";
import type { Order } from "@o27/data";
import { SURE_PERCENT, raidParty } from "./raider";
import type { RaidPlan } from "./raider";

const THREAT_PERCENT = 40;

export function leviathanOfTheDay(state: PlayerState, now: number): RaidPlan | null {
  if (!essencesOpen(state)) return null;
  if (sortiesOf(state, "hunt").some(({ prey }) => prey.startsWith("e:"))) return null;
  const { perDay } = FIGHT_ESSENCES.gains.leviathan;
  for (const event of visibleEvents(state)) {
    if (event.kind !== "leviathan" || leviathanRefusal(state, event) !== null) continue;
    const offer = leviathanOffer(state, event, now);
    if (state.energy < offer.energy) continue;
    if (paidToday(state, "leviathan", now + offer.durationMs) >= perDay) continue;
    const kind = leviathanKind(event);
    const power = foePower(state, offer.power);
    if (winChance(state.troops, kind, power) < SURE_PERCENT) continue;
    return { id: event.id, party: raidParty(state, kind, power, 0) };
  }
  return null;
}

export function leviathanHunt(state: PlayerState, now: number, daily = false): Order | null {
  const threat = leviathanThreat(state);
  if (threat !== null) {
    const power = foePower(state, leviathanOffer(state, threat.event, now).power);
    if (winChance(state.troops, leviathanKind(threat.event), power) >= THREAT_PERCENT) {
      return { type: "huntLeviathan", event: threat.event.id, party: state.troops };
    }
  }
  const lair = daily ? leviathanOfTheDay(state, now) : null;
  return lair === null ? null : { type: "huntLeviathan", event: lair.id, party: lair.party };
}
