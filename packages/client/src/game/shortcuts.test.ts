import { describe, expect, it } from "vitest";
import { firstEnabled, shortcutGesture, shortcutOf } from "./shortcuts";
import type { KeyFacts } from "./shortcuts";

const plain: KeyFacts = {
  key: "1",
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  tag: "BODY",
  editable: false,
  dialogOpen: false,
  inDialog: false,
};
const sheet: KeyFacts = { ...plain, key: "Enter", dialogOpen: true };

describe("les raccourcis clavier (QV-03)", () => {
  it("1 à 5 ouvrent les cinq onglets, dans l'ordre (ADR 0134)", () => {
    expect(shortcutOf(plain)).toEqual({ kind: "tab", index: 0 });
    expect(shortcutOf({ ...plain, key: "5" })).toEqual({ kind: "tab", index: 4 });
    expect(shortcutOf({ ...plain, key: "6" })).toBeNull();
    expect(shortcutOf({ ...plain, key: "0" })).toBeNull();
  });

  it("une fiche ouverte garde la main : pas de changement d'onglet derrière elle", () => {
    expect(shortcutOf({ ...plain, dialogOpen: true })).toBeNull();
  });

  it("Entrée ne fait rien sans fiche ouverte", () => {
    expect(shortcutOf({ ...plain, key: "Enter" })).toBeNull();
  });

  it("Entrée touche le bouton principal, sauf sur un bouton ou un lien de la fiche qui a le focus", () => {
    expect(shortcutOf(sheet)).toEqual({ kind: "enter" });
    expect(shortcutOf({ ...sheet, tag: "DIV", inDialog: true })).toEqual({ kind: "enter" });
    expect(shortcutOf({ ...sheet, tag: "BUTTON", inDialog: true })).toBeNull();
    expect(shortcutOf({ ...sheet, tag: "A", inDialog: true })).toBeNull();
  });

  it("le bouton resté en focus derrière la fiche (celui qui l'a ouverte) ne garde pas Entrée", () => {
    expect(shortcutOf({ ...sheet, tag: "BUTTON" })).toEqual({ kind: "enter" });
  });

  it("rien pendant qu'on écrit, ni avec Ctrl, Alt ou Cmd", () => {
    expect(shortcutOf({ ...plain, tag: "INPUT" })).toBeNull();
    expect(shortcutOf({ ...sheet, tag: "TEXTAREA", inDialog: true })).toBeNull();
    expect(shortcutOf({ ...plain, editable: true })).toBeNull();
    expect(shortcutOf({ ...plain, ctrlKey: true })).toBeNull();
    expect(shortcutOf({ ...plain, metaKey: true })).toBeNull();
    expect(shortcutOf({ ...plain, altKey: true })).toBeNull();
  });

  it("un bouton principal éteint ne se touche pas", () => {
    const off = { id: "a", disabled: true };
    const on = { id: "b", disabled: false };
    expect(firstEnabled([off, on])).toBe(on);
    expect(firstEnabled([off])).toBeNull();
    expect(firstEnabled([])).toBeNull();
  });

  it("chaque raccourci suivi d'effet est compté (C-17)", () => {
    expect(shortcutGesture({ kind: "tab", index: 2 })).toBe("keyTab");
    expect(shortcutGesture({ kind: "enter" })).toBe("keyGo");
  });
});
