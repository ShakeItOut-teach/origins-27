import { BALANCE, FRIENDS } from "@o27/data";
import { humansBySlot } from "./crowd";
import { earnHeroChests } from "./hero-chests";
import { guestCell } from "./moves";
import { clearOfOthers } from "./nearest";
import { cellDistance, cellIn, playerCell, zoneAt } from "./ocean";
import { WORLD_PLACES } from "./places";
import { createRng, shuffled } from "./rng";
import { seenOrganisms } from "./seen-organisms";
import type { OceanCell, PlayerState } from "./types";
import { seasonDay } from "./unlock";

export interface FriendPlaces {
  readonly near: readonly number[];
  readonly others: readonly number[];
  readonly guests: readonly number[];
}

interface Spot {
  readonly slot: number;
  readonly distance: number;
}

export function friendCell(state: PlayerState, friendSlot: number): OceanCell {
  const seen = humansBySlot(state).has(friendSlot)
    ? seenOrganisms(state, seasonDay(state, state.now)).find(({ slot }) => slot === friendSlot)
    : undefined;
  return seen ?? cellIn(state.worldSeed, friendSlot, 0);
}

const nearest = (one: Spot, other: Spot): number =>
  one.distance - other.distance || one.slot - other.slot;

const slotsOf = (spots: readonly Spot[]): readonly number[] => spots.map(({ slot }) => slot);

function guestsByCell(visitor: PlayerState, friend: OceanCell): readonly number[] {
  const { farCells } = BALANCE.ocean.friend;
  const spots: Spot[] = [];
  for (let slot = BALANCE.world.organisms; slot < WORLD_PLACES; slot += 1) {
    const cell = guestCell({ ...visitor, slot }, friend);
    const distance = cell === null ? Number.MAX_SAFE_INTEGER : cellDistance(friend, cell);
    spots.push({ slot, distance: Math.max(distance, farCells) });
  }
  return slotsOf(spots.sort(nearest));
}

export function friendPlaces(visitor: PlayerState, friendSlot: number, seed: number): FriendPlaces {
  const { nearCells, farCells } = BALANCE.ocean.friend;
  const friend = friendCell(visitor, friendSlot);
  const zone = zoneAt(friend.x, friend.y);
  const settled = seenOrganisms(visitor, seasonDay(visitor, visitor.now));
  const near: number[] = [];
  const beyond: Spot[] = [];
  const last: Spot[] = [];
  for (let slot = 0; slot < BALANCE.world.organisms; slot += 1) {
    if (slot === friendSlot) continue;
    const cell = cellIn(visitor.worldSeed, slot, zone);
    const distance = cellDistance(friend, cell);
    const free = clearOfOthers(settled, slot, cell);
    if (!free || distance < nearCells) last.push({ slot, distance });
    else if (distance > farCells) beyond.push({ slot, distance });
    else near.push(slot);
  }
  const others = [...slotsOf(beyond.sort(nearest)), ...slotsOf(last.sort(nearest).reverse())];
  return { near: shuffled(near, createRng(seed)), others, guests: guestsByCell(visitor, friend) };
}

export function arrivalBeside(state: PlayerState, friendSlot: number): "near" | "far" | "close" {
  const { nearCells, farCells } = BALANCE.ocean.friend;
  const distance = cellDistance(friendCell(state, friendSlot), playerCell(state));
  if (distance < nearCells) return "close";
  return distance > farCells ? "far" : "near";
}

export function welcomeInvitee(state: PlayerState): PlayerState {
  return earnHeroChests(state, FRIENDS.inviteeChests, state.now).state;
}
