import { describe, expect, it } from "vitest";
import { purseFocus } from "./purseFocus";

describe("le focus quand la fiche ouverte par la languette se ferme", () => {
  it("la languette partie, le focus va à une pastille de l'en-tête ; sinon à la languette (F-12)", () => {
    const page = (...selectors: readonly string[]) => ({
      querySelector: (selector: string) =>
        selectors.map((id) => ({ id })).find(({ id }) => id === selector) ?? null,
    });
    const focus = (...selectors: readonly string[]) => purseFocus(page(...selectors))?.id;
    const tongue = '[data-testid="hero-purse"]';
    expect(focus(".counter-button", tongue)).toBe(tongue);
    expect(focus(".counter-button")).toBe(".counter-button");
    expect(focus()).toBeUndefined();
  });
});
