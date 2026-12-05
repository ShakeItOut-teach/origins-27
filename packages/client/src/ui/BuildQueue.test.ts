import type { PlayerState } from "@o27/core";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BuildQueue } from "./BuildQueue";

/**
 * La file des constructions, sous la cellule : chaque chantier qui attend, avec son organite et
 * le niveau qu'il vise, et un geste pour retirer le dernier. Rien quand la file est vide.
 */
type Queue = PlayerState["buildQueue"];
const paid = { sugar: 0, bricks: 0 };
const queue: Queue = [
  { organelle: "mitochondrion", toLevel: 4, paid },
  { organelle: "vacuole", toLevel: 7, paid },
];

const shown = (items: Queue, lang: "fr" | "en" = "fr") =>
  renderToStaticMarkup(
    createElement(BuildQueue, { queue: items, lang, onUnqueue: () => undefined }),
  );

/** Le bouton « Retirer le dernier », cherché dans ce que rend le composant. */
function unqueueButton(node: ReactNode): { onClick: () => void } | null {
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(node)) return null;
  if (node.type === "button" && node.props.onClick) return { onClick: node.props.onClick };
  const children = node.props.children;
  for (const child of Array.isArray(children) ? (children as ReactNode[]) : [children]) {
    const found = unqueueButton(child);
    if (found) return found;
  }
  return null;
}

describe("la file des constructions", () => {
  it("n'existe pas quand rien n'attend", () => {
    expect(shown([])).toBe("");
  });

  it("montre chaque chantier qui attend, avec le niveau visé", () => {
    const html = shown(queue);
    expect(html).toContain("En file");
    expect(html.split('class="build-queue-item"').length - 1).toBe(2);
    expect(html).toContain("4</span>");
    expect(html).toContain("7</span>");
  });

  it("se lit en anglais", () => {
    const html = shown(queue, "en");
    expect(html).toContain("Queued");
    expect(html).toContain("Remove the last");
  });

  it("retire le dernier chantier quand on touche le bouton", () => {
    let removed = 0;
    const tree = BuildQueue({
      queue,
      lang: "fr",
      onUnqueue: () => {
        removed += 1;
      },
    });
    const button = unqueueButton(tree);
    expect(button).not.toBeNull();
    button?.onClick();
    expect(removed).toBe(1);
  });
});
