import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SanctionSheet } from "./SanctionSheet";

/**
 * La fenêtre de l'avertissement (R-142d2) : son texte, « J'ai compris », pas de croix ni de clic
 * à côté pour la fermer ; rien pour une sorte que le site ne connaît pas encore.
 */
const render = (sorte: string, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(SanctionSheet, {
      notice: { id: 3, sorte },
      lang,
      onSeen: () => Promise.resolve(true),
    }),
  );

describe("la fenêtre d'une sanction", () => {
  it("l'avertissement : son titre, son texte et « J'ai compris », sans autre sortie", () => {
    const html = render("avertissement");
    expect(html).toContain('role="alertdialog"');
    expect(html).toContain(">Avertissement</h2>");
    expect(html).toContain("pillages arrangés. C’est interdit.");
    expect(html).toContain(">J’ai compris</button>");
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(render("avertissement", "en")).toContain(">I understand</button>");
  });

  it("une sorte que le site ne connaît pas encore : pas de fenêtre", () => {
    expect(render("bannissement")).toBe("");
  });
});
