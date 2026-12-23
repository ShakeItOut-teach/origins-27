import { createPlayer, DAY_MS } from "@o27/core";
import { describe, expect, it } from "vitest";
import {
  CUT_MENU_GESTURES,
  CUT_MENU_ICONS,
  CUT_MENU_LABELS,
  cutMenuEntries,
  marchesFocus,
} from "./cutMenu";
import { isOrderOpen } from "./unlock";

/** Le menu de la carte (ADR 0143) : la vue d'abord, le déménagement une fois ouvert. */
const SEASON = 1_800_000_000_000;
const base = createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 });

describe("les entrées du menu de la carte", () => {
  it("dans la goutte : seulement l'autre vue", () => {
    const drop = { ...base, tier: 4 };
    expect(isOrderOpen("moveCell", drop.tier)).toBe(false);
    expect(cutMenuEntries(drop, "cut")).toEqual(["table"]);
    expect(cutMenuEntries(drop, "table")).toEqual(["cut"]);
  });

  it("l'océan ouvert : déménager vers les eaux riches de la semaine, après la vue", () => {
    const ocean = { ...base, tier: 9 };
    expect(cutMenuEntries(ocean, "cut")).toEqual(["table", "move"]);
    expect(cutMenuEntries(ocean, "table")).toEqual(["cut", "move"]);
  });

  it("chaque entrée a son icône, son nom et sa mesure, tous différents", () => {
    for (const table of [CUT_MENU_ICONS, CUT_MENU_LABELS, CUT_MENU_GESTURES]) {
      expect(new Set(Object.values(table)).size).toBe(3);
    }
  });
});

describe("le focus quand « Mes marches » se ferme", () => {
  it("la dernière marche rentrée, le focus va au bouton qui reste ; sinon à « Mes marches » (F-12)", () => {
    const page = (...ids: readonly string[]) => ({
      querySelector: (selector: string) =>
        ids.map((id) => ({ id })).find(({ id }) => selector === `[data-testid="${id}"]`) ?? null,
    });
    const focus = (...ids: readonly string[]) => marchesFocus(page(...ids))?.id;
    expect(focus("cut-you", "cut-marches")).toBe("cut-marches");
    expect(focus("cut-you")).toBe("cut-you");
    expect(focus("cut-table-back", "cut-marches")).toBe("cut-marches");
    expect(focus("cut-table-back")).toBe("cut-table-back");
    expect(focus()).toBeUndefined();
  });
});
