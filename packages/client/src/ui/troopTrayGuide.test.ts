import { describe, expect, it } from "vitest";
import { GUIDE_STEPS } from "../game/guideSteps";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";

const css = readSheet("../ui/Guide.css");
const ROLES = ["defense", "carry", "attack"];
const steps = ROLES.map((id) => `[data-step="${id}"]`).join(", ");
const shown = `:has( .guide:is(${steps}) ) .troop-tray`;
const LOCKED = ":not(:has(.guide-leave))";
const hides = (root: string) => declared(css, `${root}${shown}`, "visibility");

describe("le plateau « Naître » pendant la présentation des rôles (ADR 0288)", () => {
  it("se cache sans rien décaler, et seulement pendant ces trois étapes", () => {
    expect(hides(`:root${LOCKED}`)).toBe("hidden");
    expect(GUIDE_STEPS.map(({ id }) => id)).toEqual(expect.arrayContaining(ROLES));
  });

  it("le plateau revient quand le verrou du guide s'ouvre (ADR 0279)", () => {
    expect(hides(":root")).toBeNull();
    expect(hides(`:root${LOCKED}`)).toBe("hidden");
  });

  it("la file garde 40 px sous elle, des rôles à la naissance, verrou fermé ou ouvert (ADR 0196, 0288)", () => {
    const held = [...ROLES, "train"].map((id) => `[data-step="${id}"]`).join(", ");
    const room = `:root:has( .guide-leave, .guide:is(${held}) ) .births`;
    expect(declared(css, room, "margin-bottom")).toBe("40px");
  });
});
