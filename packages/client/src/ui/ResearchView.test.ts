import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ResearchPart } from "../game/research";
import { translate } from "../game/text";
import { ResearchView } from "./ResearchView";

/**
 * L'onglet Évoluer replie ses explications derrière un « ? » (demande du propriétaire du
 * 13/12/2026 : « L'arbre des recherches est floodé par des phrases en bas ») : la règle se lit
 * une fois ouverte, jamais deux fois ; ce qui manque pour agir reste écrit en clair.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur du palier 8, son Noyau au niveau donné. */
function player(nucleus: number): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 3, slot: 4 });
  return { ...base, tier: 8, organelles: { ...base.organelles, nucleus } };
}

function page(part: ResearchPart, state: PlayerState, families = false): string {
  return renderToStaticMarkup(
    createElement(ResearchView, {
      state,
      lang: "fr",
      part,
      families,
      onOrder: () => undefined,
      onOpenStore: () => undefined,
      onOpenOrganelle: () => undefined,
    }),
  );
}

/** Une phrase telle que React l'écrit dans la page. */
function written(key: TextKey): string {
  return translate("fr", key)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}

/** Combien de fois la phrase est écrite dans la page. */
function copies(html: string, key: TextKey): number {
  return html.split(written(key)).length - 1;
}

/** L'aide est repliée : un « ? » fermé, et sa phrase écrite une seule fois, cachée. */
function expectFolded(html: string, key: TextKey): void {
  expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*data-testid="help-fold"/);
  expect(copies(html, key)).toBe(1);
  const text = html.indexOf(`data-testid="help-fold-text">${written(key)}</p>`);
  expect(text).toBeGreaterThan(-1);
  const tag = html.slice(html.lastIndexOf("<p", text), text);
  expect(tag).toContain('hidden=""');
}

describe("l'onglet Évoluer, ses aides repliées", () => {
  it("cellule, Noyau bâti : la règle du Noyau est derrière le « ? », pas en clair dessous", () => {
    expectFolded(page("cell", player(2)), "research.cell.text");
  });

  it("cellule sans Noyau : pas de « ? », ce qui manque est écrit en clair", () => {
    const html = page("cell", player(0));
    expect(html).not.toContain('data-testid="help-fold"');
    expect(copies(html, "research.cell.needsNucleus")).toBe(1);
    expect(copies(html, "research.cell.text")).toBe(0);
  });

  it("troupes : rien à replier, pas de « ? »", () => {
    const html = page("troops", player(2));
    expect(html).toContain('data-testid="drills"');
    expect(html).not.toContain('data-testid="help-fold"');
  });

  it("compagnon, sans compagnon : ce qui manque en clair, la croissance derrière le « ? »", () => {
    const html = page("companion", player(2));
    expect(html).toContain('data-testid="companion-none"');
    expectFolded(html, "companion.text");
  });

  it("gènes avec les familles : la règle des familles derrière le « ? »", () => {
    const html = page("genes", player(2), true);
    expectFolded(html, "research.genes.families");
    expect(copies(html, "research.genes.text")).toBe(0);
  });

  it("gènes avant les familles : la mutation derrière le « ? »", () => {
    const html = page("genes", player(2), false);
    expectFolded(html, "research.genes.text");
    expect(copies(html, "research.genes.families")).toBe(0);
  });
});
