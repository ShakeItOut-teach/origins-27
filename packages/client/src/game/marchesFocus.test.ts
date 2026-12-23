import { describe, expect, it } from "vitest";
import { marchesFocus } from "./marchesFocus";

describe("le focus quand « Mes marches » se ferme", () => {
  it("la dernière marche rentrée, le focus va au bouton qui reste ; sinon à « Mes marches » (F-12)", () => {
    const page = (...ids: readonly string[]) => ({
      querySelector: (selector: string) =>
        ids.map((id) => ({ id })).find(({ id }) => selector === `[data-testid="${id}"]`) ?? null,
    });
    const focus = (...ids: readonly string[]) => marchesFocus(page(...ids))?.id;
    expect(focus("cut-you", "cut-marches")).toBe("cut-marches");
    expect(focus("cut-legend-open", "cut-you")).toBe("cut-you");
    expect(focus("cut-legend-open")).toBe("cut-legend-open");
    expect(focus("cut-table-back", "cut-marches")).toBe("cut-marches");
    expect(focus("cut-table-back")).toBe("cut-table-back");
    expect(focus()).toBeUndefined();
  });
});
