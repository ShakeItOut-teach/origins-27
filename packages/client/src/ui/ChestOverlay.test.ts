import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChestOverlay } from "./ChestOverlay";

/** Le coffre à ouvrir, avant qu'on le touche. */
function closed(waiting: number, all: boolean): string {
  const nothing = () => null;
  return renderToStaticMarkup(
    createElement(ChestOverlay, {
      lang: "fr",
      title: "Coffre du Léviathan",
      tone: "leviathan",
      waiting,
      onOpen: nothing,
      ...(all ? { onOpenAll: nothing } : {}),
      onNext: () => undefined,
      onClose: () => undefined,
    }),
  );
}

describe("ouvrir tous les coffres d'un geste (QV-09)", () => {
  it("plusieurs coffres attendent : le bouton dit combien", () => {
    expect(closed(3, true)).toContain("Ouvrir les 3 coffres");
  });

  it("un seul coffre, ou un coffre de quête : pas de bouton", () => {
    expect(closed(1, true)).not.toContain('data-testid="chest-open-all"');
    expect(closed(3, false)).not.toContain('data-testid="chest-open-all"');
  });
});
