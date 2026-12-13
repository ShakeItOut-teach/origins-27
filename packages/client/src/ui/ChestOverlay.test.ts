import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import { ChestOverlay, lootItems } from "./ChestOverlay";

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

describe("le butin d'un coffre se lit dans les deux langues (2e relecture du gardien)", () => {
  const loot = { sugar: 2_000_000, bricks: 0, proteins: 0, energy: 3, boosts: 1 };
  const lines = (lang: "fr" | "en") =>
    lootItems(loot, lang).map((item) =>
      typeof item.node === "string" ? item.node : renderToStaticMarkup(item.node as never),
    );

  it("chaque ligne vient d'une phrase à trou, pas d'un « + » collé au nombre", () => {
    const fr = lines("fr");
    expect(fr[0]).toContain(fillText(translate("fr", "chest.gain"), { n: "2" }));
    expect(fr[1]).toContain(fillText(translate("fr", "chest.gainEnergy"), { n: "3" }));
    expect(fr[2]).toBe(fillText(translate("fr", "chest.gainBoost"), { n: "1" }));
    expect(lines("en")[2]).toBe(fillText(translate("en", "chest.gainBoost"), { n: "1" }));
  });
});
