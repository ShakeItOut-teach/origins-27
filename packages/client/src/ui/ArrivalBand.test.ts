import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageArrival } from "../game/pageFrame";
import { ArrivalBand } from "./ArrivalBand";
import { HeroesView } from "./HeroesView";
import { ResearchView } from "./ResearchView";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import type { Place } from "../game/tabs";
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
function tabPage(place: Place, arrival: OrganelleId | null): string {
  const nothing: ReactNode = null;
  return renderToStaticMarkup(
    createElement(TabPages, {
      state: player(),
      lang: "fr",
      place,
      seen: 0,
      waiting: {},
      onRubric: () => undefined,
      community: null,
      feeds: { news: nothing, chat: nothing },
      incoming: nothing,
      onOrder: () => true,
      send: () => ({ ok: false as const, error: "locked" as const }),
      onOpenStore: () => undefined,
      onOpenOrganelle: () => undefined,
      stock: nothing,
      arrival,
    }),
  );
}

const defense = (arrival: OrganelleId | null): string =>
  tabPage({ tab: "stories", rubric: "defense" }, arrival);

/** Combien de fois ce morceau paraît dans la page. */
const count = (html: string, part: string): number => html.split(part).length - 1;

describe("le bandeau d'arrivée se pose en haut de la page", () => {
  it("en arrivant de la Paroi : le bandeau, une fois, avant le titre lu à voix haute", () => {
    const arrived = defense("wall");
    expect(count(arrived, 'data-testid="building-arrival"')).toBe(1);
    expect(arrived).toContain("Paroi");
    expect(arrived).not.toContain("Planche");
    // Le titre reste lu par un lecteur d'écran : la page garde son nom (ADR 0128).
    const title = arrived.search(/<h2[^>]*data-testid="page-title"[^>]*>Défense<\/h2>/);
    expect(title).toBeGreaterThan(arrived.indexOf('data-testid="building-arrival"'));
  });

  it("sans bâtiment touché, pas de bandeau : la page garde son seul titre lu", () => {
    const plain = defense(null);
    expect(plain).not.toContain('data-testid="building-arrival"');
    expect(count(plain, 'data-testid="page-title"')).toBe(1);
  });

  it("sur la carte, sans titre, le bandeau se pose quand même, une fois", () => {
    const map = tabPage({ tab: "map", rubric: "chart" }, "golgi");
    expect(count(map, 'data-testid="building-arrival"')).toBe(1);
    expect(map).toContain("is-over-map");
  });

  it("en arrivant du Symbiosome, la page des coffres montre son bandeau, une fois, avant son titre lu", () => {
    const state = player();
    const act = { onOpen: () => undefined, overMap: false };
    const band = createElement(ArrivalBand, { state, lang: "fr", id: "symbiosome", ...act });
    const send = () => ({ ok: false as const, error: "locked" as const });
    const props = { state, lang: "fr", view: "chests", send, onView: () => undefined } as const;
    const chests = renderToStaticMarkup(
      createElement(PageArrival.Provider, { value: band }, createElement(HeroesView, props)),
    );
    expect(count(chests, 'data-testid="building-arrival"')).toBe(1);
    expect(chests).toContain("Symbiosome");
    const title = chests.search(/<h2[^>]*data-testid="page-title"[^>]*>/);
    expect(title).toBeGreaterThan(chests.indexOf('data-testid="building-arrival"'));
    expect(chests.indexOf('data-testid="hero-team"')).toBeGreaterThan(title);
    const around = tabPage({ tab: "heroes", rubric: "chests" }, "symbiosome");
    expect(around).not.toContain('data-testid="building-arrival"');
  });
});

const researchCss = readSheet("../ui/ResearchView.css");
const mapCss = readSheet("../ui/MapView.css");
describe("le bandeau d'arrivée au-dessus de la carte", () => {
  it("sur la carte, l'océan s'arrête au-dessus du bandeau", () => {
    expect(ruleOf(mapCss, ".map-ocean")).toContain("bottom: var(--dock-room)");
    expect(ruleOf(mapCss, ".map-dock")).toContain("var(--dock-room)");
    for (const inside of [".map-zoom", ".map-line"]) {
      expect(ruleOf(mapCss, inside), inside).toContain("bottom: ");
      expect(ruleOf(mapCss, inside), inside).not.toContain("--dock-room");
    }
  });
});

describe("le « ? » de la légende sous le bandeau d'arrivée (F-10)", () => {
  it.each(["cell", "genes"] as const)(
    "%s : le « ? » de la légende suit le bandeau, dans la même tête de page (G-60)",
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
            community: null,
            onOrder: () => undefined,
            onOpenStore: () => undefined,
          }),
        ),
      );
      const start = html.indexOf('<div class="research-head');
      const head = html.slice(start, html.indexOf('data-testid="legend-open"', start));
      expect(head).toContain('data-testid="building-arrival"');
    },
  );

  it("la tête passe à la ligne : ce qui suit le bandeau ne l'écrase jamais", () => {
    expect(ruleOf(researchCss, ".research-head")).toContain("flex-wrap: wrap");
  });
});
