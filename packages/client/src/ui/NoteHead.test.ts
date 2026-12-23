import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NoteHead } from "./NoteHead";

describe("l'en-tête d'une fenêtre", () => {
  it("le titre donné, puis la croix qui ferme (G-17)", () => {
    const html = renderToStaticMarkup(
      createElement(NoteHead, {
        closeLabel: "Fermer",
        onClose: () => undefined,
        children: createElement("h2", { id: "titre" }, "Gènes débloqués"),
      }),
    );
    const title = html.indexOf('<h2 id="titre">Gènes débloqués</h2>');
    expect(title).toBeGreaterThan(-1);
    expect(html.indexOf('data-testid="glyph-close"')).toBeGreaterThan(title);
    expect(html).toContain('aria-label="Fermer"');
  });
});
