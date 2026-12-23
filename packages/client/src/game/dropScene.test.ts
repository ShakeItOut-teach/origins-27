import { createPlayer, DAY_MS, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { DROP_RING_PX, dropSpots } from "./dropScene";
import type { DropLook, DropSpot } from "./dropScene";
import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { screenBlocks, slid } from "./nearCamera";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 2 * DAY_MS;
const DROP = { prey: true, world: false, predators: false };
const HOME_PX = 92;
const WORLDS = Array.from({ length: 12 }, (_, index) => ({ worldSeed: 27 + index, slot: 4 }));

const attack = (rival: string): PlayerState["sorties"][number] => ({
  type: "raid",
  kind: "aggressive",
  rival,
  versus: 1,
  power: 1,
  sugar: 0,
  bricks: 0,
  proteins: 0,
  energy: 0,
  restMs: 0,
  party: partyOf({ hunter: 1 }),
  startedAt: NOW,
  arrivesAt: NOW + 60_000,
  resolveAt: NOW + 90_000,
  returnsAt: NOW + 180_000,
  outcome: null,
  cancelled: false,
});

const player = (world: (typeof WORLDS)[number], raids: number): PlayerState => ({
  ...createPlayer(7, SEASON, NOW, world),
  tier: 5,
  sorties: Array.from({ length: raids }, (_, index) => attack(`bot:${String(9000 + index)}`)),
});

const look = (width: number, height: number, dock: number): DropLook => ({
  frame: { width, height },
  tools: 1,
  zoom: 0,
  dock,
});

function spotsOf(state: PlayerState, room: DropLook): DropSpot[] {
  return [...dropSpots(state, DROP, "fr", room).values()];
}

const ringAt = ({ x, y }: { readonly x: number; readonly y: number }, size: number): Box => ({
  x,
  y,
  width: size,
  height: size,
});

function clash(spots: readonly DropSpot[], { frame, ...corners }: DropLook): boolean {
  const middle = { x: frame.width / 2, y: frame.height / 2 };
  const blocks = screenBlocks(frame, corners).buttons.map((box) => slid(box, middle.x, middle.y));
  const rings = spots.map((spot) => ringAt(spot, DROP_RING_PX));
  const fixed = [...blocks, ringAt(middle, HOME_PX)];
  return rings.some(
    (ring, index) =>
      [...fixed, ...rings.slice(index + 1)].some((other) => overlaps(ring, other)) ||
      ring.x < DROP_RING_PX / 2 ||
      ring.x > frame.width - DROP_RING_PX / 2 ||
      ring.y < DROP_RING_PX / 2 ||
      ring.y > frame.height - DROP_RING_PX / 2,
  );
}

const CASES = [
  ["320 px : neuf êtres de la goutte ne se touchent pas", look(320, 411, 2), 0],
  ["375 px, écran raccourci : une attaque en route de plus", look(375, 396, 2), 1],
  ["375 px, sous le bandeau d'arrivée : trois attaques de plus", look(375, 450, 2), 3],
  ["375 px : trois attaques de plus", look(375, 509, 2), 3],
  ["412 px : trois attaques de plus", look(412, 742, 2), 3],
  ["1024 px : trois attaques de plus", look(1024, 707, 2), 3],
] as const;

describe("la place de chacun dans la goutte", () => {
  it.each(CASES)("%s", (_, room, raids) => {
    for (const world of WORLDS) {
      const spots = spotsOf(player(world, raids), room);
      expect(spots).toHaveLength(9 + raids);
      expect(clash(spots, room)).toBe(false);
    }
  });

  it("dès 375 px, chacun garde son nom", () => {
    for (const world of WORLDS) {
      for (const [width, height] of [
        [375, 509],
        [412, 742],
        [1024, 707],
      ] as const) {
        const spots = spotsOf(player(world, 0), look(width, height, 2));
        expect(spots.filter(({ isBare }) => isBare)).toEqual([]);
      }
    }
  });

  it("sans aucune place libre, un être reste là, sans son nom", () => {
    const [world] = WORLDS;
    if (world === undefined) throw new Error("aucun monde");
    const spots = spotsOf(player(world, 3), look(200, 200, 2));
    expect(spots).toHaveLength(12);
    expect(spots.some(({ isBare }) => isBare)).toBe(true);
  });

  it("la même goutte rend toujours les mêmes places", () => {
    const [world] = WORLDS;
    if (world === undefined) throw new Error("aucun monde");
    const room = look(375, 509, 2);
    expect(spotsOf(player(world, 1), room)).toEqual(spotsOf(player(world, 1), room));
  });
});
