import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BuildQueue } from "./BuildQueue";
import { ResourceIcon } from "./icons";
import { OrganelleGlyph } from "./OrganelleGlyph";

/**
 * La file des constructions, sous la cellule (demande du propriétaire, 13/12/2026 : « voir le
 * détail de ce qu'il y a dans ma file des bâtiments ») : chaque chantier qui attend, dans
 * l'ordre, avec l'organite, le niveau visé, son coût, sa durée et l'heure de fin prévue ; un
 * bouton retire le dernier, le seul que le moteur sait retirer. Rien quand la file est vide.
 */
const NOW = Date.UTC(2026, 11, 7, 9, 0);

function queued(): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: 4,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 6, nucleus: 4 },
    construction: {
      organelle: "mitochondrion",
      toLevel: 4,
      endsAt: NOW + 1_800_000,
      helped: false,
    },
    buildQueue: [
      { organelle: "vacuole", toLevel: 7, paid: { sugar: 1200 * MICRO, bricks: 300 * MICRO } },
      { organelle: "mitochondrion", toLevel: 5, paid: { sugar: 2500 * MICRO, bricks: 0 } },
    ],
  };
}

const shown = (state: PlayerState, lang: "fr" | "en" = "fr") =>
  renderToStaticMarkup(
    createElement(BuildQueue, {
      state,
      lang,
      onUnqueue: () => undefined,
      Glyph: OrganelleGlyph,
      Icon: ResourceIcon,
    }),
  );

/** Le texte que l'on voit : tout ce qui n'est ni balise ni attribut. */
const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

/** Les boutons rendus par le composant, cherchés dans son arbre. */
function buttons(node: ReactNode): { onClick: () => void }[] {
  if (Array.isArray(node)) return (node as ReactNode[]).flatMap(buttons);
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(node)) return [];
  const own = node.type === "button" && node.props.onClick ? [{ onClick: node.props.onClick }] : [];
  const children = node.props.children;
  const list = Array.isArray(children) ? (children as ReactNode[]) : [children];
  return [...own, ...list.flatMap(buttons)];
}

describe("la file des constructions", () => {
  it("n'existe pas quand rien n'attend", () => {
    expect(shown(createPlayer(7, 0, 1000))).toBe("");
  });

  it("montre chaque chantier dans l'ordre, avec son organite, son niveau, sa durée et sa fin", () => {
    const html = shown(queued());
    // Une liste, que les lecteurs d'écran annoncent même sans puces (Safari).
    expect(html).toMatch(/<ol[^>]*role="list"/);
    const text = seen(html);
    expect(text).toContain("En file");
    expect(text.indexOf("Vacuole")).toBeLessThan(text.indexOf("Mitochondrie"));
    expect(text).toContain("→ niv. 7");
    expect(text).toContain("→ niv. 5");
    expect(text.match(/fin vers/g)).toHaveLength(2);
    // Deux organites, et trois signes de ressource : le coût payé d'avance, sans les briques à zéro.
    expect(html.split("<svg").length - 1).toBe(2 + 3);
  });

  it("un seul bouton, sur le dernier : il dit que son prix est rendu", () => {
    const html = shown(queued());
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain(
      'aria-label="Retirer Mitochondrie niv. 5 de la file : son prix vous est rendu."',
    );
    expect(seen(html)).toContain("Seul le dernier chantier se retire ; son prix vous est rendu.");
  });

  it("se lit en anglais", () => {
    const text = seen(shown(queued(), "en"));
    expect(text).toContain("Queued");
    expect(text).toContain("Remove");
    expect(text).toContain("done around");
  });

  it("retire le dernier chantier quand on touche le bouton", () => {
    let removed = 0;
    const tree = BuildQueue({
      state: queued(),
      lang: "fr",
      onUnqueue: () => {
        removed += 1;
      },
      Glyph: OrganelleGlyph,
      Icon: ResourceIcon,
    });
    const found = buttons(tree);
    expect(found).toHaveLength(1);
    found[0]?.onClick();
    expect(removed).toBe(1);
  });
});
