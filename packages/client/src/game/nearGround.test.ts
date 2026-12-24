import { createPlayer, DAY_MS, playerCell, visiblePlaces, visiblePrey } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { SHOW_ALL } from "./mapFilter";
import { placeWords } from "./coords";
import { targetName } from "./cutTargets";
import { oceanBeings } from "./mapBeings";
import type { Being } from "./mapBeings";
import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { HOME_PX, labelBox, RING_PX } from "./mapLabels";
import { screenBlocks, slid } from "./nearCamera";
import { NEAR_RING_PX, nearGround, nearSize } from "./nearGround";
import type { NearGround } from "./nearGround";
import { oceanCrowd } from "./oceanScene";
import type { OceanCrowd } from "./oceanScene";
import { cellSize, SPAN, startSpan } from "./worldView";
import type { WorldFrame } from "./worldView";

const SEASON = 1_800_000_000_000;
const SHOW = { prey: true, world: true, predators: true };
const FRAMES: readonly WorldFrame[] = [
  { width: 320, height: 411 },
  { width: 375, height: 510 },
  { width: 412, height: 743 },
  { width: 1200, height: 700 },
];
const SLOTS = [4, 61, 250, 433] as const;
const AIMS = [
  ...SLOTS.map((slot) => [slot, null] as const),
  [37, null],
  [89, null],
  [65, "o:198"],
  [25, "o:461"],
  [185, "p:8:0:41677"],
  [235, "o:67"],
] as const;
const ROOM = { tools: 2, zoom: 2, dock: 3 };

const player = (slot: number, more: Partial<PlayerState> = {}): PlayerState => ({
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot }),
  tier: 9,
  ...more,
});

const raidOn = (rival: string) => ({
  type: "raid",
  rival,
  versus: 1,
  attack: 1,
  party: { hunter: 1, armored: 0, swift: 0 },
  startedAt: SEASON + 5 * DAY_MS,
  arrivesAt: SEASON + 5 * DAY_MS + 60_000,
  resolveAt: SEASON + 5 * DAY_MS + 90_000,
  returnsAt: SEASON + 5 * DAY_MS + 180_000,
  outcome: null,
  cancelled: false,
});

function groundOf(state: PlayerState, frame: WorldFrame, aimed: readonly string[] = []) {
  const beings = oceanBeings(state, SHOW, SHOW_ALL);
  const line = placeWords("fr", playerCell(state), state.zone);
  const base = { show: SHOW, lang: "fr", beings, aimed: new Set(aimed) } as const;
  const look = { ...base, frame, line, ...ROOM };
  return { beings, ground: nearGround(state, look) };
}

const crowdAt = (
  state: PlayerState,
  beings: readonly Being[],
  ground: NearGround,
  cell: number,
): OceanCrowd =>
  oceanCrowd(state, {
    show: SHOW,
    lang: "fr",
    beings,
    cell,
    touchable: true,
    marks: [],
    near: ground.placed,
    quiet: ground.quiet,
  });

function boxesOf(state: PlayerState, ground: NearGround, cell: number): Box[] {
  const home = playerCell(state);
  return ground.placed.map(({ x, y, box }) => slid(box, (x - home.x) * cell, (y - home.y) * cell));
}

const snug = (box: Box): Box => ({ ...box, width: box.width - 1, height: box.height - 1 });

const crossed = (boxes: readonly Box[], others: readonly Box[]): boolean =>
  boxes.some((box) => others.some((other) => other !== box && overlaps(snug(box), snug(other))));

const CASES = FRAMES.flatMap((frame) => SLOTS.map((slot) => [frame.width, frame, slot] as const));

describe("les lieux et les proies de la goutte, autour de la cellule dans l'océan", () => {
  it.each(CASES)("%i px : tous là, sans se toucher, hors des boutons", (_, frame, slot) => {
    const state = player(slot);
    const { ground } = groundOf(state, frame);
    const cell = cellSize(ground.start, frame);
    const boxes = boxesOf(state, ground, cell);
    const home = playerCell(state);
    const middle = { x: (ground.start.x - home.x) * cell, y: (ground.start.y - home.y) * cell };
    const { buttons } = screenBlocks(frame, ROOM);
    const known = visiblePlaces(27, slot).length + visiblePrey(27, slot).length;
    expect(boxes).toHaveLength(known);
    if (frame.width >= 375) expect(ground.placed.filter(({ isBare }) => isBare)).toEqual([]);
    expect(crossed(boxes, boxes)).toBe(false);
    expect(crossed(boxes, [{ x: 0, y: 0, width: HOME_PX, height: HOME_PX }])).toBe(false);
    expect(
      crossed(
        boxes,
        buttons.map((box) => slid(box, middle.x, middle.y)),
      ),
    ).toBe(false);
    for (const { x, y, width, height } of boxes) {
      expect(Math.abs(x - middle.x) * 2 + width).toBeLessThanOrEqual(frame.width + 1);
      expect(Math.abs(y - middle.y) * 2 + height).toBeLessThanOrEqual(frame.height + 1);
    }
  });

  it.each(CASES)(
    "%i px : un être garde sa case, aucun anneau n'en couvre un autre",
    (_, frame, slot) => {
      const state = player(slot);
      const { beings, ground } = groundOf(state, frame);
      const cell = cellSize(ground.start, frame);
      const crowd = crowdAt(state, beings, ground, cell);
      const rings = crowd.standing.map(({ item, guest, isNear }): Box => {
        const { x, y } = item ?? guest;
        const size = isNear === true ? NEAR_RING_PX : RING_PX;
        return { x: x * cell, y: y * cell, width: size, height: size };
      });
      expect(crossed(rings, rings)).toBe(false);
      const names = crowd.standing.flatMap(({ item, label, isNear }) =>
        item === null || label === null || isNear === true
          ? []
          : [labelBox(item, cell, targetName(item, "fr"), 20, label)],
      );
      const covers = ground.quiet.map((box) => ({ ...box, x: box.x * cell, y: box.y * cell }));
      expect(crossed(names, covers)).toBe(false);
      const drawn = [...crowd.standing.map(({ item, guest }) => item ?? guest), ...crowd.small];
      for (const { id, x, y } of beings) {
        expect(drawn.find((one) => one.id === id)).toMatchObject({ x, y });
      }
    },
  );

  it("aucun être resté en point n'est sous un lieu ou une proie", () => {
    const crowded = [
      [190, 0],
      [222, 0],
      [13, 1],
      [120, 1],
      [4, 0],
      [250, 0],
    ] as const;
    for (const frame of FRAMES) {
      for (const [slot, zone] of crowded) {
        const state = player(slot, { zone, now: SEASON + 9 * DAY_MS });
        const { beings, ground } = groundOf(state, frame);
        const cell = cellSize(ground.start, frame);
        const crowd = crowdAt(state, beings, ground, cell);
        const covers = ground.placed.map(({ x, y, box }) => slid(box, x * cell, y * cell));
        const centres = crowd.small.map(({ x, y }) => ({
          x: x * cell,
          y: y * cell,
          width: 0,
          height: 0,
        }));
        const hidden = centres.filter((at) => covers.some((box) => overlaps(at, box)));
        expect(hidden, `${String(frame.width)} ${String(slot)}`).toEqual([]);
      }
    }
  });

  it("à la vue de départ, un nom qui a trouvé sa place ne se tait pas", () => {
    const frame = { width: 375, height: 510 };
    for (const slot of [...SLOTS, 13, 97, 181, 190, 349]) {
      const state = player(slot);
      const { beings, ground } = groundOf(state, frame);
      const { standing } = crowdAt(state, beings, ground, cellSize(ground.start, frame));
      const silent = standing.filter(({ isNear, label }) => isNear === true && label === null);
      expect(silent).toHaveLength(ground.placed.filter(({ isBare }) => isBare).length);
    }
  });

  it("un peu dézoomés, les lieux et les proies ne se couvrent pas", () => {
    const frame = { width: 375, height: 510 };
    for (const slot of [...SLOTS, 13, 97, 181, 349]) {
      const state = player(slot);
      const { beings, ground } = groundOf(state, frame);
      const from = cellSize(ground.start, frame);
      expect(from * 0.87).toBeGreaterThanOrEqual(ground.foldBelow);
      for (const part of [0.97, 0.93, 0.87]) {
        const cell = from * part;
        const { standing } = crowdAt(state, beings, ground, cell);
        const near = standing.filter(({ isNear }) => isNear === true);
        expect(near).toHaveLength(ground.placed.length);
        const home = playerCell(state);
        const labels: Box[] = [];
        const rings: Box[] = [
          { x: home.x * cell, y: home.y * cell, width: HOME_PX, height: HOME_PX },
        ];
        for (const { item, guest, label } of near) {
          const { id, x, y } = item ?? guest;
          rings.push({ x: x * cell, y: y * cell, width: NEAR_RING_PX, height: NEAR_RING_PX });
          const box = ground.placed.find((one) => one.id === id)?.box;
          if (label === null || box === undefined) continue;
          const height = box.height - NEAR_RING_PX;
          const down = (NEAR_RING_PX + height) / 2;
          labels.push({ x: x * cell, y: y * cell + down, width: box.width, height });
        }
        expect(crossed(rings, rings)).toBe(false);
        expect(crossed(labels, [...rings, ...labels])).toBe(false);
      }
    }
  });

  it("un peu dézoomés, aucun nom ne passe sur l'anneau d'une cible visée", () => {
    const frame = { width: 375, height: 510 };
    const over: string[] = [];
    let aimed = 0;
    for (const slot of SLOTS) {
      const calm = player(slot);
      const home = playerCell(calm);
      const close = oceanBeings(calm, SHOW, SHOW_ALL).filter(
        ({ x, y }) => Math.hypot(x - home.x, y - home.y) < 9,
      );
      for (const { id, x, y } of close) {
        const sorties = [raidOn(id)] as unknown as PlayerState["sorties"];
        const state = player(slot, { sorties });
        const { beings, ground } = groundOf(state, frame, [id]);
        for (const part of [0.97, 0.93, 0.87]) {
          const cell = cellSize(ground.start, frame) * part;
          const { standing } = crowdAt(state, beings, ground, cell);
          const ring = { x: x * cell, y: y * cell, width: RING_PX, height: RING_PX };
          aimed += standing.filter(({ item }) => item?.id === id).length;
          const labels = standing.flatMap(({ item, guest, label, isNear }): Box[] => {
            const box = ground.placed.find((one) => one.id === (item ?? guest).id)?.box;
            if (isNear !== true || label === null || box === undefined) return [];
            const height = box.height - NEAR_RING_PX;
            const at = (item ?? guest).y * cell + (NEAR_RING_PX + height) / 2;
            return [{ x: (item ?? guest).x * cell, y: at, width: box.width, height }];
          });
          if (crossed(labels, [ring])) over.push(`${String(slot)} ${id} ${String(part)}`);
        }
      }
    }
    expect(aimed).toBeGreaterThan(20);
    expect(over).toEqual([]);
  });

  it.each(FRAMES)("à $width px, aucun anneau ne mord sur un autre jusqu'au repli", (frame) => {
    const bites: string[] = [];
    const seen = new Set<string>();
    for (const [slot, target] of AIMS) {
      for (const id of target === null ? [null] : [null, target]) {
        const sorties = (id === null ? [] : [raidOn(id)]) as unknown as PlayerState["sorties"];
        const state = player(slot, { sorties });
        const { beings, ground } = groundOf(state, frame, id === null ? [] : [id]);
        const from = cellSize(ground.start, frame);
        for (const cell of [from * 0.97, from * 0.93, from * 0.87, ground.foldBelow]) {
          const { standing } = crowdAt(state, beings, ground, cell);
          const spots = standing.map(({ item, guest, isNear }) => ({
            ...(item ?? guest),
            isNear,
          }));
          const near = spots.filter(({ isNear }) => isNear === true);
          const led = spots.filter((one) => one.id === id && one.isNear !== true);
          for (const one of led) seen.add(one.id);
          const rings = [
            ...near.map((one) => ({ ...one, size: NEAR_RING_PX })),
            ...led.map((one) => ({ ...one, size: RING_PX })),
            { id: "cellule", ...playerCell(state), size: HOME_PX },
          ];
          for (const [index, one] of near.entries()) {
            for (const other of rings.slice(index + 1)) {
              const far = Math.hypot(one.x - other.x, one.y - other.y) * cell;
              if (far >= (NEAR_RING_PX + other.size) / 2) continue;
              bites.push(`${String(slot)} ${(cell / from).toFixed(3)} ${one.id} ${other.id}`);
            }
          }
        }
      }
    }
    expect(bites).toEqual([]);
    expect(seen.size).toBe(4);
  });

  it("les plus proches du moteur restent presque toujours les plus proches à l'écran", () => {
    const frame = { width: 412, height: 743 };
    let pairs = 0;
    let crossedPairs = 0;
    for (const slot of [...SLOTS, 13, 97, 181, 349]) {
      const state = player(slot);
      const home = playerCell(state);
      const seen = groundOf(state, frame).ground.placed.map(({ being, x, y }) => ({
        band:
          being?.kind === "place" ? being.place.band : being?.kind === "prey" ? being.prey.band : 0,
        far: Math.hypot((x - home.x) / frame.width, (y - home.y) / frame.height),
      }));
      for (const near of seen) {
        for (const far of seen.filter(({ band }) => band > near.band)) {
          pairs += 1;
          if (near.far > far.far) crossedPairs += 1;
        }
      }
    }
    expect(pairs).toBeGreaterThan(0);
    expect(crossedPairs / pairs).toBeLessThan(0.15);
  });

  it("aucun lieu ni proie ne passe sous la case d'un déménagement, ni sous son heure", () => {
    const frame = { width: 375, height: 510 };
    for (const slot of SLOTS) {
      const home = playerCell(player(slot));
      for (const [dx, dy] of [
        [2, 5],
        [-3, -4],
        [4, 2],
        [-4, 3],
      ] as const) {
        const hours = { startsAt: SEASON, arrivesAt: SEASON + 9 * DAY_MS };
        const state = player(slot, { move: { x: home.x + dx, y: home.y + dy, ...hours } });
        const { ground } = groundOf(state, frame);
        const cell = cellSize(ground.start, frame);
        const ring = { x: dx * cell, y: dy * cell, width: 46, height: 46 };
        const said = { x: dx * cell, y: dy * cell + 38, width: 124, height: 20 };
        expect(crossed(boxesOf(state, ground, cell), [ring, said])).toBe(false);
      }
    }
  });

  it("sans les proies débloquées, aucune n'a de place (F-03)", () => {
    const state = player(4);
    const look = {
      show: { ...SHOW, prey: false },
      lang: "fr",
      beings: [],
      aimed: new Set<string>(),
      frame: { width: 375, height: 510 },
      line: [],
      ...ROOM,
    } as const;
    const kinds = nearGround(state, look).placed.map(({ being }) => being?.kind);
    expect(new Set(kinds)).toEqual(new Set(["place"]));
  });

  it("une attaque d'avant l'océan contre un rival qu'on n'y voit pas garde sa place et son nom", () => {
    const sorties = [raidOn("bot:9999")] as unknown as PlayerState["sorties"];
    const state = player(4, { sorties });
    const frame = { width: 375, height: 510 };
    const { ground } = groundOf(state, frame, ["bot:9999"]);
    const visit = ground.placed.find(({ id }) => id === "bot:9999");
    expect(visit?.march?.id).toBe("bot:9999");
    expect(visit?.being).toBeNull();
    const boxes = boxesOf(state, ground, cellSize(ground.start, frame));
    expect(crossed(boxes, boxes)).toBe(false);
    const cell = cellSize(ground.start, frame);
    const covers = ground.quiet.map((box) => ({ ...box, x: box.x * cell, y: box.y * cell }));
    const seen = ground.placed.map(({ x, y, box }) => slid(box, x * cell, y * cell));
    expect(crossed(seen, covers)).toBe(false);
    const calm = groundOf(player(4), frame).ground.placed;
    expect(ground.placed.slice(0, calm.length)).toEqual(calm);
  });
});

describe("le départ de la vue", () => {
  it("de plus près sur un petit écran, jamais plus loin que le départ des grands", () => {
    expect(startSpan({ width: 375, height: 510 })).toBeLessThan(SPAN.start);
    expect(startSpan({ width: 1200, height: 700 })).toBe(SPAN.start);
    expect(startSpan({ width: 200, height: 200 })).toBe(SPAN.min);
  });

  it("un nom long tient sur deux lignes, un nom court sur une", () => {
    expect(nearSize("Débris").height).toBeLessThan(nearSize("Amas de nutriments").height);
    expect(nearSize("Amas de nutriments").width).toBeLessThanOrEqual(90);
  });
});
