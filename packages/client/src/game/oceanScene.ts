import { ZONE_COUNT, playerCell, seasonDay, sortieTarget, zoneOpenDay } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { BALANCE, zoneNameKey } from "@o27/data";
import type { OceanScene } from "./oceanPaint";
import type { CutShow } from "./cutTargets";
import { axisLabel } from "./coords";
import { beingName } from "./mapBeings";
import type { Being, FarBeing, NearBeing } from "./mapBeings";
import { BoxSet } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import {
  AIMED_HIGH,
  HOME_PX,
  LABEL_HIGH,
  labelBox,
  RING_PX,
  standOut,
  timedName,
} from "./mapLabels";
import type { LabelSide } from "./mapLabels";
import { circleNames, nameBox, waterNames } from "./oceanNames";
import { oceanGuests } from "./mapTrips";
import type { Guest } from "./mapTrips";
import { slid } from "./nearCamera";
import type { ScreenTools } from "./nearCamera";
import type { NearPlaced } from "./nearGround";
import type { Anchored } from "./oceanLabels";
import { weekRichWaters } from "./move";
import { fillText, formatDepth, translate } from "./text";
import type { Lang } from "./text";

export type Stander = { readonly isNear?: boolean } & (
  | { readonly item: Being | NearBeing; readonly guest: null; readonly label: LabelSide | null }
  | { readonly item: null; readonly guest: Guest; readonly label: LabelSide | null }
);

export interface OceanCrowd {
  readonly standing: readonly Stander[];
  readonly small: readonly Being[];
  readonly guests: readonly Guest[];
  readonly isFree: ((box: Box) => boolean) | null;
  readonly solid: readonly Anchored[];
}

type Candidate = {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly being: Being | null;
  readonly guest: Guest | null;
};

export interface OceanLook {
  readonly show: CutShow;
  readonly lang: Lang;
  readonly beings: readonly Being[];
  readonly cell: number;
  readonly touchable: boolean;
  readonly marks: readonly OceanCell[];
  readonly near?: readonly NearPlaced[];
  readonly quiet?: readonly Box[];
}

const MARK_BOX = { width: 110, height: 78 } as const;
const MARK_DOWN = 13;

const HOME_FAR = 52;
const BADGE = 8;
const DOT_PX = 12;
const GROUP = { width: 104, height: 46 } as const;
const GROUP_STEP = 40;

const markAt = ({ x, y }: OceanCell): Anchored => ({
  x,
  y,
  box: { x: 0, y: MARK_DOWN, ...MARK_BOX },
});

const inPixels = ({ x, y, box }: Anchored, cell: number): Box => slid(box, x * cell, y * cell);

function setOf(boxes: readonly Box[]): BoxSet {
  const set = new BoxSet();
  for (const box of boxes) set.add(box);
  return set;
}

const square = (spot: OceanCell, size: number): Anchored => ({
  x: spot.x,
  y: spot.y,
  box: { x: 0, y: 0, width: size, height: size },
});

function wayBoxes(home: OceanCell, to: OceanCell, cell: number): Anchored[] {
  const count = Math.max(
    1,
    Math.ceil((Math.hypot(to.x - home.x, to.y - home.y) * cell) / GROUP_STEP),
  );
  return Array.from({ length: count + 1 }, (_, index) => ({
    x: home.x + ((to.x - home.x) * index) / count,
    y: home.y + ((to.y - home.y) * index) / count,
    box: { x: 0, y: 0, ...GROUP },
  }));
}

function farSolid(state: PlayerState, look: OceanLook, guests: readonly Guest[]): Anchored[] {
  const home = playerCell(state);
  const aimed = new Set(state.sorties.map(sortieTarget));
  return [
    square(home, HOME_FAR),
    ...look.marks.map(markAt),
    ...[...look.beings, ...guests]
      .filter(({ id }) => aimed.has(id))
      .flatMap((spot) => wayBoxes(home, spot, look.cell)),
  ];
}

function nearSolid(
  state: PlayerState,
  look: OceanLook,
  standing: readonly { readonly item: Candidate; readonly label: LabelSide | null }[],
  nameOf: (item: Candidate) => string,
): Anchored[] {
  const aimed = new Set(state.sorties.map(sortieTarget));
  const labelled = standing.flatMap(({ item, label }): Anchored[] => {
    if (label === null) return [];
    const isAimed = aimed.has(item.id);
    const name = isAimed ? timedName(nameOf(item)) : nameOf(item);
    const box = labelBox({ id: "", x: 0, y: 0 }, 1, name, isAimed ? AIMED_HIGH : LABEL_HIGH, label);
    return [{ x: item.x, y: item.y, box }];
  });
  return [
    square(playerCell(state), HOME_PX),
    ...look.marks.map(markAt),
    ...(look.near ?? []).map(({ x, y, box }) => ({ x, y, box })),
    ...standing.map(({ item }) => square(item, RING_PX + BADGE)),
    ...labelled,
  ];
}

export function oceanCrowd(state: PlayerState, look: OceanLook): OceanCrowd {
  const { show, lang, beings, cell, touchable } = look;
  const near = look.near ?? [];
  const shown = new Set([...beings, ...near].map(({ id }) => id));
  const guests = oceanGuests(state, show, lang, shown, cell);
  if (!touchable) {
    const solid = farSolid(state, look, guests);
    return { standing: [], small: beings, guests, isFree: null, solid };
  }
  const aimed = new Set(state.sorties.map(sortieTarget));
  const candidates: Candidate[] = [
    ...guests.map((guest) => ({ id: guest.id, x: guest.x, y: guest.y, being: null, guest })),
    ...beings.map((being) => ({ id: being.id, x: being.x, y: being.y, being, guest: null })),
  ];
  const buttons = (look.quiet ?? []).map((box) => ({
    ...box,
    x: box.x * cell,
    y: box.y * cell,
  }));
  const marked = look.marks.map((mark) => inPixels(markAt(mark), cell));
  const nameOf = ({ being, guest }: Candidate): string =>
    being === null ? (guest?.march.name ?? "") : beingName(being, lang);
  const { standing: found, isFree } = standOut(candidates, {
    cell,
    home: playerCell(state),
    aimed,
    nameOf,
    kept: near.map(({ x, y, box }) => slid(box, x * cell, y * cell)),
    quiet: [...buttons, ...marked],
  });
  const close = near.flatMap(({ id, x, y, being, march, isBare }): Stander[] => {
    const at = { label: isBare ? null : "below", isNear: true } as const;
    if (being !== null) return [{ item: being, guest: null, ...at }];
    return march === null ? [] : [{ item: null, guest: { id, march, x, y }, ...at }];
  });
  const standing = found.flatMap(({ item, label }): Stander[] => {
    if (item.being !== null) return [{ item: item.being, guest: null, label }];
    return item.guest === null ? [] : [{ item: null, guest: item.guest, label }];
  });
  const tall = new Set(found.map(({ item }) => item.id));
  const small = beings.filter((being) => !tall.has(being.id));
  const kept = setOf([
    ...buttons,
    ...marked,
    ...small.map((being) => inPixels(square(being, DOT_PX), cell)),
    ...found.map(({ item }) => inPixels(square(item, RING_PX + BADGE), cell)),
  ]);
  return {
    standing: [...close, ...standing],
    small,
    guests,
    isFree: (box) => isFree(box) && !kept.hits(box),
    solid: [
      ...nearSolid(state, look, found, nameOf),
      ...small.map((being) => square(being, DOT_PX)),
    ],
  };
}

function zoneLabel(state: PlayerState, zone: number, lang: Lang): string {
  const name = translate(lang, zoneNameKey(zone));
  if (zone < ZONE_COUNT && seasonDay(state, state.now) < zoneOpenDay(zone)) {
    return fillText(translate(lang, "map.zoneOpens"), {
      z: name,
      d: fillText(translate(lang, "label.day"), { n: String(zoneOpenDay(zone)) }),
    });
  }
  const depth = zone < ZONE_COUNT ? BALANCE.ocean.zones[zone]?.depth : BALANCE.ocean.shoreDepth;
  return fillText(translate(lang, "map.zoneOpens"), {
    z: name,
    d: fillText(translate(lang, "label.depth"), { n: formatDepth(depth ?? 0, lang) }),
  });
}

export interface SceneLook {
  readonly lang: Lang;
  readonly faint: readonly FarBeing[];
  readonly cell: number;
  readonly tools: ScreenTools;
  readonly line: string;
}

export function oceanScene(state: PlayerState, crowd: OceanCrowd, look: SceneLook): OceanScene {
  const { lang, faint, cell, tools, line } = look;
  const day = seasonDay(state, state.now);
  const zones = [
    ...BALANCE.ocean.zones.map((zone, index) => ({
      outer: zone.outer,
      open: day >= zone.openDay,
      label: index === 0 ? "" : zoneLabel(state, index, lang),
    })),
    {
      outer: BALANCE.ocean.landRadius,
      open: true,
      label: zoneLabel(state, ZONE_COUNT, lang),
    },
  ];
  const waters = weekRichWaters(state);
  const { isFree, solid } = crowd;
  const names = isFree === null ? null : circleNames(zones, cell, isFree);
  const written = setOf((names ?? []).map(({ text, x, y }) => nameBox(text, x * cell, y * cell)));
  const rich = translate(lang, "label.richWaters");
  return {
    zones,
    solid,
    tools,
    line,
    names,
    waterNames:
      isFree === null
        ? []
        : waterNames(waters, rich, cell, (box) => isFree(box) && !written.hits(box)),
    dots: crowd.small,
    faint,
    waters,
    column: (value) => axisLabel(lang, "x", value),
    row: (value) => axisLabel(lang, "y", value),
  };
}
