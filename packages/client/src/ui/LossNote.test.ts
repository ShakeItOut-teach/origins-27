import { MICRO } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatAmount } from "../game/text";
import { LossNote } from "./LossNote";

/** Le bandeau d'une perte : le montant s'écrit en chiffres de la charte, pas en police de texte. */
describe("le bandeau d'une perte", () => {
  it("enveloppe le montant pour qu'il prenne la police des nombres (theme/app.css)", () => {
    const html = renderToStaticMarkup(
      createElement(LossNote, {
        loss: { resource: "sugar", amount: 1200 * MICRO },
        lang: "fr",
        onClose: () => undefined,
      }),
    );
    expect(html).toContain(`<span class="loss-amount">${formatAmount(1200 * MICRO, "fr")}</span>`);
  });
});
