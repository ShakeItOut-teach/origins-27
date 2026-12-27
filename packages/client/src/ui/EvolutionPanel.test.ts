import { BOOST_MS, DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_BRANCHES, EVOLUTION_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BRANCH_TONES } from "../game/glyphsBranches";
import { mountLive } from "../game/liveHooks.fixture";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { choose, forget } from "../game/treeChoice";
import { EvolutionDetail } from "./EvolutionDetail";
import { EvolutionPanel } from "./EvolutionPanel";
import { propsOf } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

/**
 * L'arbre des évolutions sans tirage de saison (RJ-03, maquette « après » de RJ-02) : les
 * douze médaillons disent leur niveau, aucun ne porte de pastille « favorisée », aucun n'est
 * « dormant », et la phrase qui annonçait le tirage a disparu, en français comme en anglais.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur du palier 8, Noyau au niveau 3, dans le monde donné. */
function player(worldSeed: number): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed, slot: 4 });
  return { ...base, tier: 8, organelles: { ...base.organelles, nucleus: 3 } };
}

const panel = (state: PlayerState, lang: Lang): string =>
  renderToStaticMarkup(
    createElement(EvolutionPanel, {
      state,
      lang,
      onOrder: () => undefined,
      onOpenStore: () => undefined,
      title: "",
      help: null,
    }),
  );

/** Le dessin de chaque médaillon d'évolution, dans l'ordre de la page. */
function medallions(html: string): string[] {
  return EVOLUTION_IDS.map((id) => {
    const start = html.indexOf(`data-testid="evolution-${id}"`);
    expect(start).toBeGreaterThan(-1);
    return html.slice(start, html.indexOf("</svg>", start));
  });
}

/** Les mots du tirage de saison, tels que le jeu les écrivait avant RJ-03. */
const DRAW_WORDS: Readonly<Record<Lang, RegExp>> = {
  fr: /dorman|dort |favoris/i,
  en: /dormant|favoured/i,
};

describe("l'arbre des évolutions, sans tirage de saison (RJ-03)", () => {
  for (const lang of ["fr", "en"] as const) {
    it(`${lang} : ni phrase du tirage, ni pastille, ni dormante, dans tous les mondes`, () => {
      for (const worldSeed of [0, 1, 7, 27, 40]) {
        const html = panel(player(worldSeed), lang);
        expect(html).not.toMatch(DRAW_WORDS[lang]);
        for (const medallion of medallions(html)) {
          // Un seul cercle : le disque. Plus de pastille de gomme-gutte à côté.
          expect(medallion.match(/<circle/g)).toHaveLength(1);
        }
      }
    });
  }

  it("chacune des douze dit son niveau sur son étiquette", () => {
    const html = panel(player(27), "fr");
    const max = String(BALANCE.research.maxLevel);
    for (const id of EVOLUTION_IDS) {
      const start = html.indexOf(`data-testid="evolution-${id}"`);
      const end = html.indexOf("</button>", start);
      expect(html.slice(start, end)).toContain(`>0/${max}</span>`);
    }
  });
});

/** Le morceau de la page entre `from` et la première fin `until` qui le suit. */
function slice(html: string, from: string, until: string): string {
  const start = html.indexOf(from);
  expect(start, from).toBeGreaterThan(-1);
  return html.slice(start, html.indexOf(until, start));
}

/**
 * L'arbre entier sur un écran (demande du propriétaire du 15/12/2026, ADR 0120) : une icône
 * gravée par branche, écrite à côté de son nom ; un dessin à elle par évolution, dans son cercle ; la
 * teinte de la branche sur ses traits ; les noms des évolutions lus dans la fiche du bas.
 */
describe("l'arbre des évolutions tient sur un écran (ADR 0120)", () => {
  for (const lang of ["fr", "en"] as const) {
    it(`${lang} : le titre de chaque branche porte son icône gravée, puis son nom`, () => {
      const html = panel(player(27), lang);
      for (const branch of EVOLUTION_BRANCHES) {
        const title = slice(html, `data-testid="branch-${branch}"`, "</h3>");
        expect(title).toContain(`data-tone="${BRANCH_TONES[branch]}"`);
        const icon = title.indexOf(`data-glyph="branch-${branch}"`);
        expect(icon, branch).toBeGreaterThan(-1);
        expect(title.indexOf(`>${translate(lang, `branch.${branch}`)}</span>`)).toBeGreaterThan(
          icon,
        );
      }
    });
  }

  it("chaque cercle porte le dessin de son évolution, jamais l'icône de la branche (choix 3A)", () => {
    const html = panel(player(27), "fr");
    for (const id of EVOLUTION_IDS) {
      const button = slice(html, `data-testid="evolution-${id}"`, "</button>");
      expect(button).toContain(`data-glyph="evolution-${id}"`);
      expect(button).not.toContain(`data-glyph="branch-`);
      const name = translate("fr", `evolution.${id}.name`);
      expect(html).toContain(`aria-label="${name}, niveau 0 sur`);
    }
  });

  it("les noms ne s'écrivent pas sur l'arbre : la fiche du bas dit celui qu'on a touché", () => {
    const html = panel(player(27), "fr");
    expect(html).toContain("research-tree is-spread is-compact");
    expect(html).not.toContain("research-tree-name");
  });
});

describe("sur un petit téléphone, une évolution en cours (ADR 0219)", () => {
  const running = (reserve: number, left: number): PlayerState => ({
    ...player(27),
    boostMs: reserve * BOOST_MS,
    research: { evolution: "venom", toLevel: 3, endsAt: NOW + left * BOOST_MS },
  });
  const RUNNING =
    /<p class="sheet-building" data-testid="research">.*?<\/p><div class="sheet-tools">/;
  const boosts = (html: string): number => html.match(/class="sheet-boost-left"/g)?.length ?? 0;

  it("les deux boutons d'accélérateur se voient sans défiler, un seul aussi", () => {
    for (const lang of ["fr", "en"] as const) {
      for (const [reserve, left, count] of [
        [14, 30, 2],
        [135, 3, 2],
        [135, 0.5, 1],
        [0.4, 5, 1],
        [0, 5, 0],
      ] as const) {
        const html = panel(running(reserve, left), lang);
        expect(html).toMatch(RUNNING);
        expect(boosts(html)).toBe(count);
      }
      const still = panel({ ...player(27), boostMs: 135 * BOOST_MS }, lang);
      expect(still).not.toContain("sheet-building");
      expect(still).toContain('class="tree-detail"');
    }
    const [tall = "", small = ""] = readSheet("../ui/TreeDetail.css").split(
      "@media (max-height: 640px) and (max-width: 767px) {",
    );
    const busy = ".evolutions:has(> .sheet-building)";
    const detail = ruleOf(small, `${busy} > .tree-detail:not(.is-still)`);
    expect(detail).toContain("position: static");
    expect(detail).toContain("max-height: none");
    expect(detail).toContain("overflow: visible");
    expect(ruleOf(small, `${busy} .tree-detail-act`)).toContain("position: static");
    expect(tall).not.toContain(".evolutions");
    expect(ruleOf(tall, ".tree-detail")).toContain("position: sticky");
  });
});

describe("le « ? » de l'onglet Évoluer (ADR 0233)", () => {
  it("se pose sur la fiche, à droite du niveau, sans rangée à lui au-dessus de l'arbre", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = panel(player(27), lang);
      expect(html.match(/data-testid="legend-open"/g)).toHaveLength(1);
      const button = html.indexOf('data-testid="legend-open"');
      expect(button).toBeGreaterThan(html.indexOf('class="tree-detail-tag"'));
      expect(button).toBeLessThan(html.indexOf('class="tree-detail-effect"'));
    }
  });
});

describe("l'aide ouverte dans la fiche (ADR 0233)", () => {
  const sheet = readSheet("../ui/TreeDetail.css");

  it("le prix collé descend jusqu'au bord de la fiche", () => {
    expect(ruleOf(sheet, ".tree-detail-act")).toMatch(
      /^\s*bottom: calc\(-1 \* var\(--space-2\)\);$/m,
    );
  });

  it("la phrase d'aide garde sa marge dans la fiche", () => {
    expect(ruleOf(sheet, ".tree-detail .legend p")).toContain("margin-top: var(--space-3)");
  });

  it("aide ouverte, le prix se décolle sur tout écran court, même large", () => {
    const [, short = ""] = sheet.split("@media (max-height: 640px) {");
    expect(ruleOf(short, ".tree-detail:has(> .legend) .tree-detail-act")).toContain(
      "position: static",
    );
  });
});

describe("le lien du refus", () => {
  beforeEach(() => {
    forget("evolutions");
  });
  afterEach(() => {
    forget("evolutions");
  });

  it("ouvre la fiche de la case nommée", () => {
    choose("evolutions", "frenzy");
    const base = player(27);
    const live = mountLive(EvolutionPanel, {
      state: { ...base, organelles: { ...base.organelles, plasmid: 3 } },
      lang: "fr",
      onOrder: () => undefined,
      onOpenStore: () => undefined,
      title: "",
      help: null,
    });
    const shown = () => propsOf(live.tree(), EvolutionDetail);
    expect(shown()?.id).toBe("frenzy");
    shown()?.onChoose("venom");
    expect(shown()?.id).toBe("venom");
    live.unmount();
  });
});
