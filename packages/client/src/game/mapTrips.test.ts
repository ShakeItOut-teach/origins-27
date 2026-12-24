import {
  createPlayer,
  DAY_MS,
  higherRivals,
  humanCard,
  oceanRivals,
  partyOf,
  playerCell,
  visibleEvents,
  withCrowd,
} from "@o27/core";
import type { Hunt, PlayerState, Raid } from "@o27/core";
import { describe, expect, it } from "vitest";
import { dropScene, dropSpots } from "./dropScene";
import { aimedCell, oceanGuests } from "./mapTrips";
import { duel, hunt, raid, RIVALS, sent, trip, troopPlayer } from "./sorties.fixture";

const WORLD = { prey: true, world: true, predators: true };
const DROP = { prey: true, world: false, predators: false };
const LOOK = { frame: { width: 375, height: 509 }, tools: 1, zoom: 0, dock: 2 };
const CELL = 18;
const SEASON = 1_800_000_000_000;

function leviathanHunter(): { readonly state: PlayerState; readonly prey: string } {
  for (let day = 6; day < 26; day += 1) {
    const now = SEASON + day * DAY_MS + DAY_MS / 2;
    for (let worldSeed = 1; worldSeed < 60; worldSeed += 1) {
      const player = { ...createPlayer(7, SEASON, now, { worldSeed, slot: 4 }), tier: 12 };
      const event = visibleEvents(player).find((one) => one.kind === "leviathan");
      if (event === undefined) continue;
      const party: Hunt = {
        type: "hunt",
        prey: event.id,
        kind: "aggressive",
        power: 1,
        proteins: 0,
        energy: 0,
        restMs: 0,
        party: partyOf({ hunter: 5 }),
        startedAt: now - 60_000,
        arrivesAt: now + 60_000,
        resolveAt: now + 90_000,
        returnsAt: now + 210_000,
        outcome: null,
        cancelled: false,
      };
      return { state: { ...player, sorties: [party] }, prey: event.id };
    }
  }
  throw new Error("aucun Léviathan");
}

describe("une sortie en route se voit toujours", () => {
  it("dans l'océan : un lieu et une proie de la goutte, qui n'y sont pas dessinés, près de la cellule", () => {
    const state = sent(troopPlayer(), trip(0), hunt(0), raid(0));
    const guests = oceanGuests(state, WORLD, "fr", new Set(RIVALS), CELL);
    expect(guests).toHaveLength(2);
    const home = playerCell(state);
    for (const guest of guests) {
      const far = Math.hypot(guest.x - home.x, guest.y - home.y) * CELL;
      expect(far).toBeGreaterThan(60);
      expect(far).toBeLessThan(150);
    }
  });

  it("le Léviathan, qui n'est ni proie ni prédateur : à sa vraie case, nommé", () => {
    const { state, prey } = leviathanHunter();
    const event = visibleEvents(state).find((one) => one.id === prey);
    expect(aimedCell(state, prey)).toEqual({ x: event?.x, y: event?.y });
    const [guest] = oceanGuests(state, WORLD, "fr", new Set(), CELL);
    expect(guest).toMatchObject({ id: prey, x: event?.x, y: event?.y });
    expect(guest?.march.name).toContain("Léviathan");
    expect(dropScene(state, WORLD, "fr").guests.map((march) => march.id)).toEqual([prey]);
    expect(dropSpots(state, WORLD, "fr", LOOK).has(prey)).toBe(true);
  });

  it("la cible d'une attaque qui remonte reste dessinée à sa vraie case", () => {
    const player = troopPlayer();
    const slot = Number(RIVALS[0]?.slice(2));
    const target = createPlayer(9, player.seasonStart, player.now, {
      worldSeed: player.worldSeed,
      slot,
    });
    const seen = (zone: number) => ({ cards: [humanCard({ ...target, zone })] });
    const away = withCrowd(duel(), seen(player.zone));
    const id = `o:${String(slot)}`;
    expect(aimedCell(away, id)).toEqual(playerCell({ ...target, zone: player.zone }));
    const zone = player.zone + 1;
    const state = withCrowd(away, seen(zone));
    expect(oceanRivals(state).some((rival) => rival.id === id)).toBe(false);
    expect(higherRivals(state).some((rival) => rival.id === id)).toBe(true);
    const cell = playerCell({ ...target, zone });
    expect(aimedCell(state, id)).toEqual(cell);
    expect(oceanGuests(state, WORLD, "fr", new Set(), CELL)).toMatchObject([{ id, ...cell }]);
  });

  it("une attaque lancée avant l'ouverture de l'océan : le rival rejoint la goutte", () => {
    const state = sent(troopPlayer(), raid(0));
    const [attack] = state.sorties.filter((one): one is Raid => one.type === "raid");
    if (attack === undefined) throw new Error("aucune attaque");
    const early = { ...state, tier: 5 };
    expect(dropScene(early, DROP, "fr").guests.map((march) => march.id)).toEqual([attack.rival]);
    const spot = dropSpots(early, DROP, "fr", LOOK).get(attack.rival);
    expect(spot?.x).toBeGreaterThan(0);
    expect(spot?.x).toBeLessThan(LOOK.frame.width);
    expect(dropScene(troopPlayer(), DROP, "fr").guests).toEqual([]);
  });
});
