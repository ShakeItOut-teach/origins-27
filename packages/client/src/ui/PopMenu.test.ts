import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PopMenu } from "./PopMenu";

const anchor = { getBoundingClientRect: () => ({}), focus: () => undefined } as HTMLElement;

describe("le petit menu commun (le noyau, votre cellule sur la carte)", () => {
  it("un menu, des entrées au rôle d'entrée de menu ; caché tant qu'il n'est pas posé", () => {
    const html = renderToStaticMarkup(
      createElement(PopMenu, {
        className: "cut-menu",
        label: "Menu",
        testId: "cut-menu",
        anchor,
        onClose: () => undefined,
        items: [
          {
            key: "a",
            testId: "m-a",
            className: "x",
            kind: "icon",
            label: "Aller",
            content: "A",
            onClick: () => undefined,
          },
          {
            key: "b",
            testId: "m-b",
            className: "x",
            kind: "quiet",
            content: "Bouger",
            onClick: () => undefined,
          },
        ],
      }),
    );
    expect(html).toMatch(/^<div class="cut-menu is-placing" role="menu" aria-label="Menu"/);
    expect(html.match(/role="menuitem"/g)?.length).toBe(2);
    // L'entrée en icône dit son nom ; celle qui a un texte n'en a pas besoin.
    expect(html).toContain('aria-label="Aller" data-testid="m-a"');
    expect(html).toMatch(/<button[^>]*data-testid="m-b"[^>]*>Bouger/);
    expect(html).not.toMatch(/aria-label="[^"]*" data-testid="m-b"/);
  });
});
