import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArrivalBand } from "./ArrivalBand";
import { TabPages } from "./TabPages";

/** Un joueur du palier 12, son appareil de Golgi au niveau 3. */
function player(): PlayerState {
  const base = createPlayer(7, 0, 1000, { worldSeed: 3, slot: 4 });
  return { ...base, tier: 12, organelles: { ...base.organelles, golgi: 3, wall: 2 } };
}

describe("le bandeau d'arrivée : on vient de toucher le bâtiment (ADR 0125)", () => {
  it("dit l'icône, le nom et le niveau du bâtiment, et « Améliorer »", () => {
    const html = renderToStaticMarkup(
      createElement(ArrivalBand, {
        state: player(),
        lang: "fr",
        id: "golgi",
        onOpen: () => undefined,
        overMap: false,
      }),
    );
    expect(html).toContain('data-testid="building-arrival"');
    expect(html).toContain('data-glyph="organelle-golgi"');
    expect(html).toContain("Appareil de Golgi");
    expect(html).toContain("Niv. 3");
    expect(html).toContain("Améliorer");
    // Une sorte de bouton de la charte (G-10), jamais une flèche dessinée par un caractère (G-03).
    expect(html).toContain('class="button button-quiet arrival-band"');
    expect(html).not.toContain("→");
  });

  it("touché, il ouvre la fiche du bâtiment", () => {
    const opened: OrganelleId[] = [];
    const band = ArrivalBand({
      state: player(),
      lang: "fr",
      id: "golgi",
      onOpen: (id) => opened.push(id),
      overMap: false,
    });
    // Le bandeau est le bouton lui-même : son toucher est le sien.
    expect(isValidElement<{ readonly onClick?: () => void }>(band)).toBe(true);
    if (isValidElement<{ readonly onClick?: () => void }>(band)) band.props.onClick?.();
    expect(opened).toEqual(["golgi"]);
  });
});

/** La page de la défense, avec ou sans bâtiment touché pour y arriver. */
function defense(arrival: OrganelleId | null): string {
  const nothing: ReactNode = null;
  return renderToStaticMarkup(
    createElement(TabPages, {
      state: player(),
      lang: "fr",
      place: { tab: "rivals", rubric: "defense" },
      rubrics: ["rivals", "defense", "reports"],
      waiting: {},
      onRubric: () => undefined,
      community: null,
      feeds: { news: nothing, politics: nothing, chat: nothing },
      incoming: nothing,
      onOrder: () => true,
      onOpenBattle: () => undefined,
      onOpenStore: () => undefined,
      onOpenOrganelle: () => undefined,
      stock: nothing,
      arrival,
    }),
  );
}

describe("le bandeau d'arrivée en haut de la page", () => {
  it("est là quand on arrive en touchant le bâtiment, absent sinon", () => {
    const arrived = defense("wall");
    expect(arrived).toContain('data-testid="building-arrival"');
    expect(arrived).toContain("Paroi");
    // En haut : avant le titre de la page.
    expect(arrived.indexOf("building-arrival")).toBeLessThan(arrived.indexOf("page-title"));
    expect(defense(null)).not.toContain('data-testid="building-arrival"');
  });
});
