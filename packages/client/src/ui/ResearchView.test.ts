import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ResearchPart } from "../game/research";
import { translate } from "../game/text";
import { tutorialText } from "../game/tutorial";
import { ResearchView } from "./ResearchView";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const treeDetailCss = disk.readFileSync(new URL("./TreeDetail.css", import.meta.url), "utf8");

/**
 * Les rubriques d'évolution replient leurs explications derrière un « ? » (demande du
 * propriétaire du 13/12/2026 : « L'arbre des recherches est floodé par des phrases en bas ») : la règle se lit
 * une fois ouverte, jamais deux fois ; ce qui manque pour agir reste écrit en clair.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur du palier 8, son Plasmide (qui exprime les évolutions, ADR 0104) au niveau donné. */
function player(plasmid: number): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 3, slot: 4 });
  return { ...base, tier: 8, organelles: { ...base.organelles, nucleus: 3, plasmid } };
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
    }),
  );
}

/** Une phrase telle que React l'écrit dans la page, le nom des organites mis (`{o:…}`). */
function written(key: TextKey): string {
  return tutorialText(translate("fr", key), (inner) => translate("fr", inner))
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

describe("les rubriques d'évolution, leurs aides repliées", () => {
  it("cellule, Plasmide bâti : sa règle est sous la légende du « ? », pas en clair dessous (G-60)", () => {
    const html = page("cell", player(2));
    // Un seul « ? » : celui de la légende des icônes, qui porte aussi la règle de la rubrique.
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*data-testid="legend-open"/);
    expect(html).not.toContain('data-testid="help-fold"');
    expect(copies(html, "research.cell.text")).toBe(0);
  });

  it("cellule sans Plasmide : pas de « ? », le refus nomme le Plasmide, en lien", () => {
    const html = page("cell", player(0));
    expect(html).not.toContain('data-testid="help-fold"');
    // Une seule fois : dans le détail de l'évolution, sous le bouton qui l'exprimerait.
    const refusals = html.match(
      /data-testid="missing-buildings"><span class="missing-buildings-lead">Il vous manque\u00A0: <\/span><span class="missing-buildings-item"><button[^>]*data-testid="need-plasmid"/g,
    );
    expect(refusals).toHaveLength(1);
    // Le chemin vers le Plasmide : ce refus, en lien. Plus de bandeau permanent (ADR 0125), ni de
    // chemin vers le Noyau.
    expect(html).not.toContain('data-testid="research-plasmid"');
    expect(html).not.toContain('data-testid="research-nucleus"');
    expect(copies(html, "research.cell.text")).toBe(0);
  });

  it("troupes : l'arbre et sa fiche collée d'abord, les niveaux des cellules filles ensuite (ADR 0085)", () => {
    const html = page("troops", player(2));
    const tree = html.indexOf('data-testid="drills"');
    const detail = html.indexOf('data-testid="drill-detail"');
    const ranks = html.indexOf('data-testid="rank-research"');
    // Dans cet ordre : rien ne repousse l'arbre sous la fiche, qui se voit sans défiler.
    expect(tree).toBeGreaterThan(-1);
    expect(detail).toBeGreaterThan(tree);
    expect(ranks).toBeGreaterThan(detail);
    // La fiche reste collée en bas de l'écran, au-dessus des onglets, le bouton et son coût visibles.
    const rule = /\.tree-detail\s*\{([^}]*)\}/.exec(treeDetailCss)?.[1] ?? "";
    expect(rule).toContain("position: sticky");
    expect(rule).toContain("bottom:");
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
