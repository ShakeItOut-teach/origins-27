import { describe, expect, it } from "vitest";
import { bubbleBelow, bubbleCenter, clickAfterPress, slid } from "./glyphName";

describe("le nom d'une icône, au doigt", () => {
  it("se pose au-dessus du bouton quand il y a la place", () => {
    expect(bubbleCenter(180, 80, 375)).toBe(180);
  });

  it("ne sort jamais de l'écran, à gauche ni à droite", () => {
    expect(bubbleCenter(10, 80, 375)).toBe(48);
    expect(bubbleCenter(370, 80, 375)).toBe(327);
  });

  it("se pose au milieu si elle est plus large que l'écran", () => {
    expect(bubbleCenter(30, 400, 375)).toBe(187.5);
  });

  it("n'apparaît pas quand le doigt glisse pour défiler", () => {
    expect(slid(0, 0, 3, 4)).toBe(false);
    expect(slid(0, 0, 9, 9)).toBe(true);
  });
});

describe("la bulle du nom, près du haut de l'écran", () => {
  it("se pose sous un bouton du haut, au-dessus des autres", () => {
    expect(bubbleBelow(8)).toBe(true);
    expect(bubbleBelow(700)).toBe(false);
  });

  it("ne laisse pas ouvrir le toucher qui suit un appui long, puis rouvre", () => {
    expect(clickAfterPress(true)).toEqual({ blocked: true, held: false });
    expect(clickAfterPress(false)).toEqual({ blocked: false, held: false });
  });
});
