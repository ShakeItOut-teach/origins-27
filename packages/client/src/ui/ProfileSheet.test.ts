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
});
