import { createRng } from "@o27/core";
import { RETIRED_ORGANELLES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { RING_ORDER } from "../cell/slots";
import { fieldOf, settleLayout, toPoint } from "./slideLayout";
import type { Point, Shown } from "./slideLayout";
import {
  MARK_PX,
  badgeBox,
  fromBox,
  finishSize,
  fromDisc,
  levelBox,
  seatTimer,
  timerChars,
  timerSize,
} from "./slideMarks";
import type { Box } from "./mapBoxes";
import type { Carrier } from "./slideMarks";
import type { Layout, Movable } from "./slidePlace";
import { badgeText } from "./tabs";
import type { Waiting } from "./tabs";

type Works = Movable | "nucleus";
type Size = readonly [number, number];

const BODY = 1.26;
const EDGE = 8;
const LONGEST = timerChars("12 min");
const SCREENS: readonly (readonly [string, Size])[] = [
  ["320 × 568", [304, 283]],
  ["375 × 667", [359, 370]],
  ["375 × 812", [359, 515]],
  ["412 × 900", [396, 603]],
  ["1280 × 800", [664, 567]],
  ["1920 × 1080", [768, 768]],
];
const PLATES: readonly (readonly [number, Size])[] = [
  ...[40, 47, 55, 60, 70, 82].map((unit) => [unit, [6 * unit, 6 * unit]] as const),
  [47, [7 * 47, 6 * 47]],
  [55, [6 * 55, 7.5 * 55]],
];

function carriersOf(shown: Shown, [wide, tall]: Size, waiting: readonly Movable[]): Carrier[] {
  const field = fieldOf(wide, tall);
  return [
    {
      id: "nucleus",
      at: { x: wide / 2, y: tall / 2 },
      r: BODY * field.unit,
      level: 0,
      badge: null,
    },
    ...(Object.keys(shown) as Movable[]).map((id) => {
      const at = toPoint(shown[id], field);
      return {
        id,
        at: { x: at.x * field.unit, y: at.y * field.unit },
        r: field.unit / 2,
        level: 12,
        badge: waiting.includes(id) ? "" : null,
      };
    }),
  ];
}

const TIMER = timerSize(LONGEST);
const FINISH = finishSize(LONGEST, "Finish");

function boxOf(
  carriers: readonly Carrier[],
  building: Works,
  [width, height]: Size,
  size = TIMER,
): Box {
  const seat = seatTimer(carriers, building, size, { width, height });
  const at = carriers.find((one) => one.id === building)?.at;
  if (seat === null || at === undefined) throw new Error(`${building} : pas de minuteur`);
  return { ...size, x: at.x + seat.x, y: at.y + seat.y };
}

const outside = (box: Box, [wide, tall]: Size): boolean =>
  box.x - box.width / 2 < -EDGE ||
  box.y - box.height / 2 < -EDGE ||
  box.x + box.width / 2 > wide + EDGE ||
  box.y + box.height / 2 > tall + EDGE;

function covered(
  carriers: readonly Carrier[],
  building: Works,
  size: Size,
  label = TIMER,
): string[] {
  const box = boxOf(carriers, building, size, label);
  const wrong = outside(box, size) ? ["le bord de l'eau"] : [];
  for (const other of carriers) {
    if (other.badge !== null && fromBox(box, badgeBox(other)) < 0)
      wrong.push(`le point de ${other.id}`);
    if (other.id === building) continue;
    if (other.level > 0 && fromBox(box, levelBox(other)) < 0)
      wrong.push(`le niveau de ${other.id}`);
    const r = other.id === "nucleus" ? MARK_PX.core : other.r;
    if (fromDisc(box, { ...other.at, r }) < 1) wrong.push(other.id);
  }
  return wrong;
}

const settle = (saved: Layout, [wide, tall]: Size): Shown =>
  settleLayout(RING_ORDER, saved, fieldOf(wide, tall), [{ x: 0, y: 0, r: 1.45 }]);

const anywhere = (rng: { next: () => number }): Layout =>
  Object.fromEntries(RING_ORDER.map((id) => [id, { x: rng.next(), y: rng.next() }]));

describe("le minuteur du chantier se pose selon la place réelle (ADR 0179, 0182, F-10)", () => {
  it.each(SCREENS)(
    "disposition d'origine, eau d'un écran de %s, tout chantier : il ne couvre rien",
    (_, size) => {
      const carriers = carriersOf(settle({}, size), size, ["symbiosome", "vacuole"]);
      for (const building of ["nucleus", ...RING_ORDER] as const)
        expect(covered(carriers, building, size), building).toEqual([]);
    },
  );

  it.each(PLATES)(
    "disposition d'origine, organites de %s px, plaque de %s, tout chantier : il ne couvre rien",
    (_, size) => {
      const carriers = carriersOf(settle({}, size), size, ["symbiosome", "vacuole"]);
      for (const building of ["nucleus", ...RING_ORDER] as const)
        expect(covered(carriers, building, size), building).toEqual([]);
    },
  );

  it.each(SCREENS)(
    "« Finir », 44 px au doigt, disposition d'origine, eau d'un écran de %s : il ne couvre rien (ADR 0290)",
    (_, size) => {
      const waiting = ["symbiosome", "vacuole"] as const;
      const shown = settle({}, size);
      const open = Object.fromEntries(
        Object.entries(shown).filter(([id]) => !RETIRED_ORGANELLES.some((one) => one === id)),
      ) as Shown;
      const carriers = carriersOf(open, size, waiting);
      expect(FINISH.height).toBeGreaterThanOrEqual(44);
      for (const { id } of carriers) {
        expect(covered(carriers, id, size, FINISH), id).toEqual([]);
        const box = boxOf(carriers, id, size, FINISH);
        const own = carriers.find((one) => one.id === id);
        if (own !== undefined && id !== "nucleus")
          expect(fromDisc(box, { ...own.at, r: own.r }), id).toBeGreaterThanOrEqual(0);
      }
    },
  );

  it("le niveau de l'organite en chantier ne compte pas : même place au niveau 12 et au niveau 0", () => {
    const size: Size = [304, 283];
    const carriers = carriersOf(settle({}, size), size, []);
    for (const building of RING_ORDER) {
      const bare = carriers.map((one) => (one.id === building ? { ...one, level: 0 } : one));
      expect(boxOf(carriers, building, size), building).toEqual(boxOf(bare, building, size));
    }
  });

  it.each(SCREENS)(
    "quatorze organites posés au hasard, sur %s : presque toujours libre",
    (_, size) => {
      const rng = createRng(11);
      const rounds = 200;
      let crowded = 0;
      for (let round = 0; round < rounds; round++) {
        const carriers = carriersOf(settle(anywhere(rng), size), size, ["symbiosome"]);
        const building = rng.next() < 0.3 ? "nucleus" : RING_ORDER[rng.int(RING_ORDER.length)];
        if (covered(carriers, building ?? "cilia", size).length > 0) crowded += 1;
      }
      expect(crowded / rounds).toBeLessThanOrEqual(size[0] < 320 ? 0.04 : 0.01);
    },
  );

  it("même coincé, dans une eau minuscule ou longue, il ne sort pas de l'eau", () => {
    const rng = createRng(12);
    for (const size of [
      [120, 120],
      [186, 186],
      [360, 560],
      [768, 400],
    ] as const)
      for (let round = 0; round < 60; round++) {
        const box = boxOf(carriersOf(settle(anywhere(rng), size), size, []), "wall", size);
        expect(outside(box, size), size.join(" × ")).toBe(false);
      }
  });

  it("avec de l'eau autour, il se pose juste dessous, centré", () => {
    const alone: Carrier = { id: "cilia", at: { x: 80, y: 80 }, r: 24, level: 0, badge: null };
    const seat = seatTimer([alone], "cilia", TIMER, { width: 400, height: 400 });
    expect(seat).toEqual<Point>({ x: 0, y: 24 + 2 + MARK_PX.timer / 2 });
  });

  it("la pastille d'attente s'élargit avec son nombre, une récompense reste un point, bord droit fixe", () => {
    const of = (count: number, tone: Waiting["tone"]): Box =>
      badgeBox({
        id: "vacuole",
        at: { x: 80, y: 80 },
        r: 24,
        level: 0,
        badge: badgeText({ count, tone }),
      });
    const twelve = of(12, "alert");
    expect(twelve.width).toBeCloseTo(22.4);
    expect(of(9, "alert").width).toBe(18);
    expect(of(12, "reward").width).toBe(18);
    expect(of(400, "alert").width).toBeCloseTo(22.4);
    for (const box of [twelve, of(9, "alert"), of(12, "reward")])
      expect(box.x + box.width / 2).toBeCloseTo(104);
  });

  it("l'organite n'est pas là : pas de minuteur", () => {
    expect(seatTimer([], "cilia", TIMER, { width: 400, height: 400 })).toBeNull();
  });

  it("de « 12 min » à « 45 s », il garde sa taille : rien ne bouge", () => {
    expect(timerChars("45 s")).toBe(timerChars("12 min"));
    expect(timerChars("12 h 30 min")).toBeGreaterThan(timerChars("12 min"));
  });
});
