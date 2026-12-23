import { ZONE_COUNT, playerCell, seasonDay, sortieTarget, zoneOpenDay } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { BALANCE, zoneNameKey } from "@o27/data";
import type { OceanScene } from "./oceanPaint";
import type { CutShow } from "./cutTargets";
import { predatorKeys } from "./cutTargets";
import { axisLabel } from "./coords";
import type { Being, FarBeing } from "./mapBeings";
import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { standOut } from "./mapLabels";
import type { LabelSide } from "./mapLabels";
import { circleNames, waterNames } from "./oceanNames";
import { oceanGuests } from "./mapTrips";
import type { Guest } from "./mapTrips";
import { weekRichWaters } from "./move";
import { fillText, formatDepth, translate } from "./text";
import type { Lang } from "./text";

export function beingName(being: Being, lang: Lang): string {
  switch (being.kind) {
    case "rival":
      return being.rival.name;
    case "deposit":
      return translate(lang, `deposit.${being.deposit.kind}.name`);
    case "predator":
      return translate(lang, predatorKeys(being.predator.level).name);
  }
}

export type Stander =
  | { readonly item: Being; readonly guest: null; readonly label: LabelSide | null }
  | { readonly item: null; readonly guest: Guest; readonly label: LabelSide | null };

export interface OceanCrowd {
  readonly standing: readonly Stander[];
  readonly small: readonly Being[];
  readonly guests: readonly Guest[];
  readonly isFree: ((box: Box) => boolean) | null;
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
}

const MARK_BOX = { width: 110, height: 78 } as const;
const MARK_DOWN = 13;

function clearOf(marks: readonly OceanCell[], cell: number): (box: Box) => boolean {
  const boxes = marks.map(({ x, y }) => ({ x: x * cell, y: y * cell + MARK_DOWN, ...MARK_BOX }));
  return (box) => !boxes.some((mark) => overlaps(box, mark));
}

export function oceanCrowd(state: PlayerState, look: OceanLook): OceanCrowd {
  const { show, lang, beings, cell, touchable } = look;
  const guests = oceanGuests(state, show, lang, new Set(beings.map((being) => being.id)), cell);
  if (!touchable) return { standing: [], small: beings, guests, isFree: null };
  const aimed = new Set(state.sorties.map(sortieTarget));
  const candidates: Candidate[] = [
    ...guests.map((guest) => ({ id: guest.id, x: guest.x, y: guest.y, being: null, guest })),
    ...beings.map((being) => ({ id: being.id, x: being.x, y: being.y, being, guest: null })),
  ];
  const { standing: found, isFree } = standOut(
    candidates,
    cell,
    playerCell(state),
    aimed,
    ({ being, guest }) => (being === null ? (guest?.march.name ?? "") : beingName(being, lang)),
  );
  const standing = found.flatMap(({ item, label }): Stander[] => {
    if (item.being !== null) return [{ item: item.being, guest: null, label }];
    return item.guest === null ? [] : [{ item: null, guest: item.guest, label }];
  });
  const isClear = clearOf(look.marks, cell);
  const tall = new Set(found.map(({ item }) => item.id));
  return {
    standing,
    small: beings.filter((being) => !tall.has(being.id)),
    guests,
    isFree: (box) => isFree(box) && isClear(box),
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

export function oceanScene(
  state: PlayerState,
  lang: Lang,
  crowd: OceanCrowd,
  faint: readonly FarBeing[],
  cell: number,
): OceanScene {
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
  const { isFree } = crowd;
  return {
    zones,
    names: isFree === null ? null : circleNames(zones, cell, isFree),
    waterNames:
      isFree === null ? [] : waterNames(waters, translate(lang, "label.richWaters"), cell, isFree),
    dots: crowd.small,
    faint,
    waters,
    column: (value) => axisLabel(lang, "x", value),
    row: (value) => axisLabel(lang, "y", value),
  };
}
