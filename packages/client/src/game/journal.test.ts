import type { Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { inTab } from "./journal";

function report(kind: Report["kind"], extra: Partial<Report> = {}): Report {
  return {
    at: 0,
    kind,
    won: true,
    who: "",
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
    ...extra,
  };
}

describe("les onglets du journal", () => {
  it("tout garde tout, les combats laissent les récoltes, les récoltes laissent les combats", () => {
    const harvest = report("harvest");
    const raid = report("raid");
    expect([inTab("all", harvest), inTab("all", raid)]).toEqual([true, true]);
    expect([inTab("fights", harvest), inTab("fights", raid)]).toEqual([false, true]);
    expect([inTab("harvests", harvest), inTab("harvests", raid)]).toEqual([true, false]);
  });
});
