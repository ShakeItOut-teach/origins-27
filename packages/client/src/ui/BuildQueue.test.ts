import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BuildQueue } from "./BuildQueue";

/**
 * La file des constructions, sous la cellule (demande du propriétaire, 13/12/2026 : « voir le
 * détail de ce qu'il y a dans ma file des bâtiments ») : chaque chantier qui attend, dans
 * l'ordre, avec l'organite, le niveau visé, son coût, sa durée et l'heure de fin prévue, en icônes
 * et en chiffres (G-60) ; un bouton icône retire le dernier, le seul que le moteur sait retirer.
 * Rien quand la file est vide.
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

  it("montre chaque chantier dans l'ordre, en icônes et en chiffres (G-60)", () => {
    const html = shown(queued());
    // Une liste, que les lecteurs d'écran annoncent même sans puces (Safari).
    expect(html).toMatch(/<ol[^>]*role="list"/);
    expect(html).toContain('aria-label="File des chantiers"');
    // Pas un mot à l'écran : les rangs, les niveaux en pilule, les chiffres, l'heure.
    const text = seen(html);
    expect(text).not.toMatch(/[A-Za-zÀ-ÿ]{4,}/);
    // Chaque fait dit sa phrase aux lecteurs d'écran, dans l'ordre de la file.
    // Le nom dit le niveau visé (« vers le niveau »), pas celui de la lame.
    expect(html).toContain('aria-label="Vacuole, vers le niveau 7"');
    expect(html.indexOf('aria-label="Vacuole, vers le niveau 7"')).toBeLessThan(
      html.indexOf('aria-label="Mitochondrie, vers le niveau 5"'),
    );
    expect(html.match(/aria-label="Fin vers /g)).toHaveLength(2);
    expect(html.match(/aria-label="Durée\u00A0: /g)).toHaveLength(2);
    // Les icônes : la file, puis par ligne le chronomètre et le cadran, trois signes de ressource
    // (sans les briques à zéro), et le bouton qui retire.
    expect(html.match(/data-icon="time"/g)).toHaveLength(2);
    expect(html.match(/data-icon="clock"/g)).toHaveLength(2);
    expect(html.match(/data-icon="(sugar|bricks)"/g)).toHaveLength(3);
    expect(html.match(/data-icon="queue"/g)).toHaveLength(1);
  });

  it("un seul bouton, sur le dernier : une icône, qui dit que son prix est rendu", () => {
    const html = shown(queued());
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toMatch(
      /aria-label="Retirer Mitochondrie, niveau 5, de la file\s:\sson prix vous est rendu\."/u,
    );
    expect(html).toContain('data-icon="remove"');
  });

  it("se lit en anglais", () => {
    const html = shown(queued(), "en");
    expect(html).toContain('aria-label="Worksite queue"');
    expect(html).toContain("Remove Mitochondrion, level 5, from the queue");
    expect(html).toContain('aria-label="Done around ');
  });

  it("retire le dernier chantier quand on touche le bouton", () => {
    let removed = 0;
    const tree = BuildQueue({
      state: queued(),
      lang: "fr",
      onUnqueue: () => {
        removed += 1;
      },
    });
    const found = buttons(tree);
    expect(found).toHaveLength(1);
    found[0]?.onClick();
    expect(removed).toBe(1);
  });
});
