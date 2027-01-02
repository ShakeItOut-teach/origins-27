import { describe, expect, it } from "vitest";
import { readSheet } from "../game/tokenSheet.fixture";

const css = readSheet("../ui/TroopTray.css");

describe("le plateau « Naître » pendant la présentation des rôles (ADR 0288)", () => {
  it("se cache sans rien décaler, et seulement pendant ces trois étapes", () => {
    const rule = /:root:has\(\s*\[data-guide\]([^{]*)\{([^}]*)\}/.exec(css);
    const steps = [...(rule?.[1] ?? "").matchAll(/data-step="([a-z-]+)"/g)].map(([, step]) => step);
    expect(steps.sort()).toEqual(["attack", "carry", "defense"]);
    expect(rule?.[2]?.trim()).toBe("visibility: hidden;");
  });
});
