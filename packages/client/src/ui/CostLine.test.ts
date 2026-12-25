import { MICRO, createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CostLine } from "./CostLine";

const NOW = 1_800_000_000_000;
const player = () => createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 });

describe("une ligne de prix", () => {
  const cost = { sugar: 40 * MICRO, bricks: 20 * MICRO, proteins: 0 };

  it("par défaut, toutes les ressources ; sans les gratuites si on le demande", () => {
    const line = (paidOnly: boolean) =>
      renderToStaticMarkup(
        createElement(CostLine, { state: player(), cost, lang: "fr", testId: "price", paidOnly }),
      );
    expect(line(false).match(/data-testid="price-/g)?.length).toBe(3);
    expect(line(true).match(/data-testid="price-/g)?.length).toBe(2);
    expect(line(true)).not.toContain("price-proteins");
  });
});
