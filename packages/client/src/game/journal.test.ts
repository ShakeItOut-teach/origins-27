import type { Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { foeReports, groupHarvests, inTab } from "./journal";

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

describe("les récoltes à la suite réunies (QV-04)", () => {
  it("deux récoltes ou plus à la suite deviennent une ligne qui fait les comptes", () => {
    const entries = groupHarvests([
      report("harvest", { sugar: 5, bricks: 1 }),
      report("harvest", { sugar: 7, lost: 2 }),
      report("raid", { who: "o:1" }),
      report("harvest", { proteins: 3 }),
    ]);
    expect(entries.map((entry) => entry.kind)).toEqual(["harvests", "one", "one"]);
    expect(entries[0]).toMatchObject({ sugar: 12, bricks: 1, proteins: 0, lost: 2 });
  });

  it("les combats restent un par un", () => {
    const entries = groupHarvests([report("raid"), report("hunt")]);
    expect(entries.map((entry) => entry.kind)).toEqual(["one", "one"]);
  });
});

describe("les rapports d'un seul rival (QV-05)", () => {
  it("garde les attaques données, reçues et les renforts avec lui, rien d'autre", () => {
    const all = [
      report("raid", { who: "o:1" }),
      report("defense", { who: "o:1" }),
      report("raid", { who: "o:2" }),
      report("hunt", { who: "o:1" }),
    ];
    expect(foeReports(all, "o:1")).toHaveLength(2);
  });
});
