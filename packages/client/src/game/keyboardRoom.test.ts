import { describe, expect, it, vi } from "vitest";
import { keepKeyboard, keyboardRoom } from "./keyboardRoom";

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

describe("un appui sur un bouton de la barre", () => {
  const press = (active: string | null): number => {
    const preventDefault = vi.fn();
    const activeElement = active === null ? null : { tagName: active };
    keepKeyboard({ preventDefault, currentTarget: { ownerDocument: { activeElement } } });
    return preventDefault.mock.calls.length;
  };

  it("champ actif, le clavier reste ouvert", () => {
    expect(press("INPUT")).toBe(1);
  });

  it("sans champ actif, l'appui laisse le bouton prendre le focus", () => {
    expect(press("BUTTON")).toBe(0);
    expect(press(null)).toBe(0);
  });
});
