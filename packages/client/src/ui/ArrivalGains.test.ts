import { ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { gainLines } from "../game/gainLines";
import { arrivalLegend, sheetLegend } from "../game/sheetLegend";
import type * as UseLegend from "../game/useLegend";
import { buildingPages, housed, pagePlayer, tabPage } from "./buildingPages.fixture";
import type * as OnDemandViews from "./OnDemandViews";
import type * as SlideParts from "./SlideParts";

vi.mock("./SlideParts", async (original) => ({
  ...(await original<typeof SlideParts>()),
  ...(await import("./SheetLegend")),
  ...(await import("./SheetWorks")),
}));
vi.mock("./OnDemandViews", async (original) => ({
  ...(await original<typeof OnDemandViews>()),
  ...(await import("./DefenseView")),
  ...(await import("./HeroesView")),
  ...(await import("./ResearchView")),
  ...(await import("./AllianceSheet")),
}));
vi.mock("../game/useLegend", async (original) => {
  const { heldLegend } = await import("./legend.fixture");
  return { ...(await original<typeof UseLegend>()), useLegend: () => heldLegend(true) };
});

const count = (html: string, part: string): number => html.split(part).length - 1;

describe("le « ? » d'une page où un bâtiment a mené, ouvert (ADR 0188, ADR 0195)", () => {
  it("dit les gains de ce bâtiment, puis chaque icône une seule fois", () => {
    for (const [id, place] of buildingPages()) {
      const html = tabPage(place, id, housed);
      const where = `${id} : ${String(place.rubric)}`;
      expect(count(html, 'data-testid="legend"'), where).toBe(1);
      const gains = gainLines(housed, id, "fr");
      expect(count(html, 'data-testid="gains"'), where).toBe(gains.length === 0 ? 0 : 1);
      for (const gain of gains) expect(html, where).toContain(`data-gain="${gain.id}"`);
      const named = [...html.matchAll(/data-legend="([^"]+)"/g)].map(([, name]) => name);
      expect(new Set(named).size, where).toBe(named.length);
      expect(named, where).toEqual(
        expect.arrayContaining(sheetLegend(housed, id, "fr").map((entry) => entry.id)),
      );
      expect(html.indexOf('data-testid="gains"'), where).toBeLessThan(
        html.indexOf('data-testid="legend-entries"'),
      );
    }
  });

  it("garde les icônes de la page après celles du bouton", () => {
    const named = (arrival: "reticulum" | null) =>
      [
        ...tabPage({ tab: "evolve", rubric: "troops" }, arrival, housed).matchAll(
          /data-legend="([^"]+)"/g,
        ),
      ].map(([, name]) => name);
    expect(named("reticulum")).toEqual(expect.arrayContaining(named(null)));
    expect(tabPage({ tab: "evolve", rubric: "troops" }, null, housed)).not.toContain(
      'data-testid="gains"',
    );
  });

  it("avant les exercices, le « ? » du Réticulum dit ses gains et le prix du niveau (ADR 0200)", () => {
    const early = { ...housed, tier: 4 };
    const place = { tab: "evolve", rubric: "troops" } as const;
    const html = tabPage(place, "reticulum", early);
    expect(count(html, 'data-testid="legend-open"')).toBe(1);
    expect(count(html, 'data-testid="legend"')).toBe(1);
    expect(count(html, 'data-testid="gains"')).toBe(1);
    const named = [...html.matchAll(/data-legend="([^"]+)"/g)].map(([, name]) => name);
    expect(new Set(named).size).toBe(named.length);
    expect(named).toEqual(
      expect.arrayContaining(["levelUp", "sugar", "bricks", "proteins", "time"]),
    );
    const going = { ...early, rankResearch: { rank: 2, endsAt: early.now + 60_000 } };
    const running = tabPage(place, "reticulum", going);
    expect(count(running, 'data-testid="legend-open"')).toBe(1);
    expect(count(running, 'data-testid="gains"')).toBe(1);
  });

  it("fond les deux légendes sans rien redire", () => {
    const own = [{ id: "sugar", icon: { kind: "line", name: "time" }, text: "déjà" }] as never[];
    for (const id of ORGANELLE_IDS) {
      const named = arrivalLegend(pagePlayer(), id, "fr", own).map((entry) => entry.id);
      expect(named.filter((name) => name === "sugar")).toHaveLength(1);
    }
    expect(arrivalLegend(pagePlayer(), null, "fr", own)).toBe(own);
  });
});
