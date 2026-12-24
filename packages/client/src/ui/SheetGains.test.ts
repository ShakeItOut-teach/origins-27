import { DAY_MS, createPlayer, maxLevelOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sheetShownFor } from "../game/sheetLegend";
import type { Lang } from "../game/text";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { SheetHelp, SheetLegend } from "./SheetLegend";
import { TroopSummary } from "./TroopSummary";

const reveal = vi.hoisted(() => vi.fn(() => ({ current: null })));
vi.mock("../game/useReveal", () => ({ useReveal: reveal }));

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

const legendOf = (open: boolean) => ({
  ...{ open, id: "aide", button: { current: null }, panel: { current: null } },
  toggle: () => undefined,
});

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 11 * DAY_MS;

function player(organelles: Partial<Record<OrganelleId, number>>): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return { ...base, tier: 9, organelles: { ...base.organelles, nucleus: 6, ...organelles } };
}

const sheet = (state: PlayerState, id: OrganelleId, open = true, lang: Lang = "fr"): string =>
  renderToStaticMarkup(
    createElement(SheetLegend, {
      ...{ state, id, lang, shown: sheetShownFor(state, id), legend: legendOf(open) },
    }),
  );

const help = (state: PlayerState, open = true, lang: Lang = "fr"): string =>
  renderToStaticMarkup(
    createElement(CentrosomeHelp, {
      ...{ state, picked: null, old: [], hunger: null, lang, legend: legendOf(open) },
    }),
  );

describe("le « ? » d'une fiche dit ce que donne le niveau", () => {
  it("au-dessus des icônes, et la flèche expliquée", () => {
    const html = sheet(player({ junctions: 2 }), "junctions");
    expect(html).toContain('data-gain="donations"');
    expect(html).toContain("Dons par jour");
    expect(html.indexOf('data-testid="gains"')).toBeLessThan(
      html.indexOf('data-testid="legend-entries"'),
    );
    expect(html).toContain('data-testid="gains-next"');
    expect(html).toContain("Au niveau suivant");
  });

  it("un chantier en cours : la flèche nomme le niveau que la fiche vend", () => {
    const state: PlayerState = {
      ...player({ vacuole: 6 }),
      construction: { organelle: "vacuole", toLevel: 7, endsAt: NOW + 1000, helped: false },
    };
    const html = sheet(state, "vacuole");
    expect(html).toContain("Au niveau 8");
    expect(html).not.toContain("Au niveau suivant");
  });

  it("fermé, rien ne se montre", () => {
    expect(sheet(player({ junctions: 2 }), "junctions", false)).toBe("");
    expect(help(player({ nursery: 2 }), false)).toBe("");
  });

  it("au plus haut niveau, ni flèche ni « Au niveau suivant »", () => {
    const top = maxLevelOf(player({}), "junctions");
    const html = sheet(player({ junctions: top }), "junctions");
    expect(html).toContain('data-gain="donations"');
    expect(html).not.toContain('data-icon="then"');
    expect(html).not.toContain('data-testid="gains-next"');
  });

  it("le Centrosome bâti le dit dans son aide à lui", () => {
    const html = help(player({ nursery: 2 }));
    expect(html).toContain('data-gain="birthSpeed"');
    expect(html).toContain("Vitesse des naissances");
  });

  it("le « ? » d'une fiche s'annonce comme l'aide de l'organite", () => {
    const state = player({ junctions: 2, nursery: 2 });
    for (const [lang, name] of [
      ["fr", "À propos de cet organite"],
      ["en", "About this organelle"],
    ] as const) {
      const button = renderToStaticMarkup(
        createElement(SheetHelp, { legend: legendOf(false), lang }),
      );
      const army = renderToStaticMarkup(
        createElement(TroopSummary, { state, lang, legend: legendOf(false), hunger: null }),
      );
      for (const html of [
        button,
        army,
        sheet(state, "junctions", true, lang),
        help(state, true, lang),
      ])
        expect(html).toContain(`aria-label="${name}"`);
      expect(button).toContain('aria-expanded="false"');
    }
  });

  it("ouverte, la légende vient à l'écran", () => {
    reveal.mockClear();
    sheet(player({ junctions: 2 }), "junctions");
    expect(reveal).toHaveBeenCalledWith(true, "start");
    const css = disk.readFileSync(new URL("./SheetLegend.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.sheet-legend \{\s*scroll-margin-top: 100vh;/);
  });

  it("bouton éteint, la barre du prix suit la légende ouverte au lieu de la cacher", () => {
    const css = disk.readFileSync(new URL("./SheetLegend.css", import.meta.url), "utf8");
    expect(css).toMatch(
      /\.sheet-legend ~ \.sheet-action\.is-pinned:has\(> \.button:disabled\) \{\s*position: static;/,
    );
  });

  it("le « ? » se pose sous le nom sans rien déplacer", () => {
    const css = disk.readFileSync(new URL("./SheetLegend.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.sheet-head \.sheet-help \{\s*position: absolute;/);
  });

  it("rien à dire, pas de liste vide", () => {
    expect(sheet(player({ nursery: 0 }), "nursery")).not.toContain('data-testid="gains"');
  });
});
