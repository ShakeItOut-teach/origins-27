import { DAY_MS, MICRO, applyOrder, closedRanks, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import { Children, createElement, isValidElement } from "react";
import type { ComponentProps, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ResearchPart } from "../game/research";
import { translate } from "../game/text";
import { tutorialText } from "../game/tutorial";
import { ClosedLevel } from "./ClosedLevel";
import { ResearchView } from "./ResearchView";
import { ScreenLegend } from "./ScreenLegend";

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

const viewProps = (part: ResearchPart, state: PlayerState, families = false) => ({
  state,
  lang: "fr" as const,
  part,
  families,
  community: null,
  onOrder: () => undefined,
  onOpenStore: () => undefined,
});

function page(part: ResearchPart, state: PlayerState, families = false): string {
  return renderToStaticMarkup(createElement(ResearchView, viewProps(part, state, families)));
}

type LegendProps = ComponentProps<typeof ScreenLegend>;

function legends(node: ReactNode): LegendProps[] {
  return Children.toArray(node).flatMap((child) => {
    if (!isValidElement<{ readonly children?: ReactNode }>(child)) return [];
    if (child.type === ScreenLegend) return [child.props as unknown as LegendProps];
    return legends(child.props.children);
  });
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

describe("les rubriques d'évolution, leurs aides repliées", () => {
  it("cellule, Plasmide bâti : sa règle est sous la légende du « ? », pas en clair dessous (G-60)", () => {
    const html = page("cell", player(2));
    // Un seul « ? » : celui de la légende des icônes, qui porte aussi la règle de la rubrique.
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*data-testid="legend-open"/);
    expect(copies(html, "research.cell.text")).toBe(0);
  });

  it("cellule sans Plasmide : un seul « ? », celui de la légende ; le refus nomme le Plasmide, en lien", () => {
    const html = page("cell", player(0));
    expect(html.match(/data-testid="legend-open"/g)).toHaveLength(1);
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

  it("troupes, avant les exercices : les niveaux des cellules filles seuls (ADR 0200, F-03)", () => {
    const html = page("troops", { ...player(0), tier: 7 });
    expect(html).toContain('data-testid="rank-research"');
    expect(html).not.toContain('data-testid="drills"');
    expect(page("troops", player(0))).toContain('data-testid="drills"');
    for (const tier of [5, 7]) {
      const early = page("troops", { ...player(0), tier });
      expect(early).toMatch(/data-testid="page-title">Cellules filles</);
      expect(early).not.toMatch(/recherche militaire|military research/i);
    }
    expect(page("troops", player(0))).toContain("Recherche militaire");
  });

  it("troupes, avant les exercices : un seul « ? », qui nomme le prix du niveau (G-60)", () => {
    const marks = (state: PlayerState) =>
      page("troops", state).match(/data-testid="legend-open"/g) ?? [];
    const base = player(0);
    const levels = { nursery: 4, reticulum: 4, symbiosome: 4, ribosome: 4 };
    const early: PlayerState = {
      ...base,
      tier: 5,
      now: SEASON + DAY_MS,
      organelles: { ...base.organelles, ...levels },
      resources: { sugar: 500 * MICRO, bricks: 500 * MICRO, proteins: 500 * MICRO },
    };
    expect(marks(early)).toHaveLength(1);
    const shown = legends(ResearchView(viewProps("troops", early)));
    expect(shown.flatMap((legend) => legend.entries().map((entry) => entry.id))).toEqual([
      "sugar",
      "bricks",
      "proteins",
      "time",
    ]);
    const going = applyOrder(early, { type: "researchRank" }, early.now);
    if (!going.ok) throw new Error(going.error);
    expect(marks(going.state)).toHaveLength(0);
    expect(marks({ ...early, tier: 8 })).toHaveLength(1);
  });

  it("niveau 4 : un organite encore fermé n'est pas nommé, son jour est dit (F-03)", () => {
    const at = (tier: number): PlayerState => ({ ...player(0), tier, troopRank: 3 });
    const closedLevels = (state: PlayerState) =>
      closedRanks(state)
        .map((level) =>
          renderToStaticMarkup(
            createElement(ClosedLevel, {
              ...{ level, tier: state.tier, now: state.now, lang: "fr", asked: false },
              ...{ onResearch: () => undefined, onAsk: () => undefined },
            }),
          ),
        )
        .join("");
    for (const tier of [5, 8]) {
      for (const html of [page("troops", at(tier)), closedLevels(at(tier))]) {
        expect(html).not.toMatch(/need-junctions|Jonctions/);
        expect(html).toContain("Un organite nécessaire s’ouvre au jour 9.");
      }
    }
    expect(page("troops", at(9))).toContain('data-testid="need-junctions"');
    expect(page("troops", at(9))).not.toContain('data-testid="need-day"');
  });

  it("gènes : la fiche posée dans la page passe sous la rangée des pages", () => {
    const rule = /\.tree-detail\.is-still\s*\{([^}]*)\}/.exec(treeDetailCss)?.[1] ?? "";
    expect(rule).toContain("z-index: auto");
  });

  it("troupes : un seul « ? », celui de la légende", () => {
    const html = page("troops", player(2));
    expect(html).toContain('data-testid="drills"');
    expect(html.match(/data-testid="legend-open"/g)).toHaveLength(1);
  });

  it("gènes : un seul « ? », celui de la légende, qui porte aussi la règle (G-60)", () => {
    for (const families of [true, false]) {
      const html = page("genes", player(2), families);
      expect(html.match(/data-testid="legend-open"/g)).toHaveLength(1);
      expect(copies(html, "research.genes.families")).toBe(0);
      expect(copies(html, "research.genes.text")).toBe(0);
    }
  });
});
