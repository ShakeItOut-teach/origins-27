import { BALANCE } from "@o27/data";
import type { AllianceTechId } from "@o27/data";
import { allianceTechLevel, techBonus } from "./banners";
import type { PlayerState } from "./types";

function researched(state: PlayerState, tech: AllianceTechId): number {
  return techBonus(tech, allianceTechLevel(state, tech));
}

export function donationsPerDay(state: PlayerState): number {
  return BALANCE.alliance.donation.perDay + researched(state, "donations");
}

export function allianceHelpPercent(state: PlayerState): number {
  return BALANCE.alliance.help.buildPercent + researched(state, "helping");
}
