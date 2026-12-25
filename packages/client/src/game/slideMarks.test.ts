import { createRng } from "@o27/core";
import { describe, expect, it } from "vitest";
import { RING_ORDER } from "../cell/slots";
import { SLIDE_SIZE, fieldOf, settleLayout, toPoint } from "./slideLayout";
import type { Shown } from "./slideLayout";
import {
  MARK_PX,
  badgeBox,
  fromBox,
  fromDisc,
  levelBox,
  nameSize,
  pillSizes,
  seatMarks,
} from "./slideMarks";
import type { Box } from "./mapBoxes";
import type { Carrier } from "./slideMarks";
import type { Layout, Movable } from "./slidePlace";
import { badgeText } from "./tabs";
import type { Waiting } from "./tabs";
import { translate } from "./text";

const BODY = 1.26;
const EDGE = 8;

interface Busy {
  readonly building?: Movable | "nucleus";
  readonly queued?: readonly (Movable | "nucleus")[];
  readonly waiting?: readonly Movable[];
  readonly aimed?: Movable;
}

function carriersOf(shown: Shown, wide: number, tall: number, busy: Busy): Carrier[] {
  const field = fieldOf(wide, tall);
  const one = (id: Movable | "nucleus"): Omit<Carrier, "at" | "r"> => ({
    id,
    left: busy.building === id ? "12 min" : null,
    queued: busy.queued?.filter((other) => other === id).length ?? 0,
    level: 12,
    badge: busy.waiting?.some((other) => other === id) === true ? "" : null,
    name: busy.aimed === id ? translate("fr", `organelle.${id}.name`) : null,
  });
  return [
    { ...one("nucleus"), at: { x: wide / 2, y: tall / 2 }, r: BODY * field.unit },
    ...(Object.keys(shown) as Movable[]).map((id) => {
      const at = toPoint(shown[id], field);
      return {
        ...one(id),
        at: { x: at.x * field.unit, y: at.y * field.unit },
        r: field.unit / 2,
      };
    }),
  ];
}

function touching(carriers: readonly Carrier[], wide: number, tall: number): string[] {
  const seats = seatMarks(carriers, wide, tall);
  const boxes: { readonly of: Carrier; readonly what: string; readonly box: Box }[] = [];
  for (const of of carriers) {
    const { pill, name } = seats.get(of.id) ?? { pill: null, name: null };
    const sizes = pillSizes(of.left, of.queued);
    const size = sizes[pill?.tall === true ? 1 : 0] ?? { width: 0, height: 0 };
    if (pill !== null)
      boxes.push({
        of,
        what: "pastille",
        box: { ...size, x: of.at.x + pill.x, y: of.at.y + pill.y },
      });
    if (name !== null && of.name !== null)
      boxes.push({
        of,
        what: "nom",
        box: { ...nameSize(of.name), x: of.at.x + name.x, y: of.at.y + name.y },
      });
  }
  const wrong: string[] = [];
  boxes.forEach(({ of, what, box }, rank) => {
    const me = `${what} de ${of.id}`;
    if (
      box.x - box.width / 2 < -EDGE ||
      box.y - box.height / 2 < -EDGE ||
      box.x + box.width / 2 > wide + EDGE ||
      box.y + box.height / 2 > tall + EDGE
    )
      wrong.push(`${me} hors de la plaque`);
    for (const other of carriers) {
      if (other === of) continue;
      if (fromDisc(box, { ...other.at, r: other.id === "nucleus" ? 24 : other.r }) < 1)
        wrong.push(`${me} sur ${other.id}`);
      if (other.badge !== null && fromBox(box, badgeBox(other)) < 0)
        wrong.push(`${me} sur le point de ${other.id}`);
    }
    if (of.id !== "nucleus" && of.left === null && fromBox(box, levelBox(of)) < 0)
      wrong.push(`${me} sur son niveau`);
    if (of.badge !== null && fromBox(box, badgeBox(of)) < 0) wrong.push(`${me} sur son point`);
    for (const next of boxes.slice(rank + 1))
      if (fromBox(box, next.box) < 1) wrong.push(`${me} sur ${next.what} de ${next.of.id}`);
  });
  return wrong;
}

const settle = (saved: Layout, wide: number, tall: number, count: number = RING_ORDER.length) =>
  settleLayout(RING_ORDER.slice(0, count), saved, fieldOf(wide, tall), [{ x: 0, y: 0, r: 1.45 }]);

const everyWork = (side: number, aims: readonly (Movable | undefined)[]): Set<string> => {
  const shown = settle({}, side, side);
  const wrong = new Set<string>();
  for (const building of ["nucleus", ...RING_ORDER] as const)
    for (const other of RING_ORDER)
      for (const aimed of aims) {
        const busy: Busy = {
          building,
          queued: [building, other, "vacuole"],
          waiting: ["symbiosome", "vacuole"],
          ...(aimed === undefined ? {} : { aimed }),
        };
        for (const one of touching(carriersOf(shown, side, side, busy), side, side))
          wrong.add(`${building} puis ${other} : ${one}`);
      }
  return wrong;
};

describe("les pastilles se posent selon la place réelle (ADR 0182, F-10)", () => {
  it.each([40, 47, 55, 82])(
    "disposition d'origine, organite de %i px, tout chantier, toute file, tout organite visé : rien ne se touche",
    (unit) => {
      expect([...everyWork(unit * SLIDE_SIZE, [undefined, "cilia", "nursery"])]).toEqual([]);
    },
  );

  it("disposition d'origine, organite de 31 px (375 × 667) : un seul chantier sur 182 en gêne un autre", () => {
    expect(everyWork(31 * SLIDE_SIZE, [undefined]).size).toBeLessThanOrEqual(1);
  });

  it.each([
    [47, 0.03],
    [55, 0.02],
    [82, 0.01],
  ])("treize organites posés au hasard, de %i px : presque toujours libres", (unit, most) => {
    const rng = createRng(11);
    const side = unit * SLIDE_SIZE;
    const rounds = 200;
    let crowded = 0;
    for (let round = 0; round < rounds; round++) {
      const saved = Object.fromEntries(
        RING_ORDER.map((id) => [id, { x: rng.next(), y: rng.next() }]),
      ) as Layout;
      const pick = (): Movable => RING_ORDER[rng.int(RING_ORDER.length)] ?? "cilia";
      const building = rng.next() < 0.3 ? "nucleus" : pick();
      const busy: Busy = { building, queued: [building, pick(), pick()], waiting: ["symbiosome"] };
      if (touching(carriersOf(settle(saved, side, side), side, side, busy), side, side).length > 0)
        crowded += 1;
    }
    expect(crowded / rounds).toBeLessThanOrEqual(most);
  });

  it("même coincée, au plus petit écran ou sur une plaque longue, aucune ne sort de la plaque", () => {
    const rng = createRng(12);
    for (const [wide, tall] of [
      [120, 120],
      [186, 186],
      [360, 560],
      [900, 400],
    ] as const)
      for (let round = 0; round < 60; round++) {
        const saved = Object.fromEntries(
          RING_ORDER.map((id) => [id, { x: rng.next(), y: rng.next() }]),
        ) as Layout;
        const busy: Busy = {
          building: "wall",
          queued: ["wall", "golgi", "cilia"],
          aimed: "nursery",
        };
        const wrong = touching(
          carriersOf(settle(saved, wide, tall), wide, tall, busy),
          wide,
          tall,
        ).filter((one) => one.endsWith("hors de la plaque"));
        expect(wrong, `${String(wide)} × ${String(tall)}`).toEqual([]);
      }
  });

  it("la pastille d'attente s'élargit avec son nombre, une récompense reste un point, bord droit fixe", () => {
    const of = (count: number, tone: Waiting["tone"]): Box =>
      badgeBox({
        id: "vacuole",
        at: { x: 80, y: 80 },
        r: 24,
        left: null,
        queued: 0,
        level: 3,
        badge: badgeText({ count, tone }),
        name: null,
      });
    const twelve = of(12, "alert");
    expect(twelve.width).toBeCloseTo(22.4);
    expect(of(9, "alert").width).toBe(18);
    expect(of(12, "reward").width).toBe(18);
    expect(of(400, "alert").width).toBeCloseTo(22.4);
    for (const box of [twelve, of(9, "alert"), of(12, "reward")])
      expect(box.x + box.width / 2).toBeCloseTo(104);
  });

  it("rien à montrer : aucune pastille", () => {
    const side = 300;
    const seats = seatMarks(carriersOf(settle({}, side, side), side, side, {}), side, side);
    for (const { pill, name } of seats.values()) expect([pill, name]).toEqual([null, null]);
  });

  it("avec de l'eau autour : le minuteur juste dessous, la file juste dessus, centrés", () => {
    const alone = (busy: Partial<Carrier>): Carrier => ({
      id: "cilia",
      at: { x: 80, y: 80 },
      r: 24,
      left: null,
      queued: 0,
      level: 3,
      badge: null,
      name: null,
      ...busy,
    });
    const timer = seatMarks([alone({ left: "5 min" })], 400, 400).get("cilia")?.pill;
    expect(timer).toEqual({ x: 0, y: 24 + 2 + MARK_PX.timer / 2, tall: false });
    const file = seatMarks([alone({ queued: 2 })], 400, 400).get("cilia")?.pill;
    expect(file).toEqual({ x: 0, y: -(24 + 2 + MARK_PX.queue / 2), tall: false });
  });

  it("le minuteur qui passe de « 12 min » à « 45 s » ne change pas de taille : rien ne bouge", () => {
    expect(pillSizes("45 s", 1)).toEqual(pillSizes("12 min", 1));
  });
});
