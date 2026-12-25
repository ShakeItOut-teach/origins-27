import { DAY_MS, MICRO, applyOrder, closedRanks, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { UNLOCKS } from "@o27/data";
import type { Gesture, TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { armyLines } from "../game/army";
import { AS_OFFERED } from "../game/centrosomeView";
import type { ResearchPart } from "../game/research";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { tutorialText } from "../game/tutorial";
import type * as UseLegend from "../game/useLegend";
import { ResearchView } from "./ResearchView";
import { TroopStage } from "./TroopStage";
import { TroopTray } from "./TroopTray";

const legendHeld = vi.hoisted(() => ({ open: false }));
vi.mock("../game/useLegend", async (original) => {
  const real = await original<typeof UseLegend>();
  const { heldLegend } = await import("./legend.fixture");
  return {
    ...real,
    useLegend: (gesture: Gesture) => (legendHeld.open ? heldLegend(true) : real.useLegend(gesture)),
  };
});
afterEach(() => {
  legendHeld.open = false;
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
const treeDetailCss = disk.readFileSync(new URL("./TreeDetail.css", import.meta.url), "utf8");

/**
 * Les rubriques d'évolution replient leurs explications derrière un « ? » (demande du
 * propriétaire du 13/12/2026 : « L'arbre des recherches est floodé par des phrases en bas ») : la règle se lit
 * une fois ouverte, jamais deux fois ; ce qui manque pour agir reste écrit en clair.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur du palier 8, son Plasmide (qui exprime les évolutions, ADR 0104) au niveau donné. */
function player(plasmid: number, now = NOW): PlayerState {
  const base = createPlayer(7, SEASON, now, { worldSeed: 3, slot: 4 });
  return { ...base, tier: 8, organelles: { ...base.organelles, nucleus: 3, plasmid } };
}

const nothing = (): void => undefined;
const FIRST_DAY: Readonly<Record<number, number>> = { 4: 1, 5: 2, 8: 5, 9: 9 };

function ranked(tier: number, troopRank: number, more: { day?: number; hunts?: number } = {}) {
  const day = more.day ?? FIRST_DAY[tier] ?? 13;
  const base = player(0, SEASON + (day - 1) * DAY_MS);
  const counters = { ...base.counters, huntsWon: more.hunts ?? 0 };
  return { ...base, tier, troopRank, counters };
}

function closedScreen(state: PlayerState, rank: number, lang: Lang = "fr"): string {
  const closed = closedRanks(state).find((one) => one.rank === rank);
  const levels = armyLines(state).flatMap((line) => line.levels);
  const level = levels.find((one) => one.rank === rank && !one.open);
  if (closed === undefined || level === undefined) throw new Error("niveau ouvert");
  const calls = { onAsked: nothing, onLaunch: nothing, onOpen: nothing, onGo: nothing };
  return [
    createElement(TroopStage, { state, lang, level, closed }),
    createElement(TroopTray, {
      ...{ state, lang, closed, ...calls, onResearch: nothing },
      ...{ troop: level.troop, asked: AS_OFFERED, fieldRef: { current: null } },
    }),
  ]
    .map((part) => renderToStaticMarkup(part))
    .join("");
}

function page(part: ResearchPart, state: PlayerState, families = false, lang: Lang = "fr"): string {
  return renderToStaticMarkup(
    createElement(ResearchView, {
      state,
      lang,
      part,
      families,
      community: null,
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
    for (const tier of [4, 7]) {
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
      tier: 4,
      now: SEASON + DAY_MS / 2,
      organelles: { ...base.organelles, ...levels },
      resources: { sugar: 500 * MICRO, bricks: 500 * MICRO, proteins: 500 * MICRO },
    };
    expect(marks(early)).toHaveLength(1);
    legendHeld.open = true;
    const named = [...page("troops", early).matchAll(/data-legend="([^"]+)"/g)];
    expect(named.map(([, id]) => id)).toEqual(["sugar", "bricks", "proteins", "time"]);
    legendHeld.open = false;
    const going = applyOrder(early, { type: "researchRank" }, early.now);
    if (!going.ok) throw new Error(going.error);
    expect(marks(going.state)).toHaveLength(0);
    expect(marks({ ...early, tier: 8 })).toHaveLength(1);
  });

  it("niveau 4 : un organite encore fermé n'est pas nommé, son jour est dit (F-03)", () => {
    for (const tier of [5, 8]) {
      const state = ranked(tier, 3);
      for (const html of [page("troops", state), closedScreen(state, 4), closedScreen(state, 5)]) {
        expect(html).not.toMatch(/need-junctions|Jonctions/);
        expect(html).toContain("Un organite nécessaire s’ouvre au jour 9.");
      }
    }
    expect(page("troops", ranked(5, 3))).not.toContain("chasse");
    expect(page("troops", ranked(9, 3))).toContain('data-testid="need-junctions"');
    expect(page("troops", ranked(9, 3))).not.toContain('data-testid="need-day"');
  });

  it("avant les rivaux, l'organite que le niveau 3 attend dit son jour et la chasse qui l'ouvre", () => {
    const html = page("troops", ranked(4, 2));
    expect(html).not.toMatch(/need-wall|Paroi/);
    expect(html).toContain(
      "Un organite nécessaire s’ouvre dès le jour 2, après une première chasse gagnée.",
    );
    const later = page("troops", ranked(5, 2));
    expect(later).toContain('data-testid="need-wall"');
    expect(later).not.toContain('data-testid="need-day"');
    expect(page("troops", ranked(4, 1))).not.toContain('data-testid="need-day"');
  });

  it("la chasse déjà gagnée n'est plus demandée, un jour passé n'est plus annoncé", () => {
    const won = ranked(4, 2, { hunts: 1 });
    for (const html of [page("troops", won), closedScreen(won, 3)]) {
      expect(html).toContain("Un organite nécessaire s’ouvre au jour 2.");
      expect(html).not.toContain("chasse");
    }
    const late = ranked(4, 2, { day: 5 });
    for (const html of [page("troops", late), closedScreen(late, 3)]) {
      expect(html).toContain("Un organite nécessaire s’ouvre après une première chasse gagnée.");
      expect(html).not.toMatch(/jour \d/);
    }
  });

  it("plusieurs organites encore fermés se disent au pluriel", () => {
    const state = ranked(4, 1);
    expect(closedScreen(state, 3)).toContain(
      "Un organite nécessaire s’ouvre dès le jour 2, après une première chasse gagnée.",
    );
    for (const rank of [4, 5]) {
      expect(closedScreen(state, rank)).toContain(
        "Les organites nécessaires seront tous ouverts dès le jour 9, après une première chasse gagnée.",
      );
      expect(closedScreen(ranked(4, 1, { hunts: 1 }), rank)).toContain(
        "Les organites nécessaires seront tous ouverts au jour 9.",
      );
      expect(closedScreen(state, rank, "en")).toContain(
        "The required organelles will all be open from day 9, after a first hunt won.",
      );
      for (const id of ["wall", "receptor", "junctions"] as const) {
        const name = translate("fr", `organelle.${id}.name`);
        expect(closedScreen(state, rank)).not.toContain(name);
        expect(closedScreen(state, rank)).not.toContain(`need-${id}`);
      }
    }
  });

  it("toute condition des paliers d'après les cellules filles est une chasse, comme le disent les phrases", () => {
    const ahead = UNLOCKS.filter(({ tier }) => tier > 4).flatMap(({ condition }) =>
      condition === null ? [] : [condition],
    );
    expect(ahead).toEqual([{ counter: "huntsWon", atLeast: 1 }]);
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
