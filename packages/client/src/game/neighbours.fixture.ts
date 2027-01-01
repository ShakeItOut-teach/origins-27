import {
  DAY_MS,
  applyOrder,
  createPlayer,
  humanCard,
  isAlly,
  nearRivals,
  partyOf,
  withCrowd,
} from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";

export const SEASON = 1_800_000_000_000;
export const NOW = SEASON + 12 * DAY_MS;

export function allied(): PlayerState {
  const start = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const base: PlayerState = {
    ...start,
    tier: 9,
    organelles: { ...start.organelles, junctions: 1 },
  };
  const banner = nearRivals(base).find((rival) => rival.banner !== null)?.banner;
  if (banner === undefined || banner === null) throw new Error("un voisin à bannière attendu");
  const joined = applyOrder(base, { type: "joinAlliance", banner }, NOW);
  if (!joined.ok) throw new Error(`entrée refusée : ${joined.error}`);
  return joined.state;
}

export function neighbour(state: PlayerState, allies = false): Rival {
  const found = nearRivals(state).find((one) => isAlly(state, one) === allies);
  if (found === undefined) throw new Error("un voisin attendu");
  return found;
}

export function withHuman(
  state: PlayerState,
  place: Rival,
  more: Partial<PlayerState> = {},
): { readonly state: PlayerState; readonly rival: Rival } {
  const slot = Number(place.id.slice(2));
  const fresh = createPlayer(8, SEASON, NOW, { worldSeed: 27, slot });
  const born = { ...fresh, organelles: { ...fresh.organelles, symbiosome: 1 } };
  const troops = partyOf({ hunter: 20 });
  const card = humanCard({ ...born, tier: 6, troops, shieldUntil: 0, ...more });
  const beside = withCrowd(state, { cards: [card] });
  const rival = nearRivals(beside).find((one) => one.id === place.id);
  if (rival?.human !== true) throw new Error("un vrai joueur attendu");
  return { state: beside, rival };
}
