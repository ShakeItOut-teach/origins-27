import {
  depthAt,
  oceanRadius,
  playerCell,
  seasonDay,
  sortieTarget,
  ZONE_COUNT,
  zoneInner,
  zoneOpenDay,
} from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { OceanScene, PaintedZone } from "./oceanPaint";
import { targetName } from "./cutTargets";
import type { CutShow } from "./cutTargets";
import { axisLabel } from "./coords";
import type { Being, FarBeing, NearBeing } from "./mapBeings";
import { BoxSet } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { HOME_PX, RING_PX, standOut } from "./mapLabels";
import type { LabelSide, Standing } from "./mapLabels";
import { circleNames, nameBox, waterNames } from "./oceanNames";
import { oceanGuests } from "./mapTrips";
import type { Guest } from "./mapTrips";
import { slid } from "./nearCamera";
import type { ScreenTools } from "./nearCamera";
import { fittedNear } from "./nearGround";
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
  readonly places: readonly Anchored[];
}

type Candidate = {
  readonly id: string;
  readonly x: number;
  readonly y: number;
} & (
  { readonly being: Being; readonly guest: null } | { readonly being: null; readonly guest: Guest }
);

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

export const HOME_FAR = 52;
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

function farSolid(
  home: OceanCell,
  look: OceanLook,
  guests: readonly Guest[],
  aimed: ReadonlySet<string>,
): Anchored[] {
  return [
    square(home, HOME_FAR),
    ...look.marks.map(markAt),
    ...[...look.beings, ...guests]
      .filter(({ id }) => aimed.has(id))
      .flatMap((spot) => wayBoxes(home, spot, look.cell)),
  ];
}

function nearSolid(
  home: OceanCell,
  look: OceanLook,
  near: readonly NearPlaced[],
  standing: readonly Standing<Candidate>[],
): Anchored[] {
  const labelled = standing.flatMap(({ item: { x, y }, box }): Anchored[] =>
    box === null ? [] : [{ x, y, box: slid(box, -x * look.cell, -y * look.cell) }],
  );
  return [
    square(home, HOME_PX),
    ...look.marks.map(markAt),
    ...near.map(({ x, y, box }) => ({ x, y, box })),
    ...standing.map(({ item }) => square(item, RING_PX + BADGE)),
    ...labelled,
  ];
}

export function oceanCrowd(state: PlayerState, look: OceanLook): OceanCrowd {
  const { show, lang, beings, cell, touchable } = look;
  const home = playerCell(state);
  const aimed = new Set(state.sorties.map(sortieTarget));
  const spots = look.near ?? [];
  const shown = new Set([...beings, ...spots].map(({ id }) => id));
  const guests = oceanGuests(state, show, lang, shown, cell);
  const targets = [...beings.filter(({ id }) => aimed.has(id)), ...guests];
  const near = fittedNear(spots, home, cell, aimed, targets);
  if (!touchable) {
    const solid = farSolid(home, look, guests, aimed);
    return { standing: [], small: beings, guests, isFree: null, solid, places: [] };
  }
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
    being === null ? guest.march.name : targetName(being, lang);
  const { standing: found, isFree } = standOut(candidates, {
    cell,
    home,
    aimed,
    nameOf,
    kept: near.map(({ x, y, box }) => slid(box, x * cell, y * cell)),
    quiet: [...buttons, ...marked],
  });
  const close = near.map(({ id, x, y, being, march, isBare }): Stander => {
    const at = { label: isBare ? null : "below", isNear: true } as const;
    if (being !== null) return { item: being, guest: null, ...at };
    return { item: null, guest: { id, march, x, y }, ...at };
  });
  const standing = found.map(({ item, label }): Stander =>
    item.being === null
      ? { item: null, guest: item.guest, label }
      : { item: item.being, guest: null, label },
  );
  const tall = new Set(found.map(({ item }) => item.id));
  const small = beings.filter((being) => !tall.has(being.id));
  const kept = new BoxSet([
    ...buttons,
    ...marked,
    ...small.map((being) => inPixels(square(being, DOT_PX), cell)),
    ...found.map(({ item }) => inPixels(square(item, RING_PX + BADGE), cell)),
  ]);
  const places = nearSolid(home, look, near, found);
  return {
    standing: [...close, ...standing],
    small,
    guests,
    isFree: (box) => isFree(box) && !kept.hits(box),
    solid: [...places, ...small.map((being) => square(being, DOT_PX))],
    places,
  };
}

function zoneBand(zone: number, day: number, lang: Lang): PaintedZone {
  const outer = zone === 0 ? oceanRadius() : zoneInner(zone - 1);
  const open = zone === ZONE_COUNT || day >= zoneOpenDay(zone);
  const fact = open
    ? fillText(translate(lang, "label.depth"), { n: formatDepth(depthAt(outer, 0), lang) })
    : fillText(translate(lang, "label.day"), { n: String(zoneOpenDay(zone)) });
  const text = translate(lang, zoneNameKey(zone)) + translate(lang, "cut.listSep");
  return { outer, open, text, fact };
}

export interface SceneLook {
  readonly lang: Lang;
  readonly faint: readonly FarBeing[];
  readonly cell: number;
  readonly tools: ScreenTools;
  readonly line: readonly string[];
}

export function oceanScene(state: PlayerState, crowd: OceanCrowd, look: SceneLook): OceanScene {
  const { lang, faint, cell, tools, line } = look;
  const day = seasonDay(state, state.now);
  const zones = Array.from({ length: ZONE_COUNT + 1 }, (_, zone) => zoneBand(zone, day, lang));
  const waters = weekRichWaters(state);
  const { isFree, solid } = crowd;
  const names = isFree === null ? null : circleNames(zones, cell, isFree);
  const written = new BoxSet(
    (names ?? []).map((name) => nameBox(name, name.x * cell, name.y * cell)),
  );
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
