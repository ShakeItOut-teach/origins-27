import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageArrival } from "../game/pageFrame";
import { ArrivalBand } from "./ArrivalBand";
import { ResearchView } from "./ResearchView";
import type { Place, Rubric } from "../game/tabs";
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

/** La page d'un onglet, avec ou sans bâtiment touché pour y arriver. */
function tabPage(place: Place, rubrics: readonly Rubric[], arrival: OrganelleId | null): string {
  const nothing: ReactNode = null;
  return renderToStaticMarkup(
    createElement(TabPages, {
      state: player(),
      lang: "fr",
      place,
      rubrics,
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

const defense = (arrival: OrganelleId | null): string =>
  tabPage({ tab: "rivals", rubric: "defense" }, ["rivals", "defense", "reports"], arrival);

/** Combien de fois ce morceau paraît dans la page. */
const count = (html: string, part: string): number => html.split(part).length - 1;

describe("le bandeau d'arrivée prend la place du titre de la page", () => {
  it("en arrivant de la Paroi : le bandeau, une fois, et ni « Planche » ni titre à l'écran", () => {
    const arrived = defense("wall");
    expect(count(arrived, 'data-testid="building-arrival"')).toBe(1);
    expect(arrived).toContain("Paroi");
    expect(arrived).not.toContain('class="page-head"');
    expect(arrived).not.toContain("Planche");
    // Le titre reste lu par un lecteur d'écran : la page garde son nom.
    expect(arrived).toMatch(/<h2 class="arrival-band-heading"[^>]*>Défense<\/h2>/);
  });

  it("sans bâtiment touché, le titre revient et le bandeau n'existe pas", () => {
    const plain = defense(null);
    expect(plain).not.toContain('data-testid="building-arrival"');
    expect(plain).toContain('class="page-head"');
    expect(plain).toContain('class="page-title"');
  });

  it("sur la carte, sans titre, le bandeau se pose quand même, une fois", () => {
    const map = tabPage({ tab: "map", rubric: "chart" }, ["chart"], "golgi");
    expect(count(map, 'data-testid="building-arrival"')).toBe(1);
    expect(map).toContain("is-over-map");
  });
});

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const researchCss = disk.readFileSync(new URL("./ResearchView.css", import.meta.url), "utf8");

/** Le corps de la règle CSS écrite pour ce sélecteur exact, ou "". */
function ruleOf(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\}|\\*\\/)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
}

describe("le « ? » de l'aide ouvert sous le bandeau d'arrivée (F-10)", () => {
  it.each(["cell", "genes", "companion"] as const)(
    "%s : la phrase de l'aide suit le bandeau, dans la même tête de page",
    (part) => {
      const base = player();
      const state = { ...base, organelles: { ...base.organelles, plasmid: 1 } };
      const band = createElement(ArrivalBand, {
        state,
        lang: "fr",
        id: "plasmid",
        onOpen: () => undefined,
        overMap: false,
      });
      const html = renderToStaticMarkup(
        createElement(
          PageArrival.Provider,
          { value: band },
          createElement(ResearchView, {
            state,
            lang: "fr",
            part,
            families: false,
            onOrder: () => undefined,
            onOpenStore: () => undefined,
          }),
        ),
      );
      const head = /<div class="research-head[^"]*">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? "";
      const at = head.indexOf('data-testid="building-arrival"');
      expect(at).toBeGreaterThanOrEqual(0);
      expect(head.indexOf('class="help-fold-text"')).toBeGreaterThan(at);
    },
  );

  it("la tête passe à la ligne : la phrase prend toute la largeur, sous le bandeau, sans l'écraser", () => {
    expect(ruleOf(researchCss, ".research-head:has(> .arrival-band)")).toContain("flex-wrap: wrap");
    expect(ruleOf(researchCss, ".research-head > .help-fold-text")).toContain("flex-basis: 100%");
  });
});
