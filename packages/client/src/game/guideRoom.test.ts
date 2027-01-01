import { describe, expect, it } from "vitest";
import { asideOf } from "./guideRoom";

const room = { top: 92, bottom: 786, left: 0, right: 412 };
const ring = (left: number, top: number) => ({ left, top, right: left + 48, bottom: top + 48 });

describe("la petite cellule du guide, près du bord de la carte", () => {
  it("garde sa place au-dessus tant qu'elle y tient entière", () => {
    expect(asideOf(ring(180, 300), room, false)).toBeNull();
  });

  it("sous la barre du haut, elle passe à gauche, ou à droite contre le bord gauche", () => {
    expect(asideOf(ring(210, 100), room, false)).toBe("left");
    expect(asideOf(ring(24, 100), room, false)).toBe("right");
  });

  it("contre le bord gauche, elle passe à droite même au milieu de la hauteur", () => {
    expect(asideOf(ring(24, 300), room, false)).toBe("right");
  });

  it("sous un nom posé au-dessus, c'est le bas qui compte", () => {
    expect(asideOf(ring(210, 100), room, true)).toBeNull();
    expect(asideOf(ring(210, 730), room, true)).toBe("left");
  });
});
