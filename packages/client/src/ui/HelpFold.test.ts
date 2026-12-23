import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { HelpFoldButton } from "./HelpFold";

const props = (open: boolean, lang: "fr" | "en" = "fr") => ({
  lang,
  open,
  onToggle: () => undefined,
  id: "aide",
  gesture: "foldHelpCell" as const,
});
const html = (open: boolean, lang: "fr" | "en" = "fr") =>
  renderToStaticMarkup(createElement(HelpFoldButton, props(open, lang)));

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
  it("fermée : un bouton « ? » qui dit ce qu'il ouvre", () => {
    const markup = html(false);
    expect(markup).toMatch(/<button[^>]*aria-expanded="false"/);
    expect(markup).toContain('aria-label="Comment ça marche ?"');
    expect(markup).toContain('aria-controls="aide"');
  });

  it("ouverte, le bouton le dit", () => {
    expect(html(true)).toMatch(/aria-expanded="true"/);
  });

  it("se dit en anglais", () => {
    expect(html(false, "en")).toContain('aria-label="How does it work?"');
  });

  it("un toucher sur le « ? » prévient la page, qui ouvre ou referme l'aide", () => {
    let toggled = 0;
    firstButton(
      HelpFoldButton({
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
    firstButton(HelpFoldButton(props(false)))?.onClick();
    firstButton(HelpFoldButton(props(true)))?.onClick();
    firstButton(HelpFoldButton({ ...props(false), gesture: "foldHelpFamilies" }))?.onClick();
    expect(pendingGestures(shelf)).toEqual({ foldHelpCell: 1, foldHelpFamilies: 1 });
  });
});
