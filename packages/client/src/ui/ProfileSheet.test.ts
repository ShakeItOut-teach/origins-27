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

  it("avec le nom au-dessus, la phrase prend toujours la place libre : les cases ne s'étirent pas", () => {
    expect(
      declared(
        readSheet("../ui/NameHead.css"),
        ".account-page:has(> .name-head ~ .portrait-note)",
        "grid-template-rows",
      ),
    ).toBe("auto auto auto 1fr");
  });

  it("une partie et une case répondent au survol, seulement à la souris (G-12, G-15)", () => {
    expect(css).toMatch(
      /@media \(hover: hover\) \{\s*\.portrait-part:hover,\s*\.portrait-case:hover \{\s*background: var\(--raised\);/,
    );
  });
});

describe("les feuilles du menu, de l'installation, des règles, de la suppression et du retour", () => {
  it("elles ne prennent que les jetons de la charte : taille, encre et filet", () => {
    const sheet = (name: string): string => readSheet(`../ui/${name}.css`);
    const menu = sheet("SettingsMenu");
    const install = sheet("InstallEntry");
    const others = ["LegalPanel", "DeletePanel", "BackLink"].map(sheet).join("");
    expect(menu + install + others).not.toMatch(/font-size: \d|--ink|dashed/);
    expect(declared(menu, ".menu-entry", "font-size")).toBe("var(--font-size-3)");
    expect(declared(install, ".install-entry", "border")).toBe("var(--line)");
  });
});
