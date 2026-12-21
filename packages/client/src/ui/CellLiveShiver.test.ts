import type * as React from "react";
import { createPlayer, describeCreature } from "@o27/core";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { CellLive } from "./CellLive";

// La cellule appelée comme une fonction : on garde ce que son état reçoit.
const set = vi.fn();
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useState: (first: unknown) => [first, set],
  useMemo: (make: () => unknown) => make(),
}));

describe("le frisson de la cellule", () => {
  it("seule la fin de son frisson l'arrête, pas le fondu d'un enfant (ADR 0140)", () => {
    const state = createPlayer(3, 0, 1000);
    const root = CellLive({
      state,
      creature: describeCreature(state),
      label: "Votre cellule",
      onTap: () => undefined,
      lang: "fr",
    }) as ReactElement<{ onAnimationEnd: (event: { animationName: string }) => void }>;
    root.props.onAnimationEnd({ animationName: "still-plate-wait" });
    expect(set).not.toHaveBeenCalled();
    root.props.onAnimationEnd({ animationName: "cell-shiver" });
    expect(set).toHaveBeenCalledWith(false);
  });
});
