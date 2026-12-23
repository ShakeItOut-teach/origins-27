import { createPlayer } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { noProbeText, notEnoughText } from "./sendText";

const HOUR_MS = 3_600_000;

describe("ce qui empêche, et le chemin (G-38)", () => {
  it("aucun groupe ne gagne : toutes ensemble n'y suffisent pas, et où en faire naître", () => {
    const text = notEnoughText({ known: "exact", value: 10 }, "fr");
    expect(text).toContain("Toutes vos cellules filles");
    expect(text).toContain("Centrosome");
    expect(text).not.toContain("{");
  });

  it("garde estimée : la phrase ne prétend pas savoir", () => {
    const sure = notEnoughText({ known: "exact", value: 10 }, "fr");
    const unsure = notEnoughText({ known: "range", low: 8, high: 12 }, "fr");
    expect(unsure).not.toBe(sure);
    expect(unsure).not.toContain("{");
  });

  it("plus de sonde : quand la prochaine sera prête", () => {
    const base = createPlayer(1, 0, 1000);
    const organelles = { ...base.organelles, receptor: 3 };
    const state = { ...base, organelles, spies: 0, spiesAt: 1000 };
    const half = { ...state, now: 1000 + (BALANCE.rivals.spy.regenHours * HOUR_MS) / 2 };
    expect(noProbeText(state, "fr")).not.toBe(noProbeText(half, "fr"));
    expect(noProbeText(state, "fr")).not.toContain("{");
  });
});
