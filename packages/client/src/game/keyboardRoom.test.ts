import { describe, expect, it } from "vitest";
import { keyboardRoom } from "./keyboardRoom";

describe("la place que prend le clavier du téléphone", () => {
  it("la barre monte de ce que le clavier couvre", () => {
    expect(keyboardRoom({ page: 667, height: 377, top: 0, scale: 1 })).toBe(290);
  });

  it("si le navigateur a déjà fait glisser la page, on ne compte que le reste", () => {
    expect(keyboardRoom({ page: 667, height: 377, top: 200, scale: 1 })).toBe(90);
    expect(keyboardRoom({ page: 667, height: 377, top: 290, scale: 1 })).toBe(0);
  });

  it("sans clavier, avec la seule barre du navigateur, ou page grossie aux doigts : rien ne bouge", () => {
    expect(keyboardRoom({ page: 667, height: 667, top: 0, scale: 1 })).toBe(0);
    expect(keyboardRoom({ page: 667, height: 611, top: 0, scale: 1 })).toBe(0);
    expect(keyboardRoom({ page: 667, height: 333, top: 0, scale: 2 })).toBe(0);
  });
});
