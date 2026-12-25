import { describe, expect, it } from "vitest";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";

const css = readSheet("../ui/ProfileTab.css");

describe("la feuille du Profil", () => {
  it("vide, la phrase du Profil reste lue par le navigateur (ADR 0164)", () => {
    expect(declared(css, ".portrait-note:empty", "visibility")).toBeNull();
    expect(declared(css, ".portrait-note:empty", "display")).toBeNull();
    expect(declared(css, ".portrait-note:empty", "pointer-events")).toBe("none");
    expect(declared(css, ".portrait-note:empty", "background")).toBe("none");
  });

  it("la phrase prend la place libre : les parties et les cases ne s'étirent pas", () => {
    expect(declared(css, ".account-page:has(> .portrait-note)", "grid-template-rows")).toBe(
      "auto auto 1fr",
    );
  });

  it("une partie et une case répondent au survol, seulement à la souris (G-12, G-15)", () => {
    expect(css).toMatch(
      /@media \(hover: hover\) \{\s*\.portrait-part:hover,\s*\.portrait-case:hover \{\s*background: var\(--raised\);/,
    );
  });
});

describe("la feuille des Réglages", () => {
  it("ne prend que les jetons de la charte : taille, encre et filet", () => {
    const settings = readSheet("../ui/SettingsTab.css");
    expect(settings).not.toMatch(/font-size: \d|--ink|dashed/);
    expect(declared(settings, ".menu-entry", "font-size")).toBe("var(--font-size-3)");
    expect(declared(settings, ".menu-install", "border")).toBe("var(--line)");
  });
});
