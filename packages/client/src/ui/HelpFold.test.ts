import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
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
  gesture: "foldHelpCell" as const,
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
  // Un composant sans état (le bouton « ? ») : on le dessine pour trouver son bouton.
  if (typeof node.type === "function") {
    return firstButton((node.type as (props: unknown) => ReactNode)(node.props));
  }
  if (node.type === "button" && node.props.onClick) return { onClick: node.props.onClick };
  return firstButton(node.props.children);
}

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

describe("une aide repliée derrière un « ? »", () => {
  it("fermée : un bouton « ? » qui dit ce qu'il ouvre, et la phrase cachée", () => {
    const markup = html(false);
    expect(markup).toMatch(/<button[^>]*aria-expanded="false"/);
    expect(markup).toContain('aria-label="Comment ça marche ?"');
    expect(markup).toContain('aria-controls="aide"');
    expect(markup).toMatch(/<p[^>]*id="aide"[^>]*hidden/);
  });

  it("ouverte : la phrase se lit", () => {
    const markup = html(true);
    expect(markup).toMatch(/aria-expanded="true"/);
    expect(markup).not.toMatch(/<p[^>]*hidden/);
    expect(markup).toContain("Le niveau du Noyau fixe jusqu’où chaque évolution peut aller.");
  });

  it("se dit en anglais", () => {
    expect(html(false, "en")).toContain('aria-label="How does it work?"');
  });

  it("un toucher sur le « ? » prévient la page, qui ouvre ou referme l'aide (toggleHelp)", () => {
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

  it("compte chaque ouverture avec le geste de cette aide (règle C-17), pas la fermeture", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    firstButton(HelpFold(props(false)))?.onClick();
    firstButton(HelpFold(props(true)))?.onClick();
    firstButton(HelpFold({ ...props(false), gesture: "foldHelpFamilies" }))?.onClick();
    expect(pendingGestures(shelf)).toEqual({ foldHelpCell: 1, foldHelpFamilies: 1 });
  });
});
