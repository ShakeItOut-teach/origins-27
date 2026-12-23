import { createPlayer, DAY_MS, playerCell } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { placeLine } from "./coords";
import { higherBeings, oceanBeings } from "./mapBeings";
import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { SHOW_ALL } from "./mapFilter";
import { screenBlocks } from "./nearCamera";
import { nearGround } from "./nearGround";
import { isLineCovered, lineBox, solidBoxes } from "./oceanLabels";
import type { Written } from "./oceanLabels";
import { paintOcean } from "./oceanPaint";
import type { Ink, OceanScene } from "./oceanPaint";
import { oceanCrowd, oceanScene } from "./oceanScene";
import { translate } from "./text";
import { cellSize, isTouchable, panCamera, zoomCamera } from "./worldView";
import type { WorldCamera, WorldFrame } from "./worldView";

const SEASON = 1_800_000_000_000;
const SHOW = { prey: true, world: true, predators: true };
const TOOLS = { tools: 2, dock: 3 };
const FRAMES: readonly WorldFrame[] = [
  { width: 320, height: 411 },
  { width: 375, height: 509 },
  { width: 412, height: 743 },
  { width: 1024, height: 707 },
];
const CASES = FRAMES.flatMap((frame) =>
  [4, 61, 190, 314, 433].map((slot) => [frame.width, slot, frame] as const),
);
const INK: Ink = {
  night: "",
  waters: [],
  line: "",
  soft: "",
  text: "",
  pill: "",
  panel: "",
  caps: "",
  number: "",
  sides: { pve: "", pvp: "", ally: "" },
};

function pen(): { readonly ctx: CanvasRenderingContext2D; readonly texts: Written[] } {
  const texts: Written[] = [];
  const known: Readonly<Record<string, unknown>> = {
    measureText: (text: string) => ({ width: text.length * 7 }),
    fillText: (text: string, x: number, y: number) => texts.push({ text, x, y: y - 1 }),
  };
  const ctx = new Proxy(
    {},
    { get: (_, key) => known[String(key)] ?? (() => undefined), set: () => true },
  );
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts };
}

const pill = ({ text, x, y }: Written): Box => ({
  x,
  y,
  width: text.length * 7 + 12,
  height: 20,
});

interface View {
  readonly scene: OceanScene;
  readonly camera: WorldCamera;
  readonly names: readonly Written[];
  readonly zones: readonly Box[];
  readonly ticks: readonly Box[];
  readonly solid: readonly Box[];
  readonly isFar: boolean;
}

function viewOf(state: PlayerState, frame: WorldFrame, pick: (start: WorldCamera) => WorldCamera) {
  const beings = oceanBeings(state, SHOW, SHOW_ALL);
  const base = { show: SHOW, lang: "fr", beings } as const;
  const aimed = new Set<string>();
  const ground = nearGround(state, { ...base, aimed, frame, ...TOOLS });
  const camera = pick(ground.start);
  const cell = cellSize(camera, frame);
  const isFar = !isTouchable(camera, frame);
  const near = cell >= ground.foldBelow ? ground.placed : [];
  const quiet = camera === ground.start ? ground.quiet : [];
  const crowd = oceanCrowd(state, { ...base, cell, touchable: !isFar, marks: [], near, quiet });
  const line = isFar
    ? translate("fr", "label.worldHint")
    : placeLine("fr", playerCell(state), state.zone);
  const faint = higherBeings(state, SHOW, SHOW_ALL);
  const scene = oceanScene(state, crowd, { lang: "fr", faint, cell, tools: TOOLS, line });
  const [water, edges] = [pen(), pen()];
  const names = paintOcean({ water: water.ctx, edges: edges.ctx }, camera, frame, scene, INK);
  const view: View = {
    scene,
    camera,
    names,
    zones: water.texts.map(pill),
    ticks: edges.texts.map(pill),
    solid: solidBoxes(scene.solid, camera, frame),
    isFar,
  };
  return view;
}

const player = (slot: number, day = 5): PlayerState => ({
  ...createPlayer(7, SEASON, SEASON + day * DAY_MS, { worldSeed: 27, slot }),
  tier: 12,
});

const away = (camera: WorldCamera, times: number): WorldCamera =>
  Array.from({ length: times }).reduce<WorldCamera>((one) => zoomCamera(one, 1.6), camera);

const buttonsOf = (frame: WorldFrame): Box[] =>
  screenBlocks(frame, TOOLS).buttons.map((box) => ({
    ...box,
    x: box.x + frame.width / 2,
    y: box.y + frame.height / 2,
  }));

const crossed = (boxes: readonly Box[], others: readonly Box[]): Box[] =>
  boxes.filter((box) => others.some((other) => other !== box && overlaps(box, other)));

describe("les repères et les noms de l'océan ne cachent personne", () => {
  it.each(CASES)(
    "%i px, place %i : un repère s'efface devant un portrait, un nom ou un bouton",
    (_, slot, frame) => {
      const state = player(slot);
      const picks = [
        (camera: WorldCamera) => camera,
        (camera: WorldCamera) => panCamera(camera, frame, 70, -90),
        ...[1, 2, 3, 6].map((times) => (camera: WorldCamera) => away(camera, times)),
      ];
      let shown = 0;
      for (const pick of picks) {
        const { ticks, zones, solid } = viewOf(state, frame, pick);
        expect(crossed(ticks, [...solid, ...zones, ...buttonsOf(frame)])).toEqual([]);
        expect(crossed(ticks, ticks)).toEqual([]);
        shown += ticks.length;
      }
      expect(shown).toBeGreaterThan(picks.length);
    },
  );

  it.each(CASES)(
    "%i px, place %i : de loin, aucun nom de zone sous la cellule, un bouton ou un autre nom",
    (_, slot, frame) => {
      const state = player(slot);
      for (const times of [4, 5, 6]) {
        const { zones, solid, isFar, scene } = viewOf(state, frame, (one) => away(one, times));
        if (!isFar) continue;
        expect(solid.length).toBeGreaterThan(0);
        expect(crossed(zones, [...solid, ...buttonsOf(frame), lineBox(scene.line, frame)])).toEqual(
          [],
        );
        expect(crossed(zones, zones)).toEqual([]);
      }
    },
  );

  it("tout l'océan à l'écran, les quatre noms y sont, même la cellule posée sur leur chemin", () => {
    for (const slot of [4, 190, 433]) {
      for (const frame of FRAMES.filter(({ width }) => width >= 412)) {
        const { names } = viewOf(player(slot), frame, (camera) => away(camera, 6));
        expect(names, `${String(slot)} ${String(frame.width)}`).toHaveLength(4);
      }
    }
  });

  it("la ligne du bas s'efface quand un être ou un nom passe dessous, et revient ensuite", () => {
    const frame = { width: 412, height: 743 };
    const { scene, camera, names } = viewOf(player(4), frame, (start) => start);
    expect(isLineCovered(scene, camera, frame, names)).toBe(false);
    const { x, y } = lineBox(scene.line, frame);
    expect(isLineCovered(scene, camera, frame, [{ text: "Eaux riches", x, y }])).toBe(true);
    const home = playerCell(player(4));
    const cell = cellSize(camera, frame);
    const under = { ...camera, x: home.x, y: home.y - (y - frame.height / 2) / cell };
    expect(isLineCovered(scene, under, frame, [])).toBe(true);
  });
});
