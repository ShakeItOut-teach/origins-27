import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HelpFold } from "./HelpFold";

/**
 * Une aide repliée derrière un « ? » (demande du propriétaire, 13/12/2026) : fermée, elle ne
 * prend aucune place ; ouverte, sa phrase se lit sous le titre de la page.
 */
const props = (open: boolean, lang: "fr" | "en" = "fr") => ({
  lang,
  text: "Le niveau du Noyau fixe jusqu’où chaque évolution peut aller.",
  open,
  onToggle: () => undefined,
  id: "aide",
});
const html = (open: boolean, lang: "fr" | "en" = "fr") =>
  renderToStaticMarkup(createElement(HelpFold, props(open, lang)));

function firstButton(node: ReactNode): { onClick: () => void } | null {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) {
      const found = firstButton(child);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(node)) return null;
  if (node.type === "button" && node.props.onClick) return { onClick: node.props.onClick };
  return firstButton(node.props.children);
}

describe("une aide repliée derrière un « ? »", () => {
  it("le signe « ? » est écrit dans le bouton, en français comme en anglais (2e relecture)", () => {
    for (const lang of ["fr", "en"] as const) {
      expect(html(false, lang)).toMatch(/<span class="help-fold-mark"[^>]*>\?<\/span>/);
    }
  });

  it("fermée : un bouton « ? » qui dit ce qu'il ouvre, et la phrase cachée", () => {
    const markup = html(false);
    expect(markup).toMatch(/<button[^>]*aria-expanded="false"/);
    expect(markup).toContain('aria-label="Comment ça marche ?"');
    expect(markup).toContain('aria-controls="aide"');
    expect(markup).toMatch(/<p[^>]*id="aide"[^>]*hidden/);
  });

  it("ouverte : la phrase se lit", () => {
    const markup = html(true);
    expect(markup).toMatch(/aria-expanded="true"/);
    expect(markup).not.toMatch(/<p[^>]*hidden/);
    expect(markup).toContain("Le niveau du Noyau fixe jusqu’où chaque évolution peut aller.");
  });

  it("se dit en anglais", () => {
    expect(html(false, "en")).toContain('aria-label="How does it work?"');
  });

  it("un toucher l'ouvre ou la ferme", () => {
    let toggled = 0;
    firstButton(
      HelpFold({
        ...props(false),
        onToggle: () => {
          toggled += 1;
        },
      }),
    )?.onClick();
    expect(toggled).toBe(1);
  });
});
