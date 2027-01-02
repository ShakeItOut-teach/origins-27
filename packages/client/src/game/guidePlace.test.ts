import { describe, expect, it } from "vitest";
import { WEIGHT, bodyAt, costOf, placeGuide } from "./guidePlace";
import type { Block, Place } from "./guidePlace";
import type { Span } from "./tutorialReveal";

const box = (left: number, top: number, width: number, height: number): Span => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});
const part = (span: Span): Block => ({ box: span, weight: WEIGHT.part });

const PHONE = box(0, 0, 412, 830);
const MAP_TAB = box(137, 752, 137, 66);
const ABOVE_TAB: Place = { x: 212, y: 724, turn: -110 };
const NEXT_STEP = box(178, 684, 56, 56);

const FRAME_PX = 7;

const gap = (place: Place, target: Span): number =>
  Math.min(
    ...bodyAt(place).map(
      ({ x, y, r }) =>
        Math.hypot(
          x - Math.min(Math.max(x, target.left), target.right),
          y - Math.min(Math.max(y, target.top), target.bottom),
        ) - r,
    ),
  );

describe("la petite cellule touche sa cible et ne couvre rien d'autre (ADR 0283)", () => {
  it("garde la place de sa feuille tant que rien n'est dessous", () => {
    const ground = { target: MAP_TAB, blocks: [], room: PHONE };
    expect(placeGuide(ABOVE_TAB, ground)).toBe(ABOVE_TAB);
  });

  it("le bouton du prochain chantier au-dessus de l'onglet « Carte » : elle se pose ailleurs", () => {
    const blocks = [
      part(NEXT_STEP),
      part(box(0, 752, 137, 66)),
      part(box(274, 752, 138, 66)),
      { box: box(188, 792, 36, 16), weight: WEIGHT.own },
    ];
    expect(costOf(ABOVE_TAB, { target: MAP_TAB, blocks, room: PHONE })).toBeGreaterThan(
      WEIGHT.part,
    );
    const place = placeGuide(ABOVE_TAB, { target: MAP_TAB, blocks, room: PHONE });
    expect(costOf(place, { target: MAP_TAB, blocks, room: PHONE })).toBeLessThan(WEIGHT.text);
    expect(gap(place, MAP_TAB)).toBeLessThanOrEqual(0);
  });

  it("sous 360 px, plus petite, elle tient dans l'onglet sans toucher son nom (ADR 0289)", () => {
    const target = box(1, 581, 105, 54);
    const room = box(0, 0, 320, 640);
    const blocks = [
      part(box(0, 480, 320, 95)),
      part(box(107, 581, 106, 54)),
      { box: box(29, 609, 48, 28), weight: WEIGHT.own },
      { box: box(40, 588, 26, 26), weight: WEIGHT.own },
      { box: box(54, 578, 24, 24), weight: WEIGHT.own },
    ];
    const rest: Place = { x: 60, y: 553, turn: -110 };
    const ground = { target, blocks, room, size: 40 };
    const place = placeGuide(rest, ground);
    expect(costOf(place, ground)).toBeLessThan(WEIGHT.text);
    const [small = [], tall = []] = [40, 52].map((size) => bodyAt(place, size).map(({ r }) => r));
    expect(small.map((r) => r * 1.3)).toEqual(tall.map((r) => expect.closeTo(r) as number));
  });

  it.each([
    ["en haut à gauche", box(12, 100, 60, 60)],
    ["en haut à droite", box(340, 100, 60, 60)],
    ["au milieu", box(176, 400, 60, 60)],
    ["contre le bas", box(176, 764, 60, 60)],
  ])("une case entourée de voisines, %s : dans l'écran, sans toucher une voisine", (_, target) => {
    const blocks = [-1, 1].flatMap((side) => [
      part(box(target.left + side * 84, target.top, 60, 60)),
      part(box(target.left, target.top + side * 84, 60, 60)),
    ]);
    const under = { x: target.left + 40, y: target.top + 78, turn: 0 };
    const place = placeGuide(under, { target, blocks, room: PHONE });
    expect(costOf(place, { target, blocks, room: PHONE })).toBeLessThan(WEIGHT.own);
    expect(gap(place, target)).toBeLessThanOrEqual(0);
  });

  it("sur un large bouton, elle tient dedans, entre le libellé et le chiffre", () => {
    const target = box(20, 600, 372, 50);
    const gauge = part(box(20, 582, 372, 12));
    const label = { box: box(150, 616, 60, 18), weight: WEIGHT.own };
    const ground = { target, blocks: [gauge, label, part(box(216, 616, 24, 18))], room: PHONE };
    const place = placeGuide({ x: 380, y: 588, turn: -70 }, ground);
    expect(costOf(place, ground)).toBe(0);
  });

  it("un mot qui remplit presque le bouton reste lisible : elle se pose à cheval sur le bord", () => {
    const target = box(22, 602, 190, 50);
    const word = { box: box(50, 610, 134, 34), weight: WEIGHT.own };
    const blocks = [word, part(box(218, 602, 186, 50)), part(box(121, 554, 187, 36))];
    const ground = { target, blocks, room: box(0, 0, 412, 680) };
    const place = placeGuide({ x: 212, y: 629, turn: 15 }, ground);
    expect(costOf(place, ground)).toBeLessThan(WEIGHT.text);
    expect(gap(place, target)).toBeLessThanOrEqual(0);
  });

  it("une place déjà perdante n'est plus comparée aux blocs restants", () => {
    let looked = 0;
    const under = box(0, 0, 412, 830);
    const blocks = Array.from({ length: 5 }, () => ({
      weight: WEIGHT.part,
      get box() {
        looked += 1;
        return under;
      },
    }));
    const ground = { target: MAP_TAB, blocks, room: PHONE };
    expect(costOf(ABOVE_TAB, ground)).toBeGreaterThanOrEqual(5 * WEIGHT.part);
    expect(looked).toBe(5);
    looked = 0;
    expect(costOf(ABOVE_TAB, ground, WEIGHT.part)).toBeGreaterThanOrEqual(WEIGHT.part);
    expect(looked).toBe(1);
  });

  it("un organite rond avec un voisin dessous : elle touche le rond, pas le coin de son rectangle", () => {
    const below = box(228, 410, 96, 96);
    const target = box(228, 300, 96, 96);
    const picture = { box: box(227, 299, 98, 98), weight: WEIGHT.own };
    const ground = { target, blocks: [picture, part(below)], room: PHONE, round: true };
    const place = placeGuide({ x: 290, y: 410, turn: 0 }, ground);
    expect(costOf(place, ground)).toBeLessThan(WEIGHT.text);
    const fromRound = bodyAt(place).map(({ x, y, r }) => Math.hypot(x - 276, y - 348) - 48 - r);
    expect(Math.min(...fromRound)).toBeLessThanOrEqual(FRAME_PX);
    expect(gap(place, below)).toBeGreaterThan(Math.min(...fromRound));
  });

  it("sans aucune place libre, elle couvre le moins possible et reste dans l'écran", () => {
    const target = box(180, 400, 44, 44);
    const blocks = [part(box(0, 0, 412, 398)), part(box(0, 446, 412, 384))];
    const under = { x: 220, y: 462, turn: 0 };
    const place = placeGuide(under, { target, blocks, room: PHONE });
    expect(costOf(place, { target, blocks, room: PHONE })).toBeLessThan(
      costOf(under, { target, blocks, room: PHONE }),
    );
    expect(gap(place, target)).toBeLessThanOrEqual(0);
  });
});
